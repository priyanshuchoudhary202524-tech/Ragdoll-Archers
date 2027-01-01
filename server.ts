import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { WebSocket, WebSocketServer } from 'ws';
import {
  isAvengerHeroId,
  PVP_FLOOR_Y,
  PVP_WEAPON_SELECT_SEC,
  tierForRound,
  type AvengerHeroId,
} from './src/pvp/config/avengersConfig';
import {
  sanitizeCustomLook,
  sanitizeStatLevels,
  type CustomCharacterConfig,
  type FighterStatLevels,
} from './src/pvp/config/customCharacter';
import {
  applyWeaponSelection,
  buildSimSnapshot,
  createRoundBarrels,
  createSimFighter,
  sanitizeInput,
  stepSimRoom,
  type SimRoom,
} from './src/pvp/engine/pvpSimulation';
import type {
  ClientToServerMsg,
  ServerToClientMsg,
} from './src/pvp/types/pvpTypes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;
const ROOM_ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseAppletConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
  projectId: string;
};

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseAppletConfig.projectId });
const adminAuth = getAuth(adminApp);

interface ClientSession {
  ws?: WebSocket;
  httpSessionId?: string;
  httpQueue: ServerToClientMsg[];
  httpWaiter: (() => void) | null;
  lastSeenAt: number;
  uid: string;
  username: string;
  heroId: AvengerHeroId;
  customLook?: CustomCharacterConfig;
  statLevels?: FighterStatLevels;
  roomId: string | null;
  authenticated: boolean;
}

interface MatchRoom extends SimRoom {
  kind: 'random' | 'invite';
  hostUid: string;
  targetUid?: string;
  inviteId?: string;
  tickInterval: NodeJS.Timeout | null;
}

const sessions = new Map<WebSocket, ClientSession>();
const httpSessions = new Map<string, ClientSession>();
const onlineByUid = new Map<string, ClientSession>();
const matchmakingQueue: string[] = [];
const rooms = new Map<string, MatchRoom>();

function sendMsg(ws: WebSocket | undefined, msg: ServerToClientMsg): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(msg));
}

function sendToSession(session: ClientSession | undefined, msg: ServerToClientMsg): void {
  if (!session) return;
  if (session.ws) {
    sendMsg(session.ws, msg);
    return;
  }
  if (!session.httpSessionId) return;
  if (msg.type === 'STATE') {
    const existingStateIdx = session.httpQueue.findIndex((m) => m.type === 'STATE');
    if (existingStateIdx !== -1) {
      session.httpQueue[existingStateIdx] = msg;
    } else {
      session.httpQueue.push(msg);
    }
  } else {
    session.httpQueue.push(msg);
  }
  if (session.httpQueue.length > 64) {
    session.httpQueue.splice(0, session.httpQueue.length - 64);
  }
  if (session.httpWaiter) {
    const wake = session.httpWaiter;
    session.httpWaiter = null;
    wake();
  }
}

function closeSession(session: ClientSession, reason?: string): void {
  if (session.httpSessionId) {
    httpSessions.delete(session.httpSessionId);
  }
  if (session.httpWaiter) {
    const wake = session.httpWaiter;
    session.httpWaiter = null;
    wake();
  }
  if (session.ws) {
    sessions.delete(session.ws);
    if (session.ws.readyState === WebSocket.OPEN || session.ws.readyState === WebSocket.CONNECTING) {
      session.ws.close(4000, reason || 'Session closed');
    }
  }
  if (session.authenticated) {
    if (onlineByUid.get(session.uid) === session) {
      onlineByUid.delete(session.uid);
    }
    removeFromQueue(session.uid);
    handleLeaveRoom(session);
    broadcastPresence();
  }
}

function broadcastPresence(): void {
  const onlineCount = onlineByUid.size;
  const queueCount = matchmakingQueue.length;
  for (const session of onlineByUid.values()) {
    sendToSession(session, { type: 'PRESENCE', onlineCount, queueCount });
  }
}

function removeFromQueue(uid: string): void {
  const idx = matchmakingQueue.indexOf(uid);
  if (idx !== -1) {
    matchmakingQueue.splice(idx, 1);
  }
}

function broadcastRoomState(room: MatchRoom): void {
  const snapshot = buildSimSnapshot(room);
  for (const f of room.fighters) {
    if (!f) continue;
    const sess = onlineByUid.get(f.uid);
    if (sess && sess.roomId === room.id) {
      sendToSession(sess, { type: 'STATE', snapshot });
    }
  }
}

