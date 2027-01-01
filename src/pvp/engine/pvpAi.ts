import {
  AVENGER_HERO_ORDER,
  AVENGER_HEROES,
  PVP_ARENA_HEIGHT,
  PVP_ARENA_WIDTH,
  PVP_FLOOR_Y,
  PVP_PLATFORMS,
  getDefaultLoadout,
  getWeaponById,
  type AvengerHeroId,
  type AvengerWeaponDef,
} from '../config/avengersConfig';
import { clamp, type SimFighter, type SimRoom } from './pvpSimulation';
import type { PvpInputState } from '../types/pvpTypes';

export type AiDifficulty = 'easy' | 'normal' | 'boss';

interface DiffTuning {
  reactionInterval: number;
  aimErrorPx: number;
  leadFactor: number;
  dodgeChance: number;
  specialChance: number;
  fireChance: number;
  aggression: number;
  dashChance: number;
}

const TUNING: Record<AiDifficulty, DiffTuning> = {
  easy: {
    reactionInterval: 0.48,
    aimErrorPx: 235,
    leadFactor: 0.12,
    dodgeChance: 0.15,
    specialChance: 0.15,
    fireChance: 0.40,
    aggression: 0.40,
    dashChance: 0.06,
  },
  normal: {
    reactionInterval: 0.30,
    aimErrorPx: 150,
    leadFactor: 0.28,
    dodgeChance: 0.32,
    specialChance: 0.28,
    fireChance: 0.54,
    aggression: 0.58,
    dashChance: 0.16,
  },
  boss: {
    reactionInterval: 0.16,
    aimErrorPx: 82,
    leadFactor: 0.54,
    dodgeChance: 0.55,
    specialChance: 0.48,
    fireChance: 0.72,
    aggression: 0.75,
    dashChance: 0.30,
  },
};

export interface AiBrainState {
  timer: number;
  strafeDir: -1 | 0 | 1;
  strafeTimer: number;
  aimOffsetX: number;
  aimOffsetY: number;
  aimDriftPhase: number;
  pauseTimer: number;
  jumpHoldTimer: number;
  wantFirePrimary: boolean;
  wantFireSecondary: boolean;
  wantSpecial: boolean;
  wantDash: boolean;
  activeSlot: 0 | 1 | 2;
  swapTimer: number;
}

export function createAiBrainState(): AiBrainState {
  return {
    timer: 0,
    strafeDir: -1,
    strafeTimer: 0.8,
    aimOffsetX: 0,
    aimOffsetY: 0,
    aimDriftPhase: Math.random() * Math.PI * 2,
    pauseTimer: 0,
    jumpHoldTimer: 0,
    wantFirePrimary: false,
    wantFireSecondary: false,
    wantSpecial: false,
    wantDash: false,
    activeSlot: 0,
    swapTimer: 0.5,
  };
}

export function pickAiHero(choice: AvengerHeroId | 'random', playerHero: AvengerHeroId): AvengerHeroId {
  if (choice !== 'random') return choice;
  const pool = AVENGER_HERO_ORDER.filter((h) => h !== playerHero);
  return pool[Math.floor(Math.random() * pool.length)] || 'crimson';
}

