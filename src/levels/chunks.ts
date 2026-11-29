import { LevelData } from '../engine/types';

export interface ChunkBuildCtx {
  level: LevelData;
  x: number;
  y: number;
  diff: number; // 0..1 global difficulty
  worldDiff: number; // 0..1 within world
  rng: () => number;
  uid: (prefix: string) => string;
  nextRingId: () => number;
  nextCpId: () => number;
}

export interface ChunkOut {
  x: number;
  y: number;
}

export type ChunkBuilder = (ctx: ChunkBuildCtx) => ChunkOut;

function clampY(y: number): number {
  return Math.max(220, Math.min(580, y));
}

function addGround(ctx: ChunkBuildCtx, x: number, y: number, w: number, kind: 'solid' | 'brick' | 'ice' | 'crumbling' | 'oneway' = 'solid'): void {
  const h = kind === 'solid' ? Math.max(120, 760 - y) : kind === 'oneway' ? 16 : 34;
  ctx.level.platforms.push({
    id: ctx.uid('plat'),
    x,
    y,
    w,
    h,
    kind,
    crumbleDelay: kind === 'crumbling' ? Math.max(0.28, 0.52 - ctx.diff * 0.2) : undefined,
  });
}

function addRingArc(ctx: ChunkBuildCtx, startX: number, baseY: number, count: number, spacing: number, arcH = 44): void {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const arc = Math.sin(t * Math.PI) * arcH;
    ctx.level.rings.push({
      id: ctx.nextRingId(),
      x: startX + i * spacing,
      y: baseY - 36 - arc,
    });
  }
}

export interface WorldChunkGroup {
  worldId: number;
  chunks: Array<{ name: string; build: ChunkBuilder }>;
}

