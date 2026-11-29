import { LevelData } from '../engine/types';

/**
 * Handcrafted Tutorial & Signature Stages (Levels 1-10)
 * plus Unique Multi-Phase World Boss Arenas (Levels 50, 100, ..., 500).
 */
export function buildHandcraftedStarter(levelId: number): LevelData {
  const base: Omit<LevelData, 'name' | 'isMiniBoss' | 'parTime' | 'bounds' | 'spawn' | 'exit' | 'platforms' | 'rings'> = {
    id: levelId,
    worldId: 1,
    stageInWorld: levelId,
    isBoss: false,
    difficulty: (levelId - 1) / 499,
    spikes: [],
    springs: [],
    checkpoints: [],
    crates: [],
    waterZones: [],
    lavaZones: [],
    sizePads: [],
    sawblades: [],
    gravityFlippers: [],
    windTunnels: [],
    teleporters: [],
    speedRings: [],
    laserGates: [],
    enemies: [],
  };

  switch (levelId) {
    case 1:
      return {
        ...base,
        name: 'First Roll',
        isMiniBoss: false,
        parTime: 24,
        bounds: { width: 1550, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 1430, y: 500 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 540, h: 220, kind: 'solid' },
          { id: 'p2', x: 640, y: 540, w: 360, h: 220, kind: 'solid' },
          { id: 'p3', x: 760, y: 455, w: 140, h: 36, kind: 'brick' },
          { id: 'p4', x: 1090, y: 540, w: 460, h: 220, kind: 'solid' },
        ],
        rings: [
          { id: 1, x: 260, y: 500 },
          { id: 2, x: 420, y: 500 },
          { id: 3, x: 590, y: 450 },
          { id: 4, x: 830, y: 410 },
          { id: 5, x: 1240, y: 500 },
        ],
      };

    case 2:
      return {
        ...base,
        name: 'Brick Steps',
        isMiniBoss: false,
        parTime: 28,
        bounds: { width: 1750, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 1620, y: 440 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 460, h: 220, kind: 'solid' },
          { id: 'p2', x: 530, y: 480, w: 160, h: 36, kind: 'brick' },
          { id: 'p3', x: 760, y: 410, w: 180, h: 36, kind: 'brick' },
          { id: 'p4', x: 1020, y: 480, w: 680, h: 280, kind: 'solid' },
        ],
        spikes: [{ x: 1240, y: 452, w: 80, h: 28, dir: 'up' }],
        rings: [
          { id: 1, x: 300, y: 500 },
          { id: 2, x: 610, y: 435 },
          { id: 3, x: 850, y: 365 },
          { id: 4, x: 1280, y: 390 },
          { id: 5, x: 1470, y: 440 },
        ],
      };

    case 3:
      return {
        ...base,
        name: 'Spring Awakening',
        isMiniBoss: false,
        parTime: 30,
        bounds: { width: 1850, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 1720, y: 340 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 540, h: 220, kind: 'solid' },
          { id: 'p2', x: 620, y: 390, w: 420, h: 370, kind: 'solid' },
          { id: 'p3', x: 1150, y: 520, w: 280, h: 240, kind: 'solid' },
          { id: 'p4', x: 1500, y: 380, w: 350, h: 380, kind: 'solid' },
        ],
        springs: [
          { x: 430, y: 514, w: 56, h: 26 },
          { x: 1340, y: 494, w: 56, h: 26 },
        ],
        spikes: [{ x: 820, y: 362, w: 72, h: 28, dir: 'up' }],
        rings: [
          { id: 1, x: 260, y: 500 },
          { id: 2, x: 520, y: 330 },
          { id: 3, x: 856, y: 300 },
          { id: 4, x: 1240, y: 480 },
          { id: 5, x: 1440, y: 310 },
        ],
      };

    case 4:
      return {
        ...base,
        name: 'Checkpoint Ridge',
        isMiniBoss: false,
        parTime: 34,
        bounds: { width: 2100, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 1970, y: 440 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 480, h: 220, kind: 'solid' },
          { id: 'p2', x: 590, y: 480, w: 340, h: 280, kind: 'solid' },
          { id: 'p3', x: 1040, y: 480, w: 380, h: 280, kind: 'solid' },
          { id: 'p4', x: 1530, y: 480, w: 570, h: 280, kind: 'solid' },
        ],
        checkpoints: [{ id: 1, x: 1120, y: 480 }],
        spikes: [
          { x: 720, y: 452, w: 72, h: 28, dir: 'up' },
          { x: 1690, y: 452, w: 80, h: 28, dir: 'up' },
        ],
        rings: [
          { id: 1, x: 300, y: 500 },
          { id: 2, x: 756, y: 390 },
          { id: 3, x: 985, y: 410 },
          { id: 4, x: 1475, y: 410 },
          { id: 5, x: 1730, y: 390 },
        ],
      };

    case 5:
      return {
        ...base,
        name: 'Square Ambush',
        isMiniBoss: false,
        parTime: 36,
        bounds: { width: 2150, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 2020, y: 500 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 920, h: 220, kind: 'solid' },
          { id: 'p2', x: 1030, y: 470, w: 420, h: 290, kind: 'solid' },
          { id: 'p3', x: 1560, y: 540, w: 590, h: 220, kind: 'solid' },
        ],
        checkpoints: [{ id: 1, x: 1090, y: 470 }],
        enemies: [
          { id: 'e1', x: 540, y: 520, size: 40, minX: 380, maxX: 780, speed: 95, armored: false },
          { id: 'e2', x: 1760, y: 520, size: 40, minX: 1620, maxX: 1920, speed: 110, armored: false },
        ],
        rings: [
          { id: 1, x: 310, y: 500 },
          { id: 2, x: 580, y: 460 },
          { id: 3, x: 975, y: 420 },
          { id: 4, x: 1300, y: 430 },
          { id: 5, x: 1770, y: 455 },
        ],
      };

    case 6:
      return {
        ...base,
        name: 'Bumper Grove',
        isMiniBoss: false,
        parTime: 38,
        bounds: { width: 2250, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 2120, y: 430 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 520, h: 220, kind: 'solid' },
          { id: 'm1', x: 580, y: 500, w: 130, h: 26, kind: 'moving', endX: 780, endY: 500, speed: 1.4 },
          { id: 'p2', x: 960, y: 470, w: 480, h: 290, kind: 'solid' },
          { id: 'p3', x: 1550, y: 470, w: 700, h: 290, kind: 'solid' },
        ],
        springs: [{ x: 420, y: 514, w: 54, h: 26 }],
        checkpoints: [{ id: 1, x: 1020, y: 470 }],
        spikes: [{ x: 1200, y: 442, w: 80, h: 28, dir: 'up' }],
        enemies: [{ id: 'e1', x: 1800, y: 450, size: 40, minX: 1620, maxX: 1980, speed: 105, armored: false }],
        rings: [
          { id: 1, x: 280, y: 500 },
          { id: 2, x: 740, y: 435 },
          { id: 3, x: 1240, y: 380 },
          { id: 4, x: 1495, y: 400 },
          { id: 5, x: 1800, y: 385 },
        ],
      };

    case 7:
      return {
        ...base,
        name: 'Crate Crossing',
        isMiniBoss: false,
        parTime: 40,
        bounds: { width: 2200, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 2070, y: 400 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 640, h: 220, kind: 'solid' },
          { id: 'p2', x: 640, y: 440, w: 500, h: 320, kind: 'solid' },
          { id: 'p3', x: 1240, y: 440, w: 960, h: 320, kind: 'solid' },
        ],
        crates: [
          { id: 'c1', x: 330, y: 492, size: 46 },
          { id: 'c2', x: 1440, y: 392, size: 46 },
        ],
        checkpoints: [{ id: 1, x: 1290, y: 440 }],
        spikes: [{ x: 1680, y: 412, w: 88, h: 28, dir: 'up' }],
        rings: [
          { id: 1, x: 230, y: 500 },
          { id: 2, x: 740, y: 395 },
          { id: 3, x: 960, y: 395 },
          { id: 4, x: 1190, y: 375 },
          { id: 5, x: 1724, y: 345 },
        ],
      };

    case 8:
      return {
        ...base,
        name: 'Shaky Planks',
        isMiniBoss: false,
        parTime: 40,
        bounds: { width: 2250, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 2120, y: 480 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 460, h: 220, kind: 'solid' },
          { id: 'c1', x: 520, y: 520, w: 120, h: 28, kind: 'crumbling', crumbleDelay: 0.55 },
          { id: 'c2', x: 710, y: 500, w: 120, h: 28, kind: 'crumbling', crumbleDelay: 0.55 },
          { id: 'p2', x: 910, y: 520, w: 440, h: 240, kind: 'solid' },
          { id: 'c3', x: 1420, y: 500, w: 120, h: 28, kind: 'crumbling', crumbleDelay: 0.5 },
          { id: 'p3', x: 1620, y: 520, w: 630, h: 240, kind: 'solid' },
        ],
        checkpoints: [{ id: 1, x: 980, y: 520 }],
        enemies: [{ id: 'e1', x: 1850, y: 500, size: 40, minX: 1700, maxX: 2000, speed: 110, armored: false }],
        rings: [
          { id: 1, x: 300, y: 500 },
          { id: 2, x: 580, y: 470 },
          { id: 3, x: 770, y: 450 },
          { id: 4, x: 1480, y: 450 },
          { id: 5, x: 1850, y: 430 },
        ],
      };

    case 9:
      return {
        ...base,
        name: 'Meadow Overdrive',
        isMiniBoss: false,
        parTime: 42,
        bounds: { width: 2450, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 2320, y: 370 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 500, h: 220, kind: 'solid' },
          { id: 'p2', x: 580, y: 410, w: 440, h: 350, kind: 'solid' },
          { id: 'm1', x: 1080, y: 430, w: 125, h: 26, kind: 'moving', endX: 1260, endY: 430, speed: 1.6 },
          { id: 'p3', x: 1440, y: 450, w: 440, h: 310, kind: 'solid' },
          { id: 'p4', x: 1960, y: 410, w: 490, h: 350, kind: 'solid' },
        ],
        springs: [
          { x: 410, y: 514, w: 54, h: 26 },
          { x: 1800, y: 424, w: 54, h: 26 },
        ],
        checkpoints: [{ id: 1, x: 1490, y: 450 }],
        spikes: [{ x: 760, y: 382, w: 80, h: 28, dir: 'up' }],
        enemies: [{ id: 'e1', x: 2140, y: 390, size: 40, minX: 2020, maxX: 2240, speed: 120, armored: false }],
        rings: [
          { id: 1, x: 280, y: 500 },
          { id: 2, x: 510, y: 330 },
          { id: 3, x: 800, y: 315 },
          { id: 4, x: 1230, y: 365 },
          { id: 5, x: 1650, y: 405 },
          { id: 6, x: 2140, y: 330 },
        ],
      };

    default:
      // Level 10: Mini-Boss Challenge Gauntlet!
      return {
        ...base,
        name: 'Meadow Gauntlet!',
        isMiniBoss: true,
        parTime: 46,
        bounds: { width: 2650, height: 720, deathY: 820, ceilingY: -260 },
        spawn: { x: 90, y: 490 },
        exit: { x: 2520, y: 400 },
        platforms: [
          { id: 'p1', x: 0, y: 540, w: 520, h: 220, kind: 'solid' },
          { id: 'c1', x: 590, y: 510, w: 110, h: 28, kind: 'crumbling', crumbleDelay: 0.5 },
          { id: 'p2', x: 780, y: 480, w: 520, h: 280, kind: 'solid' },
          { id: 'm1', x: 1360, y: 470, w: 120, h: 26, kind: 'moving', endX: 1540, endY: 430, speed: 1.65 },
          { id: 'p3', x: 1710, y: 440, w: 940, h: 320, kind: 'solid' },
        ],
        springs: [
          { x: 420, y: 514, w: 54, h: 26 },
          { x: 1790, y: 414, w: 54, h: 26 },
        ],
        checkpoints: [{ id: 1, x: 840, y: 480 }, { id: 2, x: 1740, y: 440 }],
        spikes: [
          { x: 980, y: 452, w: 80, h: 28, dir: 'up' },
          { x: 2050, y: 412, w: 72, h: 28, dir: 'up' },
        ],
        enemies: [
          { id: 'e1', x: 1180, y: 460, size: 40, minX: 1090, maxX: 1270, speed: 120, armored: false },
          { id: 'e2', x: 2260, y: 420, size: 44, minX: 2150, maxX: 2420, speed: 135, armored: false },
        ],
        rings: [
          { id: 1, x: 300, y: 500 },
          { id: 2, x: 645, y: 460 },
          { id: 3, x: 1020, y: 390 },
          { id: 4, x: 1500, y: 370 },
          { id: 5, x: 2086, y: 345 },
          { id: 6, x: 2280, y: 350 },
        ],
      };
  }
}