function getSlotCd(ai: SimFighter, slot: 0 | 1 | 2): number {
  return slot === 0 ? ai.primaryCd : slot === 1 ? ai.secondaryCd : (ai.tertiaryCd ?? 0);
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
  const defaults = getDefaultLoadout(room.tier);
  const slotWeapons: [AvengerWeaponDef, AvengerWeaponDef, AvengerWeaponDef] = [
    getWeaponById(ai.selectedWeaponIds[0] ?? defaults[0], room.tier),
    getWeaponById(ai.selectedWeaponIds[1] ?? defaults[1], room.tier),
    getWeaponById(ai.selectedWeaponIds[2] ?? defaults[2], room.tier),
  ];

  brain.timer -= dt;
  brain.strafeTimer -= dt;
  brain.swapTimer -= dt;
  brain.pauseTimer = Math.max(0, brain.pauseTimer - dt);
  brain.aimDriftPhase += dt * (difficulty === 'boss' ? 1.8 : 2.6);
  brain.jumpHoldTimer = Math.max(0, brain.jumpHoldTimer - dt);

  const dx = enemy.x - ai.x;
  const dy = (enemy.y - 46) - (ai.y - 46);
  const dist = Math.hypot(dx, dy);

  // Contest power-ups smartly (always chase Overdrive/Shield/Ult, chase Medkit when hurt)
  let moveTargetX = enemy.x;
  let moveTargetY = enemy.y;
  let chasingPickup = false;
  let bestScore = -1;
  for (const p of room.pickups) {
    const pd = Math.hypot(p.x - ai.x, p.y - (ai.y - 40));
    if (pd > 520) continue;
    let priority = 0;
    if (p.kind === 'overdrive') priority = 1.4;
    else if (p.kind === 'super_charge' && ai.specialCd > 0.8) priority = 1.15;
    else if (p.kind === 'shield' && (ai.shieldHp ?? 0) < 30) priority = 1.05;
    else if (p.kind === 'arc_core' && (ai.hp < ai.maxHp * 0.7 || ai.energy < ai.maxEnergy * 0.4)) priority = 1.3;
    const score = priority * (560 - pd);
    if (score > bestScore && priority > 0) {
      bestScore = score;
      moveTargetX = p.x;
      moveTargetY = p.y;
      chasingPickup = true;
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
    if (pdist < 260 && movingToward) {
      incomingThreat = true;
      threatDir = proj.vx >= 0 ? 1 : -1;
      if (proj.y < ai.y - 90) threatFromAbove = true;
      break;
    }
  }

  // Tactical aim, weapon-slot switching, dash & firing decisions
  if (brain.timer <= 0) {
    brain.timer = cfg.reactionInterval;
    brain.aimOffsetX = (Math.random() - 0.5) * 2 * cfg.aimErrorPx;
    brain.aimOffsetY = (Math.random() - 0.5) * 2 * cfg.aimErrorPx;

    // Pick best drafted weapon slot dynamically!
    if (brain.swapTimer <= 0 || getSlotCd(ai, brain.activeSlot) > 0.28) {
      let bestSlot: 0 | 1 | 2 = brain.activeSlot;
      let bestVal = -999;
      for (const s of [0, 1, 2] as const) {
        const w = slotWeapons[s];
        const cd = getSlotCd(ai, s);
        let val = w.damage - cd * 42;
        if (w.behavior === 'rocket' || w.behavior === 'unibeam' || w.behavior === 'sky_lightning') {
          val += dist > 260 ? 14 : -4;
        }
        if (w.behavior === 'flame_orb' || w.behavior === 'melee_wave' || w.gunStyle === 'smg') {
          val += dist < 340 ? 16 : -6;
        }
        if (ai.energy < w.energyCost) val -= 25;
        if (val > bestVal) {
          bestVal = val;
          bestSlot = s;
        }
      }
      brain.activeSlot = bestSlot;
      brain.swapTimer = 0.7 + Math.random() * 0.9;
    }

    // Occasional natural human burst pause so AI doesn't relentlessly beam
    if (brain.pauseTimer <= 0 && Math.random() < (difficulty === 'easy' ? 0.24 : difficulty === 'normal' ? 0.16 : 0.08)) {
      brain.pauseTimer = difficulty === 'easy' ? 0.85 : difficulty === 'normal' ? 0.55 : 0.32;
    }

    const activeW = slotWeapons[brain.activeSlot];
    const altSlot = ((brain.activeSlot + 1) % 3) as 0 | 1 | 2;
    const altW = slotWeapons[altSlot];
    const hasRange = dist < 1350 && brain.pauseTimer <= 0;
    const canPrimary = getSlotCd(ai, brain.activeSlot) <= 0.05 && ai.energy >= Math.min(activeW.energyCost, 4);
    const canSecondary = getSlotCd(ai, altSlot) <= 0.05 && ai.energy >= Math.min(altW.energyCost, 4);

    brain.wantFirePrimary = hasRange && canPrimary && Math.random() < cfg.fireChance;
    brain.wantFireSecondary = hasRange && !brain.wantFirePrimary && canSecondary && Math.random() < cfg.fireChance;

    // Trigger hero Special smartly
    const specialReady = ai.specialCd <= 0 && ai.energy >= hero.specialEnergyCost;
    brain.wantSpecial = false;
    if (specialReady && Math.random() < cfg.specialChance) {
      if (ai.heroId === 'trident' && (incomingThreat || dist < 380)) brain.wantSpecial = true;
      else if (ai.heroId === 'crimson' && dist < 290) brain.wantSpecial = true;
      else if (ai.heroId === 'jester' && dist < 310) brain.wantSpecial = true;
      else if (ai.heroId === 'ratmech' && (incomingThreat || dist > 520)) brain.wantSpecial = true;
      else if (ai.heroId === 'ember' && dist < 480) brain.wantSpecial = true;
    }

    // Reactive dash (evade rockets or aggressively close in!)
    brain.wantDash = false;
    if ((ai.dashCd ?? 0) <= 0) {
      if (incomingThreat && Math.random() < cfg.dashChance) {
        brain.wantDash = true;
      } else if (dist > 520 && Math.random() < cfg.dashChance * 0.25) {
        brain.wantDash = true;
      }
    }

    // Reactive dodge jump
    if (incomingThreat && Math.random() < cfg.dodgeChance) {
      if (ai.onGround && !threatFromAbove) {
        brain.jumpHoldTimer = hero.canFly ? 0.42 : 0.18;
      } else if (hero.canFly && ai.energy > 28) {
        brain.jumpHoldTimer = 0.35;
      }
    }
  }

  // Movement & spacing per hero archetype
  const preferredDist =
    ai.heroId === 'ember' ? 440 :
    ai.heroId === 'ratmech' ? 390 :
    ai.heroId === 'jester' ? 260 :
    ai.heroId === 'crimson' ? 240 : 220;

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
      brain.strafeTimer = 0.42 + Math.random() * 0.68;
      const roll = Math.random();
      if (dist > preferredDist + 130) {
        brain.strafeDir = dx >= 0 ? 1 : -1;
      } else if (dist < preferredDist - 100 && Math.random() > cfg.aggression * 0.45) {
        brain.strafeDir = dx >= 0 ? -1 : 1;
      } else {
        brain.strafeDir = roll < 0.45 ? 1 : roll < 0.9 ? -1 : 0;
      }
    }

    if (ai.x < 140) brain.strafeDir = 1;
    else if (ai.x > PVP_ARENA_WIDTH - 140) brain.strafeDir = -1;

    if (brain.strafeDir < 0) left = true;
    else if (brain.strafeDir > 0) right = true;

    if (enemy.y < ai.y - 95) {
      if (ai.onGround || (hero.canFly && ai.energy > 22) || (hero.canGlide && ai.vy > 80)) {
        up = true;
      }
    } else if (enemy.y > ai.y + 110 && ai.onGround && ai.y < PVP_FLOOR_Y - 10) {
      const onOneWay = PVP_PLATFORMS.some(
        (pl) => pl.oneWay && Math.abs(ai.y - pl.y) < 10 && ai.x >= pl.x && ai.x <= pl.x + pl.w
      );
      if (onOneWay && Math.random() < 0.08) down = true;
    }

    if (hero.canFly && !ai.onGround && ai.y > PVP_FLOOR_Y - 460 && ai.energy > 55 && Math.random() < 0.14) {
      up = true;
    }

    if (hero.canShieldGuard && incomingThreat && ai.onGround && Math.random() < cfg.dodgeChance * 0.72) {
      down = true;
      left = false;
      right = false;
      up = false;
      if (threatDir !== 0 && dist < 120) {
        if (threatDir > 0) left = true;
        else right = true;
      }
    }
  }

  // Opportunistic barrel shot only on Boss difficulty so lower tiers feel fair
  let aimX = enemy.x;
  let aimY = enemy.y - 78;
  let shotBarrel = false;
  if (difficulty === 'boss' && brain.pauseTimer <= 0) {
    for (const barrel of room.barrels) {
      if (barrel.exploded) continue;
      if (Math.hypot(enemy.x - barrel.x, (enemy.y - 50) - barrel.y) < 130 && Math.random() < 0.35) {
        aimX = barrel.x + (Math.random() - 0.5) * 40;
        aimY = barrel.y + (Math.random() - 0.5) * 30;
        shotBarrel = true;
        brain.wantFirePrimary = true;
        break;
      }
    }
  }

  const activeWeapon = slotWeapons[brain.activeSlot];
  if (!shotBarrel) {
    const travelTime = clamp(dist / Math.max(400, activeWeapon.speed), 0, 0.55) * cfg.leadFactor;
    const driftScale = cfg.aimErrorPx * 0.28;
    const driftX = Math.sin(brain.aimDriftPhase) * driftScale;
    const driftY = Math.cos(brain.aimDriftPhase * 1.3) * driftScale * 0.8;
    // Extra natural scatter at long distances so AI doesn't snipe across the big arena
    const rangeScatter = dist > 560 ? clamp((dist - 560) / 700, 0, 1) * 0.55 : 0;
    aimX = enemy.x + enemy.vx * travelTime + brain.aimOffsetX * (1 + rangeScatter) + driftX;
    aimY = enemy.y - 78 + enemy.vy * travelTime * 0.5 + brain.aimOffsetY * (1 + rangeScatter) + driftY;

    if (activeWeapon.gravity > 100 && activeWeapon.behavior !== 'sky_lightning') {
      aimY -= 0.5 * activeWeapon.gravity * travelTime * travelTime;
    }
    if (activeWeapon.behavior === 'sky_lightning') {
      aimX = enemy.x + enemy.vx * 0.14 * cfg.leadFactor + brain.aimOffsetX * 0.7;
      aimY = enemy.y;
    }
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
    dash: brain.wantDash,
    activeSlot: brain.activeSlot,
    seq: Math.floor(Math.random() * 100000),
  };
}