// 67 modular, physics-verified obstacle chunks across all 10 worlds!
export const WORLD_CHUNK_GROUPS: WorldChunkGroup[] = [
  // ==================== WORLD 1: SUNNY MEADOW (8 chunks) ====================
  {
    worldId: 1,
    chunks: [
      {
        name: 'Rolling Meadow Steps',
        build: (ctx) => {
          const step = ctx.rng() > 0.5 ? -44 : 40;
          const y1 = ctx.y;
          const y2 = clampY(y1 + step);
          addGround(ctx, ctx.x, y1, 220);
          addRingArc(ctx, ctx.x + 70, y1, 2, 70, 24);
          addGround(ctx, ctx.x + 290, y2, 240);
          addRingArc(ctx, ctx.x + 360, y2, 2, 80, 26);
          return { x: ctx.x + 530, y: y2 };
        },
      },
      {
        name: 'Spike Pit Hop',
        build: (ctx) => {
          const gap = 110 + Math.round(ctx.worldDiff * 55);
          addGround(ctx, ctx.x, ctx.y, 180);
          addGround(ctx, ctx.x + 180, ctx.y + 72, gap);
          ctx.level.spikes.push({ x: ctx.x + 190, y: ctx.y + 44, w: gap - 20, h: 28, dir: 'up' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 180 + gap / 2, y: ctx.y - 58 });
          addGround(ctx, ctx.x + 180 + gap, ctx.y, 200);
          return { x: ctx.x + 380 + gap, y: ctx.y };
        },
      },
      {
        name: 'Brick Sky Bridge',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          addGround(ctx, ctx.x + 210, clampY(ctx.y - 68), 160, 'brick');
          addRingArc(ctx, ctx.x + 245, clampY(ctx.y - 68), 2, 75, 22);
          addGround(ctx, ctx.x + 420, ctx.y, 180);
          return { x: ctx.x + 600, y: ctx.y };
        },
      },
      {
        name: 'Double Gap Meadow',
        build: (ctx) => {
          const gap = 105 + Math.round(ctx.worldDiff * 45);
          addGround(ctx, ctx.x, ctx.y, 150);
          addGround(ctx, ctx.x + 150 + gap, clampY(ctx.y - 36), 130, 'brick');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 150 + gap + 65, y: clampY(ctx.y - 36) - 42 });
          addGround(ctx, ctx.x + 280 + gap * 2, ctx.y, 170);
          return { x: ctx.x + 450 + gap * 2, y: ctx.y };
        },
      },
      {
        name: 'Elevated Ring Shelf',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 440);
          addGround(ctx, ctx.x + 120, ctx.y - 74, 190, 'brick');
          addRingArc(ctx, ctx.x + 165, ctx.y - 74, 2, 90, 18);
          ctx.level.spikes.push({ x: ctx.x + 180, y: ctx.y - 28, w: 72, h: 28, dir: 'up' });
          return { x: ctx.x + 440, y: ctx.y };
        },
      },
      {
        name: 'Gentle Spring Vault',
        build: (ctx) => {
          const highY = clampY(ctx.y - 110);
          addGround(ctx, ctx.x, ctx.y, 220);
          ctx.level.springs.push({ x: ctx.x + 145, y: ctx.y - 26, w: 54, h: 26 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 235, y: highY - 60 });
          addGround(ctx, ctx.x + 270, highY, 220);
          return { x: ctx.x + 490, y: highY };
        },
      },
      {
        name: 'Twin Spike Meadow',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 540);
          ctx.level.spikes.push({ x: ctx.x + 140, y: ctx.y - 28, w: 64, h: 28, dir: 'up' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 172, y: ctx.y - 84 });
          ctx.level.spikes.push({ x: ctx.x + 330, y: ctx.y - 28, w: 64, h: 28, dir: 'up' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 362, y: ctx.y - 84 });
          return { x: ctx.x + 540, y: ctx.y };
        },
      },
      {
        name: 'Meadow Descent Run',
        build: (ctx) => {
          const y2 = clampY(ctx.y + 64);
          addGround(ctx, ctx.x, ctx.y, 170);
          addRingArc(ctx, ctx.x + 180, ctx.y, 2, 60, 32);
          addGround(ctx, ctx.x + 290, y2, 220);
          return { x: ctx.x + 510, y: y2 };
        },
      },
    ],
  },

  // ==================== WORLD 2: SPRING VALLEY (7 chunks) ====================
  {
    worldId: 2,
    chunks: [
      {
        name: 'Spring Tower Climb',
        build: (ctx) => {
          const y2 = clampY(ctx.y - 165);
          addGround(ctx, ctx.x, ctx.y, 210);
          ctx.level.springs.push({ x: ctx.x + 140, y: ctx.y - 26, w: 56, h: 26 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 215, y: y2 - 48 });
          addGround(ctx, ctx.x + 260, y2, 220);
          return { x: ctx.x + 480, y: y2 };
        },
      },
      {
        name: 'Chained Twin Springs',
        build: (ctx) => {
          const midY = clampY(ctx.y - 120);
          const topY = clampY(midY - 120);
          addGround(ctx, ctx.x, ctx.y, 190);
          ctx.level.springs.push({ x: ctx.x + 120, y: ctx.y - 26, w: 54, h: 26 });
          addGround(ctx, ctx.x + 230, midY, 170, 'brick');
          ctx.level.springs.push({ x: ctx.x + 325, y: midY - 26, w: 54, h: 26 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 390, y: topY - 45 });
          addGround(ctx, ctx.x + 440, topY, 200);
          return { x: ctx.x + 640, y: topY };
        },
      },
      {
        name: 'Spring Over Spike Canyon',
        build: (ctx) => {
          const canyonW = 240;
          addGround(ctx, ctx.x, ctx.y, 180);
          ctx.level.springs.push({ x: ctx.x + 110, y: ctx.y - 26, w: 54, h: 26 });
          addGround(ctx, ctx.x + 180, ctx.y + 84, canyonW);
          ctx.level.spikes.push({ x: ctx.x + 190, y: ctx.y + 56, w: canyonW - 20, h: 28, dir: 'up' });
          addRingArc(ctx, ctx.x + 240, ctx.y - 80, 2, 110, 40);
          addGround(ctx, ctx.x + 180 + canyonW, ctx.y, 190);
          return { x: ctx.x + 370 + canyonW, y: ctx.y };
        },
      },
      {
        name: 'One-Way Canopy Ascent',
        build: (ctx) => {
          const topY = clampY(ctx.y - 150);
          addGround(ctx, ctx.x, ctx.y, 260);
          addGround(ctx, ctx.x + 120, ctx.y - 75, 130, 'oneway');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 185, y: ctx.y - 115 });
          addGround(ctx, ctx.x + 280, topY, 210);
          return { x: ctx.x + 490, y: topY };
        },
      },
      {
        name: 'Spring Rebound Vault',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 170);
          ctx.level.springs.push({ x: ctx.x + 100, y: ctx.y - 26, w: 54, h: 26 });
          addGround(ctx, ctx.x + 250, ctx.y + 40, 140, 'brick');
          ctx.level.springs.push({ x: ctx.x + 295, y: ctx.y + 14, w: 54, h: 26 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 322, y: ctx.y - 125 });
          addGround(ctx, ctx.x + 460, ctx.y, 180);
          return { x: ctx.x + 640, y: ctx.y };
        },
      },
      {
        name: 'High-Arc Valley Leap',
        build: (ctx) => {
          const y2 = clampY(ctx.y + 50);
          addGround(ctx, ctx.x, ctx.y, 180);
          ctx.level.springs.push({ x: ctx.x + 115, y: ctx.y - 26, w: 54, h: 26 });
          addRingArc(ctx, ctx.x + 220, ctx.y - 90, 2, 100, 35);
          addGround(ctx, ctx.x + 410, y2, 210);
          return { x: ctx.x + 620, y: y2 };
        },
      },
      {
        name: 'Stepped Spring Drop',
        build: (ctx) => {
          const y2 = clampY(ctx.y + 90);
          addGround(ctx, ctx.x, ctx.y, 200);
          addGround(ctx, ctx.x + 280, y2, 300);
          ctx.level.spikes.push({ x: ctx.x + 360, y: y2 - 28, w: 68, h: 28, dir: 'up' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 394, y: y2 - 86 });
          return { x: ctx.x + 580, y: y2 };
        },
      },
    ],
  },

  // ==================== WORLD 3: CRATE CANYON (7 chunks) ====================
  {
    worldId: 3,
    chunks: [
      {
        name: 'Push Crate Step',
        build: (ctx) => {
          const highY = clampY(ctx.y - 108);
          addGround(ctx, ctx.x, ctx.y, 320);
          ctx.level.crates.push({ id: ctx.uid('crate'), x: ctx.x + 110, y: ctx.y - 46, size: 44 });
          addGround(ctx, ctx.x + 320, highY, 220);
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 390, y: highY - 48 });
          return { x: ctx.x + 540, y: highY };
        },
      },
      {
        name: 'Square Patrol Deck',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 480);
          ctx.level.enemies.push({
            id: ctx.uid('enemy'),
            x: ctx.x + 260,
            y: ctx.y - 20,
            size: 40,
            minX: ctx.x + 140,
            maxX: ctx.x + 380,
            speed: 85 + ctx.worldDiff * 55,
            armored: false,
          });
          addRingArc(ctx, ctx.x + 210, ctx.y - 28, 2, 100, 30);
          return { x: ctx.x + 480, y: ctx.y };
        },
      },
      {
        name: 'Moving Ferry Crossing',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 170);
          ctx.level.platforms.push({
            id: ctx.uid('mov'),
            x: ctx.x + 210,
            y: ctx.y,
            w: 120,
            h: 26,
            kind: 'moving',
            endX: ctx.x + 370,
            endY: ctx.y,
            speed: 1.3 + ctx.worldDiff * 0.7,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 340, y: ctx.y - 54 });
          addGround(ctx, ctx.x + 530, ctx.y, 190);
          return { x: ctx.x + 720, y: ctx.y };
        },
      },
      {
        name: 'Elevator Lift Climb',
        build: (ctx) => {
          const topY = clampY(ctx.y - 140);
          addGround(ctx, ctx.x, ctx.y, 180);
          ctx.level.platforms.push({
            id: ctx.uid('elev'),
            x: ctx.x + 220,
            y: ctx.y,
            w: 120,
            h: 26,
            kind: 'moving',
            endX: ctx.x + 220,
            endY: topY,
            speed: 1.4 + ctx.worldDiff * 0.6,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 280, y: (ctx.y + topY) / 2 - 40 });
          addGround(ctx, ctx.x + 385, topY, 200);
          return { x: ctx.x + 585, y: topY };
        },
      },
      {
        name: 'Dual Patrol Ambush',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 620);
          ctx.level.enemies.push({
            id: ctx.uid('enemy'),
            x: ctx.x + 200,
            y: ctx.y - 20,
            size: 40,
            minX: ctx.x + 110,
            maxX: ctx.x + 290,
            speed: 95 + ctx.worldDiff * 45,
            armored: false,
          });
          ctx.level.enemies.push({
            id: ctx.uid('enemy'),
            x: ctx.x + 440,
            y: ctx.y - 20,
            size: 40,
            minX: ctx.x + 340,
            maxX: ctx.x + 530,
            speed: 105 + ctx.worldDiff * 45,
            armored: false,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 315, y: ctx.y - 72 });
          return { x: ctx.x + 620, y: ctx.y };
        },
      },
      {
        name: 'Crate Over Spikes',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 480);
          ctx.level.crates.push({ id: ctx.uid('crate'), x: ctx.x + 90, y: ctx.y - 48, size: 46 });
          ctx.level.spikes.push({ x: ctx.x + 220, y: ctx.y - 28, w: 92, h: 28, dir: 'up' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 266, y: ctx.y - 96 });
          return { x: ctx.x + 480, y: ctx.y };
        },
      },
      {
        name: 'Canyon Ferry & Guard',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          ctx.level.platforms.push({
            id: ctx.uid('mov'),
            x: ctx.x + 200,
            y: ctx.y - 20,
            w: 115,
            h: 24,
            kind: 'moving',
            endX: ctx.x + 320,
            endY: ctx.y - 60,
            speed: 1.5,
          });
          addGround(ctx, ctx.x + 470, clampY(ctx.y - 40), 280);
          ctx.level.enemies.push({
            id: ctx.uid('enemy'),
            x: ctx.x + 610,
            y: clampY(ctx.y - 40) - 20,
            size: 40,
            minX: ctx.x + 520,
            maxX: ctx.x + 690,
            speed: 90,
            armored: false,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 605, y: clampY(ctx.y - 40) - 75 });
          return { x: ctx.x + 750, y: clampY(ctx.y - 40) };
        },
      },
    ],
  },

  // ==================== WORLD 4: AQUA DEPTHS (7 chunks) ====================
  {
    worldId: 4,
    chunks: [
      {
        name: 'Big Ball Float Shaft',
        build: (ctx) => {
          const topY = clampY(ctx.y - 160);
          const poolFloorY = ctx.y + 90;
          addGround(ctx, ctx.x, ctx.y, 210);
          ctx.level.sizePads.push({ x: ctx.x + 115, y: ctx.y - 22, w: 60, h: 22, mode: 'big' });
          addGround(ctx, ctx.x + 210, poolFloorY, 220);
          ctx.level.waterZones.push({ x: ctx.x + 210, y: topY + 24, w: 220, h: poolFloorY - (topY + 24) });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 320, y: topY - 12 });
          addGround(ctx, ctx.x + 430, topY, 220);
          ctx.level.sizePads.push({ x: ctx.x + 470, y: topY - 22, w: 60, h: 22, mode: 'normal' });
          return { x: ctx.x + 650, y: topY };
        },
      },
      {
        name: 'Normal Ball Dive Tunnel',
        build: (ctx) => {
          const poolFloorY = ctx.y + 115;
          addGround(ctx, ctx.x, ctx.y, 190);
          ctx.level.sizePads.push({ x: ctx.x + 105, y: ctx.y - 22, w: 60, h: 22, mode: 'normal' });
          addGround(ctx, ctx.x + 190, poolFloorY, 280);
          // Overhead brick barrier forcing underwater roll/swim
          addGround(ctx, ctx.x + 250, ctx.y - 40, 160, 'brick');
          ctx.level.waterZones.push({ x: ctx.x + 190, y: ctx.y + 18, w: 280, h: poolFloorY - (ctx.y + 18) });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 330, y: poolFloorY - 40 });
          addGround(ctx, ctx.x + 470, ctx.y, 200);
          return { x: ctx.x + 670, y: ctx.y };
        },
      },
      {
        name: 'Buoyancy Ring Pool',
        build: (ctx) => {
          const poolFloorY = ctx.y + 120;
          addGround(ctx, ctx.x, ctx.y, 180);
          ctx.level.sizePads.push({ x: ctx.x + 95, y: ctx.y - 22, w: 60, h: 22, mode: 'big' });
          addGround(ctx, ctx.x + 180, poolFloorY, 280);
          ctx.level.waterZones.push({ x: ctx.x + 180, y: ctx.y - 20, w: 280, h: poolFloorY - (ctx.y - 20) });
          addRingArc(ctx, ctx.x + 255, ctx.y - 20, 2, 110, 22);
          addGround(ctx, ctx.x + 460, ctx.y, 200);
          ctx.level.sizePads.push({ x: ctx.x + 495, y: ctx.y - 22, w: 60, h: 22, mode: 'normal' });
          return { x: ctx.x + 660, y: ctx.y };
        },
      },
      {
        name: 'Submerged Spike Trench',
        build: (ctx) => {
          const poolFloorY = ctx.y + 115;
          addGround(ctx, ctx.x, ctx.y, 180);
          addGround(ctx, ctx.x + 180, poolFloorY, 300);
          ctx.level.waterZones.push({ x: ctx.x + 180, y: ctx.y + 8, w: 300, h: poolFloorY - (ctx.y + 8) });
          ctx.level.spikes.push({ x: ctx.x + 290, y: poolFloorY - 26, w: 72, h: 26, dir: 'up' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 326, y: ctx.y + 24 });
          addGround(ctx, ctx.x + 480, ctx.y, 180);
          return { x: ctx.x + 660, y: ctx.y };
        },
      },
      {
        name: 'Aqua Spring Launch',
        build: (ctx) => {
          const highY = clampY(ctx.y - 120);
          addGround(ctx, ctx.x, ctx.y, 240);
          ctx.level.waterZones.push({ x: ctx.x + 60, y: ctx.y - 55, w: 150, h: 55 });
          ctx.level.springs.push({ x: ctx.x + 165, y: ctx.y - 26, w: 54, h: 26 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 250, y: highY - 52 });
          addGround(ctx, ctx.x + 290, highY, 200);
          return { x: ctx.x + 490, y: highY };
        },
      },
      {
        name: 'Aqua Ferry Bridge',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          ctx.level.waterZones.push({ x: ctx.x + 160, y: ctx.y + 40, w: 340, h: 140 });
          addGround(ctx, ctx.x + 160, ctx.y + 160, 340);
          ctx.level.platforms.push({
            id: ctx.uid('mov'),
            x: ctx.x + 195,
            y: ctx.y + 10,
            w: 115,
            h: 24,
            kind: 'moving',
            endX: ctx.x + 355,
            endY: ctx.y + 10,
            speed: 1.45,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 330, y: ctx.y - 45 });
          addGround(ctx, ctx.x + 500, ctx.y, 180);
          return { x: ctx.x + 680, y: ctx.y };
        },
      },
      {
        name: 'Tidal Basin Descent',
        build: (ctx) => {
          const y2 = clampY(ctx.y + 70);
          addGround(ctx, ctx.x, ctx.y, 180);
          addGround(ctx, ctx.x + 180, y2 + 40, 260);
          ctx.level.waterZones.push({ x: ctx.x + 180, y: y2 - 12, w: 260, h: 52 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 310, y: y2 - 36 });
          addGround(ctx, ctx.x + 440, y2, 180);
          return { x: ctx.x + 620, y: y2 };
        },
      },
    ],
  },

  // ==================== WORLD 5: CLOCKWORK SAWMILL (7 chunks) ====================
  {
    worldId: 5,
    chunks: [
      {
        name: 'Tracked Saw Corridor',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 460);
          ctx.level.sawblades.push({
            x1: ctx.x + 140,
            y1: ctx.y - 26,
            x2: ctx.x + 320,
            y2: ctx.y - 26,
            radius: 24,
            speed: 2.0 + ctx.worldDiff * 1.1,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 230, y: ctx.y - 86 });
          return { x: ctx.x + 460, y: ctx.y };
        },
      },
      {
        name: 'Vertical Saw Gate',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 420);
          ctx.level.sawblades.push({
            x1: ctx.x + 210,
            y1: ctx.y - 120,
            x2: ctx.x + 210,
            y2: ctx.y - 26,
            radius: 24,
            speed: 2.2 + ctx.worldDiff * 1.2,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 210, y: ctx.y - 160 });
          return { x: ctx.x + 420, y: ctx.y };
        },
      },
      {
        name: 'Crumbling Bridge Sprint',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          addGround(ctx, ctx.x + 195, ctx.y, 95, 'crumbling');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 242, y: ctx.y - 48 });
          addGround(ctx, ctx.x + 330, ctx.y, 95, 'crumbling');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 377, y: ctx.y - 48 });
          addGround(ctx, ctx.x + 465, ctx.y, 180);
          return { x: ctx.x + 645, y: ctx.y };
        },
      },
      {
        name: 'Saw & Crumble Rhythm',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          addGround(ctx, ctx.x + 200, ctx.y, 130, 'crumbling');
          ctx.level.sawblades.push({
            x1: ctx.x + 265,
            y1: ctx.y - 115,
            x2: ctx.x + 265,
            y2: ctx.y - 24,
            radius: 22,
            speed: 2.3 + ctx.worldDiff,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 265, y: ctx.y - 68 });
          addGround(ctx, ctx.x + 380, ctx.y, 180);
          return { x: ctx.x + 560, y: ctx.y };
        },
      },
      {
        name: 'Double Pendulum Saws',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 580);
          ctx.level.sawblades.push({
            x1: ctx.x + 180,
            y1: ctx.y - 125,
            x2: ctx.x + 180,
            y2: ctx.y - 25,
            radius: 22,
            speed: 2.4,
            phase: 0,
          });
          ctx.level.sawblades.push({
            x1: ctx.x + 390,
            y1: ctx.y - 125,
            x2: ctx.x + 390,
            y2: ctx.y - 25,
            radius: 22,
            speed: 2.4,
            phase: Math.PI,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 285, y: ctx.y - 64 });
          return { x: ctx.x + 580, y: ctx.y };
        },
      },
      {
        name: 'Spring Past Sawblade',
        build: (ctx) => {
          const highY = clampY(ctx.y - 120);
          addGround(ctx, ctx.x, ctx.y, 220);
          ctx.level.springs.push({ x: ctx.x + 145, y: ctx.y - 26, w: 54, h: 26 });
          ctx.level.sawblades.push({
            x1: ctx.x + 235,
            y1: ctx.y - 150,
            x2: ctx.x + 235,
            y2: ctx.y - 50,
            radius: 22,
            speed: 2.1,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 265, y: highY - 55 });
          addGround(ctx, ctx.x + 290, highY, 200);
          return { x: ctx.x + 490, y: highY };
        },
      },
      {
        name: 'Clockwork Moving Step',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          ctx.level.platforms.push({
            id: ctx.uid('mov'),
            x: ctx.x + 205,
            y: ctx.y,
            w: 115,
            h: 24,
            kind: 'moving',
            endX: ctx.x + 345,
            endY: ctx.y,
            speed: 1.7,
          });
          ctx.level.sawblades.push({
            x1: ctx.x + 325,
            y1: ctx.y - 120,
            x2: ctx.x + 325,
            y2: ctx.y - 36,
            radius: 20,
            speed: 2.1,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 325, y: ctx.y - 72 });
          addGround(ctx, ctx.x + 505, ctx.y, 180);
          return { x: ctx.x + 685, y: ctx.y };
        },
      },
    ],
  },

  // ==================== WORLD 6: CRYSTAL CAVERNS (7 chunks) ====================
  {
    worldId: 6,
    chunks: [
      {
        name: 'Gravity Flip Ceiling Run',
        build: (ctx) => {
          const ceilY = Math.max(120, ctx.y - 220);
          addGround(ctx, ctx.x, ctx.y, 210);
          ctx.level.gravityFlippers.push({ x: ctx.x + 120, y: ctx.y - 46, w: 54, h: 46, targetDir: -1 });
          // Ceiling deck
          addGround(ctx, ctx.x + 120, ceilY, 360, 'brick');
          addRingArc(ctx, ctx.x + 240, ceilY + 86, 2, 100, -18);
          ctx.level.gravityFlippers.push({ x: ctx.x + 410, y: ceilY + 34, w: 54, h: 46, targetDir: 1 });
          addGround(ctx, ctx.x + 410, ctx.y, 220);
          return { x: ctx.x + 630, y: ctx.y };
        },
      },
      {
        name: 'Crystal Ice Slide',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          addGround(ctx, ctx.x + 190, ctx.y, 260, 'ice');
          ctx.level.spikes.push({ x: ctx.x + 300, y: ctx.y - 26, w: 56, h: 26, dir: 'up' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 328, y: ctx.y - 84 });
          addGround(ctx, ctx.x + 485, ctx.y, 170);
          return { x: ctx.x + 655, y: ctx.y };
        },
      },
      {
        name: 'Ice Hop Precision',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 150);
          addGround(ctx, ctx.x + 210, clampY(ctx.y - 40), 115, 'ice');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 267, y: clampY(ctx.y - 40) - 44 });
          addGround(ctx, ctx.x + 385, ctx.y, 180);
          return { x: ctx.x + 565, y: ctx.y };
        },
      },
      {
        name: 'Cavern Spring & Ice',
        build: (ctx) => {
          const highY = clampY(ctx.y - 135);
          addGround(ctx, ctx.x, ctx.y, 200);
          ctx.level.springs.push({ x: ctx.x + 130, y: ctx.y - 26, w: 54, h: 26 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 230, y: highY - 52 });
          addGround(ctx, ctx.x + 260, highY, 240, 'ice');
          return { x: ctx.x + 500, y: highY };
        },
      },
      {
        name: 'Inverted Spike Dodge',
        build: (ctx) => {
          const ceilY = Math.max(120, ctx.y - 220);
          addGround(ctx, ctx.x, ctx.y, 200);
          ctx.level.gravityFlippers.push({ x: ctx.x + 120, y: ctx.y - 46, w: 54, h: 46, targetDir: -1 });
          addGround(ctx, ctx.x + 110, ceilY, 420, 'brick');
          ctx.level.spikes.push({ x: ctx.x + 260, y: ceilY + 34, w: 64, h: 26, dir: 'down' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 292, y: ceilY + 96 });
          ctx.level.gravityFlippers.push({ x: ctx.x + 460, y: ceilY + 34, w: 54, h: 46, targetDir: 1 });
          addGround(ctx, ctx.x + 460, ctx.y, 210);
          return { x: ctx.x + 670, y: ctx.y };
        },
      },
      {
        name: 'Crystal Moving Ice',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          ctx.level.platforms.push({
            id: ctx.uid('mov'),
            x: ctx.x + 205,
            y: ctx.y,
            w: 115,
            h: 24,
            kind: 'moving',
            endX: ctx.x + 350,
            endY: ctx.y - 30,
            speed: 1.65,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 335, y: ctx.y - 68 });
          addGround(ctx, ctx.x + 510, ctx.y, 180, 'ice');
          return { x: ctx.x + 690, y: ctx.y };
        },
      },
      {
        name: 'Prism Dual Step',
        build: (ctx) => {
          const y2 = clampY(ctx.y + 60);
          addGround(ctx, ctx.x, ctx.y, 180, 'ice');
          addGround(ctx, ctx.x + 260, y2, 260, 'ice');
          ctx.level.enemies.push({
            id: ctx.uid('enemy'),
            x: ctx.x + 390,
            y: y2 - 20,
            size: 40,
            minX: ctx.x + 295,
            maxX: ctx.x + 485,
            speed: 115,
            armored: false,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 390, y: y2 - 74 });
          return { x: ctx.x + 520, y: y2 };
        },
      },
    ],
  },

  // ==================== WORLD 7: WINDMILL PEAKS (6 chunks) ====================
  {
    worldId: 7,
    chunks: [
      {
        name: 'Updraft Wind Elevator',
        build: (ctx) => {
          const topY = clampY(ctx.y - 180);
          addGround(ctx, ctx.x, ctx.y, 200);
          ctx.level.windTunnels.push({ x: ctx.x + 200, y: topY - 40, w: 120, h: ctx.y - topY + 120, vx: 60, vy: -2200 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 260, y: (ctx.y + topY) / 2 });
          addGround(ctx, ctx.x + 340, topY, 210);
          return { x: ctx.x + 550, y: topY };
        },
      },
      {
        name: 'Tailwind Sky Leap',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 170);
          ctx.level.windTunnels.push({ x: ctx.x + 170, y: ctx.y - 160, w: 220, h: 180, vx: 650, vy: -1400 });
          addRingArc(ctx, ctx.x + 225, ctx.y - 50, 2, 105, 36);
          addGround(ctx, ctx.x + 420, ctx.y, 190);
          return { x: ctx.x + 610, y: ctx.y };
        },
      },
      {
        name: 'Sky Island Spring Chain',
        build: (ctx) => {
          const midY = clampY(ctx.y - 110);
          addGround(ctx, ctx.x, ctx.y, 180);
          ctx.level.springs.push({ x: ctx.x + 115, y: ctx.y - 26, w: 54, h: 26 });
          addGround(ctx, ctx.x + 250, midY, 130, 'brick');
          ctx.level.springs.push({ x: ctx.x + 290, y: midY - 26, w: 54, h: 26 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 320, y: midY - 125 });
          addGround(ctx, ctx.x + 450, ctx.y, 190);
          return { x: ctx.x + 640, y: ctx.y };
        },
      },
      {
        name: 'Wind & Saw Weave',
        build: (ctx) => {
          const topY = clampY(ctx.y - 140);
          addGround(ctx, ctx.x, ctx.y, 190);
          ctx.level.windTunnels.push({ x: ctx.x + 190, y: topY - 40, w: 130, h: ctx.y - topY + 100, vx: 50, vy: -2150 });
          ctx.level.sawblades.push({
            x1: ctx.x + 335,
            y1: topY - 110,
            x2: ctx.x + 335,
            y2: topY - 25,
            radius: 22,
            speed: 2.3,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 255, y: topY - 20 });
          addGround(ctx, ctx.x + 355, topY, 210);
          return { x: ctx.x + 565, y: topY };
        },
      },
      {
        name: 'Cloud Crumble Ridge',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 150);
          addGround(ctx, ctx.x + 195, ctx.y - 30, 105, 'crumbling');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 247, y: ctx.y - 78 });
          addGround(ctx, ctx.x + 345, ctx.y - 60, 105, 'crumbling');
          addGround(ctx, ctx.x + 495, ctx.y - 30, 180);
          return { x: ctx.x + 675, y: ctx.y - 30 };
        },
      },
      {
        name: 'Peak Descent Draft',
        build: (ctx) => {
          const y2 = clampY(ctx.y + 110);
          addGround(ctx, ctx.x, ctx.y, 180);
          ctx.level.windTunnels.push({ x: ctx.x + 200, y: ctx.y - 40, w: 120, h: 180, vx: 120, vy: -950 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 260, y: ctx.y + 20 });
          addGround(ctx, ctx.x + 340, y2, 200);
          return { x: ctx.x + 540, y: y2 };
        },
      },
    ],
  },

  // ==================== WORLD 8: MAGMA FOUNDRY (6 chunks) ====================
  {
    worldId: 8,
    chunks: [
      {
        name: 'Oscillating Lava Pit',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 170);
          addGround(ctx, ctx.x + 170, ctx.y + 110, 240);
          ctx.level.lavaZones.push({ x: ctx.x + 170, y: ctx.y + 52, w: 240, h: 90, oscillateAmp: 18, oscillateSpeed: 1.5 });
          addGround(ctx, ctx.x + 240, ctx.y - 24, 95, 'crumbling');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 287, y: ctx.y - 76 });
          addGround(ctx, ctx.x + 410, ctx.y, 180);
          return { x: ctx.x + 590, y: ctx.y };
        },
      },
      {
        name: 'Armored Guard Bridge',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 460);
          ctx.level.enemies.push({
            id: ctx.uid('armor'),
            x: ctx.x + 230,
            y: ctx.y - 20,
            size: 40,
            minX: ctx.x + 120,
            maxX: ctx.x + 340,
            speed: 110 + ctx.worldDiff * 55,
            armored: true,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 230, y: ctx.y - 94 });
          return { x: ctx.x + 460, y: ctx.y };
        },
      },
      {
        name: 'Foundry Spring Vault',
        build: (ctx) => {
          const highY = clampY(ctx.y - 120);
          addGround(ctx, ctx.x, ctx.y, 190);
          ctx.level.springs.push({ x: ctx.x + 120, y: ctx.y - 26, w: 54, h: 26 });
          ctx.level.lavaZones.push({ x: ctx.x + 190, y: ctx.y + 60, w: 180, h: 90 });
          addGround(ctx, ctx.x + 190, ctx.y + 140, 180);
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 280, y: highY - 58 });
          addGround(ctx, ctx.x + 370, highY, 200);
          return { x: ctx.x + 570, y: highY };
        },
      },
      {
        name: 'Fast Crumble Magma Run',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 150);
          ctx.level.lavaZones.push({ x: ctx.x + 150, y: ctx.y + 65, w: 320, h: 90 });
          addGround(ctx, ctx.x + 150, ctx.y + 145, 320);
          addGround(ctx, ctx.x + 190, ctx.y, 88, 'crumbling');
          addGround(ctx, ctx.x + 335, ctx.y, 88, 'crumbling');
          addRingArc(ctx, ctx.x + 235, ctx.y, 2, 145, 30);
          addGround(ctx, ctx.x + 470, ctx.y, 170);
          return { x: ctx.x + 640, y: ctx.y };
        },
      },
      {
        name: 'Foundry Moving Shuttle',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          ctx.level.lavaZones.push({ x: ctx.x + 160, y: ctx.y + 65, w: 310, h: 90 });
          addGround(ctx, ctx.x + 160, ctx.y + 145, 310);
          ctx.level.platforms.push({
            id: ctx.uid('mov'),
            x: ctx.x + 195,
            y: ctx.y,
            w: 110,
            h: 24,
            kind: 'moving',
            endX: ctx.x + 340,
            endY: ctx.y,
            speed: 1.85,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 315, y: ctx.y - 54 });
          addGround(ctx, ctx.x + 470, ctx.y, 180);
          return { x: ctx.x + 650, y: ctx.y };
        },
      },
      {
        name: 'Forge Saw & Armor',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 520);
          ctx.level.sawblades.push({
            x1: ctx.x + 165,
            y1: ctx.y - 125,
            x2: ctx.x + 165,
            y2: ctx.y - 25,
            radius: 22,
            speed: 2.5,
          });
          ctx.level.enemies.push({
            id: ctx.uid('armor'),
            x: ctx.x + 355,
            y: ctx.y - 20,
            size: 40,
            minX: ctx.x + 250,
            maxX: ctx.x + 450,
            speed: 120,
            armored: true,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 355, y: ctx.y - 95 });
          return { x: ctx.x + 520, y: ctx.y };
        },
      },
    ],
  },

  // ==================== WORLD 9: NEON CYBER GRID (6 chunks) ====================
  {
    worldId: 9,
    chunks: [
      {
        name: 'Timed Laser Corridor',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 460);
          addGround(ctx, ctx.x + 180, ctx.y - 130, 100, 'brick');
          ctx.level.laserGates.push({
            x1: ctx.x + 230,
            y1: ctx.y - 96,
            x2: ctx.x + 230,
            y2: ctx.y,
            onTime: 1.15,
            offTime: 1.35,
            phase: ctx.rng() * 1.5,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 230, y: ctx.y - 165 });
          return { x: ctx.x + 460, y: ctx.y };
        },
      },
      {
        name: 'Speed Boost Highway',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 580);
          ctx.level.speedRings.push({ x: ctx.x + 130, y: ctx.y - 36, dir: 1 });
          ctx.level.spikes.push({ x: ctx.x + 260, y: ctx.y - 28, w: 68, h: 28, dir: 'up' });
          addRingArc(ctx, ctx.x + 245, ctx.y - 52, 2, 95, 36);
          return { x: ctx.x + 580, y: ctx.y };
        },
      },
      {
        name: 'Portal Teleporter Hop',
        build: (ctx) => {
          const topY = clampY(ctx.y - 130);
          const idA = ctx.uid('tpA');
          const idB = ctx.uid('tpB');
          addGround(ctx, ctx.x, ctx.y, 230);
          ctx.level.teleporters.push({ id: idA, pairId: idB, x: ctx.x + 165, y: ctx.y - 36, color: '#22D3EE' });
          addGround(ctx, ctx.x + 310, topY, 260);
          ctx.level.teleporters.push({ id: idB, pairId: idA, x: ctx.x + 370, y: topY - 36, color: '#A855F7' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 480, y: topY - 46 });
          return { x: ctx.x + 570, y: topY };
        },
      },
      {
        name: 'Cyber Laser & Moving Grid',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 170);
          ctx.level.platforms.push({
            id: ctx.uid('mov'),
            x: ctx.x + 210,
            y: ctx.y,
            w: 115,
            h: 24,
            kind: 'moving',
            endX: ctx.x + 350,
            endY: ctx.y,
            speed: 1.85,
          });
          addGround(ctx, ctx.x + 280, ctx.y - 130, 80, 'brick');
          ctx.level.laserGates.push({
            x1: ctx.x + 320,
            y1: ctx.y - 96,
            x2: ctx.x + 320,
            y2: ctx.y,
            onTime: 1.0,
            offTime: 1.4,
          });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 320, y: ctx.y - 48 });
          addGround(ctx, ctx.x + 510, ctx.y, 180);
          return { x: ctx.x + 690, y: ctx.y };
        },
      },
      {
        name: 'Dual Laser Pulse',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 560);
          addGround(ctx, ctx.x + 160, ctx.y - 130, 240, 'brick');
          ctx.level.laserGates.push({ x1: ctx.x + 200, y1: ctx.y - 96, x2: ctx.x + 200, y2: ctx.y, onTime: 1.1, offTime: 1.2, phase: 0 });
          ctx.level.laserGates.push({ x1: ctx.x + 360, y1: ctx.y - 96, x2: ctx.x + 360, y2: ctx.y, onTime: 1.1, offTime: 1.2, phase: 1.15 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 280, y: ctx.y - 44 });
          return { x: ctx.x + 560, y: ctx.y };
        },
      },
      {
        name: 'Neon Spring Teleport',
        build: (ctx) => {
          const highY = clampY(ctx.y - 125);
          addGround(ctx, ctx.x, ctx.y, 200);
          ctx.level.springs.push({ x: ctx.x + 130, y: ctx.y - 26, w: 54, h: 26 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 235, y: highY - 56 });
          addGround(ctx, ctx.x + 275, highY, 220);
          ctx.level.speedRings.push({ x: ctx.x + 375, y: highY - 36, dir: 1 });
          return { x: ctx.x + 495, y: highY };
        },
      },
    ],
  },

  // ==================== WORLD 10: RED CITADEL OVERDRIVE (6 master remix chunks) ====================
  {
    worldId: 10,
    chunks: [
      {
        name: 'Overdrive Saw & Crumble',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          ctx.level.lavaZones.push({ x: ctx.x + 160, y: ctx.y + 70, w: 330, h: 90 });
          addGround(ctx, ctx.x + 160, ctx.y + 150, 330);
          addGround(ctx, ctx.x + 195, ctx.y, 92, 'crumbling');
          ctx.level.sawblades.push({ x1: ctx.x + 240, y1: ctx.y - 125, x2: ctx.x + 240, y2: ctx.y - 25, radius: 22, speed: 2.7 });
          addGround(ctx, ctx.x + 345, ctx.y, 92, 'crumbling');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 390, y: ctx.y - 54 });
          addGround(ctx, ctx.x + 490, ctx.y, 180);
          return { x: ctx.x + 670, y: ctx.y };
        },
      },
      {
        name: 'Citadel Gravity & Laser',
        build: (ctx) => {
          const ceilY = Math.max(120, ctx.y - 220);
          addGround(ctx, ctx.x, ctx.y, 200);
          ctx.level.gravityFlippers.push({ x: ctx.x + 120, y: ctx.y - 46, w: 54, h: 46, targetDir: -1 });
          addGround(ctx, ctx.x + 110, ceilY, 420, 'brick');
          ctx.level.sawblades.push({ x1: ctx.x + 270, y1: ceilY + 34, x2: ctx.x + 340, y2: ceilY + 34, radius: 20, speed: 2.6 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 305, y: ceilY + 95 });
          ctx.level.gravityFlippers.push({ x: ctx.x + 460, y: ceilY + 34, w: 54, h: 46, targetDir: 1 });
          addGround(ctx, ctx.x + 460, ctx.y, 210);
          return { x: ctx.x + 670, y: ctx.y };
        },
      },
      {
        name: 'Citadel Wind & Spring',
        build: (ctx) => {
          const topY = clampY(ctx.y - 165);
          addGround(ctx, ctx.x, ctx.y, 180);
          ctx.level.springs.push({ x: ctx.x + 115, y: ctx.y - 26, w: 54, h: 26 });
          ctx.level.windTunnels.push({ x: ctx.x + 200, y: topY - 40, w: 120, h: ctx.y - topY + 80, vx: 80, vy: -2100 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 260, y: topY - 35 });
          addGround(ctx, ctx.x + 345, topY, 220);
          return { x: ctx.x + 565, y: topY };
        },
      },
      {
        name: 'Overdrive Armor Gauntlet',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 560);
          ctx.level.speedRings.push({ x: ctx.x + 95, y: ctx.y - 36, dir: 1 });
          ctx.level.enemies.push({
            id: ctx.uid('armor'),
            x: ctx.x + 265,
            y: ctx.y - 20,
            size: 40,
            minX: ctx.x + 180,
            maxX: ctx.x + 360,
            speed: 135,
            armored: true,
          });
          ctx.level.laserGates.push({ x1: ctx.x + 430, y1: ctx.y - 96, x2: ctx.x + 430, y2: ctx.y, onTime: 1.0, offTime: 1.3 });
          addGround(ctx, ctx.x + 390, ctx.y - 130, 80, 'brick');
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 265, y: ctx.y - 96 });
          return { x: ctx.x + 560, y: ctx.y };
        },
      },
      {
        name: 'Citadel Portal Blitz',
        build: (ctx) => {
          const idA = ctx.uid('tpA');
          const idB = ctx.uid('tpB');
          const highY = clampY(ctx.y - 120);
          addGround(ctx, ctx.x, ctx.y, 220);
          ctx.level.teleporters.push({ id: idA, pairId: idB, x: ctx.x + 155, y: ctx.y - 36, color: '#FF2E4C' });
          addGround(ctx, ctx.x + 290, highY, 290, 'ice');
          ctx.level.teleporters.push({ id: idB, pairId: idA, x: ctx.x + 345, y: highY - 36, color: '#FACC15' });
          ctx.level.spikes.push({ x: ctx.x + 440, y: highY - 26, w: 54, h: 26, dir: 'up' });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 467, y: highY - 82 });
          return { x: ctx.x + 580, y: highY };
        },
      },
      {
        name: 'Red Citadel Final Sprint',
        build: (ctx) => {
          addGround(ctx, ctx.x, ctx.y, 160);
          ctx.level.platforms.push({
            id: ctx.uid('mov'),
            x: ctx.x + 205,
            y: ctx.y,
            w: 110,
            h: 24,
            kind: 'moving',
            endX: ctx.x + 345,
            endY: ctx.y - 35,
            speed: 2.0,
          });
          ctx.level.sawblades.push({ x1: ctx.x + 330, y1: ctx.y - 135, x2: ctx.x + 330, y2: ctx.y - 45, radius: 22, speed: 2.6 });
          ctx.level.rings.push({ id: ctx.nextRingId(), x: ctx.x + 330, y: ctx.y - 82 });
          addGround(ctx, ctx.x + 505, ctx.y, 190);
          return { x: ctx.x + 695, y: ctx.y };
        },
      },
    ],
  },
];
