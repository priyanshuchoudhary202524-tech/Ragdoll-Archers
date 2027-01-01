import {
  AVENGER_HEROES,
  PVP_ARENA_HEIGHT,
  PVP_ARENA_WIDTH,
  PVP_FIGHTER_HALF_W,
  PVP_FIGHTER_HEIGHT,
  PVP_FLOOR_Y,
  PVP_GRAVITY,
  PVP_JUMP_PADS,
  PVP_PLATFORMS,
  PVP_ROUND_DURATION_SEC,
  PVP_ROUND_SAWS,
  PVP_ROUND_SPIKES,
  PVP_ROUNDS_TO_WIN,
  PVP_TOTAL_ROUNDS,
  PVP_WEAPON_SELECT_SEC,
  TIER_WEAPON_POOL,
  getDefaultLoadout,
  getWeaponById,
  tierForRound,
  type ArenaPlatform,
  type AvengerHeroId,
  type AvengerWeaponDef,
  type GunStyle,
  type WeaponTier,
} from '../config/avengersConfig';
import {
  computeArmorReduction,
  computeEnergyRegen,
  computeMaxEnergy,
  computeMaxHp,
  getEffectiveStatLevels,
  sanitizeCustomLook,
  type CustomCharacterConfig,
  type FighterStatLevels,
} from '../config/customCharacter';
import type {
  PvpBarrelNet,
  PvpEffectEvent,
  PvpFighterNet,
  PvpInputState,
  PvpPickupNet,
  PvpProjectileNet,
  PvpRoomPhase,
  PvpSnapshot,
} from '../types/pvpTypes';

export interface SimFighter extends PvpFighterNet {
  airJumpsLeft: number;
  prevUp: boolean;
  prevSpecial: boolean;
  dropThroughTimer: number;
  hitFlash: number;
  hitStun: number;
  recoil: number;
  lastHitDir: number;
  activeGunStyle: GunStyle;
  tertiaryCd: number;
  selectedWeaponIds: string[];
  weaponsConfirmed: boolean;
  activeSlot: 0 | 1 | 2;
  hazardCooldown: number;
  lastStandUsed?: boolean;
  lastStandActive?: boolean;
  fireBufferTimer?: number;
  secBufferTimer?: number;
  prevDash?: boolean;
  airDashReady?: boolean;
  dashCd?: number;
  dashTimer?: number;
  comboCount?: number;
  comboTimer?: number;
  overdriveTimer?: number;
  shieldHp?: number;
  customLook?: CustomCharacterConfig;
  statLevels: FighterStatLevels;
  armorLevel: number;
  input: PvpInputState;
}

export interface SimProjectile extends PvpProjectileNet {
  damage: number;
  gravity: number;
  splashRadius: number;
  homingTurnRate: number;
  knockback: number;
  ttlSec: number;
  hitUids: Set<string>;
}

export interface SimRoom {
  id: string;
  phase: PvpRoomPhase;
  round: number;
  tier: WeaponTier;
  phaseTimer: number;
  roundWinnerUid: string | null;
  matchWinnerUid: string | null;
  winReason: 'rounds' | 'damage_tiebreak' | 'forfeit' | null;
  fighters: [SimFighter, SimFighter | null];
  projectiles: SimProjectile[];
  pickups: PvpPickupNet[];
  barrels: PvpBarrelNet[];
  events: PvpEffectEvent[];
  nextEntityId: number;
  pickupSpawnTimer: number;
  barrelSpawnTimer?: number;
  suddenDeathActive?: boolean;
  lastCountdownBeep?: number;
  pickupCycleIndex?: number;
  resultEmitted: boolean;
}

const ARENA_LEFT = 52;
const ARENA_RIGHT = PVP_ARENA_WIDTH - 52;
const FIGHTER_HALF_W = PVP_FIGHTER_HALF_W;
const FIGHTER_HEIGHT = PVP_FIGHTER_HEIGHT;
const FLOOR_Y = PVP_FLOOR_Y;

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function defaultInput(facing: 1 | -1): PvpInputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    aimX: facing > 0 ? 1100 : 500,
    aimY: 640,
    firePrimary: false,
    fireSecondary: false,
    special: false,
    dash: false,
    activeSlot: 0,
    seq: 0,
  };
}

export function sanitizeInput(raw: Partial<PvpInputState> | null | undefined, fighter: SimFighter): PvpInputState {
  if (!raw || typeof raw !== 'object') return fighter.input;
  const rawSlot = raw.activeSlot;
  const activeSlot: 0 | 1 | 2 = rawSlot === 1 ? 1 : rawSlot === 2 ? 2 : 0;
  return {
    left: Boolean(raw.left),
    right: Boolean(raw.right),
    up: Boolean(raw.up),
    down: Boolean(raw.down),
    aimX: typeof raw.aimX === 'number' && Number.isFinite(raw.aimX) ? clamp(raw.aimX, 0, PVP_ARENA_WIDTH) : fighter.x,
    aimY: typeof raw.aimY === 'number' && Number.isFinite(raw.aimY) ? clamp(raw.aimY, 0, PVP_ARENA_HEIGHT) : fighter.y - 45,
    firePrimary: Boolean(raw.firePrimary),
    fireSecondary: Boolean(raw.fireSecondary),
    special: Boolean(raw.special),
    dash: Boolean(raw.dash),
    activeSlot,
    seq: typeof raw.seq === 'number' && Number.isFinite(raw.seq) ? raw.seq : 0,
  };
}

export function createSimFighter(
  uid: string,
  username: string,
  heroId: AvengerHeroId,
  slotIndex: 0 | 1,
  preserveScore?: { roundWins: number; damageDealt: number },
  tier: WeaponTier = 1,
  fighterMeta?: { customLook?: CustomCharacterConfig; statLevels?: FighterStatLevels }
): SimFighter {
  const hero = AVENGER_HEROES[heroId];
  const statLevels = getEffectiveStatLevels(heroId, fighterMeta?.statLevels);
  const customLook = heroId === 'custom' ? sanitizeCustomLook(fighterMeta?.customLook) : undefined;
  const maxHp = computeMaxHp(hero.maxHp, statLevels.health);
  const maxEnergy = computeMaxEnergy(hero.maxEnergy, statLevels.stamina);
  const x = slotIndex === 0 ? 520 : PVP_ARENA_WIDTH - 520;
  const y = FLOOR_Y;
  const facing: 1 | -1 = slotIndex === 0 ? 1 : -1;
  const defaultIds = getDefaultLoadout(tier);
  const firstWeapon = getWeaponById(defaultIds[0], tier);
  return {
    uid,
    username,
    heroId,
    x,
    y,
    vx: 0,
    vy: 0,
    facing,
    aimAngle: facing === 1 ? 0 : Math.PI,
    hp: maxHp,
    maxHp,
    energy: maxEnergy,
    maxEnergy,
    onGround: true,
    isFlying: false,
    isGuarding: false,
    specialCd: 0,
    primaryCd: 0,
    secondaryCd: 0,
    tertiaryCd: 0,
    invulnTimer: 0,
    roundWins: preserveScore?.roundWins ?? 0,
    damageDealt: preserveScore?.damageDealt ?? 0,
    alive: true,
    airJumpsLeft: hero.extraJumps,
    prevUp: false,
    prevSpecial: false,
    dropThroughTimer: 0,
    hitFlash: 0,
    hitStun: 0,
    recoil: 0,
    lastHitDir: 1,
    activeGunStyle: firstWeapon.gunStyle,
    selectedWeaponIds: [...defaultIds],
    weaponsConfirmed: false,
    activeSlot: 0,
    hazardCooldown: 0,
    lastStandActive: false,
    fireBufferTimer: 0,
    secBufferTimer: 0,
    prevDash: false,
    airDashReady: true,
    dashCd: 0,
    dashTimer: 0,
    comboCount: 0,
    comboTimer: 0,
    overdriveTimer: 0,
    shieldHp: 0,
    customLook,
    statLevels,
    armorLevel: statLevels.armor,
    input: defaultInput(facing),
  };
}

export function applyWeaponSelection(
  room: SimRoom,
  fighter: SimFighter,
  weaponIds: unknown,
  confirm = false
): void {
  if (room.phase !== 'WEAPON_SELECT') return;
  const allowedIds = new Set(TIER_WEAPON_POOL[room.tier].map((w) => w.id));
  const picked: string[] = [];
  if (Array.isArray(weaponIds)) {
    for (const raw of weaponIds) {
      if (typeof raw === 'string' && allowedIds.has(raw) && !picked.includes(raw)) {
        picked.push(raw);
        if (picked.length >= 3) break;
      }
    }
  }
  if (confirm) {
    for (const defId of getDefaultLoadout(room.tier)) {
      if (picked.length >= 3) break;
      if (!picked.includes(defId)) picked.push(defId);
    }
    for (const w of TIER_WEAPON_POOL[room.tier]) {
      if (picked.length >= 3) break;
      if (!picked.includes(w.id)) picked.push(w.id);
    }
    fighter.weaponsConfirmed = true;
  } else {
    fighter.weaponsConfirmed = false;
  }
  if (picked.length > 0) {
    fighter.selectedWeaponIds = picked;
    fighter.activeSlot = 0;
    fighter.activeGunStyle = getWeaponById(picked[0], room.tier).gunStyle;
  }
}

