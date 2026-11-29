import { sound } from '../audio/SoundEngine';
import {
  ACCEL_AIR,
  ACCEL_GROUND,
  ACCEL_ICE,
  COYOTE_TIME,
  DASH_COOLDOWN,
  DASH_DURATION,
  FIXED_DT,
  FRICTION_GROUND,
  FRICTION_ICE,
  GRAVITY,
  JUMP_BUFFER,
  JUMP_VY,
  JUMP_VY_BIG,
  MAX_FRAME_DELTA,
  MAX_SPEED,
  MAX_SPEED_DASH,
  RADIUS_BIG,
  RADIUS_NORMAL,
  SPRING_VY,
  WATER_BUOYANCY_BIG,
  WATER_DRAG,
  WATER_GRAVITY_NORMAL,
  WATER_SWIM_VY,
} from './constants';
import { ParticlePool } from './ParticlePool';
import {
  BallRenderState,
  GameRenderer,
  RuntimeBoss,
  RuntimeCrate,
  RuntimeEnemy,
  RuntimePlatform,
} from './Renderer';
import { LevelData } from './types';

export interface HudSnapshot {
  hearts: number;
  maxHearts: number;
  ringsCollected: number;
  totalRings: number;
  elapsed: number;
  isBig: boolean;
  gravityInverted: boolean;
  bossHp?: number;
  bossMaxHp?: number;
  bossName?: string;
}

export interface WinResult {
  levelId: number;
  elapsed: number;
  ringsCollected: number;
  totalRings: number;
  noDeath: boolean;
  stars: number;
  score: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onWin: (result: WinResult) => void;
  onGameOver: () => void;
  onAutoPause: () => void;
  onToast: (msg: string) => void;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  dashJustPressed: boolean;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new GameRenderer();
  private particles = new ParticlePool(260);
  private callbacks: EngineCallbacks;

  private level!: LevelData;
  private skinId = 'classic';
  private paused = false;
  private ended = false;
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;

  private simTime = 0;
  private elapsed = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeMag = 0;

  // Ball state
  private ball: BallRenderState = {
    x: 100,
    y: 100,
    vx: 0,
    vy: 0,
    radius: RADIUS_NORMAL,
    angle: 0,
    squashX: 1,
    squashY: 1,
    gravityDir: 1,
    isBig: false,
    invulnTimer: 0,
    dashTimer: 0,
    hurtFlash: 0,
  };
  private squashVelX = 0;
  private squashVelY = 0;
  private grounded = false;
  private groundKind: RuntimePlatform['kind'] = 'solid';
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private dashCooldown = 0;
  private wasInWater = false;
  private teleportCooldown = 0;

  private hearts = 3;
  private readonly maxHearts = 3;
  private deathsInLevel = 0;
  private respawnTimer = 0;
  private spawnPoint = { x: 100, y: 100, isBig: false, gravityDir: 1 as 1 | -1 };
  private activeCheckpointId = 0;

  // World runtime entities
  private platforms: RuntimePlatform[] = [];
  private crates: RuntimeCrate[] = [];
  private enemies: RuntimeEnemy[] = [];
  private boss: RuntimeBoss | null = null;
  private collectedRings = new Set<number>();
  private springCompress: number[] = [];
  private lavaOffsetY = 0;

  // Camera
  private camX = 0;
  private camY = 0;
  private viewW = 1120;
  private viewH = 630;
  private lastHudEmit = 0;

