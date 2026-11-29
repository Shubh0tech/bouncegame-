import { BALL_SKINS } from '../data/skins';
import { TOTAL_LEVELS } from '../engine/constants';
import { GameSettings, LevelRecord, SaveData } from '../engine/types';

const STORAGE_KEY = 'red_bounce_500_overdrive_save_v1';

const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.7,
  sfxVolume: 0.9,
  hapticsEnabled: true,
  showTouchControls: 'auto',
  devLevelJumper: false,
};

export function createDefaultSave(): SaveData {
  return {
    unlockedLevel: 1,
    records: {},
    totalRingsCollected: 0,
    equippedSkin: 'classic',
    unlockedSkins: ['classic'],
    dailyCompletedDate: null,
    dailyStreak: 0,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const save: SaveData = {
      unlockedLevel: Math.max(1, Math.min(TOTAL_LEVELS, parsed.unlockedLevel ?? 1)),
      records: parsed.records ?? {},
      totalRingsCollected: parsed.totalRingsCollected ?? 0,
      equippedSkin: parsed.equippedSkin ?? 'classic',
      unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : ['classic'],
      dailyCompletedDate: parsed.dailyCompletedDate ?? null,
      dailyStreak: parsed.dailyStreak ?? 0,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
    recomputeSkinUnlocks(save);
    return save;
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTotalStars(save: SaveData): number {
  let total = 0;
  for (const key of Object.keys(save.records)) {
    total += save.records[Number(key)]?.stars ?? 0;
  }
  return total;
}

export function getWorldStars(save: SaveData, worldId: number): number {
  const start = (worldId - 1) * 50 + 1;
  const end = worldId * 50;
  let total = 0;
  for (let id = start; id <= end; id++) {
    total += save.records[id]?.stars ?? 0;
  }
  return total;
}

export function recomputeSkinUnlocks(save: SaveData): string[] {
  const totalStars = getTotalStars(save);
  const newlyUnlocked: string[] = [];
  for (const skin of BALL_SKINS) {
    if (save.unlockedSkins.includes(skin.id)) continue;
    let unlocked = false;
    if (skin.unlockType === 'free') unlocked = true;
    else if (skin.unlockType === 'stars') unlocked = totalStars >= skin.unlockValue;
    else if (skin.unlockType === 'boss' || skin.unlockType === 'level') {
      unlocked = Boolean(save.records[skin.unlockValue]);
    }
    if (unlocked) {
      save.unlockedSkins.push(skin.id);
      newlyUnlocked.push(skin.id);
    }
  }
  return newlyUnlocked;
}

export function recordLevelWin(
  save: SaveData,
  levelId: number,
  stars: number,
  clearTime: number,
  score: number,
  ringsInLevel: number,
  isDaily: boolean
): { newlyUnlockedSkins: string[]; isNewBestTime: boolean } {
  const prev: LevelRecord | undefined = save.records[levelId];
  const isNewBestTime = !prev || clearTime < prev.bestTime;

  save.records[levelId] = {
    stars: Math.max(prev?.stars ?? 0, stars),
    bestTime: prev ? Math.min(prev.bestTime, clearTime) : clearTime,
    bestScore: Math.max(prev?.bestScore ?? 0, score),
  };

  if (levelId >= save.unlockedLevel && levelId < TOTAL_LEVELS) {
    save.unlockedLevel = levelId + 1;
  }
  save.totalRingsCollected += ringsInLevel;

  if (isDaily) {
    const today = getTodayDateKey();
    if (save.dailyCompletedDate !== today) {
      save.dailyStreak += 1;
      save.dailyCompletedDate = today;
    }
  }

  const newlyUnlockedSkins = recomputeSkinUnlocks(save);
  persistSave(save);
  return { newlyUnlockedSkins, isNewBestTime };
}

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDailyLevelId(): number {
  const key = getTodayDateKey();
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Pick a fun, varied stage between 11 and 495 (excluding boss-only arenas for quick daily challenge)
  const candidate = (Math.abs(hash) % 480) + 11;
  return candidate % 50 === 0 ? candidate - 1 : candidate;
}