function finalizeFighterLoadout(fighter: SimFighter, tier: WeaponTier): void {
  const allowedIds = new Set(TIER_WEAPON_POOL[tier].map((w) => w.id));
  const next: string[] = [];
  for (const id of fighter.selectedWeaponIds) {
    if (allowedIds.has(id) && !next.includes(id)) next.push(id);
    if (next.length >= 3) break;
  }
  for (const defId of getDefaultLoadout(tier)) {
    if (next.length >= 3) break;
    if (!next.includes(defId)) next.push(defId);
  }
  fighter.selectedWeaponIds = next;
  fighter.weaponsConfirmed = true;
  fighter.activeSlot = 0;
  fighter.activeGunStyle = getWeaponById(next[0], tier).gunStyle;
}

export function createRoundBarrels(): PvpBarrelNet[] {
  return [
    { id: 1, x: 880, y: FLOOR_Y - 34, hp: 28, exploded: false },
    { id: 2, x: 1360, y: FLOOR_Y - 34, hp: 28, exploded: false },
    { id: 3, x: 1840, y: FLOOR_Y - 34, hp: 28, exploded: false },
    { id: 4, x: 2320, y: FLOOR_Y - 34, hp: 28, exploded: false },
  ];
}

export function createSimRoom(
  id: string,
  host: { uid: string; username: string; heroId: AvengerHeroId; customLook?: CustomCharacterConfig; statLevels?: FighterStatLevels },
  guest: { uid: string; username: string; heroId: AvengerHeroId; customLook?: CustomCharacterConfig; statLevels?: FighterStatLevels }
): SimRoom {
  const tier = tierForRound(1);
  return {
    id,
    phase: 'WEAPON_SELECT',
    round: 1,
    tier,
    phaseTimer: PVP_WEAPON_SELECT_SEC,
    roundWinnerUid: null,
    matchWinnerUid: null,
    winReason: null,
    fighters: [
      createSimFighter(host.uid, host.username, host.heroId, 0, undefined, tier, {
        customLook: host.customLook,
        statLevels: host.statLevels,
      }),
      createSimFighter(guest.uid, guest.username, guest.heroId, 1, undefined, tier, {
        customLook: guest.customLook,
        statLevels: guest.statLevels,
      }),
    ],
    projectiles: [],
    pickups: [{ id: 9001, x: Math.round(PVP_ARENA_WIDTH * 0.5), y: FLOOR_Y - 210, kind: 'arc_core' }],
    barrels: createRoundBarrels(),
    events: [],
    nextEntityId: 1,
    pickupSpawnTimer: 8.5,
    barrelSpawnTimer: 16,
    suddenDeathActive: false,
    lastCountdownBeep: 3,
    pickupCycleIndex: 0,
    resultEmitted: false,
  };
}

function emitEvent(room: SimRoom, event: Omit<PvpEffectEvent, 'id'>): void {
  room.events.push({ ...event, id: room.nextEntityId++ });
}

interface RayHit {
  t: number;
  x: number;
  y: number;
  nx: number;
  ny: number;
}

/**
 * Exact slab-method swept segment vs axis-aligned bounding box test.
 * Guarantees fast projectiles NEVER tunnel through platforms or blocks.
 */
function intersectSegmentAABB(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  box: { x: number; y: number; w: number; h: number },
  pad: number
): RayHit | null {
  const minX = box.x - pad;
  const maxX = box.x + box.w + pad;
  const minY = box.y - pad;
  const maxY = box.y + box.h + pad;
  const dx = x2 - x1;
  const dy = y2 - y1;

  let tMin = 0;
  let tMax = 1;
  let nx = 0;
  let ny = 0;

  if (Math.abs(dx) < 1e-6) {
    if (x1 < minX || x1 > maxX) return null;
  } else {
    let t1 = (minX - x1) / dx;
    let t2 = (maxX - x1) / dx;
    let side = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      side = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      nx = side;
      ny = 0;
    }
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < 1e-6) {
    if (y1 < minY || y1 > maxY) return null;
  } else {
    let t1 = (minY - y1) / dy;
    let t2 = (maxY - y1) / dy;
    let side = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      side = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      nx = 0;
      ny = side;
    }
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (tMin < 0 || tMin > 1) return null;
  return {
    t: tMin,
    x: x1 + dx * tMin,
    y: y1 + dy * tMin,
    nx,
    ny,
  };
}

/**
 * Closest point distance squared from a segment to a circle/point.
 * Guarantees beams, arrows, and missiles NEVER tunnel through a fighter.
 */
function distSqPointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  const cx = x1 + vx * t;
  const cy = y1 + vy * t;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

/**
 * Raycast against arena platforms & walls for full-length beams (Unibeam, Thermite Rail, Kinetic Overload).
 */
function traceBeamEndpoint(
  x1: number,
  y1: number,
  angle: number,
  maxDist: number,
  enemy: SimFighter
): { x: number; y: number; hitEnemy: boolean; isHeadshot: boolean } {
  const endX = x1 + Math.cos(angle) * maxDist;
  const endY = y1 + Math.sin(angle) * maxDist;
  let bestT = 1;
  let hitEnemy = false;
  let isHeadshot = false;

  // World walls & ceiling/floor
  if (endX < ARENA_LEFT) bestT = Math.min(bestT, (ARENA_LEFT - x1) / (endX - x1));
  if (endX > ARENA_RIGHT) bestT = Math.min(bestT, (ARENA_RIGHT - x1) / (endX - x1));
  if (endY > FLOOR_Y) bestT = Math.min(bestT, (FLOOR_Y - y1) / (endY - y1));
  if (endY < 20) bestT = Math.min(bestT, (20 - y1) / (endY - y1));

  for (const plat of PVP_PLATFORMS) {
    const hit = intersectSegmentAABB(x1, y1, endX, endY, plat, 2);
    if (hit && hit.t < bestT && hit.t > 0.015) {
      bestT = hit.t;
    }
  }

  if (enemy.alive) {
    const bodyBox = { x: enemy.x - 28, y: enemy.y - 122, w: 56, h: 122 };
    const hit = intersectSegmentAABB(x1, y1, endX, endY, bodyBox, 12);
    if (hit && hit.t <= bestT) {
      bestT = hit.t;
      hitEnemy = true;
      isHeadshot = hit.y <= enemy.y - 84;
    }
  }

  return {
    x: x1 + (endX - x1) * bestT,
    y: y1 + (endY - y1) * bestT,
    hitEnemy,
    isHeadshot,
  };
}

function applyDamage(
  room: SimRoom,
  attacker: SimFighter,
  target: SimFighter,
  rawDamage: number,
  knockbackX: number,
  knockbackY: number,
  isHeadshot: boolean,
  impactX?: number,
  impactY?: number
): void {
  if (!target.alive || target.invulnTimer > 0 || room.phase !== 'ROUND_ACTIVE') return;
  const isSelfHit = attacker.uid === target.uid;

  // Punchier global combat scaling + Combo + Overdrive + Sudden Death + Air Juggle!
  const comboCount = !isSelfHit ? (attacker.comboCount ?? 0) : 0;
  const comboMult = 1 + Math.min(0.4, comboCount * 0.08);
  const overdriveMult = !isSelfHit && (attacker.overdriveTimer ?? 0) > 0 ? 1.25 : 1;
  const suddenMult = room.suddenDeathActive ? 1.35 : 1;
  const airJuggleBonus = !isSelfHit && !target.onGround && (target.hitStun ?? 0) > 0.04;
  const juggleMult = airJuggleBonus ? 1.15 : 1;

  const armorReduction = computeArmorReduction(target.armorLevel ?? 0);
  let dmg = rawDamage * 1.28 * (isHeadshot ? 1.32 : 1) * comboMult * overdriveMult * suddenMult * juggleMult * (1 - armorReduction);
  const blocked = target.isGuarding;
  if (blocked) {
    dmg *= 0.36;
    emitEvent(room, {
      kind: 'shield_clang',
      x: impactX ?? target.x,
      y: impactY ?? target.y - 46,
      radius: 42,
      color: '#60a5fa',
      blocked: true,
    });
  }

  let applied = Math.max(1, Math.round(dmg));

  // Absorb damage with active energy shield bubble first
  if ((target.shieldHp ?? 0) > 0 && !blocked) {
    const curShield = target.shieldHp ?? 0;
    const absorbed = Math.min(curShield, applied);
    target.shieldHp = Math.max(0, curShield - absorbed);
    applied -= absorbed;
    emitEvent(room, {
      kind: 'shield_clang',
      x: impactX ?? target.x,
      y: impactY ?? target.y - 68,
      radius: 56,
      color: '#38bdf8',
      blocked: true,
    });
    if (target.shieldHp <= 0 && curShield > 0) {
      emitEvent(room, {
        kind: 'callout',
        x: target.x,
        y: target.y - 135,
        radius: 0,
        color: '#38bdf8',
        text: 'SHIELD BREAK!',
      });
    }
  }

  target.hp = Math.max(0, target.hp - applied);
  if (!isSelfHit) {
    attacker.damageDealt += Math.max(1, Math.round(dmg));
    const nextCombo = (attacker.comboTimer ?? 0) > 0 ? (attacker.comboCount ?? 0) + 1 : 1;
    attacker.comboCount = nextCombo;
    attacker.comboTimer = 2.6;
    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + (isHeadshot ? 8 : 4));
    if (nextCombo === 3 || nextCombo === 5 || nextCombo === 7 || (nextCombo > 7 && nextCombo % 3 === 0)) {
      const label =
        nextCombo >= 7
          ? `GODLIKE x${nextCombo}!`
          : nextCombo >= 5
            ? `ON FIRE x${nextCombo}!`
            : `COMBO x${nextCombo}!`;
      emitEvent(room, {
        kind: 'combo',
        x: target.x,
        y: target.y - 152,
        radius: 52,
        color: nextCombo >= 5 ? '#fb923c' : '#fde047',
        amount: nextCombo,
        text: label,
      });
    } else if (airJuggleBonus && !blocked && Math.random() < 0.55) {
      emitEvent(room, {
        kind: 'callout',
        x: target.x,
        y: target.y - 122,
        radius: 0,
        color: '#38bdf8',
        text: 'AIR JUGGLE!',
      });
    }
  }

  const kbScale = blocked ? 0.32 : 1.08;
  target.vx = clamp(target.vx + knockbackX * kbScale, -960, 960);
  target.vy = clamp(target.vy + knockbackY * kbScale, -800, 800);
  if (Math.abs(knockbackY * kbScale) > 110) {
    target.onGround = false;
  }

  target.hitFlash = 1.0;
  target.hitStun = Math.min(0.46, (blocked ? 0.08 : 0.18) + Math.abs(knockbackX) * 0.00032);
  target.lastHitDir = knockbackX >= 0 ? 1 : -1;

  emitEvent(room, {
    kind: 'hit',
    x: impactX ?? target.x,
    y: impactY ?? target.y - (isHeadshot ? 68 : 44),
    radius: isHeadshot ? 40 : 24,
    color: isHeadshot ? '#facc15' : blocked ? '#93c5fd' : '#fb7185',
    amount: Math.max(1, Math.round(dmg)),
    crit: (isHeadshot || airJuggleBonus) && !blocked,
    blocked,
    vx: knockbackX,
    vy: knockbackY,
  });

  if (target.hp <= 0) {
    target.alive = false;
    emitEvent(room, {
      kind: 'ko',
      x: target.x,
      y: target.y - 42,
      radius: 125,
      color: AVENGER_HEROES[target.heroId].accentColor,
      vx: clamp(knockbackX * 1.45 + target.vx * 0.65, -860, 860),
      vy: Math.min(-340, knockbackY * 1.2 - 170),
      heroId: target.heroId,
    });
  }
}

