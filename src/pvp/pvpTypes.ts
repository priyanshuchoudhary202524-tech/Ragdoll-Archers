import type { AvengerHeroId, GunStyle, ProjectileBehavior, WeaponTier } from './avengersConfig';

export interface PvpInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  aimX: number;
  aimY: number;
  firePrimary: boolean;
  fireSecondary: boolean;
  special: boolean;
  activeSlot?: 0 | 1 | 2;
  seq: number;
}

export interface PvpFighterNet {
  uid: string;
  username: string;
  heroId: AvengerHeroId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  aimAngle: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  onGround: boolean;
  isFlying: boolean;
  isGuarding: boolean;
  specialCd: number;
  primaryCd: number;
  secondaryCd: number;
  tertiaryCd?: number;
  invulnTimer: number;
  roundWins: number;
  damageDealt: number;
  alive: boolean;
  hitFlash?: number;
  hitStun?: number;
  recoil?: number;
  lastHitDir?: number;
  activeGunStyle?: GunStyle;
  selectedWeaponIds?: string[];
  weaponsConfirmed?: boolean;
  activeSlot?: 0 | 1 | 2;
}

export interface PvpProjectileNet {
  id: number;
  ownerUid: string;
  behavior: ProjectileBehavior;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  glowColor: string;
  returning?: boolean;
  bouncesLeft?: number;
  age: number;
}

export interface PvpPickupNet {
  id: number;
  x: number;
  y: number;
  kind: 'arc_core';
}

export interface PvpBarrelNet {
  id: number;
  x: number;
  y: number;
  hp: number;
  exploded: boolean;
}

export interface PvpEffectEvent {
  id: number;
  kind:
    | 'explosion'
    | 'lightning'
    | 'beam'
    | 'hit'
    | 'thruster'
    | 'shield_clang'
    | 'ricochet'
    | 'muzzle'
    | 'land'
    | 'ko'
    | 'pickup'
    | 'jump_pad';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  color: string;
  amount?: number;
  crit?: boolean;
  blocked?: boolean;
  vx?: number;
  vy?: number;
  heroId?: AvengerHeroId;
}

export type PvpRoomPhase =
  | 'WAITING_OPPONENT'
  | 'WEAPON_SELECT'
  | 'COUNTDOWN'
  | 'ROUND_ACTIVE'
  | 'ROUND_OVER'
  | 'MATCH_OVER';

export interface PvpSnapshot {
  roomId: string;
  phase: PvpRoomPhase;
  round: number;
  totalRounds: number;
  tier: WeaponTier;
  phaseTimer: number;
  roundWinnerUid: string | null;
  matchWinnerUid: string | null;
  winReason: 'rounds' | 'damage_tiebreak' | 'forfeit' | null;
  fighters: [PvpFighterNet, PvpFighterNet];
  projectiles: PvpProjectileNet[];
  pickups: PvpPickupNet[];
  barrels?: PvpBarrelNet[];
  events: PvpEffectEvent[];
}

export interface PvpLiveInvite {
  inviteId?: string;
  roomId: string;
  fromUid: string;
  fromUsername: string;
  heroId: AvengerHeroId;
}

export type ClientToServerMsg =
  | { type: 'AUTH'; token: string; username: string; heroId: AvengerHeroId }
  | { type: 'UPDATE_HERO'; heroId: AvengerHeroId }
  | { type: 'FIND_RANDOM'; heroId: AvengerHeroId }
  | { type: 'CANCEL_QUEUE' }
  | { type: 'CREATE_INVITE_ROOM'; roomId: string; heroId: AvengerHeroId; targetUid?: string; inviteId?: string }
  | { type: 'JOIN_INVITE_ROOM'; roomId: string; heroId: AvengerHeroId }
  | { type: 'INPUT'; input: PvpInputState }
  | { type: 'SELECT_WEAPONS'; weaponIds: string[]; confirm?: boolean }
  | { type: 'LEAVE_ROOM' }
  | { type: 'PING'; t: number };

export type ServerToClientMsg =
  | { type: 'AUTH_OK'; uid: string; username: string; onlineCount: number }
  | { type: 'AUTH_ERROR'; message: string }
  | { type: 'PRESENCE'; onlineCount: number; queueCount: number }
  | { type: 'QUEUE_JOINED'; position: number; onlineCount: number }
  | { type: 'QUEUE_LEFT' }
  | { type: 'LIVE_INVITE'; invite: PvpLiveInvite }
  | { type: 'ROOM_WAITING'; roomId: string; heroId: AvengerHeroId }
  | { type: 'MATCH_FOUND'; roomId: string; youIndex: 0 | 1; opponentUsername: string; opponentHero: AvengerHeroId }
  | { type: 'STATE'; snapshot: PvpSnapshot }
  | { type: 'MATCH_RESULT'; roomId: string; winnerUid: string | null; won: boolean; p1Rounds: number; p2Rounds: number; reason: string }
  | { type: 'ROOM_ERROR'; message: string }
  | { type: 'PONG'; t: number };
