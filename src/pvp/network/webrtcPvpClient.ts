import type { PvpPresenceRecord, PvpRoomSignalRecord } from '../../services/firebaseBridge';
import { isAvengerHeroId, type AvengerHeroId } from '../config/avengersConfig';
import {
  computeMaxEnergy,
  computeMaxHp,
  getEffectiveStatLevels,
  sanitizeCustomLook,
  sanitizeStatLevels,
  type CustomCharacterConfig,
  type FighterStatLevels,
} from '../config/customCharacter';
import {
  applyWeaponSelection,
  buildSimSnapshot,
  createSimRoom,
  sanitizeInput,
  stepSimRoom,
  type SimRoom,
} from '../engine/pvpSimulation';
import type { ClientToServerMsg, ServerToClientMsg } from '../types/pvpTypes';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

interface FbPvpApi {
  setPvpPresence: (params: {
    username: string;
    heroId: string;
    seekingRandom: boolean;
    roomId?: string;
  }) => Promise<void>;
  clearPvpPresence: () => Promise<void>;
  subscribePvpPresence: (cb: (players: PvpPresenceRecord[]) => void) => () => void;
  createPvpRoomSignal: (payload: {
    roomId: string;
    kind: 'random' | 'invite';
    guestUid: string;
    hostUsername: string;
    guestUsername?: string;
    hostHero: string;
    offerSdp?: string;
    hostCandidates?: string[];
  }) => Promise<void>;
  updatePvpRoomSignal: (
    roomId: string,
    patch: Partial<{
      guestUsername: string;
      guestHero: string;
      offerSdp: string;
      answerSdp: string;
      hostCandidates: string[];
      guestCandidates: string[];
      status: 'waiting' | 'active' | 'closed';
    }>
  ) => Promise<void>;
  getPvpRoomSignal: (roomId: string) => Promise<PvpRoomSignalRecord | null>;
  subscribePvpRoomSignal: (roomId: string, cb: (room: PvpRoomSignalRecord | null) => void) => () => void;
  deletePvpRoomSignal: (roomId: string) => Promise<void>;
}

/**
 * Browser-hosted Avengers PvP transport backed by Firebase Firestore signaling
 * and WebRTC DataChannel. Enables full live online PvP on static hosts
 * (like Cloudflare Workers) with zero separate Node server required.
 */
export class FirebaseWebRtcPvpClient {
  private fb: FbPvpApi;
  private uid: string;
  private username: string;
  private heroId: AvengerHeroId;
  private customLook?: CustomCharacterConfig;
  private statLevels?: FighterStatLevels;
  private emit: (msg: ServerToClientMsg) => void;

  private destroyed = false;
  private seekingRandom = false;
  private activeRoomId: string | null = null;
  private isHost = false;
  private heartbeatTimer: number | null = null;
  private unsubPresence: (() => void) | null = null;
  private unsubRoom: (() => void) | null = null;

  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private addedCandidates = new Set<string>();
  private localCandidates: string[] = [];
  private candidateFlushTimer: number | null = null;

  private simRoom: SimRoom | null = null;
  private simTimer: number | null = null;
  private opponentInfo: {
    uid: string;
    username: string;
    heroId: AvengerHeroId;
    customLook?: CustomCharacterConfig;
    statLevels?: FighterStatLevels;
  } | null = null;
  private latestPresence: PvpPresenceRecord[] = [];
  private matchFoundEmitted = false;
  private startingMatch = false;

  constructor(params: {
    fb: FbPvpApi;
    uid: string;
    username: string;
    heroId: AvengerHeroId;
    customLook?: CustomCharacterConfig;
    statLevels?: FighterStatLevels;
    onMessage: (msg: ServerToClientMsg) => void;
  }) {
    this.fb = params.fb;
    this.uid = params.uid;
    this.username = params.username;
    this.heroId = params.heroId;
    this.customLook = params.heroId === 'custom' ? sanitizeCustomLook(params.customLook) : undefined;
    this.statLevels = params.heroId === 'custom' ? sanitizeStatLevels(params.statLevels) : undefined;
    this.emit = params.onMessage;
  }