function emitMatchResult(room: MatchRoom): void {
  if (room.resultEmitted || !room.fighters[1]) return;
  room.resultEmitted = true;
  const f0 = room.fighters[0];
  const f1 = room.fighters[1];
  for (const f of [f0, f1]) {
    const sess = onlineByUid.get(f.uid);
    if (sess && sess.roomId === room.id) {
      sendToSession(sess, {
        type: 'MATCH_RESULT',
        roomId: room.id,
        winnerUid: room.matchWinnerUid,
        won: room.matchWinnerUid === f.uid,
        p1Rounds: f0.roundWins,
        p2Rounds: f1.roundWins,
        reason: room.winReason || 'rounds',
      });
    }
  }
}

function cleanupRoom(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  if (room.tickInterval) clearInterval(room.tickInterval);
  for (const f of room.fighters) {
    if (!f) continue;
    const sess = onlineByUid.get(f.uid);
    if (sess && sess.roomId === roomId) {
      sess.roomId = null;
    }
  }
  rooms.delete(roomId);
}

function startRoomSimulation(room: MatchRoom): void {
  const f0 = room.fighters[0];
  const f1 = room.fighters[1];
  if (!f1) return;

  const s0 = onlineByUid.get(f0.uid);
  const s1 = onlineByUid.get(f1.uid);
  sendToSession(s0, {
    type: 'MATCH_FOUND',
    roomId: room.id,
    youIndex: 0,
    opponentUsername: f1.username,
    opponentHero: f1.heroId,
  });
  sendToSession(s1, {
    type: 'MATCH_FOUND',
    roomId: room.id,
    youIndex: 1,
    opponentUsername: f0.username,
    opponentHero: f0.heroId,
  });

  room.phase = 'WEAPON_SELECT';
  room.round = 1;
  room.tier = tierForRound(1);
  room.phaseTimer = PVP_WEAPON_SELECT_SEC;

  const dt = 1 / 30;
  room.tickInterval = setInterval(() => {
    const { matchEnded } = stepSimRoom(room, dt);
    broadcastRoomState(room);
    if (matchEnded) {
      emitMatchResult(room);
      if (room.tickInterval) clearInterval(room.tickInterval);
      room.tickInterval = null;
      setTimeout(() => cleanupRoom(room.id), 15000);
    }
  }, 1000 / 30);
}

function handleLeaveRoom(session: ClientSession): void {
  if (!session.roomId) return;
  const room = rooms.get(session.roomId);
  const oldRoomId = session.roomId;
  session.roomId = null;
  if (!room) return;

  if (room.phase === 'WAITING_OPPONENT') {
    cleanupRoom(oldRoomId);
    return;
  }

  if (room.phase !== 'MATCH_OVER' && room.fighters[1]) {
    const survivor = room.fighters[0].uid === session.uid ? room.fighters[1] : room.fighters[0];
    room.phase = 'MATCH_OVER';
    room.matchWinnerUid = survivor.uid;
    room.winReason = 'forfeit';
    broadcastRoomState(room);
    emitMatchResult(room);
    setTimeout(() => cleanupRoom(oldRoomId), 4000);
  }
}