function triggerExplosion(
  room: SimRoom,
  owner: SimFighter,
  enemy: SimFighter,
  x: number,
  y: number,
  radius: number,
  damage: number,
  knockback: number,
  color: string,
  kind: 'explosion' | 'lightning' = 'explosion'
): void {
  emitEvent(room, {
    kind,
    x,
    y,
    x2: kind === 'lightning' ? x : undefined,
    y2: kind === 'lightning' ? y : undefined,
    radius,
    color,
  });
  if (enemy.alive) {
    const d = Math.hypot(enemy.x - x, enemy.y - 42 - y);
    if (d <= radius + 28) {
      const falloff = clamp(1 - d / (radius + 60) * 0.45, 0.55, 1);
      const dir = enemy.x >= x ? 1 : -1;
      applyDamage(
        room,
        owner,
        enemy,
        damage * falloff,
        dir * knockback * falloff,
        -260 * falloff,
        false,
        enemy.x,
        enemy.y - 42
      );
    }
  }
}

function spawnWeaponProjectiles(
  room: SimRoom,
  shooter: SimFighter,
  enemy: SimFighter,
  weapon: AvengerWeaponDef
): void {
  const angle = shooter.aimAngle;
  const originX = shooter.x;
  const originY = shooter.y - 76;
  let muzzleX = clamp(originX + Math.cos(angle) * 58, ARENA_LEFT + 10, ARENA_RIGHT - 10);
  let muzzleY = clamp(originY + Math.sin(angle) * 44, 24, FLOOR_Y - 12);

  // Pull muzzle back if a solid crate or wall sits between shoulder and barrel tip
  for (const plat of PVP_PLATFORMS) {
    if (plat.oneWay) continue;
    const hit = intersectSegmentAABB(originX, originY, muzzleX, muzzleY, plat, 2);
    if (hit && hit.t > 0.01 && hit.t < 1) {
      muzzleX = originX + (muzzleX - originX) * Math.max(0.05, hit.t - 0.12);
      muzzleY = originY + (muzzleY - originY) * Math.max(0.05, hit.t - 0.12);
    }
  }
  shooter.activeGunStyle = weapon.gunStyle;

  // Physical recoil impulse on heavy weapons
  const recoilKick =
    weapon.behavior === 'unibeam' ? 220 :
    weapon.behavior === 'rocket' ? 155 :
    weapon.behavior === 'homing_missile' || weapon.behavior === 'pixel_drone' ? 96 :
    weapon.behavior === 'frost_orb' ? 110 : 46;
  shooter.vx = clamp(shooter.vx - Math.cos(angle) * recoilKick, -900, 900);
  shooter.vy = clamp(shooter.vy - Math.sin(angle) * recoilKick * 0.35, -750, 750);
  shooter.recoil = 1.0;

  emitEvent(room, {
    kind: 'muzzle',
    x: muzzleX,
    y: muzzleY,
    x2: muzzleX + Math.cos(angle) * 28,
    y2: muzzleY + Math.sin(angle) * 28,
    radius: weapon.behavior === 'unibeam' ? 48 : weapon.behavior === 'rocket' ? 30 : 20,
    color: weapon.glowColor,
    heroId: shooter.heroId,
    weaponStyle: weapon.gunStyle,
  });

  // Instant Sky Pillar (Thor Bifrost)
  if (weapon.behavior === 'sky_lightning') {
    const targetX = clamp(shooter.input.aimX, ARENA_LEFT + 20, ARENA_RIGHT - 20);
    const strikeY = clamp(shooter.input.aimY, 160, FLOOR_Y);
    // Find platform surface under cursor so lightning slams solidly onto it
    let groundY = FLOOR_Y;
    for (const plat of PVP_PLATFORMS) {
      if (targetX >= plat.x && targetX <= plat.x + plat.w && plat.y >= strikeY - 40 && plat.y < groundY) {
        groundY = plat.y;
      }
    }
    emitEvent(room, {
      kind: 'lightning',
      x: targetX,
      y: 0,
      x2: targetX,
      y2: groundY,
      radius: weapon.splashRadius,
      color: weapon.glowColor,
    });
    const distX = Math.abs(enemy.x - targetX);
    if (distX <= weapon.splashRadius + 24 && enemy.y <= groundY + 40 && enemy.y >= groundY - 260) {
      const dir = enemy.x >= targetX ? 1 : -1;
      applyDamage(room, shooter, enemy, weapon.damage, dir * weapon.knockback, -340, false, enemy.x, enemy.y - 44);
    }
    return;
  }

  // Instant Hitscan Blazing Beam (Iron Man Unibeam, Cap Kinetic Slam, Hawkeye Thermite Rail)
  if (weapon.behavior === 'unibeam') {
    const beam = traceBeamEndpoint(muzzleX, muzzleY, angle, 1500, enemy);
    emitEvent(room, {
      kind: 'beam',
      x: muzzleX,
      y: muzzleY,
      x2: beam.x,
      y2: beam.y,
      radius: weapon.radius * 1.45,
      color: weapon.color,
      heroId: shooter.heroId,
    });
    emitEvent(room, {
      kind: 'explosion',
      x: beam.x,
      y: beam.y,
      radius: weapon.splashRadius,
      color: weapon.glowColor,
    });
    if (beam.hitEnemy) {
      const dirX = Math.cos(angle) >= 0 ? 1 : -1;
      applyDamage(
        room,
        shooter,
        enemy,
        weapon.damage,
        dirX * weapon.knockback,
        -240,
        beam.isHeadshot,
        beam.x,
        beam.y
      );
    } else if (weapon.splashRadius > 0 && enemy.alive) {
      const d = Math.hypot(enemy.x - beam.x, enemy.y - 42 - beam.y);
      if (d <= weapon.splashRadius + 24) {
        const dir = enemy.x >= beam.x ? 1 : -1;
        applyDamage(room, shooter, enemy, weapon.damage * 0.65, dir * weapon.knockback * 0.7, -220, false, enemy.x, enemy.y - 42);
      }
    }
    return;
  }

  // Instant Forked Chain Lightning (Thor Tier 2)
  if (weapon.behavior === 'lightning_bolt') {
    const beam = traceBeamEndpoint(muzzleX, muzzleY, angle, 920, enemy);
    emitEvent(room, {
      kind: 'lightning',
      x: muzzleX,
      y: muzzleY,
      x2: beam.x,
      y2: beam.y,
      radius: weapon.splashRadius,
      color: weapon.glowColor,
    });
    if (beam.hitEnemy) {
      const dir = Math.cos(angle) >= 0 ? 1 : -1;
      applyDamage(room, shooter, enemy, weapon.damage, dir * weapon.knockback, -180, beam.isHeadshot, beam.x, beam.y);
    } else if (enemy.alive) {
      // Generous electric arc snap near endpoint
      const d = Math.hypot(enemy.x - beam.x, enemy.y - 44 - beam.y);
      if (d <= weapon.splashRadius + 30) {
        emitEvent(room, {
          kind: 'lightning',
          x: beam.x,
          y: beam.y,
          x2: enemy.x,
          y2: enemy.y - 44,
          radius: 42,
          color: '#7dd3fc',
        });
        const dir = enemy.x >= beam.x ? 1 : -1;
        applyDamage(room, shooter, enemy, weapon.damage * 0.85, dir * weapon.knockback, -160, false, enemy.x, enemy.y - 44);
      }
    }
    return;
  }

  for (let i = 0; i < weapon.burstCount; i++) {
    const offset =
      weapon.burstCount === 1
        ? (Math.random() - 0.5) * weapon.spreadRad
        : (i / (weapon.burstCount - 1) - 0.5) * weapon.spreadRad;
    const shotAngle = angle + offset;
    room.projectiles.push({
      id: room.nextEntityId++,
      ownerUid: shooter.uid,
      behavior: weapon.behavior,
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(shotAngle) * weapon.speed,
      vy: Math.sin(shotAngle) * weapon.speed,
      radius: weapon.radius,
      color: weapon.color,
      glowColor: weapon.glowColor,
      returning: false,
      bouncesLeft: weapon.bounces,
      age: 0,
      damage: weapon.damage,
      gravity: weapon.gravity,
      splashRadius: weapon.splashRadius,
      homingTurnRate: weapon.homingTurnRate,
      knockback: weapon.knockback,
      ttlSec: weapon.ttlSec,
      hitUids: new Set<string>(),
    });
  }
}