  async start(): Promise<void> {
    if (this.destroyed) return;
    await this.fb.setPvpPresence({
      username: this.username,
      heroId: this.heroId,
      seekingRandom: false,
      roomId: '',
    });
    if (this.destroyed) return;

    this.unsubPresence = this.fb.subscribePvpPresence((rows) => {
      if (this.destroyed) return;
      this.latestPresence = rows;
      const onlineCount = Math.max(1, rows.length);
      const queueCount = rows.filter((r) => r.seekingRandom && !r.roomId).length;
      this.emit({ type: 'PRESENCE', onlineCount, queueCount });
      this.tryRandomMatchmaking(rows);
    });

    this.heartbeatTimer = window.setInterval(() => {
      if (this.destroyed) return;
      void this.fb.setPvpPresence({
        username: this.username,
        heroId: this.heroId,
        seekingRandom: this.seekingRandom,
        roomId: this.activeRoomId || '',
      });
    }, 15000);

    window.addEventListener('beforeunload', this.handleBeforeUnload);

    this.emit({
      type: 'AUTH_OK',
      uid: this.uid,
      username: this.username,
      onlineCount: Math.max(1, this.latestPresence.length),
    });
  }

  private handleBeforeUnload = () => {
    void this.fb.clearPvpPresence();
  };

  send(msg: ClientToServerMsg): void {
    if (this.destroyed) return;

    if (msg.type === 'PING') {
      this.emit({ type: 'PONG', t: msg.t });
      return;
    }

    if (msg.type === 'UPDATE_HERO') {
      if (isAvengerHeroId(msg.heroId)) {
        this.heroId = msg.heroId;
        this.customLook = msg.heroId === 'custom' ? sanitizeCustomLook(msg.customLook) : undefined;
        this.statLevels = msg.heroId === 'custom' ? sanitizeStatLevels(msg.statLevels) : undefined;
        void this.fb.setPvpPresence({
          username: this.username,
          heroId: this.heroId,
          seekingRandom: this.seekingRandom,
          roomId: this.activeRoomId || '',
        });
      }
      return;
    }

    if (msg.type === 'FIND_RANDOM') {
      if (isAvengerHeroId(msg.heroId)) {
        this.heroId = msg.heroId;
        this.customLook = msg.heroId === 'custom' ? sanitizeCustomLook(msg.customLook) : undefined;
        this.statLevels = msg.heroId === 'custom' ? sanitizeStatLevels(msg.statLevels) : undefined;
      }
      this.cleanupRoom(false);
      this.seekingRandom = true;
      void this.fb.setPvpPresence({
        username: this.username,
        heroId: this.heroId,
        seekingRandom: true,
        roomId: '',
      });
      this.emit({
        type: 'QUEUE_JOINED',
        position: 1,
        onlineCount: Math.max(1, this.latestPresence.length),
      });
      this.tryRandomMatchmaking(this.latestPresence);
      return;
    }

    if (msg.type === 'CANCEL_QUEUE') {
      this.seekingRandom = false;
      void this.fb.setPvpPresence({
        username: this.username,
        heroId: this.heroId,
        seekingRandom: false,
        roomId: this.activeRoomId || '',
      });
      this.emit({ type: 'QUEUE_LEFT' });
      return;
    }

    if (msg.type === 'CREATE_INVITE_ROOM') {
      if (isAvengerHeroId(msg.heroId)) {
        this.heroId = msg.heroId;
        this.customLook = msg.heroId === 'custom' ? sanitizeCustomLook(msg.customLook) : undefined;
        this.statLevels = msg.heroId === 'custom' ? sanitizeStatLevels(msg.statLevels) : undefined;
      }
      if (!msg.targetUid) {
        this.emit({ type: 'ROOM_ERROR', message: 'Missing invite target player.' });
        return;
      }
      void this.startHostRoom({
        roomId: msg.roomId,
        kind: 'invite',
        guestUid: msg.targetUid,
        guestUsername: '',
      });
      return;
    }

    if (msg.type === 'JOIN_INVITE_ROOM') {
      if (isAvengerHeroId(msg.heroId)) {
        this.heroId = msg.heroId;
        this.customLook = msg.heroId === 'custom' ? sanitizeCustomLook(msg.customLook) : undefined;
        this.statLevels = msg.heroId === 'custom' ? sanitizeStatLevels(msg.statLevels) : undefined;
      }
      void this.joinGuestRoom(msg.roomId);
      return;
    }

    if (msg.type === 'INPUT') {
      if (!this.simRoom && !this.dc) return;
      if (this.isHost && this.simRoom) {
        const me = this.simRoom.fighters[0];
        me.input = sanitizeInput(msg.input, me);
      } else if (!this.isHost && this.dc && this.dc.readyState === 'open') {
        try {
          this.dc.send(JSON.stringify({ type: 'INPUT', input: msg.input }));
        } catch {
          // Ignore transient send failures
        }
      }
      return;
    }

    if (msg.type === 'SELECT_WEAPONS') {
      if (!this.simRoom && !this.dc) return;
      if (this.isHost && this.simRoom) {
        const me = this.simRoom.fighters[0];
        applyWeaponSelection(this.simRoom, me, msg.weaponIds, Boolean(msg.confirm));
      } else if (!this.isHost && this.dc && this.dc.readyState === 'open') {
        try {
          this.dc.send(JSON.stringify(msg));
        } catch {
          // Ignore transient send failures
        }
      }
      return;
    }

    if (msg.type === 'LEAVE_ROOM') {
      this.cleanupRoom(true);
    }
  }

