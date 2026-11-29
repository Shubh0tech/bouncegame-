export type PlatformKind = 'solid' | 'brick' | 'ice' | 'crumbling' | 'moving' | 'oneway';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  // For moving platforms
  endX?: number;
  endY?: number;
  speed?: number;
  phase?: number;
  // For crumbling platforms (seconds before falling)
  crumbleDelay?: number;
}

export type SpikeDir = 'up' | 'down' | 'left' | 'right';

export interface SpikeDef {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: SpikeDir;
}

export interface SpringDef {
  x: number;
  y: number;
  w: number;
  h: number;
  power?: number; // defaults to SPRING_VY
}

export interface RingDef {
  id: number;
  x: number;
  y: number;
}

export interface CheckpointDef {
  id: number;
  x: number;
  y: number;
}

export interface CrateDef {
  id: string;
  x: number;
  y: number;
  size: number;
}

export interface WaterZoneDef {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LavaZoneDef {
  x: number;
  y: number;
  w: number;
  h: number;
  oscillateAmp?: number;
  oscillateSpeed?: number;
}

export interface SizePadDef {
  x: number;
  y: number;
  w: number;
  h: number;
  mode: 'big' | 'normal';
}

export interface SawbladeDef {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  radius: number;
  speed: number;
  phase?: number;
}

export interface GravityFlipperDef {
  x: number;
  y: number;
  w: number;
  h: number;
  targetDir: 1 | -1; // 1 = normal downward, -1 = inverted upward
}

export interface WindTunnelDef {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
}

export interface TeleporterDef {
  id: string;
  pairId: string;
  x: number;
  y: number;
  color: string;
}

export interface SpeedRingDef {
  x: number;
  y: number;
  dir: 1 | -1;
}

export interface LaserGateDef {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  onTime: number;
  offTime: number;
  phase?: number;
}

export interface EnemyDef {
  id: string;
  x: number;
  y: number;
  size: number;
  minX: number;
  maxX: number;
  speed: number;
  armored: boolean;
}

export interface BossDef {
  name: string;
  x: number;
  y: number;
  size: number;
  minX: number;
  maxX: number;
  hp: number;
  worldId: number;
  isFinalBoss: boolean;
}

export interface LevelData {
  id: number; // 1..500
  worldId: number; // 1..10
  stageInWorld: number; // 1..50
  name: string;
  isBoss: boolean;
  isMiniBoss: boolean;
  difficulty: number; // 0..1
  parTime: number; // seconds for 3-star time bonus
  bounds: { width: number; height: number; deathY: number; ceilingY: number };
  spawn: { x: number; y: number };
  exit: { x: number; y: number };
  platforms: PlatformDef[];
  spikes: SpikeDef[];
  springs: SpringDef[];
  rings: RingDef[];
  checkpoints: CheckpointDef[];
  crates: CrateDef[];
  waterZones: WaterZoneDef[];
  lavaZones: LavaZoneDef[];
  sizePads: SizePadDef[];
  sawblades: SawbladeDef[];
  gravityFlippers: GravityFlipperDef[];
  windTunnels: WindTunnelDef[];
  teleporters: TeleporterDef[];
  speedRings: SpeedRingDef[];
  laserGates: LaserGateDef[];
  enemies: EnemyDef[];
  boss?: BossDef;
}

export interface WorldTheme {
  id: number;
  name: string;
  subtitle: string;
  icon: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  groundTop: string;
  groundHighlight: string;
  groundBody: string;
  groundBorder: string;
  accentColor: string;
  pillBg: string;
  bgmRootHz: number;
  bgmScale: number[];
}

export interface BallSkin {
  id: string;
  name: string;
  badge: string;
  unlockType: 'free' | 'stars' | 'level' | 'boss';
  unlockValue: number;
  unlockLabel: string;
  topColor: string;
  midColor: string;
  botColor: string;
  strokeColor: string;
  glowColor?: string;
  pattern?: 'crown' | 'neon' | 'magma' | 'ice' | 'slime' | 'ninja' | 'galaxy' | 'pixel' | 'overdrive';
}

export interface LevelRecord {
  stars: number; // 1..3
  bestTime: number; // seconds
  bestScore: number;
}

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  hapticsEnabled: boolean;
  showTouchControls: 'auto' | 'always' | 'off';
  devLevelJumper: boolean;
}

export interface SaveData {
  unlockedLevel: number; // 1..500
  records: Record<number, LevelRecord>;
  totalRingsCollected: number;
  equippedSkin: string;
  unlockedSkins: string[];
  dailyCompletedDate: string | null;
  dailyStreak: number;
  settings: GameSettings;
}
