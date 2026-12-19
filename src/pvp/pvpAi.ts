import {
  AVENGER_HERO_ORDER,
  AVENGER_HEROES,
  PVP_ARENA_HEIGHT,
  PVP_ARENA_WIDTH,
  PVP_PLATFORMS,
  type AvengerHeroId,
} from './avengersConfig';
import { clamp, type SimFighter, type SimRoom } from './pvpSimulation';
import type { PvpInputState } from './pvpTypes';

export type AiDifficulty = 'easy' | 'normal' | 'boss';

interface DiffTuning {
  reactionInterval: number;
  aimErrorPx: number;
  leadFactor: number;
  dodgeChance: number;
  specialChance: number;
  fireChance: number;
  aggression: number;
}

const TUNING: Record<AiDifficulty, DiffTuning> = {
  easy: {
    reactionInterval: 0.28,
    aimErrorPx: 92,
    leadFactor: 0.22,
    dodgeChance: 0.24,
    specialChance: 0.22,
    fireChance: 0.45,
    aggression: 0.45,
  },
  normal: {
    reactionInterval: 0.14,
    aimErrorPx: 42,
    leadFactor: 0.62,
    dodgeChance: 0.56,
    specialChance: 0.52,
    fireChance: 0.72,
    aggression: 0.7,
  },
  boss: {
    reactionInterval: 0.06,
    aimErrorPx: 14,
    leadFactor: 0.94,
    dodgeChance: 0.88,
    specialChance: 0.82,
    fireChance: 0.92,
    aggression: 0.9,
  },
};

export interface AiBrainState {
  timer: number;
  strafeDir: -1 | 0 | 1;
  strafeTimer: number;
  aimOffsetX: number;
  aimOffsetY: number;
  jumpHoldTimer: number;
  wantFirePrimary: boolean;
  wantFireSecondary: boolean;
  wantSpecial: boolean;
}

export function createAiBrainState(): AiBrainState {
  return {
    timer: 0,
    strafeDir: -1,
    strafeTimer: 0.8,
    aimOffsetX: 0,
    aimOffsetY: 0,
    jumpHoldTimer: 0,
    wantFirePrimary: false,
    wantFireSecondary: false,
    wantSpecial: false,
  };
}

export function pickAiHero(choice: AvengerHeroId | 'random', playerHero: AvengerHeroId): AvengerHeroId {
  if (choice !== 'random') return choice;
  const pool = AVENGER_HERO_ORDER.filter((h) => h !== playerHero);
  return pool[Math.floor(Math.random() * pool.length)] || 'thor';
}

