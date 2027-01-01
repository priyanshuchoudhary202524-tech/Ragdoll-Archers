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
} from '../config/avengersConfig';
import type { PvpBarrelNet, PvpFighterNet, PvpProjectileNet, PvpSnapshot } from '../types/pvpTypes';
import {
  DEFAULT_CUSTOM_LOOK_BOY,
  darkenHex,
  isBareLegPantStyle,
  lightenHex,
  type CustomCharacterConfig,
} from '../config/customCharacter';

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
  customLook?: CustomCharacterConfig;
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
  spinAngle: number;
  spinVel: number;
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
const AIM_DASH = [10, 9];
const STATIC_CACHE_W = PVP_ARENA_WIDTH;
const STATIC_CACHE_H = PVP_ARENA_HEIGHT;

// Ensure ctx.roundRect exists on older Safari / Android WebView browsers
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | DOMPointInit | (number | DOMPointInit)[]
  ) {
    const rVal = typeof radii === 'number' ? radii : Array.isArray(radii) && typeof radii[0] === 'number' ? radii[0] : 0;
    const r = Math.max(0, Math.min(rVal, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

function removeAtSwap<T>(arr: T[], idx: number): void {
  const last = arr.length - 1;
  if (idx !== last) arr[idx] = arr[last];
  arr.pop();
}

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
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const invLen = 1 / len;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Crisp borderless flat-vector limb (EXACT reference style — zero chunky black outlines!)
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Optional cuff/stripe band
  if (stripeColor) {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const sx = dx * invLen * 4;
    const sy = dy * invLen * 4;
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(mx - sx, my - sy);
    ctx.lineTo(mx + sx, my + sy);
    ctx.stroke();
  }

  // Subtle top glossy highlight edge
  const nx = -dy * invLen * (width * 0.24);
  const ny = dx * invLen * (width * 0.24);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(2, width * 0.2);
  ctx.beginPath();
  ctx.moveTo(x1 + nx, y1 + ny);
  ctx.lineTo(x2 + nx, y2 + ny);
  ctx.stroke();

  // Signature round flat-vector joint pin circle
  ctx.fillStyle = pinColor;
  ctx.beginPath();
  ctx.arc(x1, y1, width * 0.24, 0, Math.PI * 2);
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

  private camX = PVP_ARENA_WIDTH * 0.5;
  private camY = PVP_FLOOR_Y - 260;
  private camInitialized = false;
  private camZoom = 1;
  private camZoomVel = 0;
  private lastScale = 1;
  private lastOffsetX = 0;
  private lastOffsetY = 0;
  private lastViewW = 1280;
  private lastViewH = 720;
  private koSpeedLines = 0;
  private slowMoTimer = 0;
  private lastRenderTime = 0;
  private currentRound = 1;

  private activeIdsSet = new Set<number>();
  private smoothProjPool: PvpProjectileNet[] = [];
  private processedEventIds = new Set<number>();
  private trails = new Map<number, TrailPoint[]>();
  private projVis = new Map<number, ProjVisual>();
  private smokeTimers = new Map<number, number>();
  private visuals = new Map<string, VisualFighter>();
  private scorches: ScorchDecal[] = [];
  private afterimages: Afterimage[] = [];
  private stars: Array<{ x: number; y: number; r: number; a: number }> = [];
  private staticCaches = new Map<number, HTMLCanvasElement>();
  private glowSprites = new Map<string, HTMLCanvasElement>();
  private vignetteCanvas: HTMLCanvasElement | null = null;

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

  /** Pre-baked offscreen radial glow sprite (baked ONCE per color — 0ms per-frame cost!). */
  private getGlowSprite(color: string): HTMLCanvasElement {
    const cached = this.glowSprites.get(color);
    if (cached) return cached;
    const sz = 96;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const gctx = c.getContext('2d');
    if (gctx) {
      const grad = gctx.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, color);
      grad.addColorStop(0.68, color + '55');
      grad.addColorStop(1, color + '00');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, sz, sz);
    }
    this.glowSprites.set(color, c);
    return c;
  }

  private drawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, hexColor: string, alpha = 1): void {
    const spr = this.getGlowSprite(hexColor);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(spr, x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  /** Reset per-match dynamic state while preserving cached static arena canvases. */
  public reset(): void {
    this.particles.length = 0;
    this.bolts.length = 0;
    this.beams.length = 0;
    this.floatingTexts.length = 0;
    this.scorches.length = 0;
    this.afterimages.length = 0;
    this.smoothProjPool.length = 0;
    this.activeIdsSet.clear();
    this.processedEventIds.clear();
    this.trails.clear();
    this.projVis.clear();
    this.smokeTimers.clear();
    this.visuals.clear();
    this.screenShake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.hitstop = 0;
    this.flashAlpha = 0;
    this.reticleBloom = 0;
    this.camX = PVP_ARENA_WIDTH * 0.5;
    this.camY = PVP_FLOOR_Y - 260;
    this.camInitialized = false;
    this.camZoom = 1;
    this.camZoomVel = 0;
    this.koSpeedLines = 0;
    this.slowMoTimer = 0;
    this.lastRenderTime = 0;
    this.currentRound = 1;
  }

  /** Converts client pointer coordinates to exact world coords under the live Cinemachine camera. */
  public screenToWorld(clientX: number, clientY: number, rect: DOMRect): { x: number; y: number } {
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const x = (sx - this.lastOffsetX) / Math.max(0.001, this.lastScale);
    const y = (sy - this.lastOffsetY) / Math.max(0.001, this.lastScale);
    return {
      x: Math.max(0, Math.min(PVP_ARENA_WIDTH, x)),
      y: Math.max(0, Math.min(PVP_ARENA_HEIGHT, y)),
    };
  }

  private getVignetteCanvas(): HTMLCanvasElement {
    if (this.vignetteCanvas) return this.vignetteCanvas;
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const gctx = c.getContext('2d');
    if (gctx) {
      const grad = gctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.34, sz * 0.5, sz * 0.5, sz * 0.72);
      grad.addColorStop(0, 'rgba(3,7,14,0)');
      grad.addColorStop(1, 'rgba(3,7,14,0.44)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, sz, sz);
    }
    this.vignetteCanvas = c;
    return c;
  }

  private getStaticThemeCanvas(themeIdx: number): HTMLCanvasElement {
    const cached = this.staticCaches.get(themeIdx);
    if (cached) return cached;
    // Keep only the active round's 1:1 HD canvas in VRAM (max ~16MB on any device!)
    this.staticCaches.clear();
    const off = document.createElement('canvas');
    off.width = STATIC_CACHE_W;
    off.height = STATIC_CACHE_H;
    const octx = off.getContext('2d', { alpha: false });
    if (octx) {
      this.drawThemeBackdrop(octx, themeIdx, 0);
      this.drawStaticPlatforms(octx, themeIdx);
    }
    this.staticCaches.set(themeIdx, off);
    return off;
  }

  private pushParticle(p: Particle): void {
    if (this.particles.length >= 88) {
      this.particles[Math.floor(Math.random() * this.particles.length)] = p;
      return;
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
    if (this.scorches.length >= 8) this.scorches.shift();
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
    if (this.afterimages.length >= 10) this.afterimages.shift();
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
        spinAngle: 0,
        spinVel: 0,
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
      customLook: f.customLook,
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
        v.spinAngle = 0;
        v.spinVel = 0;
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
        if (this.beams.length >= 4) this.beams.shift();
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
        const mainPts = generateLightningPath(ev.x, ev.y, x2, y2, 10, 34);
        const branches: Array<Array<{ x: number; y: number }>> = [];
        for (let b = 0; b < 3; b++) {
          const origin = mainPts[2 + Math.floor(Math.random() * Math.max(1, mainPts.length - 4))];
          const ang = Math.atan2(y2 - ev.y, x2 - ev.x) + (Math.random() < 0.5 ? -1 : 1) * 0.65;
          branches.push(generateLightningPath(origin.x, origin.y, origin.x + Math.cos(ang) * 110, origin.y + Math.sin(ang) * 110, 4, 16));
        }
        if (this.bolts.length >= 4) this.bolts.shift();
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
        // Eject tumbling brass shell casings on rapid-fire ballistics!
        const ws = ev.weaponStyle;
        if (!ws || ws === 'smg' || ws === 'pistol' || ws === 'mint_blaster' || ws === 'fire_blaster') {
          const dir = (ev.x2 ?? ev.x + 1) >= ev.x ? -1 : 1;
          this.pushParticle({
            x: ev.x + dir * 18,
            y: ev.y - 2,
            vx: dir * (110 + Math.random() * 120),
            vy: -190 - Math.random() * 120,
            life: 0.55,
            maxLife: 0.55,
            size: 4.5,
            color: '#facc15',
            kind: 'debris',
            gravity: 780,
            rot: Math.random() * Math.PI,
            vrot: dir * (12 + Math.random() * 10),
          });
        }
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
            if (!ev.blocked && !f.onGround) {
              vf.spinVel += hitDir * (ev.crit ? 11.5 : 7.5);
            } else if (!ev.blocked && ev.crit) {
              vf.spinVel += hitDir * 6.5;
            }
          }
        }
        if (ev.amount) {
          if (this.floatingTexts.length >= 12) this.floatingTexts.shift();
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
        if (this.floatingTexts.length >= 14) this.floatingTexts.shift();
        this.floatingTexts.push({
          x: ev.x,
          y: ev.y - 26,
          vx: 0,
          vy: -115,
          text: ev.text || `+${ev.amount ?? 95} HP`,
          color: ev.color || '#4ade80',
          size: 26,
          life: 0.95,
          maxLife: 0.95,
        });
        this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.36, maxLife: 0.36, size: 64, color: ev.color || '#4ade80', kind: 'ring' });
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * 180,
            vy: Math.sin(ang) * 180 - 40,
            life: 0.32,
            maxLife: 0.32,
            size: 5,
            color: ev.color || '#4ade80',
            kind: 'spark',
          });
        }
      } else if (ev.kind === 'dash') {
        this.screenShake = Math.max(this.screenShake, 4.5);
        this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.24, maxLife: 0.24, size: 52, color: ev.color || '#38bdf8', kind: 'ring' });
        const ddir = (ev.vx ?? 1) >= 0 ? -1 : 1;
        for (let i = 0; i < 7; i++) {
          this.pushParticle({
            x: ev.x + ddir * 12,
            y: ev.y + (Math.random() - 0.5) * 44,
            vx: ddir * (140 + Math.random() * 190),
            vy: (Math.random() - 0.5) * 70,
            life: 0.26,
            maxLife: 0.26,
            size: 9 + Math.random() * 8,
            color: i % 2 === 0 ? ev.color || '#38bdf8' : '#ffffff',
            kind: 'dust',
          });
        }
      } else if (ev.kind === 'wall_slam') {
        this.screenShake = Math.max(this.screenShake, 20);
        this.camZoomVel += 0.42;
        this.flashAlpha = Math.max(this.flashAlpha, 0.22);
        this.flashColor = '#fde047';
        this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.34, maxLife: 0.34, size: 96, color: '#facc15', kind: 'ring' });
        for (let i = 0; i < 12; i++) {
          const ang = (Math.random() - 0.5) * Math.PI * 1.4;
          const dir = ev.x < PVP_ARENA_WIDTH * 0.5 ? 1 : -1;
          const spd = 220 + Math.random() * 340;
          this.pushParticle({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd * dir,
            vy: Math.sin(ang) * spd - 80,
            life: 0.36,
            maxLife: 0.36,
            size: 5 + Math.random() * 5,
            color: i % 2 === 0 ? '#ffffff' : '#fde047',
            kind: 'spark',
            gravity: 640,
          });
        }
        if (this.floatingTexts.length >= 14) this.floatingTexts.shift();
        this.floatingTexts.push({
          x: ev.x + (ev.x < PVP_ARENA_WIDTH * 0.5 ? 90 : -90),
          y: ev.y - 38,
          vx: 0,
          vy: -135,
          text: ev.text || 'WALL SLAM!',
          color: '#fde047',
          size: 34,
          life: 1.0,
          maxLife: 1.0,
        });
      } else if (ev.kind === 'clash') {
        this.screenShake = Math.max(this.screenShake, 12);
        this.flashAlpha = Math.max(this.flashAlpha, 0.16);
        this.flashColor = '#ffffff';
        this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.28, maxLife: 0.28, size: 84, color: '#fef08a', kind: 'star_flash' });
        this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.32, maxLife: 0.32, size: 76, color: '#ffffff', kind: 'ring' });
        if (this.floatingTexts.length >= 14) this.floatingTexts.shift();
        this.floatingTexts.push({
          x: ev.x,
          y: ev.y - 26,
          vx: 0,
          vy: -130,
          text: ev.text || 'CLASH!',
          color: '#fef08a',
          size: 30,
          life: 0.9,
          maxLife: 0.9,
        });
      } else if (ev.kind === 'combo' || ev.kind === 'overdrive' || ev.kind === 'last_stand' || ev.kind === 'sudden_death' || ev.kind === 'callout') {
        const isBig = ev.kind === 'last_stand' || ev.kind === 'sudden_death' || ev.kind === 'overdrive';
        if (isBig) {
          this.screenShake = Math.max(this.screenShake, ev.kind === 'sudden_death' ? 22 : 15);
          this.flashAlpha = Math.max(this.flashAlpha, ev.kind === 'sudden_death' ? 0.28 : 0.2);
          this.flashColor = ev.color || '#facc15';
          this.camZoomVel += 0.36;
          this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.44, maxLife: 0.44, size: ev.radius || 120, color: ev.color || '#facc15', kind: 'ring' });
        }
        if (ev.text) {
          if (this.floatingTexts.length >= 14) this.floatingTexts.shift();
          this.floatingTexts.push({
            x: ev.x,
            y: ev.y - 18,
            vx: 0,
            vy: isBig ? -95 : -125,
            text: ev.text,
            color: ev.color || '#fde047',
            size: ev.kind === 'sudden_death' ? 52 : isBig ? 38 : ev.kind === 'combo' ? 32 : 24,
            life: isBig ? 1.25 : 0.92,
            maxLife: isBig ? 1.25 : 0.92,
          });
        }
      } else if (ev.kind === 'barrel_spawn') {
        this.pushParticle({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.36, maxLife: 0.36, size: 68, color: '#facc15', kind: 'ring' });
        for (let i = 0; i < 6; i++) {
          this.pushParticle({
            x: ev.x + (Math.random() - 0.5) * 32,
            y: ev.y + 18,
            vx: (Math.random() - 0.5) * 140,
            vy: -120 - Math.random() * 120,
            life: 0.34,
            maxLife: 0.34,
            size: 5,
            color: '#a3e635',
            kind: 'spark',
            gravity: 520,
          });
        }
      } else if (ev.kind === 'countdown_tick' && ev.text) {
        this.floatingTexts.push({
          x: ev.x || PVP_ARENA_WIDTH * 0.5,
          y: ev.y || PVP_FLOOR_Y - 400,
          vx: 0,
          vy: -60,
          text: ev.text,
          color: '#4ade80',
          size: 72,
          life: 0.95,
          maxLife: 0.95,
        });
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
      if (this.scorches[i].life <= 0) removeAtSwap(this.scorches, i);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) removeAtSwap(this.afterimages, i);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        removeAtSwap(this.particles, i);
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
      if (this.bolts[i].life <= 0) removeAtSwap(this.bolts, i);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) removeAtSwap(this.beams, i);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        removeAtSwap(this.floatingTexts, i);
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

    // Smooth dt-independent projectile extrapolation using pooled objects (zero per-frame GC!)
    const activeIds = this.activeIdsSet;
    activeIds.clear();
    const projBlend = 1 - Math.exp(-22 * renderDt);
    const smoothProjectiles = this.smoothProjPool;
    const pCount = snap.projectiles.length;
    smoothProjectiles.length = pCount;
    for (let idx = 0; idx < pCount; idx++) {
      const p = snap.projectiles[idx];
      activeIds.add(p.id);
      let pv = this.projVis.get(p.id);
      if (!pv) {
        pv = { x: p.x, y: p.y, vx: p.vx, vy: p.vy, lastNetX: p.x, lastNetY: p.y, ang: Math.atan2(p.vy, p.vx) };
        this.projVis.set(p.id, pv);
      } else {
        const netMoved = p.x !== pv.lastNetX || p.y !== pv.lastNetY;
        const speedFlip = (p.vx * pv.vx + p.vy * pv.vy) < 0;
        if (speedFlip || Math.hypot(p.x - pv.x, p.y - pv.y) > 140) {
          pv.x = p.x;
          pv.y = p.y;
        } else {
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
      let slot = smoothProjectiles[idx];
      if (!slot) {
        slot = { ...p, x: pv.x, y: pv.y };
        smoothProjectiles[idx] = slot;
      } else {
        slot.id = p.id;
        slot.ownerUid = p.ownerUid;
        slot.x = pv.x;
        slot.y = pv.y;
        slot.vx = p.vx;
        slot.vy = p.vy;
        slot.radius = p.radius;
        slot.color = p.color;
        slot.glowColor = p.glowColor;
        slot.behavior = p.behavior;
        slot.returning = p.returning;
        slot.bouncesLeft = p.bouncesLeft;
        slot.age = p.age;
      }

      let list = this.trails.get(p.id);
      if (!list) {
        list = [];
        this.trails.set(p.id, list);
      }
      const last = list[list.length - 1];
      if (!last || Math.hypot(pv.x - last.x, pv.y - last.y) > 6) {
        list.push({ x: pv.x, y: pv.y });
        if (list.length > (p.behavior === 'ricochet_shield' ? 14 : 10)) list.shift();
      }
      // Lush blazing white -> yellow -> orange billowing fire-jet + smoke trail behind rockets (EXACT reference!)
      if (p.behavior === 'rocket' || p.behavior === 'homing_missile' || p.behavior === 'pixel_drone') {
        const lastSmoke = this.smokeTimers.get(p.id) ?? 0;
        if (timeSec - lastSmoke >= 0.022) {
          this.smokeTimers.set(p.id, timeSec);
          const len = Math.max(1, Math.hypot(p.vx, p.vy));
          const nx = p.vx / len;
          const ny = p.vy / len;
          const bx = pv.x - nx * 26;
          const by = pv.y - ny * 26;
          // Outer fiery orange smoke puff
          this.pushParticle({
            x: bx - nx * 6 + (Math.random() - 0.5) * 9,
            y: by - ny * 6 + (Math.random() - 0.5) * 9,
            vx: -nx * 35 + (Math.random() - 0.5) * 32,
            vy: -ny * 35 - 16 - Math.random() * 20,
            life: 0.42,
            maxLife: 0.42,
            size: p.behavior === 'rocket' ? 19 : 14,
            color: p.behavior === 'pixel_drone' ? '#fde047' : Math.random() < 0.35 ? '#ef4444' : '#f97316',
            kind: 'smoke',
          });
          if (p.behavior !== 'pixel_drone') {
            // Hot golden-yellow mid-flame cloud
            this.pushParticle({
              x: bx + nx * 2 + (Math.random() - 0.5) * 6,
              y: by + ny * 2 + (Math.random() - 0.5) * 6,
              vx: -nx * 18 + (Math.random() - 0.5) * 20,
              vy: -10 - Math.random() * 14,
              life: 0.25,
              maxLife: 0.25,
              size: 13.5,
              color: Math.random() < 0.42 ? '#fef9c3' : '#facc15',
              kind: 'smoke',
            });
            // Bright white core spark at nozzle
            if (Math.random() < 0.72) {
              this.pushParticle({
                x: bx + nx * 6,
                y: by + ny * 6,
                vx: -nx * 80 + (Math.random() - 0.5) * 90,
                vy: -ny * 80 + (Math.random() - 0.5) * 90,
                life: 0.16,
                maxLife: 0.16,
                size: 5.5,
                color: Math.random() < 0.5 ? '#ffffff' : '#fde047',
                kind: 'spark',
              });
            }
          }
        }
      } else if (p.behavior === 'ricochet_shield' || p.behavior === 'boomerang_hammer') {
        const lastSmoke = this.smokeTimers.get(p.id) ?? 0;
        if (timeSec - lastSmoke >= 0.045) {
          this.smokeTimers.set(p.id, timeSec);
          this.pushParticle({
            x: pv.x + (Math.random() - 0.5) * 16,
            y: pv.y + (Math.random() - 0.5) * 16,
            vx: -p.vx * 0.12 + (Math.random() - 0.5) * 70,
            vy: -p.vy * 0.12 + (Math.random() - 0.5) * 70,
            life: 0.22,
            maxLife: 0.22,
            size: 4.5,
            color: Math.random() < 0.5 ? '#fde047' : '#99f6e4',
            kind: 'spark',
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

      // Dramatic mid-air ragdoll flips/spins on knockback or high-speed aerial launches (Images 2 & 3!)
      const airSpeed = Math.hypot(f.vx, f.vy);
      if (f.onGround) {
        v.spinVel *= Math.exp(-16 * renderDt);
        let sErr = -v.spinAngle;
        while (sErr > Math.PI) sErr -= Math.PI * 2;
        while (sErr < -Math.PI) sErr += Math.PI * 2;
        v.spinAngle += sErr * Math.min(1, renderDt * 18);
        if (Math.abs(v.spinAngle) < 0.02) v.spinAngle = 0;
      } else {
        const stunned = (f.hitStun ?? 0) > 0.03;
        if (stunned) {
          const dir = f.vx >= 0 ? 1 : -1;
          v.spinVel += (dir * 8.5 - v.spinVel) * Math.min(1, renderDt * 5);
        } else if (airSpeed > 520 && Math.abs(f.vx) > 240) {
          const targetTilt = Math.max(-1.15, Math.min(1.15, f.vx * 0.0014));
          v.spinVel += ((targetTilt - v.spinAngle) * 14 - v.spinVel * 4.5) * renderDt;
        } else {
          v.spinVel += (-v.spinAngle * 20 - v.spinVel * 6) * renderDt;
        }
        v.spinAngle += v.spinVel * renderDt;
        if (v.spinAngle > Math.PI * 2) v.spinAngle -= Math.PI * 2;
        if (v.spinAngle < -Math.PI * 2) v.spinAngle += Math.PI * 2;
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
    // ── CINEMACHINE PLAYER-FOLLOW ZOOMED CAMERA ──
    const meFighter = snap.fighters.find((f) => f.uid === myUid) ?? snap.fighters[0];
    const enemyFighter = snap.fighters.find((f) => f.uid !== (meFighter?.uid ?? '')) ?? null;
    const meVisual = meFighter ? this.getOrCreateVisual(meFighter) : null;
    const enemyVisual = enemyFighter ? this.getOrCreateVisual(enemyFighter) : null;

    // Frame roughly ~1320px wide of the massive 3200px arena so heroes & guns look HUGE, sharp, and dramatic
    const baseScale = Math.max(canvasW / 1460, canvasH / 840);
    const clampedBaseScale = Math.max(0.55, Math.min(1.55, baseScale));
    const scale = clampedBaseScale * this.camZoom;
    const halfViewW = (canvasW * 0.5) / scale;
    const halfViewH = (canvasH * 0.5) / scale;

    let targetX = PVP_ARENA_WIDTH * 0.5;
    let targetY = PVP_FLOOR_Y - 260;
    if (meVisual) {
      // Smooth player focus + subtle aim look-ahead + gentle pull toward nearby enemy
      targetX = meVisual.x;
      targetY = meVisual.y - 95;
      const aimDX = Math.max(-165, Math.min(165, (aimWorld.x - meVisual.x) * 0.16));
      const aimDY = Math.max(-95, Math.min(95, (aimWorld.y - (meVisual.y - 80)) * 0.14));
      targetX += aimDX;
      targetY += aimDY;
      if (enemyVisual && enemyFighter?.alive) {
        const eDist = Math.hypot(enemyVisual.x - meVisual.x, enemyVisual.y - meVisual.y);
        if (eDist < 920) {
          const pull = (1 - eDist / 920) * 0.22;
          targetX = targetX * (1 - pull) + enemyVisual.x * pull;
          targetY = targetY * (1 - pull) + (enemyVisual.y - 85) * pull;
        }
      }
    }

    // Clamp camera smoothly inside arena bounds
    const minCamX = Math.min(PVP_ARENA_WIDTH * 0.5, halfViewW);
    const maxCamX = Math.max(PVP_ARENA_WIDTH * 0.5, PVP_ARENA_WIDTH - halfViewW);
    const minCamY = Math.min(PVP_ARENA_HEIGHT * 0.5, halfViewH);
    const maxCamY = Math.max(PVP_ARENA_HEIGHT * 0.5, PVP_ARENA_HEIGHT - halfViewH);
    targetX = Math.max(minCamX, Math.min(maxCamX, targetX));
    targetY = Math.max(minCamY, Math.min(maxCamY, targetY));

    if (!this.camInitialized) {
      this.camX = targetX;
      this.camY = targetY;
      this.camInitialized = true;
    } else {
      const followRate = 1 - Math.exp(-8.5 * renderDt);
      this.camX += (targetX - this.camX) * followRate;
      this.camY += (targetY - this.camY) * followRate;
    }

    const offsetX = canvasW * 0.5 - this.camX * scale;
    const offsetY = canvasH * 0.5 - this.camY * scale;

    // Store live transform for pixel-accurate mouse/touch aiming via screenToWorld()
    this.lastScale = scale;
    this.lastOffsetX = offsetX;
    this.lastOffsetY = offsetY;
    this.lastViewW = canvasW;
    this.lastViewH = canvasH;

    const themeIdx = ((snap.round - 1) % 3) + 1; // 1: Steel Foundry, 2: Storm Citadel, 3: Orbital Hangar
    ctx.fillStyle = themeIdx === 2 ? '#0b1224' : themeIdx === 3 ? '#070a14' : '#0b131b';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // ── WORLD SPACE (pixel-snapped translation for razor-sharp straight edges!) ──
    ctx.save();
    ctx.translate(Math.round(offsetX + this.shakeX * scale), Math.round(offsetY + this.shakeY * scale));
    ctx.scale(scale, scale);

    // Viewport-sliced 1:1 HD static arena blit (GPU copies ONLY visible pixels — sharper AND faster!)
    const staticBg = this.getStaticThemeCanvas(themeIdx);
    const visL = Math.max(0, Math.floor(this.camX - halfViewW - 24));
    const visT = Math.max(0, Math.floor(this.camY - halfViewH - 24));
    const visR = Math.min(PVP_ARENA_WIDTH, Math.ceil(this.camX + halfViewW + 24));
    const visB = Math.min(PVP_ARENA_HEIGHT, Math.ceil(this.camY + halfViewH + 24));
    const visW = Math.max(1, visR - visL);
    const visH = Math.max(1, visB - visT);
    ctx.drawImage(staticBg, visL, visT, visW, visH, visL, visT, visW, visH);

    // Subtle crisp atmospheric embers / rain streaks (culled to visible X range)
    ctx.save();
    if (themeIdx === 2) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const s = this.stars[i % this.stars.length];
        const rx = (s.x + timeSec * 140 + i * 73) % PVP_ARENA_WIDTH;
        if (rx < visL - 20 || rx > visR + 20) continue;
        const ry = (s.y + timeSec * 780 + i * 131) % FLOOR_Y;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 30);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = themeIdx === 1 ? 'rgba(251,146,60,0.42)' : 'rgba(186,230,253,0.34)';
      for (let i = 0; i < 16; i++) {
        const s = this.stars[(i * 2) % this.stars.length];
        const ax = (s.x + timeSec * (20 + (i % 5) * 10)) % PVP_ARENA_WIDTH;
        if (ax < visL - 10 || ax > visR + 10) continue;
        const ay = (s.y - timeSec * (themeIdx === 1 ? 26 : 8) + FLOOR_Y) % FLOOR_Y;
        ctx.beginPath();
        ctx.arc(ax, ay, 1.5 + (i % 3) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    this.drawScorches(ctx);
    this.drawDynamicProps(ctx, snap.barrels || [], themeIdx, timeSec);
    this.drawMedkits(ctx, snap, timeSec);

    if (themeIdx === 3) {
      this.drawRound3Hazards(ctx, timeSec);
    }

    // Subtle crisp aim laser sight from local fighter to reticle
    this.drawAimLaser(ctx, aimWorld.x, aimWorld.y, snap, myUid);

    // Projectile trails & dash afterimages behind fighters for crisp depth
    this.drawProjectileTrails(ctx, smoothProjectiles);
    this.drawAfterimages(ctx);

    // Draw heroes & connected Verlet ragdolls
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

    this.drawAimReticle(ctx, aimWorld.x, aimWorld.y, snap, myUid);
    ctx.restore();

    // ── SCREEN-SPACE CINEMATIC OVERLAYS ──
    // Single pre-baked vignette sprite blit (0 gradient allocations per frame!)
    ctx.drawImage(this.getVignetteCanvas(), 0, 0, canvasW, canvasH);

    // Sudden Death crimson border pulse in final 25 seconds
    if (snap.suddenDeath && snap.phase === 'ROUND_ACTIVE') {
      const edgeA = 0.22 + 0.14 * Math.sin(timeSec * 8);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${edgeA})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, canvasW - 14, canvasH - 14);
      ctx.restore();
    }

    if (this.koSpeedLines > 0.02) {
      this.drawKoSpeedLines(ctx, this.koSpeedLines);
    }

    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.restore();
    }

    // Off-screen enemy directional arrow indicator with live distance (meters)
    if (enemyFighter && enemyFighter.alive && enemyVisual && meVisual) {
      this.drawOffscreenIndicator(
        ctx,
        canvasW,
        canvasH,
        offsetX + enemyVisual.x * scale,
        offsetY + (enemyVisual.y - 78) * scale,
        Math.hypot(enemyVisual.x - meVisual.x, enemyVisual.y - meVisual.y),
        AVENGER_HEROES[enemyFighter.heroId].glowColor,
        timeSec
      );
    }

    // Sleek compact tactical minimap (shows platforms, barrels, pickups, players, camera box)
    if (snap.phase === 'ROUND_ACTIVE' || snap.phase === 'COUNTDOWN') {
      this.drawTacticalMinimap(ctx, canvasW, canvasH, snap, myUid, this.camX - halfViewW, this.camY - halfViewH, halfViewW * 2, halfViewH * 2);
    }

    ctx.restore();
  }

  private drawOffscreenIndicator(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    enemySx: number,
    enemySy: number,
    worldDist: number,
    accentHex: string,
    t: number
  ): void {
    const pad = 42;
    if (enemySx >= 10 && enemySx <= viewW - 10 && enemySy >= 10 && enemySy <= viewH - 10) return;
    const cx = viewW * 0.5;
    const cy = viewH * 0.5;
    const ang = Math.atan2(enemySy - cy, enemySx - cx);
    const ix = Math.max(pad, Math.min(viewW - pad, enemySx));
    const iy = Math.max(88, Math.min(viewH - 110, enemySy));
    const pulse = 1 + Math.sin(t * 10) * 0.1;

    ctx.save();
    ctx.translate(ix, iy);

    // Subtle dark tactical pill badge behind arrow
    ctx.fillStyle = 'rgba(10, 14, 24, 0.84)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Directional chevron arrow
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = accentHex === '#ef4444' ? '#f87171' : '#ef4444';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-7, -8);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Distance label in meters
    const meters = Math.max(1, Math.round(worldDist / 48));
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 10px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${meters}m`, 0, 25);
    ctx.restore();
  }

  private drawTacticalMinimap(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    snap: PvpSnapshot,
    myUid: string,
    camLeft: number,
    camTop: number,
    camW: number,
    camH: number
  ): void {
    const mmW = Math.min(220, Math.max(146, viewW * 0.19));
    const mmH = mmW * (PVP_ARENA_HEIGHT / PVP_ARENA_WIDTH);
    const mx = (viewW - mmW) * 0.5;
    const my = Math.max(58, viewH > 540 ? 64 : 52);
    const sx = mmW / PVP_ARENA_WIDTH;
    const sy = mmH / PVP_ARENA_HEIGHT;

    ctx.save();
    ctx.translate(mx, my);

    // Translucent smoked-glass radar frame
    ctx.fillStyle = 'rgba(7, 11, 20, 0.72)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, mmW, mmH, 6);
    ctx.fill();
    ctx.stroke();

    // Subtle grid crosshair line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mmW * 0.5, 0);
    ctx.lineTo(mmW * 0.5, mmH);
    ctx.stroke();

    // Platforms silhouette
    ctx.fillStyle = 'rgba(100, 116, 139, 0.6)';
    for (const pl of PVP_PLATFORMS) {
      ctx.fillRect(pl.x * sx, pl.y * sy, Math.max(2, pl.w * sx), Math.max(1.5, pl.h * sy));
    }

    // Active barrels (tiny amber ticks)
    ctx.fillStyle = '#f59e0b';
    for (const b of snap.barrels || []) {
      if (b.exploded) continue;
      ctx.fillRect(b.x * sx - 1.2, b.y * sy - 1.2, 2.4, 2.4);
    }

    // Active pickups (bright emerald/gold dots)
    for (const p of snap.pickups || []) {
      ctx.fillStyle = p.kind === 'overdrive' ? '#facc15' : p.kind === 'shield' ? '#38bdf8' : p.kind === 'super_charge' ? '#c084fc' : '#4ade80';
      ctx.beginPath();
      ctx.arc(p.x * sx, p.y * sy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Camera viewport box
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.max(0, camLeft * sx),
      Math.max(0, camTop * sy),
      Math.min(mmW, camW * sx),
      Math.min(mmH, camH * sy)
    );

    // Fighters
    for (const f of snap.fighters) {
      if (!f.alive) continue;
      const isMe = f.uid === myUid;
      ctx.fillStyle = isMe ? '#38bdf8' : '#ef4444';
      ctx.beginPath();
      ctx.arc(f.x * sx, (f.y - 60) * sy, isMe ? 3.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawThemeBackdrop(ctx: CanvasRenderingContext2D, themeIdx: number, t: number): void {
    const drawCrispSkyscraper = (
      x: number,
      w: number,
      h: number,
      bodyCol: string,
      glassCol: string,
      rimCol: string,
      accentCol: string,
      seed: number
    ) => {
      const top = FLOOR_Y - h;
      // Clean solid architectural mass
      ctx.fillStyle = bodyCol;
      ctx.fillRect(x, top, w, h);

      // Subtle vertical glass sheen panel on sunlit left half
      ctx.fillStyle = glassCol;
      ctx.fillRect(x + 2, top + 4, Math.floor(w * 0.42), h - 4);

      // Crisp 2px sunlit rim edge & roofline parapet
      ctx.fillStyle = rimCol;
      ctx.fillRect(x, top, w, 3);
      ctx.fillRect(x, top, 2, h);

      // Modern stepped penthouse or angled crown + radio spire
      if (seed > 0.62) {
        const pw = Math.floor(w * 0.56);
        const px = x + Math.floor((w - pw) * 0.5);
        ctx.fillStyle = bodyCol;
        ctx.fillRect(px, top - 34, pw, 34);
        ctx.fillStyle = accentCol;
        ctx.fillRect(px + 2, top - 34, pw - 4, 3);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + Math.floor(w * 0.5) - 1, top - 78, 2, 44);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + Math.floor(w * 0.5) - 2, top - 82, 4, 4);
      } else if (seed > 0.34) {
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x + w, top - 28);
        ctx.lineTo(x + w, top);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = accentCol;
        ctx.fillRect(x + 4, top - 2, w - 8, 2);
      }

      // Razor-sharp horizontal glass window ribbons (modern clean architecture!)
      for (let wy = top + 16; wy < FLOOR_Y - 40; wy += 18) {
        const floorHash = Math.abs(Math.sin(x * 0.13 + wy * 0.27));
        if (floorHash > 0.26) {
          ctx.fillStyle = floorHash > 0.84 ? accentCol : 'rgba(186, 230, 253, 0.22)';
          ctx.fillRect(x + 8, wy, w - 16, 4);
          // Crisp dark mullion dividers for realistic modern curtain wall
          ctx.fillStyle = bodyCol;
          for (let mx = x + 20; mx < x + w - 12; mx += 16) {
            ctx.fillRect(mx, wy, 3, 4);
          }
        }
      }
    };

    if (themeIdx === 1) {
      // ── THEME 1: SUNSET METRO FOUNDRY (Crystal-Clear Modern Golden-Hour Skyline) ──
      const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
      sky.addColorStop(0, '#091526');
      sky.addColorStop(0.42, '#132944');
      sky.addColorStop(0.76, '#1f3f5e');
      sky.addColorStop(1, '#4b3b31'); // clean warm sunset horizon band
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT);

      // Clean horizon sun disk glow behind distant skyline
      const sunH = ctx.createLinearGradient(0, FLOOR_Y - 260, 0, FLOOR_Y);
      sunH.addColorStop(0, 'rgba(251, 146, 60, 0)');
      sunH.addColorStop(1, 'rgba(251, 146, 60, 0.28)');
      ctx.fillStyle = sunH;
      ctx.fillRect(0, FLOOR_Y - 260, PVP_ARENA_WIDTH, 260);

      // Far crisp skyscraper layer (cool blue-slate depth separation)
      for (let bx = 0; bx < PVP_ARENA_WIDTH; bx += 118) {
        const s = Math.abs(Math.sin(bx * 0.017 + 1.2));
        const bw = 76 + Math.floor(s * 54);
        const bh = 320 + Math.floor(Math.abs(Math.cos(bx * 0.011)) * 460);
        drawCrispSkyscraper(bx, bw, bh, '#16283e', 'rgba(125,211,252,0.06)', 'rgba(148,163,184,0.3)', 'rgba(251,191,36,0.55)', s);
      }

      // Near hero skyscraper layer (sharp high-contrast modern towers + skybridges)
      for (let bx = 30; bx < PVP_ARENA_WIDTH; bx += 196) {
        const s = Math.abs(Math.cos(bx * 0.019 + 0.4));
        const bw = 96 + Math.floor(s * 52);
        const bh = 250 + Math.floor(Math.abs(Math.sin(bx * 0.013)) * 390);
        drawCrispSkyscraper(bx, bw, bh, '#0f1b2b', 'rgba(251,191,36,0.06)', 'rgba(226,232,240,0.38)', 'rgba(245,158,11,0.78)', s);
      }

      // Sleek minimal overhead steel gantry beams (sharp edges, never muddying skyline!)
      for (let gx = 240; gx < PVP_ARENA_WIDTH; gx += 640) {
        ctx.fillStyle = '#0c141e';
        ctx.fillRect(gx - 20, 0, 40, FLOOR_Y);
        ctx.fillStyle = '#2c3d52';
        ctx.fillRect(gx - 20, 0, 3, FLOOR_Y);
        ctx.fillRect(gx + 17, 0, 3, FLOOR_Y);
        ctx.strokeStyle = '#1e2d3f';
        ctx.lineWidth = 3;
        for (let gy = 0; gy < FLOOR_Y; gy += 110) {
          ctx.beginPath();
          ctx.moveTo(gx - 18, gy);
          ctx.lineTo(gx + 18, gy + 110);
          ctx.moveTo(gx + 18, gy);
          ctx.lineTo(gx - 18, gy + 110);
          ctx.stroke();
        }
        // Crisp amber architectural LED light strip
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(gx - 2, 160, 4, 96);
        ctx.fillRect(gx - 2, 480, 4, 96);
      }

      // Clean horizon steel rail behind main combat floor
      ctx.fillStyle = '#0b121b';
      ctx.fillRect(0, FLOOR_Y - 38, PVP_ARENA_WIDTH, 38);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, FLOOR_Y - 38, PVP_ARENA_WIDTH, 2);
      return;
    }

    if (themeIdx === 2) {
      // ── THEME 2: GLASS SKY CITADEL (Ultra-Crisp Modern Futuristic City) ──
      const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
      sky.addColorStop(0, '#050c1f');
      sky.addColorStop(0.45, '#0c1e40');
      sky.addColorStop(0.84, '#13305e');
      sky.addColorStop(1, '#1a4971');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT);

      // Clean subtle cobalt horizon band
      const glow = ctx.createLinearGradient(0, FLOOR_Y - 240, 0, FLOOR_Y);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0.24)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, FLOOR_Y - 240, PVP_ARENA_WIDTH, 240);

      // Crisp stars high in upper clear sky
      for (let i = 0; i < this.stars.length; i += 2) {
        const s = this.stars[i];
        if (s.y > 420) continue;
        ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(0.85, s.a + 0.15)})`;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }

      // Layer 1: Far gleaming glass supertall skyscrapers
      for (let bx = 0; bx < PVP_ARENA_WIDTH; bx += 110) {
        const s = Math.abs(Math.sin(bx * 0.021));
        const bw = 72 + Math.floor(s * 48);
        const bh = 360 + Math.floor(Math.abs(Math.cos(bx * 0.014)) * 500);
        drawCrispSkyscraper(bx, bw, bh, '#0f203d', 'rgba(56,189,248,0.12)', 'rgba(125,211,252,0.45)', 'rgba(56,189,248,0.78)', s);
      }

      // Layer 2: Sleek elevated glass skybridges linking towers
      ctx.fillStyle = '#0c1930';
      for (let sb = 160; sb < PVP_ARENA_WIDTH - 240; sb += 520) {
        const sy = 560 + ((sb * 13) % 140);
        ctx.fillRect(sb, sy, 260, 14);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sb, sy + 12, 260, 2);
        ctx.fillStyle = '#0c1930';
      }

      // Layer 3: Sharp foreground modern towers
      for (let bx = 48; bx < PVP_ARENA_WIDTH; bx += 224) {
        const s = Math.abs(Math.sin(bx * 0.015 + 2));
        const bw = 104 + Math.floor(s * 54);
        const bh = 270 + Math.floor(Math.abs(Math.cos(bx * 0.012)) * 390);
        drawCrispSkyscraper(bx, bw, bh, '#091426', 'rgba(186,230,253,0.08)', 'rgba(224,242,254,0.48)', 'rgba(34,211,238,0.9)', s);
      }

      // Sleek crisp suspension bridge pylons & razor-sharp steel cables
      const pylons = [640, 1600, 2560];
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
      ctx.lineWidth = 3;
      for (let i = 0; i < pylons.length - 1; i++) {
        ctx.beginPath();
        ctx.moveTo(pylons[i], 130);
        ctx.quadraticCurveTo((pylons[i] + pylons[i + 1]) * 0.5, 580, pylons[i + 1], 130);
        ctx.stroke();
      }
      for (const px of pylons) {
        ctx.fillStyle = '#0a1324';
        ctx.fillRect(px - 22, 74, 44, FLOOR_Y - 74);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px - 22, 74, 2, FLOOR_Y - 74);
        ctx.fillRect(px + 20, 74, 2, FLOOR_Y - 74);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(px - 4, 66, 8, 8);
      }
      return;
    }

    // ── THEME 3: ORBITAL DREADNOUGHT HANGAR (Razor-Sharp Deep Spaceport) ──
    const sky = ctx.createLinearGradient(0, 0, 0, PVP_ARENA_HEIGHT);
    sky.addColorStop(0, '#040812');
    sky.addColorStop(0.55, '#091326');
    sky.addColorStop(1, '#101d35');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT);

    // Crisp pinpoint stars
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const sz = i % 9 === 0 ? 3 : 2;
      ctx.fillStyle = i % 7 === 0
        ? `rgba(186, 230, 253, ${0.65 + Math.sin(t * 2 + i) * 0.15})`
        : `rgba(241, 245, 249, ${Math.min(0.9, s.a + 0.25)})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
    }

    // Ultra-crisp illuminated curved planet limb horizon
    ctx.save();
    ctx.beginPath();
    ctx.arc(PVP_ARENA_WIDTH * 0.5, FLOOR_Y + 980, 1480, Math.PI * 1.15, Math.PI * 1.85);
    ctx.fillStyle = '#0c1f3c';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.restore();

    // Gleaming brushed-titanium armored hangar bulkheads
    for (let rx = 200; rx < PVP_ARENA_WIDTH; rx += 560) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(rx - 32, 0, 64, FLOOR_Y);
      ctx.fillStyle = '#475569';
      ctx.fillRect(rx - 32, 0, 3, FLOOR_Y);
      ctx.fillRect(rx + 29, 0, 3, FLOOR_Y);
      // Crisp LED guide strips
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(rx - 3, 220, 6, 84);
      ctx.fillRect(rx - 3, 520, 6, 84);
      ctx.fillRect(rx - 3, 820, 6, 84);
    }
    // Armored upper ceiling beam
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, PVP_ARENA_WIDTH, 40);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 38, PVP_ARENA_WIDTH, 3);
  }

  private drawStaticPlatforms(ctx: CanvasRenderingContext2D, themeIdx: number): void {
    const drawHazardStripe = (x: number, y: number, w: number, h: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#eab308';
      for (let sx = x - h; sx < x + w + h; sx += 26) {
        ctx.beginPath();
        ctx.moveTo(sx, y + h);
        ctx.lineTo(sx + 12, y + h);
        ctx.lineTo(sx + 12 + h, y);
        ctx.lineTo(sx + h, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const drawVentStrip = (x: number, y: number, w: number, h: number, glowCol: string) => {
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = glowCol;
      const slots = Math.max(4, Math.floor((w - 14) / 14));
      for (let i = 0; i < slots; i++) {
        ctx.fillRect(x + 8 + i * 14, y + 4, 5, h - 8);
      }
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);
    };

    const edgeGlow = themeIdx === 1 ? '#f59e0b' : themeIdx === 2 ? '#38bdf8' : '#f87171';

    for (const plat of PVP_PLATFORMS) {
      ctx.save();
      if (plat.style === 'deck') {
        // ── HEAVY BRUSHED STEEL & REINFORCED CONCRETE FLOOR ──
        const g = ctx.createLinearGradient(0, plat.y, 0, PVP_ARENA_HEIGHT);
        g.addColorStop(0, themeIdx === 1 ? '#29323d' : themeIdx === 2 ? '#1e293b' : '#1b2230');
        g.addColorStop(0.28, '#141a24');
        g.addColorStop(1, '#090d14');
        ctx.fillStyle = g;
        ctx.fillRect(0, plat.y, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT - plat.y);

        // Specular wet-steel top strip
        ctx.fillStyle = themeIdx === 1 ? '#64748b' : themeIdx === 2 ? '#38bdf8' : '#475569';
        ctx.fillRect(0, plat.y, PVP_ARENA_WIDTH, 5);
        ctx.fillStyle = '#cbd5e1';
        ctx.globalAlpha = 0.25;
        ctx.fillRect(0, plat.y, PVP_ARENA_WIDTH, 2);
        ctx.globalAlpha = 1;

        // Hazard caution strip along front lip
        drawHazardStripe(0, plat.y + 8, PVP_ARENA_WIDTH, 11);

        // Armor slab vertical seams & rivets
        ctx.strokeStyle = '#070a10';
        ctx.lineWidth = 3;
        for (let px = 160; px < PVP_ARENA_WIDTH; px += 160) {
          ctx.beginPath();
          ctx.moveTo(px, plat.y + 20);
          ctx.lineTo(px, PVP_ARENA_HEIGHT);
          ctx.stroke();
        }
        ctx.fillStyle = '#334155';
        for (let rx = 24; rx < PVP_ARENA_WIDTH; rx += 80) {
          ctx.beginPath();
          ctx.arc(rx, plat.y + 34, 2.5, 0, Math.PI * 2);
          ctx.arc(rx, plat.y + 106, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle under-deck structural trusses & glowing vents
        for (let vx = 80; vx < PVP_ARENA_WIDTH - 120; vx += 280) {
          drawVentStrip(vx, plat.y + 42, 130, 26, themeIdx === 1 ? 'rgba(245,158,11,0.35)' : themeIdx === 2 ? 'rgba(56,189,248,0.45)' : 'rgba(239,68,68,0.35)');
        }
      } else if (plat.style === 'crate') {
        // ── TACTICAL RIVETED GUNMETAL ARMOR CRATE ──
        // Ground contact AO shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.fillRect(plat.x - 4, plat.y + plat.h - 4, plat.w + 8, 9);

        const cg = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.h);
        cg.addColorStop(0, themeIdx === 1 ? '#475569' : '#334155');
        cg.addColorStop(1, '#1e293b');
        ctx.fillStyle = cg;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

        // Specular top bevel
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(plat.x + 2, plat.y + 1, plat.w - 4, 3);
        // Dark armor frame border
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.strokeRect(plat.x + 1.5, plat.y + 1.5, plat.w - 3, plat.h - 3);

        // Recessed diagonal X-reinforced steel panel
        ctx.fillStyle = '#17202e';
        ctx.fillRect(plat.x + 10, plat.y + 10, plat.w - 20, plat.h - 20);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(plat.x + 12, plat.y + 12);
        ctx.lineTo(plat.x + plat.w - 12, plat.y + plat.h - 12);
        ctx.moveTo(plat.x + plat.w - 12, plat.y + 12);
        ctx.lineTo(plat.x + 12, plat.y + plat.h - 12);
        ctx.stroke();

        // Corner steel brackets & amber stencil accent
        ctx.fillStyle = edgeGlow;
        ctx.fillRect(plat.x + 8, plat.y + plat.h - 15, 22, 4);
        ctx.fillStyle = '#64748b';
        for (const [bx, by] of [[7, 7], [plat.w - 7, 7], [7, plat.h - 7], [plat.w - 7, plat.h - 7]]) {
          ctx.beginPath();
          ctx.arc(plat.x + bx, plat.y + by, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // ── SLEEK METALLIC TACTICAL BRIDGES, REACTOR WALKWAYS & CATWALKS ──
        // Soft drop shadow underneath platform
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.fillRect(plat.x + 6, plat.y + plat.h, plat.w - 12, 12);

        // Support under-girder bevel
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(plat.x + 10, plat.y + plat.h - 2);
        ctx.lineTo(plat.x + plat.w - 10, plat.y + plat.h - 2);
        ctx.lineTo(plat.x + plat.w - 22, plat.y + plat.h + 9);
        ctx.lineTo(plat.x + 22, plat.y + plat.h + 9);
        ctx.closePath();
        ctx.fill();

        // Brushed steel deck body
        const pg = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
        pg.addColorStop(0, '#475569');
        pg.addColorStop(0.25, '#273445');
        pg.addColorStop(1, '#111827');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 4);
        ctx.fill();

        // Crisp metallic edge & accent rail light
        ctx.strokeStyle = '#090e17';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = edgeGlow;
        ctx.fillRect(plat.x + 6, plat.y + 1, plat.w - 12, 3);

        // Industrial recessed vents along platform face
        const segW = 92;
        const count = Math.max(1, Math.floor((plat.w - 30) / (segW + 18)));
        const step = (plat.w - 24) / count;
        for (let i = 0; i < count; i++) {
          drawVentStrip(
            plat.x + 12 + i * step,
            plat.y + 10,
            Math.max(36, step - 14),
            Math.max(10, plat.h - 16),
            plat.style === 'reactor' ? 'rgba(56,189,248,0.55)' : themeIdx === 1 ? 'rgba(245,158,11,0.42)' : 'rgba(56,189,248,0.38)'
          );
        }
      }
      ctx.restore();
    }
  }

  private drawDynamicProps(
    ctx: CanvasRenderingContext2D,
    barrels: PvpBarrelNet[],
    themeIdx: number,
    t: number
  ): void {
    // Theme 2: Sleek Rotating Quantum Relay Beacon on right upper balcony
    if (themeIdx === 2) {
      ctx.save();
      ctx.translate(2920, 725);
      this.drawGlow(ctx, 0, 0, 72, '#38bdf8', 0.34);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-16, 48, 32, 58);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const a = t * 4.5 + i * ((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -10, 16 + i * 8, 52 + i * 10, 0, a, a + Math.PI * 0.85);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.ellipse(0, -10 + Math.sin(t * 5) * 5, 5, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Armored Tactical Jump Pads with pulsing cyan holo chevrons
    for (const pad of PVP_JUMP_PADS) {
      ctx.save();
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(pad.x, pad.y, pad.w, 16, 4);
      ctx.fill();
      ctx.stroke();

      // Recessed glowing launch strip
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(pad.x + 8, pad.y + 3, pad.w - 16, 5);
      this.drawGlow(ctx, pad.x + pad.w * 0.5, pad.y, 44, '#38bdf8', 0.25 + 0.1 * Math.sin(t * 10));

      const lift = (t * 62) % 42;
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.9 - lift / 46})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pad.x + 24, pad.y - lift);
      ctx.lineTo(pad.x + pad.w * 0.5, pad.y - 16 - lift);
      ctx.lineTo(pad.x + pad.w - 24, pad.y - lift);
      ctx.stroke();
      ctx.restore();
    }

    // Sleek Cylindrical Brushed-Steel Explosive Fuel Drums
    for (const b of barrels) {
      if (b.exploded) continue;
      ctx.save();
      ctx.translate(b.x, b.y);

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 32, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Metallic shaded cylinder body
      const bg = ctx.createLinearGradient(-22, 0, 22, 0);
      bg.addColorStop(0, '#450a0a');
      bg.addColorStop(0.28, '#991b1b');
      bg.addColorStop(0.46, '#dc2626');
      bg.addColorStop(0.7, '#7f1d1d');
      bg.addColorStop(1, '#2b0606');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(-21, -32, 42, 64, 4);
      ctx.fill();

      // Gunmetal rolled steel rim hoops
      ctx.fillStyle = '#334155';
      ctx.fillRect(-23, -33, 46, 6);
      ctx.fillRect(-23, -12, 46, 4);
      ctx.fillRect(-23, 12, 46, 4);
      ctx.fillRect(-23, 27, 46, 6);

      // Industrial hazard stencil belt & trefoil icon
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-20, -7, 40, 14);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();

      // Critical damage warning strobe
      if (b.hp <= 16) {
        this.drawGlow(ctx, 0, 0, 44, '#f97316', 0.45 + 0.35 * Math.sin(t * 24));
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + 0.5 * Math.sin(t * 24)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 36 + Math.sin(t * 16) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawRound3Hazards(ctx: CanvasRenderingContext2D, t: number): void {
    // Brushed tungsten ceiling sawblades with amber warning ring
    for (const saw of PVP_ROUND_SAWS) {
      this.drawGlow(ctx, saw.x, saw.y + 10, saw.r * 0.9, '#ef4444', 0.16);
      drawSawbladeDisc(ctx, saw.x, saw.y, saw.r, t * 8, 16, '#cbd5e1', '#64748b', '#334155', true);
    }

    // Razor steel tactical floor spike strips
    for (const sp of PVP_ROUND_SPIKES) {
      ctx.save();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sp.x, sp.y + sp.h - 9, sp.w, 9);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(sp.x, sp.y + sp.h - 4, sp.w, 3);
      const count = 7;
      const sw = sp.w / count;
      for (let i = 0; i < count; i++) {
        const sx = sp.x + i * sw;
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.moveTo(sx + 2, sp.y + sp.h - 8);
        ctx.lineTo(sx + sw * 0.5, sp.y);
        ctx.lineTo(sx + sw - 2, sp.y + sp.h - 8);
        ctx.closePath();
        ctx.fill();
        // Metallic edge highlight
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(sx + sw * 0.5, sp.y);
        ctx.lineTo(sx + sw * 0.5 - 3, sp.y + sp.h - 8);
        ctx.lineTo(sx + 2, sp.y + sp.h - 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawStarDeckFrame(ctx: CanvasRenderingContext2D): void {
    // Heavy armored blast-door side bulkheads
    ctx.save();
    for (const px of [0, PVP_ARENA_WIDTH - 48]) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px, 0, 48, PVP_ARENA_HEIGHT);
      ctx.fillStyle = '#334155';
      ctx.fillRect(px === 0 ? 38 : PVP_ARENA_WIDTH - 48, 0, 10, PVP_ARENA_HEIGHT);
      ctx.fillStyle = '#ef4444';
      ctx.globalAlpha = 0.65;
      for (let ly = 140; ly < PVP_ARENA_HEIGHT; ly += 220) {
        ctx.fillRect(px === 0 ? 41 : PVP_ARENA_WIDTH - 44, ly, 4, 48);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  private drawMedkits(ctx: CanvasRenderingContext2D, snap: PvpSnapshot, t: number): void {
    for (const p of snap.pickups) {
      const py = p.y + Math.sin(t * 4.2 + p.id) * 6;
      const pulse = 1 + Math.sin(t * 5.5) * 0.1;
      const glowHex =
        p.kind === 'overdrive'
          ? '#f59e0b'
          : p.kind === 'shield'
            ? '#38bdf8'
            : p.kind === 'super_charge'
              ? '#a855f7'
              : '#10b981';

      ctx.save();
      this.drawGlow(ctx, p.x, py, 50 * pulse, glowHex, 0.32);

      // Rotating holographic diamond containment frame
      ctx.save();
      ctx.translate(p.x, py);
      ctx.rotate(t * 0.9);
      ctx.strokeStyle = glowHex;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.strokeRect(-24 * pulse, -24 * pulse, 48 * pulse, 48 * pulse);
      ctx.restore();

      ctx.translate(p.x, py);

      if (p.kind === 'overdrive') {
        ctx.fillStyle = '#1c1917';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-22, -22, 44, 44, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = '900 18px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2X', 0, 1);
      } else if (p.kind === 'shield') {
        ctx.fillStyle = '#0c192c';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(20, -12);
        ctx.lineTo(16, 10);
        ctx.lineTo(0, 24);
        ctx.lineTo(-16, 10);
        ctx.lineTo(-20, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(10, -6);
        ctx.lineTo(8, 5);
        ctx.lineTo(0, 14);
        ctx.lineTo(-8, 5);
        ctx.lineTo(-10, -6);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'super_charge') {
        ctx.fillStyle = '#1e1036';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(3, -13);
        ctx.lineTo(-6, 1);
        ctx.lineTo(1, 1);
        ctx.lineTo(-3, 13);
        ctx.lineTo(7, -1);
        ctx.lineTo(0, -1);
        ctx.closePath();
        ctx.fill();
      } else {
        // Sleek Armored Nano-Medkit Case
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-24, -17, 48, 34, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.fillRect(-10, -23, 20, 6);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(-10, -4, 20, 8);
        ctx.fillRect(-4, -10, 8, 20);
      }
      ctx.restore();
    }
  }

  private drawCustomGun(ctx: CanvasRenderingContext2D, style: GunStyle, recoilPx: number, t: number): void {
    // ── SLEEK ANODIZED METALLIC TACTICAL WEAPONS WITH LIVE ANIMATED MOVING PARTS ──
    ctx.save();
    // Crisp recoil kickback + slight upward muzzle climb on fire!
    const kick = Math.min(18, recoilPx);
    ctx.translate(-kick, kick * 0.14);
    if (kick > 0.5) ctx.rotate(-kick * 0.011);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const drawGrip = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = '#181e28';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - 4, y + h);
      ctx.lineTo(x - 4, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      for (let gy = y + 4; gy < y + h - 2; gy += 4) {
        ctx.beginPath();
        ctx.moveTo(x - 1, gy);
        ctx.lineTo(x + w - 3, gy);
        ctx.stroke();
      }
    };

    const drawMuzzleFlashCone = (mx: number, my: number, color: string, len: number) => {
      if (kick < 1.2) return;
      const a = Math.min(1, kick / 5.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.92;
      this.drawGlow(ctx, mx + len * 0.35, my, len * 0.9, color, 0.85);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(mx, my - 5);
      ctx.lineTo(mx + len, my);
      ctx.lineTo(mx, my + 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(mx, my - 2.5);
      ctx.lineTo(mx + len * 0.65, my);
      ctx.lineTo(mx, my + 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawRailNotches = (x: number, y: number, count: number, step: number) => {
      ctx.fillStyle = '#0f172a';
      for (let i = 0; i < count; i++) {
        ctx.fillRect(x + i * step, y, Math.max(2, step * 0.52), 2.5);
      }
    };

    if (style === 'smg') {
      // Tactical Gunmetal PDW SMG — reciprocating blowback bolt slide, brass mag drum, perforated shroud, red-dot optic
      drawGrip(-9, 3, 10, 17);
      // Angled twin extended magazines with brass round strip
      ctx.save();
      ctx.translate(14, 6);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-5, 0, 11, 18);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 2, 3, 14);
      ctx.restore();
      ctx.save();
      ctx.translate(24, 6);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-4, 0, 9, 15);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, 2, 2.5, 11);
      ctx.restore();

      // Receiver upper/lower gunmetal chassis
      const mg = ctx.createLinearGradient(0, -11, 0, 9);
      mg.addColorStop(0, '#64748b');
      mg.addColorStop(0.28, '#334155');
      mg.addColorStop(1, '#0f172a');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.roundRect(-12, -9, 48, 17, 3);
      ctx.fill();
      // Crisp metallic top rail & specular edge
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-10, -10, 40, 2.5);
      drawRailNotches(-6, -12, 7, 5);
      // Live reciprocating bolt carrier animating on recoil!
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(4 - kick * 0.6, -5, 13, 5);
      // Optical reflex sight with glowing cyan reticle lens
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, -17, 14, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(15, -16, 2.5, 4);
      // Perforated heat shroud & suppressor barrel
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(36, -6, 17, 10);
      ctx.fillStyle = '#090e17';
      for (const vx of [39, 44, 49]) {
        ctx.fillRect(vx, -3.5, 2.5, 5);
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(52, -4.5, 4, 7);
      // Vent holes on side receiver
      ctx.fillStyle = '#090e17';
      for (const hx of [20, 26, 31]) {
        ctx.beginPath();
        ctx.arc(hx, -2, 1.5, 0, Math.PI * 2);
        ctx.arc(hx, 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawMuzzleFlashCone(56, -1, '#fbbf24', 32);
    } else if (style === 'pistol') {
      // Heavy Tactical Magnum Pulse Sidearm — brushed slide, carbon frame, laser sight lens, crimson core glow
      const pulse = 0.72 + Math.sin(t * 14) * 0.25;
      this.drawGlow(ctx, 43, -2, 22, '#ef4444', 0.48 * pulse);
      drawGrip(-10, 4, 11, 17);
      // Lower polymer frame & under-barrel laser module
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-12, -2, 42, 9, 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(18, 5, 16, 5);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(34, 7.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Brushed steel reciprocating slide
      const slideShift = kick * 0.75;
      const sg = ctx.createLinearGradient(0, -11, 0, 1);
      sg.addColorStop(0, '#cbd5e1');
      sg.addColorStop(0.35, '#64748b');
      sg.addColorStop(1, '#1e293b');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.roundRect(-11 - slideShift, -10, 50, 10, 2);
      ctx.fill();
      // Slide serrations & amber glowing chamber
      ctx.fillStyle = '#0f172a';
      for (const sx of [-7, -3, 1]) {
        ctx.fillRect(sx - slideShift, -8, 2, 6);
      }
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(22, -6, 12, 3);
      // Suppressor / accelerator tip
      ctx.fillStyle = '#334155';
      ctx.fillRect(38, -7, 8, 8);
      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(46, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      drawMuzzleFlashCone(47, -3, '#f87171', 28);
    } else if (style === 'plasma_cannon') {
      // Twin-Prong Titanium Plasma Emitter — live crackling electric arcs & rotating containment core
      this.drawGlow(ctx, 48, 0, 32, '#38bdf8', 0.65);
      drawGrip(-8, 6, 12, 16);
      // Anodized dark-titanium drum core
      const pg = ctx.createLinearGradient(0, -12, 0, 12);
      pg.addColorStop(0, '#475569');
      pg.addColorStop(0.5, '#1e293b');
      pg.addColorStop(1, '#090e17');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.roundRect(-12, -12, 34, 24, 5);
      ctx.fill();
      // Glowing energized cyan core ring
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(6, 0, 6.5, t * 5, t * 5 + Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(6, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      // Machined upper/lower accelerator prongs
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(20, -12);
      ctx.lineTo(54, -9);
      ctx.lineTo(58, -5);
      ctx.lineTo(22, -4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(20, 12);
      ctx.lineTo(54, 9);
      ctx.lineTo(58, 5);
      ctx.lineTo(22, 4);
      ctx.closePath();
      ctx.fill();
      // Glowing cyan rail linings
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(24, -6.5, 29, 2.2);
      ctx.fillRect(24, 4.3, 29, 2.2);
      // Animated crackling plasma arc leaping between prongs!
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.lineTo(39, Math.sin(t * 32) * 4.5);
      ctx.lineTo(50, Math.cos(t * 28) * 4.5);
      ctx.lineTo(64 + Math.sin(t * 24) * 3, Math.sin(t * 22) * 4);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawMuzzleFlashCone(58, 0, '#38bdf8', 38);
    } else if (style === 'coil_railgun') {
      // Long Electromagnetic Railgun — pulsing capacitor coils, spinning muzzle ring, glowing amber charge
      const pulse = Math.sin(t * 14) * 1.8;
      this.drawGlow(ctx, 56, 0, 30 + pulse, '#f59e0b', 0.62);
      // Skeletal tactical buttstock
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-26, -6, 22, 12);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-28, -9, 5, 18);
      // Twin magnetic coil fins glowing along barrel
      ctx.fillStyle = '#334155';
      for (const fx of [4, 13, 22, 31]) {
        ctx.fillRect(fx, -14, 5, 28);
        ctx.fillStyle = ((Math.floor(t * 14) + Math.floor(fx / 9)) % 4 === 0) ? '#38bdf8' : '#0ea5e9';
        ctx.fillRect(fx + 1, -11, 3, 22);
        ctx.fillStyle = '#334155';
      }
      // Heavy brushed-titanium split rail barrel
      const rg = ctx.createLinearGradient(0, -9, 0, 9);
      rg.addColorStop(0, '#cbd5e1');
      rg.addColorStop(0.4, '#475569');
      rg.addColorStop(1, '#0f172a');
      ctx.fillStyle = rg;
      ctx.fillRect(-4, -8, 58, 6);
      ctx.fillRect(-4, 2, 58, 6);
      // Glowing energized center accelerator gap
      ctx.fillStyle = '#fde047';
      ctx.fillRect(0, -1.8, 56, 3.6);
      // Armored optic shroud & muzzle ring
      ctx.fillStyle = '#b45309';
      ctx.fillRect(46, -12, 8, 24);
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.8)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(57, 0, 12 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      drawMuzzleFlashCone(58, 0, '#fb923c', 44);
    } else if (style === 'rocket_launcher') {
      // Military Heavy Shoulder Bazooka — olive/gunmetal tube, optical rangefinder, glowing warhead exhaust
      drawGrip(-6, 6, 11, 17);
      // Rear exhaust venturi cone
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.moveTo(-26, -12);
      ctx.lineTo(-10, -8);
      ctx.lineTo(-10, 8);
      ctx.lineTo(-26, 12);
      ctx.closePath();
      ctx.fill();
      // Main armored launch tube
      const lg = ctx.createLinearGradient(0, -11, 0, 11);
      lg.addColorStop(0, '#6b7280');
      lg.addColorStop(0.32, '#374151');
      lg.addColorStop(1, '#111827');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.roundRect(-12, -11, 58, 22, 3);
      ctx.fill();
      // Olive tactical sleeve & hazard caution bands
      ctx.fillStyle = '#4d5d40';
      ctx.fillRect(0, -11, 28, 22);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(30, -11, 4, 22);
      ctx.fillRect(37, -11, 4, 22);
      // Side optical targeting scope
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, -18, 16, 7);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(18, -17, 2.5, 5);
      // Armed high-explosive warhead tip with subtle thruster heat shimmer
      this.drawGlow(ctx, 49, 0, 18, '#f97316', 0.45 + Math.sin(t * 20) * 0.12);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(46, -8, 10, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(56, -8.5);
      ctx.lineTo(72, 0);
      ctx.lineTo(56, 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.arc(63, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      drawMuzzleFlashCone(46, 0, '#fb923c', 42);
    } else if (style === 'flamer') {
      // Heavy Industrial Thermal Incinerator — pressurized amber tank, braided fuel hose, roaring pilot flame
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(-4, 20);
      ctx.lineTo(22, 20);
      ctx.lineTo(28, 8);
      ctx.stroke();

      // Pressurized metallic fuel tank with glowing thermal window
      const tg = ctx.createLinearGradient(6, 7, 6, 22);
      tg.addColorStop(0, '#475569');
      tg.addColorStop(1, '#0f172a');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.roundRect(4, 7, 28, 15, 6);
      ctx.fill();
      const fuelPulse = 0.72 + Math.sin(t * 16) * 0.25;
      this.drawGlow(ctx, 18, 14.5, 16, '#f97316', 0.45 * fuelPulse);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(9, 11, 18, 7);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(11, 12.5, 14 * fuelPulse, 3.5);

      // Gunmetal shroud & red nozzle collar
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-14, -8, 56, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-10, -8, 48, 2.5);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(42, -9, 10, 15);
      // Perforated thermal guard
      ctx.fillStyle = '#0f172a';
      for (const vx of [14, 22, 30, 36]) {
        ctx.fillRect(vx, -5, 4, 6);
      }

      // Live roaring pilot flame cone flickering at muzzle!
      const fLen = Math.sin(t * 28) * 5;
      const fBob = Math.cos(t * 22) * 2.5;
      this.drawGlow(ctx, 64, -1.5, 28, '#fb923c', 0.78);
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(52, -7);
      ctx.quadraticCurveTo(66, -11 + fBob, 82 + fLen, -2);
      ctx.quadraticCurveTo(66, 7 - fBob, 52, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(52, -4.5);
      ctx.quadraticCurveTo(63, -6, 73 + fLen * 0.6, -2);
      ctx.quadraticCurveTo(63, 3, 52, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(57, -1.5, 6, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'bubble_gun' || style === 'mega_bubble') {
      // Pressurized Bio-Hazard Acid Injector — armored steel frame, bubbling toxic glass vat, glowing nozzle
      const isMega = style === 'mega_bubble';
      const glowPulse = 1 + Math.sin(t * 10) * 0.1;
      const sc = isMega ? 1.12 : 1;
      ctx.save();
      ctx.scale(sc, sc);
      this.drawGlow(ctx, 54, 0, (isMega ? 38 : 30) * glowPulse, '#84cc16', 0.72);
      drawGrip(-4, 6, 10, 16);
      // Armored steel frame
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-14, -12, 60, 24, 5);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-10, -12, 52, 3);
      // Pressurized glass bio-vat with animated rising bubbles!
      ctx.fillStyle = '#1a2e05';
      ctx.beginPath();
      ctx.roundRect(4, -9, 28, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#65a30d';
      ctx.beginPath();
      ctx.roundRect(5, -3, 26, 11, 3);
      ctx.fill();
      ctx.fillStyle = '#bef264';
      const by1 = -((t * 18) % 10);
      const by2 = -((t * 14 + 5) % 10);
      ctx.beginPath();
      ctx.arc(12, 4 + by1, 2.5, 0, Math.PI * 2);
      ctx.arc(22, 4 + by2, 3, 0, Math.PI * 2);
      ctx.fill();
      // Glass specular highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(7, -8, 22, 2.5);
      // Nozzle shroud
      ctx.fillStyle = '#eab308';
      ctx.fillRect(38, -13, 6, 26);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(44, -9, 8, 18);
      // Pulsing glowing toxic orb hovering at emitter
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(54, 0, (isMega ? 9 : 7) * glowPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ecfccb';
      ctx.beginPath();
      ctx.arc(52, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      drawMuzzleFlashCone(56, 0, '#a3e635', 30);
      ctx.restore();
    } else if (style === 'saw_launcher') {
      // Industrial Tungsten Rip-Saw Launcher — dark steel rail, hazard guard, high-RPM spinning blade
      drawGrip(-7, 5, 11, 16);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-12, -9, 50, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-10, -9, 44, 4);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(10, -13, 12, 26);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(13, -7, 6, 14);
      this.drawGlow(ctx, 49, 0, 22, '#38bdf8', 0.45);
      drawSawbladeDisc(ctx, 49, 0, 16, t * 26, 14, '#e2e8f0', '#64748b', '#0f172a');
      drawMuzzleFlashCone(58, 0, '#38bdf8', 24);
    } else if (style === 'mint_blaster' || style === 'cryo_cannon') {
      // Precision Tactical Pulse / Cryo Rifle — anodized white/slate shell, glowing cooling core, reflex scope
      const isCryo = style === 'cryo_cannon';
      const glowC = isCryo ? '#22d3ee' : '#38bdf8';
      this.drawGlow(ctx, 50, 0, 24, glowC, 0.56);
      drawGrip(-8, 4, 11, 16);
      const wg = ctx.createLinearGradient(0, -10, 0, 10);
      wg.addColorStop(0, '#cbd5e1');
      wg.addColorStop(0.5, '#475569');
      wg.addColorStop(1, '#1e293b');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.roundRect(-10, -9, 54, 18, 4);
      ctx.fill();
      // Glowing side cooling cell
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(10, -5, 22, 10);
      ctx.fillStyle = glowC;
      ctx.fillRect(12, -3, 18, 6);
      // Scope mount
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, -16, 18, 7);
      ctx.fillStyle = glowC;
      ctx.fillRect(20, -15, 2.5, 5);
      // Barrel tip
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(44, -6, 12, 12);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(54, -4, 3, 8);
      drawMuzzleFlashCone(57, 0, glowC, 32);
    } else if (style === 'fire_blaster') {
      // Heavy Rotary Assault Minigun — spinning multi-barrel cluster, ammo drum, molten muzzle glow
      drawGrip(-8, 4, 12, 16);
      // Lower cylindrical ammo drum
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(4, 6, 28, 15, 5);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      for (const bx of [10, 16, 22, 28]) {
        ctx.fillRect(bx, 9, 3, 9);
      }
      // Armored receiver body
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-14, -11, 38, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-10, -11, 32, 3);
      // Spinning rotary multi-barrels!
      const spin = t * 28;
      ctx.fillStyle = '#64748b';
      for (let i = 0; i < 3; i++) {
        const by = Math.sin(spin + i * 2.09) * 5;
        ctx.fillRect(24, by - 2.2, 30, 4.4);
      }
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(44, -9, 6, 18);
      // Overheated orange muzzle ring when firing
      this.drawGlow(ctx, 56, 0, 22, '#fb923c', kick > 1 ? 0.85 : 0.35);
      drawMuzzleFlashCone(56, 0, '#fb923c', 42);
    } else if (style === 'shock_hammer') {
      // Kinetic Rocket-Assisted Tactical Warhammer — reinforced titanium shaft, dual thruster vents, electric edge
      this.drawGlow(ctx, 48, 0, 28, '#38bdf8', 0.38);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-10, -4.5, 48, 9, 3);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-8, -4.5, 42, 2.5);
      // Armored tungsten hammer head
      const hg = ctx.createLinearGradient(32, -24, 58, 24);
      hg.addColorStop(0, '#64748b');
      hg.addColorStop(0.5, '#1e293b');
      hg.addColorStop(1, '#0f172a');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.roundRect(32, -24, 28, 48, 4);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Impact shock faceplates & glowing kinetic core
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(34, -24, 24, 6);
      ctx.fillRect(34, 18, 24, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(42, -8, 8, 16);
    } else if (style === 'drone_launcher') {
      // Tactical Autonomous Drone Rail Pod — boxy stealth matte chassis, pulsing amber telemetry LED
      this.drawGlow(ctx, 50, 0, 20, '#38bdf8', 0.45);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-10, -11, 56, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-8, -11, 50, 3);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(36, -15, 18, 30);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(48, -11, 3, 22);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(20, 0, 4 + Math.sin(t * 14) * 0.8, 0, Math.PI * 2);
      ctx.fill();
      drawMuzzleFlashCone(54, 0, '#38bdf8', 28);
    } else {
      // Sovereign Arc Trident — machined gold-titanium polearm with live crackling electric crown!
      const sp = 1 + Math.sin(t * 12) * 0.08;
      this.drawGlow(ctx, 58, 0, 38 * sp, '#38bdf8', 0.78);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-24, -4, 62, 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-24, -4, 62, 2.5);
      // Machined razor gold-steel trident prongs
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(36, -18);
      ctx.lineTo(68, -11);
      ctx.lineTo(48, -5);
      ctx.lineTo(76, 0);
      ctx.lineTo(48, 5);
      ctx.lineTo(68, 11);
      ctx.lineTo(36, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(48, -2);
      ctx.lineTo(75, 0);
      ctx.lineTo(48, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(41, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Electric arc crackle between outer prongs
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(66, -10);
      ctx.lineTo(58 + Math.sin(t * 36) * 4, 0);
      ctx.lineTo(66, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBrawlerHead(
    ctx: CanvasRenderingContext2D,
    heroId: AvengerHeroId,
    facing: 1 | -1,
    t: number,
    customLook?: CustomCharacterConfig
  ): void {
    const h = AVENGER_HEROES[heroId];
    ctx.save();
    ctx.scale(facing, 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (h.headStyle === 'custom_avatar') {
      const look = customLook || DEFAULT_CUSTOM_LOOK_BOY;
      const isGirl = look.gender === 'girl';
      const skin = look.skinTone;
      const skinDark = darkenHex(skin, 0.84);
      const hair = look.hairColor;
      const hairDark = darkenHex(hair, 0.72);
      const hairHi = lightenHex(hair, 0.25);
      const shirt = look.shirtColor;

      // Back hair layers (40 hairstyles: Mega Outfit Sheet + real-world drip)
      const hs = look.hairStyle;
      if (hs === 'samurai_topknot' || hs === 'manbun_beard') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.ellipse(-2, -32, 8.5, 7, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.roundRect(-9, -28, 14, 4, 2);
        ctx.fill();
        ctx.stroke();
      } else if (hs === 'dreadlocks' || hs === 'blue_dreads') {
        for (const lx of [-17, -12, 12, 17]) {
          ctx.strokeStyle = '#0a0f1c';
          ctx.lineWidth = (hs === 'blue_dreads' ? 5.2 : 4.6) + 2.4;
          ctx.beginPath();
          ctx.moveTo(lx, -18);
          ctx.lineTo(lx + (lx < 0 ? -5 : 5), hs === 'blue_dreads' ? 16 : 10);
          ctx.stroke();
          ctx.strokeStyle = hairDark;
          ctx.lineWidth = hs === 'blue_dreads' ? 5.2 : 4.6;
          ctx.stroke();
        }
      } else if (hs === 'mullet' || hs === 'wolf_fade' || hs === 'wolf_shag') {
        const tailY = hs === 'wolf_shag' ? 20 : 15;
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.moveTo(-18, -12);
        ctx.lineTo(-23, 6);
        ctx.lineTo(-14, 3);
        ctx.lineTo(-17, tailY);
        ctx.lineTo(17, tailY);
        ctx.lineTo(14, 3);
        ctx.lineTo(23, 6);
        ctx.lineTo(18, -12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (hs === 'bandana_wrap') {
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.moveTo(-16, -12);
        ctx.lineTo(-28, -2);
        ctx.lineTo(-23, 5);
        ctx.lineTo(-14, -6);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 'high_pony') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.moveTo(-14, -18);
        ctx.quadraticCurveTo(-34, -14 + Math.sin(t * 7) * 3, -25, 19 + Math.sin(t * 7) * 4);
        ctx.quadraticCurveTo(-18, 9, -14, -4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.arc(-15, -16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (hs === 'side_pony') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.moveTo(14, -16);
        ctx.quadraticCurveTo(32, -6 + Math.sin(t * 6) * 2.5, 24, 24 + Math.sin(t * 6) * 3);
        ctx.lineTo(14, 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.arc(15, -15, 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (hs === 'twin_pigtails' || hs === 'twin_tails_low') {
        const yOff = hs === 'twin_tails_low' ? 6 : 0;
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.moveTo(-14, -16 + yOff);
        ctx.quadraticCurveTo(-31, -8 + yOff + Math.sin(t * 6) * 2.5, -24, 18 + yOff);
        ctx.lineTo(-14, 10 + yOff);
        ctx.closePath();
        ctx.moveTo(14, -16 + yOff);
        ctx.quadraticCurveTo(31, -8 + yOff + Math.sin(t * 6) * 2.5, 24, 18 + yOff);
        ctx.lineTo(14, 10 + yOff);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.arc(-16, -15 + yOff, 3.6, 0, Math.PI * 2);
        ctx.arc(16, -15 + yOff, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (hs === 'long_braids') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.roundRect(-22, -8, 8, 30, 4);
        ctx.roundRect(14, -8, 8, 30, 4);
        ctx.fill();
        ctx.fillStyle = shirt;
        ctx.fillRect(-23, 14, 10, 4);
        ctx.fillRect(13, 14, 10, 4);
      } else if (hs === 'space_braids') {
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        for (const [i, by] of [-14, -2, 10].entries()) {
          const r = 6.2 - i * 0.6;
          ctx.fillStyle = hair;
          ctx.beginPath();
          ctx.arc(-19 - i * 1.4, by, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(19 + i * 1.4, by, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = shirt;
          ctx.fillRect(-23 - i * 1.4, by + 4, 8, 2.5);
          ctx.fillRect(15 + i * 1.4, by + 4, 8, 2.5);
        }
      } else if (hs === 'half_up_bun') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.roundRect(-22, -18, 44, 42, 12);
        ctx.fill();
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.arc(0, -31, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = shirt;
        ctx.fillRect(-7, -26, 14, 3);
      } else if (hs === 'messy_bun') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.arc(0, -31, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.arc(-6, -28, 5, 0, Math.PI * 2);
        ctx.arc(6, -28, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shirt;
        ctx.fillRect(-8, -26, 16, 3.2);
      } else if (hs === 'curly_afro') {
        ctx.fillStyle = hairDark;
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.5;
        for (const [cx, cy, cr] of [[-18, -14, 11], [18, -14, 11], [-21, -1, 10], [21, -1, 10], [0, -24, 13], [-12, -22, 11], [12, -22, 11]]) {
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (hs === 'double_buns') {
        ctx.fillStyle = hairDark;
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-19, -24, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(19, -24, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = hairHi;
        ctx.beginPath();
        ctx.arc(-21, -26, 3.2, 0, Math.PI * 2);
        ctx.arc(17, -26, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (hs === 'braided_crown' || hs === 'long_straight' || hs === 'side_swept') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.roundRect(-22, -20, 44, 46, 14);
        ctx.fill();
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (hs === 'wavy_bob') {
        ctx.fillStyle = hairDark;
        for (const [cx, cy, cr] of [[-19, -7, 9], [19, -7, 9], [-18, 4, 8.5], [18, 4, 8.5]]) {
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (hs === 'gothic_bangs') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.roundRect(-22, -12, 9, 30, 3);
        ctx.roundRect(13, -12, 9, 30, 3);
        ctx.fill();
      } else if (hs === 'neon_highlights') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.roundRect(-22, -12, 9, 32, 3);
        ctx.roundRect(13, -12, 9, 32, 3);
        ctx.fill();
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-19, -10);
        ctx.lineTo(-19, 18);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(19, -10);
        ctx.lineTo(19, 18);
        ctx.stroke();
      }

      // Ears & comic ink-outlined rounded-rect ragdoll face
      ctx.fillStyle = skin;
      ctx.strokeStyle = '#0a0f1c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-16, -6, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16, -6, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-16, -24, 32, 33, isGirl ? 14 : 12);
      ctx.fill();
      ctx.stroke();
      // Subtle chin shade for crispness
      ctx.fillStyle = skinDark;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(0, 4, 12, 0.2, Math.PI - 0.2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Eyes & brows
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-5.5, -7, 3.9, 0, Math.PI * 2);
      ctx.arc(7.5, -7, 3.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-4.2, -7, 2.2, 0, Math.PI * 2);
      ctx.arc(8.8, -7, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3.5, -8.2, 0.9, 0, Math.PI * 2);
      ctx.arc(9.5, -8.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hairDark;
      ctx.lineWidth = isGirl ? 1.8 : 2.5;
      ctx.beginPath();
      ctx.moveTo(-10, -13);
      ctx.lineTo(-2, -12);
      ctx.moveTo(4, -12);
      ctx.lineTo(12, -13);
      ctx.stroke();

      if (isGirl) {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-10, -1, 3, 1.8, 0, 0, Math.PI * 2);
        ctx.ellipse(11, -1, 3, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = isGirl ? '#be123c' : '#7c2d12';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(1.5, 0.5, 4.4, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Beard combos
      if (hs === 'quiff_beard') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.moveTo(-15, -1);
        ctx.quadraticCurveTo(-15, 13, 0, 14);
        ctx.quadraticCurveTo(15, 13, 15, -1);
        ctx.lineTo(11, -1);
        ctx.quadraticCurveTo(9, 8, 0, 8);
        ctx.quadraticCurveTo(-9, 8, -11, -1);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.roundRect(-8, 1, 16, 3.8, 1.8);
        ctx.fill();
      } else if (hs === 'manbun_beard') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.moveTo(-16, -2);
        ctx.quadraticCurveTo(-15, 18, 0, 21);
        ctx.quadraticCurveTo(15, 18, 16, -2);
        ctx.lineTo(11, -2);
        ctx.quadraticCurveTo(9, 8, 0, 8);
        ctx.quadraticCurveTo(-9, 8, -11, -2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.roundRect(-9, 0.5, 18, 4.2, 2);
        ctx.fill();
      }

      // Front hair
      ctx.fillStyle = hair;
      ctx.strokeStyle = '#0a0f1c';
      ctx.lineWidth = 1.6;
      if (hs === 'cyber_spiky' || hs === 'spiky_orange') {
        ctx.beginPath();
        ctx.moveTo(-18, -14);
        ctx.lineTo(-23, -27);
        ctx.lineTo(-12, -21);
        ctx.lineTo(-8, hs === 'spiky_orange' ? -40 : -36);
        ctx.lineTo(0, -24);
        ctx.lineTo(6, hs === 'spiky_orange' ? -42 : -38);
        ctx.lineTo(12, -24);
        ctx.lineTo(23, -32);
        ctx.lineTo(18, -14);
        ctx.quadraticCurveTo(0, -21, -18, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (hs === 'cyber_spiky') {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(-16, -21, 32, 6.2, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.roundRect(-13.5, -19.5, 11.5, 3.2, 1.5);
          ctx.roundRect(2, -19.5, 11.5, 3.2, 1.5);
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-12, -18.5);
          ctx.lineTo(-7, -18.5);
          ctx.moveTo(3.5, -18.5);
          ctx.lineTo(8.5, -18.5);
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-11, -34);
          ctx.lineTo(0, -26);
          ctx.lineTo(8, -36);
          ctx.stroke();
        }
      } else if (hs === 'curtain_fade') {
        ctx.fillStyle = hairDark;
        ctx.globalAlpha = 0.48;
        ctx.fillRect(-16, -20, 32, 6);
        ctx.globalAlpha = 1;
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(-18, -10);
        ctx.quadraticCurveTo(-20, -32, 0, -22);
        ctx.quadraticCurveTo(20, -32, 18, -10);
        ctx.quadraticCurveTo(8, -19, 0, -13);
        ctx.quadraticCurveTo(-8, -19, -18, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (hs === 'slick_back') {
        ctx.fillStyle = hairDark;
        ctx.globalAlpha = 0.48;
        ctx.fillRect(-16, -20, 32, 6);
        ctx.globalAlpha = 1;
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(-17, -16);
        ctx.quadraticCurveTo(-18, -33, 0, -32);
        ctx.quadraticCurveTo(18, -33, 17, -16);
        ctx.quadraticCurveTo(0, -23, -17, -16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = hairHi;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-9, -26);
        ctx.quadraticCurveTo(0, -30, 9, -26);
        ctx.stroke();
      } else if (hs === 'cornrows') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.arc(0, -17, 17, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = hair;
        ctx.lineWidth = 2.8;
        for (const rx of [-11, -5.5, 0, 5.5, 11]) {
          ctx.beginPath();
          ctx.moveTo(rx, -29 + Math.abs(rx) * 0.35);
          ctx.lineTo(rx, -17);
          ctx.stroke();
        }
      } else if (hs === 'wolf_fade' || hs === 'wolf_shag') {
        ctx.beginPath();
        ctx.moveTo(-19, -9);
        ctx.lineTo(-22, -23);
        ctx.lineTo(-12, -22);
        ctx.lineTo(-7, -33);
        ctx.lineTo(0, -24);
        ctx.lineTo(7, -34);
        ctx.lineTo(13, -22);
        ctx.lineTo(22, -22);
        ctx.lineTo(19, -9);
        ctx.lineTo(11, -15);
        ctx.lineTo(4, -9);
        ctx.lineTo(0, -16);
        ctx.lineTo(-5, -9);
        ctx.lineTo(-12, -15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (hs === 'mohawk_punk') {
        ctx.fillStyle = hairDark;
        ctx.globalAlpha = 0.4;
        ctx.fillRect(-16, -20, 32, 6);
        ctx.globalAlpha = 1;
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(-8, -18);
        ctx.lineTo(-9, -34);
        ctx.lineTo(-2, -29);
        ctx.lineTo(2, -41);
        ctx.lineTo(7, -29);
        ctx.lineTo(11, -35);
        ctx.lineTo(9, -18);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 'undercut' || hs === 'quiff_beard') {
        ctx.fillStyle = hairDark;
        ctx.fillRect(-16, -20, 32, 6);
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(-18, -15);
        ctx.quadraticCurveTo(-18, -35, 10, -31);
        ctx.quadraticCurveTo(23, -24, 19, -13);
        ctx.quadraticCurveTo(8, -21, -18, -15);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 'afro_fade') {
        ctx.fillStyle = hairDark;
        ctx.fillRect(-16, -20, 32, 6);
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.arc(0, -19, 18.5, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 'beanie') {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(0, -17, 17.5, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.roundRect(-18.5, -21, 37, 8, 3.5);
        ctx.fill();
      } else if (hs === 'bandana_wrap') {
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(0, -16, 17.5, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-17.5, -20, 35, 5.5);
      } else if (hs === 'messy_shaggy' || hs === 'mullet') {
        ctx.beginPath();
        ctx.moveTo(-18, -10);
        ctx.quadraticCurveTo(-19, -31, 0, -30);
        ctx.quadraticCurveTo(19, -31, 18, -10);
        ctx.lineTo(13, -10);
        ctx.lineTo(9, -19);
        ctx.lineTo(2, -12);
        ctx.lineTo(-4, -20);
        ctx.lineTo(-10, -11);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 'buzz_cut') {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.arc(0, -17, 16.5, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.arc(0, -20, 14, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 'side_part') {
        ctx.beginPath();
        ctx.moveTo(-18, -13);
        ctx.quadraticCurveTo(-18, -33, 10, -30);
        ctx.quadraticCurveTo(23, -25, 20, -10);
        ctx.quadraticCurveTo(8, -21, -18, -13);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 'bow_bob' || hs === 'bob_cut' || hs === 'gothic_bangs') {
        ctx.beginPath();
        ctx.moveTo(-19, 6);
        ctx.quadraticCurveTo(-22, -30, 0, -30);
        ctx.quadraticCurveTo(22, -30, 19, 6);
        ctx.lineTo(13, 6);
        ctx.quadraticCurveTo(14, -17, 0, -17);
        ctx.quadraticCurveTo(-14, -17, -13, 6);
        ctx.closePath();
        ctx.fill();
        if (hs === 'bow_bob') {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(-13, -32);
          ctx.lineTo(-12, -19);
          ctx.closePath();
          ctx.moveTo(0, -24);
          ctx.lineTo(13, -32);
          ctx.lineTo(12, -19);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(0, -24, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (hs === 'pixie') {
        ctx.beginPath();
        ctx.moveTo(-18, -4);
        ctx.quadraticCurveTo(-20, -32, 16, -26);
        ctx.quadraticCurveTo(22, -14, 15, -6);
        ctx.quadraticCurveTo(6, -18, -18, -4);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 'braided_crown') {
        ctx.beginPath();
        ctx.arc(0, -16, 17.5, Math.PI * 0.92, Math.PI * 2.08);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hairHi;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, -17, 15.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else if (hs === 'neon_highlights') {
        ctx.beginPath();
        ctx.arc(0, -16, 18, Math.PI * 0.9, Math.PI * 2.1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-12, -24);
        ctx.lineTo(-15, -13);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(12, -24);
        ctx.lineTo(15, -13);
        ctx.stroke();
      } else if (hs === 'side_swept') {
        ctx.beginPath();
        ctx.moveTo(-18, -4);
        ctx.quadraticCurveTo(-22, -32, 4, -30);
        ctx.quadraticCurveTo(22, -26, 19, -4);
        ctx.quadraticCurveTo(6, -16, -10, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, -16, 17.5, Math.PI * 0.92, Math.PI * 2.08);
        ctx.quadraticCurveTo(0, -21, -17, -13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (h.headStyle === 'tide_king') {
      // EXACT COLLECT ALL HEROES #1: Long dark-brown flowing hair + thick full beard + muscular tan brow + dark eyes!
      ctx.fillStyle = '#4a2511';
      ctx.beginPath();
      ctx.roundRect(-22, -26, 44, 48, 18);
      ctx.fill();
      // Flowing side locks
      ctx.fillStyle = '#3b1c0b';
      ctx.beginPath();
      ctx.ellipse(-18, 4 + Math.sin(t * 6) * 1.5, 8, 22, 0.14, 0, Math.PI * 2);
      ctx.ellipse(18, 4 - Math.sin(t * 6) * 1.5, 8, 20, -0.14, 0, Math.PI * 2);
      ctx.fill();
      // Tan face oval
      ctx.fillStyle = '#eab676';
      ctx.beginPath();
      ctx.roundRect(-14, -22, 28, 30, 12);
      ctx.fill();
      // Full dark beard & mustache framing jaw
      ctx.fillStyle = '#4a2511';
      ctx.beginPath();
      ctx.moveTo(-15, -2);
      ctx.quadraticCurveTo(0, 26, 15, -2);
      ctx.lineTo(15, 10);
      ctx.quadraticCurveTo(0, 28, -15, 10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-11, -3, 22, 7, 3.5);
      ctx.fill();
      // Swept top hair cap
      ctx.fillStyle = '#5c2e14';
      ctx.beginPath();
      ctx.arc(0, -17, 17, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
      // Thick stern brows + dark eyes + tiny determined mouth line
      ctx.fillStyle = '#2d1407';
      ctx.fillRect(-10, -15, 9, 3.2);
      ctx.fillRect(3, -15, 9, 3.2);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-4, -9, 2.7, 0, Math.PI * 2);
      ctx.arc(7, -9, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(-5, -10, 1, 0, Math.PI * 2);
      ctx.arc(6, -10, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f3d1ad';
      ctx.fillRect(-4, 2, 8, 2.6);
    } else if (h.headStyle === 'ember_queen') {
      // EXACT COLLECT ALL HEROES #2: Long wavy silver-white braided hair + blush cheeks + sweet smile!
      const sway = Math.sin(t * 6) * 2.5;
      // Back silver-white braid cascades
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(-18, -2 + sway, 10, 22, 0.22, 0, Math.PI * 2);
      ctx.ellipse(-12, 8 + sway * 1.2, 7, 14, 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      for (const by of [-4, 4, 12]) {
        ctx.beginPath();
        ctx.arc(-18, by + sway, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Fair face circle
      ctx.fillStyle = '#f8d2b8';
      ctx.beginPath();
      ctx.arc(0, -10, 18.5, 0, Math.PI * 2);
      ctx.fill();
      // Wavy silver-white crown & swept side bang
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(0, -16, 19.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(-11, -18, 9, 6, -0.35, 0, Math.PI * 2);
      ctx.fill();
      // Rosy blush cheeks + dot eyes + pink smile
      ctx.fillStyle = 'rgba(244, 63, 94, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-2, -3, 4.2, 2.3, 0, 0, Math.PI * 2);
      ctx.ellipse(14, -3, 3.6, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(2, -8, 2.8, 0, Math.PI * 2);
      ctx.arc(11.5, -8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(1.2, -9, 1, 0, Math.PI * 2);
      ctx.arc(10.8, -9, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(7, -1, 4.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else if (h.headStyle === 'crimson_mask') {
      // EXACT COLLECT ALL HEROES #3: Crimson Mask with fluttering knot tails, black teardrop eye patches & sharp angled white eyes!
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(-32, -31 + Math.sin(t * 9) * 3);
      ctx.lineTo(-26, -17 + Math.sin(t * 9) * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(-14, -15);
      ctx.lineTo(-29, -9 + Math.cos(t * 9) * 3);
      ctx.lineTo(-24, -22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(-19, -29, 38, 39, 13);
      ctx.fill();
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.roundRect(-17, -27, 10, 32, 6);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(-2, -11, 7.5, 11, -0.06, 0, Math.PI * 2);
      ctx.ellipse(12, -11, 6.8, 10.2, 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-6, -14);
      ctx.lineTo(3, -10);
      ctx.lineTo(-4, -7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -14);
      ctx.lineTo(7, -10);
      ctx.lineTo(14, -7);
      ctx.closePath();
      ctx.fill();
    } else if (h.headStyle === 'jester_twins') {
      // EXACT COLLECT ALL HEROES #4: Blonde twin pigtails (RED tie/tip on left, SKY-BLUE tie/tip on right), black domino mask w/ white eyes & cheeky smirk!
      const sw = Math.sin(t * 8) * 2.5;
      // Left pigtail (blonde -> coral-red tip)
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(-24, -8 + sw, 7.5, 18, 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(-28, 3 + sw * 1.1, 6.5, 10, 0.38, 0, Math.PI * 2);
      ctx.fill();
      // Right pigtail (blonde -> sky-blue tip)
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(24, -8 - sw, 7.5, 18, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.ellipse(28, 3 - sw * 1.1, 6.5, 10, -0.38, 0, Math.PI * 2);
      ctx.fill();
      // Hair tie bands
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(-18, -22, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(18, -22, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Fair face + blonde crown
      ctx.fillStyle = '#fbd5b8';
      ctx.beginPath();
      ctx.arc(0, -10, 18.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -16, 19.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      // Black domino mask
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-14, -15, 29, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-3, -9, 4, 3.2, 0, 0, Math.PI * 2);
      ctx.ellipse(10, -9, 3.8, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-2, -9, 1.7, 0, Math.PI * 2);
      ctx.arc(10.8, -9, 1.7, 0, Math.PI * 2);
      ctx.fill();
      // Cheeky red smirk
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(4, 1, 5.5, 0.05, Math.PI * 0.85);
      ctx.stroke();
    } else {
      // EXACT COLLECT ALL HEROES #5: REX-9 Pickle-Rat — tall elongated lime head, grey rat hat + nose dot + X mark + pink inner ears, cyan angry brows, stacked white oval eyes, buck-tooth grin!
      ctx.fillStyle = '#7ed932';
      ctx.beginPath();
      ctx.roundRect(-15, -36, 30, 48, 15);
      ctx.fill();
      ctx.fillStyle = '#a3f054';
      ctx.beginPath();
      ctx.roundRect(-13, -34, 10, 42, 6);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(-18, -33, 10.5, 0, Math.PI * 2);
      ctx.arc(18, -33, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.arc(-18, -33, 5.8, 0, Math.PI * 2);
      ctx.arc(18, -33, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-21, -27);
      ctx.lineTo(0, -55);
      ctx.lineTo(21, -27);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(-22, -30, 44, 6, 3);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, -53, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, -40);
      ctx.lineTo(4, -32);
      ctx.moveTo(4, -40);
      ctx.lineTo(-4, -32);
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.save();
      ctx.translate(-1, -23);
      ctx.rotate(0.24);
      ctx.beginPath();
      ctx.roundRect(-7, -2, 13, 3.8, 1.9);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(10, -23);
      ctx.rotate(-0.24);
      ctx.beginPath();
      ctx.roundRect(-6, -2, 12, 3.8, 1.9);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-1, -13, 5.5, 6.8, 0, 0, Math.PI * 2);
      ctx.ellipse(10, -13, 5.2, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(1, -13, 2.5, 0, Math.PI * 2);
      ctx.arc(11.5, -13, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-6, -2, 22, 8.5, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -1, 4, 4);
      ctx.fillRect(2, -1, 4, 4);
      ctx.fillRect(7, -1, 4, 4);
      ctx.fillRect(12, -1, 3, 4);
    }
    ctx.restore();
  }

  private getGunGripStyle(style: GunStyle): 'dual_smg' | 'heavy_underslung' | 'shoulder_launcher' | 'overhead_slam' | 'staff_vertical' | 'two_hand_rail' {
    if (style === 'smg' || style === 'mint_blaster' || style === 'pistol') return 'dual_smg';
    if (style === 'fire_blaster' || style === 'bubble_gun' || style === 'mega_bubble' || style === 'flamer') return 'heavy_underslung';
    if (style === 'rocket_launcher') return 'shoulder_launcher';
    if (style === 'shock_hammer') return 'overhead_slam';
    if (style === 'storm_trident') return 'staff_vertical';
    return 'two_hand_rail';
  }

  private drawEmberShoulderDragon(ctx: CanvasRenderingContext2D, t: number): void {
    // Tiny floating golden shoulder mini-dragon puffing animated orange flame!
    const bob = Math.sin(t * 9) * 3;
    ctx.save();
    ctx.translate(-24, -58 + bob);
    // Tiny wings
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-16, -12 + Math.sin(t * 22) * 4);
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();
    // Golden body & head
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0, 4, 8, 6, -0.2, 0, Math.PI * 2);
    ctx.arc(8, -4, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(4, -9);
    ctx.lineTo(2, -15);
    ctx.lineTo(8, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(10, -5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    // Animated flame puff!
    const fl = Math.sin(t * 26) * 4;
    this.drawGlow(ctx, 24, -4, 18, '#fb923c', 0.72);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(13, -6);
    ctx.quadraticCurveTo(24, -12, 34 + fl, -4);
    ctx.quadraticCurveTo(24, 3, 13, -1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(14, -5);
    ctx.lineTo(26 + fl * 0.5, -4);
    ctx.lineTo(14, -2);
    ctx.closePath();
    ctx.fill();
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
      : (f.vx / 480) * 0.16 + v.flinchAng;
    const breath = f.onGround && speedRatio < 0.1 ? Math.sin(t * 4.5 + f.x * 0.01) * 2.2 : 0;

    // Ground contact shadow
    let shadowY = FLOOR_Y;
    for (const pl of PVP_PLATFORMS) {
      if (v.x >= pl.x && v.x <= pl.x + pl.w && pl.y >= v.y - 4 && pl.y < shadowY) shadowY = pl.y;
    }
    const shScale = Math.max(0.35, 1 - Math.max(0, shadowY - v.y) / 480);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.4 * shScale})`;
    ctx.beginPath();
    ctx.ellipse(v.x, shadowY + 3, 38 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.scale(v.scaleX, v.scaleY);

    // Golden Overdrive 2X Aura!
    if (f.alive && (f.overdriveTimer ?? 0) > 0) {
      this.drawGlow(ctx, 0, -78, 96, '#facc15', 0.42 + 0.14 * Math.sin(t * 18));
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.62 + 0.28 * Math.sin(t * 20)})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, -76, 46, 74, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cyan Energy Shield Absorb Bubble!
    if (f.alive && (f.shieldHp ?? 0) > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.65 + 0.25 * Math.sin(t * 10)})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, -78, 56, 86, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Subtle golden Last Stand comeback aura when HP <= 30%
    if (f.alive && f.hp <= f.maxHp * 0.3) {
      const auraP = 0.3 + 0.16 * Math.sin(t * 14);
      this.drawGlow(ctx, 0, -78, 86, '#facc15', auraP);
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.48 + 0.25 * Math.sin(t * 14)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -4, 34, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (Math.abs(v.spinAngle) > 0.01) {
      ctx.translate(0, -78);
      ctx.rotate(v.spinAngle);
      ctx.translate(0, 78);
    }
    if (f.invulnTimer > 0 && Math.floor(t * 24) % 2 === 0) ctx.globalAlpha = 0.72;

    // Crossed twin black/white katana hilts behind CRIMSON!
    if (f.heroId === 'crimson') {
      ctx.save();
      ctx.translate(0, -96 + breath);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30, -30);
      ctx.lineTo(14, 18);
      ctx.moveTo(30, -30);
      ctx.lineTo(-14, 18);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      for (const s of [-24, -18, -12]) {
        ctx.fillRect(s - 1.5, s - 1.5, 3, 3);
        ctx.fillRect(-s - 1.5, s - 1.5, 3, 3);
      }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(-31, -31, 4.5, 0, Math.PI * 2);
      ctx.arc(31, -31, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Green-Winged Jetpack for flying/gliding fighters (REX-9, Tide King, Crimson)
    if (h.canFly || h.canGlide) {
      ctx.save();
      ctx.translate(-f.facing * 20, -88 + breath);
      ctx.scale(f.facing, 1);
      ctx.rotate(lean * 0.65);
      ctx.fillStyle = f.heroId === 'trident' ? '#38bdf8' : f.heroId === 'crimson' ? '#f97316' : '#22c55e';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-42, 18);
      ctx.lineTo(-10, 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = f.heroId === 'trident' ? '#f97316' : '#ef4444';
      ctx.beginPath();
      ctx.roundRect(-10, -18, 22, 42, 8);
      ctx.fill();
      ctx.restore();
    }

    // === VERY LONG ARTICULATED TUBULAR LEGS (hipY = -68, exact COLLECT ALL HEROES silhouette!) ===
    const isMoving = f.onGround && speedRatio > 0.08;
    const stride = isMoving ? Math.sin(v.walkPhase * Math.PI * 2) : 0;
    const liftL = isMoving ? Math.max(0, Math.cos(v.walkPhase * Math.PI * 2)) * 18 : !f.onGround ? 22 : 0;
    const liftR = isMoving ? Math.max(0, -Math.cos(v.walkPhase * Math.PI * 2)) * 18 : !f.onGround ? 12 : 0;
    const airSplay = !f.onGround ? Math.max(-28, Math.min(28, -f.vx * 0.052)) : 0;
    const airKick = !f.onGround ? Math.max(-16, Math.min(22, f.vy * 0.028)) : 0;

    const hipY = -68 + breath * 0.5;
    const isCustom = f.heroId === 'custom';
    const cLook = isCustom ? (f.customLook || DEFAULT_CUSTOM_LOOK_BOY) : undefined;
    const showBareLegs = Boolean(cLook && isBareLegPantStyle(cLook.pantStyle));
    const customPantBase = cLook
      ? cLook.pantStyle === 'robotic_legs'
        ? '#cbd5e1'
        : cLook.pantStyle === 'knight_greaves'
          ? '#94a3b8'
          : cLook.pantStyle === 'winter_pants'
            ? '#f1f5f9'
            : cLook.pantColor
      : '#1e293b';
    const legLColor = isCustom && cLook
      ? customPantBase
      : f.heroId === 'trident' ? '#65d61b' :
        f.heroId === 'ember' ? '#f0b992' :
        f.heroId === 'crimson' ? '#dc2626' :
        f.heroId === 'jester' ? '#fbd5b8' : '#ef4444';
    const legRColor = legLColor;
    const bootLColor = isCustom && cLook
      ? (showBareLegs
          ? (cLook.shoeStyle === 'golden_greaves' || cLook.shoeStyle === 'steel_boots' || cLook.shoeStyle === 'cyber_boots' || cLook.shoeStyle === 'magnetic_boots' || cLook.shoeStyle === 'mecha_greaves' || cLook.shoeStyle === 'chelsea_boots' ? darkenHex(cLook.shoeColor, 0.85) : cLook.skinTone)
          : cLook.pantStyle === 'cyber_joggers' || cLook.pantStyle === 'tech_cargo' ? darkenHex(customPantBase, 0.85) : customPantBase)
      : f.heroId === 'trident' ? '#f97316' :
        f.heroId === 'ember' ? '#78350f' :
        f.heroId === 'crimson' ? '#dc2626' :
        f.heroId === 'jester' ? '#dc2626' : '#475569';
    const bootRColor =
      f.heroId === 'jester' ? '#0284c7' : bootLColor;
    const legPin = isCustom && cLook
      ? (cLook.pantStyle === 'robotic_legs' ? '#38bdf8' : cLook.pantStyle === 'tech_cargo' ? '#2dd4bf' : darkenHex(showBareLegs ? cLook.skinTone : customPantBase, 0.78))
      : f.heroId === 'trident' ? '#2e7d0c' :
        f.heroId === 'ember' ? '#d4946a' :
        f.heroId === 'crimson' ? '#991b1b' :
        f.heroId === 'jester' ? '#334155' : '#991b1b';
    const bootStripe = isCustom && cLook
      ? (cLook.shoeStyle === 'hightop_neon' ? '#22d3ee'
          : cLook.shoeStyle === 'cyber_boots' ? '#ec4899'
          : cLook.shoeStyle === 'mecha_greaves' ? '#2dd4bf'
          : cLook.shoeStyle === 'jordan_high' ? cLook.shoeColor
          : cLook.shoeStyle === 'chunky_dad' ? '#38bdf8'
          : cLook.shoeStyle === 'chelsea_boots' ? '#334155'
          : cLook.shoeStyle === 'golden_greaves' || cLook.pantStyle === 'knight_greaves' ? '#facc15'
          : cLook.shoeStyle === 'cyber_sneakers' || cLook.shoeStyle === 'magnetic_boots' ? '#38bdf8'
          : darkenHex(cLook.shoeColor, 0.8))
      : f.heroId === 'trident' ? '#fb923c' :
        f.heroId === 'ember' ? '#f8fafc' :
        f.heroId === 'crimson' ? '#facc15' :
        f.heroId === 'jester' ? '#f8fafc' : '#facc15';
    const shoeLColor = isCustom && cLook
      ? (cLook.shoeStyle === 'golden_greaves' ? '#eab308'
          : cLook.shoeStyle === 'magnetic_boots' ? '#e2e8f0'
          : cLook.shoeStyle === 'mecha_greaves' ? '#334155'
          : cLook.shoeStyle === 'jordan_high' ? '#f8fafc'
          : cLook.shoeColor)
      : f.heroId === 'trident' ? '#ea580c' :
        f.heroId === 'ember' ? '#5c2808' :
        f.heroId === 'crimson' ? '#78350f' :
        f.heroId === 'jester' ? '#991b1b' : '#334155';
    const shoeRColor =
      f.heroId === 'jester' ? '#0369a1' : shoeLColor;

    const thighW = f.heroId === 'ember' || f.heroId === 'jester' || cLook?.gender === 'girl' ? 13 : 16.5;
    const calfW = f.heroId === 'ember' || f.heroId === 'jester' || cLook?.gender === 'girl' ? 12 : 15;

    const footLX = -11 - stride * 28 + airSplay * 1.15;
    const footLY = -6 - liftL + airKick;
    const kneeLX = (footLX - 7) * 0.5 + f.facing * (f.onGround ? 8 : 16);
    const kneeLY = (hipY + footLY) * 0.5;

    const footRX = 11 + stride * 28 + airSplay * 0.7;
    const footRY = -6 - liftR - airKick * 0.65;
    const kneeRX = (footRX + 7) * 0.5 + f.facing * (f.onGround ? 8 : 13);
    const kneeRY = (hipY + footRY) * 0.5;

    // Draw long tubular thighs & calves
    drawChunkyLimb(ctx, -8, hipY, kneeLX, kneeLY, thighW, legLColor, legPin);
    drawChunkyLimb(ctx, kneeLX, kneeLY, footLX, footLY, calfW, bootLColor, legPin, bootStripe);
    drawChunkyLimb(ctx, 8, hipY, kneeRX, kneeRY, thighW, legRColor, legPin);
    drawChunkyLimb(ctx, kneeRX, kneeRY, footRX, footRY, calfW, bootRColor, legPin, bootStripe);

    // Hero-specific fine leg details!
    if (f.heroId === 'trident') {
      // Dark green scale stripes across lime legs
      ctx.strokeStyle = 'rgba(20, 83, 45, 0.35)';
      ctx.lineWidth = 2;
      for (const [x1, y1, x2, y2] of [[-8, hipY, kneeLX, kneeLY], [8, hipY, kneeRX, kneeRY]]) {
        for (const p of [0.3, 0.55, 0.8]) {
          const sx = x1 + (x2 - x1) * p;
          const sy = y1 + (y2 - y1) * p;
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy);
          ctx.lineTo(sx + 5, sy);
          ctx.stroke();
        }
      }
    } else if (f.heroId === 'ember') {
      // Cream crisscross boot laces on brown knee-high boots
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.8;
      for (const [kx, ky, fx, fy] of [[kneeLX, kneeLY, footLX, footLY], [kneeRX, kneeRY, footRX, footRY]]) {
        for (const p of [0.25, 0.5, 0.75]) {
          const sx = kx + (fx - kx) * p;
          const sy = ky + (fy - ky) * p;
          ctx.beginPath();
          ctx.moveTo(sx - 4, sy - 3);
          ctx.lineTo(sx + 4, sy + 3);
          ctx.moveTo(sx + 4, sy - 3);
          ctx.lineTo(sx - 4, sy + 3);
          ctx.stroke();
        }
      }
    } else if (f.heroId === 'crimson') {
      // Tan thigh strap on right leg + small silver ankle dagger on left calf!
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(8 + (kneeRX - 8) * 0.45 - 8, hipY + (kneeRY - hipY) * 0.45);
      ctx.lineTo(8 + (kneeRX - 8) * 0.45 + 8, hipY + (kneeRY - hipY) * 0.45);
      ctx.stroke();
      const dx = kneeLX + (footLX - kneeLX) * 0.52;
      const dy = kneeLY + (footLY - kneeLY) * 0.52;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(dx - 11, dy - 7);
      ctx.lineTo(dx - 15, dy + 8);
      ctx.lineTo(dx - 6, dy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(dx - 12, dy - 11, 5, 6);
    } else if (f.heroId === 'jester') {
      // Criss-cross fishnet stockings on upper legs!
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 1.4;
      for (const [x1, y1, x2, y2] of [[-8, hipY, kneeLX, kneeLY], [8, hipY, kneeRX, kneeRY]]) {
        for (const p of [0.22, 0.44, 0.66, 0.85]) {
          const sx = x1 + (x2 - x1) * p;
          const sy = y1 + (y2 - y1) * p;
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy - 4);
          ctx.lineTo(sx + 5, sy + 4);
          ctx.moveTo(sx + 5, sy - 4);
          ctx.lineTo(sx - 5, sy + 4);
          ctx.stroke();
        }
      }
    }

    // Crisp ink-outlined boots & real-world sneaker silhouettes
    const drawFoot = (fx: number, fy: number, sc: string) => {
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.roundRect(fx - 10, fy - 5, 22, 11, 5);
      ctx.fill();
      if (isCustom && cLook) {
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        if (cLook.shoeStyle === 'jordan_high' || cLook.shoeStyle === 'chunky_dad') {
          ctx.fillStyle = cLook.shoeStyle === 'jordan_high' ? cLook.shoeColor : '#38bdf8';
          ctx.fillRect(fx - 7, fy - 1.5, 11, 3);
        } else if (cLook.shoeStyle === 'mecha_greaves') {
          ctx.fillStyle = '#2dd4bf';
          ctx.fillRect(fx - 6, fy - 3, 12, 2.5);
        }
      }
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(fx - 9, fy + 3, 20, cLook?.shoeStyle === 'chunky_dad' ? 4 : 3);
    };
    drawFoot(footLX, footLY, shoeLColor);
    drawFoot(footRX, footRY, shoeRColor);

    // Rotate upper body from higher waist (hipY = -68)
    ctx.save();
    ctx.translate(0, -68 + breath);
    ctx.rotate(lean);

    // Ink-outlined Torso
    const torsoBaseColor = isCustom && cLook ? cLook.shirtColor : h.primaryColor;
    const torsoHalfW = cLook?.gender === 'girl' ? 18 : 21;
    ctx.fillStyle = hitFlash > 0.25 ? '#ffffff' : torsoBaseColor;
    ctx.beginPath();
    ctx.roundRect(-torsoHalfW, -48, torsoHalfW * 2, 52, 13);
    ctx.fill();
    if (isCustom) {
      ctx.strokeStyle = '#0a0f1c';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    this.drawHeroTorsoEmblem(ctx, f.heroId, cLook);

    // Ember Queen's signature golden shoulder mini-dragon breathing fire!
    if (f.heroId === 'ember') {
      ctx.save();
      if (f.facing === -1) ctx.scale(-1, 1);
      this.drawEmberShoulderDragon(ctx, t);
      ctx.restore();
    }

    // Expressive borderless head with secondary flinch lag
    ctx.save();
    ctx.translate(0, -56);
    ctx.rotate(v.flinchAng * 0.55);
    this.drawBrawlerHead(ctx, f.heroId, f.facing, t, cLook);
    ctx.restore();

    // === UNIQUE GUN-HOLDING / GRIP STANCE PER WEAPON ===
    const activeGun: GunStyle = f.activeGunStyle || h.weapons[1][0].gunStyle;
    const grip = this.getGunGripStyle(activeGun);
    const armCol = isCustom && cLook
      ? (cLook.shirtStyle === 'archer_vest' || cLook.shirtStyle === 'tactical_vest' || cLook.shirtStyle === 'punk_vest'
          ? cLook.skinTone
          : cLook.shirtStyle === 'cyber_hoodie'
            ? '#334155'
            : cLook.shirtStyle === 'varsity_jacket' || cLook.shirtStyle === 'karate_gi'
              ? '#f8fafc'
              : cLook.shirtStyle === 'skeleton_hoodie' || cLook.shirtStyle === 'cropped_tech'
                ? '#0f172a'
                : cLook.shirtStyle === 'infernal_jacket' || cLook.shirtStyle === 'leather_biker' || cLook.shirtStyle === 'ninja_gi'
                  ? '#1e293b'
                  : cLook.shirtStyle === 'flannel_layer'
                    ? cLook.shirtColor
                    : darkenHex(cLook.shirtColor, 0.78))
      : f.heroId === 'trident' ? '#eab676' :
        f.heroId === 'ember' ? '#f0b992' :
        f.heroId === 'crimson' ? '#f6c38d' :
        f.heroId === 'jester' ? '#fbd5b8' : '#fef2f2';
    const armPin = f.heroId === 'ratmech' ? '#ef4444' : 'rgba(0,0,0,0.18)';
    const recoilPx = recoil * 13;

    if (grip === 'dual_smg') {
      // AKIMBO DUAL-WIELD: BOTH arms holding separate identical guns raised outward!
      const offAng = (f.facing === 1 ? Math.PI - 0.12 : 0.12) - v.aimAngle * 0.35 + f.facing * recoil * 0.18;
      ctx.save();
      ctx.translate(-f.facing * 12, -32);
      ctx.rotate(offAng);
      if (f.facing === 1) ctx.scale(1, -1);
      drawChunkyLimb(ctx, 0, 0, 22 - recoilPx * 0.4, 0, 11.5, armCol, armPin);
      ctx.translate(18, 0);
      ctx.scale(0.86, 0.86);
      this.drawCustomGun(ctx, activeGun, recoilPx * 0.8, t + 0.15);
      ctx.restore();

      ctx.save();
      ctx.translate(f.facing * 8, -32);
      ctx.rotate(v.aimAngle - f.facing * recoil * 0.16);
      if (f.facing === -1) ctx.scale(1, -1);
      drawChunkyLimb(ctx, 0, 0, 26 - recoilPx * 0.5, 0, 12, armCol, armPin);
      ctx.translate(22, 0);
      this.drawCustomGun(ctx, activeGun, recoilPx, t);
      ctx.restore();
    } else if (grip === 'staff_vertical') {
      // HEROIC UPRIGHT TRIDENT STANCE: glowing prongs held high, thrusts forward on fire!
      const thrust = recoil * 24;
      const tilt = recoil > 0.08 ? v.aimAngle : -f.facing * Math.PI * 0.46 + Math.sin(t * 3) * 0.04;
      // Back arm bracing hip
      drawChunkyLimb(ctx, -f.facing * 12, -32, -f.facing * 24, -14, 11, armCol, armPin);
      drawChunkyLimb(ctx, -f.facing * 24, -14, -f.facing * 16, -2, 10, armCol, armPin);
      ctx.save();
      ctx.translate(f.facing * 12, -30);
      ctx.rotate(tilt);
      if (f.facing === -1) ctx.scale(1, -1);
      drawChunkyLimb(ctx, 0, 0, 22 + thrust * 0.4, 0, 12, armCol, armPin);
      ctx.translate(16 + thrust, 0);
      this.drawCustomGun(ctx, activeGun, 0, t);
      ctx.restore();
    } else if (grip === 'overhead_slam') {
      // OVERHEAD MALLET STANCE: raised high behind head, smashes down explosively on fire!
      const slamAng = recoil > 0.08 ? v.aimAngle + f.facing * 0.35 : -f.facing * 0.95 + Math.sin(t * 4) * 0.06;
      ctx.save();
      ctx.translate(0, -40);
      ctx.rotate(slamAng);
      if (f.facing === -1) ctx.scale(1, -1);
      drawChunkyLimb(ctx, -4, 4, 24, -2, 12, armCol, armPin);
      drawChunkyLimb(ctx, 4, -4, 26, -2, 11, armCol, armPin);
      ctx.translate(18, -2);
      this.drawCustomGun(ctx, activeGun, recoilPx * 0.5, t);
      ctx.restore();
    } else if (grip === 'shoulder_launcher') {
      // OVER-THE-SHOULDER BAZOOKA STANCE!
      ctx.save();
      ctx.translate(-f.facing * 4, -44);
      ctx.rotate(v.aimAngle - f.facing * recoil * 0.2);
      if (f.facing === -1) ctx.scale(1, -1);
      drawChunkyLimb(ctx, -4, 14, 18 - recoilPx * 0.4, 6, 12, armCol, armPin);
      drawChunkyLimb(ctx, 6, 14, 30 - recoilPx * 0.4, 4, 11, armCol, armPin);
      ctx.translate(14, -4);
      this.drawCustomGun(ctx, activeGun, recoilPx, t);
      ctx.restore();
    } else if (grip === 'heavy_underslung') {
      // TWO-HANDED HIP-SLUNG HEAVY GUN (flamer, bubble_gun, mega_bubble, minigun)
      ctx.save();
      ctx.translate(0, -22);
      ctx.rotate(v.aimAngle - f.facing * recoil * 0.14);
      if (f.facing === -1) ctx.scale(1, -1);
      drawChunkyLimb(ctx, -4, -6, 16 - recoilPx * 0.4, 4, 12, armCol, armPin);
      drawChunkyLimb(ctx, 4, -6, 30 - recoilPx * 0.5, 4, 11.5, armCol, armPin);
      ctx.translate(18, 0);
      this.drawCustomGun(ctx, activeGun, recoilPx, t);
      ctx.restore();
    } else {
      // PRECISION TWO-HANDED RIFLE GRIP (coil_railgun, plasma_cannon, cryo_cannon, saw_launcher, drone_launcher)
      ctx.save();
      ctx.translate(0, -32);
      ctx.rotate(v.aimAngle - f.facing * recoil * 0.16);
      if (f.facing === -1) ctx.scale(1, -1);
      drawChunkyLimb(ctx, -4, 2, 18 - recoilPx * 0.4, 2, 12, armCol, armPin);
      drawChunkyLimb(ctx, 6, 4, 32 - recoilPx * 0.5, 2, 11, armCol, armPin);
      ctx.translate(22, 0);
      this.drawCustomGun(ctx, activeGun, recoilPx, t);
      ctx.restore();
    }

    // Striped red bands on REX-9 forearms
    if (f.heroId === 'ratmech') {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(-f.facing * 20, -40, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // torso lean

    // Glowing Cyan Spherical Energy Shield Bubble (Ember Queen)
    if (f.isGuarding) {
      ctx.save();
      ctx.translate(0, -82);
      const shieldPulse = 1 + Math.sin(t * 14) * 0.04;
      const sr = 92 * shieldPulse;
      this.drawGlow(ctx, 0, 0, sr * 1.15, '#22d3ee', 0.45);
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, sr - 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 88 * shieldPulse, 70 * shieldPulse, t * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawHeroTorsoEmblem(
    ctx: CanvasRenderingContext2D,
    heroId: AvengerHeroId,
    customLook?: CustomCharacterConfig
  ): void {
    if (heroId === 'custom') {
      const look = customLook || DEFAULT_CUSTOM_LOOK_BOY;
      const shirt = look.shirtColor;
      const shirtDark = darkenHex(shirt, 0.72);
      const shirtHi = lightenHex(shirt, 0.28);
      const hw = look.gender === 'girl' ? 18 : 21;
      const s = look.shirtStyle;
      const p = look.pantStyle;

      if (s === 'cyber_hoodie') {
        ctx.fillStyle = '#334155';
        ctx.fillRect(-hw, -48, hw * 2, 50);
        ctx.fillStyle = shirt;
        ctx.fillRect(-hw, -48, hw * 2, 18);
        ctx.strokeStyle = shirtHi;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.lineTo(0, 2);
        ctx.stroke();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-12, -47);
        ctx.lineTo(-7, -26);
        ctx.moveTo(12, -47);
        ctx.lineTo(7, -26);
        ctx.moveTo(-13, -34);
        ctx.lineTo(13, -34);
        ctx.stroke();
        ctx.fillStyle = shirtHi;
        ctx.fillRect(-3.5, -37, 7, 6);
      } else if (s === 'infernal_jacket') {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-9, -48, 18, 52);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-6, -48, 12, 52);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-9.5, -48, 2.4, 52);
        ctx.fillRect(7.1, -48, 2.4, 52);
      } else if (s === 'samurai_haori') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-8, -48, 16, 52);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-8, -48);
        ctx.lineTo(-8, 4);
        ctx.moveTo(8, -48);
        ctx.lineTo(8, 4);
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-hw - 1, -12, hw * 2 + 2, 9);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, -7.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (s === 'neon_armor') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-hw + 3, -44, (hw - 3) * 2, 17);
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.ellipse(-hw + 1, -43, 8, 5.5, 0, 0, Math.PI * 2);
        ctx.ellipse(hw - 1, -43, 8, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, -35, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (s === 'pirate_coat') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-9, -48, 18, 52);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(-12, -48, 5, 22);
        ctx.fillRect(7, -48, 5, 22);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-hw, -10, hw * 2, 7);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-4, -10, 8, 7);
      } else if (s === 'retro_track') {
        ctx.fillStyle = shirtHi;
        ctx.fillRect(-hw, -48, hw * 2, 16);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-hw, -34, hw * 2, 4.5);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-1.2, -48, 2.4, 52);
      } else if (s === 'ninja_gi' || s === 'karate_gi') {
        if (s === 'karate_gi') {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-hw, -48, hw * 2, 52);
        }
        ctx.strokeStyle = s === 'karate_gi' ? '#cbd5e1' : shirtHi;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-hw + 3, -47);
        ctx.lineTo(0, -22);
        ctx.lineTo(hw - 3, -47);
        ctx.stroke();
        ctx.fillStyle = s === 'karate_gi' ? '#0f172a' : '#dc2626';
        ctx.fillRect(-hw - 1, -11, hw * 2 + 2, 8);
      } else if (s === 'archer_vest') {
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(-8, -48, 16, 52);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-hw + 2, -46);
        ctx.lineTo(12, -2);
        ctx.stroke();
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-hw, -10, hw * 2, 6);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(-4, -10, 8, 6);
      } else if (s === 'urban_hoodie') {
        ctx.fillStyle = shirtDark;
        ctx.fillRect(-hw + 4, -20, (hw - 4) * 2, 16);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -47);
        ctx.lineTo(-6, -31);
        ctx.moveTo(6, -47);
        ctx.lineTo(6, -31);
        ctx.stroke();
      } else if (s === 'royal_plate' || s === 'golden_armor') {
        ctx.fillStyle = s === 'golden_armor' ? '#fde047' : '#e2e8f0';
        ctx.beginPath();
        ctx.roundRect(-hw + 2, -45, (hw - 2) * 2, 22, 4);
        ctx.fill();
        ctx.fillStyle = s === 'golden_armor' ? '#b45309' : '#94a3b8';
        ctx.fillRect(-hw + 4, -21, (hw - 4) * 2, 16);
        ctx.fillStyle = s === 'golden_armor' ? '#dc2626' : '#0284c7';
        ctx.beginPath();
        ctx.arc(0, -34, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(-hw + 1, -43, 8, 5.5, 0, 0, Math.PI * 2);
        ctx.ellipse(hw - 1, -43, 8, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (s === 'camo_jacket') {
        ctx.fillStyle = '#3f6212';
        ctx.beginPath();
        ctx.arc(-10, -34, 5, 0, Math.PI * 2);
        ctx.arc(9, -15, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a2e05';
        ctx.beginPath();
        ctx.arc(8, -32, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (s === 'wizard_robe') {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.lineTo(0, 26);
        ctx.stroke();
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.moveTo(-hw, -5);
        ctx.lineTo(hw, -5);
        ctx.lineTo(hw + 13, 28);
        ctx.lineTo(-hw - 13, 28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-hw - 12, 24);
        ctx.lineTo(hw + 12, 24);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-hw, -10, hw * 2, 6);
      } else if (s === 'bomber_jacket' || s === 'parka') {
        ctx.fillStyle = s === 'parka' ? '#d6d3d1' : '#fef3c7';
        ctx.fillRect(-13, -49, 26, 7);
        ctx.fillStyle = shirtDark;
        ctx.fillRect(-1.5, -42, 3, 44);
      } else if (s === 'varsity_jacket') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-hw, -6, hw * 2, 6);
        ctx.fillStyle = '#facc15';
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('V', -9, -24);
      } else if (s === 'leather_biker' || s === 'punk_vest') {
        ctx.fillStyle = '#334155';
        ctx.fillRect(-7, -48, 14, 52);
        if (s === 'punk_vest') {
          ctx.fillStyle = '#ec4899';
          ctx.fillRect(-hw + 3, -18, 7, 7);
        }
      } else if (s === 'hawaiian_shirt') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-10, -32, 4, 0, Math.PI * 2);
        ctx.arc(9, -15, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(10, -36, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (s === 'skeleton_hoodie') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-hw, -48, hw * 2, 52);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-2, -44, 4, 34);
        for (const ry of [-38, -30, -22, -14]) {
          ctx.fillRect(-11, ry, 22, 3.8);
        }
      } else if (s === 'space_suit') {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-12, -39, 24, 18);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-9, -36, 11, 7);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-hw, -10, hw * 2, 6);
      } else if (s === 'tactical_vest') {
        ctx.fillStyle = '#1a2e05';
        ctx.globalAlpha = 0.55;
        ctx.fillRect(-hw + 2, -44, (hw - 2) * 2, 40);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#334155';
        ctx.fillRect(-13, -24, 8, 12);
        ctx.fillRect(-4, -24, 8, 12);
        ctx.fillRect(5, -24, 8, 12);
      } else if (s === 'future_trench') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.lineTo(0, 4);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-hw, -10, hw * 2, 6);
      } else if (s === 'puffer_jacket') {
        // High insulated collar + glossy quilted baffles + zip
        ctx.fillStyle = shirtDark;
        ctx.fillRect(-13, -53, 26, 7);
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        for (const by of [-34, -22, -10]) {
          ctx.beginPath();
          ctx.moveTo(-hw + 2, by);
          ctx.lineTo(hw - 2, by);
          ctx.stroke();
          ctx.strokeStyle = shirtHi;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.moveTo(-hw + 4, by - 5);
          ctx.lineTo(hw - 4, by - 5);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#0a0f1c';
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-1.8, -50, 3.6, 52);
      } else if (s === 'cropped_tech') {
        // Diagonal techwear color-block + teal chest harness
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(-hw + 1, -47);
        ctx.lineTo(hw - 1, -47);
        ctx.lineTo(hw - 1, -28);
        ctx.lineTo(-hw + 1, -18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-hw + 1, -18);
        ctx.lineTo(hw - 1, -28);
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.fillRect(-hw + 2, -37, (hw - 2) * 2, 5);
        ctx.fillStyle = '#2dd4bf';
        ctx.fillRect(-5, -38, 10, 7);
      } else if (s === 'flannel_layer') {
        // Inner dark tee + tartan plaid lines
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-8, -48, 16, 52);
        ctx.strokeStyle = '#0f172a';
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, -46);
        ctx.lineTo(-14, 2);
        ctx.moveTo(14, -46);
        ctx.lineTo(14, 2);
        ctx.moveTo(-hw + 1, -34);
        ctx.lineTo(-8, -34);
        ctx.moveTo(8, -34);
        ctx.lineTo(hw - 1, -34);
        ctx.moveTo(-hw + 1, -18);
        ctx.lineTo(-8, -18);
        ctx.moveTo(8, -18);
        ctx.lineTo(hw - 1, -18);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-4, -46);
        ctx.lineTo(-4, -30);
        ctx.moveTo(4, -46);
        ctx.lineTo(4, -30);
        ctx.stroke();
      } else if (s === 'denim_shearling') {
        // Cream sherpa collar + brass buttons + twin pockets
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(-16, -49);
        ctx.lineTo(16, -49);
        ctx.lineTo(11, -38);
        ctx.lineTo(0, -43);
        ctx.lineTo(-11, -38);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shirtDark;
        ctx.fillRect(-hw + 3, -33, 10, 8);
        ctx.fillRect(hw - 13, -33, 10, 8);
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -43);
        ctx.lineTo(0, 4);
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        for (const cy of [-33, -22, -11]) {
          ctx.beginPath();
          ctx.arc(0, cy, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (s === 'street_camo') {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(-11, -33, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(10, -35, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(-8, -14, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(9, -17, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-2, -32, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-1.5, -48, 3, 52);
      } else if (s === 'desert_field') {
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(-hw + 3, -38, 10, 9);
        ctx.fillRect(hw - 13, -38, 10, 9);
        ctx.fillRect(-hw + 3, -18, 10, 10);
        ctx.fillRect(hw - 13, -18, 10, 10);
        ctx.fillStyle = '#713f12';
        ctx.fillRect(-hw, -25, hw * 2, 4.5);
        ctx.fillRect(-1.4, -48, 2.8, 52);
      }

      if (p === 'samurai_hakama') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-hw, -4, hw * 2, 7);
      } else if (p === 'pleated_skirt') {
        ctx.fillStyle = look.pantColor;
        ctx.beginPath();
        ctx.moveTo(-hw + 1, -2);
        ctx.lineTo(hw - 1, -2);
        ctx.lineTo(hw + 11, 20);
        ctx.lineTo(-hw - 11, 20);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        for (const px of [-12, -4, 4, 12]) {
          ctx.beginPath();
          ctx.moveTo(px * 0.7, -1);
          ctx.lineTo(px * 1.15, 19);
          ctx.stroke();
        }
      } else if (p === 'cyber_joggers' || p === 'cargo_pants' || p === 'tech_cargo' || p === 'parachute_pants' || p === 'denim_jeans' || p === 'shorts_leggings' || p === 'leather_pants') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-hw, -4, hw * 2, 6);
        if (p === 'denim_jeans') {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-4, -4, 8, 6);
        } else if (p === 'tech_cargo') {
          ctx.fillStyle = '#2dd4bf';
          ctx.fillRect(-4, -4, 8, 6);
        } else if (p === 'parachute_pants') {
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-3, 1);
          ctx.lineTo(-5, 9);
          ctx.moveTo(3, 1);
          ctx.lineTo(5, 9);
          ctx.stroke();
        }
      }
      return;
    }

    if (heroId === 'trident') {
      // EXACT COLLECT ALL HEROES #1: Muscular tan shirtless torso + dark chevron scale tattoos + pink seashell chest badge + orange scale pauldrons + gold belt!
      ctx.fillStyle = '#f3cba0';
      ctx.beginPath();
      ctx.roundRect(-19, -46, 12, 42, 6);
      ctx.fill();
      // Dark chevron tribal/scale tattoos
      ctx.fillStyle = '#2d1c10';
      for (const ry of [-26, -18, -10]) {
        for (const rx of [-12, -2, 8]) {
          ctx.beginPath();
          ctx.moveTo(rx - 3.5, ry);
          ctx.lineTo(rx, ry + 4.5);
          ctx.lineTo(rx + 3.5, ry);
          ctx.closePath();
          ctx.fill();
        }
      }
      // Pink seashell chest badge
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(0, -35, 6.2, Math.PI, Math.PI * 2);
      ctx.lineTo(4, -29);
      ctx.lineTo(-4, -29);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(0, -36, 3.2, Math.PI, Math.PI * 2);
      ctx.fill();
      // Layered orange scale shoulder pauldrons
      for (const sx of [-22, 22]) {
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(sx, -40, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(sx, -43, 8, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      // Orange belt with gold buckle
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-21, -5, 42, 9);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(-6, -6, 12, 11, 3);
      ctx.fill();
    } else if (heroId === 'ember') {
      // EXACT COLLECT ALL HEROES #2: Metallic sky-blue/cobalt layered fish-scale dress + ruffled shoulders + scalloped skirt!
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(-20, -48, 40, 42, 10);
      ctx.fill();
      // Ruffled sky-blue shoulder puffs
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-22, -41, 10, 0, Math.PI * 2);
      ctx.arc(22, -41, 10, 0, Math.PI * 2);
      ctx.fill();
      // Flared scalloped cobalt skirt
      ctx.fillStyle = '#0369a1';
      ctx.beginPath();
      ctx.moveTo(-18, -12);
      ctx.lineTo(18, -12);
      ctx.lineTo(30, 20);
      ctx.lineTo(-30, 20);
      ctx.closePath();
      ctx.fill();
      // Layered metallic fish-scale diamonds
      ctx.fillStyle = '#7dd3fc';
      for (const [sx, sy] of [[-8, -36], [4, -36], [-2, -26], [-10, -16], [6, -16], [-14, 0], [0, 0], [14, 0], [-7, 10], [8, 10]]) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx + 5, sy);
        ctx.lineTo(sx, sy + 5);
        ctx.lineTo(sx - 5, sy);
        ctx.closePath();
        ctx.fill();
      }
    } else if (heroId === 'crimson') {
      // EXACT COLLECT ALL HEROES #3: Sunny yellow tee + brown belt + white/tan pouches + round red/black buckle!
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.roundRect(-21, -48, 42, 41, 10);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.roundRect(-19, -46, 11, 37, 6);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-22, -10, 44, 11);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.roundRect(-21, -12, 9, 13, 2);
      ctx.roundRect(12, -12, 9, 13, 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -4.5, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-1.5, -10, 3, 11);
    } else if (heroId === 'jester') {
      // EXACT COLLECT ALL HEROES #4: Split red/sky-blue diamond bodice + white crop midriff + split flared skirt w/ swapped diamonds!
      // White exposed midriff band
      ctx.fillStyle = '#fbd5b8';
      ctx.fillRect(-16, -24, 32, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-19, -27, 38, 7);
      // Split red / sky-blue bodice halves
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(-20, -48, 20, 23, 6);
      ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.roundRect(0, -48, 20, 23, 6);
      ctx.fill();
      // Split crimson / cobalt flared mini-skirt
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-20, -10);
      ctx.lineTo(0, -10);
      ctx.lineTo(0, 18);
      ctx.lineTo(-30, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(20, -10);
      ctx.lineTo(30, 18);
      ctx.lineTo(0, 18);
      ctx.closePath();
      ctx.fill();
      // Swapped diamond patches!
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(13, -3);
      ctx.lineTo(19, 5);
      ctx.lineTo(13, 13);
      ctx.lineTo(7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-13, -3);
      ctx.lineTo(-7, 5);
      ctx.lineTo(-13, 13);
      ctx.lineTo(-19, 5);
      ctx.closePath();
      ctx.fill();
    } else {
      // EXACT COLLECT ALL HEROES #5: REX-9 Pickle-Rat lime torso + curved red skeletal rib stripes + glossy red shoulder pauldrons!
      ctx.fillStyle = '#a3f054';
      ctx.beginPath();
      ctx.roundRect(-19, -46, 12, 46, 6);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      for (let ry = -36; ry <= -12; ry += 9) {
        ctx.beginPath();
        ctx.roundRect(-15, ry, 30, 4.5, 2.2);
        ctx.fill();
      }
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-22, -40, 12, 0, Math.PI * 2);
      ctx.arc(22, -40, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(-25, -43, 4, 0, Math.PI * 2);
      ctx.arc(19, -43, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawRagdoll(ctx: CanvasRenderingContext2D, r: RagdollBody, t: number): void {
    const h = AVENGER_HEROES[r.heroId];
    const [head, neck, , hip, elbowL, handL, elbowR, handR, kneeL, footL, kneeR, footR] = r.nodes;
    const isCustom = r.heroId === 'custom';
    const cLook = isCustom ? (r.customLook || DEFAULT_CUSTOM_LOOK_BOY) : undefined;
    const limbSkin = isCustom && cLook ? cLook.skinTone : h.skinColor;
    const torsoCol = isCustom && cLook ? cLook.shirtColor : h.primaryColor;

    const isBareRagdollLeg = Boolean(cLook && isBareLegPantStyle(cLook.pantStyle));
    const ragdollPantBase = cLook
      ? cLook.pantStyle === 'robotic_legs'
        ? '#cbd5e1'
        : cLook.pantStyle === 'knight_greaves'
          ? '#94a3b8'
          : cLook.pantStyle === 'winter_pants'
            ? '#f1f5f9'
            : cLook.pantColor
      : '#1e293b';
    const legColor = isCustom && cLook
      ? ragdollPantBase
      : r.heroId === 'trident' ? '#65d61b' :
        r.heroId === 'ember' ? '#f0b992' :
        r.heroId === 'crimson' ? '#dc2626' :
        r.heroId === 'jester' ? '#fbd5b8' : '#ef4444';
    const bootLColor = isCustom && cLook
      ? (isBareRagdollLeg ? cLook.skinTone : ragdollPantBase)
      : r.heroId === 'trident' ? '#f97316' :
        r.heroId === 'ember' ? '#78350f' :
        r.heroId === 'crimson' ? '#dc2626' :
        r.heroId === 'jester' ? '#dc2626' : '#475569';
    const bootRColor = r.heroId === 'jester' ? '#0284c7' : bootLColor;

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

    if (r.weapon) {
      ctx.save();
      ctx.translate(r.weapon.x, r.weapon.y);
      ctx.rotate(r.weapon.angle);
      this.drawCustomGun(ctx, r.weapon.style, 0, t);
      ctx.restore();
    }

    drawChunkyLimb(ctx, neck.x, neck.y, elbowL.x, elbowL.y, 12, limbSkin, 'rgba(0,0,0,0.18)');
    drawChunkyLimb(ctx, elbowL.x, elbowL.y, handL.x, handL.y, 11, limbSkin, 'rgba(0,0,0,0.18)');
    drawChunkyLimb(ctx, hip.x, hip.y, kneeL.x, kneeL.y, 16, legColor, '#991b1b');
    drawChunkyLimb(ctx, kneeL.x, kneeL.y, footL.x, footL.y, 14.5, bootLColor, '#991b1b', '#facc15');

    const torsoAng = Math.atan2(neck.y - hip.y, neck.x - hip.x) + Math.PI / 2;
    ctx.save();
    ctx.translate(hip.x, hip.y);
    ctx.rotate(torsoAng);
    ctx.fillStyle = torsoCol;
    ctx.beginPath();
    ctx.roundRect(-21, -48, 42, 52, 13);
    ctx.fill();
    if (isCustom) {
      ctx.strokeStyle = '#0a0f1c';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    this.drawHeroTorsoEmblem(ctx, r.heroId, cLook);
    ctx.restore();

    drawChunkyLimb(ctx, hip.x, hip.y, kneeR.x, kneeR.y, 16, legColor, '#991b1b');
    drawChunkyLimb(ctx, kneeR.x, kneeR.y, footR.x, footR.y, 14.5, bootRColor, '#991b1b', '#facc15');
    drawChunkyLimb(ctx, neck.x, neck.y, elbowR.x, elbowR.y, 12, limbSkin, 'rgba(0,0,0,0.18)');
    drawChunkyLimb(ctx, elbowR.x, elbowR.y, handR.x, handR.y, 11, limbSkin, 'rgba(0,0,0,0.18)');

    const ragdollShoeCol = (fallback: string) =>
      isCustom && cLook
        ? (cLook.shoeStyle === 'golden_greaves' ? '#eab308'
            : cLook.shoeStyle === 'magnetic_boots' ? '#e2e8f0'
            : cLook.shoeStyle === 'mecha_greaves' ? '#334155'
            : cLook.shoeStyle === 'jordan_high' ? '#f8fafc'
            : cLook.shoeColor)
        : fallback;

    for (const [knee, foot, sc] of [[kneeL, footL, ragdollShoeCol(bootLColor)], [kneeR, footR, ragdollShoeCol(bootRColor)]] as const) {
      const ba = Math.atan2(foot.y - knee.y, foot.x - knee.x) - Math.PI / 2;
      ctx.save();
      ctx.translate(foot.x, foot.y);
      ctx.rotate(ba);
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.roundRect(-10, -5, 22, 11, 5);
      ctx.fill();
      if (isCustom) {
        ctx.strokeStyle = '#0a0f1c';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-9, 3, 20, 3);
      ctx.restore();
    }

    const headAng = Math.atan2(head.y - neck.y, head.x - neck.x) + Math.PI / 2;
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(headAng);
    this.drawBrawlerHead(ctx, r.heroId, r.facing, t, cLook);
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
      ctx.roundRect(-22, -116, 44, 54, 12);
      ctx.arc(0, -128, 19, 0, Math.PI * 2);
      ctx.roundRect(-16, -64, 12, 60, 5);
      ctx.roundRect(4, -64, 12, 60, 5);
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
    ctx.setLineDash(AIM_DASH);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.restore();
  }

  private drawKoSpeedLines(ctx: CanvasRenderingContext2D, alpha: number): void {
    const cx = this.lastViewW * 0.5;
    const cy = this.lastViewH * 0.5;
    const diag = Math.hypot(cx, cy);
    ctx.save();
    ctx.globalAlpha = alpha * 0.45;
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + alpha * 0.35;
      const rIn = diag * (0.5 + (i % 3) * 0.08);
      const rOut = diag * 1.15;
      const w = 0.018;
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
      const isSaw = p.behavior === 'ricochet_shield' || p.behavior === 'boomerang_hammer';
      ctx.strokeStyle = isSaw ? '#a5f3fc' : p.color;
      ctx.globalAlpha = isSaw ? 0.48 : 0.28;
      ctx.lineWidth = isSaw ? p.radius * 1.9 : p.radius * 1.1;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = isSaw ? 0.55 : 0.25;
      ctx.lineWidth = Math.max(3, p.radius * (isSaw ? 0.85 : 0.42));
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
      // EXACT Image 4: Pre-baked soft green aura glow + glossy overlapping lime orb cluster!
      this.drawGlow(ctx, 0, 0, p.radius * 2.2, '#84cc16', 0.78);
      ctx.fillStyle = '#65a30d';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.arc(-p.radius * 0.25, -p.radius * 0.15, p.radius * 0.65, 0, Math.PI * 2);
      ctx.arc(p.radius * 0.3, p.radius * 0.25, p.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ecfccb';
      ctx.beginPath();
      ctx.arc(-p.radius * 0.32, -p.radius * 0.35, p.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.behavior === 'rocket' || p.behavior === 'homing_missile') {
      // Sleek teal-mint missile with ROARING layered white -> yellow -> orange flame jet cone!
      ctx.rotate(ang);
      const jFlick = Math.sin(t * 42 + p.id) * 6;
      this.drawGlow(ctx, -28, 0, 38, '#f97316', 0.9);
      this.drawGlow(ctx, -20, 0, 22, '#fef08a', 0.85);
      // Outer fiery red-orange roaring tail cone
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-18, -10);
      ctx.quadraticCurveTo(-36, -13, -52 - jFlick, 0);
      ctx.quadraticCurveTo(-36, 13, -18, 10);
      ctx.closePath();
      ctx.fill();
      // Orange mid jet
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(-18, -8);
      ctx.quadraticCurveTo(-32, -9, -44 - jFlick * 0.7, 0);
      ctx.quadraticCurveTo(-32, 9, -18, 8);
      ctx.closePath();
      ctx.fill();
      // Bright yellow inner jet
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-18, -6);
      ctx.lineTo(-35 - jFlick * 0.4, 0);
      ctx.lineTo(-18, 6);
      ctx.closePath();
      ctx.fill();
      // Rocket body
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      ctx.roundRect(-20, -8.5, 28, 17, 5);
      ctx.fill();
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(-18, -7, 24, 4);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-6, -8.5, 8, 17);
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(8, -9.5);
      ctx.lineTo(27, 0);
      ctx.lineTo(8, 9.5);
      ctx.closePath();
      ctx.fill();
      // White-hot thruster core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-21, 0, 7, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.behavior === 'flame_orb') {
      this.drawGlow(ctx, 0, 0, p.radius * 2.0, '#fb923c', 0.8);
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.behavior === 'frost_orb') {
      this.drawGlow(ctx, 0, 0, p.radius * 2.1, '#22d3ee', 0.72);
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a5f3fc';
      ctx.beginPath();
      ctx.arc(-p.radius * 0.45, -p.radius * 0.3, p.radius * 0.48, 0, Math.PI * 2);
      ctx.arc(p.radius * 0.4, p.radius * 0.3, p.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      drawSpikyStar(ctx, 0, 0, 6, p.radius * 0.75, p.radius * 0.32);
    } else if (p.behavior === 'pixel_drone') {
      // EXACT Image 4: Borderless Red/White/Teal Pixel Attack Drone + golden jet flare!
      ctx.rotate(ang + Math.sin(t * 20) * 0.08);
      this.drawGlow(ctx, -p.radius * 1.2, 0, p.radius * 1.8, '#fde047', 0.7);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-p.radius, -4, p.radius * 2, 8);
      ctx.fillRect(-4, -p.radius, 8, p.radius * 2);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(0, -p.radius * 0.85);
      ctx.lineTo(p.radius * 0.85, 0);
      ctx.lineTo(0, p.radius * 0.85);
      ctx.lineTo(-p.radius * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.36, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.behavior === 'shock_orb') {
      // EXACT Image 1 & 4: Soft concentric glowing crimson pulse halo!
      this.drawGlow(ctx, 0, 0, p.radius * 2.5, '#ef4444', 0.85);
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 1.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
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
      // EXACT Image 3: Blazing crimson/red outer -> hot-pink mid -> pure white razor laser core!
      ctx.globalAlpha = a * 0.45;
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = b.width * 2.5 * a;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.globalAlpha = a;
      ctx.strokeStyle = b.color === '#22d3ee' ? '#06b6d4' : '#f43f5e';
      ctx.lineWidth = b.width * 1.15 * a;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * 0.52 * a;
      ctx.stroke();

      // Concentric glowing orange muzzle rings at firing origin!
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 4 * a;
      ctx.beginPath();
      ctx.arc(b.x1, b.y1, 22 + (1 - a) * 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5 * a;
      ctx.beginPath();
      ctx.arc(b.x1, b.y1, 13 + (1 - a) * 16, 0, Math.PI * 2);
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
        // ── CINEMATIC LAYERED EXPLOSION (Dark Smoke Billow + Amber Fire + White Core + Shock Ring + Embers) ──
        const prog = 1 - a;
        const grow = 0.85 + prog * 0.65;
        const R = p.size * grow;
        const onFloor = p.y > FLOOR_Y - p.size * 0.65;
        const ey = onFloor ? FLOOR_Y : p.y;

        // Expanding translucent shockwave ring
        ctx.globalAlpha = Math.max(0, a * 0.72);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = Math.max(1.5, 6 * a);
        ctx.beginPath();
        ctx.arc(p.x, ey, R * (1.15 + prog * 0.65), onFloor ? Math.PI : 0, Math.PI * 2);
        ctx.stroke();

        // Warm additive blast glow
        ctx.globalAlpha = Math.min(1, a * 1.15);
        this.drawGlow(ctx, p.x, ey - (onFloor ? R * 0.25 : 0), R * 1.65, '#f97316', 0.6);

        // Dark charcoal smoke plumes (gives non-cartoon cinematic volume!)
        ctx.globalAlpha = Math.min(0.88, a * 1.15);
        ctx.fillStyle = '#1f1c1b';
        for (const [ox, oy, sr] of [[-0.55, -0.35, 0.45], [0.52, -0.32, 0.48], [0, -0.68, 0.52], [-0.28, -0.52, 0.42], [0.3, -0.54, 0.4]]) {
          ctx.beginPath();
          ctx.arc(p.x + ox * R, ey + (onFloor ? Math.min(-4, oy * R) : oy * R * 0.65), sr * R, 0, Math.PI * 2);
          ctx.fill();
        }

        // Fiery crimson & amber flame tongues inside smoke
        if (a > 0.12) {
          ctx.globalAlpha = Math.min(1, a * 1.4);
          ctx.fillStyle = '#dc2626';
          for (const [ox, oy, fr] of [[-0.32, -0.22, 0.4], [0.34, -0.2, 0.38], [0, -0.44, 0.44]]) {
            ctx.beginPath();
            ctx.arc(p.x + ox * R, ey + (onFloor ? oy * R : oy * R * 0.5), fr * R * a, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#f59e0b';
          for (const [ox, oy, fr] of [[-0.22, -0.18, 0.32], [0.22, -0.16, 0.3], [0, -0.32, 0.34]]) {
            ctx.beginPath();
            ctx.arc(p.x + ox * R, ey + (onFloor ? oy * R : oy * R * 0.5), fr * R * Math.min(1, a * 1.15), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Blinding white flash core in early frames
        if (a > 0.32) {
          ctx.globalAlpha = Math.min(1, (a - 0.32) * 1.65);
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(p.x, ey - (onFloor ? R * 0.14 : 0), R * 0.44 * a, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, ey - (onFloor ? R * 0.12 : 0), R * 0.25 * a, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sharp directional ember streaks flying outward
        ctx.globalAlpha = a * 0.92;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 6; i++) {
          const sa = onFloor ? Math.PI + 0.22 + (i / 5) * (Math.PI - 0.44) : (i / 6) * Math.PI * 2 + 0.3;
          const r1 = R * (0.95 + prog * 0.55);
          const r2 = r1 + R * 0.26;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(sa) * r1, ey + Math.sin(sa) * r1);
          ctx.lineTo(p.x + Math.cos(sa) * r2, ey + Math.sin(sa) * r2);
          ctx.stroke();
        }
      } else if (p.kind === 'star_flash') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot ?? 0);
        ctx.globalAlpha = a;
        this.drawGlow(ctx, 0, 0, p.size * 1.15, '#fde047', 0.65);
        ctx.fillStyle = '#fde047';
        drawSpikyStar(ctx, 0, 0, 6, p.size, p.size * 0.28);
        ctx.fillStyle = '#ffffff';
        drawSpikyStar(ctx, 0, 0, 6, p.size * 0.52, p.size * 0.16);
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
        ctx.fillRect(-p.size * 0.7, -p.size * 0.45, p.size * 1.4, p.size * 0.9);
        ctx.strokeRect(-p.size * 0.7, -p.size * 0.45, p.size * 1.4, p.size * 0.9);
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
      ctx.lineWidth = 4;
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
    const col = me ? AVENGER_HEROES[me.heroId].glowColor : '#38bdf8';
    const spread = 13 + this.reticleBloom * 7;
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ax, ay, spread, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ax, ay, spread, 0, Math.PI * 2);
    // Crisp thin tactical crosshair ticks
    ctx.moveTo(ax - spread - 9, ay);
    ctx.lineTo(ax - 5, ay);
    ctx.moveTo(ax + 5, ay);
    ctx.lineTo(ax + spread + 9, ay);
    ctx.moveTo(ax, ay - spread - 9);
    ctx.lineTo(ax, ay - 5);
    ctx.moveTo(ax, ay + 5);
    ctx.lineTo(ax, ay + spread + 9);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ax, ay, 2, 0, Math.PI * 2);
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
