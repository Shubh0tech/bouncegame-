import { getSkinById } from '../data/skins';
import { getWorldTheme } from '../data/worlds';
import { BallSkin, LevelData, WorldTheme } from './types';
import { ParticlePool } from './ParticlePool';

export interface RuntimePlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  dx: number;
  dy: number;
  kind: LevelData['platforms'][number]['kind'];
  crumbleState: 'idle' | 'shaking' | 'fallen';
  crumbleTimer: number;
  def: LevelData['platforms'][number];
}

export interface RuntimeCrate {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
}

export interface RuntimeEnemy {
  x: number;
  y: number;
  vx: number;
  size: number;
  minX: number;
  maxX: number;
  speed: number;
  armored: boolean;
  alive: boolean;
  hitFlash: number;
}

export interface RuntimeBoss {
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  minX: number;
  maxX: number;
  hp: number;
  maxHp: number;
  worldId: number;
  isFinalBoss: boolean;
  alive: boolean;
  state: 'patrol' | 'windup' | 'leap' | 'recover';
  timer: number;
  invulnTimer: number;
  projectiles: Array<{ x: number; y: number; vx: number; vy: number; r: number }>;
}

export interface BallRenderState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  squashX: number;
  squashY: number;
  gravityDir: 1 | -1;
  isBig: boolean;
  invulnTimer: number;
  dashTimer: number;
  hurtFlash: number;
}

export interface RenderContextData {
  level: LevelData;
  simTime: number;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  ball: BallRenderState;
  skinId: string;
  platforms: RuntimePlatform[];
  crates: RuntimeCrate[];
  enemies: RuntimeEnemy[];
  boss: RuntimeBoss | null;
  collectedRings: Set<number>;
  activeCheckpointId: number;
  springCompress: number[];
  lavaOffsetY: number;
  particles: ParticlePool;
}

export class GameRenderer {
  private cloudOffsets = [80, 380, 740, 1120, 1480];

  public render(ctx: CanvasRenderingContext2D, viewW: number, viewH: number, data: RenderContextData): void {
    const theme = getWorldTheme(data.level.worldId);
    const skin = getSkinById(data.skinId);

    ctx.save();
    // 1. Sky Gradient Background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(0.55, theme.skyMid);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Sun / Moon glow
    this.drawCelestial(ctx, theme, data.camX, viewW);

    // Parallax Clouds & Distant Hills
    this.drawParallax(ctx, theme, data.camX, viewW, viewH, data.simTime);

    // World Space Transform (with camera + screen shake)
    ctx.save();
    ctx.translate(Math.round(-data.camX + data.shakeX), Math.round(-data.camY + data.shakeY));

    const cullLeft = data.camX - 160;
    const cullRight = data.camX + viewW + 160;

    // 2. Water & Wind Zones (behind platforms)
    this.drawWindTunnels(ctx, data.level, data.simTime, cullLeft, cullRight);
    this.drawWaterZones(ctx, data.level, data.simTime, cullLeft, cullRight);

    // 3. Platforms (with viewport culling)
    for (let i = 0; i < data.platforms.length; i++) {
      const p = data.platforms[i];
      if (p.x + p.w < cullLeft || p.x > cullRight) continue;
      if (p.crumbleState === 'fallen') {
        // Ghost outline so player sees where it will respawn
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
        ctx.restore();
        continue;
      }
      this.drawPlatform(ctx, p, theme, data.simTime);
    }

    // 4. Teleporters & Gravity Flippers & Size Pads
    this.drawTeleporters(ctx, data.level, data.simTime, cullLeft, cullRight);
    this.drawGravityFlippers(ctx, data.level, data.simTime, cullLeft, cullRight);
    this.drawSizePads(ctx, data.level, data.simTime, cullLeft, cullRight);

    // 5. Springs
    for (let i = 0; i < data.level.springs.length; i++) {
      const s = data.level.springs[i];
      if (s.x + s.w < cullLeft || s.x > cullRight) continue;
      this.drawSpring(ctx, s, data.springCompress[i] ?? 0);
    }

    // 6. Spikes & Sawblades & Laser Gates
    this.drawSpikes(ctx, data.level, cullLeft, cullRight);
    this.drawSawblades(ctx, data.level, data.simTime, cullLeft, cullRight);
    this.drawLaserGates(ctx, data.level, data.simTime, cullLeft, cullRight);

    // 7. Checkpoints & Exit Portal
    this.drawCheckpoints(ctx, data.level, data.activeCheckpointId, data.simTime, cullLeft, cullRight);
    this.drawExitPortal(
      ctx,
      data.level,
      data.collectedRings.size >= data.level.rings.length && (!data.boss || !data.boss.alive),
      data.simTime
    );

    // 8. Golden Rings & Speed Rings
    this.drawRings(ctx, data.level, data.collectedRings, data.simTime, cullLeft, cullRight);
    this.drawSpeedRings(ctx, data.level, data.simTime, cullLeft, cullRight);

    // 9. Pushable Crates
    for (const c of data.crates) {
      if (c.x + c.size < cullLeft || c.x > cullRight) continue;
      this.drawCrate(ctx, c);
    }

    // 10. Enemies & Boss
    for (const e of data.enemies) {
      if (!e.alive || e.x + e.size < cullLeft || e.x - e.size > cullRight) continue;
      this.drawEnemy(ctx, e, data.simTime);
    }
    if (data.boss && data.boss.alive) {
      this.drawBoss(ctx, data.boss, data.simTime);
    }

    // 11. Hero Ball
    this.drawBall(ctx, data.ball, skin);

    // 12. Lava Zones (foreground shimmer)
    this.drawLavaZones(ctx, data.level, data.lavaOffsetY, data.simTime, cullLeft, cullRight);

    // 13. Particles
    data.particles.render(ctx, data.camX, data.camY, viewW, viewH);

    ctx.restore();
    ctx.restore();
  }