  public input: InputState = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpJustPressed: false,
    dashJustPressed: false,
  };

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.callbacks = callbacks;
    this.handleResize();
  }

  public setSkin(skinId: string): void {
    this.skinId = skinId;
  }

  public handleResize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? 1120));
    const h = Math.max(240, Math.floor(rect?.height ?? 630));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Maintain crisp logical height around 630px
    const scale = h / 630;
    this.viewH = 630;
    this.viewW = w / scale;
  }

  public loadLevel(level: LevelData, skinId: string): void {
    this.level = level;
    this.skinId = skinId;
    this.paused = false;
    this.ended = false;
    this.simTime = 0;
    this.elapsed = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.hearts = this.maxHearts;
    this.deathsInLevel = 0;
    this.respawnTimer = 0;
    this.activeCheckpointId = 0;
    this.collectedRings.clear();
    this.particles.clear();

    this.spawnPoint = {
      x: level.spawn.x,
      y: level.spawn.y,
      isBig: false,
      gravityDir: 1,
    };

    this.platforms = level.platforms.map((p) => ({
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      dx: 0,
      dy: 0,
      kind: p.kind,
      crumbleState: 'idle',
      crumbleTimer: 0,
      def: p,
    }));

    this.crates = level.crates.map((c) => ({
      x: c.x,
      y: c.y,
      vx: 0,
      vy: 0,
      size: c.size,
    }));

    this.enemies = level.enemies.map((e) => ({
      x: e.x,
      y: e.y,
      vx: e.speed,
      size: e.size,
      minX: e.minX,
      maxX: e.maxX,
      speed: e.speed,
      armored: e.armored,
      alive: true,
      hitFlash: 0,
    }));

    this.boss = level.boss
      ? {
          name: level.boss.name,
          x: level.boss.x,
          y: level.boss.y,
          vx: 130 + level.worldId * 12,
          vy: 0,
          size: level.boss.size,
          minX: level.boss.minX,
          maxX: level.boss.maxX,
          hp: level.boss.hp,
          maxHp: level.boss.hp,
          worldId: level.boss.worldId,
          isFinalBoss: level.boss.isFinalBoss,
          alive: true,
          state: 'patrol',
          timer: 2.2,
          invulnTimer: 0,
          projectiles: [],
        }
      : null;

    this.springCompress = level.springs.map(() => 0);
    this.resetBallToSpawn();
    this.camX = Math.max(0, this.ball.x - this.viewW * 0.35);
    this.camY = Math.max(0, Math.min(this.level.bounds.height - this.viewH, this.ball.y - this.viewH * 0.55));
    this.emitHud(true);
  }

  private resetBallToSpawn(): void {
    this.ball.x = this.spawnPoint.x;
    this.ball.y = this.spawnPoint.y;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.isBig = this.spawnPoint.isBig;
    this.ball.radius = this.spawnPoint.isBig ? RADIUS_BIG : RADIUS_NORMAL;
    this.ball.gravityDir = this.spawnPoint.gravityDir;
    this.ball.squashX = 1;
    this.ball.squashY = 1;
    this.ball.invulnTimer = 0.8;
    this.ball.dashTimer = 0;
    this.ball.hurtFlash = 0;
    this.squashVelX = 0;
    this.squashVelY = 0;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dashCooldown = 0;
    this.wasInWater = false;
    this.teleportCooldown = 0;
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = Math.min(MAX_FRAME_DELTA, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;

      if (!this.paused && !this.ended) {
        this.accumulator += rawDt;
        while (this.accumulator >= FIXED_DT) {
          this.step(FIXED_DT);
          this.accumulator -= FIXED_DT;
        }
      }
      this.renderFrame();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    this.input.left = false;
    this.input.right = false;
    this.input.jumpHeld = false;
    this.input.jumpJustPressed = false;
    this.input.dashJustPressed = false;
  }

  public triggerVisibilityPause(): void {
    if (!this.paused && !this.ended) {
      this.setPaused(true);
      this.callbacks.onAutoPause();
    }
  }

  private addShake(mag: number, duration: number): void {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private step(dt: number): void {
    this.simTime += dt;
    this.elapsed += dt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeMag = 0;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.particles.update(dt);
      return;
    }

    // Sub-0.4s crisp respawn transition
    if (this.respawnTimer > 0) {
      this.respawnTimer -= dt;
      this.particles.update(dt);
      if (this.respawnTimer <= 0) {
        this.resetBallToSpawn();
        this.particles.burst(this.ball.x, this.ball.y, '#4ADE80', 10, 150);
      }
      return;
    }

    // 1. Update platforms (moving & crumbling)
    this.updatePlatforms(dt);

    // 2. Update lava oscillation
    const maxAmp = this.level.lavaZones.reduce((m, l) => Math.max(m, l.oscillateAmp ?? 0), 0);
    if (maxAmp > 0) {
      this.lavaOffsetY = Math.sin(this.simTime * 1.4) * maxAmp;
    } else {
      this.lavaOffsetY = 0;
    }

    // 3. Spring visual compression recovery
    for (let i = 0; i < this.springCompress.length; i++) {
      this.springCompress[i] = Math.max(0, this.springCompress[i] - dt * 5);
    }

    // 4. Update ball physics
    this.updateBall(dt);

    // 5. Update crates
    this.updateCrates(dt);

    // 6. Update enemies & boss
    this.updateEnemies(dt);
    this.updateBoss(dt);

    // 7. Collectibles, checkpoints, hazards, exit portal
    this.checkTriggersAndHazards();

    // 8. Particles & camera
    this.particles.update(dt);
    this.updateCamera(dt);

    // 9. Clear edge inputs
    this.input.jumpJustPressed = false;
    this.input.dashJustPressed = false;

    this.emitHud(false);
  }

  private updatePlatforms(dt: number): void {
    for (const p of this.platforms) {
      const prevX = p.x;
      const prevY = p.y;
      if (p.kind === 'moving' && p.def.endX !== undefined && p.def.endY !== undefined) {
        const speed = p.def.speed ?? 1.4;
        const phase = p.def.phase ?? 0;
        const t = 0.5 - 0.5 * Math.cos(this.simTime * speed + phase);
        p.x = p.def.x + (p.def.endX - p.def.x) * t;
        p.y = p.def.y + (p.def.endY - p.def.y) * t;
      } else if (p.kind === 'crumbling') {
        if (p.crumbleState === 'shaking') {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'fallen';
            p.crumbleTimer = 2.6;
            this.particles.burst(p.x + p.w / 2, p.y + p.h / 2, '#D97706', 8, 120, 'square');
          }
        } else if (p.crumbleState === 'fallen') {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'idle';
          }
        }
      }
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    }
  }

  private updateBall(dt: number): void {
    const b = this.ball;
    const targetR = b.isBig ? RADIUS_BIG : RADIUS_NORMAL;
    b.radius += (targetR - b.radius) * Math.min(1, dt * 14);

    if (b.invulnTimer > 0) b.invulnTimer = Math.max(0, b.invulnTimer - dt);
    if (b.hurtFlash > 0) b.hurtFlash = Math.max(0, b.hurtFlash - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.teleportCooldown > 0) this.teleportCooldown = Math.max(0, this.teleportCooldown - dt);

    // Check water overlap
    let inWater = false;
    for (const wz of this.level.waterZones) {
      if (b.x + b.radius > wz.x && b.x - b.radius < wz.x + wz.w && b.y + b.radius > wz.y && b.y - b.radius < wz.y + wz.h) {
        inWater = true;
        break;
      }
    }
    if (inWater && !this.wasInWater) {
      sound.playSplash();
      this.particles.burst(b.x, b.y, '#BAE6FD', 12, 160);
    }
    this.wasInWater = inWater;

    // Wind tunnel forces
    let windAx = 0;
    let windAy = 0;
    for (const wt of this.level.windTunnels) {
      if (b.x + b.radius > wt.x && b.x - b.radius < wt.x + wt.w && b.y + b.radius > wt.y && b.y - b.radius < wt.y + wt.h) {
        windAx += wt.vx;
        windAy += wt.vy;
      }
    }

    // Input buffering & coyote time
    if (this.input.jumpJustPressed) {
      this.jumpBufferTimer = JUMP_BUFFER;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.grounded) {
      this.coyoteTimer = COYOTE_TIME;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Overdrive Dash
    if (this.input.dashJustPressed && this.dashCooldown <= 0) {
      const dir = this.input.right ? 1 : this.input.left ? -1 : b.vx >= 0 ? 1 : -1;
      b.vx = dir * MAX_SPEED_DASH;
      b.dashTimer = DASH_DURATION;
      this.dashCooldown = DASH_COOLDOWN;
      sound.playDash();
      this.particles.burst(b.x, b.y, '#38BDF8', 8, 180);
    }
    if (b.dashTimer > 0) b.dashTimer = Math.max(0, b.dashTimer - dt);

    // Horizontal acceleration & friction
    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const maxSpd = b.dashTimer > 0 ? MAX_SPEED_DASH : this.groundKind === 'ice' ? MAX_SPEED * 1.12 : MAX_SPEED;
    const accel = this.grounded ? (this.groundKind === 'ice' ? ACCEL_ICE : ACCEL_GROUND) : ACCEL_AIR;
    const fric = this.groundKind === 'ice' ? FRICTION_ICE : FRICTION_GROUND;

    if (moveDir !== 0) {
      b.vx += moveDir * accel * dt;
      if (b.dashTimer <= 0) {
        if (b.vx > maxSpd) b.vx = Math.max(maxSpd, b.vx - fric * dt);
        if (b.vx < -maxSpd) b.vx = Math.min(-maxSpd, b.vx + fric * dt);
      }
    } else if (this.grounded && b.dashTimer <= 0) {
      if (Math.abs(b.vx) <= fric * dt) b.vx = 0;
      else b.vx -= Math.sign(b.vx) * fric * dt;
    }

    b.vx += windAx * dt;

    // Gravity / Water Buoyancy
    if (inWater) {
      if (b.isBig) {
        b.vy += WATER_BUOYANCY_BIG * b.gravityDir * dt;
      } else {
        b.vy += WATER_GRAVITY_NORMAL * b.gravityDir * dt;
      }
      b.vx *= Math.pow(WATER_DRAG, dt * 60);
      b.vy *= Math.pow(WATER_DRAG, dt * 60);
      if (Math.random() < 0.2) {
        this.particles.spawn({ x: b.x + (Math.random() - 0.5) * 16, y: b.y, vy: -60, vx: 0, color: '#E0F2FE', size: 3, gravity: -40 });
      }
    } else {
      b.vy += GRAVITY * b.gravityDir * dt;
    }
    b.vy += windAy * dt;

    // Jump / Swim
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        const jv = b.isBig ? JUMP_VY_BIG : JUMP_VY;
        b.vy = -jv * b.gravityDir;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.applySquash(0.84, 1.2);
        sound.playJump(b.isBig);
        this.particles.burst(b.x, b.y + b.radius * b.gravityDir, '#FFFFFF', 6, 90);
      } else if (inWater && !b.isBig) {
        // Swim stroke for normal ball underwater
        b.vy = -WATER_SWIM_VY * b.gravityDir;
        this.jumpBufferTimer = 0;
        sound.playJump(false);
      }
    }

    // Clamp max fall speed
    const maxFall = 980;
    if (b.vy > maxFall) b.vy = maxFall;
    if (b.vy < -maxFall) b.vy = -maxFall;

    // Integrate & collide with platforms + crates
    const prevGrounded = this.grounded;
    const prevVy = b.vy;
    this.grounded = false;

    b.x += b.vx * dt;
    this.resolveHorizontalCollisions();

    b.y += b.vy * dt;
    this.resolveVerticalCollisions();

    // Landing juice
    if (!prevGrounded && this.grounded && Math.abs(prevVy) > 150) {
      const impact = Math.min(1, Math.abs(prevVy) / 700);
      this.applySquash(1 + impact * 0.25, 1 - impact * 0.22);
      sound.playBounce(Math.abs(prevVy));
      if (impact > 0.55) {
        this.particles.burst(b.x, b.y + b.radius * b.gravityDir, '#E2E8F0', 5, 80);
      }
    }

    // Rolling angular velocity
    b.angle += (b.vx / b.radius) * dt;

    // Squash & stretch spring damper back to (1, 1)
    const k = 190;
    const damp = 14;
    this.squashVelX += ((1 - b.squashX) * k - this.squashVelX * damp) * dt;
    this.squashVelY += ((1 - b.squashY) * k - this.squashVelY * damp) * dt;
    b.squashX += this.squashVelX * dt;
    b.squashY += this.squashVelY * dt;

    // Keep inside horizontal level bounds
    if (b.x - b.radius < 0) {
      b.x = b.radius;
      if (b.vx < 0) b.vx = 0;
    }
    if (b.x + b.radius > this.level.bounds.width) {
      b.x = this.level.bounds.width - b.radius;
      if (b.vx > 0) b.vx = 0;
    }
  }

  private applySquash(sx: number, sy: number): void {
    this.ball.squashX = sx;
    this.ball.squashY = sy;
  }

  private resolveHorizontalCollisions(): void {
    const b = this.ball;
    for (const p of this.platforms) {
      if (p.crumbleState === 'fallen' || p.kind === 'oneway') continue;
      if (this.circleRectOverlap(b.x, b.y, b.radius, p.x, p.y, p.w, p.h)) {
        const nearestX = Math.max(p.x, Math.min(b.x, p.x + p.w));
        const nearestY = Math.max(p.y, Math.min(b.y, p.y + p.h));
        const dx = b.x - nearestX;
        const dy = b.y - nearestY;
        // Only resolve horizontally if overlap is mostly horizontal
        if (Math.abs(dx) >= Math.abs(dy) || (b.y > p.y + 4 && b.y < p.y + p.h - 4)) {
          if (b.x < p.x + p.w / 2) {
            b.x = p.x - b.radius;
            if (b.vx > 0) b.vx = 0;
          } else {
            b.x = p.x + p.w + b.radius;
            if (b.vx < 0) b.vx = 0;
          }
        }
      }
    }

    // Pushable crates horizontal collision
    for (const c of this.crates) {
      if (this.circleRectOverlap(b.x, b.y, b.radius, c.x, c.y, c.size, c.size)) {
        if (b.y > c.y + 4 && b.y < c.y + c.size - 4) {
          const pushDir = b.x < c.x + c.size / 2 ? 1 : -1;
          c.vx = pushDir * (b.isBig ? 190 : 140);
          if (pushDir > 0) b.x = c.x - b.radius;
          else b.x = c.x + c.size + b.radius;
        }
      }
    }
  }

  private resolveVerticalCollisions(): void {
    const b = this.ball;
    for (const p of this.platforms) {
      if (p.crumbleState === 'fallen') continue;
      if (p.kind === 'oneway') {
        if (b.gravityDir === 1 && b.vy >= 0) {
          const prevBottom = b.y - b.vy * FIXED_DT + b.radius;
          if (b.x + b.radius * 0.6 > p.x && b.x - b.radius * 0.6 < p.x + p.w) {
            if (prevBottom <= p.y + 10 && b.y + b.radius >= p.y) {
              b.y = p.y - b.radius;
              b.vy = 0;
              this.grounded = true;
              this.groundKind = p.kind;
              b.x += p.dx;
              b.y += p.dy;
            }
          }
        }
        continue;
      }

      if (this.circleRectOverlap(b.x, b.y, b.radius, p.x, p.y, p.w, p.h)) {
        const centerAbove = b.y < p.y + p.h / 2;
        if (centerAbove) {
          b.y = p.y - b.radius;
          if (b.vy > 0) b.vy = 0;
          if (b.gravityDir === 1) {
            this.grounded = true;
            this.groundKind = p.kind;
            b.x += p.dx;
            b.y += p.dy;
            if (p.kind === 'crumbling' && p.crumbleState === 'idle') {
              p.crumbleState = 'shaking';
              p.crumbleTimer = p.def.crumbleDelay ?? 0.45;
            }
          }
        } else {
          b.y = p.y + p.h + b.radius;
          if (b.vy < 0) b.vy = 0;
          if (b.gravityDir === -1) {
            this.grounded = true;
            this.groundKind = p.kind;
            b.x += p.dx;
            b.y += p.dy;
            if (p.kind === 'crumbling' && p.crumbleState === 'idle') {
              p.crumbleState = 'shaking';
              p.crumbleTimer = p.def.crumbleDelay ?? 0.45;
            }
          }
        }
      }
    }

    // Crates vertical landing
    for (const c of this.crates) {
      if (this.circleRectOverlap(b.x, b.y, b.radius, c.x, c.y, c.size, c.size)) {
        if (b.y < c.y + c.size / 2 && b.vy >= 0) {
          b.y = c.y - b.radius;
          b.vy = 0;
          if (b.gravityDir === 1) {
            this.grounded = true;
            this.groundKind = 'solid';
          }
        } else if (b.y >= c.y + c.size / 2 && b.vy < 0) {
          b.y = c.y + c.size + b.radius;
          b.vy = 0;
        }
      }
    }
  }

  private updateCrates(dt: number): void {
    for (const c of this.crates) {
      c.vy += GRAVITY * dt;
      c.vx *= Math.pow(0.8, dt * 60);
      c.x += c.vx * dt;
      c.y += c.vy * dt;

      if (c.x < 0) {
        c.x = 0;
        c.vx = 0;
      }
      if (c.x + c.size > this.level.bounds.width) {
        c.x = this.level.bounds.width - c.size;
        c.vx = 0;
      }

      for (const p of this.platforms) {
        if (p.crumbleState === 'fallen' || p.kind === 'oneway') continue;
        if (c.x + c.size > p.x && c.x < p.x + p.w && c.y + c.size > p.y && c.y < p.y + p.h) {
          if (c.y + c.size - c.vy * dt <= p.y + 12) {
            c.y = p.y - c.size;
            c.vy = 0;
            c.x += p.dx;
          } else if (c.x + c.size / 2 < p.x + p.w / 2) {
            c.x = p.x - c.size;
            c.vx = 0;
          } else {
            c.x = p.x + p.w;
            c.vx = 0;
          }
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    const b = this.ball;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.x += e.vx * dt;
      if (e.x <= e.minX) {
        e.x = e.minX;
        e.vx = Math.abs(e.speed);
      } else if (e.x >= e.maxX) {
        e.x = e.maxX;
        e.vx = -Math.abs(e.speed);
      }

      const half = e.size / 2;
      if (this.circleRectOverlap(b.x, b.y, b.radius, e.x - half, e.y - half, e.size, e.size)) {
        const isStomp = !e.armored && b.gravityDir === 1 && b.vy > 0 && b.y < e.y - half * 0.2;
        if (isStomp) {
          e.alive = false;
          b.vy = -JUMP_VY * 0.85;
          this.applySquash(1.22, 0.78);
          this.hitStopTimer = 0.04;
          this.addShake(4, 0.14);
          sound.playEnemyPop();
          this.particles.burst(e.x, e.y, '#FF2E4C', 14, 220, 'square');
        } else {
          this.damagePlayer(e.x);
        }
      }
    }
  }

  private updateBoss(dt: number): void {
    const boss = this.boss;
    if (!boss || !boss.alive) return;

    if (boss.invulnTimer > 0) boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);

    // Boss state machine
    boss.timer -= dt;
    const baseSpeed = (120 + boss.worldId * 12) * (boss.hp <= boss.maxHp * 0.4 ? 1.35 : 1);

    if (boss.state === 'patrol') {
      boss.x += boss.vx * dt;
      if (boss.x <= boss.minX) {
        boss.x = boss.minX;
        boss.vx = baseSpeed;
      } else if (boss.x >= boss.maxX) {
        boss.x = boss.maxX;
        boss.vx = -baseSpeed;
      }
      if (boss.timer <= 0) {
        boss.state = 'windup';
        boss.timer = 0.55;
        boss.vx = 0;
      }
    } else if (boss.state === 'windup') {
      if (boss.timer <= 0) {
        boss.state = 'leap';
        boss.vy = -660;
        const dir = this.ball.x >= boss.x ? 1 : -1;
        boss.vx = dir * baseSpeed * 1.4;
      }
    } else if (boss.state === 'leap') {
      boss.vy += GRAVITY * dt;
      boss.x += boss.vx * dt;
      boss.y += boss.vy * dt;
      boss.x = Math.max(boss.minX, Math.min(boss.maxX, boss.x));
      // Floor collision in arena
      const floorY = this.level.bounds.height - 96 - boss.size / 2;
      if (boss.y >= floorY) {
        boss.y = floorY;
        boss.vy = 0;
        boss.vx = 0;
        boss.state = 'recover';
        boss.timer = 1.65;
        this.addShake(6, 0.2);
        this.particles.burst(boss.x, boss.y + boss.size / 2, '#F59E0B', 12, 200);
        // Spawn projectiles in later worlds
        if (boss.worldId >= 3) {
          const spd = 210 + boss.worldId * 18;
          boss.projectiles.push(
            { x: boss.x - 20, y: boss.y + boss.size * 0.25, vx: -spd, vy: 0, r: 10 },
            { x: boss.x + 20, y: boss.y + boss.size * 0.25, vx: spd, vy: 0, r: 10 }
          );
        }
      }
    } else if (boss.state === 'recover') {
      if (boss.timer <= 0) {
        boss.state = 'patrol';
        boss.timer = 2.4;
        boss.vx = (this.ball.x >= boss.x ? 1 : -1) * baseSpeed;
      }
    }

    // Update projectiles
    for (let i = boss.projectiles.length - 1; i >= 0; i--) {
      const p = boss.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < boss.minX - 180 || p.x > boss.maxX + 180) {
        boss.projectiles.splice(i, 1);
        continue;
      }
      if (Math.hypot(this.ball.x - p.x, this.ball.y - p.y) < this.ball.radius + p.r) {
        boss.projectiles.splice(i, 1);
        this.damagePlayer(p.x);
      }
    }

    // Player vs Boss collision
    const b = this.ball;
    const half = boss.size / 2;
    if (this.circleRectOverlap(b.x, b.y, b.radius, boss.x - half, boss.y - half, boss.size, boss.size)) {
      const canStomp = b.vy > 0 && b.y < boss.y - half * 0.25 && boss.invulnTimer <= 0;
      if (canStomp) {
        boss.hp -= 1;
        boss.invulnTimer = 0.6;
        b.vy = -JUMP_VY * 1.15;
        this.hitStopTimer = 0.06;
        this.addShake(8, 0.25);
        sound.playBossHit();
        this.particles.burst(boss.x, boss.y - half, '#FDE047', 16, 260);
        if (boss.hp <= 0) {
          boss.alive = false;
          boss.projectiles = [];
          this.particles.burst(boss.x, boss.y, '#FF2E4C', 32, 320, 'square');
          this.callbacks.onToast(`${boss.name} DEFEATED! Portal Open!`);
        } else {
          this.callbacks.onToast(`${boss.name}: ${boss.hp} HP left!`);
        }
      } else if (boss.invulnTimer <= 0) {
        this.damagePlayer(boss.x);
      }
    }
  }

  private checkTriggersAndHazards(): void {
    const b = this.ball;

    // 1. Springs
    for (let i = 0; i < this.level.springs.length; i++) {
      const s = this.level.springs[i];
      if (this.circleRectOverlap(b.x, b.y, b.radius, s.x, s.y, s.w, s.h)) {
        const power = s.power ?? SPRING_VY;
        if (b.vy * b.gravityDir >= -250) {
          b.vy = -power * b.gravityDir;
          this.grounded = false;
          this.springCompress[i] = 1;
          this.applySquash(0.75, 1.32);
          sound.playSpring();
          this.particles.burst(s.x + s.w / 2, s.y, '#FACC15', 10, 160);
        }
      }
    }

    // 2. Size pads (Inflator / Deflator)
    for (const sp of this.level.sizePads) {
      if (this.circleRectOverlap(b.x, b.y, b.radius, sp.x, sp.y, sp.w, sp.h)) {
        const wantBig = sp.mode === 'big';
        if (b.isBig !== wantBig) {
          b.isBig = wantBig;
          if (wantBig) {
            b.y -= (RADIUS_BIG - RADIUS_NORMAL) * b.gravityDir;
          }
          sound.playSizeChange(wantBig);
          this.particles.burst(b.x, b.y, wantBig ? '#22C55E' : '#F43F5E', 12, 170);
          this.callbacks.onToast(wantBig ? 'BIG INFLATED MODE!' : 'NORMAL SIZE MODE!');
        }
      }
    }

    // 3. Gravity Flippers
    for (const gf of this.level.gravityFlippers) {
      if (this.circleRectOverlap(b.x, b.y, b.radius, gf.x, gf.y, gf.w, gf.h)) {
        if (b.gravityDir !== gf.targetDir) {
          b.gravityDir = gf.targetDir;
          b.vy *= 0.25;
          this.addShake(4, 0.14);
          sound.playSizeChange(gf.targetDir === -1);
          this.particles.burst(b.x, b.y, '#C084FC', 12, 180);
          this.callbacks.onToast(gf.targetDir === -1 ? 'GRAVITY INVERTED!' : 'GRAVITY NORMAL!');
        }
      }
    }

    // 4. Teleporters
    if (this.teleportCooldown <= 0) {
      for (const tp of this.level.teleporters) {
        if (Math.hypot(b.x - tp.x, b.y - tp.y) < b.radius + 20) {
          const target = this.level.teleporters.find((o) => o.id === tp.pairId);
          if (target) {
            b.x = target.x;
            b.y = target.y;
            this.teleportCooldown = 0.65;
            sound.playDash();
            this.particles.burst(target.x, target.y, target.color, 14, 180);
            break;
          }
        }
      }
    }

    // 5. Speed Rings
    for (const sr of this.level.speedRings) {
      if (Math.hypot(b.x - sr.x, b.y - sr.y) < b.radius + 18) {
        b.vx = sr.dir * MAX_SPEED_DASH * 1.12;
        b.dashTimer = DASH_DURATION * 1.3;
        sound.playDash();
        this.particles.burst(sr.x, sr.y, '#22D3EE', 10, 200);
      }
    }

    // 6. Golden Rings
    for (const r of this.level.rings) {
      if (this.collectedRings.has(r.id)) continue;
      if (Math.hypot(b.x - r.x, b.y - r.y) < b.radius + 19) {
        this.collectedRings.add(r.id);
        sound.playRing();
        this.particles.burst(r.x, r.y, '#FFD338', 12, 170);
        if (this.collectedRings.size === this.level.rings.length) {
          this.callbacks.onToast('ALL RINGS COLLECTED! EXIT PORTAL OPEN!');
        }
      }
    }

    // 7. Checkpoints
    for (const cp of this.level.checkpoints) {
      if (cp.id > this.activeCheckpointId && Math.abs(b.x - cp.x) < b.radius + 22 && Math.abs(b.y - (cp.y - 30)) < 55) {
        this.activeCheckpointId = cp.id;
        this.spawnPoint = {
          x: cp.x,
          y: cp.y - b.radius - 6,
          isBig: b.isBig,
          gravityDir: b.gravityDir,
        };
        sound.playCheckpoint();
        this.particles.burst(cp.x, cp.y - 50, '#4ADE80', 14, 180);
        this.callbacks.onToast('CHECKPOINT REACHED!');
      }
    }

    // 8. Hazards: Spikes, Sawblades, Laser Gates, Lava, Fall-out
    for (const sp of this.level.spikes) {
      if (this.circleRectOverlap(b.x, b.y, b.radius * 0.82, sp.x + 3, sp.y + 3, sp.w - 6, sp.h - 3)) {
        this.damagePlayer(sp.x + sp.w / 2);
        return;
      }
    }

    for (const saw of this.level.sawblades) {
      const t = 0.5 - 0.5 * Math.cos(this.simTime * saw.speed + (saw.phase ?? 0));
      const sx = saw.x1 + (saw.x2 - saw.x1) * t;
      const sy = saw.y1 + (saw.y2 - saw.y1) * t;
      if (Math.hypot(b.x - sx, b.y - sy) < b.radius + saw.radius * 0.78) {
        this.damagePlayer(sx);
        return;
      }
    }

    for (const lg of this.level.laserGates) {
      const cycle = lg.onTime + lg.offTime;
      const t = (this.simTime + (lg.phase ?? 0)) % cycle;
      if (t < lg.onTime) {
        if (this.pointSegmentDist(b.x, b.y, lg.x1, lg.y1, lg.x2, lg.y2) < b.radius + 4) {
          this.damagePlayer((lg.x1 + lg.x2) / 2);
          return;
        }
      }
    }

    for (const l of this.level.lavaZones) {
      const ly = l.y + (l.oscillateAmp ? this.lavaOffsetY : 0);
      if (this.circleRectOverlap(b.x, b.y, b.radius * 0.85, l.x, ly + 4, l.w, l.h)) {
        this.damagePlayer(b.x, true);
        return;
      }
    }

    if (b.y > this.level.bounds.deathY || b.y < this.level.bounds.ceilingY) {
      this.damagePlayer(b.x, true);
      return;
    }

    // 9. Exit Portal
    const portalOpen =
      this.collectedRings.size >= this.level.rings.length && (!this.boss || !this.boss.alive);
    if (portalOpen && Math.hypot(b.x - this.level.exit.x, b.y - this.level.exit.y) < b.radius + 26) {
      this.triggerWin();
    }
  }

  private damagePlayer(sourceX: number, instantRespawn = false): void {
    if (this.ball.invulnTimer > 0 && !instantRespawn) return;
    if (this.respawnTimer > 0 || this.ended) return;

    this.hearts -= 1;
    this.deathsInLevel += 1;
    this.ball.hurtFlash = 0.25;
    this.hitStopTimer = 0.05;
    this.addShake(9, 0.26);
    sound.playHurt();
    this.particles.burst(this.ball.x, this.ball.y, '#FF2E4C', 18, 240);

    if (this.hearts <= 0) {
      this.ended = true;
      this.emitHud(true);
      this.callbacks.onGameOver();
      return;
    }

    if (instantRespawn) {
      this.respawnTimer = 0.32; // Sub-0.4s crisp checkpoint respawn!
    } else {
      this.ball.invulnTimer = 1.15;
      const knockDir = this.ball.x < sourceX ? -1 : 1;
      this.ball.vx = knockDir * 240;
      this.ball.vy = -340 * this.ball.gravityDir;
    }
    this.emitHud(true);
  }

  private triggerWin(): void {
    this.ended = true;
    sound.playVictory();
    this.particles.burst(this.level.exit.x, this.level.exit.y, '#FDE047', 28, 280);

    const noDeath = this.deathsInLevel === 0;
    let stars = 1;
    if (this.elapsed <= this.level.parTime) stars += 1;
    if (noDeath) stars += 1;
    stars = Math.min(3, stars);

    const timeBonus = Math.max(0, Math.round((this.level.parTime * 1.8 - this.elapsed) * 60));
    const score = 1000 + this.collectedRings.size * 250 + (noDeath ? 500 : 0) + timeBonus + this.level.id * 10;

    this.callbacks.onWin({
      levelId: this.level.id,
      elapsed: this.elapsed,
      ringsCollected: this.collectedRings.size,
      totalRings: this.level.rings.length,
      noDeath,
      stars,
      score,
    });
  }

  private updateCamera(dt: number): void {
    const lookAhead = Math.max(-90, Math.min(90, this.ball.vx * 0.28));
    const targetX = this.ball.x + lookAhead - this.viewW * 0.42;
    const targetY = this.ball.y - this.viewH * 0.56;

    const maxCamX = Math.max(0, this.level.bounds.width - this.viewW);
    const maxCamY = Math.max(0, this.level.bounds.height - this.viewH);

    const clampedX = Math.max(0, Math.min(maxCamX, targetX));
    const clampedY = Math.max(0, Math.min(maxCamY, targetY));

    const lerp = Math.min(1, dt * 8.5);
    this.camX += (clampedX - this.camX) * lerp;
    this.camY += (clampedY - this.camY) * lerp;
  }

  private emitHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < 80) return;
    this.lastHudEmit = now;
    this.callbacks.onHudUpdate({
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      ringsCollected: this.collectedRings.size,
      totalRings: this.level.rings.length,
      elapsed: this.elapsed,
      isBig: this.ball.isBig,
      gravityInverted: this.ball.gravityDir === -1,
      bossHp: this.boss?.alive ? this.boss.hp : undefined,
      bossMaxHp: this.boss?.alive ? this.boss.maxHp : undefined,
      bossName: this.boss?.alive ? this.boss.name : undefined,
    });
  }

  private renderFrame(): void {
    if (!this.level) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = this.canvas.height / dpr / 630;
    this.ctx.save();
    this.ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);

    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;

    this.renderer.render(this.ctx, this.viewW, this.viewH, {
      level: this.level,
      simTime: this.simTime,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      ball: this.ball,
      skinId: this.skinId,
      platforms: this.platforms,
      crates: this.crates,
      enemies: this.enemies,
      boss: this.boss,
      collectedRings: this.collectedRings,
      activeCheckpointId: this.activeCheckpointId,
      springCompress: this.springCompress,
      lavaOffsetY: this.lavaOffsetY,
      particles: this.particles,
    });
    this.ctx.restore();
  }

  private circleRectOverlap(cx: number, cy: number, r: number, rx: number, ry: number, rw: number, rh: number): boolean {
    const nx = Math.max(rx, Math.min(cx, rx + rw));
    const ny = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nx;
    const dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }

  private pointSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }
}
