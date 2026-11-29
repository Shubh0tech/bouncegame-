export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'square' | 'ring';
}

export class ParticlePool {
  private pool: Particle[];

  constructor(capacity = 260) {
    this.pool = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#ffffff',
      alpha: 1,
      life: 0,
      maxLife: 0.5,
      gravity: 0,
      shape: 'circle',
    }));
  }

  public spawn(opts: Partial<Omit<Particle, 'active' | 'life'>> & { x: number; y: number }): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) {
        p.active = true;
        p.x = opts.x;
        p.y = opts.y;
        p.vx = opts.vx ?? (Math.random() - 0.5) * 140;
        p.vy = opts.vy ?? (Math.random() - 0.5) * 140;
        p.size = opts.size ?? 5;
        p.color = opts.color ?? '#ffffff';
        p.alpha = opts.alpha ?? 1;
        p.life = 0;
        p.maxLife = opts.maxLife ?? 0.45;
        p.gravity = opts.gravity ?? 420;
        p.shape = opts.shape ?? 'circle';
        return;
      }
    }
  }

  public burst(x: number, y: number, color: string, count = 10, speed = 180, shape: 'circle' | 'square' = 'circle'): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this.spawn({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 40,
        size: 3 + Math.random() * 4,
        color,
        maxLife: 0.35 + Math.random() * 0.25,
        gravity: 480,
        shape,
      });
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  public render(ctx: CanvasRenderingContext2D, camX: number, camY: number, viewW: number, viewH: number): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      if (p.x < camX - 40 || p.x > camX + viewW + 40 || p.y < camY - 40 || p.y > camY + viewH + 40) {
        continue;
      }
      const t = p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, p.alpha * (1 - t));
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'square') {
        const s = p.size * (1 - t * 0.3);
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      } else {
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + t * 1.4), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  public clear(): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
  }
}