export function computeAiInput(
  room: SimRoom,
  ai: SimFighter,
  enemy: SimFighter,
  brain: AiBrainState,
  difficulty: AiDifficulty,
  dt: number
): PvpInputState {
  const cfg = TUNING[difficulty];
  const hero = AVENGER_HEROES[ai.heroId];
  const [w1, w2] = hero.weapons[room.tier];

  brain.timer -= dt;
  brain.strafeTimer -= dt;
  brain.jumpHoldTimer = Math.max(0, brain.jumpHoldTimer - dt);

  const dx = enemy.x - ai.x;
  const dy = (enemy.y - 46) - (ai.y - 46);
  const dist = Math.hypot(dx, dy);

  // Target selection: grab Arc Core if low HP/energy & nearby
  let moveTargetX = enemy.x;
  let moveTargetY = enemy.y;
  let chasingPickup = false;
  if (ai.hp < ai.maxHp * 0.6 || ai.energy < ai.maxEnergy * 0.35) {
    let bestPickupDist = 420;
    for (const p of room.pickups) {
      const pd = Math.hypot(p.x - ai.x, p.y - (ai.y - 40));
      if (pd < bestPickupDist) {
        bestPickupDist = pd;
        moveTargetX = p.x;
        moveTargetY = p.y;
        chasingPickup = true;
      }
    }
  }

  // Incoming projectile threat check
  let incomingThreat = false;
  let threatFromAbove = false;
  let threatDir = 0;
  for (const proj of room.projectiles) {
    if (proj.ownerUid === ai.uid) continue;
    const pdx = ai.x - proj.x;
    const pdy = (ai.y - 46) - proj.y;
    const pdist = Math.hypot(pdx, pdy);
    const movingToward = pdx * proj.vx + pdy * proj.vy > 0;
    if (pdist < 240 && movingToward) {
      incomingThreat = true;
      threatDir = proj.vx >= 0 ? 1 : -1;
      if (proj.y < ai.y - 90) threatFromAbove = true;
      break;
    }
  }

  // Update tactical aim & firing decisions at difficulty-scaled reaction cadence
  if (brain.timer <= 0) {
    brain.timer = cfg.reactionInterval;
    brain.aimOffsetX = (Math.random() - 0.5) * 2 * cfg.aimErrorPx;
    brain.aimOffsetY = (Math.random() - 0.5) * 2 * cfg.aimErrorPx;

    // Smart firing selection
    const hasLineOrArc = dist < 1150;
    const canPrimary = ai.primaryCd <= 0.05 && ai.energy >= w1.energyCost;
    const canSecondary = ai.secondaryCd <= 0.05 && ai.energy >= w2.energyCost;

    // Prefer secondary when strong/explosive & off cooldown
    const preferSecondary =
      canSecondary &&
      (w2.behavior === 'sky_lightning' ||
        w2.behavior === 'unibeam' ||
        w2.behavior === 'rocket' ||
        w2.behavior === 'boomerang_hammer' ||
        dist < 520 ||
        Math.random() < 0.55);

    brain.wantFireSecondary = hasLineOrArc && preferSecondary && Math.random() < cfg.fireChance;
    brain.wantFirePrimary =
      hasLineOrArc && !brain.wantFireSecondary && canPrimary && Math.random() < cfg.fireChance;

    // Trigger special smartly
    const specialReady = ai.specialCd <= 0 && ai.energy >= hero.specialEnergyCost;
    brain.wantSpecial = false;
    if (specialReady && Math.random() < cfg.specialChance) {
      if (ai.heroId === 'cap' && incomingThreat) brain.wantSpecial = true;
      else if (ai.heroId === 'thor' && dist < 210) brain.wantSpecial = true;
      else if (ai.heroId === 'ironman' && (incomingThreat || dist > 560)) brain.wantSpecial = true;
      else if (ai.heroId === 'hawkeye' && dist < 260) brain.wantSpecial = true;
    }

    // Reactive dodge jump
    if (incomingThreat && Math.random() < cfg.dodgeChance) {
      if (ai.onGround && !threatFromAbove) {
        brain.jumpHoldTimer = hero.canFly ? 0.42 : 0.16;
      } else if (hero.canFly && ai.energy > 28) {
        brain.jumpHoldTimer = 0.35;
      }
    }
  }

  // Movement & spacing per hero archetype
  const preferredDist =
    ai.heroId === 'hawkeye' ? 480 :
    ai.heroId === 'ironman' ? 400 :
    ai.heroId === 'thor' ? 240 : 210;

  let left = false;
  let right = false;
  let up = brain.jumpHoldTimer > 0;
  let down = false;

  if (chasingPickup) {
    if (moveTargetX < ai.x - 24) left = true;
    else if (moveTargetX > ai.x + 24) right = true;
    if (moveTargetY < ai.y - 60 && (ai.onGround || hero.canFly)) up = true;
  } else {
    if (brain.strafeTimer <= 0) {
      brain.strafeTimer = 0.45 + Math.random() * 0.75;
      const roll = Math.random();
      if (dist > preferredDist + 130) {
        brain.strafeDir = dx >= 0 ? 1 : -1;
      } else if (dist < preferredDist - 100 && Math.random() > cfg.aggression * 0.4) {
        brain.strafeDir = dx >= 0 ? -1 : 1;
      } else {
        brain.strafeDir = roll < 0.45 ? 1 : roll < 0.9 ? -1 : 0;
      }
    }

    // Avoid hugging walls
    if (ai.x < 130) brain.strafeDir = 1;
    else if (ai.x > PVP_ARENA_WIDTH - 130) brain.strafeDir = -1;

    if (brain.strafeDir < 0) left = true;
    else if (brain.strafeDir > 0) right = true;

    // Climb platforms to chase elevated opponent or stay airborne as Iron Man
    if (enemy.y < ai.y - 95) {
      if (ai.onGround || (hero.canFly && ai.energy > 22) || (hero.canGlide && ai.vy > 80)) {
        up = true;
      }
    } else if (enemy.y > ai.y + 110 && ai.onGround && ai.y < 765) {
      // Drop through one-way platforms toward player below
      const onOneWay = PVP_PLATFORMS.some(
        (pl) => pl.oneWay && Math.abs(ai.y - pl.y) < 10 && ai.x >= pl.x && ai.x <= pl.x + pl.w
      );
      if (onOneWay && Math.random() < 0.08) down = true;
    }

    // Iron Man occasional aerial combat hovering
    if (hero.canFly && !ai.onGround && ai.y > 420 && ai.energy > 55 && Math.random() < 0.14) {
      up = true;
    }

    // Cap shield guard vs incoming shot
    if (hero.canShieldGuard && incomingThreat && ai.onGround && Math.random() < cfg.dodgeChance * 0.75) {
      down = true;
      left = false;
      right = false;
      up = false;
      // Step slightly away if threat is very close
      if (threatDir !== 0 && dist < 120) {
        if (threatDir > 0) left = true;
        else right = true;
      }
    }
  }

  // Predictive target lead for crisp, fair aim
  const projSpeed = brain.wantFireSecondary ? w2.speed : w1.speed;
  const travelTime = clamp(dist / Math.max(400, projSpeed), 0, 0.55) * cfg.leadFactor;
  let aimX = enemy.x + enemy.vx * travelTime + brain.aimOffsetX;
  let aimY = enemy.y - 78 + enemy.vy * travelTime * 0.5 + brain.aimOffsetY;

  // Gravity arc compensation for arrows / grenades / rockets
  const activeWeapon = brain.wantFireSecondary ? w2 : w1;
  if (activeWeapon.gravity > 100 && activeWeapon.behavior !== 'sky_lightning') {
    aimY -= 0.5 * activeWeapon.gravity * travelTime * travelTime;
  }

  // Thor Bifrost sky lightning aims straight at enemy feet!
  if (brain.wantFireSecondary && w2.behavior === 'sky_lightning') {
    aimX = enemy.x + enemy.vx * 0.16 * cfg.leadFactor + brain.aimOffsetX * 0.5;
    aimY = enemy.y;
  }

  return {
    left,
    right,
    up,
    down,
    aimX: clamp(aimX, 60, PVP_ARENA_WIDTH - 60),
    aimY: clamp(aimY, 40, PVP_ARENA_HEIGHT - 60),
    firePrimary: brain.wantFirePrimary,
    fireSecondary: brain.wantFireSecondary,
    special: brain.wantSpecial,
    seq: Math.floor(Math.random() * 100000),
  };
}