  private drawCelestial(ctx: CanvasRenderingContext2D, theme: WorldTheme, camX: number, viewW: number): void {
    const cx = viewW * 0.14 - (camX * 0.03) % 120;
    const cy = 78;
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 110);
    if (theme.id >= 8 || theme.id === 6) {
      glow.addColorStop(0, 'rgba(255, 220, 140, 0.45)');
      glow.addColorStop(1, 'rgba(255, 220, 140, 0)');
    } else {
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.id === 9 ? '#22D3EE' : theme.id === 8 ? '#FB923C' : '#FDE047';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawParallax(
    ctx: CanvasRenderingContext2D,
    theme: WorldTheme,
    camX: number,
    viewW: number,
    viewH: number,
    simTime: number
  ): void {
    // Soft clouds
    ctx.fillStyle = theme.id >= 8 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.72)';
    for (let i = 0; i < this.cloudOffsets.length; i++) {
      const span = viewW + 320;
      const cx = (((this.cloudOffsets[i] - camX * 0.14 + simTime * 8) % span) + span) % span - 140;
      const cy = 65 + (i % 3) * 42;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 24, cy - 8, 30, 0, Math.PI * 2);
      ctx.arc(cx + 54, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far hills
    ctx.fillStyle = theme.hillFar;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, viewH);
    for (let x = 0; x <= viewW + 40; x += 40) {
      const wx = x + camX * 0.22;
      const y = viewH - 125 - Math.sin(wx * 0.004) * 42 - Math.cos(wx * 0.009) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(viewW, viewH);
    ctx.closePath();
    ctx.fill();

    // Near hills
    ctx.fillStyle = theme.hillNear;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(0, viewH);
    for (let x = 0; x <= viewW + 40; x += 40) {
      const wx = x + camX * 0.38;
      const y = viewH - 68 - Math.sin(wx * 0.006 + 1.5) * 28 - Math.cos(wx * 0.011) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(viewW, viewH);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private drawPlatform(ctx: CanvasRenderingContext2D, p: RuntimePlatform, theme: WorldTheme, simTime: number): void {
    const shakeOffX = p.crumbleState === 'shaking' ? Math.sin(simTime * 55) * 3 : 0;
    const x = p.x + shakeOffX;
    const y = p.y;

    ctx.save();
    if (p.kind === 'brick') {
      // Classic Nokia Bounce / Stitch Red Brick Blocks
      const grad = ctx.createLinearGradient(x, y, x, y + p.h);
      grad.addColorStop(0, '#FF6B7E');
      grad.addColorStop(0.55, '#EF4444');
      grad.addColorStop(1, '#B91C1C');
      ctx.fillStyle = grad;
      this.roundRect(ctx, x, y, p.w, p.h, 10);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1E2A4A';
      ctx.stroke();

      // Gloss top strip
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      this.roundRect(ctx, x + 4, y + 3, p.w - 8, 6, 4);
      ctx.fill();

      // Brick tile seams
      ctx.strokeStyle = 'rgba(127, 29, 29, 0.65)';
      ctx.lineWidth = 2;
      for (let bx = x + 48; bx < x + p.w - 8; bx += 48) {
        ctx.beginPath();
        ctx.moveTo(bx, y + 4);
        ctx.lineTo(bx, y + p.h - 4);
        ctx.stroke();
      }
    } else if (p.kind === 'ice') {
      const grad = ctx.createLinearGradient(x, y, x, y + p.h);
      grad.addColorStop(0, '#E0F2FE');
      grad.addColorStop(0.4, '#38BDF8');
      grad.addColorStop(1, '#0284C7');
      ctx.fillStyle = grad;
      this.roundRect(ctx, x, y, p.w, p.h, 10);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      this.roundRect(ctx, x + 5, y + 3, p.w - 10, 6, 3);
      ctx.fill();
    } else if (p.kind === 'crumbling') {
      ctx.fillStyle = p.crumbleState === 'shaking' ? '#F97316' : '#B45309';
      this.roundRect(ctx, x, y, p.w, p.h, 8);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1E2A4A';
      ctx.stroke();
      // Crack lines
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + p.w * 0.3, y + 2);
      ctx.lineTo(x + p.w * 0.36, y + p.h * 0.55);
      ctx.lineTo(x + p.w * 0.28, y + p.h - 2);
      ctx.moveTo(x + p.w * 0.68, y + 2);
      ctx.lineTo(x + p.w * 0.62, y + p.h * 0.6);
      ctx.stroke();
    } else if (p.kind === 'moving') {
      const grad = ctx.createLinearGradient(x, y, x, y + p.h);
      grad.addColorStop(0, '#FACC15');
      grad.addColorStop(1, '#D97706');
      ctx.fillStyle = grad;
      this.roundRect(ctx, x, y, p.w, p.h, 10);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1E2A4A';
      ctx.stroke();
      // Direction rivets
      ctx.fillStyle = '#1E2A4A';
      ctx.beginPath();
      ctx.arc(x + 12, y + p.h / 2, 3.5, 0, Math.PI * 2);
      ctx.arc(x + p.w - 12, y + p.h / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'oneway') {
      ctx.fillStyle = theme.groundTop;
      this.roundRect(ctx, x, y, p.w, Math.min(p.h, 16), 8);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1E2A4A';
      ctx.stroke();
    } else {
      // Solid Ground Block matching Stitch Scenery (grass cap + dirt body)
      ctx.fillStyle = theme.groundBody;
      this.roundRect(ctx, x, y, p.w, p.h, 10);
      ctx.fill();

      const capH = Math.min(20, p.h * 0.48);
      ctx.fillStyle = theme.groundTop;
      this.roundRect(ctx, x, y, p.w, capH, 9);
      ctx.fill();

      ctx.fillStyle = theme.groundHighlight;
      this.roundRect(ctx, x + 4, y + 2, Math.max(4, p.w - 8), 5, 3);
      ctx.fill();

      ctx.lineWidth = 3;
      ctx.strokeStyle = '#131C31';
      this.roundRect(ctx, x, y, p.w, p.h, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSpring(ctx: CanvasRenderingContext2D, s: LevelData['springs'][number], compress: number): void {
    const c = compress * 10;
    ctx.save();
    // Base anchor
    ctx.fillStyle = '#1E293B';
    this.roundRect(ctx, s.x + 2, s.y + s.h - 8, s.w - 4, 8, 3);
    ctx.fill();
    // Coils
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x + 10, s.y + s.h - 8);
    ctx.lineTo(s.x + s.w - 10, s.y + s.h - 14 + c * 0.5);
    ctx.lineTo(s.x + 10, s.y + 10 + c);
    ctx.stroke();
    // Yellow bouncy cap
    const grad = ctx.createLinearGradient(s.x, s.y + c, s.x, s.y + c + 12);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.5, '#FACC15');
    grad.addColorStop(1, '#CA8A04');
    ctx.fillStyle = grad;
    this.roundRect(ctx, s.x, s.y + c, s.w, 12, 6);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#131C31';
    ctx.stroke();
    ctx.restore();
  }

  private drawSpikes(ctx: CanvasRenderingContext2D, level: LevelData, cullLeft: number, cullRight: number): void {
    ctx.save();
    for (const sp of level.spikes) {
      if (sp.x + sp.w < cullLeft || sp.x > cullRight) continue;
      const toothW = 20;
      const count = Math.max(1, Math.floor(sp.w / toothW));
      const actualW = sp.w / count;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        if (sp.dir === 'up') {
          const sx = sp.x + i * actualW;
          ctx.moveTo(sx, sp.y + sp.h);
          ctx.lineTo(sx + actualW * 0.5, sp.y);
          ctx.lineTo(sx + actualW, sp.y + sp.h);
        } else if (sp.dir === 'down') {
          const sx = sp.x + i * actualW;
          ctx.moveTo(sx, sp.y);
          ctx.lineTo(sx + actualW * 0.5, sp.y + sp.h);
          ctx.lineTo(sx + actualW, sp.y);
        } else if (sp.dir === 'left') {
          ctx.moveTo(sp.x + sp.w, sp.y);
          ctx.lineTo(sp.x, sp.y + sp.h * 0.5);
          ctx.lineTo(sp.x + sp.w, sp.y + sp.h);
        } else {
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(sp.x + sp.w, sp.y + sp.h * 0.5);
          ctx.lineTo(sp.x, sp.y + sp.h);
        }
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? '#CBD5E1' : '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#1E293B';
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawSawblades(ctx: CanvasRenderingContext2D, level: LevelData, simTime: number, cullLeft: number, cullRight: number): void {
    for (const saw of level.sawblades) {
      const minX = Math.min(saw.x1, saw.x2) - saw.radius;
      const maxX = Math.max(saw.x1, saw.x2) + saw.radius;
      if (maxX < cullLeft || minX > cullRight) continue;

      // Track rail
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(saw.x1, saw.y1);
      ctx.lineTo(saw.x2, saw.y2);
      ctx.stroke();

      const t = 0.5 - 0.5 * Math.cos(simTime * saw.speed + (saw.phase ?? 0));
      const cx = saw.x1 + (saw.x2 - saw.x1) * t;
      const cy = saw.y1 + (saw.y2 - saw.y1) * t;

      ctx.translate(cx, cy);
      ctx.rotate(simTime * 9);
      const teeth = 10;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const r = i % 2 === 0 ? saw.radius : saw.radius * 0.72;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1E293B';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, saw.radius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#FF2E4C';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLaserGates(ctx: CanvasRenderingContext2D, level: LevelData, simTime: number, cullLeft: number, cullRight: number): void {
    for (const lg of level.laserGates) {
      const minX = Math.min(lg.x1, lg.x2);
      const maxX = Math.max(lg.x1, lg.x2);
      if (maxX < cullLeft || minX > cullRight) continue;

      const cycle = lg.onTime + lg.offTime;
      const t = (simTime + (lg.phase ?? 0)) % cycle;
      const isOn = t < lg.onTime;
      const isTelegraph = !isOn && t > cycle - 0.45;

      ctx.save();
      // Emitter caps
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(lg.x1, lg.y1, 9, 0, Math.PI * 2);
      ctx.arc(lg.x2, lg.y2, 9, 0, Math.PI * 2);
      ctx.fill();

      if (isOn) {
        ctx.strokeStyle = 'rgba(255, 46, 76, 0.45)';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(lg.x1, lg.y1);
        ctx.lineTo(lg.x2, lg.y2);
        ctx.stroke();

        ctx.strokeStyle = '#FF2E4C';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (isTelegraph) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lg.x1, lg.y1);
        ctx.lineTo(lg.x2, lg.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawWaterZones(ctx: CanvasRenderingContext2D, level: LevelData, simTime: number, cullLeft: number, cullRight: number): void {
    for (const w of level.waterZones) {
      if (w.x + w.w < cullLeft || w.x > cullRight) continue;
      ctx.save();
      const grad = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      grad.addColorStop(1, 'rgba(3, 105, 161, 0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(w.x, w.y, w.w, w.h);

      // Animated surface wave line
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = w.x; x <= w.x + w.w; x += 12) {
        const wy = w.y + Math.sin(x * 0.06 + simTime * 4) * 3;
        if (x === w.x) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLavaZones(ctx: CanvasRenderingContext2D, level: LevelData, lavaOffsetY: number, simTime: number, cullLeft: number, cullRight: number): void {
    for (const l of level.lavaZones) {
      if (l.x + l.w < cullLeft || l.x > cullRight) continue;
      const y = l.y + (l.oscillateAmp ? lavaOffsetY : 0);
      ctx.save();
      const grad = ctx.createLinearGradient(l.x, y, l.x, y + l.h);
      grad.addColorStop(0, '#FDE047');
      grad.addColorStop(0.25, '#F97316');
      grad.addColorStop(1, '#991B1B');
      ctx.fillStyle = grad;
      ctx.fillRect(l.x, y, l.w, l.h);

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = l.x; x <= l.x + l.w; x += 16) {
        const ly = y + Math.sin(x * 0.05 + simTime * 5) * 3;
        if (x === l.x) ctx.moveTo(x, ly);
        else ctx.lineTo(x, ly);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawWindTunnels(ctx: CanvasRenderingContext2D, level: LevelData, simTime: number, cullLeft: number, cullRight: number): void {
    for (const wt of level.windTunnels) {
      if (wt.x + wt.w < cullLeft || wt.x > cullRight) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.fillRect(wt.x, wt.y, wt.w, wt.h);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      const lines = Math.max(2, Math.floor(wt.w / 28));
      for (let i = 0; i < lines; i++) {
        const lx = wt.x + (i + 0.5) * (wt.w / lines);
        const offset = ((simTime * 180 + i * 45) % wt.h);
        const ly = wt.y + wt.h - offset;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, Math.max(wt.y, ly - 24));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawSizePads(ctx: CanvasRenderingContext2D, level: LevelData, simTime: number, cullLeft: number, cullRight: number): void {
    for (const sp of level.sizePads) {
      if (sp.x + sp.w < cullLeft || sp.x > cullRight) continue;
      ctx.save();
      const isBig = sp.mode === 'big';
      ctx.fillStyle = isBig ? '#22C55E' : '#F43F5E';
      this.roundRect(ctx, sp.x, sp.y, sp.w, sp.h, 8);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#131C31';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 11px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const pulse = 1 + Math.sin(simTime * 5) * 0.06;
      ctx.translate(sp.x + sp.w / 2, sp.y + sp.h / 2);
      ctx.scale(pulse, pulse);
      ctx.fillText(isBig ? 'BIG +' : '1x -', 0, 0);
      ctx.restore();
    }
  }

  private drawGravityFlippers(ctx: CanvasRenderingContext2D, level: LevelData, simTime: number, cullLeft: number, cullRight: number): void {
    for (const gf of level.gravityFlippers) {
      if (gf.x + gf.w < cullLeft || gf.x > cullRight) continue;
      ctx.save();
      ctx.fillStyle = gf.targetDir === -1 ? 'rgba(168, 85, 247, 0.35)' : 'rgba(56, 189, 248, 0.35)';
      this.roundRect(ctx, gf.x, gf.y, gf.w, gf.h, 12);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = gf.targetDir === -1 ? '#C084FC' : '#38BDF8';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 18px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const bob = Math.sin(simTime * 5) * 3;
      ctx.fillText(gf.targetDir === -1 ? '⬆' : '⬇', gf.x + gf.w / 2, gf.y + gf.h / 2 + bob);
      ctx.restore();
    }
  }

  private drawTeleporters(ctx: CanvasRenderingContext2D, level: LevelData, simTime: number, cullLeft: number, cullRight: number): void {
    for (const tp of level.teleporters) {
      if (tp.x + 30 < cullLeft || tp.x - 30 > cullRight) continue;
      ctx.save();
      ctx.translate(tp.x, tp.y);
      ctx.rotate(simTime * 3);
      ctx.strokeStyle = tp.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCheckpoints(ctx: CanvasRenderingContext2D, level: LevelData, activeId: number, simTime: number, cullLeft: number, cullRight: number): void {
    for (const cp of level.checkpoints) {
      if (cp.x + 40 < cullLeft || cp.x - 40 > cullRight) continue;
      const reached = cp.id <= activeId;
      ctx.save();
      // Base
      ctx.fillStyle = '#94A3B8';
      this.roundRect(ctx, cp.x - 14, cp.y - 8, 28, 8, 3);
      ctx.fill();
      // Pole
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(cp.x - 3, cp.y - 72, 6, 64);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.strokeRect(cp.x - 3, cp.y - 72, 6, 64);

      // Flag
      const wave = Math.sin(simTime * 6) * 3;
      ctx.beginPath();
      ctx.moveTo(cp.x + 3, cp.y - 70);
      ctx.lineTo(cp.x + 38, cp.y - 58 + wave);
      ctx.lineTo(cp.x + 3, cp.y - 44);
      ctx.closePath();
      ctx.fillStyle = reached ? '#22C55E' : '#F59E0B';
      ctx.fill();
      ctx.stroke();

      // Topper orb
      ctx.beginPath();
      ctx.arc(cp.x, cp.y - 74, 8, 0, Math.PI * 2);
      ctx.fillStyle = reached ? '#4ADE80' : '#FDE047';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawExitPortal(ctx: CanvasRenderingContext2D, level: LevelData, isOpen: boolean, simTime: number): void {
    const ex = level.exit.x;
    const ey = level.exit.y;
    ctx.save();
    ctx.translate(ex, ey);

    // Outer frame
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 36, 0, 0, Math.PI * 2);
    ctx.fillStyle = isOpen ? '#10B981' : '#334155';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = isOpen ? '#FEF08A' : '#64748B';
    ctx.stroke();

    if (isOpen) {
      ctx.rotate(simTime * 2.5);
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 22, 0, 0, Math.PI * 1.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FACC15';
      ctx.font = '900 16px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔒', 0, 0);
    }
    ctx.restore();
  }

  private drawRings(ctx: CanvasRenderingContext2D, level: LevelData, collected: Set<number>, simTime: number, cullLeft: number, cullRight: number): void {
    for (const r of level.rings) {
      if (collected.has(r.id)) continue;
      if (r.x + 30 < cullLeft || r.x - 30 > cullRight) continue;
      const bob = Math.sin(simTime * 4 + r.id) * 4;
      ctx.save();
      ctx.translate(r.x, r.y + bob);
      ctx.shadowColor = 'rgba(255, 200, 44, 0.85)';
      ctx.shadowBlur = 12;

      ctx.lineWidth = 6;
      ctx.strokeStyle = '#9A5700';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 17, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFD338';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 17, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-5, -8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSpeedRings(ctx: CanvasRenderingContext2D, level: LevelData, simTime: number, cullLeft: number, cullRight: number): void {
    for (const sr of level.speedRings) {
      if (sr.x + 30 < cullLeft || sr.x - 30 > cullRight) continue;
      ctx.save();
      ctx.translate(sr.x, sr.y);
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 14px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const pulse = Math.sin(simTime * 8) * 2;
      ctx.fillText(sr.dir > 0 ? '⚡▶' : '◀⚡', pulse, 0);
      ctx.restore();
    }
  }

  private drawCrate(ctx: CanvasRenderingContext2D, c: RuntimeCrate): void {
    ctx.save();
    const grad = ctx.createLinearGradient(c.x, c.y, c.x, c.y + c.size);
    grad.addColorStop(0, '#F59E0B');
    grad.addColorStop(1, '#B45309');
    ctx.fillStyle = grad;
    this.roundRect(ctx, c.x, c.y, c.size, c.size, 6);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1E2A4A';
    ctx.stroke();

    // Diagonal brace
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c.x + 6, c.y + 6);
    ctx.lineTo(c.x + c.size - 6, c.y + c.size - 6);
    ctx.moveTo(c.x + c.size - 6, c.y + 6);
    ctx.lineTo(c.x + 6, c.y + c.size - 6);
    ctx.stroke();
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: RuntimeEnemy, _simTime: number): void {
    ctx.save();
    const cx = e.x;
    const cy = e.y;
    const half = e.size / 2;

    ctx.translate(cx, cy);
    // Square Enemy body (Red Ball 4 style angry cube!)
    ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : e.armored ? '#334155' : '#1E293B';
    this.roundRect(ctx, -half, -half, e.size, e.size, 8);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0F172A';
    ctx.stroke();

    // Armored spikes on top
    if (e.armored) {
      ctx.fillStyle = '#CBD5E1';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 10 - 5, -half);
        ctx.lineTo(i * 10, -half - 9);
        ctx.lineTo(i * 10 + 5, -half);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Angry glowing eyes
    const look = e.vx >= 0 ? 2 : -2;
    ctx.fillStyle = '#FF2E4C';
    ctx.fillRect(-10 + look, -5, 7, 7);
    ctx.fillRect(3 + look, -5, 7, 7);
    // Angry eyebrows
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12 + look, -9);
    ctx.lineTo(-2 + look, -5);
    ctx.moveTo(12 + look, -9);
    ctx.lineTo(2 + look, -5);
    ctx.stroke();
    ctx.restore();
  }

  private drawBoss(ctx: CanvasRenderingContext2D, b: RuntimeBoss, simTime: number): void {
    ctx.save();
    ctx.translate(b.x, b.y);
    const half = b.size / 2;

    if (b.invulnTimer > 0 && Math.floor(simTime * 18) % 2 === 0) {
      ctx.globalAlpha = 0.65;
    }

    // Aura
    ctx.fillStyle = b.isFinalBoss ? 'rgba(255, 46, 76, 0.25)' : 'rgba(245, 158, 11, 0.2)';
    ctx.beginPath();
    ctx.arc(0, 0, half + 14 + Math.sin(simTime * 6) * 4, 0, Math.PI * 2);
    ctx.fill();

    // Boss Body
    const grad = ctx.createLinearGradient(0, -half, 0, half);
    if (b.isFinalBoss) {
      grad.addColorStop(0, '#FF2E4C');
      grad.addColorStop(1, '#45020B');
    } else {
      grad.addColorStop(0, '#475569');
      grad.addColorStop(1, '#0F172A');
    }
    ctx.fillStyle = grad;
    this.roundRect(ctx, -half, -half, b.size, b.size, 14);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = b.state === 'recover' ? '#4ADE80' : '#FACC15';
    ctx.stroke();

    // Crown
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 22px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑', 0, -half - 8);

    // Eyes
    ctx.fillStyle = b.state === 'recover' ? '#FDE047' : '#FF2E4C';
    ctx.fillRect(-20, -10, 14, 12);
    ctx.fillRect(6, -10, 14, 12);

    // HP Bar above boss
    const barW = 84;
    ctx.fillStyle = '#0F172A';
    this.roundRect(ctx, -barW / 2, -half - 34, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#FF2E4C';
    const pct = Math.max(0, b.hp / b.maxHp);
    this.roundRect(ctx, -barW / 2 + 2, -half - 32, (barW - 4) * pct, 6, 3);
    ctx.fill();

    ctx.restore();

    // Boss Projectiles
    for (const p of b.projectiles) {
      ctx.save();
      ctx.fillStyle = '#FF2E4C';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBall(ctx: CanvasRenderingContext2D, b: BallRenderState, skin: BallSkin): void {
    ctx.save();
    if (b.invulnTimer > 0 && Math.floor(b.invulnTimer * 16) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Dash speed afterimage
    if (b.dashTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.beginPath();
      ctx.arc(b.x - b.vx * 0.03, b.y, b.radius * 0.92, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(b.x, b.y);
    ctx.scale(b.squashX, b.squashY * b.gravityDir);

    if (skin.glowColor) {
      ctx.shadowColor = skin.glowColor;
      ctx.shadowBlur = 16;
    }

    // Main sphere gradient
    const r = b.radius;
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
    grad.addColorStop(0, b.hurtFlash > 0 ? '#FFFFFF' : skin.topColor);
    grad.addColorStop(0.55, b.hurtFlash > 0 ? '#FCA5A5' : skin.midColor);
    grad.addColorStop(1, b.hurtFlash > 0 ? '#EF4444' : skin.botColor);

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = skin.strokeColor;
    ctx.stroke();

    // Skin accent pattern (rotating with ball!)
    ctx.save();
    ctx.rotate(b.angle);
    if (skin.pattern === 'ninja') {
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(-r + 2, -r * 0.45, (r - 2) * 2, 6);
    } else if (skin.pattern === 'galaxy') {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.65, 0, Math.PI);
      ctx.stroke();
    } else if (skin.pattern === 'pixel') {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(-r * 0.4, -r * 0.4, 5, 5);
      ctx.fillRect(r * 0.2, r * 0.2, 5, 5);
    }
    ctx.restore();

    // Top-left glossy specular crescent (fixed light source!)
    ctx.save();
    ctx.translate(-r * 0.28, -r * 0.36);
    ctx.rotate(-0.45);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.42, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Expressive eyes (look toward movement velocity!)
    const lookX = Math.max(-4, Math.min(4, b.vx * 0.015));
    const lookY = Math.max(-3, Math.min(3, b.vy * 0.008 * b.gravityDir));
    const eyeOffsetX = r * 0.28;
    const eyeY = -r * 0.06;

    for (const side of [-1, 1]) {
      const ex = side * eyeOffsetX + lookX * 0.45;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, r * 0.19, r * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#131C31';
      ctx.stroke();

      // Pupil
      ctx.fillStyle = '#131C31';
      ctx.beginPath();
      ctx.ellipse(ex + lookX * 0.55, eyeY + lookY * 0.6, r * 0.1, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eye sparkle
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + lookX * 0.55 - 1.5, eyeY + lookY * 0.6 - 2, r * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }

    // Happy smile
    ctx.strokeStyle = '#131C31';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(lookX * 0.3, r * 0.24, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Crown or Overdrive badge
    if (skin.pattern === 'crown' || skin.pattern === 'overdrive') {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#131C31';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -r + 2);
      ctx.lineTo(-12, -r - 10);
      ctx.lineTo(-4, -r - 4);
      ctx.lineTo(0, -r - 12);
      ctx.lineTo(4, -r - 4);
      ctx.lineTo(12, -r - 10);
      ctx.lineTo(10, -r + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }
}
