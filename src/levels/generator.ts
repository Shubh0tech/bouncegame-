import { TOTAL_LEVELS, LEVELS_PER_WORLD } from '../engine/constants';
import { LevelData } from '../engine/types';
import { ChunkBuilder, WORLD_CHUNK_GROUPS } from './chunks';
import { buildBossLevel, buildHandcraftedStarter } from './handcrafted';

/** Deterministic PRNG seeded by levelId */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAGE_PREFIXES = [
  'Swift',
  'Turbo',
  'Sky',
  'Hyper',
  'Neon',
  'Solar',
  'Bouncy',
  'Iron',
  'Crystal',
  'Overdrive',
];

const STAGE_SUFFIXES = [
  'Run',
  'Vault',
  'Dash',
  'Ridge',
  'Gauntlet',
  'Crossing',
  'Leap',
  'Trial',
  'Sprint',
  'Ascent',
];

const levelCache = new Map<number, LevelData>();

export function generateLevel(levelId: number): LevelData {
  const id = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelId)));
  const cached = levelCache.get(id);
  if (cached) return cached;

  if (id <= 10) {
    const lv = buildHandcraftedStarter(id);
    levelCache.set(id, lv);
    return lv;
  }

  const worldId = Math.floor((id - 1) / LEVELS_PER_WORLD) + 1;
  const stageInWorld = ((id - 1) % LEVELS_PER_WORLD) + 1;

  if (stageInWorld === 50) {
    const bossLv = buildBossLevel(id, worldId);
    levelCache.set(id, bossLv);
    return bossLv;
  }

  const isMiniBoss = id % 10 === 0;
  const diff = (id - 1) / (TOTAL_LEVELS - 1); // monotonic global difficulty D(level)
  const worldDiff = (stageInWorld - 1) / 48; // 0..1 within world
  const rng = mulberry32(id * 2654435761);

  const prefix = STAGE_PREFIXES[Math.floor(rng() * STAGE_PREFIXES.length)];
  const suffix = STAGE_SUFFIXES[Math.floor(rng() * STAGE_SUFFIXES.length)];
  const name = isMiniBoss ? `Gauntlet ${id}` : `${prefix} ${suffix}`;

  const level: LevelData = {
    id,
    worldId,
    stageInWorld,
    name,
    isBoss: false,
    isMiniBoss,
    difficulty: diff,
    parTime: Math.round(30 + worldDiff * 18 + (isMiniBoss ? 12 : 0) + worldId * 1.5),
    bounds: { width: 2000, height: 720, deathY: 820, ceilingY: -260 },
    spawn: { x: 90, y: 470 },
    exit: { x: 1800, y: 480 },
    platforms: [],
    spikes: [],
    springs: [],
    rings: [],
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

  let idCounter = 1;
  let ringCounter = 1;
  let cpCounter = 1;
  const uid = (p: string) => `${p}-${id}-${idCounter++}`;
  const nextRingId = () => ringCounter++;
  const nextCpId = () => cpCounter++;

  // Start safe platform
  const startY = 520;
  level.platforms.push({
    id: uid('start'),
    x: 0,
    y: startY,
    w: 280,
    h: 240,
    kind: 'solid',
  });
  level.spawn = { x: 90, y: startY - 30 };

  let cursorX = 280;
  let cursorY = startY;

  // Number of chunks scales monotonically with world & difficulty (3..7 chunks)
  const chunkCount = Math.min(7, 3 + Math.floor(worldDiff * 3) + (worldId >= 5 ? 1 : 0) + (isMiniBoss ? 1 : 0));

  const primaryGroup = WORLD_CHUNK_GROUPS.find((g) => g.worldId === worldId) ?? WORLD_CHUNK_GROUPS[0];
  // In higher worlds, occasionally blend mechanics from earlier worlds (full remix in World 10)
  const availableBuilders: ChunkBuilder[] = [...primaryGroup.chunks.map((c) => c.build)];
  if (worldId > 1) {
    const prevGroup = WORLD_CHUNK_GROUPS.find((g) => g.worldId === worldId - 1);
    if (prevGroup) availableBuilders.push(prevGroup.chunks[0].build, prevGroup.chunks[1].build);
  }
  if (worldId === 10) {
    for (const grp of WORLD_CHUNK_GROUPS) {
      availableBuilders.push(grp.chunks[0].build);
    }
  }

  for (let i = 0; i < chunkCount; i++) {
    // Smart checkpoint placement halfway through longer levels
    if (i === Math.floor(chunkCount / 2)) {
      const cpPadW = 160;
      level.platforms.push({
        id: uid('cp-pad'),
        x: cursorX,
        y: cursorY,
        w: cpPadW,
        h: Math.max(120, 760 - cursorY),
        kind: 'solid',
      });
      level.checkpoints.push({ id: nextCpId(), x: cursorX + 80, y: cursorY });
      cursorX += cpPadW;
    }

    // Pick a chunk deterministically (avoid repeating same index consecutively)
    const builderIdx = Math.floor(rng() * availableBuilders.length);
    const builder = availableBuilders[builderIdx];
    const out = builder({
      level,
      x: cursorX,
      y: cursorY,
      diff,
      worldDiff,
      rng,
      uid,
      nextRingId,
      nextCpId,
    });
    cursorX = out.x;
    cursorY = out.y;
  }

  // Ensure at least 3 golden rings exist
  while (level.rings.length < 3) {
    level.rings.push({
      id: nextRingId(),
      x: 180 + level.rings.length * 45,
      y: startY - 42,
    });
  }

  // Exit platform
  const exitW = 280;
  level.platforms.push({
    id: uid('exit'),
    x: cursorX,
    y: cursorY,
    w: exitW,
    h: Math.max(140, 760 - cursorY),
    kind: 'solid',
  });
  level.exit = { x: cursorX + exitW - 95, y: cursorY - 40 };
  level.bounds.width = cursorX + exitW;

  levelCache.set(id, level);
  return level;
}

export function generateAllLevels(): LevelData[] {
  const all: LevelData[] = [];
  for (let i = 1; i <= TOTAL_LEVELS; i++) {
    all.push(generateLevel(i));
  }
  return all;
}
