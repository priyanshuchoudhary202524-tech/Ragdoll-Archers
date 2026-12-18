import {
  AVENGER_HEROES,
  PVP_ARENA_HEIGHT,
  PVP_ARENA_WIDTH,
  PVP_JUMP_PADS,
  PVP_PLATFORMS,
  type AvengerHeroId,
} from './avengersConfig';
import type { PvpFighterNet, PvpProjectileNet, PvpSnapshot } from './pvpTypes';

export interface LocalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'ring' | 'bolt' | 'smoke';
  x2?: number;
  y2?: number;
}

export class PvpArenaRenderer {
  public particles: LocalParticle[] = [];
  public screenShake = 0;
  private processedEventIds = new Set<number>();

  public ingestSnapshotEvents(snap: PvpSnapshot): void {
    for (const ev of snap.events) {
      if (this.processedEventIds.has(ev.id)) continue;
      this.processedEventIds.add(ev.id);
      if (this.processedEventIds.size > 400) {
        const first = this.processedEventIds.values().next().value;
        if (first !== undefined) this.processedEventIds.delete(first);
      }

      if (ev.kind === 'explosion') {
        this.screenShake = Math.max(this.screenShake, 9);
        this.particles.push({
          x: ev.x,
          y: ev.y,
          vx: 0,
          vy: 0,
          life: 0.32,
          maxLife: 0.32,
          size: ev.radius,
          color: ev.color,
          kind: 'ring',
        });
        for (let i = 0; i < 18; i++) {
          const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
          const spd = 120 + Math.random() * 340;
          this.particles.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            life: 0.35 + Math.random() * 0.25,
            maxLife: 0.6,
            size: 3 + Math.random() * 4,
            color: i % 2 === 0 ? ev.color : '#fef08a',
            kind: 'spark',
          });
        }
      } else if (ev.kind === 'lightning') {
        this.screenShake = Math.max(this.screenShake, 11);
        this.particles.push({
          x: ev.x,
          y: ev.y,
          x2: ev.x2 ?? ev.x,
          y2: ev.y2 ?? ev.y,
          vx: 0,
          vy: 0,
          life: 0.28,
          maxLife: 0.28,
          size: ev.radius,
          color: ev.color,
          kind: 'bolt',
        });
        const hitY = ev.y2 ?? ev.y;
        const hitX = ev.x2 ?? ev.x;
        this.particles.push({
          x: hitX,
          y: hitY,
          vx: 0,
          vy: 0,
          life: 0.28,
          maxLife: 0.28,
          size: ev.radius * 0.7,
          color: '#60a5fa',
          kind: 'ring',
        });
        for (let i = 0; i < 14; i++) {
          const ang = -Math.PI * Math.random();
          const spd = 150 + Math.random() * 280;
          this.particles.push({
            x: hitX,
            y: hitY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.28,
            maxLife: 0.28,
            size: 3,
            color: '#bae6fd',
            kind: 'spark',
          });
        }
      } else if (ev.kind === 'thruster') {
        this.particles.push({
          x: ev.x,
          y: ev.y,
          vx: (Math.random() - 0.5) * 60,
          vy: 140 + Math.random() * 90,
          life: 0.2,
          maxLife: 0.2,
          size: 5 + Math.random() * 4,
          color: ev.color,
          kind: 'smoke',
        });
      } else if (ev.kind === 'shield_clang' || ev.kind === 'pickup' || ev.kind === 'jump_pad') {
        this.particles.push({
          x: ev.x,
          y: ev.y,
          vx: 0,
          vy: 0,
          life: 0.25,
          maxLife: 0.25,
          size: ev.radius,
          color: ev.color,
          kind: 'ring',
        });
      } else if (ev.kind === 'hit') {
        this.screenShake = Math.max(this.screenShake, 5);
        for (let i = 0; i < 8; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 90 + Math.random() * 220;
          this.particles.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.24,
            maxLife: 0.24,
            size: 3,
            color: ev.color,
            kind: 'spark',
          });
        }
      }
    }
  }

  public stepParticles(dt: number): void {
    this.screenShake = Math.max(0, this.screenShake - dt * 28);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 420 * dt;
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
    ctx.save();
    const scale = Math.min(canvasW / PVP_ARENA_WIDTH, canvasH / PVP_ARENA_HEIGHT);
    const offsetX = (canvasW - PVP_ARENA_WIDTH * scale) / 2;
    const offsetY = (canvasH - PVP_ARENA_HEIGHT * scale) / 2;

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, canvasW, canvasH);

    const shakeX = this.screenShake > 0.2 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeY = this.screenShake > 0.2 ? (Math.random() - 0.5) * this.screenShake : 0;

    ctx.translate(offsetX + shakeX * scale, offsetY + shakeY * scale);
    ctx.scale(scale, scale);

    this.drawBattlefieldBackdrop(ctx, timeSec);
    this.drawPlatformsAndPads(ctx, timeSec);
    this.drawPickups(ctx, snap, timeSec);

    for (const fighter of snap.fighters) {
      this.drawAvengerFighter(ctx, fighter, fighter.uid === myUid, timeSec);
    }

    for (const proj of snap.projectiles) {
      this.drawProjectile(ctx, proj, timeSec);
    }

    this.drawParticles(ctx);
    this.drawAimReticle(ctx, aimWorld.x, aimWorld.y, snap, myUid);

    ctx.restore();
  }

  private drawBattlefieldBackdrop(ctx: CanvasRenderingContext2D, t: number): void {
    const sky = ctx.createLinearGradient(0, 0, 0, PVP_ARENA_HEIGHT);
    sky.addColorStop(0, '#070c1a');
    sky.addColorStop(0.5, '#0f1c38');
    sky.addColorStop(1, '#182644');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PVP_ARENA_WIDTH, PVP_ARENA_HEIGHT);

    // Distant twilight city & Stark Tower silhouette
    ctx.fillStyle = '#0a1224';
    const towers = [
      [80, 540, 95, 260],
      [210, 480, 120, 320],
      [380, 570, 90, 230],
      [1150, 510, 110, 290],
      [1310, 550, 130, 250],
      [1470, 490, 100, 310],
    ];
    for (const [bx, by, bw, bh] of towers) {
      ctx.fillRect(bx, by, bw, bh);
    }

    // Iconic central Stark A-Tower spire silhouette + glowing reactor core
    ctx.fillStyle = '#0d172e';
    ctx.beginPath();
    ctx.moveTo(720, 780);
    ctx.lineTo(755, 210);
    ctx.lineTo(790, 120);
    ctx.lineTo(845, 260);
    ctx.lineTo(885, 780);
    ctx.closePath();
    ctx.fill();

    // Sweeping Helicarrier searchlights
    ctx.save();
    ctx.globalAlpha = 0.08;
    const beam1X = 320 + Math.sin(t * 0.4) * 180;
    const beam2X = 1280 + Math.cos(t * 0.35) * 180;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(320, 780);
    ctx.lineTo(beam1X - 110, 0);
    ctx.lineTo(beam1X + 110, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(1280, 780);
    ctx.lineTo(beam2X - 110, 0);
    ctx.lineTo(beam2X + 110, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Central Arc Reactor Ring in sky behind platform
    const pulse = 0.78 + Math.sin(t * 3.2) * 0.16;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.22 * pulse})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(800, 410, 145, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(186, 230, 253, ${0.14 * pulse})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(800, 410, 170, t * 0.4, t * 0.4 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Boundary energy shields (left & right edges)
    const wallGradL = ctx.createLinearGradient(0, 0, 36, 0);
    wallGradL.addColorStop(0, 'rgba(56,189,248,0.28)');
    wallGradL.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = wallGradL;
    ctx.fillRect(0, 0, 36, PVP_ARENA_HEIGHT);

    const wallGradR = ctx.createLinearGradient(PVP_ARENA_WIDTH, 0, PVP_ARENA_WIDTH - 36, 0);
    wallGradR.addColorStop(0, 'rgba(56,189,248,0.28)');
    wallGradR.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = wallGradR;
    ctx.fillRect(PVP_ARENA_WIDTH - 36, 0, 36, PVP_ARENA_HEIGHT);
  }

  private drawPlatformsAndPads(ctx: CanvasRenderingContext2D, t: number): void {
    for (const plat of PVP_PLATFORMS) {
      if (plat.style === 'deck') {
        const deckGrad = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
        deckGrad.addColorStop(0, '#273248');
        deckGrad.addColorStop(0.2, '#172033');
        deckGrad.addColorStop(1, '#0b101c');
        ctx.fillStyle = deckGrad;
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(plat.x, plat.y, plat.w, 3);

        // Deck markings
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        for (let x = plat.x + 120; x < plat.x + plat.w - 100; x += 140) {
          ctx.fillRect(x, plat.y + 18, 54, 4);
        }
      } else {
        const isReactor = plat.style === 'reactor';
        ctx.fillStyle = isReactor ? '#1e293b' : '#263042';
        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 6);
        ctx.fill();

        ctx.fillStyle = isReactor ? '#38bdf8' : '#94a3b8';
        ctx.fillRect(plat.x + 4, plat.y, plat.w - 8, 3);

        if (isReactor) {
          const glow = 0.25 + Math.sin(t * 4) * 0.1;
          ctx.fillStyle = `rgba(56, 189, 248, ${glow})`;
          ctx.fillRect(plat.x + 18, plat.y + plat.h, plat.w - 36, 7);
        }
      }
    }

    // Repulsor Jump Pads
    for (const pad of PVP_JUMP_PADS) {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.roundRect(pad.x, pad.y, pad.w, 14, 5);
      ctx.fill();

      const lift = (t * 48) % 36;
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.8 - lift / 45})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pad.x + 18, pad.y - lift);
      ctx.lineTo(pad.x + pad.w / 2, pad.y - 12 - lift);
      ctx.lineTo(pad.x + pad.w - 18, pad.y - lift);
      ctx.stroke();
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D, snap: PvpSnapshot, t: number): void {
    for (const p of snap.pickups) {
      const bob = Math.sin(t * 4.5 + p.id) * 5;
      const py = p.y + bob;
      ctx.save();
      ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
      ctx.beginPath();
      ctx.arc(p.x, py, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#10b981';
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, py, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(p.x - 6, py - 2, 12, 4);
      ctx.fillRect(p.x - 2, py - 6, 4, 12);
      ctx.restore();
    }
  }

  private drawAvengerFighter(
    ctx: CanvasRenderingContext2D,
    f: PvpFighterNet,
    isMe: boolean,
    t: number
  ): void {
    if (!f.alive) return;
    const hero = AVENGER_HEROES[f.heroId];
    ctx.save();
    ctx.translate(f.x, f.y);

    if (f.invulnTimer > 0 && Math.floor(t * 20) % 2 === 0) {
      ctx.globalAlpha = 0.72;
    }

    // Shadow on ground when near ground
    if (f.onGround) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const walkCycle = Math.abs(f.vx) > 25 && f.onGround ? Math.sin(t * 14) * 11 : 0;

    // Thor crimson cape
    if (f.heroId === 'thor') {
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(-f.facing * 4, -56);
      ctx.lineTo(-f.facing * (24 + Math.sin(t * 6) * 5), -8);
      ctx.lineTo(-f.facing * 4, -14);
      ctx.closePath();
      ctx.fill();
    }

    // Iron Man flight thrusters
    if (f.heroId === 'ironman' && f.isFlying) {
      const flame = 16 + Math.random() * 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(-6, flame);
      ctx.lineTo(-2, -4);
      ctx.moveTo(2, -4);
      ctx.lineTo(6, flame);
      ctx.lineTo(10, -4);
      ctx.fill();
    }

    // Legs
    ctx.strokeStyle = hero.primaryColor;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -26);
    ctx.lineTo(-8 - walkCycle, -3);
    ctx.moveTo(5, -26);
    ctx.lineTo(8 + walkCycle, -3);
    ctx.stroke();

    // Boots trim
    ctx.strokeStyle = hero.secondaryColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8 - walkCycle * 0.7, -10);
    ctx.lineTo(-8 - walkCycle, -2);
    ctx.moveTo(8 + walkCycle * 0.7, -10);
    ctx.lineTo(8 + walkCycle, -2);
    ctx.stroke();

    // Torso armor
    ctx.fillStyle = hero.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-13, -58, 26, 34, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hero chest emblem
    if (f.heroId === 'ironman') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-9, -54, 18, 8);
      ctx.fillStyle = '#e0f2fe';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, -43, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (f.heroId === 'thor') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(-5, -48, 3.2, 0, Math.PI * 2);
      ctx.arc(5, -48, 3.2, 0, Math.PI * 2);
      ctx.arc(-4, -37, 3.2, 0, Math.PI * 2);
      ctx.arc(4, -37, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.heroId === 'cap') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -43, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-10, -34, 20, 4);
    } else {
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, -54);
      ctx.lineTo(9, -32);
      ctx.stroke();
    }

    // Head & Helmet
    ctx.fillStyle = f.heroId === 'ironman' ? '#b91c1c' : f.heroId === 'cap' ? '#1d4ed8' : '#f1c27d';
    ctx.beginPath();
    ctx.arc(0, -68, 12, 0, Math.PI * 2);
    ctx.fill();

    if (f.heroId === 'ironman') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-7, -75, 14, 13);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(f.facing > 0 ? 1 : -6, -71, 5, 3);
    } else if (f.heroId === 'thor') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -73, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-11, -72);
      ctx.lineTo(-19, -82);
      ctx.lineTo(-9, -66);
      ctx.moveTo(11, -72);
      ctx.lineTo(19, -82);
      ctx.lineTo(9, -66);
      ctx.fill();
    } else if (f.heroId === 'cap') {
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(0, -70, 12.5, Math.PI * 0.9, Math.PI * 0.1);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -79, 4, 5);
    } else {
      // Hawkeye Ronin hood/visor
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.arc(0, -70, 12.5, Math.PI * 0.85, Math.PI * 0.15);
      ctx.fill();
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(f.facing > 0 ? 0 : -7, -70, 7, 3);
    }

    // Aiming Arm & Weapon
    ctx.save();
    ctx.translate(0, -46);
    ctx.rotate(f.aimAngle);
    ctx.strokeStyle = hero.secondaryColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(22, 0);
    ctx.stroke();

    if (f.heroId === 'ironman') {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(24, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.heroId === 'thor') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(19, -8, 10, 16);
    } else if (f.heroId === 'cap') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(20, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(20, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(20, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Compound bow
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(14, 0, 15, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }
    ctx.restore();

    // Captain America Active Shield Guard Bubble
    if (f.isGuarding) {
      ctx.strokeStyle = '#60a5fa';
      ctx.fillStyle = 'rgba(59, 130, 246, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -42, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Floating Name + Mini HP bar above fighter
    const hpRatio = Math.max(0, Math.min(1, f.hp / f.maxHp));
    ctx.fillStyle = 'rgba(10, 14, 24, 0.85)';
    ctx.fillRect(-34, -104, 68, 7);
    ctx.fillStyle = isMe ? '#34d399' : '#f87171';
    ctx.fillRect(-33, -103, 66 * hpRatio, 5);

    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isMe ? '#bae6fd' : '#fecaca';
    ctx.fillText(`@${f.username}`, 0, -110);

    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: PvpProjectileNet, t: number): void {
    ctx.save();
    ctx.translate(p.x, p.y);
    const ang = Math.atan2(p.vy, p.vx);

    if (p.behavior === 'boomerang_hammer') {
      ctx.rotate(t * 22);
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-13, -8, 26, 16);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-2, 8, 4, 12);
    } else if (p.behavior === 'ricochet_shield') {
      ctx.rotate(t * 18);
      ctx.shadowColor = p.glowColor;
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.behavior === 'homing_missile' || p.behavior === 'rocket') {
      ctx.rotate(ang);
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-8, -4);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-8, -3.5, 16, 7);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(8, -3.5);
      ctx.lineTo(15, 0);
      ctx.lineTo(8, 3.5);
      ctx.closePath();
      ctx.fill();
    } else if (p.behavior === 'unibeam') {
      ctx.rotate(ang);
      ctx.shadowColor = p.glowColor;
      ctx.shadowBlur = 20;
      ctx.fillStyle = p.glowColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, p.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, p.radius * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.behavior === 'lightning_bolt') {
      ctx.rotate(ang);
      ctx.strokeStyle = p.glowColor;
      ctx.lineWidth = 4;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(4, 6);
      ctx.lineTo(18, 0);
      ctx.stroke();
    } else if (p.behavior === 'arrow') {
      ctx.rotate(ang);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(9, -4);
      ctx.lineTo(9, 4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.shadowColor = p.glowColor;
      ctx.shadowBlur = 12;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        const radius = p.size * (1.2 - alpha * 0.6);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'bolt') {
        const x1 = p.x;
        const y1 = p.y;
        const x2 = p.x2 ?? p.x;
        const y2 = p.y2 ?? p.y;
        ctx.strokeStyle = '#ffffff';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 6 * alpha;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        const steps = 8;
        for (let s = 1; s < steps; s++) {
          const frac = s / steps;
          const jx = x1 + (x2 - x1) * frac + (Math.random() - 0.5) * 44;
          const jy = y1 + (y2 - y1) * frac;
          ctx.lineTo(jx, jy);
        }
        ctx.lineTo(x2, y2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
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
    const heroColor = me ? AVENGER_HEROES[me.heroId].accentColor : '#38bdf8';
    ctx.save();
    ctx.strokeStyle = heroColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax, ay, 13, 0, Math.PI * 2);
    ctx.moveTo(ax - 19, ay);
    ctx.lineTo(ax - 8, ay);
    ctx.moveTo(ax + 8, ay);
    ctx.lineTo(ax + 19, ay);
    ctx.moveTo(ax, ay - 19);
    ctx.lineTo(ax, ay - 8);
    ctx.moveTo(ax, ay + 8);
    ctx.lineTo(ax, ay + 19);
    ctx.stroke();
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
