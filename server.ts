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
  AVENGER_HEROES,
  isAvengerHeroId,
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
} from './src/pvp/avengersConfig';
import type {
  ClientToServerMsg,
  PvpEffectEvent,
  PvpFighterNet,
  PvpInputState,
  PvpPickupNet,
  PvpProjectileNet,
  PvpRoomPhase,
  PvpSnapshot,
  ServerToClientMsg,
} from './src/pvp/pvpTypes';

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
  roomId: string | null;
  authenticated: boolean;
}

interface InternalFighter extends PvpFighterNet {
  airJumpsLeft: number;
  prevUp: boolean;
  prevSpecial: boolean;
  dropThroughTimer: number;
  input: PvpInputState;
}

interface InternalProjectile extends PvpProjectileNet {
  damage: number;
  gravity: number;
  splashRadius: number;
  homingTurnRate: number;
  knockback: number;
  ttlSec: number;
  hitUids: Set<string>;
}

interface MatchRoom {
  id: string;
  kind: 'random' | 'invite';
  hostUid: string;
  targetUid?: string;
  inviteId?: string;
  phase: PvpRoomPhase;
  round: number;
  tier: WeaponTier;
  phaseTimer: number;
  roundWinnerUid: string | null;
  matchWinnerUid: string | null;
  winReason: 'rounds' | 'damage_tiebreak' | 'forfeit' | null;
  fighters: [InternalFighter, InternalFighter | null];
  projectiles: InternalProjectile[];
  pickups: PvpPickupNet[];
  events: PvpEffectEvent[];
  nextEntityId: number;
  pickupSpawnTimer: number;
  tickInterval: NodeJS.Timeout | null;
  resultEmitted: boolean;
}

const sessions = new Map<WebSocket, ClientSession>();
const httpSessions = new Map<string, ClientSession>();
const onlineByUid = new Map<string, ClientSession>();
const matchmakingQueue: string[] = [];
const rooms = new Map<string, MatchRoom>();