function triggerSpecial(room: SimRoom, fighter: SimFighter, enemy: SimFighter): void {
  const hero = AVENGER_HEROES[fighter.heroId];
  if (fighter.specialCd > 0 || fighter.energy < hero.specialEnergyCost) return;
  fighter.energy -= hero.specialEnergyCost;
  fighter.specialCd = hero.specialCooldownSec;

  const angle = fighter.aimAngle;
  if (fighter.heroId === 'ratmech') {
    fighter.vx = Math.cos(angle) * 860;
    fighter.vy = Math.sin(angle) * 580 - 120;
    fighter.invulnTimer = 0.36;
    fighter.onGround = false;
    emitEvent(room, {
      kind: 'thruster',
      x: fighter.x,
      y: fighter.y - 54,
      radius: 105,
      color: '#38bdf8',
      vx: -Math.cos(angle) * 400,
      vy: -Math.sin(angle) * 400,
    });
    const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
    if (dist < 155) {
      applyDamage(room, fighter, enemy, 30, Math.cos(angle) * 480, -280, false, enemy.x, enemy.y - 56);
    }
  } else if (fighter.heroId === 'crimson') {
    fighter.vy = fighter.onGround ? -380 : 720;
    fighter.invulnTimer = 0.32;
    emitEvent(room, {
      kind: 'lightning',
      x: fighter.x,
      y: Math.max(0, fighter.y - 420),
      x2: fighter.x,
      y2: fighter.y,
      radius: 175,
      color: '#f87171',
    });
    emitEvent(room, {
      kind: 'explosion',
      x: fighter.x,
      y: fighter.y,
      radius: 155,
      color: '#ef4444',
    });
    const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
    if (dist < 190) {
      const dir = enemy.x >= fighter.x ? 1 : -1;
      applyDamage(room, fighter, enemy, 38, dir * 560, -340, false, enemy.x, enemy.y - 54);
    }
  } else if (fighter.heroId === 'trident') {
    fighter.invulnTimer = 0.6;
    emitEvent(room, {
      kind: 'shield_clang',
      x: fighter.x,
      y: fighter.y - 56,
      radius: 145,
      color: '#38bdf8',
    });
    emitEvent(room, {
      kind: 'lightning',
      x: fighter.x,
      y: Math.max(0, fighter.y - 360),
      x2: fighter.x,
      y2: fighter.y - 10,
      radius: 140,
      color: '#67e8f9',
    });
    for (const proj of room.projectiles) {
      if (proj.ownerUid !== fighter.uid && Math.hypot(proj.x - fighter.x, proj.y - (fighter.y - 56)) < 155) {
        proj.ownerUid = fighter.uid;
        proj.vx = -proj.vx * 1.25;
        proj.vy = -proj.vy * 1.25;
        proj.damage = Math.round(proj.damage * 1.25);
        proj.hitUids.clear();
        emitEvent(room, { kind: 'ricochet', x: proj.x, y: proj.y, radius: 28, color: '#93c5fd' });
      }
    }
    const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
    if (dist < 160) {
      const dir = enemy.x >= fighter.x ? 1 : -1;
      applyDamage(room, fighter, enemy, 32, dir * 520, -280, false, enemy.x, enemy.y - 54);
    }
  } else if (fighter.heroId === 'ember') {
    const backDir = Math.cos(angle) >= 0 ? -1 : 1;
    fighter.vx = backDir * 440;
    fighter.vy = -420;
    fighter.invulnTimer = 0.34;
    fighter.onGround = false;
    spawnWeaponProjectiles(room, fighter, enemy, {
      ...hero.weapons[room.tier][1],
      behavior: 'flame_orb',
      burstCount: 3,
      spreadRad: 0.22,
      damage: 20,
      splashRadius: 68,
      speed: 880,
      color: '#fb923c',
      glowColor: '#fde047',
    });
  } else {
    // jester: acrobatic vault + booming mallet slam wave!
    const backDir = Math.cos(angle) >= 0 ? -1 : 1;
    fighter.vx = backDir * 580;
    fighter.vy = -560;
    fighter.invulnTimer = 0.34;
    fighter.onGround = false;
    emitEvent(room, {
      kind: 'explosion',
      x: fighter.x,
      y: fighter.y - 20,
      radius: 130,
      color: '#f472b6',
    });
    const w = hero.weapons[room.tier][0];
    spawnWeaponProjectiles(room, fighter, enemy, {
      ...w,
      burstCount: 3,
      spreadRad: 0.2,
      damage: Math.round(w.damage * 0.9),
    });
  }
}