  private tryRandomMatchmaking(rows: PvpPresenceRecord[]): void {
    if (!this.seekingRandom || this.activeRoomId || this.startingMatch) return;

    // If another player already pointed their presence to a room containing us, join it
    const incomingRoom = rows.find(
      (r) =>
        r.uid !== this.uid &&
        r.roomId &&
        r.roomId.includes(this.uid.slice(0, 8)) &&
        r.uid < this.uid
    );
    if (incomingRoom) {
      this.seekingRandom = false;
      void this.joinGuestRoom(incomingRoom.roomId);
      return;
    }

    const candidates = rows.filter(
      (r) => r.uid !== this.uid && r.seekingRandom && !r.roomId && r.username
    );
    if (candidates.length === 0) return;

    const opp = candidates.sort((a, b) => a.uid.localeCompare(b.uid))[0];
    // Deterministic host election prevents duplicate rooms
    if (this.uid < opp.uid) {
      const roomId = `rnd_${this.uid.slice(0, 8)}_${opp.uid.slice(0, 8)}_${Date.now().toString(36)}`;
      this.seekingRandom = false;
      void this.startHostRoom({
        roomId,
        kind: 'random',
        guestUid: opp.uid,
        guestUsername: opp.username,
        guestHero: isAvengerHeroId(opp.heroId) ? opp.heroId : 'crimson',
      });
    } else {
      // Wait for host presence update carrying our roomId
      const hostRow = rows.find(
        (r) => r.uid === opp.uid && r.roomId && r.roomId.startsWith(`rnd_${opp.uid.slice(0, 8)}_${this.uid.slice(0, 8)}_`)
      );
      if (hostRow) {
        this.seekingRandom = false;
        void this.joinGuestRoom(hostRow.roomId);
      }
    }
  }