function defaultInput(facing: 1 | -1): PvpInputState {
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

function createFighter(
  uid: string,
  username: string,
  heroId: AvengerHeroId,
  slotIndex: 0 | 1,
  preserveScore?: { roundWins: number; damageDealt: number }
): InternalFighter {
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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function emitEvent(
  room: MatchRoom,
  event: Omit<PvpEffectEvent, 'id'>
): void {
  room.events.push({ ...event, id: room.nextEntityId++ });
}

function applyDamage(
  room: MatchRoom,
  attacker: InternalFighter,
  target: InternalFighter,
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
  room: MatchRoom,
  shooter: InternalFighter,
  enemy: InternalFighter,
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

function triggerSpecial(
  room: MatchRoom,
  fighter: InternalFighter,
  enemy: InternalFighter
): void {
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
    // Hawkeye Acrobat Backflip + instant twin arrows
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

function stepFighter(
  room: MatchRoom,
  f: InternalFighter,
  enemy: InternalFighter,
  dt: number
): void {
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

  // Flight / Glide mechanics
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

  // Arena bounds
  f.x = clamp(f.x, 38, PVP_ARENA_WIDTH - 38);
  if (f.y < 76) {
    f.y = 76;
    f.vy = Math.max(0, f.vy);
  }

  // Platform collisions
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

  // Jump pads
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

  // Pickups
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

  // Weapons & Special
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

function stepProjectiles(
  room: MatchRoom,
  f0: InternalFighter,
  f1: InternalFighter,
  dt: number
): void {
  for (let i = room.projectiles.length - 1; i >= 0; i--) {
    const p = room.projectiles[i];
    p.age += dt;
    if (p.age >= p.ttlSec) {
      room.projectiles.splice(i, 1);
      continue;
    }

    const owner = p.ownerUid === f0.uid ? f0 : f1;
    const enemy = p.ownerUid === f0.uid ? f1 : f0;

    // Boomerang hammer return logic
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

    // Arena wall bounce or expire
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

    // Check enemy hit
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

function buildSnapshot(room: MatchRoom): PvpSnapshot {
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
    fighters: [
      {
        uid: f0.uid,
        username: f0.username,
        heroId: f0.heroId,
        x: Math.round(f0.x),
        y: Math.round(f0.y),
        vx: Math.round(f0.vx),
        vy: Math.round(f0.vy),
        facing: f0.facing,
        aimAngle: Number(f0.aimAngle.toFixed(3)),
        hp: f0.hp,
        maxHp: f0.maxHp,
        energy: Math.round(f0.energy),
        maxEnergy: f0.maxEnergy,
        onGround: f0.onGround,
        isFlying: f0.isFlying,
        isGuarding: f0.isGuarding,
        specialCd: Number(f0.specialCd.toFixed(2)),
        primaryCd: Number(f0.primaryCd.toFixed(2)),
        secondaryCd: Number(f0.secondaryCd.toFixed(2)),
        invulnTimer: Number(f0.invulnTimer.toFixed(2)),
        roundWins: f0.roundWins,
        damageDealt: f0.damageDealt,
        alive: f0.alive,
      },
      {
        uid: f1.uid,
        username: f1.username,
        heroId: f1.heroId,
        x: Math.round(f1.x),
        y: Math.round(f1.y),
        vx: Math.round(f1.vx),
        vy: Math.round(f1.vy),
        facing: f1.facing,
        aimAngle: Number(f1.aimAngle.toFixed(3)),
        hp: f1.hp,
        maxHp: f1.maxHp,
        energy: Math.round(f1.energy),
        maxEnergy: f1.maxEnergy,
        onGround: f1.onGround,
        isFlying: f1.isFlying,
        isGuarding: f1.isGuarding,
        specialCd: Number(f1.specialCd.toFixed(2)),
        primaryCd: Number(f1.primaryCd.toFixed(2)),
        secondaryCd: Number(f1.secondaryCd.toFixed(2)),
        invulnTimer: Number(f1.invulnTimer.toFixed(2)),
        roundWins: f1.roundWins,
        damageDealt: f1.damageDealt,
        alive: f1.alive,
      },
    ],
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

function broadcastRoomState(room: MatchRoom): void {
  const snapshot = buildSnapshot(room);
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

function resetFightersForRound(room: MatchRoom): void {
  const f0 = room.fighters[0];
  const f1 = room.fighters[1];
  if (!f1) return;
  const s0 = onlineByUid.get(f0.uid);
  const s1 = onlineByUid.get(f1.uid);
  room.fighters[0] = createFighter(f0.uid, f0.username, s0?.heroId || f0.heroId, 0, {
    roundWins: f0.roundWins,
    damageDealt: f0.damageDealt,
  });
  room.fighters[1] = createFighter(f1.uid, f1.username, s1?.heroId || f1.heroId, 1, {
    roundWins: f1.roundWins,
    damageDealt: f1.damageDealt,
  });
  room.projectiles = [];
  room.pickups = [];
  room.events = [];
  room.pickupSpawnTimer = 7.5;
  room.roundWinnerUid = null;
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

  room.phase = 'COUNTDOWN';
  room.round = 1;
  room.tier = tierForRound(1);
  room.phaseTimer = 2.6;

  const dt = 1 / 30;
  room.tickInterval = setInterval(() => {
    const a = room.fighters[0];
    const b = room.fighters[1];
    if (!b) return;

    if (room.phase === 'COUNTDOWN') {
      room.phaseTimer -= dt;
      if (room.phaseTimer <= 0) {
        room.phase = 'ROUND_ACTIVE';
        room.phaseTimer = PVP_ROUND_DURATION_SEC;
      }
      broadcastRoomState(room);
      return;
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

      // Check round end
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
          broadcastRoomState(room);
          emitMatchResult(room);
          setTimeout(() => cleanupRoom(room.id), 15000);
          return;
        }
        room.phase = 'ROUND_OVER';
        room.phaseTimer = 3.0;
      }
      broadcastRoomState(room);
      return;
    }

    if (room.phase === 'ROUND_OVER') {
      room.phaseTimer -= dt;
      if (room.phaseTimer <= 0) {
        room.round += 1;
        room.tier = tierForRound(room.round);
        resetFightersForRound(room);
        room.phase = 'COUNTDOWN';
        room.phaseTimer = 2.6;
      }
      broadcastRoomState(room);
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
      phase: 'COUNTDOWN',
      round: 1,
      tier: 1,
      phaseTimer: 2.6,
      roundWinnerUid: null,
      matchWinnerUid: null,
      winReason: null,
      fighters: [
        createFighter(sessA.uid, sessA.username, sessA.heroId, 0),
        createFighter(sessB.uid, sessB.username, sessB.heroId, 1),
      ],
      projectiles: [],
      pickups: [],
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
  heroId: unknown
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
    session.heroId = isAvengerHeroId(heroId) ? heroId : 'ironman';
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
    const res = await authenticateSession(session, msg.token, msg.username, msg.heroId);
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
    }
    return;
  }

  if (msg.type === 'FIND_RANDOM') {
    handleLeaveRoom(session);
    removeFromQueue(session.uid);
    if (isAvengerHeroId(msg.heroId)) {
      session.heroId = msg.heroId;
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
      fighters: [createFighter(session.uid, session.username, session.heroId, 0), null],
      projectiles: [],
      pickups: [],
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
    room.fighters[1] = createFighter(session.uid, session.username, session.heroId, 1);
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
    const raw = msg.input;
    fighter.input = {
      left: Boolean(raw.left),
      right: Boolean(raw.right),
      up: Boolean(raw.up),
      down: Boolean(raw.down),
      aimX: Number.isFinite(raw.aimX) ? clamp(raw.aimX, 0, PVP_ARENA_WIDTH) : fighter.x,
      aimY: Number.isFinite(raw.aimY) ? clamp(raw.aimY, 0, PVP_ARENA_HEIGHT) : fighter.y - 45,
      firePrimary: Boolean(raw.firePrimary),
      fireSecondary: Boolean(raw.fireSecondary),
      special: Boolean(raw.special),
      seq: typeof raw.seq === 'number' ? raw.seq : 0,
    };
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
      heroId: 'ironman',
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

  setInterval(() => {
    const now = Date.now();
    for (const session of Array.from(httpSessions.values())) {
      if (now - session.lastSeenAt > 30000) {
        closeSession(session, 'HTTP session timed out');
      }
    }
  }, 10000);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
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
      heroId: 'ironman',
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