function stepFighter(room: SimRoom, f: SimFighter, enemy: SimFighter, dt: number): void {
  if (!f.alive) return;
  const hero = AVENGER_HEROES[f.heroId];
  const inp = f.input;

  f.primaryCd = Math.max(0, f.primaryCd - dt);
  f.secondaryCd = Math.max(0, f.secondaryCd - dt);
  f.tertiaryCd = Math.max(0, f.tertiaryCd - dt);
  f.specialCd = Math.max(0, f.specialCd - dt);
  f.invulnTimer = Math.max(0, f.invulnTimer - dt);
  f.dropThroughTimer = Math.max(0, f.dropThroughTimer - dt);
  f.hitFlash = Math.max(0, f.hitFlash - dt * 5.2);
  f.hitStun = Math.max(0, f.hitStun - dt);
  f.recoil = Math.max(0, f.recoil - dt * 6.5);
  f.hazardCooldown = Math.max(0, f.hazardCooldown - dt);
  f.dashCd = Math.max(0, (f.dashCd ?? 0) - dt);
  f.dashTimer = Math.max(0, (f.dashTimer ?? 0) - dt);
  f.overdriveTimer = Math.max(0, (f.overdriveTimer ?? 0) - dt);
  if ((f.comboTimer ?? 0) > 0) {
    f.comboTimer = Math.max(0, (f.comboTimer ?? 0) - dt);
    if (f.comboTimer <= 0) f.comboCount = 0;
  }
  const regenMult = (room.suddenDeathActive ? 1.5 : 1) * ((f.overdriveTimer ?? 0) > 0 ? 1.45 : 1);
  const effRegen = computeEnergyRegen(hero.energyRegenPerSec, f.statLevels?.stamina ?? 0);
  f.energy = Math.min(f.maxEnergy, f.energy + effRegen * regenMult * dt);

  const dx = inp.aimX - f.x;
  const dy = inp.aimY - (f.y - 78);
  f.aimAngle = Math.atan2(dy, dx);
  f.facing = dx >= 0 ? 1 : -1;

  const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);

  // Turbo Dash / Dodge Roll with brief i-frames + afterimages!
  const dashJustPressed = Boolean(inp.dash) && !f.prevDash;
  if (
    dashJustPressed &&
    (f.dashCd ?? 0) <= 0 &&
    (f.onGround || f.airDashReady !== false) &&
    f.hitStun <= 0.16
  ) {
    const dashDir = moveDir !== 0 ? moveDir : f.facing;
    f.dashCd = 1.45;
    f.dashTimer = 0.2;
    f.invulnTimer = Math.max(f.invulnTimer, 0.22);
    if (!f.onGround) f.airDashReady = false;
    f.vx = dashDir * 860;
    f.vy = f.onGround ? -110 : Math.min(f.vy * 0.2, -90);
    emitEvent(room, {
      kind: 'dash',
      x: f.x,
      y: f.y - 68,
      radius: 56,
      color: (f.overdriveTimer ?? 0) > 0 ? '#facc15' : hero.glowColor,
      vx: dashDir,
    });
  }
  f.prevDash = Boolean(inp.dash);

  f.isGuarding = Boolean(hero.canShieldGuard && inp.down && f.onGround && f.hitStun <= 0 && (f.dashTimer ?? 0) <= 0);
  const overdriveSpeed = (f.overdriveTimer ?? 0) > 0 ? 1.24 : 1;
  const speedMult = (f.isGuarding ? 0.52 : f.hitStun > 0 ? 0.35 : 1) * overdriveSpeed;
  const targetVx = moveDir * hero.moveSpeed * speedMult;
  const accel = (f.dashTimer ?? 0) > 0 ? 2.2 : f.onGround ? (f.hitStun > 0 ? 4 : 22) : f.hitStun > 0 ? 2.5 : 11.5;
  f.vx += (targetVx - f.vx) * Math.min(1, accel * dt);

  if (inp.down && f.onGround && f.y < FLOOR_Y - 6) {
    f.dropThroughTimer = 0.24;
    f.onGround = false;
    f.vy = Math.max(f.vy, 110);
  }

  const upJustPressed = inp.up && !f.prevUp;
  let justJumped = false;
  if (upJustPressed && f.hitStun <= 0.12) {
    if (f.onGround) {
      f.vy = hero.jumpVelocity;
      f.onGround = false;
      justJumped = true;
      emitEvent(room, { kind: 'land', x: f.x, y: f.y, radius: 22, color: '#94a3b8' });
    } else if (f.airJumpsLeft > 0 && !hero.canFly) {
      f.vy = hero.jumpVelocity * 0.93;
      f.airJumpsLeft -= 1;
      justJumped = true;
      emitEvent(room, { kind: 'land', x: f.x, y: f.y, radius: 20, color: hero.accentColor });
    }
  }
  f.prevUp = inp.up;

  f.isFlying = false;
  if (hero.canFly && inp.up && !f.onGround && !justJumped && f.energy > 3) {
    f.isFlying = true;
    f.vy = Math.max(f.vy - 2600 * dt, -440);
    f.energy = Math.max(0, f.energy - hero.flightEnergyPerSec * dt);
    if (Math.random() < 0.45) {
      emitEvent(room, {
        kind: 'thruster',
        x: f.x - f.facing * 5,
        y: f.y - 8,
        radius: 16,
        color: '#38bdf8',
      });
    }
  } else if (hero.canGlide && inp.up && !f.onGround && f.vy > 40 && f.energy > 2) {
    f.isFlying = true;
    f.vy = Math.min(f.vy, 145);
    f.energy = Math.max(0, f.energy - hero.flightEnergyPerSec * dt);
  }

  if (!f.onGround) {
    f.vy += PVP_GRAVITY * dt;
    f.vy = Math.min(f.vy, 1020);
  }

  const landingVy = f.vy;
  const wasOnGround = f.onGround;
  f.onGround = false;

  // Sub-stepped swept collision so fighters NEVER clip through blocks/platforms at ANY speed
  const totalMove = Math.max(Math.abs(f.vx * dt), Math.abs(f.vy * dt));
  const subSteps = Math.max(1, Math.min(8, Math.ceil(totalMove / 10)));
  const subDt = dt / subSteps;

  for (let s = 0; s < subSteps; s++) {
    const prevY = f.y;
    f.x += f.vx * subDt;
    f.y += f.vy * subDt;

    // World wall containment aligned cleanly to the steel deck edges + WALL SLAM bonus!
    if (f.x < ARENA_LEFT + FIGHTER_HALF_W) {
      f.x = ARENA_LEFT + FIGHTER_HALF_W;
      if (f.hitStun > 0.04 && f.vx < -340) {
        emitEvent(room, { kind: 'wall_slam', x: ARENA_LEFT + 6, y: f.y - 68, radius: 74, color: '#facc15', text: 'WALL SLAM!' });
        f.vx = Math.abs(f.vx) * 0.52;
        f.vy = Math.min(f.vy, -340);
        f.onGround = false;
        applyDamage(room, enemy, f, 20, 180, -180, false, ARENA_LEFT + 18, f.y - 68);
      } else {
        if (f.vx < -240) emitEvent(room, { kind: 'ricochet', x: ARENA_LEFT + 4, y: f.y - 42, radius: 18, color: '#38bdf8' });
        f.vx = f.hitStun > 0 ? -f.vx * 0.38 : Math.max(0, f.vx);
      }
    } else if (f.x > ARENA_RIGHT - FIGHTER_HALF_W) {
      f.x = ARENA_RIGHT - FIGHTER_HALF_W;
      if (f.hitStun > 0.04 && f.vx > 340) {
        emitEvent(room, { kind: 'wall_slam', x: ARENA_RIGHT - 6, y: f.y - 68, radius: 74, color: '#facc15', text: 'WALL SLAM!' });
        f.vx = -Math.abs(f.vx) * 0.52;
        f.vy = Math.min(f.vy, -340);
        f.onGround = false;
        applyDamage(room, enemy, f, 20, -180, -180, false, ARENA_RIGHT - 18, f.y - 68);
      } else {
        if (f.vx > 240) emitEvent(room, { kind: 'ricochet', x: ARENA_RIGHT - 4, y: f.y - 42, radius: 18, color: '#38bdf8' });
        f.vx = f.hitStun > 0 ? -f.vx * 0.38 : Math.min(0, f.vx);
      }
    }

    // Ceiling clamp
    if (f.y < FIGHTER_HEIGHT + 14) {
      f.y = FIGHTER_HEIGHT + 14;
      f.vy = Math.max(0, f.vy);
    }

    // Elevated & main platforms
    for (const plat of PVP_PLATFORMS) {
      if (plat.oneWay && f.dropThroughTimer > 0) continue;
      const withinX = f.x + FIGHTER_HALF_W - 2 > plat.x && f.x - FIGHTER_HALF_W + 2 < plat.x + plat.w;
      if (!withinX) continue;

      if (f.vy >= 0 && prevY <= plat.y + 6 && f.y >= plat.y) {
        f.y = plat.y;
        f.vy = 0;
        f.onGround = true;
        f.airJumpsLeft = hero.extraJumps;
        f.airDashReady = true;
        break;
      }

      // Solid platforms & crates also block side & underside clipping
      if (!plat.oneWay && plat.style === 'crate') {
        const horizOverlap = f.y > plat.y + 8 && f.y - FIGHTER_HEIGHT < plat.y + plat.h - 6;
        if (horizOverlap) {
          if (f.x + FIGHTER_HALF_W > plat.x && f.x < plat.x + 12 && f.vx > 0) {
            f.x = plat.x - FIGHTER_HALF_W;
            f.vx = 0;
          } else if (f.x - FIGHTER_HALF_W < plat.x + plat.w && f.x > plat.x + plat.w - 12 && f.vx < 0) {
            f.x = plat.x + plat.w + FIGHTER_HALF_W;
            f.vx = 0;
          }
        }
      }
      if (!plat.oneWay && f.vy < 0 && prevY - FIGHTER_HEIGHT >= plat.y + plat.h - 4 && f.y - FIGHTER_HEIGHT < plat.y + plat.h) {
        f.y = plat.y + plat.h + FIGHTER_HEIGHT;
        f.vy = 0;
      }
    }

    // Main floor failsafe
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      f.vy = 0;
      f.onGround = true;
      f.airJumpsLeft = hero.extraJumps;
      f.airDashReady = true;
    }
  }

  // Heavy landing dust + subtle thud
  if (f.onGround && !wasOnGround && landingVy > 340) {
    emitEvent(room, {
      kind: 'land',
      x: f.x,
      y: f.y,
      radius: clamp(landingVy / 16, 22, 48),
      color: '#cbd5e1',
    });
  }

  // Jump pads
  for (const pad of PVP_JUMP_PADS) {
    if (f.x >= pad.x - 8 && f.x <= pad.x + pad.w + 8 && Math.abs(f.y - FLOOR_Y) < 16 && f.vy >= -80) {
      f.vy = pad.vyBoost;
      f.vx += pad.vxBoost;
      f.onGround = false;
      f.airJumpsLeft = hero.extraJumps;
      emitEvent(room, {
        kind: 'jump_pad',
        x: pad.x + pad.w / 2,
        y: pad.y,
        radius: 62,
        color: '#38bdf8',
      });
    }
  }

  // Dynamic Contestable Power-Ups (Medkit, 2X Overdrive, Shield Bubble, Super Charge!)
  for (let i = room.pickups.length - 1; i >= 0; i--) {
    const p = room.pickups[i];
    if (Math.hypot(p.x - f.x, p.y - (f.y - 72)) < 74) {
      if (p.kind === 'overdrive') {
        f.overdriveTimer = 6.5;
        f.energy = f.maxEnergy;
        emitEvent(room, {
          kind: 'overdrive',
          x: p.x,
          y: p.y,
          radius: 92,
          color: '#facc15',
          text: 'OVERDRIVE 2X!',
        });
      } else if (p.kind === 'shield') {
        f.shieldHp = Math.min(120, (f.shieldHp ?? 0) + 90);
        emitEvent(room, {
          kind: 'pickup',
          x: p.x,
          y: p.y,
          radius: 74,
          color: '#38bdf8',
          amount: 90,
          pickupKind: 'shield',
          text: '+90 SHIELD',
        });
      } else if (p.kind === 'super_charge') {
        f.energy = f.maxEnergy;
        f.specialCd = 0;
        f.dashCd = 0;
        emitEvent(room, {
          kind: 'pickup',
          x: p.x,
          y: p.y,
          radius: 82,
          color: '#c084fc',
          amount: 100,
          pickupKind: 'super_charge',
          text: 'ULT READY!',
        });
      } else {
        f.energy = Math.min(f.maxEnergy, f.energy + 65);
        f.hp = Math.min(f.maxHp, f.hp + 95);
        emitEvent(room, {
          kind: 'pickup',
          x: p.x,
          y: p.y,
          radius: 68,
          color: '#22c55e',
          amount: 95,
          pickupKind: 'arc_core',
          text: '+95 HP',
        });
      }
      room.pickups.splice(i, 1);
    }
  }

  // Unique "LAST STAND" comeback surge when dropping below 30% HP once per round!
  if (f.alive && !f.lastStandUsed && f.hp > 0 && f.hp <= f.maxHp * 0.3) {
    f.lastStandUsed = true;
    f.lastStandActive = true;
    f.hp = Math.min(f.maxHp, f.hp + 50);
    f.energy = f.maxEnergy;
    f.specialCd = 0;
    f.invulnTimer = Math.max(f.invulnTimer, 0.6);
    emitEvent(room, {
      kind: 'last_stand',
      x: f.x,
      y: f.y - 68,
      radius: 155,
      color: '#facc15',
      text: 'LAST STAND!',
    });
    if (Math.hypot(enemy.x - f.x, enemy.y - f.y) < 220) {
      const push = enemy.x >= f.x ? 1 : -1;
      enemy.vx += push * 480;
      enemy.vy = Math.min(enemy.vy, -320);
      enemy.onGround = false;
    }
  }

  // Round 3 Star Deck Hazards (floor spikes & ceiling spinning sawblades)
  if (room.round >= 3 && f.hazardCooldown <= 0 && room.phase === 'ROUND_ACTIVE') {
    for (const sp of PVP_ROUND_SPIKES) {
      if (f.x + 14 > sp.x && f.x - 14 < sp.x + sp.w && f.y >= sp.y + 4) {
        f.hazardCooldown = 0.65;
        applyDamage(room, enemy, f, 18, (f.x < sp.x + sp.w / 2 ? -1 : 1) * 320, -480, false, f.x, f.y - 10);
        break;
      }
    }
    if (f.hazardCooldown <= 0) {
      for (const saw of PVP_ROUND_SAWS) {
        if (Math.hypot(f.x - saw.x, (f.y - 96) - saw.y) < saw.r + 22) {
          f.hazardCooldown = 0.65;
          applyDamage(room, enemy, f, 22, (f.x < saw.x ? -1 : 1) * 380, 340, true, f.x, f.y - 96);
          break;
        }
      }
    }
  }

  if (inp.special && !f.prevSpecial) {
    triggerSpecial(room, f, enemy);
  }
  f.prevSpecial = inp.special;

  const reqSlot: 0 | 1 | 2 = inp.activeSlot === 1 ? 1 : inp.activeSlot === 2 ? 2 : 0;
  if (f.activeSlot !== reqSlot) {
    f.activeSlot = reqSlot;
    const swId = f.selectedWeaponIds[reqSlot] ?? getDefaultLoadout(room.tier)[reqSlot];
    f.activeGunStyle = getWeaponById(swId, room.tier).gunStyle;
  }

  const getSlotCd = (slot: 0 | 1 | 2): number =>
    slot === 0 ? f.primaryCd : slot === 1 ? f.secondaryCd : f.tertiaryCd;
  const setSlotCd = (slot: 0 | 1 | 2, val: number): void => {
    if (slot === 0) f.primaryCd = val;
    else if (slot === 1) f.secondaryCd = val;
    else f.tertiaryCd = val;
  };

  // Input buffering guarantees even rapid taps or firing right as cooldown finishes ALWAYS shoot!
  f.fireBufferTimer = inp.firePrimary ? 0.14 : Math.max(0, (f.fireBufferTimer ?? 0) - dt);
  f.secBufferTimer = inp.fireSecondary ? 0.14 : Math.max(0, (f.secBufferTimer ?? 0) - dt);

  const wantsPrimary = inp.firePrimary || (f.fireBufferTimer ?? 0) > 0;
  const wantsSecondary = inp.fireSecondary || (f.secBufferTimer ?? 0) > 0;

  const fireRateMult = (f.overdriveTimer ?? 0) > 0 ? 0.56 : 1;
  const costMult = (f.overdriveTimer ?? 0) > 0 ? 0.55 : 1;

  if (wantsPrimary) {
    const slot = f.activeSlot;
    const wid = f.selectedWeaponIds[slot] ?? getDefaultLoadout(room.tier)[slot];
    const w = getWeaponById(wid, room.tier);
    const eCost = Math.max(1, Math.round(w.energyCost * costMult));
    const affordable = f.energy >= eCost || f.energy >= Math.min(eCost, 4);
    if (getSlotCd(slot) <= 0 && affordable) {
      f.energy = Math.max(0, f.energy - eCost);
      setSlotCd(slot, w.cooldownSec * fireRateMult);
      f.fireBufferTimer = 0;
      spawnWeaponProjectiles(room, f, enemy, w);
    }
  } else if (wantsSecondary) {
    const slot = ((f.activeSlot + 1) % 3) as 0 | 1 | 2;
    const wid = f.selectedWeaponIds[slot] ?? getDefaultLoadout(room.tier)[slot];
    const w = getWeaponById(wid, room.tier);
    const eCost = Math.max(1, Math.round(w.energyCost * costMult));
    const affordable = f.energy >= eCost || f.energy >= Math.min(eCost, 4);
    if (getSlotCd(slot) <= 0 && affordable) {
      f.energy = Math.max(0, f.energy - eCost);
      setSlotCd(slot, w.cooldownSec * fireRateMult);
      f.secBufferTimer = 0;
      spawnWeaponProjectiles(room, f, enemy, w);
    }
  }
}