  private setupPeerConnection(roomId: string, asHost: boolean): RTCPeerConnection {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    this.pc = pc;
    this.addedCandidates.clear();
    this.localCandidates = [];

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || this.destroyed || this.activeRoomId !== roomId) return;
      if (this.localCandidates.length >= 25) return;
      this.localCandidates.push(JSON.stringify(ev.candidate.toJSON()));
      if (this.candidateFlushTimer) clearTimeout(this.candidateFlushTimer);
      this.candidateFlushTimer = window.setTimeout(() => {
        if (this.destroyed || this.activeRoomId !== roomId) return;
        const list = [...this.localCandidates];
        void this.fb.updatePvpRoomSignal(
          roomId,
          asHost ? { hostCandidates: list } : { guestCandidates: list }
        );
      }, 220);
    };

    pc.onconnectionstatechange = () => {
      if (this.destroyed || this.activeRoomId !== roomId) return;
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        if (this.simRoom && this.isHost && !this.simRoom.resultEmitted) {
          this.forfeitMatch(this.uid);
        } else if (!this.matchFoundEmitted) {
          this.emit({ type: 'ROOM_ERROR', message: 'Direct match connection failed. Please retry.' });
          this.cleanupRoom(false);
        }
      }
    };

    return pc;
  }

  private bindDataChannel(channel: RTCDataChannel, roomId: string): void {
    this.dc = channel;

    channel.onopen = () => {
      if (this.destroyed || this.activeRoomId !== roomId) return;
      if (this.isHost) {
        this.beginHostSimulation(roomId);
      } else {
        try {
          channel.send(
            JSON.stringify({
              type: 'CUSTOM_META',
              heroId: this.heroId,
              customLook: this.customLook,
              statLevels: this.statLevels,
            })
          );
        } catch {
          // Ignore transient send failures
        }
      }
    };

    channel.onmessage = (evt) => {
      if (this.destroyed || this.activeRoomId !== roomId) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      if (this.isHost && msg.type === 'CUSTOM_META' && this.simRoom?.fighters[1]) {
        const guest = this.simRoom.fighters[1];
        if (guest.heroId === 'custom' && this.simRoom.phase === 'WEAPON_SELECT') {
          guest.customLook = sanitizeCustomLook(msg.customLook);
          const levels = getEffectiveStatLevels('custom', sanitizeStatLevels(msg.statLevels));
          guest.statLevels = levels;
          guest.armorLevel = levels.armor;
          guest.maxHp = computeMaxHp(390, levels.health);
          guest.hp = guest.maxHp;
          guest.maxEnergy = computeMaxEnergy(100, levels.stamina);
          guest.energy = guest.maxEnergy;
        }
        return;
      }

      if (this.isHost && msg.type === 'INPUT' && this.simRoom?.fighters[1]) {
        const guest = this.simRoom.fighters[1];
        guest.input = sanitizeInput(msg.input as Parameters<typeof sanitizeInput>[0], guest);
      } else if (this.isHost && msg.type === 'SELECT_WEAPONS' && this.simRoom?.fighters[1]) {
        applyWeaponSelection(
          this.simRoom,
          this.simRoom.fighters[1],
          msg.weaponIds,
          Boolean(msg.confirm)
        );
      } else if (!this.isHost) {
        if (msg.type === 'MATCH_FOUND' || msg.type === 'STATE' || msg.type === 'MATCH_RESULT') {
          this.matchFoundEmitted = true;
          this.emit(msg as unknown as ServerToClientMsg);
        }
      }
    };

    channel.onclose = () => {
      if (this.destroyed || this.activeRoomId !== roomId) return;
      if (this.isHost && this.simRoom && !this.simRoom.resultEmitted) {
        this.forfeitMatch(this.uid);
      }
    };
  }

  private async startHostRoom(params: {
    roomId: string;
    kind: 'random' | 'invite';
    guestUid: string;
    guestUsername: string;
    guestHero?: AvengerHeroId;
  }): Promise<void> {
    if (this.startingMatch || this.destroyed) return;
    this.startingMatch = true;
    this.cleanupRoom(false);
    this.activeRoomId = params.roomId;
    this.isHost = true;
    this.matchFoundEmitted = false;
    this.opponentInfo = {
      uid: params.guestUid,
      username: params.guestUsername || 'rival',
      heroId: params.guestHero || 'crimson',
    };

    try {
      const pc = this.setupPeerConnection(params.roomId, true);
      const channel = pc.createDataChannel('pvp', { ordered: false, maxRetransmits: 0 });
      this.bindDataChannel(channel, params.roomId);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      await this.fb.createPvpRoomSignal({
        roomId: params.roomId,
        kind: params.kind,
        guestUid: params.guestUid,
        hostUsername: this.username,
        guestUsername: params.guestUsername,
        hostHero: this.heroId,
        offerSdp: offer.sdp || '',
        hostCandidates: this.localCandidates,
      });

      await this.fb.setPvpPresence({
        username: this.username,
        heroId: this.heroId,
        seekingRandom: false,
        roomId: params.roomId,
      });

      this.emit({ type: 'ROOM_WAITING', roomId: params.roomId, heroId: this.heroId });

      this.unsubRoom = this.fb.subscribePvpRoomSignal(params.roomId, async (room) => {
        if (this.destroyed || this.activeRoomId !== params.roomId || !room || !this.pc) return;
        if (room.guestUsername) {
          this.opponentInfo = {
            uid: room.guestUid,
            username: room.guestUsername,
            heroId: isAvengerHeroId(room.guestHero) ? room.guestHero : 'crimson',
          };
        }
        if (room.answerSdp && !this.pc.currentRemoteDescription) {
          try {
            await this.pc.setRemoteDescription({ type: 'answer', sdp: room.answerSdp });
          } catch {
            // Ignore duplicate remote desc
          }
        }
        for (const candStr of room.guestCandidates) {
          if (this.addedCandidates.has(candStr)) continue;
          this.addedCandidates.add(candStr);
          try {
            await this.pc.addIceCandidate(JSON.parse(candStr) as RTCIceCandidateInit);
          } catch {
            // Ignore late candidate
          }
        }
      });
    } catch (err) {
      this.emit({
        type: 'ROOM_ERROR',
        message: err instanceof Error ? err.message : 'Could not create online room.',
      });
      this.cleanupRoom(false);
    } finally {
      this.startingMatch = false;
    }
  }

  private async joinGuestRoom(roomId: string): Promise<void> {
    if (this.startingMatch || this.destroyed) return;
    this.startingMatch = true;
    this.cleanupRoom(false);
    this.activeRoomId = roomId;
    this.isHost = false;
    this.matchFoundEmitted = false;

    try {
      const roomSnap = await this.fb.getPvpRoomSignal(roomId);
      if (!roomSnap || !roomSnap.offerSdp) {
        this.emit({
          type: 'ROOM_ERROR',
          message: 'Room closed or expired. Please send a fresh invite.',
        });
        this.cleanupRoom(false);
        return;
      }

      const pc = this.setupPeerConnection(roomId, false);
      pc.ondatachannel = (ev) => {
        this.bindDataChannel(ev.channel, roomId);
      };

      await pc.setRemoteDescription({ type: 'offer', sdp: roomSnap.offerSdp });
      for (const candStr of roomSnap.hostCandidates) {
        if (this.addedCandidates.has(candStr)) continue;
        this.addedCandidates.add(candStr);
        try {
          await pc.addIceCandidate(JSON.parse(candStr) as RTCIceCandidateInit);
        } catch {
          // Ignore stale candidate
        }
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await this.fb.updatePvpRoomSignal(roomId, {
        guestUsername: this.username,
        guestHero: this.heroId,
        answerSdp: answer.sdp || '',
        guestCandidates: this.localCandidates,
        status: 'active',
      });

      await this.fb.setPvpPresence({
        username: this.username,
        heroId: this.heroId,
        seekingRandom: false,
        roomId,
      });

      this.unsubRoom = this.fb.subscribePvpRoomSignal(roomId, async (room) => {
        if (this.destroyed || this.activeRoomId !== roomId || !room || !this.pc) return;
        for (const candStr of room.hostCandidates) {
          if (this.addedCandidates.has(candStr)) continue;
          this.addedCandidates.add(candStr);
          try {
            await this.pc.addIceCandidate(JSON.parse(candStr) as RTCIceCandidateInit);
          } catch {
            // Ignore late candidate
          }
        }
      });
    } catch (err) {
      this.emit({
        type: 'ROOM_ERROR',
        message: err instanceof Error ? err.message : 'Could not join online room.',
      });
      this.cleanupRoom(false);
    } finally {
      this.startingMatch = false;
    }
  }

  private beginHostSimulation(roomId: string): void {
    if (this.matchFoundEmitted || !this.opponentInfo) return;
    this.matchFoundEmitted = true;

    const sim = createSimRoom(
      roomId,
      {
        uid: this.uid,
        username: this.username,
        heroId: this.heroId,
        customLook: this.customLook,
        statLevels: this.statLevels,
      },
      this.opponentInfo
    );
    this.simRoom = sim;

    const hostFound: ServerToClientMsg = {
      type: 'MATCH_FOUND',
      roomId,
      youIndex: 0,
      opponentUsername: this.opponentInfo.username,
      opponentHero: this.opponentInfo.heroId,
    };
    const guestFound: ServerToClientMsg = {
      type: 'MATCH_FOUND',
      roomId,
      youIndex: 1,
      opponentUsername: this.username,
      opponentHero: this.heroId,
    };
    this.emit(hostFound);
    this.sendDc(guestFound);

    const dt = 1 / 30;
    this.simTimer = window.setInterval(() => {
      if (this.destroyed || !this.simRoom || this.activeRoomId !== roomId) return;
      const { matchEnded } = stepSimRoom(this.simRoom, dt);
      const snapshot = buildSimSnapshot(this.simRoom);
      const stateMsg: ServerToClientMsg = { type: 'STATE', snapshot };
      this.emit(stateMsg);
      this.sendDc(stateMsg);

      if (matchEnded) {
        this.emitMatchEnd(this.simRoom);
        if (this.simTimer) {
          clearInterval(this.simTimer);
          this.simTimer = null;
        }
        window.setTimeout(() => {
          void this.fb.deletePvpRoomSignal(roomId);
        }, 4000);
      }
    }, 1000 / 30);
  }

  private emitMatchEnd(sim: SimRoom): void {
    if (sim.resultEmitted || !sim.fighters[1]) return;
    sim.resultEmitted = true;
    const f0 = sim.fighters[0];
    const f1 = sim.fighters[1];
    const hostResult: ServerToClientMsg = {
      type: 'MATCH_RESULT',
      roomId: sim.id,
      winnerUid: sim.matchWinnerUid,
      won: sim.matchWinnerUid === f0.uid,
      p1Rounds: f0.roundWins,
      p2Rounds: f1.roundWins,
      reason: sim.winReason || 'rounds',
    };
    const guestResult: ServerToClientMsg = {
      type: 'MATCH_RESULT',
      roomId: sim.id,
      winnerUid: sim.matchWinnerUid,
      won: sim.matchWinnerUid === f1.uid,
      p1Rounds: f0.roundWins,
      p2Rounds: f1.roundWins,
      reason: sim.winReason || 'rounds',
    };
    this.emit(hostResult);
    this.sendDc(guestResult);
  }

  private forfeitMatch(winnerUid: string): void {
    if (!this.simRoom || this.simRoom.resultEmitted) return;
    this.simRoom.phase = 'MATCH_OVER';
    this.simRoom.matchWinnerUid = winnerUid;
    this.simRoom.winReason = 'forfeit';
    const snapshot = buildSimSnapshot(this.simRoom);
    this.emit({ type: 'STATE', snapshot });
    this.emitMatchEnd(this.simRoom);
    if (this.simTimer) {
      clearInterval(this.simTimer);
      this.simTimer = null;
    }
  }

  private sendDc(msg: ServerToClientMsg): void {
    if (this.dc && this.dc.readyState === 'open') {
      try {
        this.dc.send(JSON.stringify(msg));
      } catch {
        // Ignore transient channel error
      }
    }
  }

  private cleanupRoom(notifyRemote: boolean): void {
    if (this.simTimer) {
      clearInterval(this.simTimer);
      this.simTimer = null;
    }
    if (this.candidateFlushTimer) {
      clearTimeout(this.candidateFlushTimer);
      this.candidateFlushTimer = null;
    }
    if (this.unsubRoom) {
      this.unsubRoom();
      this.unsubRoom = null;
    }
    const oldRoomId = this.activeRoomId;
    if (notifyRemote && oldRoomId) {
      void this.fb.deletePvpRoomSignal(oldRoomId);
    }
    if (this.dc) {
      this.dc.onopen = null;
      this.dc.onmessage = null;
      this.dc.onclose = null;
      try {
        this.dc.close();
      } catch {
        // ignore
      }
      this.dc = null;
    }
    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.ondatachannel = null;
      this.pc.onconnectionstatechange = null;
      try {
        this.pc.close();
      } catch {
        // ignore
      }
      this.pc = null;
    }
    this.activeRoomId = null;
    this.simRoom = null;
    this.opponentInfo = null;
    this.matchFoundEmitted = false;
    this.addedCandidates.clear();
    this.localCandidates = [];
  }

  destroy(): void {
    this.destroyed = true;
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.unsubPresence) {
      this.unsubPresence();
      this.unsubPresence = null;
    }
    this.cleanupRoom(true);
    void this.fb.clearPvpPresence();
  }
}
