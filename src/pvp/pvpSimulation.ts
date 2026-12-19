import {
  AVENGER_HEROES,
  PVP_ARENA_HEIGHT,
  PVP_ARENA_WIDTH,
  PVP_GRAVITY,
  PVP_JUMP_PADS,
  PVP_PLATFORMS,
  PVP_ROUND_DURATION_SEC,
  PVP_TOTAL_ROUNDS,
  tierForRound,
  type AvengerHeroId,
  type AvengerWeaponDef,
  type WeaponTier,
} from './avengersConfig';
import type {
  PvpEffectEvent,
  PvpFighterNet,
  PvpInputState,
  PvpPickupNet,
  PvpProjectileNet,
  PvpRoomPhase,
  PvpSnapshot,
} from './pvpTypes';

export interface SimFighter extends PvpFighterNet {
  airJumpsLeft: number;
  prevUp: boolean;
  prevSpecial: boolean;
  dropThroughTimer: number;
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
  events: PvpEffectEvent[];
  nextEntityId: number;
  pickupSpawnTimer: number;
  resultEmitted: boolean;
}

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
    seq: 0,
  };
}

export function sanitizeInput(raw: Partial<PvpInputState> | null | undefined, fighter: SimFighter): PvpInputState {
  if (!raw || typeof raw !== 'object') return fighter.input;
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
    seq: typeof raw.seq === 'number' && Number.isFinite(raw.seq) ? raw.seq : 0,
  };
}

export function createSimFighter(
  uid: string,
  username: string,
  heroId: AvengerHeroId,
  slotIndex: 0 | 1,
  preserveScore?: { roundWins: number; damageDealt: number }
): SimFighter {
  const hero = AVENGER_HEROES[heroId];
  const x = slotIndex === 0 ? 220 : PVP_ARENA_WIDTH - 220;
  const y = 780;
  const facing: 1 | -1 = slotIndex === 0 ? 1 : -1;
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
    hp: hero.maxHp,
    maxHp: hero.maxHp,
    energy: hero.maxEnergy,
    maxEnergy: hero.maxEnergy,
    onGround: true,
    isFlying: false,
    isGuarding: false,
    specialCd: 0,
    primaryCd: 0,
    secondaryCd: 0,
    invulnTimer: 0,
    roundWins: preserveScore?.roundWins ?? 0,
    damageDealt: preserveScore?.damageDealt ?? 0,
    alive: true,
    airJumpsLeft: hero.extraJumps,
    prevUp: false,
    prevSpecial: false,
    dropThroughTimer: 0,
    input: defaultInput(facing),
  };
}

export function createSimRoom(
  id: string,
  host: { uid: string; username: string; heroId: AvengerHeroId },
  guest: { uid: string; username: string; heroId: AvengerHeroId }
): SimRoom {
  return {
    id,
    phase: 'COUNTDOWN',
    round: 1,
    tier: tierForRound(1),
    phaseTimer: 2.6,
    roundWinnerUid: null,
    matchWinnerUid: null,
    winReason: null,
    fighters: [
      createSimFighter(host.uid, host.username, host.heroId, 0),
      createSimFighter(guest.uid, guest.username, guest.heroId, 1),
    ],
    projectiles: [],
    pickups: [],
    events: [],
    nextEntityId: 1,
    pickupSpawnTimer: 7.5,
    resultEmitted: false,
  };
}

function emitEvent(room: SimRoom, event: Omit<PvpEffectEvent, 'id'>): void {
  room.events.push({ ...event, id: room.nextEntityId++ });
}

function applyDamage(
  room: SimRoom,
  attacker: SimFighter,
  target: SimFighter,
  rawDamage: number,
  knockbackX: number,
  knockbackY: number,
  isHeadshot: boolean
): void {
  if (!target.alive || target.invulnTimer > 0 || room.phase !== 'ROUND_ACTIVE') return;
  let dmg = rawDamage * (isHeadshot ? 1.25 : 1);
  if (target.isGuarding) {
    dmg *= 0.4;
    emitEvent(room, {
      kind: 'shield_clang',
      x: target.x,
      y: target.y - 44,
      radius: 28,
      color: '#60a5fa',
    });
  }
  const applied = Math.max(1, Math.round(dmg));
  target.hp = Math.max(0, target.hp - applied);
  attacker.damageDealt += applied;
  const kbScale = target.isGuarding ? 0.35 : 1;
  target.vx += knockbackX * kbScale;
  target.vy += knockbackY * kbScale;
  emitEvent(room, {
    kind: 'hit',
    x: target.x,
    y: target.y - (isHeadshot ? 66 : 42),
    radius: isHeadshot ? 26 : 18,
    color: isHeadshot ? '#facc15' : '#ef4444',
  });
  if (target.hp <= 0) {
    target.alive = false;
  }
}