function separateFighters(a: SimFighter, b: SimFighter): void {
  if (!a.alive || !b.alive) return;
  const verticalOverlap = Math.abs(a.y - b.y) < FIGHTER_HEIGHT * 0.85;
  if (!verticalOverlap) return;
  const minDist = FIGHTER_HALF_W * 2;
  const dx = b.x - a.x;
  const absDx = Math.abs(dx);
  if (absDx < minDist) {
    const push = (minDist - absDx) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    a.x = clamp(a.x - dir * push, ARENA_LEFT + FIGHTER_HALF_W, ARENA_RIGHT - FIGHTER_HALF_W);
    b.x = clamp(b.x + dir * push, ARENA_LEFT + FIGHTER_HALF_W, ARENA_RIGHT - FIGHTER_HALF_W);
  }
}

function stepProjectiles(room: SimRoom, f0: SimFighter, f1: SimFighter, dt: number): void {
  for (let i = room.projectiles.length - 1; i >= 0; i--) {
    const p = room.projectiles[i];
    p.age += dt;
    if (p.age >= p.ttlSec) {
      if (p.splashRadius > 0 && p.behavior !== 'boomerang_hammer' && p.behavior !== 'ricochet_shield') {
        const owner = p.ownerUid === f0.uid ? f0 : f1;
        const enemy = p.ownerUid === f0.uid ? f1 : f0;
        triggerExplosion(room, owner, enemy, p.x, p.y, p.splashRadius, p.damage * 0.6, p.knockback * 0.8, p.color);
      }
      room.projectiles.splice(i, 1);
      continue;
    }

    const owner = p.ownerUid === f0.uid ? f0 : f1;
    const enemy = p.ownerUid === f0.uid ? f1 : f0;

    if (p.behavior === 'boomerang_hammer') {
      if (!p.returning && p.age > 0.52) {
        p.returning = true;
        p.hitUids.clear();
      }
      if (p.returning) {
        const tx = owner.x;
        const ty = owner.y - 48;
        const ang = Math.atan2(ty - p.y, tx - p.x);
        const speed = Math.max(880, Math.hypot(p.vx, p.vy));
        p.vx = Math.cos(ang) * speed;
        p.vy = Math.sin(ang) * speed;
        if (Math.hypot(tx - p.x, ty - p.y) < 38) {
          emitEvent(room, { kind: 'shield_clang', x: tx, y: ty, radius: 22, color: '#93c5fd' });
          room.projectiles.splice(i, 1);
          continue;
        }
      } else if (p.homingTurnRate > 0 && enemy.alive) {
        const desired = Math.atan2(enemy.y - 48 - p.y, enemy.x - p.x);
        const cur = Math.atan2(p.vy, p.vx);
        let diff = desired - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const nextAng = cur + clamp(diff, -p.homingTurnRate * dt, p.homingTurnRate * dt);
        const spd = Math.hypot(p.vx, p.vy);
        p.vx = Math.cos(nextAng) * spd;
        p.vy = Math.sin(nextAng) * spd;
      }
    } else if ((p.homingTurnRate > 0 || p.behavior === 'pixel_drone') && enemy.alive && p.age > 0.08) {
      const turnRate = p.homingTurnRate > 0 ? p.homingTurnRate : 5.2;
      const desired = Math.atan2(enemy.y - 48 - p.y, enemy.x - p.x);
      const cur = Math.atan2(p.vy, p.vx);
      let diff = desired - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const nextAng = cur + clamp(diff, -turnRate * dt, turnRate * dt);
      const spd = Math.hypot(p.vx, p.vy);
      p.vx = Math.cos(nextAng) * spd;
      p.vy = Math.sin(nextAng) * spd;
    }

    const prevX = p.x;
    const prevY = p.y;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // 1. Check Arena Boundary Walls
    let removed = false;
    if (p.x < ARENA_LEFT || p.x > ARENA_RIGHT) {
      if ((p.bouncesLeft ?? 0) > 0) {
        p.vx = -p.vx;
        p.x = clamp(p.x, ARENA_LEFT + 3, ARENA_RIGHT - 3);
        p.bouncesLeft = (p.bouncesLeft ?? 0) - 1;
        emitEvent(room, { kind: 'ricochet', x: p.x, y: p.y, radius: 26, color: p.glowColor });
      } else if (p.behavior === 'boomerang_hammer') {
        p.returning = true;
        emitEvent(room, { kind: 'ricochet', x: clamp(p.x, ARENA_LEFT, ARENA_RIGHT), y: p.y, radius: 26, color: '#93c5fd' });
      } else {
        if (p.splashRadius > 0) {
          triggerExplosion(room, owner, enemy, clamp(p.x, ARENA_LEFT, ARENA_RIGHT), p.y, p.splashRadius, p.damage * 0.78, p.knockback, p.color);
        } else {
          emitEvent(room, { kind: 'ricochet', x: clamp(p.x, ARENA_LEFT, ARENA_RIGHT), y: p.y, radius: 16, color: p.glowColor });
        }
        removed = true;
      }
    }

    // 2. Check Swept Collision against ALL Elevated Platforms & Floor Deck!
    if (!removed && !(p.behavior === 'boomerang_hammer' && p.returning)) {
      let bestHit: RayHit | null = null;
      let hitPlat: ArenaPlatform | null = null;
      for (const plat of PVP_PLATFORMS) {
        // Avoid instant self-clipping when jumping and shooting from just above a platform
        if (p.age < 0.04 && plat.oneWay && p.vy < 0) continue;
        const hit = intersectSegmentAABB(prevX, prevY, p.x, p.y, plat, Math.min(4, p.radius * 0.4));
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = hit;
          hitPlat = plat;
        }
      }

      if (bestHit && hitPlat) {
        if ((p.bouncesLeft ?? 0) > 0) {
          if (bestHit.nx !== 0) {
            p.vx = -p.vx * 0.96;
          }
          if (bestHit.ny !== 0) {
            p.vy = -p.vy * 0.94;
          }
          p.x = bestHit.x + bestHit.nx * (p.radius + 2);
          p.y = bestHit.y + bestHit.ny * (p.radius + 2);
          p.bouncesLeft = (p.bouncesLeft ?? 0) - 1;
          emitEvent(room, {
            kind: p.behavior === 'ricochet_shield' ? 'shield_clang' : 'ricochet',
            x: bestHit.x,
            y: bestHit.y,
            radius: 30,
            color: p.glowColor,
          });
        } else if (p.behavior === 'boomerang_hammer') {
          p.returning = true;
          p.hitUids.clear();
          emitEvent(room, { kind: 'explosion', x: bestHit.x, y: bestHit.y, radius: 52, color: '#60a5fa' });
        } else {
          if (p.splashRadius > 0) {
            triggerExplosion(
              room,
              owner,
              enemy,
              bestHit.x,
              bestHit.y,
              p.splashRadius,
              p.damage * 0.82,
              p.knockback,
              p.color
            );
          } else {
            emitEvent(room, { kind: 'ricochet', x: bestHit.x, y: bestHit.y, radius: 18, color: p.glowColor });
          }
          removed = true;
        }
      }
    }

    // 2.5 Check Red Nuclear Explosive Barrels
    if (!removed) {
      for (const barrel of room.barrels) {
        if (barrel.exploded) continue;
        if (distSqPointToSegment(barrel.x, barrel.y, prevX, prevY, p.x, p.y) <= (28 + p.radius) * (28 + p.radius)) {
          barrel.hp -= p.damage;
          emitEvent(room, { kind: 'ricochet', x: barrel.x, y: barrel.y, radius: 22, color: '#facc15' });
          if (barrel.hp <= 0) {
            barrel.exploded = true;
            emitEvent(room, { kind: 'explosion', x: barrel.x, y: barrel.y, radius: 155, color: '#facc15' });
            for (const target of [f0, f1]) {
              if (!target.alive) continue;
              const d = Math.hypot(target.x - barrel.x, (target.y - 60) - barrel.y);
              if (d < 195) {
                const dir = target.x >= barrel.x ? 1 : -1;
                const fall = clamp(1 - d / 240, 0.45, 1);
                applyDamage(room, owner, target, 42 * fall, dir * 560 * fall, -380 * fall, false, target.x, target.y - 60);
              }
            }
          }
          if (p.behavior !== 'ricochet_shield' && p.behavior !== 'boomerang_hammer') {
            removed = true;
          }
          break;
        }
      }
    }

    if (removed) {
      room.projectiles.splice(i, 1);
      continue;
    }

    // 3. Swept Hit Check against HUGE Enemy Fighter (big head circle + chunky torso capsule)
    if (enemy.alive && !p.hitUids.has(enemy.uid)) {
      const headX = enemy.x;
      const headY = enemy.y - 122;
      const torsoX = enemy.x;
      const torsoY = enemy.y - 68;
      const headR = 26 + p.radius;
      const torsoR = 34 + p.radius;

      const hitHead = distSqPointToSegment(headX, headY, prevX, prevY, p.x, p.y) <= headR * headR;
      const hitTorso = distSqPointToSegment(torsoX, torsoY, prevX, prevY, p.x, p.y) <= torsoR * torsoR;

      if (hitHead || hitTorso) {
        const kbDir = p.vx >= 0 ? 1 : -1;
        const hitX = enemy.x;
        const hitY = hitHead ? headY : torsoY;
        applyDamage(room, owner, enemy, p.damage, kbDir * p.knockback, -240, hitHead, hitX, hitY);
        if (p.splashRadius > 0) {
          emitEvent(room, {
            kind: p.behavior === 'lightning_bolt' ? 'lightning' : 'explosion',
            x: hitX,
            y: hitY,
            radius: p.splashRadius,
            color: p.color,
          });
        }
        if (p.behavior === 'boomerang_hammer') {
          p.hitUids.add(enemy.uid);
          p.returning = true;
        } else if (p.behavior === 'ricochet_shield' && (p.bouncesLeft ?? 0) > 0) {
          p.hitUids.add(enemy.uid);
          p.vx = -p.vx;
          p.vy = -p.vy * 0.4 - 120;
          p.bouncesLeft = (p.bouncesLeft ?? 0) - 1;
          emitEvent(room, { kind: 'shield_clang', x: hitX, y: hitY, radius: 36, color: '#93c5fd' });
        } else {
          room.projectiles.splice(i, 1);
        }
      }
    }
  }

  // Mid-Air Projectile CLASH! Opposing rockets/orbs/saws collide for hype explosions!
  for (let i = room.projectiles.length - 1; i >= 0; i--) {
    const p1 = room.projectiles[i];
    if (!p1) continue;
    const clashable1 =
      p1.behavior === 'rocket' ||
      p1.behavior === 'homing_missile' ||
      p1.behavior === 'toxic_bubble' ||
      p1.behavior === 'frost_orb' ||
      p1.behavior === 'shock_orb' ||
      p1.behavior === 'boomerang_hammer' ||
      p1.behavior === 'ricochet_shield' ||
      p1.behavior === 'melee_wave';
    if (!clashable1) continue;
    for (let j = i - 1; j >= 0; j--) {
      const p2 = room.projectiles[j];
      if (!p2 || p1.ownerUid === p2.ownerUid) continue;
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      if (d < Math.max(24, p1.radius + p2.radius + 6)) {
        const cx = (p1.x + p2.x) * 0.5;
        const cy = (p1.y + p2.y) * 0.5;
        emitEvent(room, {
          kind: 'clash',
          x: cx,
          y: cy,
          radius: 66,
          color: '#fef08a',
          text: 'CLASH!',
        });
        emitEvent(room, {
          kind: 'explosion',
          x: cx,
          y: cy,
          radius: 72,
          color: '#facc15',
        });
        const keep1 = p1.behavior === 'boomerang_hammer' || p1.behavior === 'ricochet_shield';
        const keep2 = p2.behavior === 'boomerang_hammer' || p2.behavior === 'ricochet_shield';
        if (!keep1) room.projectiles.splice(i, 1);
        if (!keep2) room.projectiles.splice(j, 1);
        break;
      }
    }
  }
}