function tryPairRandomQueue(): void {
  while (matchmakingQueue.length >= 2) {
    const uidA = matchmakingQueue.shift()!;
    const uidB = matchmakingQueue.shift()!;
    if (uidA === uidB) continue;
    const sessA = onlineByUid.get(uidA);
    const sessB = onlineByUid.get(uidB);
    if (!sessA || !sessB || sessA.roomId || sessB.roomId) {
      if (sessA && !sessA.roomId) matchmakingQueue.unshift(uidA);
      if (sessB && !sessB.roomId) matchmakingQueue.unshift(uidB);
      break;
    }
    const roomId = `rnd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const room: MatchRoom = {
      id: roomId,
      kind: 'random',
      hostUid: uidA,
      phase: 'WEAPON_SELECT',
      round: 1,
      tier: 1,
      phaseTimer: PVP_WEAPON_SELECT_SEC,
      roundWinnerUid: null,
      matchWinnerUid: null,
      winReason: null,
      fighters: [
        createSimFighter(sessA.uid, sessA.username, sessA.heroId, 0, undefined, 1, {
          customLook: sessA.customLook,
          statLevels: sessA.statLevels,
        }),
        createSimFighter(sessB.uid, sessB.username, sessB.heroId, 1, undefined, 1, {
          customLook: sessB.customLook,
          statLevels: sessB.statLevels,
        }),
      ],
      projectiles: [],
      pickups: [{ id: 9001, x: 1600, y: PVP_FLOOR_Y - 210, kind: 'arc_core' }],
      barrels: createRoundBarrels(),
      events: [],
      nextEntityId: 1,
      pickupSpawnTimer: 7.5,
      tickInterval: null,
      resultEmitted: false,
    };
    rooms.set(roomId, room);
    sessA.roomId = roomId;
    sessB.roomId = roomId;
    startRoomSimulation(room);
    broadcastPresence();
  }
}

async function authenticateSession(
  session: ClientSession,
  token: unknown,
  username: unknown,
  heroId: unknown,
  customLook?: unknown,
  statLevels?: unknown
): Promise<{ ok: true; uid: string; username: string; onlineCount: number } | { ok: false; message: string }> {
  try {
    if (typeof token !== 'string' || !token) {
      return { ok: false, message: 'Missing Firebase auth token.' };
    }
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.uid || decoded.email_verified !== true) {
      return { ok: false, message: 'Verified Google account required.' };
    }
    const uname = typeof username === 'string' ? username.trim().toLowerCase() : '';
    if (!USERNAME_REGEX.test(uname)) {
      return { ok: false, message: 'Set your unique username first.' };
    }
    const prev = onlineByUid.get(decoded.uid);
    if (prev && prev !== session) {
      closeSession(prev, 'Replaced by new session');
    }
    session.uid = decoded.uid;
    session.username = uname;
    session.heroId = isAvengerHeroId(heroId) ? heroId : 'custom';
    session.customLook = session.heroId === 'custom' ? sanitizeCustomLook(customLook) : undefined;
    session.statLevels = session.heroId === 'custom' ? sanitizeStatLevels(statLevels) : undefined;
    session.authenticated = true;
    session.lastSeenAt = Date.now();
    onlineByUid.set(session.uid, session);
    return {
      ok: true,
      uid: session.uid,
      username: session.username,
      onlineCount: onlineByUid.size,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Authentication failed.',
    };
  }
}

async function handleClientMessage(
  session: ClientSession,
  msg: ClientToServerMsg,
  onAuthSuccess?: () => void
): Promise<void> {
  session.lastSeenAt = Date.now();

  if (msg.type === 'PING') {
    sendToSession(session, { type: 'PONG', t: msg.t });
    return;
  }

  if (msg.type === 'AUTH') {
    const res = await authenticateSession(session, msg.token, msg.username, msg.heroId, msg.customLook, msg.statLevels);
    if (!res.ok) {
      sendToSession(session, { type: 'AUTH_ERROR', message: res.message });
      return;
    }
    onAuthSuccess?.();
    sendToSession(session, {
      type: 'AUTH_OK',
      uid: res.uid,
      username: res.username,
      onlineCount: res.onlineCount,
    });
    broadcastPresence();
    return;
  }

  if (!session.authenticated) {
    sendToSession(session, { type: 'AUTH_ERROR', message: 'Not authenticated.' });
    return;
  }

  if (msg.type === 'UPDATE_HERO') {
    if (isAvengerHeroId(msg.heroId)) {
      session.heroId = msg.heroId;
      session.customLook = msg.heroId === 'custom' ? sanitizeCustomLook(msg.customLook) : undefined;
      session.statLevels = msg.heroId === 'custom' ? sanitizeStatLevels(msg.statLevels) : undefined;
    }
    return;
  }

  if (msg.type === 'FIND_RANDOM') {
    handleLeaveRoom(session);
    removeFromQueue(session.uid);
    if (isAvengerHeroId(msg.heroId)) {
      session.heroId = msg.heroId;
      session.customLook = msg.heroId === 'custom' ? sanitizeCustomLook(msg.customLook) : undefined;
      session.statLevels = msg.heroId === 'custom' ? sanitizeStatLevels(msg.statLevels) : undefined;
    }
    matchmakingQueue.push(session.uid);
    sendToSession(session, {
      type: 'QUEUE_JOINED',
      position: matchmakingQueue.indexOf(session.uid) + 1,
      onlineCount: onlineByUid.size,
    });
    broadcastPresence();
    tryPairRandomQueue();
    return;
  }

  if (msg.type === 'CANCEL_QUEUE') {
    removeFromQueue(session.uid);
    sendToSession(session, { type: 'QUEUE_LEFT' });
    broadcastPresence();
    return;
  }

  if (msg.type === 'CREATE_INVITE_ROOM') {
    if (!ROOM_ID_REGEX.test(msg.roomId)) {
      sendToSession(session, { type: 'ROOM_ERROR', message: 'Invalid room identifier.' });
      return;
    }
    removeFromQueue(session.uid);
    handleLeaveRoom(session);
    if (isAvengerHeroId(msg.heroId)) {
      session.heroId = msg.heroId;
      session.customLook = msg.heroId === 'custom' ? sanitizeCustomLook(msg.customLook) : undefined;
      session.statLevels = msg.heroId === 'custom' ? sanitizeStatLevels(msg.statLevels) : undefined;
    }
    const room: MatchRoom = {
      id: msg.roomId,
      kind: 'invite',
      hostUid: session.uid,
      targetUid: typeof msg.targetUid === 'string' ? msg.targetUid : undefined,
      inviteId: typeof msg.inviteId === 'string' ? msg.inviteId : undefined,
      phase: 'WAITING_OPPONENT',
      round: 1,
      tier: 1,
      phaseTimer: 0,
      roundWinnerUid: null,
      matchWinnerUid: null,
      winReason: null,
      fighters: [
        createSimFighter(session.uid, session.username, session.heroId, 0, undefined, 1, {
          customLook: session.customLook,
          statLevels: session.statLevels,
        }),
        null,
      ],
      projectiles: [],
      pickups: [{ id: 9001, x: 1600, y: PVP_FLOOR_Y - 210, kind: 'arc_core' }],
      barrels: createRoundBarrels(),
      events: [],
      nextEntityId: 1,
      pickupSpawnTimer: 7.5,
      tickInterval: null,
      resultEmitted: false,
    };
    rooms.set(room.id, room);
    session.roomId = room.id;
    sendToSession(session, { type: 'ROOM_WAITING', roomId: room.id, heroId: session.heroId });

    if (room.targetUid) {
      const targetSess = onlineByUid.get(room.targetUid);
      if (targetSess) {
        sendToSession(targetSess, {
          type: 'LIVE_INVITE',
          invite: {
            inviteId: room.inviteId,
            roomId: room.id,
            fromUid: session.uid,
            fromUsername: session.username,
            heroId: session.heroId,
          },
        });
      }
    }
    return;
  }

  if (msg.type === 'JOIN_INVITE_ROOM') {
    if (!ROOM_ID_REGEX.test(msg.roomId)) {
      sendToSession(session, { type: 'ROOM_ERROR', message: 'Invalid room identifier.' });
      return;
    }
    removeFromQueue(session.uid);
    handleLeaveRoom(session);
    if (isAvengerHeroId(msg.heroId)) {
      session.heroId = msg.heroId;
      session.customLook = msg.heroId === 'custom' ? sanitizeCustomLook(msg.customLook) : undefined;
      session.statLevels = msg.heroId === 'custom' ? sanitizeStatLevels(msg.statLevels) : undefined;
    }
    const room = rooms.get(msg.roomId);
    if (!room) {
      sendToSession(session, {
        type: 'ROOM_ERROR',
        message: 'Invite room closed or expired. Ask your friend to send a fresh invite.',
      });
      return;
    }
    if (room.fighters[0].uid === session.uid) {
      sendToSession(session, { type: 'ROOM_ERROR', message: 'Cannot battle yourself.' });
      return;
    }
    if (room.fighters[1] !== null || room.phase !== 'WAITING_OPPONENT') {
      sendToSession(session, { type: 'ROOM_ERROR', message: 'This invite match already started.' });
      return;
    }
    if (room.targetUid && room.targetUid !== session.uid) {
      sendToSession(session, { type: 'ROOM_ERROR', message: 'This invite is reserved for another player.' });
      return;
    }
    room.fighters[1] = createSimFighter(session.uid, session.username, session.heroId, 1, undefined, 1, {
      customLook: session.customLook,
      statLevels: session.statLevels,
    });
    session.roomId = room.id;
    startRoomSimulation(room);
    return;
  }

  if (msg.type === 'INPUT' && session.roomId) {
    const room = rooms.get(session.roomId);
    if (!room) return;
    const fighter =
      room.fighters[0].uid === session.uid
        ? room.fighters[0]
        : room.fighters[1]?.uid === session.uid
          ? room.fighters[1]
          : null;
    if (!fighter) return;
    fighter.input = sanitizeInput(msg.input, fighter);
    return;
  }

  if (msg.type === 'SELECT_WEAPONS' && session.roomId) {
    const room = rooms.get(session.roomId);
    if (!room) return;
    const fighter =
      room.fighters[0].uid === session.uid
        ? room.fighters[0]
        : room.fighters[1]?.uid === session.uid
          ? room.fighters[1]
          : null;
    if (!fighter) return;
    applyWeaponSelection(room, fighter, msg.weaponIds, Boolean(msg.confirm));
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'LEAVE_ROOM') {
    handleLeaveRoom(session);
    broadcastPresence();
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/pvp/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      onlinePlayers: onlineByUid.size,
      queueLength: matchmakingQueue.length,
      activeRooms: rooms.size,
      transports: ['ws', 'http'],
    });
  });

  app.post('/api/pvp/session', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = (req.body || {}) as { token?: unknown; username?: unknown; heroId?: unknown };
    const httpSessionId = crypto.randomBytes(24).toString('hex');
    const session: ClientSession = {
      httpSessionId,
      httpQueue: [],
      httpWaiter: null,
      lastSeenAt: Date.now(),
      uid: '',
      username: '',
      heroId: 'crimson',
      roomId: null,
      authenticated: false,
    };
    const authRes = await authenticateSession(session, body.token, body.username, body.heroId);
    if (!authRes.ok) {
      res.status(401).json({ ok: false, message: authRes.message });
      return;
    }
    httpSessions.set(httpSessionId, session);
    broadcastPresence();
    res.json({
      ok: true,
      sessionId: httpSessionId,
      auth: {
        type: 'AUTH_OK',
        uid: authRes.uid,
        username: authRes.username,
        onlineCount: authRes.onlineCount,
      } satisfies ServerToClientMsg,
    });
  });

  app.post('/api/pvp/send', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = (req.body || {}) as { sessionId?: unknown; msg?: ClientToServerMsg };
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId : '';
    const session = httpSessions.get(sessionId);
    if (!session || !session.authenticated) {
      res.status(404).json({ ok: false, message: 'Session expired.' });
      return;
    }
    if (!body.msg || typeof body.msg !== 'object' || typeof body.msg.type !== 'string') {
      res.status(400).json({ ok: false, message: 'Invalid message.' });
      return;
    }
    await handleClientMessage(session, body.msg);
    res.json({ ok: true });
  });

  app.get('/api/pvp/poll', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : '';
    const session = httpSessions.get(sessionId);
    if (!session || !session.authenticated) {
      res.status(404).json({ ok: false, message: 'Session expired.' });
      return;
    }
    session.lastSeenAt = Date.now();
    if (session.httpQueue.length > 0) {
      const messages = session.httpQueue.splice(0, session.httpQueue.length);
      res.json({ ok: true, messages });
      return;
    }
    let finished = false;
    const flush = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (session.httpWaiter === flush) {
        session.httpWaiter = null;
      }
      if (!httpSessions.has(sessionId)) {
        if (!res.headersSent) {
          res.status(404).json({ ok: false, message: 'Session closed.' });
        }
        return;
      }
      const messages = session.httpQueue.splice(0, session.httpQueue.length);
      if (!res.headersSent) {
        res.json({ ok: true, messages });
      }
    };
    const timer = setTimeout(flush, 1500);
    if (session.httpWaiter) {
      const prev = session.httpWaiter;
      session.httpWaiter = null;
      prev();
    }
    session.httpWaiter = flush;
    req.on('close', () => {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        if (session.httpWaiter === flush) {
          session.httpWaiter = null;
        }
      }
    });
  });

  app.post('/api/pvp/disconnect', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = (req.body || {}) as { sessionId?: unknown };
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId : '';
    const session = httpSessions.get(sessionId);
    if (session) {
      closeSession(session, 'Client disconnected');
    }
    res.json({ ok: true });
  });

  const sessionSweepTimer = setInterval(() => {
    const now = Date.now();
    for (const session of Array.from(httpSessions.values())) {
      if (now - session.lastSeenAt > 30000) {
        closeSession(session, 'HTTP session timed out');
      }
    }
  }, 10000);
  sessionSweepTimer.unref();

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        etag: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (/\.(js|css|woff2?)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.(jpg|jpeg|png|webp|svg|wav|mp3|ogg)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/pvp' });

  wss.on('connection', (ws) => {
    const session: ClientSession = {
      ws,
      httpQueue: [],
      httpWaiter: null,
      lastSeenAt: Date.now(),
      uid: '',
      username: '',
      heroId: 'crimson',
      roomId: null,
      authenticated: false,
    };
    sessions.set(ws, session);

    const authTimeout = setTimeout(() => {
      if (!session.authenticated) {
        sendToSession(session, { type: 'AUTH_ERROR', message: 'Authentication timed out.' });
        ws.close(4001, 'Auth timeout');
      }
    }, 10000);

    ws.on('message', async (rawData) => {
      let msg: ClientToServerMsg;
      try {
        msg = JSON.parse(rawData.toString()) as ClientToServerMsg;
      } catch {
        return;
      }
      await handleClientMessage(session, msg, () => {
        clearTimeout(authTimeout);
      });
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      closeSession(session, 'Socket closed');
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Ragdoll Archers + Avengers PvP server running on port ${PORT}`);
  });
}

void startServer();