function spawnWeaponProjectiles(
  room: SimRoom,
  shooter: SimFighter,
  enemy: SimFighter,
  weapon: AvengerWeaponDef
): void {
  const angle = shooter.aimAngle;
  const muzzleX = shooter.x + Math.cos(angle) * 24;
  const muzzleY = shooter.y - 46 + Math.sin(angle) * 20;

  if (weapon.behavior === 'sky_lightning') {
    const targetX = clamp(shooter.input.aimX, 60, PVP_ARENA_WIDTH - 60);
    const strikeY = clamp(shooter.input.aimY, 120, 780);
    emitEvent(room, {
      kind: 'lightning',
      x: targetX,
      y: 0,
      x2: targetX,
      y2: 780,
      radius: weapon.splashRadius,
      color: weapon.glowColor,
    });
    const distX = Math.abs(enemy.x - targetX);
    if (distX <= weapon.splashRadius && enemy.y >= strikeY - 260) {
      const dir = enemy.x >= targetX ? 1 : -1;
      applyDamage(room, shooter, enemy, weapon.damage, dir * weapon.knockback, -260, false);
    }
    return;
  }

  for (let i = 0; i < weapon.burstCount; i++) {
    const offset =
      weapon.burstCount === 1
        ? (Math.random() - 0.5) * weapon.spreadRad
        : ((i / (weapon.burstCount - 1)) - 0.5) * weapon.spreadRad;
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
  if (fighter.heroId === 'ironman') {
    fighter.vx = Math.cos(angle) * 900;
    fighter.vy = Math.sin(angle) * 620 - 110;
    fighter.invulnTimer = 0.36;
    emitEvent(room, {
      kind: 'thruster',
      x: fighter.x,
      y: fighter.y - 40,
      radius: 75,
      color: '#38bdf8',
    });
    const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
    if (dist < 130) {
      applyDamage(room, fighter, enemy, 22, Math.cos(angle) * 420, -240, false);
    }
  } else if (fighter.heroId === 'thor') {
    fighter.vy = fighter.onGround ? -380 : 620;
    fighter.invulnTimer = 0.28;
    emitEvent(room, {
      kind: 'lightning',
      x: fighter.x,
      y: Math.max(0, fighter.y - 280),
      x2: fighter.x,
      y2: fighter.y,
      radius: 150,
      color: '#93c5fd',
    });
    const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
    if (dist < 165) {
      const dir = enemy.x >= fighter.x ? 1 : -1;
      applyDamage(room, fighter, enemy, 32, dir * 500, -320, false);
    }
  } else if (fighter.heroId === 'cap') {
    fighter.invulnTimer = 0.55;
    emitEvent(room, {
      kind: 'shield_clang',
      x: fighter.x,
      y: fighter.y - 42,
      radius: 120,
      color: '#60a5fa',
    });
    for (const proj of room.projectiles) {
      if (proj.ownerUid !== fighter.uid && Math.hypot(proj.x - fighter.x, proj.y - (fighter.y - 42)) < 125) {
        proj.ownerUid = fighter.uid;
        proj.vx = -proj.vx * 1.2;
        proj.vy = -proj.vy * 1.2;
        proj.damage = Math.round(proj.damage * 1.2);
        proj.hitUids.clear();
      }
    }
    const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
    if (dist < 125) {
      const dir = enemy.x >= fighter.x ? 1 : -1;
      applyDamage(room, fighter, enemy, 24, dir * 480, -240, false);
    }
  } else {
    const backDir = Math.cos(angle) >= 0 ? -1 : 1;
    fighter.vx = backDir * 640;
    fighter.vy = -520;
    fighter.invulnTimer = 0.32;
    const w = hero.weapons[room.tier][0];
    spawnWeaponProjectiles(room, fighter, enemy, {
      ...w,
      burstCount: 2,
      spreadRad: 0.14,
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
  f.specialCd = Math.max(0, f.specialCd - dt);
  f.invulnTimer = Math.max(0, f.invulnTimer - dt);
  f.dropThroughTimer = Math.max(0, f.dropThroughTimer - dt);
  f.energy = Math.min(f.maxEnergy, f.energy + hero.energyRegenPerSec * dt);

  const dx = inp.aimX - f.x;
  const dy = inp.aimY - (f.y - 46);
  f.aimAngle = Math.atan2(dy, dx);
  f.facing = dx >= 0 ? 1 : -1;

  const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  f.isGuarding = Boolean(hero.canShieldGuard && inp.down && f.onGround);
  const speedMult = f.isGuarding ? 0.55 : 1;
  const targetVx = moveDir * hero.moveSpeed * speedMult;
  const accel = f.onGround ? 18 : 9;
  f.vx += (targetVx - f.vx) * Math.min(1, accel * dt);

  if (inp.down && f.onGround && f.y < 775) {
    f.dropThroughTimer = 0.22;
    f.onGround = false;
  }

  const upJustPressed = inp.up && !f.prevUp;
  let justJumped = false;
  if (upJustPressed) {
    if (f.onGround) {
      f.vy = hero.jumpVelocity;
      f.onGround = false;
      justJumped = true;
    } else if (f.airJumpsLeft > 0 && !hero.canFly) {
      f.vy = hero.jumpVelocity * 0.92;
      f.airJumpsLeft -= 1;
      justJumped = true;
    }
  }
  f.prevUp = inp.up;

  f.isFlying = false;
  if (hero.canFly && inp.up && !f.onGround && !justJumped && f.energy > 3) {
    f.isFlying = true;
    f.vy = Math.max(f.vy - 2550 * dt, -430);
    f.energy = Math.max(0, f.energy - hero.flightEnergyPerSec * dt);
    if (Math.random() < 0.35) {
      emitEvent(room, {
        kind: 'thruster',
        x: f.x - f.facing * 6,
        y: f.y - 12,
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
    f.vy = Math.min(f.vy, 980);
  }

  const prevY = f.y;
  f.x += f.vx * dt;
  f.y += f.vy * dt;

  f.x = clamp(f.x, 38, PVP_ARENA_WIDTH - 38);
  if (f.y < 76) {
    f.y = 76;
    f.vy = Math.max(0, f.vy);
  }

  f.onGround = false;
  for (const plat of PVP_PLATFORMS) {
    if (plat.oneWay && f.dropThroughTimer > 0) continue;
    const halfW = 16;
    const withinX = f.x + halfW > plat.x && f.x - halfW < plat.x + plat.w;
    if (withinX && f.vy >= 0 && prevY <= plat.y + 8 && f.y >= plat.y) {
      f.y = plat.y;
      f.vy = 0;
      f.onGround = true;
      f.airJumpsLeft = hero.extraJumps;
      break;
    }
  }

  if (f.y >= 780) {
    f.y = 780;
    f.vy = 0;
    f.onGround = true;
    f.airJumpsLeft = hero.extraJumps;
  }

  for (const pad of PVP_JUMP_PADS) {
    if (f.x >= pad.x && f.x <= pad.x + pad.w && Math.abs(f.y - 780) < 20 && f.vy >= -80) {
      f.vy = pad.vyBoost;
      f.vx += pad.vxBoost;
      f.onGround = false;
      f.airJumpsLeft = hero.extraJumps;
      emitEvent(room, {
        kind: 'jump_pad',
        x: pad.x + pad.w / 2,
        y: pad.y,
        radius: 52,
        color: '#38bdf8',
      });
    }
  }

  for (let i = room.pickups.length - 1; i >= 0; i--) {
    const p = room.pickups[i];
    if (Math.hypot(p.x - f.x, p.y - (f.y - 40)) < 46) {
      f.energy = Math.min(f.maxEnergy, f.energy + 42);
      f.hp = Math.min(f.maxHp, f.hp + 22);
      emitEvent(room, {
        kind: 'pickup',
        x: p.x,
        y: p.y,
        radius: 36,
        color: '#34d399',
      });
      room.pickups.splice(i, 1);
    }
  }

  if (inp.special && !f.prevSpecial) {
    triggerSpecial(room, f, enemy);
  }
  f.prevSpecial = inp.special;

  const [w1, w2] = hero.weapons[room.tier];
  if (inp.firePrimary && f.primaryCd <= 0 && f.energy >= w1.energyCost) {
    f.energy -= w1.energyCost;
    f.primaryCd = w1.cooldownSec;
    spawnWeaponProjectiles(room, f, enemy, w1);
  } else if (inp.fireSecondary && f.secondaryCd <= 0 && f.energy >= w2.energyCost) {
    f.energy -= w2.energyCost;
    f.secondaryCd = w2.cooldownSec;
    spawnWeaponProjectiles(room, f, enemy, w2);
  }
}

function stepProjectiles(room: SimRoom, f0: SimFighter, f1: SimFighter, dt: number): void {
  for (let i = room.projectiles.length - 1; i >= 0; i--) {
    const p = room.projectiles[i];
    p.age += dt;
    if (p.age >= p.ttlSec) {
      room.projectiles.splice(i, 1);
      continue;
    }

    const owner = p.ownerUid === f0.uid ? f0 : f1;
    const enemy = p.ownerUid === f0.uid ? f1 : f0;

    if (p.behavior === 'boomerang_hammer') {
      if (!p.returning && p.age > 0.55) {
        p.returning = true;
        p.hitUids.clear();
      }
      if (p.returning) {
        const tx = owner.x;
        const ty = owner.y - 46;
        const ang = Math.atan2(ty - p.y, tx - p.x);
        const speed = Math.max(760, Math.hypot(p.vx, p.vy));
        p.vx = Math.cos(ang) * speed;
        p.vy = Math.sin(ang) * speed;
        if (Math.hypot(tx - p.x, ty - p.y) < 34) {
          room.projectiles.splice(i, 1);
          continue;
        }
      } else if (p.homingTurnRate > 0 && enemy.alive) {
        const desired = Math.atan2(enemy.y - 46 - p.y, enemy.x - p.x);
        const cur = Math.atan2(p.vy, p.vx);
        let diff = desired - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const nextAng = cur + clamp(diff, -p.homingTurnRate * dt, p.homingTurnRate * dt);
        const spd = Math.hypot(p.vx, p.vy);
        p.vx = Math.cos(nextAng) * spd;
        p.vy = Math.sin(nextAng) * spd;
      }
    } else if (p.homingTurnRate > 0 && enemy.alive && p.age > 0.08) {
      const desired = Math.atan2(enemy.y - 46 - p.y, enemy.x - p.x);
      const cur = Math.atan2(p.vy, p.vx);
      let diff = desired - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const nextAng = cur + clamp(diff, -p.homingTurnRate * dt, p.homingTurnRate * dt);
      const spd = Math.hypot(p.vx, p.vy);
      p.vx = Math.cos(nextAng) * spd;
      p.vy = Math.sin(nextAng) * spd;
    }

    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    let removed = false;
    if (p.x < 20 || p.x > PVP_ARENA_WIDTH - 20) {
      if ((p.bouncesLeft ?? 0) > 0) {
        p.vx = -p.vx;
        p.x = clamp(p.x, 22, PVP_ARENA_WIDTH - 22);
        p.bouncesLeft = (p.bouncesLeft ?? 0) - 1;
      } else if (p.behavior !== 'boomerang_hammer') {
        removed = true;
      }
    }

    if (!removed && p.y >= 778) {
      if ((p.bouncesLeft ?? 0) > 0) {
        p.vy = -Math.abs(p.vy) * 0.92;
        p.y = 776;
        p.bouncesLeft = (p.bouncesLeft ?? 0) - 1;
      } else if (p.behavior !== 'boomerang_hammer') {
        if (p.splashRadius > 0) {
          emitEvent(room, {
            kind: 'explosion',
            x: p.x,
            y: 778,
            radius: p.splashRadius,
            color: p.color,
          });
          if (enemy.alive && Math.hypot(enemy.x - p.x, enemy.y - 40 - 778) <= p.splashRadius + 24) {
            const dir = enemy.x >= p.x ? 1 : -1;
            applyDamage(room, owner, enemy, p.damage * 0.78, dir * p.knockback, -240, false);
          }
        }
        removed = true;
      }
    }

    if (removed) {
      room.projectiles.splice(i, 1);
      continue;
    }

    if (enemy.alive && !p.hitUids.has(enemy.uid)) {
      const headDist = Math.hypot(p.x - enemy.x, p.y - (enemy.y - 66));
      const bodyHit =
        Math.abs(p.x - enemy.x) <= 20 + p.radius &&
        p.y >= enemy.y - 76 - p.radius &&
        p.y <= enemy.y + p.radius;
      const isHeadshot = headDist <= 15 + p.radius;

      if (isHeadshot || bodyHit) {
        const kbDir = p.vx >= 0 ? 1 : -1;
        applyDamage(room, owner, enemy, p.damage, kbDir * p.knockback, -200, isHeadshot);
        if (p.splashRadius > 0) {
          emitEvent(room, {
            kind: p.behavior === 'lightning_bolt' ? 'lightning' : 'explosion',
            x: p.x,
            y: p.y,
            radius: p.splashRadius,
            color: p.glowColor,
          });
        }
        if (p.behavior === 'boomerang_hammer') {
          p.hitUids.add(enemy.uid);
          p.returning = true;
        } else if (p.behavior === 'ricochet_shield' && (p.bouncesLeft ?? 0) > 0) {
          p.hitUids.add(enemy.uid);
          p.vx = -p.vx;
          p.bouncesLeft = (p.bouncesLeft ?? 0) - 1;
        } else {
          room.projectiles.splice(i, 1);
        }
      }
    }
  }
}

export function resetSimFightersForRound(room: SimRoom): void {
  const f0 = room.fighters[0];
  const f1 = room.fighters[1];
  if (!f1) return;
  room.fighters[0] = createSimFighter(f0.uid, f0.username, f0.heroId, 0, {
    roundWins: f0.roundWins,
    damageDealt: f0.damageDealt,
  });
  room.fighters[1] = createSimFighter(f1.uid, f1.username, f1.heroId, 1, {
    roundWins: f1.roundWins,
    damageDealt: f1.damageDealt,
  });
  room.projectiles = [];
  room.pickups = [];
  room.events = [];
  room.pickupSpawnTimer = 7.5;
  room.roundWinnerUid = null;
}

export function stepSimRoom(room: SimRoom, dt: number): { matchEnded: boolean } {
  const a = room.fighters[0];
  const b = room.fighters[1];
  if (!b) return { matchEnded: false };

  if (room.phase === 'COUNTDOWN') {
    room.phaseTimer -= dt;
    if (room.phaseTimer <= 0) {
      room.phase = 'ROUND_ACTIVE';
      room.phaseTimer = PVP_ROUND_DURATION_SEC;
    }
    return { matchEnded: false };
  }

  if (room.phase === 'ROUND_ACTIVE') {
    room.phaseTimer -= dt;
    room.pickupSpawnTimer -= dt;
    if (room.pickupSpawnTimer <= 0 && room.pickups.length < 2) {
      room.pickupSpawnTimer = 10;
      const spot = Math.random() < 0.5 ? { x: 800, y: 472 } : { x: 800, y: 212 };
      room.pickups.push({ id: room.nextEntityId++, x: spot.x, y: spot.y, kind: 'arc_core' });
    }

    stepFighter(room, a, b, dt);
    stepFighter(room, b, a, dt);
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
      if (room.round >= PVP_TOTAL_ROUNDS) {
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
      room.phaseTimer = 3.0;
    }
    return { matchEnded: false };
  }

  if (room.phase === 'ROUND_OVER') {
    room.phaseTimer -= dt;
    if (room.phaseTimer <= 0) {
      room.round += 1;
      room.tier = tierForRound(room.round);
      resetSimFightersForRound(room);
      room.phase = 'COUNTDOWN';
      room.phaseTimer = 2.6;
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
      invulnTimer: Number(f.invulnTimer.toFixed(2)),
      roundWins: f.roundWins,
      damageDealt: f.damageDealt,
      alive: f.alive,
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
    events: room.events.splice(0, room.events.length),
  };
}