const BOSS_NAMES: Record<number, string> = {
  1: 'King Meadow Cube',
  2: 'Baron Boing',
  3: 'Crusher Foreman',
  4: 'Abyssal Leviathan',
  5: 'Gearhead Shredder',
  6: 'Prism Overlord',
  7: 'Tempest Titan',
  8: 'Magma Colossus',
  9: 'Cyber Warden',
  10: 'OVERDRIVE EMPEROR',
};

/**
 * Unique Multi-Phase World Boss Arena for every 50th level (50, 100, ..., 500).
 */
export function buildBossLevel(levelId: number, worldId: number): LevelData {
  const isFinal = levelId === 500;
  const arenaW = 1480;
  const floorY = 560;
  const bossSize = isFinal ? 96 : 80;
  const bossHp = isFinal ? 9 : 3 + Math.min(5, Math.floor(worldId * 0.6));

  return {
    id: levelId,
    worldId,
    stageInWorld: 50,
    name: `${BOSS_NAMES[worldId] ?? 'World Boss'}`,
    isBoss: true,
    isMiniBoss: false,
    difficulty: (levelId - 1) / 499,
    parTime: 45 + worldId * 4,
    bounds: { width: arenaW, height: 720, deathY: 820, ceilingY: -260 },
    spawn: { x: 120, y: floorY - 40 },
    exit: { x: arenaW - 95, y: floorY - 40 },
    platforms: [
      { id: 'arena-floor', x: 0, y: floorY, w: arenaW, h: 200, kind: worldId === 6 ? 'ice' : 'solid' },
      // Elevated side ledges for tactical dodging & boss stomps
      { id: 'ledge-l', x: 220, y: floorY - 120, w: 180, h: 24, kind: 'oneway' },
      { id: 'ledge-r', x: arenaW - 400, y: floorY - 120, w: 180, h: 24, kind: 'oneway' },
      { id: 'ledge-mid', x: arenaW / 2 - 110, y: floorY - 210, w: 220, h: 24, kind: 'oneway' },
    ],
    spikes:
      worldId >= 4
        ? [
            { x: 40, y: floorY - 26, w: 48, h: 26, dir: 'up' },
            { x: arenaW - 160, y: floorY - 26, w: 48, h: 26, dir: 'up' },
          ]
        : [],
    springs: [
      { x: 275, y: floorY - 26, w: 54, h: 26 },
      { x: arenaW - 330, y: floorY - 26, w: 54, h: 26 },
    ],
    rings: [
      { id: 1, x: 310, y: floorY - 165 },
      { id: 2, x: arenaW / 2 - 70, y: floorY - 260 },
      { id: 3, x: arenaW / 2 + 70, y: floorY - 260 },
      { id: 4, x: arenaW - 310, y: floorY - 165 },
    ],
    checkpoints: [{ id: 1, x: 175, y: floorY }],
    crates: [],
    waterZones: [],
    lavaZones: [],
    sizePads: [],
    sawblades:
      worldId >= 5
        ? [
            {
              x1: 420,
              y1: floorY - 280,
              x2: arenaW - 420,
              y2: floorY - 280,
              radius: 22,
              speed: 1.6 + worldId * 0.12,
            },
          ]
        : [],
    gravityFlippers: [],
    windTunnels: [],
    teleporters: [],
    speedRings: [],
    laserGates: [],
    enemies: [],
    boss: {
      name: BOSS_NAMES[worldId] ?? 'World Boss',
      x: arenaW / 2,
      y: floorY - bossSize / 2,
      size: bossSize,
      minX: 340,
      maxX: arenaW - 340,
      hp: bossHp,
      worldId,
      isFinalBoss: isFinal,
    },
  };
}
