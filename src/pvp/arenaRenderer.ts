import {
  AVENGER_HEROES,
  PVP_ARENA_HEIGHT,
  PVP_ARENA_WIDTH,
  PVP_FLOOR_Y,
  PVP_GRAVITY,
  PVP_JUMP_PADS,
  PVP_PLATFORMS,
  PVP_ROUND_SAWS,
  PVP_ROUND_SPIKES,
  type AvengerHeroId,
  type GunStyle,
} from './avengersConfig';
import type { PvpBarrelNet, PvpFighterNet, PvpProjectileNet, PvpSnapshot } from './pvpTypes';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'ring' | 'smoke' | 'fire' | 'debris' | 'dust' | 'droplet' | 'comic_boom' | 'star_flash';
  gravity?: number;
  rot?: number;
  vrot?: number;
}

interface BoltVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
  mainPts: Array<{ x: number; y: number }>;
  branches: Array<Array<{ x: number; y: number }>>;
}

interface BeamVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
  heroId?: AvengerHeroId;
}

interface FloatingText {
  x: number;
  y: number;
  vx: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface TrailPoint {
  x: number;
  y: number;
}

interface VerletNode {
  x: number;
  y: number;
  ox: number;
  oy: number;
  r: number;
  invMass: number;
}

interface VerletBone {
  a: number;
  b: number;
  len: number;
  stiff: number;
}

interface DroppedWeapon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vangle: number;
  style: GunStyle;
}

// Node indices:
// 0: head, 1: neck, 2: chest, 3: hip
// 4: elbowL, 5: handL, 6: elbowR, 7: handR
// 8: kneeL, 9: footL, 10: kneeR, 11: footR
interface RagdollBody {
  nodes: VerletNode[];
  bones: VerletBone[];
  heroId: AvengerHeroId;
  facing: 1 | -1;
  weapon: DroppedWeapon | null;
  age: number;
}

interface ScorchDecal {
  x: number;
  y: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
}

interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  color: string;
  life: number;
  maxLife: number;
  scaleX: number;
  scaleY: number;
  lean: number;
}

interface ProjVisual {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lastNetX: number;
  lastNetY: number;
  ang: number;
}

interface VisualFighter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  aimAngle: number;
  scaleX: number;
  scaleY: number;
  scaleVX: number;
  scaleVY: number;
  flinchAng: number;
  flinchVel: number;
  freeArmAng: number;
  freeArmVel: number;
  wasOnGround: boolean;
  walkPhase: number;
  lastGhostTime: number;
  lastHitFlash: number;
  lastRecoil: number;
  ragdoll: RagdollBody | null;
  alive: boolean;
}

const FLOOR_Y = PVP_FLOOR_Y;
const WALL_LEFT = 54;
const WALL_RIGHT = PVP_ARENA_WIDTH - 54;
const CEIL_Y = 44;

function drawChunkyLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
  pinColor = '#0f172a',
  stripeColor?: string
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer crisp cartoon border
  ctx.strokeStyle = 'rgba(7, 13, 24, 0.85)';
  ctx.lineWidth = width + 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Main flat-vector fill
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Highlight stripe along limb
  if (stripeColor) {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(mx - (dx / len) * 4, my - (dy / len) * 4);
    ctx.lineTo(mx + (dx / len) * 4, my + (dy / len) * 4);
    ctx.stroke();
  }

  // Glossy edge highlight
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = (-dy / len) * (width * 0.22);
  const ny = (dx / len) * (width * 0.22);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(2, width * 0.2);
  ctx.beginPath();
  ctx.moveTo(x1 + nx, y1 + ny);
  ctx.lineTo(x2 + nx, y2 + ny);
  ctx.stroke();

  // Visible joint pin circles (signature look from images!)
  ctx.fillStyle = pinColor;
  ctx.beginPath();
  ctx.arc(x1, y1, width * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSawbladeDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rot: number,
  teeth: number,
  bladeColor: string,
  innerColor: string,
  rimColor: string,
  splatter = false
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  ctx.fillStyle = bladeColor;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.45) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.72) / teeth) * Math.PI * 2;
    const rOut = radius * 1.18;
    const rIn = radius * 0.8;
    if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    else ctx.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    ctx.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner metallic ring
  ctx.fillStyle = innerColor;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.46, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bladeColor;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();

  if (splatter) {
    ctx.fillStyle = '#dc2626';
    for (let s = 0; s < 5; s++) {
      const sa = s * 1.25;
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * radius * 0.75, Math.sin(sa) * radius * 0.75, radius * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSpikyStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function generateLightningPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments: number,
  jitter: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const env = Math.sin(t * Math.PI);
    const off = (Math.random() - 0.5) * 2 * jitter * env;
    pts.push({ x: x1 + dx * t + nx * off, y: y1 + dy * t + ny * off });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

export class PvpArenaRenderer {
  public particles: Particle[] = [];
  public bolts: BoltVfx[] = [];
  public beams: BeamVfx[] = [];
  public floatingTexts: FloatingText[] = [];
  public screenShake = 0;
  public shakeX = 0;
  public shakeY = 0;
  public hitstop = 0;
  public flashAlpha = 0;
  public flashColor = '#ffffff';
  public reticleBloom = 0;

  private camZoom = 1;
  private camZoomVel = 0;
  private koSpeedLines = 0;
  private slowMoTimer = 0;
  private lastRenderTime = 0;
  private currentRound = 1;

  private processedEventIds = new Set<number>();
  private trails = new Map<number, TrailPoint[]>();
  private projVis = new Map<number, ProjVisual>();
  private smokeTimers = new Map<number, number>();
  private visuals = new Map<string, VisualFighter>();
  private scorches: ScorchDecal[] = [];
  private afterimages: Afterimage[] = [];
  private stars: Array<{ x: number; y: number; r: number; a: number }> = [];
  private staticCaches = new Map<number, HTMLCanvasElement>();

  constructor() {
    for (let i = 0; i < 42; i++) {
      this.stars.push({
        x: Math.random() * PVP_ARENA_WIDTH,
        y: Math.random() * (FLOOR_Y - 120),
        r: 1.5 + Math.random() * 2.5,
        a: 0.35 + Math.random() * 0.55,
      });
    }
  }

  private getStaticThemeCanvas(themeIdx: number): HTMLCanvasElement {
    const cached = this.staticCaches.get(themeIdx);
    if (cached) return cached;
    const off = document.createElement('canvas');
    off.width = PVP_ARENA_WIDTH;
    off.height = PVP_ARENA_HEIGHT;
    const octx = off.getContext('2d', { alpha: false });
    if (octx) {
      this.drawThemeBackdrop(octx, themeIdx, 0);
      this.drawStaticPlatforms(octx, themeIdx);
    }
    this.staticCaches.set(themeIdx, off);
    return off;
  }

  private pushParticle(p: Particle): void {
    if (this.particles.length >= 80) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  private pushScorch(x: number, y: number, radius: number): void {
    // Snap scorch onto nearest surface below explosion if close
    let sy = Math.min(FLOOR_Y + 4, y);
    if (y > FLOOR_Y - radius * 0.95) {
      sy = FLOOR_Y + 3;
    } else {
      for (const pl of PVP_PLATFORMS) {
        if (pl.style !== 'deck' && x >= pl.x && x <= pl.x + pl.w && Math.abs(y - pl.y) < radius * 0.85) {
          sy = pl.y + 3;
          break;
        }
      }
    }
    if (this.scorches.length >= 10) this.scorches.shift();
    this.scorches.push({
      x,
      y: sy,
      rx: Math.min(92, Math.max(28, radius * 0.72)),
      ry: Math.min(18, Math.max(7, radius * 0.14)),
      life: 9.5,
      maxLife: 9.5,
    });
  }

  private pushAfterimage(a: Afterimage): void {
    if (this.afterimages.length >= 14) this.afterimages.shift();
    this.afterimages.push(a);
  }

  private getOrCreateVisual(f: PvpFighterNet): VisualFighter {
    let v = this.visuals.get(f.uid);
    if (!v) {
      v = {
        x: f.x,
        y: f.y,
        vx: f.vx,
        vy: f.vy,
        aimAngle: f.aimAngle,
        scaleX: 1,
        scaleY: 1,
        scaleVX: 0,
        scaleVY: 0,
        flinchAng: 0,
        flinchVel: 0,
        freeArmAng: 0,
        freeArmVel: 0,
        wasOnGround: f.onGround,
        walkPhase: 0,
        lastGhostTime: 0,
        lastHitFlash: 0,
        lastRecoil: 0,
        ragdoll: null,
        alive: f.alive,
      };
      this.visuals.set(f.uid, v);
    }
    return v;
  }

  private spawnKoRagdoll(
    v: VisualFighter,
    f: PvpFighterNet,
    impulseX: number,
    impulseY: number
  ): void {
    const heroId = f.heroId;
    const h = AVENGER_HEROES[heroId];
    const cx = v.x;
    const by = v.y;
    const dir = f.facing;
    const dtSeed = 1 / 60;

    // Helper creates node with initial Verlet velocity matching the killing blow
    const mk = (x: number, y: number, r: number, invMass: number, vx: number, vy: number): VerletNode => ({
      x,
      y,
      ox: x - vx * dtSeed,
      oy: y - vy * dtSeed,
      r,
      invMass,
    });

    const spinSign = impulseX >= 0 ? 1 : -1;
    const baseVx = Math.max(-920, Math.min(920, impulseX * 0.92 + f.vx * 0.45));
    const baseVy = Math.max(-880, Math.min(260, impulseY * 0.82 - 180));

    // Exact standing proportions (matching 126px big sprite!)
    const nodes: VerletNode[] = [
      mk(cx, by - 108, 19, 1.1, baseVx * 1.18 + spinSign * 140, baseVy - 140), // 0 head
      mk(cx, by - 88, 12, 0.9, baseVx * 1.05 + spinSign * 90, baseVy - 80), // 1 neck
      mk(cx, by - 68, 18, 0.65, baseVx * 0.95, baseVy - 20), // 2 chest
      mk(cx, by - 46, 17, 0.6, baseVx * 0.88 - spinSign * 50, baseVy + 25), // 3 hip
      mk(cx - dir * 20, by - 72, 8, 1.4, baseVx * 1.0 + (Math.random() - 0.5) * 260, baseVy - 180), // 4 elbowL
      mk(cx - dir * 32, by - 50, 8, 1.7, baseVx * 1.1 + (Math.random() - 0.5) * 380, baseVy - 240), // 5 handL
      mk(cx + dir * 22, by - 72, 8, 1.4, baseVx * 1.0 + (Math.random() - 0.5) * 260, baseVy - 160), // 6 elbowR
      mk(cx + dir * 38, by - 58, 8, 1.7, baseVx * 1.15 + (Math.random() - 0.5) * 360, baseVy - 200), // 7 handR
      mk(cx - 12, by - 25, 10, 1.2, baseVx * 0.72 - spinSign * 140, baseVy + 60), // 8 kneeL
      mk(cx - 16, by - 4, 10, 1.4, baseVx * 0.52 - spinSign * 220, baseVy + 140), // 9 footL
      mk(cx + 12, by - 25, 10, 1.2, baseVx * 0.76 + spinSign * 110, baseVy + 80), // 10 kneeR
      mk(cx + 16, by - 4, 10, 1.4, baseVx * 0.58 + spinSign * 200, baseVy + 160), // 11 footR
    ];

    const bones: VerletBone[] = [
      // Spine + structural braces so torso holds crisp cartoon shape
      { a: 0, b: 1, len: 22, stiff: 1.0 },
      { a: 1, b: 2, len: 22, stiff: 1.0 },
      { a: 2, b: 3, len: 24, stiff: 1.0 },
      { a: 1, b: 3, len: 45, stiff: 0.95 }, // torso brace
      { a: 0, b: 2, len: 42, stiff: 0.65 }, // neck anti-collapse
      // Arms
      { a: 1, b: 4, len: 24, stiff: 0.92 },
      { a: 4, b: 5, len: 24, stiff: 0.92 },
      { a: 1, b: 6, len: 24, stiff: 0.92 },
      { a: 6, b: 7, len: 24, stiff: 0.92 },
      // Legs
      { a: 3, b: 8, len: 25, stiff: 0.95 },
      { a: 8, b: 9, len: 26, stiff: 0.95 },
      { a: 3, b: 10, len: 25, stiff: 0.95 },
      { a: 10, b: 11, len: 26, stiff: 0.95 },
    ];

    v.ragdoll = {
      nodes,
      bones,
      heroId,
      facing: dir,
      age: 0,
      weapon: {
        x: cx + dir * 32,
        y: by - 66,
        vx: baseVx * 0.8 + spinSign * 190,
        vy: baseVy - 210,
        angle: f.aimAngle,
        vangle: spinSign * (10 + Math.random() * 6),
        style: f.activeGunStyle || h.weapons[1][0].gunStyle,
      },
    };
  }

  private applyBlastToRagdolls(bx: number, by: number, radius: number, power: number): void {
    const dtSeed = 1 / 60;
    const range = Math.max(160, radius * 2.2);
    for (const v of this.visuals.values()) {
      const r = v.ragdoll;
      if (!r) continue;
      for (const n of r.nodes) {
        const dx = n.x - bx;
        const dy = n.y - by;
        const dist = Math.hypot(dx, dy);
        if (dist < range && dist > 1) {
          const falloff = (1 - dist / range);
          const imp = power * falloff * (0.65 + n.invMass * 0.45);
          n.ox -= ((dx / dist) * imp) * dtSeed;
          n.oy -= ((dy / dist) * imp - 180 * falloff) * dtSeed;
        }
      }
      if (r.weapon) {
        const dx = r.weapon.x - bx;
        const dy = r.weapon.y - by;
        const dist = Math.hypot(dx, dy);
        if (dist < range && dist > 1) {
          const f = 1 - dist / range;
          r.weapon.vx += (dx / dist) * power * f * 0.9;
          r.weapon.vy += (dy / dist) * power * f * 0.9 - 220 * f;
          r.weapon.vangle += (Math.random() - 0.5) * 18;
        }
      }
    }
  }

  public ingestSnapshotEvents(snap: PvpSnapshot): void {
    if (snap.round !== this.currentRound) {
      this.currentRound = snap.round;
      this.scorches.length = 0;
      this.afterimages.length = 0;
      this.projVis.clear();
      this.trails.clear();
      this.smokeTimers.clear();
    }
    for (const f of snap.fighters) {
      const v = this.getOrCreateVisual(f);
      if (f.alive && !v.alive) {
        v.ragdoll = null;
        v.x = f.x;
        v.y = f.y;
        v.aimAngle = f.aimAngle;
        v.scaleX = 1;
        v.scaleY = 1;
        v.scaleVX = 0;
        v.scaleVY = 0;
        v.flinchAng = 0;
        v.flinchVel = 0;
        v.freeArmAng = 0;
        v.freeArmVel = 0;
      }
      v.alive = f.alive;
    }

    for (const ev of snap.events) {
      if (this.processedEventIds.has(ev.id)) continue;
      this.processedEventIds.add(ev.id);
      if (this.processedEventIds.size > 500) {
        const first = this.processedEventIds.values().next().value;
        if (first !== undefined) this.processedEventIds.delete(first);
      }

      if (ev.kind === 'explosion') {
        this.screenShake = Math.max(this.screenShake, Math.min(24, 10 + ev.radius * 0.085));
        this.flashAlpha = Math.max(this.flashAlpha, 0.25);
        this.flashColor = '#fde047';
        if (ev.radius >= 85) {
          this.camZoomVel += 0.35;
        }
        this.pushScorch(ev.x, ev.y, ev.radius);
        this.applyBlastToRagdolls(ev.x, ev.y, ev.radius, 640);

        // Signature comic layered explosion dome (EXACT Image 3 look!)
        this.pushParticle({
          x: ev.x,
          y: ev.y,
          vx: 0,
          vy: 0,
          life: 0.44,
          maxLife: 0.44,
          size: ev.radius * 1.28,
          color: ev.color || '#facc15',
          kind: 'comic_boom',
        });

        // Bubbly yellow/orange smoke puffs around blast
        for (let i = 0; i < 10; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 60 + Math.random() * 230;
          this.pushParticle({
            x: ev.x + Math.cos(ang) * 18,
            y: ev.y + Math.sin(ang) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 90,
            life: 0.42 + Math.random() * 0.3,
            maxLife: 0.72,
            size: 14 + Math.random() * 22,
            color: i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#fb923c' : '#7c2d12',
            kind: 'smoke',
          });
        }
        // Tumbling flat-vector debris shards
        for (let i = 0; i < 6; i++) {
          const ang = -Math.PI * (0.1 + Math.random() * 0.8);
          const spd = 220 + Math.random() * 320;
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 80,
            life: 0.65 + Math.random() * 0.35,
            maxLife: 1.0,
            size: 7 + Math.random() * 6,
            color: i % 2 === 0 ? '#475569' : '#f97316',
            kind: 'debris',
            gravity: 780,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 18,
          });
        }
        // Hot comic sparks
        for (let i = 0; i < 14; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 220 + Math.random() * 460;
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 110,
            life: 0.3 + Math.random() * 0.28,
            maxLife: 0.58,
            size: 4 + Math.random() * 5,
            color: i % 2 === 0 ? '#ffffff' : '#fde047',
            kind: 'spark',
            gravity: 660,
          });
        }
      } else if (ev.kind === 'beam') {
        this.beams.push({
          x1: ev.x,
          y1: ev.y,
          x2: ev.x2 ?? ev.x,
          y2: ev.y2 ?? ev.y,
          color: ev.color,
          width: Math.max(26, ev.radius * 1.2),
          life: 0.34,
          maxLife: 0.34,
          heroId: ev.heroId,
        });
        this.screenShake = Math.max(this.screenShake, 16);
        this.flashAlpha = Math.max(this.flashAlpha, 0.28);
        this.flashColor = ev.color;
        this.camZoomVel += 0.28;
        this.reticleBloom = 1;
      } else if (ev.kind === 'lightning') {
        const x2 = ev.x2 ?? ev.x;
        const y2 = ev.y2 ?? ev.y;
        const mainPts = generateLightningPath(ev.x, ev.y, x2, y2, 12, 34);
        const branches: Array<Array<{ x: number; y: number }>> = [];
        for (let b = 0; b < 4; b++) {
          const origin = mainPts[2 + Math.floor(Math.random() * Math.max(1, mainPts.length - 4))];
          const ang = Math.atan2(y2 - ev.y, x2 - ev.x) + (Math.random() < 0.5 ? -1 : 1) * 0.65;
          branches.push(generateLightningPath(origin.x, origin.y, origin.x + Math.cos(ang) * 110, origin.y + Math.sin(ang) * 110, 5, 16));
        }
        this.bolts.push({
          x1: ev.x,
          y1: ev.y,
          x2,
          y2,
          color: ev.color || '#22d3ee',
          life: 0.32,
          maxLife: 0.32,
          width: 14,
          mainPts,
          branches,
        });
        this.pushParticle({
          x: x2,
          y: y2,
          vx: 0,
          vy: 0,
          life: 0.38,
          maxLife: 0.38,
          size: ev.radius * 1.15,
          color: '#fde047',
          kind: 'comic_boom',
        });
        this.screenShake = Math.max(this.screenShake, 16);
      } else if (ev.kind === 'muzzle') {
        this.reticleBloom = Math.max(this.reticleBloom, 0.72);
        // Signature bright yellow spiky comic muzzle star (Image 5!)
        this.pushParticle({
          x: ev.x,
          y: ev.y,
          vx: 0,
          vy: 0,
          life: 0.14,
          maxLife: 0.14,
          size: Math.max(30, ev.radius * 1.45),
          color: '#fde047',
          kind: 'star_flash',
          rot: Math.atan2((ev.y2 ?? ev.y) - ev.y, (ev.x2 ?? ev.x + 1) - ev.x),
        });
      } else if (ev.kind === 'ricochet' || ev.kind === 'shield_clang') {
        this.screenShake = Math.max(this.screenShake, ev.kind === 'shield_clang' ? 8 : 4);
        this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.25, maxLife: 0.25, size: Math.max(34, ev.radius), color: ev.color, kind: 'ring' });
        for (let i = 0; i < 12; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 180 + Math.random() * 280;
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.24,
            maxLife: 0.24,
            size: 3.5,
            color: i % 2 === 0 ? '#fde047' : '#5eead4',
            kind: 'spark',
            gravity: 480,
          });
        }
      } else if (ev.kind === 'hit') {
        this.screenShake = Math.max(this.screenShake, ev.crit ? 14 : 7.5);
        if (ev.crit) {
          this.camZoomVel += 0.25;
        }
        // Inject spring torso flinch & free-arm whip into hit fighter!
        const hitDir = (ev.vx ?? 0) >= 0 ? 1 : -1;
        for (const f of snap.fighters) {
          if (Math.hypot(f.x - ev.x, (f.y - 64) - ev.y) < 95) {
            const vf = this.getOrCreateVisual(f);
            const force = ev.blocked ? 3.5 : ev.crit ? 14 : 8.5;
            vf.flinchVel += hitDir * force;
            vf.freeArmVel += -hitDir * (force * 1.4);
            vf.scaleVX += 1.6;
            vf.scaleVY -= 1.6;
          }
        }
        if (ev.amount) {
          this.floatingTexts.push({
            x: ev.x + (Math.random() - 0.5) * 26,
            y: ev.y - 36,
            vx: (ev.vx ?? 0) * 0.14 + (Math.random() - 0.5) * 48,
            vy: ev.crit ? -230 : -168,
            text: ev.blocked ? `BLOCK ${ev.amount}` : ev.crit ? `CRIT -${ev.amount}!` : `-${ev.amount}`,
            color: ev.blocked ? '#22d3ee' : ev.crit ? '#fde047' : '#ffffff',
            size: ev.crit ? 32 : ev.blocked ? 19 : 24,
            life: 0.88,
            maxLife: 0.88,
          });
        }
        // Signature comic red hit-droplets (Image 3 & 5!)
        const count = ev.blocked ? 7 : ev.crit ? 14 : 10;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 150 + Math.random() * 350;
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 90,
            life: 0.34 + Math.random() * 0.24,
            maxLife: 0.58,
            size: ev.blocked ? 4 : 5 + Math.random() * 7,
            color: ev.blocked ? '#22d3ee' : i % 4 === 0 ? '#fca5a5' : '#ef4444',
            kind: 'droplet',
            gravity: 680,
          });
        }
      } else if (ev.kind === 'ko') {
        this.screenShake = 28;
        this.slowMoTimer = 0.28;
        this.koSpeedLines = 0.55;
        this.camZoomVel = 0.85;
        this.flashAlpha = 0.45;
        this.flashColor = '#fde047';
        this.pushScorch(ev.x, ev.y, 120);
        this.pushParticle({
          x: ev.x,
          y: ev.y,
          vx: 0,
          vy: 0,
          life: 0.62,
          maxLife: 0.62,
          size: 185,
          color: '#fb923c',
          kind: 'comic_boom',
        });
        this.floatingTexts.push({
          x: ev.x,
          y: ev.y - 68,
          vx: 0,
          vy: -105,
          text: 'K.O.!',
          color: '#fde047',
          size: 64,
          life: 1.55,
          maxLife: 1.55,
        });
        for (const f of snap.fighters) {
          if (!f.alive) {
            const v = this.getOrCreateVisual(f);
            if (!v.ragdoll) {
              this.spawnKoRagdoll(v, f, ev.vx ?? 520, ev.vy ?? -500);
            }
          }
        }
      } else if (ev.kind === 'pickup') {
        this.floatingTexts.push({
          x: ev.x,
          y: ev.y - 26,
          vx: 0,
          vy: -100,
          text: `+${ev.amount ?? 38} HP`,
          color: '#4ade80',
          size: 24,
          life: 0.9,
          maxLife: 0.9,
        });
        this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.32, maxLife: 0.32, size: 54, color: '#4ade80', kind: 'ring' });
      } else if (ev.kind === 'land' || ev.kind === 'jump_pad') {
        for (let i = 0; i < (ev.kind === 'jump_pad' ? 10 : 6); i++) {
          this.pushParticle({
            x: ev.x + (Math.random() - 0.5) * 40,
            y: ev.y,
            vx: (Math.random() - 0.5) * 180,
            vy: -40 - Math.random() * 90,
            life: 0.32,
            maxLife: 0.32,
            size: ev.kind === 'jump_pad' ? 12 : 10,
            color: ev.kind === 'jump_pad' ? '#5eead4' : '#e2e8f0',
            kind: 'dust',
          });
        }
      } else if (ev.kind === 'thruster') {
        // Bubbly cartoon orange/yellow jetpack flame puffs (Image 4!)
        this.pushParticle({
          x: ev.x + (Math.random() - 0.5) * 12,
          y: ev.y,
          vx: (Math.random() - 0.5) * 70,
          vy: 150 + Math.random() * 140,
          life: 0.28,
          maxLife: 0.28,
          size: 12 + Math.random() * 10,
          color: Math.random() < 0.45 ? '#fef08a' : '#fb923c',
          kind: 'smoke',
        });
      }
    }
  }

  private stepRagdoll(r: RagdollBody, dt: number, isRound3: boolean): void {
    r.age += dt;
    const stepDt = Math.min(0.02, dt);
    const drag = Math.pow(0.992, stepDt * 60);
    const grav = PVP_GRAVITY * 1.05 * stepDt * stepDt;

    // 1. Verlet integration
    for (const n of r.nodes) {
      const vx = (n.x - n.ox) * drag;
      const vy = (n.y - n.oy) * drag;
      n.ox = n.x;
      n.oy = n.y;
      n.x += vx;
      n.y += vy + grav;
    }

    // 2. Constraint relaxation (5 iterations = rock-solid connected joints!)
    for (let iter = 0; iter < 5; iter++) {
      for (const bone of r.bones) {
        const na = r.nodes[bone.a];
        const nb = r.nodes[bone.b];
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = (dist - bone.len) / dist;
        const totalInv = na.invMass + nb.invMass;
        const k = (diff * bone.stiff) / totalInv;
        const ox = dx * k;
        const oy = dy * k;
        na.x += ox * na.invMass;
        na.y += oy * na.invMass;
        nb.x -= ox * nb.invMass;
        nb.y -= oy * nb.invMass;
      }

      // 3. Collision against arena bounds, floor & every platform/crate side+top!
      for (const n of r.nodes) {
        const vx = n.x - n.ox;
        const vy = n.y - n.oy;

        // Walls & Ceiling
        if (n.x < WALL_LEFT + n.r) {
          n.x = WALL_LEFT + n.r;
          n.ox = n.x + vx * 0.42;
        } else if (n.x > WALL_RIGHT - n.r) {
          n.x = WALL_RIGHT - n.r;
          n.ox = n.x + vx * 0.42;
        }
        if (n.y < CEIL_Y + n.r) {
          n.y = CEIL_Y + n.r;
          n.oy = n.y + vy * 0.35;
        }

        // Floor with realistic friction & bounce
        if (n.y > FLOOR_Y - n.r) {
          n.y = FLOOR_Y - n.r;
          const bnc = Math.abs(vy) > 2.2 ? 0.38 : 0.0;
          n.oy = n.y + vy * bnc;
          n.ox = n.x - vx * 0.72;
        }

        // Platforms & riveted crates (full AABB pushout so ragdolls drape over edges!)
        for (const pl of PVP_PLATFORMS) {
          if (pl.style === 'deck') continue;
          const minX = pl.x - n.r;
          const maxX = pl.x + pl.w + n.r;
          const minY = pl.y - n.r;
          const maxY = pl.y + pl.h + n.r;
          if (n.x > minX && n.x < maxX && n.y > minY && n.y < maxY) {
            const dL = n.x - minX;
            const dR = maxX - n.x;
            const dT = n.y - minY;
            const dB = maxY - n.y;
            const m = Math.min(dL, dR, dT, dB);
            if (m === dT) {
              n.y = minY;
              n.oy = n.y + (Math.abs(vy) > 2.0 ? vy * 0.34 : 0);
              n.ox = n.x - vx * 0.74;
            } else if (m === dB) {
              n.y = maxY;
              n.oy = n.y + vy * 0.3;
            } else if (m === dL) {
              n.x = minX;
              n.ox = n.x + vx * 0.4;
            } else {
              n.x = maxX;
              n.ox = n.x + vx * 0.4;
            }
          }
        }
      }
    }

    // Round 3 ceiling sawblades knock ragdolls away dramatically!
    if (isRound3) {
      for (const saw of PVP_ROUND_SAWS) {
        for (const n of r.nodes) {
          const dx = n.x - saw.x;
          const dy = n.y - saw.y;
          const dist = Math.hypot(dx, dy);
          const minDist = saw.r + n.r;
          if (dist < minDist && dist > 0.1) {
            const nx = dx / dist;
            const ny = dy / dist;
            n.x = saw.x + nx * minDist;
            n.y = saw.y + ny * minDist;
            n.ox = n.x - nx * 8;
            n.oy = n.y - ny * 8 - 2;
            if (Math.random() < 0.25) {
              this.pushParticle({
                x: saw.x + nx * saw.r,
                y: saw.y + ny * saw.r,
                vx: nx * 180 + (Math.random() - 0.5) * 140,
                vy: Math.abs(ny) * 220,
                life: 0.32,
                maxLife: 0.32,
                size: 5,
                color: '#ef4444',
                kind: 'droplet',
                gravity: 680,
              });
            }
          }
        }
      }
    }

    // Dropped weapon rigid body bounce
    if (r.weapon) {
      const w = r.weapon;
      w.vy += PVP_GRAVITY * 0.98 * stepDt;
      w.x += w.vx * stepDt;
      w.y += w.vy * stepDt;
      w.angle += w.vangle * stepDt;

      if (w.x < WALL_LEFT + 18) {
        w.x = WALL_LEFT + 18;
        w.vx = Math.abs(w.vx) * 0.45;
      } else if (w.x > WALL_RIGHT - 18) {
        w.x = WALL_RIGHT - 18;
        w.vx = -Math.abs(w.vx) * 0.45;
      }
      for (const pl of PVP_PLATFORMS) {
        if (pl.style === 'deck') continue;
        if (w.vy > 0 && w.x > pl.x && w.x < pl.x + pl.w && w.y + 10 >= pl.y && w.y - 12 <= pl.y) {
          w.y = pl.y - 10;
          w.vy = Math.abs(w.vy) > 90 ? -w.vy * 0.38 : 0;
          w.vx *= 0.72;
          w.vangle *= 0.58;
        }
      }
      if (w.y >= FLOOR_Y - 10) {
        w.y = FLOOR_Y - 10;
        w.vy = Math.abs(w.vy) > 90 ? -w.vy * 0.4 : 0;
        w.vx *= 0.78;
        w.vangle *= 0.68;
      }
    }
  }

  public stepParticles(dt: number, isRound3 = false): void {
    // Camera micro-zoom spring
    const zoomForce = (1 - this.camZoom) * 140 - this.camZoomVel * 14;
    this.camZoomVel += zoomForce * dt;
    this.camZoom += this.camZoomVel * dt;
    this.koSpeedLines = Math.max(0, this.koSpeedLines - dt * 1.15);

    // Smooth K.O. slow-motion (NEVER freezes frames on weapons or hits!)
    let timeScale = 1;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      timeScale = 0.32 + (1 - this.slowMoTimer / 0.28) * 0.68;
    }
    const simDt = dt * timeScale;
    this.hitstop = 0;

    this.screenShake = Math.max(0, this.screenShake - dt * 42);
    this.shakeX = this.screenShake > 0.2 ? (Math.random() - 0.5) * 2 * this.screenShake : 0;
    this.shakeY = this.screenShake > 0.2 ? (Math.random() - 0.5) * 2 * this.screenShake : 0;
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);
    this.reticleBloom = Math.max(0, this.reticleBloom - dt * 4.8);

    for (let i = this.scorches.length - 1; i >= 0; i--) {
      this.scorches[i].life -= dt;
      if (this.scorches[i].life <= 0) this.scorches.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      if (p.rot !== undefined && p.vrot !== undefined) p.rot += p.vrot * dt;
      if ((p.kind === 'droplet' || p.kind === 'spark' || p.kind === 'debris') && p.y > FLOOR_Y) {
        p.y = FLOOR_Y;
        p.vy = -Math.abs(p.vy) * 0.42;
        p.vx *= 0.65;
        if (p.vrot !== undefined) p.vrot *= 0.65;
      }
      if (p.kind === 'smoke' || p.kind === 'dust') {
        p.vx *= 0.94;
        p.size += dt * 18;
      }
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.x += ft.vx * dt;
      ft.y += ft.vy * dt;
      ft.vy += 300 * dt;
    }

    const round3 = isRound3 || ((this.currentRound - 1) % 3) + 1 === 3;
    for (const v of this.visuals.values()) {
      if (v.ragdoll) this.stepRagdoll(v.ragdoll, simDt, round3);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    canvasH: number,
    snap: PvpSnapshot,
    myUid: string,
    aimWorld: { x: number; y: number },
    timeSec: number
  ): void {
    const renderDt = this.lastRenderTime > 0
      ? Math.min(0.05, Math.max(0.001, timeSec - this.lastRenderTime))
      : 1 / 60;
    this.lastRenderTime = timeSec;

    // Smooth dt-independent projectile extrapolation (butter smooth at 60/120/144Hz!)
    const activeIds = new Set<number>();
    const projBlend = 1 - Math.exp(-22 * renderDt);
    const smoothProjectiles: PvpProjectileNet[] = [];
    for (const p of snap.projectiles) {
      activeIds.add(p.id);
      let pv = this.projVis.get(p.id);
      if (!pv) {
        pv = { x: p.x, y: p.y, vx: p.vx, vy: p.vy, lastNetX: p.x, lastNetY: p.y, ang: Math.atan2(p.vy, p.vx) };
        this.projVis.set(p.id, pv);
      } else {
        const netMoved = p.x !== pv.lastNetX || p.y !== pv.lastNetY;
        const speedFlip = (p.vx * pv.vx + p.vy * pv.vy) < 0;
        if (speedFlip || Math.hypot(p.x - pv.x, p.y - pv.y) > 140) {
          // Ricochet bounce or fast warp -> snap cleanly
          pv.x = p.x;
          pv.y = p.y;
        } else {
          // Extrapolate smoothly along velocity, gently pull toward latest authoritative point
          pv.x += p.vx * renderDt;
          pv.y += p.vy * renderDt;
          pv.x += (p.x - pv.x) * (netMoved ? 0.55 : projBlend * 0.45);
          pv.y += (p.y - pv.y) * (netMoved ? 0.55 : projBlend * 0.45);
        }
        pv.vx = p.vx;
        pv.vy = p.vy;
        pv.lastNetX = p.x;
        pv.lastNetY = p.y;
        pv.ang = Math.atan2(p.vy, p.vx);
      }
      smoothProjectiles.push({ ...p, x: pv.x, y: pv.y });

      let list = this.trails.get(p.id);
      if (!list) {
        list = [];
        this.trails.set(p.id, list);
      }
      const last = list[list.length - 1];
      if (!last || Math.hypot(pv.x - last.x, pv.y - last.y) > 5) {
        list.push({ x: pv.x, y: pv.y });
        if (list.length > (p.behavior === 'ricochet_shield' ? 18 : 13)) list.shift();
      }
      // Throttled bubbly yellow/orange cartoon smoke trail behind rockets (~22/sec per rocket)
      if (p.behavior === 'rocket' || p.behavior === 'homing_missile') {
        const lastSmoke = this.smokeTimers.get(p.id) ?? 0;
        if (timeSec - lastSmoke >= 0.045) {
          this.smokeTimers.set(p.id, timeSec);
          const len = Math.max(1, Math.hypot(p.vx, p.vy));
          this.pushParticle({
            x: pv.x - (p.vx / len) * 20,
            y: pv.y - (p.vy / len) * 20,
            vx: (Math.random() - 0.5) * 32,
            vy: -18 - Math.random() * 20,
            life: 0.36,
            maxLife: 0.36,
            size: p.behavior === 'rocket' ? 14 : 10,
            color: Math.random() < 0.38 ? '#fef08a' : '#facc15',
            kind: 'smoke',
          });
        }
      }
    }
    for (const id of this.trails.keys()) {
      if (!activeIds.has(id)) {
        this.trails.delete(id);
        this.projVis.delete(id);
        this.smokeTimers.delete(id);
      }
    }

    // Smooth dt-independent fighter interpolation + live secondary physics springs
    const fBlend = 1 - Math.exp(-26 * renderDt);
    const aBlend = 1 - Math.exp(-28 * renderDt);
    for (const f of snap.fighters) {
      const v = this.getOrCreateVisual(f);
      const dist = Math.hypot(f.x - v.x, f.y - v.y);
      if (dist > 240) {
        v.x = f.x;
        v.y = f.y;
      } else {
        v.x += (f.x - v.x) * fBlend;
        v.y += (f.y - v.y) * fBlend;
      }
      // Shortest-angle aim smoothing
      let da = f.aimAngle - v.aimAngle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      v.aimAngle += da * aBlend;

      v.vx = f.vx;
      v.vy = f.vy;

      // Landing / jump squash & stretch springs
      if (f.onGround && !v.wasOnGround) {
        v.scaleVX += 2.6;
        v.scaleVY -= 2.4;
        v.flinchVel += Math.max(-4, Math.min(4, f.vx * 0.008));
      } else if (!f.onGround && v.wasOnGround && f.vy < -220) {
        v.scaleVX -= 2.0;
        v.scaleVY += 2.4;
      }
      v.wasOnGround = f.onGround;

      // Critically damped spring solver for squash/stretch
      const sk = 180;
      const sd = 17;
      v.scaleVX += ((1 - v.scaleX) * sk - v.scaleVX * sd) * renderDt;
      v.scaleVY += ((1 - v.scaleY) * sk - v.scaleVY * sd) * renderDt;
      v.scaleX = Math.max(0.72, Math.min(1.32, v.scaleX + v.scaleVX * renderDt));
      v.scaleY = Math.max(0.72, Math.min(1.32, v.scaleY + v.scaleVY * renderDt));

      // Torso flinch & free-arm momentum springs
      v.flinchVel += (-v.flinchAng * 130 - v.flinchVel * 11) * renderDt;
      v.flinchAng = Math.max(-0.58, Math.min(0.58, v.flinchAng + v.flinchVel * renderDt));

      const targetArmLag = Math.max(-1.1, Math.min(1.1, -f.vx * 0.0014 + f.vy * 0.0009));
      v.freeArmVel += ((targetArmLag - v.freeArmAng) * 95 - v.freeArmVel * 9) * renderDt;
      v.freeArmAng += v.freeArmVel * renderDt;

      if (Math.abs(f.vx) > 25 && f.onGround) {
        v.walkPhase += Math.abs(f.vx) * 0.0005 * (renderDt * 60);
      }

      // High-speed dash / knockback afterimage trail
      const spd = Math.hypot(f.vx, f.vy);
      if (f.alive && (spd > 540 || (f.hitStun ?? 0) > 0.05) && timeSec - v.lastGhostTime >= 0.048) {
        v.lastGhostTime = timeSec;
        const lean = (f.vx / 480) * 0.18 + v.flinchAng;
        this.pushAfterimage({
          x: v.x,
          y: v.y,
          facing: f.facing,
          color: AVENGER_HEROES[f.heroId].glowColor,
          life: 0.19,
          maxLife: 0.19,
          scaleX: v.scaleX,
          scaleY: v.scaleY,
          lean,
        });
      }
      v.lastHitFlash = f.hitFlash ?? 0;
      v.lastRecoil = f.recoil ?? 0;
    }

    ctx.save();
    const baseScale = Math.min(canvasW / PVP_ARENA_WIDTH, canvasH / PVP_ARENA_HEIGHT);
    const scale = baseScale * this.camZoom;
    const offsetX = (canvasW - PVP_ARENA_WIDTH * scale) / 2;
    const offsetY = (canvasH - PVP_ARENA_HEIGHT * scale) / 2;

    const themeIdx = ((snap.round - 1) % 3) + 1; // 1: Mushroom Forest, 2: Red Planet, 3: Star Deck Hull
    ctx.fillStyle = themeIdx === 2 ? '#7d1522' : themeIdx === 3 ? '#1e184b' : '#082038';
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.translate(offsetX + this.shakeX * scale, offsetY + this.shakeY * scale);
    ctx.scale(scale, scale);

    // Single ultra-fast blit of the entire static arena backdrop + floor + crates + platforms!
    const staticBg = this.getStaticThemeCanvas(themeIdx);
    ctx.drawImage(staticBg, 0, 0);
    this.drawScorches(ctx);
    this.drawDynamicProps(ctx, snap.barrels || [], timeSec);
    this.drawMedkits(ctx, snap, timeSec);

    if (themeIdx === 3) {
      this.drawRound3Hazards(ctx, timeSec);
    }

    // Subtle crisp aim laser sight from local fighter to reticle
    this.drawAimLaser(ctx, aimWorld.x, aimWorld.y, snap, myUid);

    // Projectile trails & dash afterimages behind fighters for crisp depth
    this.drawProjectileTrails(ctx, smoothProjectiles);
    this.drawAfterimages(ctx);

    // Draw HUGE chunky custom fighters & connected Verlet ragdolls
    for (const f of snap.fighters) {
      const v = this.getOrCreateVisual(f);
      if (f.alive) {
        this.drawCustomBrawlerRig(ctx, f, v, timeSec);
      } else if (v.ragdoll) {
        this.drawRagdoll(ctx, v.ragdoll, timeSec);
      }
    }

    for (const proj of smoothProjectiles) {
      this.drawProjectile(ctx, proj, timeSec);
    }

    this.drawBeams(ctx);
    this.drawLightningBolts(ctx);
    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);

    if (themeIdx === 3) {
      this.drawStarDeckFrame(ctx);
    }

    if (this.koSpeedLines > 0.02) {
      this.drawKoSpeedLines(ctx, this.koSpeedLines);
    }

    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT);
      ctx.restore();
    }

    this.drawAimReticle(ctx, aimWorld.x, aimWorld.y, snap, myUid);
    ctx.restore();
  }

  private drawThemeBackdrop(ctx: CanvasRenderingContext2D, themeIdx: number, t: number): void {
    if (themeIdx === 1) {
      // EXACT Image 3: Deep Teal/Midnight Forest with Giant Mushroom Silhouettes!
      const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
      sky.addColorStop(0, '#071b33');
      sky.addColorStop(0.55, '#0c304f');
      sky.addColorStop(1, '#124e68');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT);

      // Stars
      for (const s of this.stars) {
        ctx.fillStyle = `rgba(224,242,254,${s.a * (0.7 + Math.sin(t * 2 + s.x) * 0.25)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Back row giant mushrooms
      const backMush = [
        [240, 290, 260],
        [720, 200, 320],
        [1240, 250, 290],
      ];
      ctx.fillStyle = '#092540';
      for (const [mx, my, mw] of backMush) {
        ctx.fillRect(mx - mw * 0.12, my + 40, mw * 0.24, FLOOR_Y - my);
        ctx.beginPath();
        ctx.ellipse(mx, my + 40, mw * 0.62, mw * 0.3, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }

      // Foreground softer teal mushrooms
      const frontMush = [
        [430, 410, 190],
        [1020, 370, 210],
        [1460, 460, 165],
        [95, 480, 150],
      ];
      ctx.fillStyle = '#0d3b59';
      for (const [mx, my, mw] of frontMush) {
        ctx.fillRect(mx - mw * 0.14, my + 20, mw * 0.28, FLOOR_Y - my);
        ctx.beginPath();
        ctx.ellipse(mx, my + 22, mw * 0.6, mw * 0.28, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (themeIdx === 2) {
      // EXACT Image 4: Bold Crimson Red Planet Sky with Craters, Meteors & Distant Walkers!
      const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
      sky.addColorStop(0, '#9e1928');
      sky.addColorStop(0.65, '#c22938');
      sky.addColorStop(1, '#d94848');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT);

      // Large subtle floating planet discs / craters
      ctx.fillStyle = 'rgba(110, 18, 30, 0.38)';
      ctx.beginPath();
      ctx.arc(820, 140, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(1460, 240, 95, 0, Math.PI * 2);
      ctx.fill();

      // Diagonal falling meteors
      ctx.fillStyle = 'rgba(249, 115, 22, 0.45)';
      for (const [mx, my] of [[240, 280], [1080, 170]]) {
        const dx = (t * 25) % 80;
        ctx.save();
        ctx.translate(mx + dx, my + dx * 0.7);
        ctx.rotate(0.6);
        ctx.beginPath();
        ctx.roundRect(-50, -14, 90, 28, 14);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(28, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Distant soft canyon mesas
      ctx.fillStyle = 'rgba(120, 18, 30, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, FLOOR_Y);
      ctx.lineTo(0, 440);
      ctx.lineTo(220, 420);
      ctx.lineTo(360, 560);
      ctx.lineTo(540, 480);
      ctx.lineTo(740, 620);
      ctx.lineTo(960, 500);
      ctx.lineTo(1220, 420);
      ctx.lineTo(1480, 510);
      ctx.lineTo(PVP_ARENA_WIDTH, 430);
      ctx.lineTo(PVP_ARENA_WIDTH, FLOOR_Y);
      ctx.closePath();
      ctx.fill();

      // Distant mech walker silhouette (subtle homage to Image 4!)
      ctx.fillStyle = 'rgba(95, 16, 26, 0.45)';
      ctx.fillRect(435, 570, 92, 46);
      ctx.fillRect(415, 588, 30, 18);
      ctx.fillRect(442, 616, 14, 160);
      ctx.fillRect(476, 616, 14, 160);
      ctx.fillRect(512, 616, 14, 160);
      // Radar dish
      ctx.fillRect(210, 665, 12, 110);
      ctx.beginPath();
      ctx.arc(216, 650, 36, 0.5, Math.PI - 0.5);
      ctx.fill();
      return;
    }

    // EXACT Image 5: Deep Indigo Starry Space!
    const sky = ctx.createLinearGradient(0, 0, 0, PVP_ARENA_HEIGHT);
    sky.addColorStop(0, '#221c56');
    sky.addColorStop(0.55, '#312369');
    sky.addColorStop(1, '#442b7c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT);

    // Subtle soft bokeh & crisp 4-point space stars
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      if (i % 6 === 0) {
        ctx.fillStyle = `rgba(129, 140, 248, ${0.42 + Math.sin(t * 2.2 + i) * 0.15})`;
        drawSpikyStar(ctx, s.x, s.y, 4, s.r * 3.8, s.r * 0.9);
      } else {
        ctx.fillStyle = `rgba(199, 210, 254, ${s.a * 0.55})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawStaticPlatforms(ctx: CanvasRenderingContext2D, themeIdx: number): void {
    for (const plat of PVP_PLATFORMS) {
      ctx.save();
      if (plat.style === 'deck') {
        const topColor = themeIdx === 2 ? '#23e6d5' : themeIdx === 3 ? '#3b5db8' : '#1fa89e';
        const botColor = themeIdx === 2 ? '#0e7490' : themeIdx === 3 ? '#1e3275' : '#0f5c63';
        const g = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
        g.addColorStop(0, topColor);
        g.addColorStop(0.55, botColor);
        g.addColorStop(1, themeIdx === 3 ? '#172554' : '#083344');
        ctx.fillStyle = g;
        ctx.fillRect(0, plat.y, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT - plat.y);

        ctx.fillStyle = themeIdx === 3 ? '#7dd3fc' : '#99f6e4';
        ctx.fillRect(0, plat.y, PVP_ARENA_WIDTH, 7);

        if (themeIdx === 2) {
          ctx.fillStyle = '#25263d';
          ctx.fillRect(0, plat.y + 72, PVP_ARENA_WIDTH, 60);
          ctx.fillStyle = '#14b8a6';
          for (let gx = 120; gx < PVP_ARENA_WIDTH; gx += 300) {
            ctx.beginPath();
            ctx.arc(gx, plat.y + 100, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#25263d';
            ctx.beginPath();
            ctx.arc(gx, plat.y + 100, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#14b8a6';
          }
        }
      } else if (plat.style === 'crate') {
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(plat.x + 10, plat.y + 10, plat.w - 20, plat.h - 20);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(plat.x + 12, plat.y + 12);
        ctx.lineTo(plat.x + plat.w - 12, plat.y + plat.h - 12);
        ctx.moveTo(plat.x + plat.w - 12, plat.y + 12);
        ctx.lineTo(plat.x + 12, plat.y + plat.h - 12);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        for (const [bx, by] of [[10, 10], [plat.w - 10, 10], [10, plat.h - 10], [plat.w - 10, plat.h - 10]]) {
          ctx.beginPath();
          ctx.arc(plat.x + bx, plat.y + by, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (plat.style === 'reactor' || themeIdx === 1) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 12);
        ctx.fill();

        ctx.fillStyle = '#22d3ee';
        for (let dx = plat.x + 22; dx < plat.x + plat.w - 20; dx += 44) {
          const dripH = 12 + ((dx * 7) % 14);
          ctx.beginPath();
          ctx.roundRect(dx - 11, plat.y + plat.h - 8, 22, dripH, 11);
          ctx.fill();
        }
        ctx.fillStyle = '#cffafe';
        ctx.beginPath();
        ctx.roundRect(plat.x + 8, plat.y + 4, plat.w - 16, 10, 5);
        ctx.fill();
      } else {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(plat.x + 8, plat.y + 3, plat.w - 16, 5);
      }
      ctx.restore();
    }
  }

  private drawDynamicProps(
    ctx: CanvasRenderingContext2D,
    barrels: PvpBarrelNet[],
    t: number
  ): void {
    // Jump pads with glowing upward chevron
    for (const pad of PVP_JUMP_PADS) {
      ctx.save();
      ctx.fillStyle = '#22d3ee';
      ctx.strokeStyle = '#cffafe';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(pad.x, pad.y, pad.w, 16, 7);
      ctx.fill();
      ctx.stroke();
      const lift = (t * 68) % 44;
      ctx.strokeStyle = `rgba(165, 243, 252, ${0.95 - lift / 48})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pad.x + 20, pad.y - lift);
      ctx.lineTo(pad.x + pad.w / 2, pad.y - 18 - lift);
      ctx.lineTo(pad.x + pad.w - 20, pad.y - lift);
      ctx.stroke();
      ctx.restore();
    }

    // EXACT Image 4: Explosive Red Nuclear Barrels!
    for (const b of barrels) {
      if (b.exploded) continue;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-22, -32, 44, 64, 6);
      ctx.fill();
      ctx.stroke();

      // Metal rim bands
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-23, -24, 46, 7);
      ctx.fillRect(-23, 18, 46, 7);

      // Bright yellow radioactive trefoil badge
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 10, i * (Math.PI * 2 / 3) - 0.35, i * (Math.PI * 2 / 3) + 0.35);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawRound3Hazards(ctx: CanvasRenderingContext2D, t: number): void {
    // EXACT Image 5: White steel ceiling sawblades with red hazard splatter!
    for (const saw of PVP_ROUND_SAWS) {
      drawSawbladeDisc(ctx, saw.x, saw.y, saw.r, t * 7, 14, '#f8fafc', '#cbd5e1', '#64748b', true);
    }

    // EXACT Image 5: Steel floor spike strips!
    for (const sp of PVP_ROUND_SPIKES) {
      ctx.save();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sp.x, sp.y + sp.h - 10, sp.w, 10);
      const count = 6;
      const sw = sp.w / count;
      for (let i = 0; i < count; i++) {
        const sx = sp.x + i * sw;
        ctx.fillStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.moveTo(sx + 2, sp.y + sp.h - 8);
        ctx.lineTo(sx + sw / 2, sp.y);
        ctx.lineTo(sx + sw - 2, sp.y + sp.h - 8);
        ctx.closePath();
        ctx.fill();
        if (i % 2 === 0) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(sx + sw / 2 - 4, sp.y + 8);
          ctx.lineTo(sx + sw / 2, sp.y);
          ctx.lineTo(sx + sw / 2 + 4, sp.y + 8);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  private drawStarDeckFrame(ctx: CanvasRenderingContext2D): void {
    // Subtle steel-blue side window arch pillars inspired by Image 5 (never blocking gameplay sightlines!)
    ctx.save();
    ctx.fillStyle = '#3b64b3';
    for (const px of [0, PVP_ARENA_WIDTH - 48]) {
      ctx.fillRect(px, 0, 48, PVP_ARENA_HEIGHT);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(px === 0 ? 40 : PVP_ARENA_WIDTH - 48, 0, 8, PVP_ARENA_HEIGHT);
      ctx.fillStyle = '#3b64b3';
    }
    ctx.restore();
  }

  private drawMedkits(ctx: CanvasRenderingContext2D, snap: PvpSnapshot, t: number): void {
    for (const p of snap.pickups) {
      const py = p.y + Math.sin(t * 4 + p.id) * 6;
      ctx.save();
      const pulse = 1 + Math.sin(t * 5) * 0.14;
      // Concentric glowing rings (Image 4!)
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, py, 34 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, py, 48 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.translate(p.x, py);
      // Yellow handle
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-12, -28, 24, 14, 5);
      ctx.stroke();

      // Red medkit box
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-24, -18, 48, 36, 7);
      ctx.fill();
      ctx.stroke();

      // White inner circle + red heart
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-3.5, -2, 4.2, 0, Math.PI * 2);
      ctx.arc(3.5, -2, 4.2, 0, Math.PI * 2);
      ctx.moveTo(-7.2, -0.5);
      ctx.lineTo(0, 8);
      ctx.lineTo(7.2, -0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCustomGun(ctx: CanvasRenderingContext2D, style: GunStyle, recoilPx: number, t: number): void {
    ctx.save();
    ctx.translate(-recoilPx, 0);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;

    if (style === 'rocket_launcher') {
      // EXACT Image 2: Pink/Teal chunky rocket bazooka!
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.roundRect(-8, -12, 54, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(10, -16, 22, 10);
      ctx.strokeRect(10, -16, 22, 10);
      // Yellow/orange rocket tip peeking out
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(46, -10);
      ctx.lineTo(66, -1);
      ctx.lineTo(46, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'saw_launcher') {
      // EXACT Image 4: Pink/Teal sawblade launcher with cyan glowing disc!
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.roundRect(-6, -10, 48, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(6, -14, 18, 28);
      ctx.strokeRect(6, -14, 18, 28);
      drawSawbladeDisc(ctx, 48, 0, 14, t * 14, 10, '#5eead4', '#0f766e', '#0d9488');
    } else if (style === 'bubble_gun') {
      // EXACT Image 2: Green/Yellow toxic bubble orb cannon!
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.roundRect(-4, -12, 46, 24, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(8, -16, 16, 32);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(42, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (style === 'smg') {
      // EXACT Image 2: Purple/Gold chunky SMG!
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.roundRect(-6, -10, 46, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(10, 6, 12, 16);
      ctx.strokeRect(10, 6, 12, 16);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(28, -8, 18, 12);
      ctx.strokeRect(28, -8, 18, 12);
    } else if (style === 'flamer') {
      // EXACT Image 2: Orange/Teal Flame Blaster!
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.roundRect(-6, -12, 48, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(12, -14, 14, 24);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(44, -1, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'plasma_cannon') {
      // EXACT Image 2: Magenta/Cyan Plasma Wave Gun!
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.roundRect(-6, -11, 34, 22, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.moveTo(24, -14);
      ctx.lineTo(54, -4);
      ctx.lineTo(24, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'mint_blaster') {
      // EXACT Image 5: Mint/Yellow retro sci-fi blaster!
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.roundRect(-4, -11, 44, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(12, -14, 14, 24);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(36, -6, 10, 10);
    } else {
      // Blue/Red chunky blaster pistol (Image 3!)
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(-4, -10, 36, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(4, -6, 18, 10);
    }
    ctx.restore();
  }

  private drawBrawlerHead(ctx: CanvasRenderingContext2D, heroId: AvengerHeroId, facing: 1 | -1, t: number): void {
    const h = AVENGER_HEROES[heroId];
    ctx.save();
    ctx.scale(facing, 1);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;

    if (h.headStyle === 'rex_pirate') {
      // EXACT Image 3 vibe: Lime-green brawler head + pirate tricorn hat + big grin!
      ctx.fillStyle = h.skinColor;
      ctx.beginPath();
      ctx.roundRect(-20, -28, 40, 38, 14);
      ctx.fill();
      ctx.stroke();

      // Pirate hat with red band & ears!
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-28, -22);
      ctx.lineTo(0, -48);
      ctx.lineTo(28, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cute red-inner rat/dino ears
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(-20, -28, 10, 0, Math.PI * 2);
      ctx.arc(20, -28, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(-20, -28, 5, 0, Math.PI * 2);
      ctx.arc(20, -28, 5, 0, Math.PI * 2);
      ctx.fill();

      // Big expressive cartoon eyes & toothy grin
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(2, -13, 6.5, 0, Math.PI * 2);
      ctx.arc(13, -13, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(4, -13, 3, 0, Math.PI * 2);
      ctx.arc(14, -13, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-2, -3, 18, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, -2, 14, 3);
    } else if (h.headStyle === 'crimson_mask') {
      // EXACT Image 3 vibe: Bold crimson masked fighter with fierce white eyes!
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(-21, -28, 42, 40, 12);
      ctx.fill();
      ctx.stroke();

      // Dark eye patches + sharp white eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(-2, -11, 8, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(13, -11, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-7, -14);
      ctx.lineTo(3, -10);
      ctx.lineTo(-4, -7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(17, -14);
      ctx.lineTo(8, -10);
      ctx.lineTo(15, -7);
      ctx.closePath();
      ctx.fill();
    } else if (h.headStyle === 'star_warrior') {
      // EXACT Image 5 vibe: Athletic warrior head + ponytail + gold star tiara!
      // Flowing brown ponytail
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.ellipse(-22, -10 + Math.sin(t * 7) * 3, 12, 22, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = h.skinColor;
      ctx.beginPath();
      ctx.arc(0, -8, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hair crown
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(0, -13, 21, Math.PI, Math.PI * 2);
      ctx.fill();

      // Gold tiara + star
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-19, -20, 38, 7);
      ctx.fillStyle = '#ef4444';
      drawSpikyStar(ctx, 2, -17, 5, 5, 2.2);

      // Eyes & smile
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(6, -6, 3.2, 0, Math.PI * 2);
      ctx.arc(15, -6, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(10, 1, 5, 0.1, Math.PI - 0.2);
      ctx.stroke();
    } else {
      // EXACT Image 5 vibe: Vibrant hot-pink punk sharpshooter with bouncy ponytail!
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(-20, -14 + Math.sin(t * 9) * 4, 14, 24, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = h.skinColor;
      ctx.beginPath();
      ctx.arc(0, -8, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(0, -14, 21, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      // Yellow hair bow
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-8, -28, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(6, -6, 3.3, 0, Math.PI * 2);
      ctx.arc(15, -6, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(10, 1, 5.5, 0.1, Math.PI - 0.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCustomBrawlerRig(
    ctx: CanvasRenderingContext2D,
    f: PvpFighterNet,
    v: VisualFighter,
    t: number
  ): void {
    const h = AVENGER_HEROES[f.heroId];
    const hitFlash = f.hitFlash ?? 0;
    const hitStun = f.hitStun ?? 0;
    const recoil = f.recoil ?? 0;
    const speedRatio = Math.min(1, Math.abs(f.vx) / 380);
    const lean = hitStun > 0
      ? -(f.lastHitDir ?? f.facing) * 0.3 + v.flinchAng
      : (f.vx / 480) * 0.18 + v.flinchAng;
    const breath = f.onGround && speedRatio < 0.1 ? Math.sin(t * 4.5 + f.x * 0.01) * 2.4 : 0;

    // Ground contact shadow
    let shadowY = FLOOR_Y;
    for (const pl of PVP_PLATFORMS) {
      if (v.x >= pl.x && v.x <= pl.x + pl.w && pl.y >= v.y - 4 && pl.y < shadowY) shadowY = pl.y;
    }
    const shScale = Math.max(0.35, 1 - Math.max(0, shadowY - v.y) / 480);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.4 * shScale})`;
    ctx.beginPath();
    ctx.ellipse(v.x, shadowY + 3, 36 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.scale(v.scaleX, v.scaleY);
    if (f.invulnTimer > 0 && Math.floor(t * 24) % 2 === 0) ctx.globalAlpha = 0.72;

    // Green-Winged Jetpack for flying fighters (EXACT Image 4 look!)
    if (h.canFly || h.canGlide) {
      ctx.save();
      ctx.translate(-f.facing * 20, -68 + breath);
      ctx.scale(f.facing, 1);
      ctx.rotate(lean * 0.65);
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-42, 18);
      ctx.lineTo(-10, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(-10, -18, 22, 42, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // HUGE Chunky 2-bone legs with dynamic mid-air ragdoll splay!
    const isMoving = f.onGround && speedRatio > 0.08;
    const stride = isMoving ? Math.sin(v.walkPhase * Math.PI * 2) : 0;
    const liftL = isMoving ? Math.max(0, Math.cos(v.walkPhase * Math.PI * 2)) * 14 : !f.onGround ? 18 : 0;
    const liftR = isMoving ? Math.max(0, -Math.cos(v.walkPhase * Math.PI * 2)) * 14 : !f.onGround ? 10 : 0;
    const airSplay = !f.onGround ? Math.max(-22, Math.min(22, -f.vx * 0.042)) : 0;
    const airKick = !f.onGround ? Math.max(-14, Math.min(18, f.vy * 0.024)) : 0;

    const hipY = -48 + breath * 0.5;
    const legColor =
      f.heroId === 'ironman' ? '#ef4444' :
      f.heroId === 'thor' ? '#ef4444' :
      f.heroId === 'cap' ? '#f7cca3' : '#f8fafc';
    const bootColor =
      f.heroId === 'ironman' ? '#475569' :
      f.heroId === 'thor' ? '#ef4444' :
      f.heroId === 'cap' ? '#dc2626' : '#a3e635';

    const footLX = -10 - stride * 24 + airSplay * 1.1;
    const footLY = -6 - liftL + airKick;
    const kneeLX = (footLX - 6) * 0.5 + f.facing * (f.onGround ? 7 : 14);
    const kneeLY = (hipY + footLY) * 0.5;

    const footRX = 10 + stride * 24 + airSplay * 0.65;
    const footRY = -6 - liftR - airKick * 0.6;
    const kneeRX = (footRX + 6) * 0.5 + f.facing * (f.onGround ? 7 : 11);
    const kneeRY = (hipY + footRY) * 0.5;

    drawChunkyLimb(ctx, -6, hipY, kneeLX, kneeLY, 18, legColor, '#0f172a');
    drawChunkyLimb(ctx, kneeLX, kneeLY, footLX, footLY, 16, bootColor, '#facc15');
    drawChunkyLimb(ctx, 6, hipY, kneeRX, kneeRY, 18, legColor, '#0f172a');
    drawChunkyLimb(ctx, kneeRX, kneeRY, footRX, footRY, 16, bootColor, '#facc15');

    // Chunky boots
    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(footLX - 10, footLY - 5, 22, 11, 5);
    ctx.roundRect(footRX - 10, footRY - 5, 22, 11, 5);
    ctx.fill();
    ctx.stroke();

    // Rotate upper body for lean, recoil & spring hit-flinch
    ctx.save();
    ctx.translate(0, -48 + breath);
    ctx.rotate(lean);

    // Big Chunky Stylized Torso (46px tall, 42px wide!)
    ctx.fillStyle = hitFlash > 0.25 ? '#ffffff' : h.primaryColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-22, -48, 44, 52, 12);
    ctx.fill();
    ctx.stroke();

    this.drawHeroTorsoEmblem(ctx, f.heroId);

    // Momentum-whipping free back arm (spring-driven!)
    const shX = -f.facing * 12;
    const shY = -34;
    const handAng = (f.facing === 1 ? Math.PI * 0.65 : Math.PI * 0.35) + v.freeArmAng;
    const elbowX = shX + Math.cos(handAng) * 16;
    const elbowY = shY + Math.sin(handAng) * 14;
    const handX = elbowX + Math.cos(handAng + v.freeArmAng * 0.5) * 15;
    const handY = elbowY + Math.sin(handAng + v.freeArmAng * 0.5) * 14;
    drawChunkyLimb(ctx, shX, shY, elbowX, elbowY, 13, h.skinColor, '#0f172a');
    drawChunkyLimb(ctx, elbowX, elbowY, handX, handY, 12, h.skinColor, '#0f172a');

    // BIG Expressive Head with secondary flinch lag
    ctx.save();
    ctx.translate(0, -56);
    ctx.rotate(v.flinchAng * 0.55);
    this.drawBrawlerHead(ctx, f.heroId, f.facing, t);
    ctx.restore();

    // Aiming Front Arm + CHUNKY Sci-Fi Gun with smooth aimAngle & kick-up recoil!
    ctx.save();
    ctx.translate(0, -30);
    ctx.rotate(v.aimAngle - f.facing * recoil * 0.16);
    if (f.facing === -1) ctx.scale(1, -1);
    const recoilPx = recoil * 13;
    drawChunkyLimb(ctx, 0, 0, 26 - recoilPx * 0.5, 0, 13, h.skinColor, '#0f172a');
    ctx.translate(22, 0);
    this.drawCustomGun(ctx, f.activeGunStyle || h.weapons[1][0].gunStyle, recoilPx, t);
    ctx.restore();

    ctx.restore(); // torso lean

    // EXACT Image 5: Glowing Cyan Spherical Energy Shield Bubble (zero per-frame gradient alloc!)
    if (f.isGuarding) {
      ctx.save();
      ctx.translate(0, -64);
      const shieldPulse = 1 + Math.sin(t * 14) * 0.04;
      const sr = 86 * shieldPulse;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.9)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, sr - 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 82 * shieldPulse, 64 * shieldPulse, t * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawHeroTorsoEmblem(ctx: CanvasRenderingContext2D, heroId: AvengerHeroId): void {
    if (heroId === 'ironman') {
      // Skeletal red rib stripes on lime dino torso (Image 3!)
      ctx.fillStyle = '#ef4444';
      for (let ry = -38; ry <= -12; ry += 10) {
        ctx.fillRect(-16, ry, 32, 5);
      }
      ctx.beginPath();
      ctx.arc(-22, -40, 12, 0, Math.PI * 2);
      ctx.arc(22, -40, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (heroId === 'thor') {
      // Utility belt with buckle (Image 3!)
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-22, -10, 44, 11);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-7, -10, 14, 11);
    } else if (heroId === 'cap') {
      // Crimson armor top + cobalt skirt (Image 5!)
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(-22, -48, 44, 34, 10);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-22, -18, 44, 6);
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.moveTo(-24, -12);
      ctx.lineTo(24, -12);
      ctx.lineTo(30, 14);
      ctx.lineTo(-30, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Neon heart-crop vest & red skirt (Image 5!)
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(-22, -48, 44, 28);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(-3, -34, 4.5, 0, Math.PI * 2);
      ctx.arc(3, -34, 4.5, 0, Math.PI * 2);
      ctx.moveTo(-7, -32);
      ctx.lineTo(0, -24);
      ctx.lineTo(7, -32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(-22, -10);
      ctx.lineTo(22, -10);
      ctx.lineTo(27, 16);
      ctx.lineTo(-27, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawRagdoll(ctx: CanvasRenderingContext2D, r: RagdollBody, t: number): void {
    const h = AVENGER_HEROES[r.heroId];
    const [head, neck, , hip, elbowL, handL, elbowR, handR, kneeL, footL, kneeR, footR] = r.nodes;

    const legColor =
      r.heroId === 'ironman' ? '#ef4444' :
      r.heroId === 'thor' ? '#ef4444' :
      r.heroId === 'cap' ? '#f7cca3' : '#f8fafc';
    const bootColor =
      r.heroId === 'ironman' ? '#475569' :
      r.heroId === 'thor' ? '#ef4444' :
      r.heroId === 'cap' ? '#dc2626' : '#a3e635';

    // Ground shadow directly below ragdoll hip
    let shadowY = FLOOR_Y;
    for (const pl of PVP_PLATFORMS) {
      if (hip.x >= pl.x && hip.x <= pl.x + pl.w && pl.y >= hip.y - 8 && pl.y < shadowY) shadowY = pl.y;
    }
    const shScale = Math.max(0.28, 1 - Math.max(0, shadowY - hip.y) / 480);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.36 * shScale})`;
    ctx.beginPath();
    ctx.ellipse(hip.x, shadowY + 3, 44 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dropped bouncing weapon!
    if (r.weapon) {
      ctx.save();
      ctx.translate(r.weapon.x, r.weapon.y);
      ctx.rotate(r.weapon.angle);
      this.drawCustomGun(ctx, r.weapon.style, 0, t);
      ctx.restore();
    }

    // Back arm & back leg
    drawChunkyLimb(ctx, neck.x, neck.y, elbowL.x, elbowL.y, 13, h.skinColor, '#0f172a');
    drawChunkyLimb(ctx, elbowL.x, elbowL.y, handL.x, handL.y, 12, h.skinColor, '#0f172a');
    drawChunkyLimb(ctx, hip.x, hip.y, kneeL.x, kneeL.y, 18, legColor, '#0f172a');
    drawChunkyLimb(ctx, kneeL.x, kneeL.y, footL.x, footL.y, 16, bootColor, '#facc15');

    // Connected Torso oriented strictly along hip -> neck vector
    const torsoAng = Math.atan2(neck.y - hip.y, neck.x - hip.x) + Math.PI / 2;
    ctx.save();
    ctx.translate(hip.x, hip.y);
    ctx.rotate(torsoAng);
    ctx.fillStyle = h.primaryColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-22, -48, 44, 52, 12);
    ctx.fill();
    ctx.stroke();
    this.drawHeroTorsoEmblem(ctx, r.heroId);
    ctx.restore();

    // Front leg & front arm
    drawChunkyLimb(ctx, hip.x, hip.y, kneeR.x, kneeR.y, 18, legColor, '#0f172a');
    drawChunkyLimb(ctx, kneeR.x, kneeR.y, footR.x, footR.y, 16, bootColor, '#facc15');
    drawChunkyLimb(ctx, neck.x, neck.y, elbowR.x, elbowR.y, 13, h.skinColor, '#0f172a');
    drawChunkyLimb(ctx, elbowR.x, elbowR.y, handR.x, handR.y, 12, h.skinColor, '#0f172a');

    // Chunky boots locked along lower leg bone direction
    for (const [knee, foot] of [[kneeL, footL], [kneeR, footR]] as const) {
      const ba = Math.atan2(foot.y - knee.y, foot.x - knee.x) - Math.PI / 2;
      ctx.save();
      ctx.translate(foot.x, foot.y);
      ctx.rotate(ba);
      ctx.fillStyle = '#451a03';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-10, -5, 22, 11, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Connected expressive Head oriented strictly along neck -> head vector!
    const headAng = Math.atan2(head.y - neck.y, head.x - neck.x) + Math.PI / 2;
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(headAng);
    this.drawBrawlerHead(ctx, r.heroId, r.facing, t);
    // Comic KO swirl / X marks above knocked-out head
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -44, 14, t * 5, t * 5 + Math.PI * 1.4);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    drawSpikyStar(ctx, Math.cos(t * 6) * 18, -42 + Math.sin(t * 6) * 5, 4, 6, 2.5);
    drawSpikyStar(ctx, Math.cos(t * 6 + Math.PI) * 18, -42 + Math.sin(t * 6 + Math.PI) * 5, 4, 6, 2.5);
    ctx.restore();
  }

  private drawScorches(ctx: CanvasRenderingContext2D): void {
    for (const s of this.scorches) {
      const a = Math.min(1, s.life / s.maxLife) * 0.45;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.rx * 0.65, s.ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAfterimages(ctx: CanvasRenderingContext2D): void {
    for (const g of this.afterimages) {
      const a = (g.life / g.maxLife) * 0.34;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.scale(g.scaleX, g.scaleY);
      ctx.rotate(g.lean * 0.35);
      ctx.globalAlpha = a;
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.roundRect(-22, -96, 44, 56, 12);
      ctx.arc(0, -108, 19, 0, Math.PI * 2);
      ctx.roundRect(-16, -42, 12, 38, 5);
      ctx.roundRect(4, -42, 12, 38, 5);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawAimLaser(
    ctx: CanvasRenderingContext2D,
    ax: number,
    ay: number,
    snap: PvpSnapshot,
    myUid: string
  ): void {
    const me = snap.fighters.find((f) => f.uid === myUid && f.alive);
    if (!me) return;
    const v = this.visuals.get(me.uid);
    const sx = (v ? v.x : me.x);
    const sy = (v ? v.y : me.y) - 78;
    const col = AVENGER_HEROES[me.heroId].glowColor;
    ctx.save();
    ctx.globalAlpha = 0.24 + this.reticleBloom * 0.16;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.restore();
  }

  private drawKoSpeedLines(ctx: CanvasRenderingContext2D, alpha: number): void {
    const cx = PVP_ARENA_WIDTH * 0.5;
    const cy = PVP_ARENA_HEIGHT * 0.5;
    ctx.save();
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = '#fef08a';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + alpha * 0.4;
      const rIn = 460 + (i % 3) * 45;
      const rOut = 980;
      const w = 0.022;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a - w) * rOut, cy + Math.sin(a - w) * rOut);
      ctx.lineTo(cx + Math.cos(a + w) * rOut, cy + Math.sin(a + w) * rOut);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawProjectileTrails(ctx: CanvasRenderingContext2D, projectiles: PvpProjectileNet[]): void {
    for (const p of projectiles) {
      const list = this.trails.get(p.id);
      if (!list || list.length < 2) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(list[0].x, list[0].y);
      for (let i = 1; i < list.length; i++) ctx.lineTo(list[i].x, list[i].y);
      ctx.strokeStyle = p.behavior === 'ricochet_shield' ? '#99f6e4' : p.color;
      ctx.globalAlpha = p.behavior === 'ricochet_shield' ? 0.34 : 0.24;
      ctx.lineWidth = p.behavior === 'ricochet_shield' ? p.radius * 1.45 : p.radius * 1.05;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = Math.max(2, p.radius * 0.42);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: PvpProjectileNet, t: number): void {
    const ang = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.behavior === 'ricochet_shield' || p.behavior === 'boomerang_hammer') {
      // EXACT Image 4: Giant glowing spinning toothed sawblade!
      drawSawbladeDisc(
        ctx,
        0,
        0,
        p.radius,
        t * 20,
        12,
        p.behavior === 'boomerang_hammer' ? '#f8fafc' : '#5eead4',
        p.behavior === 'boomerang_hammer' ? '#dc2626' : '#0f766e',
        p.behavior === 'boomerang_hammer' ? '#64748b' : '#2dd4bf'
      );
    } else if (p.behavior === 'toxic_bubble') {
      // EXACT Image 2: Glossy glowing green toxic bubble orb!
      ctx.fillStyle = 'rgba(132, 204, 22, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#84cc16';
      ctx.strokeStyle = '#d9f99d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner toxic bubbles
      ctx.fillStyle = '#3f6212';
      ctx.beginPath();
      ctx.arc(-5, 3, 5, 0, Math.PI * 2);
      ctx.arc(5, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-6, -6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.behavior === 'rocket' || p.behavior === 'homing_missile') {
      // EXACT Image 3 & 4: Chunky teal-yellow comic missile!
      ctx.rotate(ang);
      ctx.fillStyle = '#2dd4bf';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-20, -9, 28, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(8, -10);
      ctx.lineTo(26, 0);
      ctx.lineTo(8, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-10, -9, 8, 18);
    } else if (p.behavior === 'flame_orb') {
      // Fast flat-vector concentric fire orb (zero per-frame gradient allocation!)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.behavior === 'melee_wave') {
      ctx.rotate(ang);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-8, 0, p.radius * 1.1, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      // Crisp bright glowing neon bolt
      ctx.rotate(ang);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.roundRect(-14, -p.radius * 0.6, 28, p.radius * 1.2, p.radius * 0.6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-8, -p.radius * 0.25, 16, p.radius * 0.5, p.radius * 0.25);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBeams(ctx: CanvasRenderingContext2D): void {
    for (const b of this.beams) {
      const a = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = a * 0.4;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * 2.2 * a;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.globalAlpha = a;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * a;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * 0.45 * a;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLightningBolts(ctx: CanvasRenderingContext2D): void {
    for (const b of this.bolts) {
      const a = Math.max(0, b.life / b.maxLife);
      const drawPoly = (pts: Array<{ x: number; y: number }>, w: number, col: string) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      };
      ctx.save();
      ctx.globalAlpha = a * 0.42;
      drawPoly(b.mainPts, b.width * 2.8, b.color);
      ctx.globalAlpha = a;
      drawPoly(b.mainPts, b.width, '#fde047');
      drawPoly(b.mainPts, b.width * 0.42, '#ffffff');
      for (const br of b.branches) drawPoly(br, b.width * 0.35, b.color);
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      if (p.kind === 'comic_boom') {
        // EXACT Image 3: Layered brown dust dome → orange burst → yellow spiky star → white core!
        ctx.globalAlpha = Math.min(1, a * 1.4);
        ctx.fillStyle = 'rgba(120, 53, 15, 0.55)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.15 - a * 0.25), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fb923c';
        drawSpikyStar(ctx, p.x, p.y, 12, p.size * (1.05 - a * 0.2), p.size * 0.55);
        ctx.fillStyle = '#fde047';
        drawSpikyStar(ctx, p.x, p.y, 10, p.size * (0.85 - a * 0.2), p.size * 0.42);
        ctx.fillStyle = '#ffffff';
        drawSpikyStar(ctx, p.x, p.y, 8, p.size * (0.48 - a * 0.1), p.size * 0.24);
      } else if (p.kind === 'star_flash') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot ?? 0);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fde047';
        drawSpikyStar(ctx, 0, 0, 6, p.size, p.size * 0.32);
        ctx.fillStyle = '#ffffff';
        drawSpikyStar(ctx, 0, 0, 6, p.size * 0.55, p.size * 0.18);
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(2, 6 * a);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.2 - a * 0.5), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'debris') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot ?? 0);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-p.size * 0.7, -p.size * 0.45, p.size * 1.4, p.size * 0.9, 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.globalAlpha = a * (p.kind === 'smoke' ? 0.85 : 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'smoke' ? 0.85 : a * 0.8 + 0.2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (const ft of this.floatingTexts) {
      const a = Math.max(0, ft.life / ft.maxLife);
      const age = ft.maxLife - ft.life;
      // Elastic kinetic pop-ease scale on spawn
      const pop = age < 0.08
        ? 0.55 + (age / 0.08) * 0.75
        : age < 0.2
          ? 1.3 - ((age - 0.08) / 0.12) * 0.3
          : 1.0;
      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, a * 1.45);
      ctx.font = `900 ${ft.size}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6.5;
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }

  private drawAimReticle(
    ctx: CanvasRenderingContext2D,
    ax: number,
    ay: number,
    snap: PvpSnapshot,
    myUid: string
  ): void {
    const me = snap.fighters.find((f) => f.uid === myUid);
    const col = me ? AVENGER_HEROES[me.heroId].glowColor : '#fde047';
    const spread = 16 + this.reticleBloom * 8;
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(ax, ay, spread, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(ax, ay, spread, 0, Math.PI * 2);
    ctx.moveTo(ax - spread - 10, ay);
    ctx.lineTo(ax - spread + 5, ay);
    ctx.moveTo(ax + spread - 5, ay);
    ctx.lineTo(ax + spread + 10, ay);
    ctx.moveTo(ax, ay - spread - 10);
    ctx.lineTo(ax, ay - spread + 5);
    ctx.moveTo(ax, ay + spread - 5);
    ctx.lineTo(ax, ay + spread + 10);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ax, ay, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function clientToArenaCoords(
  clientX: number,
  clientY: number,
  rect: DOMRect
): { x: number; y: number } {
  const scale = Math.min(rect.width / PVP_ARENA_WIDTH, rect.height / PVP_ARENA_HEIGHT);
  const offsetX = (rect.width - PVP_ARENA_WIDTH * scale) / 2;
  const offsetY = (rect.height - PVP_ARENA_HEIGHT * scale) / 2;
  const x = (clientX - rect.left - offsetX) / scale;
  const y = (clientY - rect.top - offsetY) / scale;
  return {
    x: Math.max(0, Math.min(PVP_ARENA_WIDTH, x)),
    y: Math.max(0, Math.min(PVP_ARENA_HEIGHT, y)),
  };
}
