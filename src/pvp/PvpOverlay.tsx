import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Crosshair,
  Crown,
  Flame,
  Globe,
  LogIn,
  Plane,
  RotateCcw,
  Search,
  Send,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  AuthUserSummary,
  PlayerProgress,
  PvpInviteRecord,
  UsernameLookupResult,
} from '../firebaseBridge';
import {
  AVENGER_HERO_ORDER,
  AVENGER_HEROES,
  PVP_ARENA_HEIGHT,
  PVP_ARENA_WIDTH,
  type AvengerHeroId,
  type WeaponTier,
} from './avengersConfig';
import { clientToArenaCoords, PvpArenaRenderer } from './arenaRenderer';
import {
  computeAiInput,
  createAiBrainState,
  pickAiHero,
  type AiBrainState,
  type AiDifficulty,
} from './pvpAi';
import { pvpSound } from './pvpAudio';
import {
  buildSimSnapshot,
  createSimRoom,
  sanitizeInput,
  stepSimRoom,
  type SimRoom,
} from './pvpSimulation';
import { FirebaseWebRtcPvpClient } from './webrtcPvpClient';
import type {
  ClientToServerMsg,
  PvpInputState,
  PvpLiveInvite,
  PvpSnapshot,
  ServerToClientMsg,
} from './pvpTypes';

export interface PvpBridgeState {
  authUser: AuthUserSummary | null;
  progress: PlayerProgress;
  lobbyOpen: boolean;
  muted: boolean;
  cloudHydrated?: boolean;
}

interface PvpOverlayProps {
  state: PvpBridgeState;
  onCloseLobby: () => void;
  onRequestGoogleSignIn: () => void;
  onProgressUpdated: (next: PlayerProgress) => void;
}

type LobbyView = 'MENU' | 'QUEUEING' | 'WAITING_INVITE' | 'BATTLE';

const ARENA_ROUND_LABELS = ['MUSHROOM FOREST', 'RED PLANET BASE', 'STAR DECK HULL'];

const BrawlerAvatar: React.FC<{ heroId: AvengerHeroId; size?: number; flip?: boolean }> = React.memo(({
  heroId,
  size = 56,
  flip = false,
}) => {
  const h = AVENGER_HEROES[heroId];
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full border-[3px] border-white bg-[#172554] overflow-hidden shrink-0 shadow-lg flex items-center justify-center"
    >
      <svg
        viewBox="-36 -48 72 72"
        className="w-full h-full"
        style={flip ? { transform: 'scaleX(-1)' } : undefined}
      >
        {/* Shoulders / Torso */}
        <rect x="-24" y="2" width="48" height="28" rx="10" fill={h.primaryColor} stroke="#0f172a" strokeWidth="3" />
        {heroId === 'ironman' && (
          <>
            <rect x="-22" y="-26" width="44" height="34" rx="12" fill={h.skinColor} stroke="#0f172a" strokeWidth="3" />
            <polygon points="-28,-20 0,-44 28,-20" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
            <circle cx="-18" cy="-24" r="9" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="18" cy="-24" r="9" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="-18" cy="-24" r="4.5" fill="#f87171" />
            <circle cx="18" cy="-24" r="4.5" fill="#f87171" />
            <circle cx="0" cy="-10" r="6" fill="#fff" />
            <circle cx="12" cy="-10" r="5" fill="#fff" />
            <circle cx="2" cy="-10" r="2.8" fill="#0f172a" />
            <circle cx="13" cy="-10" r="2.4" fill="#0f172a" />
            <rect x="-4" y="-1" width="18" height="7" rx="3" fill="#0f172a" />
            <rect x="-2" y="0" width="14" height="3" fill="#fff" />
          </>
        )}
        {heroId === 'thor' && (
          <>
            <rect x="-21" y="-28" width="42" height="38" rx="12" fill="#ef4444" stroke="#0f172a" strokeWidth="3" />
            <ellipse cx="-6" cy="-10" rx="8" ry="11" fill="#0f172a" />
            <ellipse cx="11" cy="-10" rx="7" ry="10" fill="#0f172a" />
            <polygon points="-11,-13 0,-9 -8,-6" fill="#fff" />
            <polygon points="16,-13 6,-9 14,-6" fill="#fff" />
          </>
        )}
        {heroId === 'cap' && (
          <>
            <ellipse cx="-20" cy="-4" rx="10" ry="18" fill="#451a03" stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="0" cy="-10" r="20" fill={h.skinColor} stroke="#0f172a" strokeWidth="3" />
            <path d="M -20 -12 A 20 20 0 0 1 20 -12 Z" fill="#451a03" />
            <rect x="-19" y="-20" width="38" height="7" fill="#facc15" />
            <circle cx="0" cy="-16.5" r="3" fill="#ef4444" />
            <circle cx="5" cy="-6" r="3" fill="#0f172a" />
            <circle cx="14" cy="-6" r="2.5" fill="#0f172a" />
          </>
        )}
        {heroId === 'hawkeye' && (
          <>
            <ellipse cx="-19" cy="-8" rx="12" ry="20" fill="#f43f5e" stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="0" cy="-10" r="20" fill={h.skinColor} stroke="#0f172a" strokeWidth="3" />
            <path d="M -20 -12 A 20 20 0 0 1 20 -12 Z" fill="#f43f5e" />
            <circle cx="-8" cy="-26" r="7" fill="#fde047" />
            <circle cx="5" cy="-6" r="3" fill="#0f172a" />
            <circle cx="14" cy="-6" r="2.5" fill="#0f172a" />
          </>
        )}
      </svg>
    </div>
  );
});