export function resetSimFightersForRound(room: SimRoom): void {
  const f0 = room.fighters[0];
  const f1 = room.fighters[1];
  if (!f1) return;
  room.fighters[0] = createSimFighter(
    f0.uid,
    f0.username,
    f0.heroId,
    0,
    { roundWins: f0.roundWins, damageDealt: f0.damageDealt },
    room.tier,
    { customLook: f0.customLook, statLevels: f0.statLevels }
  );
  room.fighters[1] = createSimFighter(
    f1.uid,
    f1.username,
    f1.heroId,
    1,
    { roundWins: f1.roundWins, damageDealt: f1.damageDealt },
    room.tier,
    { customLook: f1.customLook, statLevels: f1.statLevels }
  );
  room.projectiles = [];
  room.pickups = [{ id: room.nextEntityId++, x: Math.round(PVP_ARENA_WIDTH * 0.5), y: FLOOR_Y - 210, kind: 'arc_core' }];
  room.barrels = createRoundBarrels();
  room.events = [];
  room.pickupSpawnTimer = 8.5;
  room.barrelSpawnTimer = 16;
  room.suddenDeathActive = false;
  room.lastCountdownBeep = 3;
  room.roundWinnerUid = null;
}

export function stepSimRoom(room: SimRoom, dt: number): { matchEnded: boolean } {
  const a = room.fighters[0];
  const b = room.fighters[1];
  if (!b) return { matchEnded: false };

  if (room.phase === 'WEAPON_SELECT') {
    room.phaseTimer -= dt;
    if ((a.weaponsConfirmed && b.weaponsConfirmed) || room.phaseTimer <= 0) {
      finalizeFighterLoadout(a, room.tier);
      finalizeFighterLoadout(b, room.tier);
      room.phase = 'COUNTDOWN';
      room.phaseTimer = 2.2;
      room.lastCountdownBeep = 3;
    }
    return { matchEnded: false };
  }

  if (room.phase === 'COUNTDOWN') {
    room.phaseTimer -= dt;
    const sec = Math.ceil(room.phaseTimer);
    if (sec < (room.lastCountdownBeep ?? 3) && sec >= 1) {
      room.lastCountdownBeep = sec;
      emitEvent(room, { kind: 'countdown_tick', x: Math.round(PVP_ARENA_WIDTH * 0.5), y: FLOOR_Y - 400, radius: 0, color: '#facc15', amount: sec });
    }
    if (room.phaseTimer <= 0) {
      room.phase = 'ROUND_ACTIVE';
      room.phaseTimer = PVP_ROUND_DURATION_SEC;
      emitEvent(room, { kind: 'countdown_tick', x: Math.round(PVP_ARENA_WIDTH * 0.5), y: FLOOR_Y - 400, radius: 0, color: '#4ade80', amount: 0, text: 'FIGHT!' });
    }
    return { matchEnded: false };
  }

  if (room.phase === 'ROUND_ACTIVE') {
    room.phaseTimer -= dt;

    // SUDDEN DEATH frenzy in final 25 seconds!
    if (!room.suddenDeathActive && room.phaseTimer <= 25) {
      room.suddenDeathActive = true;
      emitEvent(room, {
        kind: 'sudden_death',
        x: Math.round(PVP_ARENA_WIDTH * 0.5),
        y: FLOOR_Y - 420,
        radius: 180,
        color: '#ef4444',
        text: 'SUDDEN DEATH!',
      });
    }

    // Rotating contestable power-up spawns across the 3200px arena
    room.pickupSpawnTimer -= dt;
    if (room.pickupSpawnTimer <= 0 && room.pickups.length < 3) {
      room.pickupSpawnTimer = 8.5;
      const spots = [
        { x: 320, y: 785 },
        { x: 970, y: 695 },
        { x: 1600, y: 585 },
        { x: 1600, y: 315 },
        { x: 2230, y: 695 },
        { x: 2880, y: 785 },
      ];
      const spot = spots[Math.floor(Math.random() * spots.length)];
      const kinds: PvpPickupNet['kind'][] = ['overdrive', 'shield', 'super_charge', 'arc_core'];
      const idx = (room.pickupCycleIndex ?? 0) % kinds.length;
      room.pickupCycleIndex = idx + 1;
      const kind = (a.hp < a.maxHp * 0.45 || b.hp < b.maxHp * 0.45) && Math.random() < 0.45
        ? 'arc_core'
        : kinds[idx];
      room.pickups.push({ id: room.nextEntityId++, x: spot.x, y: spot.y, kind });
      emitEvent(room, {
        kind: 'callout',
        x: spot.x,
        y: spot.y - 44,
        radius: 0,
        color: kind === 'overdrive' ? '#facc15' : kind === 'shield' ? '#38bdf8' : kind === 'super_charge' ? '#c084fc' : '#4ade80',
        text: kind === 'overdrive' ? '2X DROP!' : kind === 'shield' ? 'SHIELD!' : kind === 'super_charge' ? 'ULT ORB!' : 'MEDKIT!',
      });
    }

    // Respawning explosive barrels spread across the massive battlefield
    room.barrelSpawnTimer = (room.barrelSpawnTimer ?? 16) - dt;
    if (room.barrelSpawnTimer <= 0) {
      room.barrelSpawnTimer = 14;
      const aliveBarrels = room.barrels.filter((bl) => !bl.exploded);
      if (aliveBarrels.length < 4) {
        const candidates = [880, 1360, 1840, 2320, 480, 2720];
        const bx = candidates.find((cx) => !aliveBarrels.some((bl) => Math.abs(bl.x - cx) < 180)) ?? 1600;
        const fresh: PvpBarrelNet = { id: room.nextEntityId++, x: bx, y: FLOOR_Y - 34, hp: 28, exploded: false };
        room.barrels = [...aliveBarrels, fresh];
        emitEvent(room, {
          kind: 'barrel_spawn',
          x: bx,
          y: FLOOR_Y - 34,
          radius: 48,
          color: '#facc15',
        });
      }
    }

    stepFighter(room, a, b, dt);
    stepFighter(room, b, a, dt);
    separateFighters(a, b);
    stepProjectiles(room, a, b, dt);

    let ended = false;
    if (!a.alive && !b.alive) {
      room.roundWinnerUid = null;
      ended = true;
    } else if (!b.alive) {
      a.roundWins += 1;
      room.roundWinnerUid = a.uid;
      ended = true;
    } else if (!a.alive) {
      b.roundWins += 1;
      room.roundWinnerUid = b.uid;
      ended = true;
    } else if (room.phaseTimer <= 0) {
      const aPct = a.hp / a.maxHp;
      const bPct = b.hp / b.maxHp;
      if (aPct > bPct) {
        a.roundWins += 1;
        room.roundWinnerUid = a.uid;
      } else if (bPct > aPct) {
        b.roundWins += 1;
        room.roundWinnerUid = b.uid;
      } else {
        room.roundWinnerUid = null;
      }
      ended = true;
    }

    if (ended) {
      const reachedGoal = a.roundWins >= PVP_ROUNDS_TO_WIN || b.roundWins >= PVP_ROUNDS_TO_WIN;
      if (reachedGoal || room.round >= PVP_TOTAL_ROUNDS) {
        room.phase = 'MATCH_OVER';
        room.phaseTimer = 0;
        if (a.roundWins > b.roundWins) {
          room.matchWinnerUid = a.uid;
          room.winReason = 'rounds';
        } else if (b.roundWins > a.roundWins) {
          room.matchWinnerUid = b.uid;
          room.winReason = 'rounds';
        } else if (a.damageDealt !== b.damageDealt) {
          room.matchWinnerUid = a.damageDealt > b.damageDealt ? a.uid : b.uid;
          room.winReason = 'damage_tiebreak';
        } else {
          room.matchWinnerUid = null;
          room.winReason = 'rounds';
        }
        return { matchEnded: true };
      }
      room.phase = 'ROUND_OVER';
      room.phaseTimer = 3.2;
    }
    return { matchEnded: false };
  }

  if (room.phase === 'ROUND_OVER') {
    room.phaseTimer -= dt;
    if (room.phaseTimer <= 0) {
      room.round += 1;
      room.tier = tierForRound(room.round);
      resetSimFightersForRound(room);
      room.phase = 'WEAPON_SELECT';
      room.phaseTimer = PVP_WEAPON_SELECT_SEC;
    }
  }
  return { matchEnded: false };
}