export const PvpOverlay: React.FC<PvpOverlayProps> = ({
  state,
  onCloseLobby,
  onRequestGoogleSignIn,
  onProgressUpdated,
}) => {
  const { authUser, progress, lobbyOpen, muted } = state;

  const [selectedHero, setSelectedHero] = useState<AvengerHeroId>('ironman');
  const [usernameInput, setUsernameInput] = useState('');
  const [usernameBusy, setUsernameBusy] = useState(false);
  const [usernameError, setUsernameError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResult, setLookupResult] = useState<UsernameLookupResult | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [inviteStatusMsg, setInviteStatusMsg] = useState('');

  const [wsConnected, setWsConnected] = useState(false);
  const [wsAuthed, setWsAuthed] = useState(false);
  const [connError, setConnError] = useState('');
  const [onlineCount, setOnlineCount] = useState(0);
  const [queueCount, setQueueCount] = useState(0);
  const [lobbyView, setLobbyView] = useState<LobbyView>('MENU');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [waitingTargetName, setWaitingTargetName] = useState('');
  const [roomError, setRoomError] = useState('');

  const [incomingFirestoreInvites, setIncomingFirestoreInvites] = useState<PvpInviteRecord[]>([]);
  const [liveSocketInvites, setLiveSocketInvites] = useState<PvpLiveInvite[]>([]);

  const [snapshot, setSnapshot] = useState<PvpSnapshot | null>(null);
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('normal');
  const [aiHeroChoice, setAiHeroChoice] = useState<AvengerHeroId | 'random'>('random');
  const [isAiMatch, setIsAiMatch] = useState(false);
  const [matchResultBanner, setMatchResultBanner] = useState<{
    won: boolean;
    winnerUid: string | null;
    p1Rounds: number;
    p2Rounds: number;
    reason: string;
    headAwarded: boolean;
    isAi?: boolean;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const webrtcRef = useRef<FirebaseWebRtcPvpClient | null>(null);
  const transportRef = useRef<'ws' | 'http' | 'webrtc' | null>(null);
  const httpSessionIdRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<PvpArenaRenderer>(new PvpArenaRenderer());
  const snapshotRef = useRef<PvpSnapshot | null>(null);
  const aiRoomRef = useRef<SimRoom | null>(null);
  const aiTimerRef = useRef<number | null>(null);
  const aiBrainRef = useRef<AiBrainState>(createAiBrainState());
  const aiPlayerUidRef = useRef<string>('local_player');
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;
  const lobbyOpenRef = useRef(lobbyOpen);
  lobbyOpenRef.current = lobbyOpen;

  const inputRef = useRef<PvpInputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    aimX: PVP_ARENA_WIDTH / 2,
    aimY: PVP_ARENA_HEIGHT / 2,
    firePrimary: false,
    fireSecondary: false,
    special: false,
    seq: 0,
  });
  const activeSlotRef = useRef<1 | 2>(1);
  const recordedRoomsRef = useRef<Set<string>>(new Set());
  const playedEventIdsRef = useRef<Set<number>>(new Set());
  const lastHudPushRef = useRef<number>(0);
  const lastHudSigRef = useRef<string>('');

  const pushSnapshot = useCallback((next: PvpSnapshot, force = false) => {
    snapshotRef.current = next;
    const f0 = next.fighters[0];
    const f1 = next.fighters[1];
    const sig = `${next.phase}|${next.round}|${f0.hp}|${f1.hp}|${f0.roundWins}|${f1.roundWins}|${f0.alive}|${f1.alive}`;
    const now = performance.now();
    if (force || sig !== lastHudSigRef.current || now - lastHudPushRef.current >= 110) {
      lastHudSigRef.current = sig;
      lastHudPushRef.current = now;
      setSnapshot(next);
    }
  }, []);

  useEffect(() => {
    const win = window as unknown as { __PVP_ACTIVE__?: boolean };
    win.__PVP_ACTIVE__ = Boolean(lobbyOpen || lobbyView === 'BATTLE');
    return () => {
      win.__PVP_ACTIVE__ = false;
    };
  }, [lobbyOpen, lobbyView]);

  useEffect(() => {
    pvpSound.muted = muted;
  }, [muted]);

  const stopAiMatch = useCallback(() => {
    if (aiTimerRef.current) {
      clearInterval(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    aiRoomRef.current = null;
    setIsAiMatch(false);
  }, []);

  useEffect(() => {
    return () => {
      if (aiTimerRef.current) {
        clearInterval(aiTimerRef.current);
        aiTimerRef.current = null;
      }
      aiRoomRef.current = null;
    };
  }, []);

  const sendWs = useCallback((msg: ClientToServerMsg) => {
    if (aiRoomRef.current) {
      if (msg.type === 'INPUT') {
        const meFighter = aiRoomRef.current.fighters[0];
        meFighter.input = sanitizeInput(msg.input, meFighter);
      } else if (msg.type === 'LEAVE_ROOM') {
        stopAiMatch();
      }
      return;
    }
    if (transportRef.current === 'webrtc' && webrtcRef.current) {
      webrtcRef.current.send(msg);
      return;
    }
    if (transportRef.current === 'ws' && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
      return;
    }
    if (transportRef.current === 'http' && httpSessionIdRef.current) {
      void fetch('/api/pvp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: httpSessionIdRef.current, msg }),
      }).catch(() => {});
    }
  }, [stopAiMatch]);

  // Subscribe to persistent incoming Firestore invites
  useEffect(() => {
    const fb = window.__RAGDOLL_FB__;
    if (!fb || !authUser || !authUser.emailVerified) {
      setIncomingFirestoreInvites([]);
      return;
    }
    return fb.subscribeIncomingInvites((invites) => {
      setIncomingFirestoreInvites(invites);
    });
  }, [authUser?.uid, authUser?.emailVerified]);

  // Connect via WebSocket first; automatically fall back to HTTP long-poll on proxies that block WS
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || !progress.username) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (httpSessionIdRef.current) {
        const sid = httpSessionIdRef.current;
        httpSessionIdRef.current = null;
        void fetch('/api/pvp/disconnect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sid }),
        }).catch(() => {});
      }
      if (webrtcRef.current) {
        webrtcRef.current.destroy();
        webrtcRef.current = null;
      }
      transportRef.current = null;
      setWsConnected(false);
      setWsAuthed(false);
      setConnError('');
      return;
    }

    let closedByEffect = false;
    let reconnectTimer: number | null = null;
    let wsOpenTimer: number | null = null;
    let pingTimer: number | null = null;
    let pollAbort: AbortController | null = null;

    const handleServerMessage = (msg: ServerToClientMsg) => {
      if (msg.type === 'AUTH_OK') {
        setWsConnected(true);
        setWsAuthed(true);
        setOnlineCount(msg.onlineCount);
        setConnError('');
        setRoomError('');
      } else if (msg.type === 'AUTH_ERROR') {
        setWsAuthed(false);
        setConnError(msg.message);
        setRoomError(msg.message);
      } else if (msg.type === 'PRESENCE') {
        setOnlineCount(msg.onlineCount);
        setQueueCount(msg.queueCount);
      } else if (msg.type === 'QUEUE_JOINED') {
        setOnlineCount(msg.onlineCount);
        setLobbyView('QUEUEING');
        setRoomError('');
      } else if (msg.type === 'QUEUE_LEFT') {
        setLobbyView((prev) => (prev === 'QUEUEING' ? 'MENU' : prev));
      } else if (msg.type === 'LIVE_INVITE') {
        setLiveSocketInvites((prev) => {
          const filtered = prev.filter((x) => x.roomId !== msg.invite.roomId);
          return [msg.invite, ...filtered].slice(0, 6);
        });
      } else if (msg.type === 'ROOM_WAITING') {
        setActiveRoomId(msg.roomId);
        setLobbyView('WAITING_INVITE');
        setRoomError('');
      } else if (msg.type === 'MATCH_FOUND') {
        setActiveRoomId(msg.roomId);
        setMatchResultBanner(null);
        setSnapshot(null);
        snapshotRef.current = null;
        rendererRef.current = new PvpArenaRenderer();
        playedEventIdsRef.current.clear();
        setLobbyView('BATTLE');
        setRoomError('');
      } else if (msg.type === 'STATE') {
        pushSnapshot(msg.snapshot);
        rendererRef.current.ingestSnapshotEvents(msg.snapshot);
        for (const ev of msg.snapshot.events) {
          if (!playedEventIdsRef.current.has(ev.id)) {
            playedEventIdsRef.current.add(ev.id);
            if (playedEventIdsRef.current.size > 300) {
              const first = playedEventIdsRef.current.values().next().value;
              if (first !== undefined) playedEventIdsRef.current.delete(first);
            }
            pvpSound.playBlast(ev.kind);
          }
        }
      } else if (msg.type === 'MATCH_RESULT') {
        const alreadyRecorded = recordedRoomsRef.current.has(msg.roomId);
        if (!alreadyRecorded) {
          recordedRoomsRef.current.add(msg.roomId);
          const fbApi = window.__RAGDOLL_FB__;
          if (fbApi) {
            fbApi
              .recordPvpMatchResult(msg.won, progressRef.current)
              .then((updated) => {
                onProgressUpdated(updated);
              })
              .catch(() => {});
          }
        }
        setMatchResultBanner({
          won: msg.won,
          winnerUid: msg.winnerUid,
          p1Rounds: msg.p1Rounds,
          p2Rounds: msg.p2Rounds,
          reason: msg.reason,
          headAwarded: msg.won,
        });
      } else if (msg.type === 'ROOM_ERROR') {
        setRoomError(msg.message);
        setLobbyView('MENU');
      }
    };

    const scheduleReconnect = (delayMs: number) => {
      if (closedByEffect) return;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = window.setTimeout(() => {
        void startSmartConnect();
      }, delayMs);
    };

    const cleanupHttp = () => {
      if (pollAbort) {
        pollAbort.abort();
        pollAbort = null;
      }
      if (httpSessionIdRef.current) {
        const sid = httpSessionIdRef.current;
        httpSessionIdRef.current = null;
        void fetch('/api/pvp/disconnect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: sid }),
        }).catch(() => {});
      }
    };

    const connectHttpFallback = async () => {
      if (closedByEffect) return;
      const fb = window.__RAGDOLL_FB__;
      if (!fb) {
        scheduleReconnect(2000);
        return;
      }
      try {
        const token = await fb.getIdToken();
        if (!token || closedByEffect) {
          setConnError('Waiting for sign-in...');
          scheduleReconnect(2500);
          return;
        }
        const sessionRes = await fetch('/api/pvp/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            username: progressRef.current.username,
            heroId: selectedHero,
          }),
        });
        if (!sessionRes.ok) {
          void connectWebRtcFallback();
          return;
        }
        const data = (await sessionRes.json()) as {
          ok?: boolean;
          sessionId?: string;
          auth?: ServerToClientMsg;
        };
        if (!data.ok || !data.sessionId || closedByEffect) {
          scheduleReconnect(3500);
          return;
        }
        transportRef.current = 'http';
        httpSessionIdRef.current = data.sessionId;
        if (data.auth) {
          handleServerMessage(data.auth);
        } else {
          setWsConnected(true);
          setWsAuthed(true);
          setConnError('');
        }

        const sid = data.sessionId;
        while (!closedByEffect && httpSessionIdRef.current === sid) {
          pollAbort = new AbortController();
          const pollRes = await fetch(`/api/pvp/poll?sessionId=${encodeURIComponent(sid)}`, {
            cache: 'no-store',
            signal: pollAbort.signal,
          });
          if (closedByEffect || httpSessionIdRef.current !== sid) break;
          if (!pollRes.ok) {
            cleanupHttp();
            transportRef.current = null;
            setWsConnected(false);
            setWsAuthed(false);
            scheduleReconnect(1500);
            return;
          }
          const pollJson = (await pollRes.json()) as {
            ok?: boolean;
            messages?: ServerToClientMsg[];
          };
          if (Array.isArray(pollJson.messages)) {
            for (const m of pollJson.messages) {
              handleServerMessage(m);
            }
          }
        }
      } catch {
        if (!closedByEffect) {
          cleanupHttp();
          transportRef.current = null;
          setWsConnected(false);
          setWsAuthed(false);
          setConnError('Reconnecting Arena...');
          scheduleReconnect(3500);
        }
      }
    };

    const connectWs = async () => {
      if (closedByEffect) return;
      const fb = window.__RAGDOLL_FB__;
      if (!fb) {
        scheduleReconnect(1000);
        return;
      }
      try {
        const token = await fb.getIdToken();
        if (!token || closedByEffect) {
          scheduleReconnect(2000);
          return;
        }
        let wsOpened = false;
        let fellBack = false;
        const triggerHttpFallback = () => {
          if (fellBack || closedByEffect || wsOpened) return;
          fellBack = true;
          if (wsOpenTimer) {
            clearTimeout(wsOpenTimer);
            wsOpenTimer = null;
          }
          if (wsRef.current) {
            const oldWs = wsRef.current;
            wsRef.current = null;
            oldWs.onopen = null;
            oldWs.onmessage = null;
            oldWs.onerror = null;
            oldWs.onclose = null;
            oldWs.close();
          }
          void connectHttpFallback();
        };

        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${proto}//${window.location.host}/ws/pvp`);
        wsRef.current = ws;

        wsOpenTimer = window.setTimeout(triggerHttpFallback, 3500);

        ws.onopen = () => {
          if (closedByEffect || fellBack) {
            ws.close();
            return;
          }
          wsOpened = true;
          if (wsOpenTimer) {
            clearTimeout(wsOpenTimer);
            wsOpenTimer = null;
          }
          transportRef.current = 'ws';
          setWsConnected(true);
          setConnError('');
          ws.send(
            JSON.stringify({
              type: 'AUTH',
              token,
              username: progressRef.current.username,
              heroId: selectedHero,
            } satisfies ClientToServerMsg)
          );
          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'PING', t: Date.now() }));
            }
          }, 15000);
        };

        ws.onmessage = (evt) => {
          let msg: ServerToClientMsg;
          try {
            msg = JSON.parse(String(evt.data)) as ServerToClientMsg;
          } catch {
            return;
          }
          handleServerMessage(msg);
        };

        ws.onerror = () => {
          if (!wsOpened) {
            triggerHttpFallback();
          }
        };

        ws.onclose = () => {
          if (wsOpenTimer) {
            clearTimeout(wsOpenTimer);
            wsOpenTimer = null;
          }
          if (pingTimer) {
            clearInterval(pingTimer);
            pingTimer = null;
          }
          if (!wsOpened) {
            triggerHttpFallback();
            return;
          }
          if (transportRef.current === 'ws') {
            transportRef.current = null;
          }
          setWsConnected(false);
          setWsAuthed(false);
          scheduleReconnect(2500);
        };
      } catch {
        if (!closedByEffect) {
          void connectHttpFallback();
        }
      }
    };

    const connectWebRtcFallback = () => {
      if (closedByEffect || webrtcRef.current) return;
      const fb = window.__RAGDOLL_FB__;
      if (!fb || !authUser) {
        scheduleReconnect(1200);
        return;
      }
      cleanupHttp();
      transportRef.current = 'webrtc';
      setConnError('');
      const client = new FirebaseWebRtcPvpClient({
        fb,
        uid: authUser.uid,
        username: progressRef.current.username,
        heroId: selectedHero,
        onMessage: handleServerMessage,
      });
      webrtcRef.current = client;
      void client.start().catch(() => {
        if (!closedByEffect) {
          setConnError('Could not connect to Arena.');
          webrtcRef.current?.destroy();
          webrtcRef.current = null;
          transportRef.current = null;
        }
      });
    };

    const startSmartConnect = async () => {
      if (closedByEffect) return;
      const fb = window.__RAGDOLL_FB__;
      if (!fb) {
        scheduleReconnect(1000);
        return;
      }
      // Probe whether a live Node Arena backend exists on this origin.
      // On static hosts (e.g. Cloudflare Workers), /api/pvp/health returns 404 or HTML,
      // so we switch directly to Firebase Firestore + WebRTC Arena with zero delay.
      let hasNodeArena = false;
      const probeCtrl = new AbortController();
      const probeTimer = window.setTimeout(() => probeCtrl.abort(), 1400);
      try {
        const res = await fetch('/api/pvp/health', { cache: 'no-store', signal: probeCtrl.signal });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const j = (await res.json()) as { ok?: boolean; transports?: unknown };
          hasNodeArena = Boolean(j.ok && Array.isArray(j.transports));
        }
      } catch {
        hasNodeArena = false;
      } finally {
        clearTimeout(probeTimer);
      }

      if (closedByEffect) return;
      if (hasNodeArena) {
        void connectWs();
      } else {
        connectWebRtcFallback();
      }
    };

    const onFbReady = () => {
      if (!wsRef.current && !httpSessionIdRef.current && !webrtcRef.current && !closedByEffect) {
        void startSmartConnect();
      }
    };
    window.addEventListener('ragdoll-fb-ready', onFbReady);
    void startSmartConnect();

    return () => {
      closedByEffect = true;
      window.removeEventListener('ragdoll-fb-ready', onFbReady);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsOpenTimer) clearTimeout(wsOpenTimer);
      if (pingTimer) clearInterval(pingTimer);
      if (wsRef.current) {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
      cleanupHttp();
      if (webrtcRef.current) {
        webrtcRef.current.destroy();
        webrtcRef.current = null;
      }
      transportRef.current = null;
    };
  }, [authUser?.uid, authUser?.emailVerified, progress.username]);

  // Keep server synced when hero selection changes in lobby
  useEffect(() => {
    if (wsAuthed && lobbyView === 'MENU') {
      sendWs({ type: 'UPDATE_HERO', heroId: selectedHero });
    }
  }, [selectedHero, wsAuthed, lobbyView, sendWs]);

  // Battle Input + 60fps Canvas Render Loop
  useEffect(() => {
    if (lobbyView !== 'BATTLE') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = true;
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') inputRef.current.up = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputRef.current.down = true;
      if (e.code === 'Digit1') activeSlotRef.current = 1;
      if (e.code === 'Digit2') activeSlotRef.current = 2;
      if (e.code === 'KeyQ') {
        activeSlotRef.current = activeSlotRef.current === 1 ? 2 : 1;
      }
      if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputRef.current.special = true;
      }
      if (e.code === 'KeyJ') inputRef.current.firePrimary = true;
      if (e.code === 'KeyK') inputRef.current.fireSecondary = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') inputRef.current.up = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputRef.current.down = false;
      if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputRef.current.special = false;
      }
      if (e.code === 'KeyJ') inputRef.current.firePrimary = false;
      if (e.code === 'KeyK') inputRef.current.fireSecondary = false;
    };

    const onBlur = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.up = false;
      inputRef.current.down = false;
      inputRef.current.firePrimary = false;
      inputRef.current.fireSecondary = false;
      inputRef.current.special = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Send input packets at 30Hz
    const inputTimer = window.setInterval(() => {
      inputRef.current.seq += 1;
      sendWs({ type: 'INPUT', input: inputRef.current });
    }, 33);

    // Cached canvas sizing + clamped DPR for locked 60+ FPS even on HiDPI screens
    let cachedW = 0;
    let cachedH = 0;
    let cachedDpr = 1;
    let cachedCtx: CanvasRenderingContext2D | null = null;
    const syncSize = () => {
      const c = canvasRef.current;
      if (!c) return;
      cachedDpr = Math.min(window.devicePixelRatio || 1, 1.25);
      cachedW = Math.max(1, c.clientWidth || window.innerWidth);
      cachedH = Math.max(1, c.clientHeight || window.innerHeight);
      const pw = Math.floor(cachedW * cachedDpr);
      const ph = Math.floor(cachedH * cachedDpr);
      if (c.width !== pw || c.height !== ph) {
        c.width = pw;
        c.height = ph;
      }
      cachedCtx = c.getContext('2d', { alpha: false });
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    // Render 60fps canvas directly from snapshotRef (zero React overhead)
    let rafId = 0;
    let lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      rendererRef.current.stepParticles(dt);

      const snap = snapshotRef.current;
      if (!cachedCtx && canvasRef.current) syncSize();
      if (cachedCtx && snap && cachedW > 0 && cachedH > 0) {
        cachedCtx.setTransform(cachedDpr, 0, 0, cachedDpr, 0, 0);
        rendererRef.current.render(
          cachedCtx,
          cachedW,
          cachedH,
          snap,
          aiRoomRef.current ? aiPlayerUidRef.current : (authUser?.uid || aiPlayerUidRef.current),
          { x: inputRef.current.aimX, y: inputRef.current.aimY },
          now / 1000
        );
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', syncSize);
      clearInterval(inputTimer);
      cancelAnimationFrame(rafId);
    };
  }, [lobbyView, authUser, sendWs]);

  const handleClaimUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const fb = window.__RAGDOLL_FB__;
    if (!fb || usernameBusy) return;
    setUsernameBusy(true);
    setUsernameError('');
    const res = await fb.claimUsername(usernameInput, progress);
    setUsernameBusy(false);
    if (!res.ok || !res.username) {
      setUsernameError(res.error || 'Could not claim username.');
      return;
    }
    onProgressUpdated(res.updatedProgress || { ...progress, username: res.username });
  };

  const handleLookupPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const fb = window.__RAGDOLL_FB__;
    if (!fb || lookupBusy) return;
    const clean = fb.normalizeUsername(searchInput);
    if (!fb.isValidUsernameFormat(clean)) {
      setLookupError('Enter a valid username (3-20 lowercase letters, numbers, or _).');
      setLookupResult(null);
      return;
    }
    if (clean === progress.username) {
      setLookupError('You cannot invite yourself.');
      setLookupResult(null);
      return;
    }
    setLookupBusy(true);
    setLookupError('');
    setInviteStatusMsg('');
    try {
      const found = await fb.lookupPlayerByUsername(clean);
      if (!found) {
        setLookupError(`No player found with @${clean}.`);
        setLookupResult(null);
      } else {
        setLookupResult(found);
      }
    } catch {
      setLookupError('Lookup failed. Check your connection.');
    } finally {
      setLookupBusy(false);
    }
  };

  const handleSendInvite = async () => {
    const fb = window.__RAGDOLL_FB__;
    if (!fb || !lookupResult || !authUser || !progress.username || !wsAuthed) return;
    const roomId = `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      setInviteStatusMsg('Sending invite...');
      const inviteId = await fb.sendPvpInvite(
        progress.username,
        { uid: lookupResult.uid, username: lookupResult.username },
        selectedHero,
        roomId
      );
      setWaitingTargetName(lookupResult.username);
      sendWs({
        type: 'CREATE_INVITE_ROOM',
        roomId,
        heroId: selectedHero,
        targetUid: lookupResult.uid,
        inviteId,
      });
      setInviteStatusMsg('');
    } catch (err) {
      setInviteStatusMsg(err instanceof Error ? err.message : 'Failed to send invite.');
    }
  };

  const handleAcceptInvite = async (invite: {
    inviteId?: string;
    roomId: string;
    fromUsername: string;
  }) => {
    if (invite.inviteId && window.__RAGDOLL_FB__) {
      await window.__RAGDOLL_FB__.respondToPvpInvite(invite.inviteId, 'accepted');
    }
    setLiveSocketInvites((prev) => prev.filter((x) => x.roomId !== invite.roomId));
    window.dispatchEvent(new CustomEvent('avengers-pvp-open'));
    sendWs({
      type: 'JOIN_INVITE_ROOM',
      roomId: invite.roomId,
      heroId: selectedHero,
    });
  };

  const handleDeclineInvite = async (invite: { inviteId?: string; roomId: string }) => {
    if (invite.inviteId && window.__RAGDOLL_FB__) {
      await window.__RAGDOLL_FB__.respondToPvpInvite(invite.inviteId, 'declined');
    }
    setLiveSocketInvites((prev) => prev.filter((x) => x.roomId !== invite.roomId));
  };

  const handleFindRandom = () => {
    if (!wsAuthed) return;
    stopAiMatch();
    setRoomError('');
    sendWs({ type: 'FIND_RANDOM', heroId: selectedHero });
  };

  const handleStartAiMatch = useCallback(
    (diffOverride?: AiDifficulty, heroChoiceOverride?: AvengerHeroId | 'random') => {
      stopAiMatch();
      if (lobbyView === 'QUEUEING') {
        sendWs({ type: 'CANCEL_QUEUE' });
      }
      const diff = diffOverride ?? aiDifficulty;
      const botHero = pickAiHero(heroChoiceOverride ?? aiHeroChoice, selectedHero);
      const playerUid = authUser?.uid || 'local_player';
      const playerName = progress.username || 'player';
      const botName = `${botHero}_ai_${diff}`;
      aiPlayerUidRef.current = playerUid;

      const roomId = `ai_${Date.now().toString(36)}`;
      const room = createSimRoom(
        roomId,
        { uid: playerUid, username: playerName, heroId: selectedHero },
        { uid: 'ai_bot', username: botName, heroId: botHero }
      );
      aiRoomRef.current = room;
      aiBrainRef.current = createAiBrainState();
      setIsAiMatch(true);
      setActiveRoomId(roomId);
      setMatchResultBanner(null);
      setRoomError('');
      rendererRef.current = new PvpArenaRenderer();
      playedEventIdsRef.current.clear();

      const firstSnap = buildSimSnapshot(room);
      snapshotRef.current = firstSnap;
      setSnapshot(firstSnap);
      setLobbyView('BATTLE');

      const dt = 1 / 30;
      aiTimerRef.current = window.setInterval(() => {
        const curRoom = aiRoomRef.current;
        if (!curRoom) return;
        const meF = curRoom.fighters[0];
        const aiF = curRoom.fighters[1];
        if (!aiF) return;

        if (curRoom.phase === 'ROUND_ACTIVE') {
          aiF.input = computeAiInput(curRoom, aiF, meF, aiBrainRef.current, diff, dt);
        }

        const { matchEnded } = stepSimRoom(curRoom, dt);
        const snap = buildSimSnapshot(curRoom);
        pushSnapshot(snap, matchEnded);
        rendererRef.current.ingestSnapshotEvents(snap);
        for (const ev of snap.events) {
          if (!playedEventIdsRef.current.has(ev.id)) {
            playedEventIdsRef.current.add(ev.id);
            if (playedEventIdsRef.current.size > 300) {
              const first = playedEventIdsRef.current.values().next().value;
              if (first !== undefined) playedEventIdsRef.current.delete(first);
            }
            pvpSound.playBlast(ev.kind);
          }
        }

        if (matchEnded) {
          if (aiTimerRef.current) {
            clearInterval(aiTimerRef.current);
            aiTimerRef.current = null;
          }
          setMatchResultBanner({
            won: curRoom.matchWinnerUid === meF.uid,
            winnerUid: curRoom.matchWinnerUid,
            p1Rounds: meF.roundWins,
            p2Rounds: aiF.roundWins,
            reason: curRoom.winReason || 'rounds',
            headAwarded: false,
            isAi: true,
          });
        }
      }, 1000 / 30);
    },
    [aiDifficulty, aiHeroChoice, authUser?.uid, lobbyView, progress.username, selectedHero, sendWs, stopAiMatch]
  );

  const handleCancelQueueOrWait = () => {
    if (aiRoomRef.current) {
      stopAiMatch();
    } else if (lobbyView === 'QUEUEING') {
      sendWs({ type: 'CANCEL_QUEUE' });
    } else if (lobbyView === 'WAITING_INVITE' || lobbyView === 'BATTLE') {
      sendWs({ type: 'LEAVE_ROOM' });
    }
    setLobbyView('MENU');
    setSnapshot(null);
    snapshotRef.current = null;
    setMatchResultBanner(null);
  };

  const mergedInvites = useMemo(() => {
    const byRoom = new Map<
      string,
      { inviteId?: string; roomId: string; fromUsername: string; heroId: string }
    >();
    for (const inv of liveSocketInvites) {
      byRoom.set(inv.roomId, {
        inviteId: inv.inviteId,
        roomId: inv.roomId,
        fromUsername: inv.fromUsername,
        heroId: inv.heroId,
      });
    }
    for (const inv of incomingFirestoreInvites) {
      if (!byRoom.has(inv.roomId)) {
        byRoom.set(inv.roomId, {
          inviteId: inv.id,
          roomId: inv.roomId,
          fromUsername: inv.fromUsername,
          heroId: inv.heroId,
        });
      }
    }
    return Array.from(byRoom.values());
  }, [liveSocketInvites, incomingFirestoreInvites]);

  // 1. Mandatory Post-Sign-In Username Gate (only after cloud profile hydration completes)
  const needsUsername = Boolean(
    authUser && authUser.emailVerified && state.cloudHydrated !== false && !progress.username
  );

  if (needsUsername) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <form
          onSubmit={handleClaimUsername}
          className="w-full max-w-md rounded-2xl bg-[#141720] border border-sky-400/35 shadow-2xl overflow-hidden text-neutral-100"
        >
          <div className="px-6 py-5 bg-[#0e1118] border-b border-white/10">
            <div className="flex items-center gap-2.5 text-sky-400 text-xs font-bold uppercase tracking-wider">
              <UserCheck className="w-4 h-4" />
              <span>Player Identity Setup</span>
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-wide text-white mt-1">
              CHOOSE YOUR USERNAME
            </h2>
            <p className="text-xs text-neutral-400 mt-1">
              Players use this unique handle to send and accept Online PvP invites.
            </p>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Unique Handle (@username)
              </label>
              <div className="flex items-center rounded-xl bg-[#0c0e14] border border-white/15 px-3.5 py-2.5 focus-within:border-sky-400">
                <span className="text-sky-400 font-mono font-bold mr-1">@</span>
                <input
                  type="text"
                  autoFocus
                  value={usernameInput}
                  onChange={(e) => {
                    const next = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
                    setUsernameInput(next);
                    setUsernameError('');
                  }}
                  placeholder="tony_stark_99"
                  className="w-full bg-transparent text-white font-mono text-sm outline-none placeholder:text-neutral-600"
                />
              </div>
              <p className="text-[11px] text-neutral-500 mt-1.5">
                3–20 characters · lowercase letters, numbers, and underscores only.
              </p>
            </div>
            {usernameError && (
              <div className="rounded-lg bg-red-500/15 border border-red-400/40 px-3.5 py-2 text-xs text-red-300">
                {usernameError}
              </div>
            )}
            <button
              type="submit"
              disabled={usernameBusy || usernameInput.length < 3}
              className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-neutral-950 font-display text-xl font-extrabold tracking-wide transition-colors cursor-pointer"
            >
              {usernameBusy ? 'CLAIMING HANDLE...' : 'CLAIM USERNAME & CONTINUE'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Incoming Invite Toast Banner when user is in Title Menu / outside battle
  const inviteToast =
    !lobbyOpen && mergedInvites.length > 0 && lobbyView !== 'BATTLE' ? (
      <div className="fixed top-4 right-4 z-50 w-80 rounded-2xl bg-[#131722]/95 border border-sky-400/50 shadow-2xl p-4 text-neutral-100 backdrop-blur-md">
        <div className="flex items-center justify-between text-xs font-bold text-sky-400 uppercase tracking-wider">
          <span className="flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5" />
            Online PvP Invite
          </span>
          <span className="text-neutral-400 font-mono">@{mergedInvites[0].fromUsername}</span>
        </div>
        <p className="text-xs text-neutral-300 mt-1.5">
          <span className="font-bold text-white">@{mergedInvites[0].fromUsername}</span> challenged you to a 3-Round Brawler Battle!
        </p>
        <div className="flex items-center gap-2 mt-3">
          <button
            onClick={() => void handleAcceptInvite(mergedInvites[0])}
            className="flex-1 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-neutral-950 font-bold text-xs cursor-pointer"
          >
            Accept & Fight
          </button>
          <button
            onClick={() => void handleDeclineInvite(mergedInvites[0])}
            className="px-3 py-2 rounded-lg bg-[#232836] hover:bg-[#2d3345] text-neutral-300 text-xs font-semibold cursor-pointer"
          >
            Decline
          </button>
        </div>
      </div>
    ) : null;

  if (!lobbyOpen) {
    return inviteToast;
  }

  // 2. Guest Gate inside Online PvP Lobby (still allows instant VS AI Bot practice!)
  if ((!authUser || !authUser.emailVerified) && lobbyView !== 'BATTLE') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#141720] border border-white/15 p-6 text-center space-y-4 text-neutral-100 shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center mx-auto">
            <Globe className="w-6 h-6 text-sky-400" />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">SIGN IN FOR ONLINE PVP</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Google Sign-In is required for online random matches, friend invites, and Player Heads. Or jump straight into local VS AI practice!
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={() => handleStartAiMatch()}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-display text-xl font-extrabold tracking-wide cursor-pointer"
            >
              <Bot className="w-5 h-5" />
              <span>PRACTICE VS AI BOT</span>
            </button>
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => {
                  onCloseLobby();
                  onRequestGoogleSignIn();
                }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-sm cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </button>
              <button
                onClick={onCloseLobby}
                className="px-4 py-2.5 rounded-xl bg-[#242834] hover:bg-[#2f3443] text-neutral-200 text-sm font-semibold cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Active Fullscreen Battleground View
  if (lobbyView === 'BATTLE') {
    const myBattleUid = isAiMatch ? aiPlayerUidRef.current : (authUser?.uid || aiPlayerUidRef.current);
    const snap = snapshot;
    const f0 = snap?.fighters[0];
    const f1 = snap?.fighters[1];
    const me = snap?.fighters.find((f) => f.uid === myBattleUid) ?? f0;
    const opp = snap?.fighters.find((f) => f.uid !== myBattleUid) ?? f1;
    const myHero = AVENGER_HEROES[me?.heroId || selectedHero];
    const currentTier: WeaponTier = snap?.tier || 1;
    const tierWeapons = myHero.weapons[currentTier];

    const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const pt = clientToArenaCoords(e.clientX, e.clientY, rect);
      inputRef.current.aimX = pt.x;
      inputRef.current.aimY = pt.y;
    };

    const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const pt = clientToArenaCoords(e.clientX, e.clientY, rect);
      inputRef.current.aimX = pt.x;
      inputRef.current.aimY = pt.y;
      if (e.button === 2) {
        inputRef.current.fireSecondary = true;
      } else if (e.button === 0) {
        if (activeSlotRef.current === 2) inputRef.current.fireSecondary = true;
        else inputRef.current.firePrimary = true;
      }
    };

    const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (e.button === 2) {
        inputRef.current.fireSecondary = false;
      } else {
        inputRef.current.firePrimary = false;
        inputRef.current.fireSecondary = false;
      }
    };

    return (
      <div
        className="fixed inset-0 z-50 bg-[#070b14] select-none overflow-hidden flex flex-col"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Exact Reference Battle HUD: Circular Portraits + Guaranteed Crisp White-Rimmed Red Health Bars + Crown Pips */}
        <header
          className="pointer-events-none"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 60,
            padding: '12px 16px 0',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          {/* Left Player HUD */}
          {me && (() => {
            const safeMax = Math.max(1, me.maxHp || 230);
            const hpVal = Math.max(0, Math.round(me.hp ?? safeMax));
            const hpPct = Math.max(0, Math.min(100, (hpVal / safeMax) * 100));
            const safeMaxE = Math.max(1, me.maxEnergy || 100);
            const enPct = Math.max(0, Math.min(100, ((me.energy ?? 0) / safeMaxE) * 100));
            return (
              <div className="pointer-events-auto" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
                <BrawlerAvatar heroId={me.heroId} size={64} />
                <div style={{ paddingTop: '6px' }}>
                  <div
                    style={{
                      position: 'relative',
                      width: 'clamp(150px, 24vw, 270px)',
                      height: '26px',
                      borderRadius: '9999px',
                      backgroundColor: '#1a223a',
                      border: '3px solid #ffffff',
                      overflow: 'hidden',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.55)',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: 0,
                        width: `${hpPct}%`,
                        backgroundColor: '#fde047',
                        transition: 'width 320ms ease-out',
                        borderRadius: '9999px',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: 0,
                        width: `${hpPct}%`,
                        background: hpPct > 30
                          ? 'linear-gradient(180deg, #ff5252 0%, #dc2626 100%)'
                          : 'linear-gradient(180deg, #ff7a00 0%, #b91c1c 100%)',
                        transition: 'width 90ms linear',
                        borderRadius: '9999px',
                      }}
                    />
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        paddingLeft: '10px',
                        fontSize: '12px',
                        fontWeight: 900,
                        color: '#ffffff',
                        textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                      }}
                    >
                      {hpVal} / {safeMax}
                    </div>
                  </div>
                  <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {[0, 1].map((idx) => (
                      <div
                        key={idx}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '9999px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: me.roundWins > idx ? '2px solid #ffffff' : '2px solid rgba(255,255,255,0.4)',
                          backgroundColor: me.roundWins > idx ? '#312e81' : 'rgba(30,41,59,0.85)',
                          color: me.roundWins > idx ? '#facc15' : 'rgba(255,255,255,0.28)',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                        }}
                      >
                        <Crown className="w-4 h-4 fill-current" />
                      </div>
                    ))}
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 900,
                        color: '#ffffff',
                        textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                        marginLeft: '4px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {AVENGER_HEROES[me.heroId].name}
                    </span>
                  </div>
                  <div
                    style={{
                      marginTop: '5px',
                      width: '132px',
                      height: '9px',
                      borderRadius: '9999px',
                      backgroundColor: 'rgba(10,16,30,0.8)',
                      border: '1.5px solid rgba(255,255,255,0.55)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${enPct}%`,
                        backgroundColor: '#22d3ee',
                        transition: 'width 80ms linear',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Center Round & Arena Label */}
          <div
            className="pointer-events-auto hidden md:flex flex-col items-center text-center"
            style={{
              padding: '6px 18px',
              borderRadius: '16px',
              backgroundColor: 'rgba(13,21,42,0.88)',
              border: '2px solid rgba(255,255,255,0.45)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 900, letterSpacing: '0.1em', color: '#fde047', textTransform: 'uppercase' }}>
              R{snap?.round || 1}/3 · {ARENA_ROUND_LABELS[((snap?.round || 1) - 1) % 3]}
            </div>
            <div className="font-display" style={{ fontSize: '24px', fontWeight: 800, color: '#ffffff', lineHeight: 1.05, marginTop: '2px' }}>
              {snap?.phase === 'ROUND_ACTIVE' ? `${Math.ceil(snap.phaseTimer)}s` : snap?.phase === 'COUNTDOWN' ? 'READY' : '—'}
            </div>
          </div>

          {/* Right Opponent HUD + Exit */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            {opp && (() => {
              const safeMax = Math.max(1, opp.maxHp || 230);
              const hpVal = Math.max(0, Math.round(opp.hp ?? safeMax));
              const hpPct = Math.max(0, Math.min(100, (hpVal / safeMax) * 100));
              return (
                <div className="pointer-events-auto" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
                  <div style={{ paddingTop: '6px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <div
                      style={{
                        position: 'relative',
                        width: 'clamp(150px, 24vw, 270px)',
                        height: '26px',
                        borderRadius: '9999px',
                        backgroundColor: '#1a223a',
                        border: '3px solid #ffffff',
                        overflow: 'hidden',
                        boxShadow: '0 4px 14px rgba(0,0,0,0.55)',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          right: 0,
                          width: `${hpPct}%`,
                          backgroundColor: '#fde047',
                          transition: 'width 320ms ease-out',
                          borderRadius: '9999px',
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          right: 0,
                          width: `${hpPct}%`,
                          background: hpPct > 30
                            ? 'linear-gradient(180deg, #ff5252 0%, #dc2626 100%)'
                            : 'linear-gradient(180deg, #ff7a00 0%, #b91c1c 100%)',
                          transition: 'width 90ms linear',
                          borderRadius: '9999px',
                        }}
                      />
                      <div
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          paddingRight: '10px',
                          fontSize: '12px',
                          fontWeight: 900,
                          color: '#ffffff',
                          textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                        }}
                      >
                        {hpVal} / {safeMax}
                      </div>
                    </div>
                    <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 900,
                          color: '#ffffff',
                          textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                          marginRight: '4px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {AVENGER_HEROES[opp.heroId].name}
                      </span>
                      {[0, 1].map((idx) => (
                        <div
                          key={idx}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '9999px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: opp.roundWins > idx ? '2px solid #ffffff' : '2px solid rgba(255,255,255,0.4)',
                            backgroundColor: opp.roundWins > idx ? '#312e81' : 'rgba(30,41,59,0.85)',
                            color: opp.roundWins > idx ? '#facc15' : 'rgba(255,255,255,0.28)',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                          }}
                        >
                          <Crown className="w-4 h-4 fill-current" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <BrawlerAvatar heroId={opp.heroId} size={64} flip />
                </div>
              );
            })()}
            <button
              onClick={handleCancelQueueOrWait}
              className="pointer-events-auto px-3 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{
                backgroundColor: 'rgba(22,27,40,0.92)',
                border: '2px solid rgba(255,255,255,0.35)',
              }}
            >
              Exit
            </button>
          </div>
        </header>

        {/* Battle Canvas */}
        <canvas
          ref={canvasRef}
          onPointerMove={handleCanvasPointer}
          onMouseDown={handleCanvasMouseDown}
          onMouseUp={handleCanvasMouseUp}
          className="w-full h-full cursor-none block"
        />

        {/* Countdown / Round Over Banner (Zero Dialogue) */}
        {snap && (snap.phase === 'COUNTDOWN' || snap.phase === 'ROUND_OVER') && (
          <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
            <div className="px-8 py-5 rounded-2xl bg-[#0c111d]/92 border border-sky-400/45 text-center shadow-2xl">
              <p className="text-xs font-mono uppercase tracking-widest text-amber-300 font-bold">
                {snap.phase === 'COUNTDOWN'
                  ? `MATCH ${snap.round} OF 3 · TIER ${snap.tier} ARSENAL`
                  : `MATCH ${snap.round} COMPLETE`}
              </p>
              <h2 className="font-display text-5xl font-extrabold text-white mt-1 tracking-wide">
                {snap.phase === 'COUNTDOWN'
                  ? Math.ceil(snap.phaseTimer) > 1
                    ? `STARTING IN ${Math.ceil(snap.phaseTimer)}`
                    : 'FIGHT!'
                  : snap.roundWinnerUid === myBattleUid
                    ? 'ROUND WON'
                    : snap.roundWinnerUid
                      ? 'ROUND LOST'
                      : 'ROUND DRAW'}
              </h2>
              <p className="text-xs text-neutral-300 mt-1.5 font-mono">
                {tierWeapons[0].name} · {tierWeapons[1].name}
              </p>
            </div>
          </div>
        )}

        {/* Match Over Victory / Head Reward Overlay */}
        {matchResultBanner && (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[#121724] border border-amber-400/45 p-7 text-center shadow-2xl space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center mx-auto">
                {matchResultBanner.isAi ? (
                  <Bot className="w-8 h-8 text-emerald-400" />
                ) : (
                  <Trophy className="w-8 h-8 text-amber-400" />
                )}
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-sky-400 font-bold">
                  {matchResultBanner.isAi ? `AI Practice (${aiDifficulty.toUpperCase()}) Complete` : '3-Match Battle Complete'}
                </p>
                <h2 className="font-display text-5xl font-extrabold text-white mt-1">
                  {matchResultBanner.won ? 'VICTORY!' : matchResultBanner.winnerUid ? 'DEFEATED' : 'DRAW'}
                </h2>
                <p className="text-sm font-mono text-neutral-300 mt-1">
                  Rounds Score: {matchResultBanner.p1Rounds} – {matchResultBanner.p2Rounds}
                </p>
              </div>
              {matchResultBanner.headAwarded && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 flex items-center justify-center gap-2.5 text-amber-300 font-bold text-sm">
                  <Skull className="w-5 h-5 text-amber-400" />
                  <span>+1 PLAYER HEAD COLLECTED (Total: {progress.pvpHeads})</span>
                </div>
              )}
              {matchResultBanner.isAi && (
                <p className="text-xs text-neutral-400 font-mono">
                  Practice match · No online Player Heads affected
                </p>
              )}
              <div className="flex items-center gap-2.5 pt-2">
                {matchResultBanner.isAi && (
                  <button
                    onClick={() => handleStartAiMatch()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-display text-xl font-extrabold tracking-wide cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>REMATCH AI</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    stopAiMatch();
                    sendWs({ type: 'LEAVE_ROOM' });
                    setLobbyView('MENU');
                    setSnapshot(null);
                    snapshotRef.current = null;
                    setMatchResultBanner(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-neutral-950 font-display text-xl font-extrabold tracking-wide cursor-pointer"
                >
                  PVP LOBBY
                </button>
                <button
                  onClick={() => {
                    handleCancelQueueOrWait();
                    onCloseLobby();
                  }}
                  className="px-4 py-3 rounded-xl bg-[#242a38] hover:bg-[#31394b] text-neutral-200 font-bold text-sm cursor-pointer"
                >
                  Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Tier 1/2/3 Weapon & Ability Bar */}
        <div className="pointer-events-none fixed bottom-3 inset-x-0 z-20 flex flex-col items-center gap-1.5 px-3">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 p-2 rounded-xl bg-[#0d121f]/95 border border-white/15 shadow-xl">
            <button
              onClick={() => (activeSlotRef.current = 1)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#192236] border border-sky-400/40 text-left cursor-pointer"
            >
              <Crosshair className="w-4 h-4 text-sky-400 shrink-0" />
              <div>
                <div className="text-[11px] font-bold text-white leading-tight">
                  [LMB / 1] {tierWeapons[0].name}
                </div>
                <div className="text-[10px] font-mono text-sky-300">
                  T{currentTier} · {tierWeapons[0].damage} DMG · {tierWeapons[0].energyCost} EN
                </div>
              </div>
            </button>

            <button
              onClick={() => (activeSlotRef.current = 2)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#192236] border border-amber-400/40 text-left cursor-pointer"
            >
              <Flame className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <div className="text-[11px] font-bold text-white leading-tight">
                  [RMB / 2] {tierWeapons[1].name}
                </div>
                <div className="text-[10px] font-mono text-amber-300">
                  T{currentTier} · {tierWeapons[1].damage} DMG · {tierWeapons[1].energyCost} EN
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#192236] border border-purple-400/35">
              <Zap className="w-4 h-4 text-purple-400 shrink-0" />
              <div>
                <div className="text-[11px] font-bold text-white leading-tight">
                  [E / Shift] {myHero.specialName}
                </div>
                <div className="text-[10px] font-mono text-purple-300">
                  {me && me.specialCd > 0 ? `CD ${me.specialCd.toFixed(1)}s` : 'READY'}
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-neutral-300/85 bg-[#0d121f]/80 px-3 py-1 rounded-md hidden sm:block">
            WASD Move / Jump · {myHero.movementTrait} · Left-Click Primary · Right-Click Secondary · E Special
          </p>

          {/* Compact Touch Pad for Mobile */}
          <div className="pointer-events-auto flex sm:hidden items-center justify-between w-full max-w-md pt-1 gap-2">
            <div className="flex items-center gap-1.5">
              <button
                onTouchStart={() => (inputRef.current.left = true)}
                onTouchEnd={() => (inputRef.current.left = false)}
                className="px-3.5 py-2.5 rounded-lg bg-[#1d2434]/90 border border-white/15 text-xs font-bold text-white"
              >
                ◀
              </button>
              <button
                onTouchStart={() => (inputRef.current.up = true)}
                onTouchEnd={() => (inputRef.current.up = false)}
                className="px-3.5 py-2.5 rounded-lg bg-[#1d2434]/90 border border-sky-400/35 text-xs font-bold text-sky-300"
              >
                {myHero.canFly ? 'FLY' : 'JUMP'}
              </button>
              <button
                onTouchStart={() => (inputRef.current.right = true)}
                onTouchEnd={() => (inputRef.current.right = false)}
                className="px-3.5 py-2.5 rounded-lg bg-[#1d2434]/90 border border-white/15 text-xs font-bold text-white"
              >
                ▶
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onTouchStart={() => (inputRef.current.firePrimary = true)}
                onTouchEnd={() => (inputRef.current.firePrimary = false)}
                className="px-3 py-2.5 rounded-lg bg-sky-500 text-neutral-950 text-xs font-bold"
              >
                T{currentTier} P1
              </button>
              <button
                onTouchStart={() => (inputRef.current.fireSecondary = true)}
                onTouchEnd={() => (inputRef.current.fireSecondary = false)}
                className="px-3 py-2.5 rounded-lg bg-amber-500 text-neutral-950 text-xs font-bold"
              >
                T{currentTier} P2
              </button>
              <button
                onTouchStart={() => (inputRef.current.special = true)}
                onTouchEnd={() => (inputRef.current.special = false)}
                className="px-3 py-2.5 rounded-lg bg-purple-500 text-white text-xs font-bold"
              >
                SP
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. Online PvP Lobby Modal (Invite Any Player + Random Player Online + Hero & 3-Tier Loadout)
  const heroCfg = AVENGER_HEROES[selectedHero];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-2xl bg-[#111520] border border-sky-400/25 shadow-2xl overflow-hidden text-neutral-100 flex flex-col max-h-[92vh]">
        {/* Lobby Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#0b0e17] border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-extrabold tracking-wide text-white leading-none">
                BRAWL ARENA PVP
              </h2>
              <p className="text-xs text-neutral-400 mt-1 font-mono flex flex-wrap items-center gap-2">
                <span className={wsAuthed ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                  {wsAuthed ? `${onlineCount} Online` : wsConnected ? 'Authenticating...' : connError || 'Connecting Arena...'}
                </span>
                <span className="text-neutral-600" aria-hidden="true">·</span>
                <span className="text-sky-300 font-bold">@{progress.username}</span>
                <span className="text-neutral-600" aria-hidden="true">·</span>
                <span>3 Arenas (Mushroom → Red Planet → Star Deck)</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181f2e] border border-amber-400/35 text-amber-300 text-xs font-mono font-bold">
              <Skull className="w-4 h-4 text-amber-400" />
              <span>{progress.pvpHeads} Player Heads</span>
            </div>
            <button
              onClick={() => {
                handleCancelQueueOrWait();
                onCloseLobby();
              }}
              className="p-2 rounded-lg bg-[#1a2030] hover:bg-[#252d42] border border-white/10 text-neutral-300 cursor-pointer"
              aria-label="Close Online PvP"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lobby Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Custom Brawler Selection & 3-Tier Weapon Preview */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-bold text-cyan-300 mb-2">
                Select Your Custom Brawler
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AVENGER_HERO_ORDER.map((hid) => {
                  const h = AVENGER_HEROES[hid];
                  const active = selectedHero === hid;
                  return (
                    <button
                      key={hid}
                      disabled={lobbyView !== 'MENU'}
                      onClick={() => setSelectedHero(hid)}
                      className={`p-3 rounded-xl border text-center transition-all cursor-pointer disabled:opacity-60 flex flex-col items-center gap-1.5 ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-300 text-white shadow-lg shadow-cyan-500/15'
                          : 'bg-[#171c2b] border-white/10 text-neutral-300 hover:bg-[#1e2538]'
                      }`}
                    >
                      <BrawlerAvatar heroId={hid} size={48} />
                      <div className="font-display text-lg font-extrabold leading-tight">
                        {h.name}
                      </div>
                      <div className="text-[10px] text-neutral-400 truncate w-full">{h.codename}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hero Trait + 3 Tiers Arsenal Breakdown */}
            <div className="rounded-xl bg-[#0d111b] border border-white/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div>
                  <div className="font-display text-2xl font-extrabold text-white leading-none">
                    {heroCfg.name}
                  </div>
                  <div className="text-xs text-sky-300 mt-1 flex items-center gap-1.5">
                    {heroCfg.canFly ? <Plane className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
                    <span>{heroCfg.movementTrait}</span>
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-neutral-300">
                  <div>HP {heroCfg.maxHp}</div>
                  <div className="text-purple-300">Special: {heroCfg.specialName}</div>
                </div>
              </div>

              <div className="space-y-2">
                {([1, 2, 3] as WeaponTier[]).map((tier) => {
                  const [w1, w2] = heroCfg.weapons[tier];
                  const tierColor =
                    tier === 1
                      ? 'text-neutral-300 border-white/10'
                      : tier === 2
                        ? 'text-sky-300 border-sky-400/25'
                        : 'text-amber-300 border-amber-400/35';
                  return (
                    <div
                      key={tier}
                      className={`rounded-lg bg-[#141926] border px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ${tierColor}`}
                    >
                      <div className="text-xs font-mono font-bold">
                        Match {tier} · Tier {tier} {tier === 1 ? '(Light)' : tier === 2 ? '(Mid)' : '(Ultimate)'}
                      </div>
                      <div className="text-xs text-neutral-200 flex items-center gap-2 flex-wrap">
                        <span>{w1.name}</span>
                        <span className="text-neutral-600">·</span>
                        <span>{w2.name}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Two Match Options (Random Player Online + Invite Any Player) */}
          <div className="lg:col-span-6 space-y-4">
            {roomError && (
              <div className="rounded-xl bg-red-500/15 border border-red-400/40 px-4 py-2.5 text-xs text-red-200">
                {roomError}
              </div>
            )}

            {/* Incoming Invites Inbox */}
            {mergedInvites.length > 0 && lobbyView === 'MENU' && (
              <div className="rounded-xl bg-sky-500/12 border border-sky-400/45 p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Incoming Battle Invites ({mergedInvites.length})</span>
                </div>
                {mergedInvites.map((inv) => (
                  <div
                    key={inv.roomId}
                    className="flex items-center justify-between gap-3 rounded-lg bg-[#0d121d] border border-white/10 px-3 py-2"
                  >
                    <div className="text-xs">
                      <span className="font-bold text-white">@{inv.fromUsername}</span>
                      <span className="text-neutral-400"> · Hero: {AVENGER_HEROES[inv.heroId as AvengerHeroId]?.name || inv.heroId}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => void handleAcceptInvite(inv)}
                        className="px-3 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-neutral-950 font-bold text-xs cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => void handleDeclineInvite(inv)}
                        className="px-2.5 py-1 rounded-lg bg-[#22293a] text-neutral-300 text-xs cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Queueing / Waiting Active State */}
            {lobbyView === 'QUEUEING' || lobbyView === 'WAITING_INVITE' ? (
              <div className="rounded-2xl bg-[#161d2d] border border-sky-400/45 p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full border-2 border-sky-400 border-t-transparent animate-spin mx-auto" />
                <div>
                  <h3 className="font-display text-3xl font-extrabold text-white">
                    {lobbyView === 'QUEUEING'
                      ? 'SEARCHING RANDOM OPPONENT...'
                      : `INVITED @${waitingTargetName}`}
                  </h3>
                  <p className="text-xs text-neutral-300 mt-1 font-mono">
                    {lobbyView === 'QUEUEING'
                      ? `${queueCount} in queue · ${onlineCount} players online`
                      : `Waiting for @${waitingTargetName} to accept Room ${activeRoomId}`}
                  </p>
                </div>
                <button
                  onClick={handleCancelQueueOrWait}
                  className="px-6 py-2.5 rounded-xl bg-[#252d3f] hover:bg-[#313b52] text-white text-xs font-bold border border-white/15 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                {/* Option 1: VS AI Bot (Instant Practice) */}
                <div className="rounded-xl bg-[#121c22] border border-emerald-400/35 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bot className="w-5 h-5 text-emerald-400" />
                      <h3 className="font-display text-2xl font-extrabold text-white leading-none">
                        VS AI BOT
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-300">Instant Solo Match</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">Difficulty</div>
                      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0b1116] border border-white/10">
                        {(['easy', 'normal', 'boss'] as AiDifficulty[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setAiDifficulty(d)}
                            className={`flex-1 py-1 text-[11px] font-bold uppercase rounded-md transition-colors cursor-pointer ${
                              aiDifficulty === d
                                ? d === 'boss'
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-emerald-500 text-neutral-950'
                                : 'text-neutral-400 hover:text-white'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">AI Brawler</div>
                      <select
                        value={aiHeroChoice}
                        onChange={(e) => setAiHeroChoice(e.target.value as AvengerHeroId | 'random')}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#0b1116] border border-white/10 text-xs text-white font-semibold outline-none focus:border-emerald-400 cursor-pointer"
                      >
                        <option value="random">Random Brawler</option>
                        {AVENGER_HERO_ORDER.map((hid) => (
                          <option key={hid} value={hid}>
                            {AVENGER_HEROES[hid].name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartAiMatch()}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-display text-2xl font-extrabold tracking-wide transition-colors cursor-pointer"
                  >
                    FIGHT AI BOT
                  </button>
                </div>

                {/* Option 2: Random Player Online */}
                <div className="rounded-xl bg-[#151b28] border border-amber-400/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-amber-400" />
                      <h3 className="font-display text-2xl font-extrabold text-white leading-none">
                        RANDOM PLAYER ONLINE
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-neutral-400">
                      {queueCount} waiting
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400">
                    Instantly pair against a live online challenger for 3 escalating rounds. Winner claims +1 Player Head.
                  </p>
                  <button
                    disabled={!wsAuthed}
                    onClick={handleFindRandom}
                    className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 font-display text-2xl font-extrabold tracking-wide transition-colors cursor-pointer"
                  >
                    FIND RANDOM MATCH
                  </button>
                </div>

                {/* Option 2: Invite Any Player */}
                <div className="rounded-xl bg-[#151b28] border border-sky-400/30 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Send className="w-5 h-5 text-sky-400" />
                    <h3 className="font-display text-2xl font-extrabold text-white leading-none">
                      INVITE ANY PLAYER
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-400">
                    Search any registered player by their @username and send a direct battle invite.
                  </p>
                  <form onSubmit={handleLookupPlayer} className="flex items-center gap-2">
                    <div className="flex-1 flex items-center rounded-xl bg-[#0c101a] border border-white/15 px-3 py-2 focus-within:border-sky-400">
                      <span className="text-sky-400 font-mono text-sm mr-1">@</span>
                      <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => {
                          setSearchInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20));
                          setLookupError('');
                        }}
                        placeholder="enter rival username"
                        className="w-full bg-transparent text-white text-xs font-mono outline-none placeholder:text-neutral-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={lookupBusy}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#222a3c] hover:bg-[#2c374f] border border-white/15 text-xs font-bold text-white cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>Find</span>
                    </button>
                  </form>

                  {lookupError && (
                    <p className="text-xs text-red-300">{lookupError}</p>
                  )}

                  {lookupResult && (
                    <div className="rounded-xl bg-[#0d121d] border border-sky-400/35 p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white">@{lookupResult.username}</div>
                        <div className="text-[11px] font-mono text-neutral-400">
                          {lookupResult.displayName} · {lookupResult.pvpHeads} Player Heads
                        </div>
                      </div>
                      <button
                        disabled={!wsAuthed}
                        onClick={() => void handleSendInvite()}
                        className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-neutral-950 font-bold text-xs cursor-pointer"
                      >
                        Send Invite
                      </button>
                    </div>
                  )}

                  {inviteStatusMsg && (
                    <p className="text-xs text-sky-300 font-mono">{inviteStatusMsg}</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