export function buildSimSnapshot(room: SimRoom): PvpSnapshot {
  const f0 = room.fighters[0];
  const f1 = room.fighters[1] ?? f0;
  return {
    roomId: room.id,
    phase: room.phase,
    round: room.round,
    totalRounds: PVP_TOTAL_ROUNDS,
    tier: room.tier,
    phaseTimer: Math.max(0, Number(room.phaseTimer.toFixed(1))),
    roundWinnerUid: room.roundWinnerUid,
    matchWinnerUid: room.matchWinnerUid,
    winReason: room.winReason,
    fighters: [f0, f1].map((f) => ({
      uid: f.uid,
      username: f.username,
      heroId: f.heroId,
      x: Math.round(f.x),
      y: Math.round(f.y),
      vx: Math.round(f.vx),
      vy: Math.round(f.vy),
      facing: f.facing,
      aimAngle: Number(f.aimAngle.toFixed(3)),
      hp: f.hp,
      maxHp: f.maxHp,
      energy: Math.round(f.energy),
      maxEnergy: f.maxEnergy,
      onGround: f.onGround,
      isFlying: f.isFlying,
      isGuarding: f.isGuarding,
      specialCd: Number(f.specialCd.toFixed(2)),
      primaryCd: Number(f.primaryCd.toFixed(2)),
      secondaryCd: Number(f.secondaryCd.toFixed(2)),
      tertiaryCd: Number((f.tertiaryCd ?? 0).toFixed(2)),
      invulnTimer: Number(f.invulnTimer.toFixed(2)),
      roundWins: f.roundWins,
      damageDealt: f.damageDealt,
      alive: f.alive,
      hitFlash: Number((f.hitFlash ?? 0).toFixed(2)),
      hitStun: Number((f.hitStun ?? 0).toFixed(2)),
      recoil: Number((f.recoil ?? 0).toFixed(2)),
      lastHitDir: f.lastHitDir ?? 1,
      activeGunStyle: f.activeGunStyle,
      selectedWeaponIds: [...f.selectedWeaponIds],
      weaponsConfirmed: f.weaponsConfirmed,
      activeSlot: f.activeSlot,
      comboCount: f.comboCount ?? 0,
      comboTimer: Number((f.comboTimer ?? 0).toFixed(2)),
      overdriveTimer: Number((f.overdriveTimer ?? 0).toFixed(2)),
      shieldHp: Math.round(f.shieldHp ?? 0),
      dashCd: Number((f.dashCd ?? 0).toFixed(2)),
      dashTimer: Number((f.dashTimer ?? 0).toFixed(2)),
      lastStandActive: Boolean(f.lastStandActive),
      customLook: f.customLook,
      statLevels: f.statLevels,
      armorLevel: f.armorLevel,
    })) as [PvpFighterNet, PvpFighterNet],
    projectiles: room.projectiles.map((p) => ({
      id: p.id,
      ownerUid: p.ownerUid,
      behavior: p.behavior,
      x: Math.round(p.x),
      y: Math.round(p.y),
      vx: Math.round(p.vx),
      vy: Math.round(p.vy),
      radius: p.radius,
      color: p.color,
      glowColor: p.glowColor,
      returning: p.returning,
      bouncesLeft: p.bouncesLeft,
      age: Number(p.age.toFixed(2)),
    })),
    pickups: room.pickups,
    barrels: room.barrels,
    suddenDeath: Boolean(room.suddenDeathActive),
    events: room.events.splice(0, room.events.length),
  };
}
