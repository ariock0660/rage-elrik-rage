import {
  Checkpoint,
  Coin,
  DOODLE_SHAFT_WIDTH,
  Difficulty,
  DoodleHazard,
  DoodlePlatform,
  DoodlePlatformKind,
  FREEFALL_SHAFT_WIDTH,
  FallingBlock,
  GROUND_ROW,
  LevelData,
  LevelTheme,
  MicroHazard,
  MicroHazardKind,
  MicroPoint,
  MicroProp,
  MicroPropKind,
  MicroTableStyle,
  MovingPlatform,
  PLAYER_HITBOX_H,
  PLAYER_HITBOX_W,
  Spike,
  SpikeBlock,
  TILE_SIZE,
  Tile,
  TileKind,
  WORLD_HEIGHT,
} from './types';

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  shortDesc: string;
  scrollMult: number;
  fallMult: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Facile',
    shortDesc: 'Moins de pièges · 1 checkpoint',
    scrollMult: 0.78,
    fallMult: 0.76,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    shortDesc: 'Moins de pièges · 2 checkpoints',
    scrollMult: 0.89,
    fallMult: 0.88,
  },
  max: {
    id: 'max',
    label: 'Max',
    shortDesc: 'Tous les pièges · 3 checkpoints',
    scrollMult: 1,
    fallMult: 1,
  },
};

export function getCheckpointCountForDifficulty(difficulty: Difficulty): number {
  if (difficulty === 'max') return 3;
  if (difficulty === 'normal') return 2;
  return 1;
}

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'normal', 'max'];

export function getEffectiveSpeed(
  baseSpeed: number,
  difficulty: Difficulty,
  kind: 'scroll' | 'fall'
): number {
  if (baseSpeed <= 0) return 0;
  const cfg = DIFFICULTY_CONFIGS[difficulty];
  return Math.round(baseSpeed * (kind === 'scroll' ? cfg.scrollMult : cfg.fallMult));
}

export const SARCASTIC_QUIPS: string[] = [
  'Aïe, c’était prévisible.',
  'Le sol avait piscine.',
  'Ce bloc te dit bonjour.',
  'Confiance : 0 / 10.',
  'Tu as presque survécu.',
  'Même les nuages rigolent.',
  'Cadeau de la maison !',
  'Encore toi ?',
  'Le drapeau t’attend... ou pas.',
  'Oups, petit détail oublié.',
  'Belle cascade, 2 / 10.',
  'Promis, le prochain est gentil.',
  'Elrik approuve ce fail.',
  'Un saut plein d’optimisme.',
];

export interface LevelMeta {
  index: number;
  name: string;
  difficulty: string;
  theme: LevelTheme;
  underground?: boolean;
  scrollSpeed?: number; // px/s forced left-wall auto-scroll
  freefall?: boolean;
  fallSpeed?: number; // px/s vertical free-fall speed (World 3)
  doodle?: boolean; // Doodle Jump ascending notebook world (World 4)
  doodleHeight?: number; // Total vertical climb height in px
  micro?: boolean; // Micro Machines '96 top-down tabletop racing world (World 5)
  microLaps?: number; // Number of laps required to finish
  microTableStyle?: MicroTableStyle; // Tabletop surface theme
}

const THEME_MEADOW: LevelTheme = {
  skyTop: '#4f86f7',
  skyMid: '#7db7ff',
  skyBot: '#cbe6ff',
  hillLight: '#72c97a',
  hillDark: '#58ad62',
};
const THEME_SPRING: LevelTheme = {
  skyTop: '#38bdf8',
  skyMid: '#7dd3fc',
  skyBot: '#e0f2fe',
  hillLight: '#6ee7b7',
  hillDark: '#34d399',
};
const THEME_AUTUMN: LevelTheme = {
  skyTop: '#f59e0b',
  skyMid: '#fbbf24',
  skyBot: '#fef3c7',
  hillLight: '#a3e635',
  hillDark: '#65a30d',
};
const THEME_DUSK: LevelTheme = {
  skyTop: '#4338ca',
  skyMid: '#818cf8',
  skyBot: '#fbcfe8',
  hillLight: '#4f46e5',
  hillDark: '#3730a3',
};
const THEME_CRIMSON: LevelTheme = {
  skyTop: '#7f1d1d',
  skyMid: '#dc2626',
  skyBot: '#fed7aa',
  hillLight: '#7c2d12',
  hillDark: '#451a03',
};

// Underground cavern themes (rich atmospheric contrast so traps remain ultra-readable)
const THEME_CAVE: LevelTheme = {
  skyTop: '#0f172a',
  skyMid: '#1e293b',
  skyBot: '#334155',
  hillLight: '#475569',
  hillDark: '#1e293b',
};
const THEME_MUSHROOM: LevelTheme = {
  skyTop: '#06282e',
  skyMid: '#0e4a52',
  skyBot: '#155e75',
  hillLight: '#14b8a6',
  hillDark: '#0f3d47',
};
const THEME_CRYSTAL: LevelTheme = {
  skyTop: '#1e1b4b',
  skyMid: '#312e81',
  skyBot: '#4c1d95',
  hillLight: '#7c3aed',
  hillDark: '#2e1065',
};
const THEME_MAGMA: LevelTheme = {
  skyTop: '#1f0d0a',
  skyMid: '#451a03',
  skyBot: '#9a3412',
  hillLight: '#c2410c',
  hillDark: '#290f0a',
};
const THEME_ABYSS: LevelTheme = {
  skyTop: '#140814',
  skyMid: '#3b0724',
  skyBot: '#7f1d1d',
  hillLight: '#9f1239',
  hillDark: '#1f0815',
};

// Free-fall World 3 atmospheric dive themes (bright high altitude → storm → sunset → volcanic → cosmic void)
const THEME_SKY_DIVE: LevelTheme = {
  skyTop: '#0284c7',
  skyMid: '#38bdf8',
  skyBot: '#e0f2fe',
  hillLight: '#bae6fd',
  hillDark: '#0369a1',
};
const THEME_STORM_DIVE: LevelTheme = {
  skyTop: '#0f172a',
  skyMid: '#1e3a5f',
  skyBot: '#475569',
  hillLight: '#38bdf8',
  hillDark: '#0c192c',
};
const THEME_SUNSET_DIVE: LevelTheme = {
  skyTop: '#4c1d95',
  skyMid: '#db2777',
  skyBot: '#fb923c',
  hillLight: '#fde047',
  hillDark: '#3b0764',
};
const THEME_EMBER_DIVE: LevelTheme = {
  skyTop: '#1c0a09',
  skyMid: '#7c2d12',
  skyBot: '#ea580c',
  hillLight: '#fb923c',
  hillDark: '#140504',
};
const THEME_VOID_DIVE: LevelTheme = {
  skyTop: '#090617',
  skyMid: '#2e1065',
  skyBot: '#881337',
  hillLight: '#f43f5e',
  hillDark: '#0f0721',
};

// World 4 Doodle Jump graph-paper notebook themes
// (skyTop = accent ink / card badge, skyMid = paper mid, skyBot = paper bottom, hillLight = grid line, hillDark = outer desk margin)
const THEME_NOTEBOOK: LevelTheme = {
  skyTop: '#16a34a',
  skyMid: '#fbf7e6',
  skyBot: '#f5efd6',
  hillLight: '#b6d8eb',
  hillDark: '#e4dac0',
};
const THEME_BLUEPRINT: LevelTheme = {
  skyTop: '#0284c7',
  skyMid: '#f2f8ff',
  skyBot: '#e5f1ff',
  hillLight: '#b3d4f5',
  hillDark: '#cfe1f5',
};
const THEME_MINT_PAD: LevelTheme = {
  skyTop: '#0d9488',
  skyMid: '#f0fdf7',
  skyBot: '#dcfce7',
  hillLight: '#a7e8cb',
  hillDark: '#c9e8da',
};
const THEME_SUNSET_PAD: LevelTheme = {
  skyTop: '#ea580c',
  skyMid: '#fff6ec',
  skyBot: '#ffe7d1',
  hillLight: '#f3c6a5',
  hillDark: '#ebd0ba',
};
const THEME_LAVENDER_PAD: LevelTheme = {
  skyTop: '#7c3aed',
  skyMid: '#f6f2ff',
  skyBot: '#ebe3ff',
  hillLight: '#cbbaf5',
  hillDark: '#dcd0f5',
};
const THEME_GOLD_PAD: LevelTheme = {
  skyTop: '#ca8a04',
  skyMid: '#fefce8',
  skyBot: '#fef3c7',
  hillLight: '#e8d49b',
  hillDark: '#e6d8b3',
};
const THEME_CORAL_PAD: LevelTheme = {
  skyTop: '#e11d48',
  skyMid: '#fff1f2',
  skyBot: '#ffe4e6',
  hillLight: '#f4b6c2',
  hillDark: '#ebd0d6',
};
const THEME_CHALK_PAD: LevelTheme = {
  skyTop: '#0ea5e9',
  skyMid: '#1e293b',
  skyBot: '#0f172a',
  hillLight: '#334155',
  hillDark: '#0b1120',
};
const THEME_MAGMA_PAD: LevelTheme = {
  skyTop: '#f97316',
  skyMid: '#2b1812',
  skyBot: '#1c0f0a',
  hillLight: '#5c2d1e',
  hillDark: '#120805',
};
const THEME_BOSS_PAD: LevelTheme = {
  skyTop: '#db2777',
  skyMid: '#faf5ff',
  skyBot: '#fce7f3',
  hillLight: '#d8b4fe',
  hillDark: '#e2d0f2',
};

// World 5 Micro Machines '96 tabletop palettes
const THEME_MICRO_WOOD: LevelTheme = {
  skyTop: '#92400e',
  skyMid: '#b45309',
  skyBot: '#78350f',
  hillLight: '#d97706',
  hillDark: '#451a03',
};
const THEME_MICRO_PICNIC: LevelTheme = {
  skyTop: '#dc2626',
  skyMid: '#fef2f2',
  skyBot: '#b91c1c',
  hillLight: '#f87171',
  hillDark: '#7f1d1d',
};
const THEME_MICRO_FELT: LevelTheme = {
  skyTop: '#065f46',
  skyMid: '#047857',
  skyBot: '#064e3b',
  hillLight: '#10b981',
  hillDark: '#022c22',
};
const THEME_MICRO_WORKBENCH: LevelTheme = {
  skyTop: '#334155',
  skyMid: '#475569',
  skyBot: '#1e293b',
  hillLight: '#64748b',
  hillDark: '#0f172a',
};
const THEME_MICRO_NOTEBOOK: LevelTheme = {
  skyTop: '#2563eb',
  skyMid: '#f8fafc',
  skyBot: '#e2e8f0',
  hillLight: '#93c5fd',
  hillDark: '#cbd5e1',
};
const THEME_MICRO_DINER: LevelTheme = {
  skyTop: '#0891b2',
  skyMid: '#ecfeff',
  skyBot: '#155e75',
  hillLight: '#22d3ee',
  hillDark: '#164e63',
};
const THEME_MICRO_GARDEN: LevelTheme = {
  skyTop: '#16a34a',
  skyMid: '#22c55e',
  skyBot: '#15803d',
  hillLight: '#4ade80',
  hillDark: '#14532d',
};
const THEME_MICRO_CORK: LevelTheme = {
  skyTop: '#a16207',
  skyMid: '#ca8a04',
  skyBot: '#713f12',
  hillLight: '#eab308',
  hillDark: '#422006',
};
const THEME_MICRO_GARAGE: LevelTheme = {
  skyTop: '#3f3f46',
  skyMid: '#52525b',
  skyBot: '#27272a',
  hillLight: '#71717a',
  hillDark: '#18181b',
};
const THEME_MICRO_VELVET: LevelTheme = {
  skyTop: '#7e22ce',
  skyMid: '#581c87',
  skyBot: '#3b0764',
  hillLight: '#a855f7',
  hillDark: '#1e1b4b',
};

export const LEVEL_METAS: LevelMeta[] = [
  { index: 0, name: 'Prairie piégée', difficulty: 'Moyen', theme: THEME_MEADOW },
  { index: 1, name: 'Pluie de blocs', difficulty: 'Moyen+', theme: THEME_MEADOW },
  { index: 2, name: 'Pont trompeur', difficulty: 'Difficile-', theme: THEME_SPRING },
  { index: 3, name: 'Arche maudite', difficulty: 'Difficile', theme: THEME_SPRING },
  { index: 4, name: 'Danse fuyante', difficulty: 'Difficile+', theme: THEME_AUTUMN },
  { index: 5, name: 'Escalier traître', difficulty: 'Très difficile-', theme: THEME_AUTUMN },
  { index: 6, name: 'Pluie d’enclumes', difficulty: 'Très difficile', theme: THEME_DUSK },
  { index: 7, name: 'Saut de la foi', difficulty: 'Extrême-', theme: THEME_DUSK },
  { index: 8, name: 'Labyrinthe troll', difficulty: 'Extrême', theme: THEME_CRIMSON },
  { index: 9, name: 'Citadelle d’Elrik', difficulty: 'Cauchemar', theme: THEME_CRIMSON },
  // 10 Underground auto-scroll levels (doubled length + faster chase wall + denser brutal traps)
  { index: 10, name: 'Galerie maudite', difficulty: 'Difficile+', theme: THEME_CAVE, underground: true, scrollSpeed: 76 },
  { index: 11, name: 'Puits des pics', difficulty: 'Très difficile', theme: THEME_CAVE, underground: true, scrollSpeed: 84 },
  { index: 12, name: 'Grotte effondrée', difficulty: 'Très difficile+', theme: THEME_MUSHROOM, underground: true, scrollSpeed: 92 },
  { index: 13, name: 'Voûte d’ombres', difficulty: 'Extrême', theme: THEME_MUSHROOM, underground: true, scrollSpeed: 100 },
  { index: 14, name: 'Mine aux enclumes', difficulty: 'Extrême+', theme: THEME_CRYSTAL, underground: true, scrollSpeed: 107 },
  { index: 15, name: 'Faille fuyante', difficulty: 'Sadique', theme: THEME_CRYSTAL, underground: true, scrollSpeed: 114 },
  { index: 16, name: 'Escalier des enfers', difficulty: 'Sadique+', theme: THEME_MAGMA, underground: true, scrollSpeed: 121 },
  { index: 17, name: 'Couloir infernal', difficulty: 'Infernal', theme: THEME_MAGMA, underground: true, scrollSpeed: 128 },
  { index: 18, name: 'Fosse d’Elrik', difficulty: 'Légendaire', theme: THEME_ABYSS, underground: true, scrollSpeed: 135 },
  { index: 19, name: 'Cœur de lave', difficulty: 'Ultime', theme: THEME_ABYSS, underground: true, scrollSpeed: 142 },
  // 10 World 3 free-fall levels (dodge deadly spike blocks while plunging downward!)
  { index: 20, name: 'Plongeon céleste', difficulty: 'Moyen+', theme: THEME_SKY_DIVE, freefall: true, fallSpeed: 240 },
  { index: 21, name: 'Slalom des nuages', difficulty: 'Difficile-', theme: THEME_SKY_DIVE, freefall: true, fallSpeed: 260 },
  { index: 22, name: 'Tempête d’acier', difficulty: 'Difficile', theme: THEME_STORM_DIVE, freefall: true, fallSpeed: 280 },
  { index: 23, name: 'Pinces de foudre', difficulty: 'Difficile+', theme: THEME_STORM_DIVE, freefall: true, fallSpeed: 300 },
  { index: 24, name: 'Aube écarlate', difficulty: 'Très difficile', theme: THEME_SUNSET_DIVE, freefall: true, fallSpeed: 320 },
  { index: 25, name: 'Tunnel de pics', difficulty: 'Très difficile+', theme: THEME_SUNSET_DIVE, freefall: true, fallSpeed: 340 },
  { index: 26, name: 'Pluie de cendres', difficulty: 'Extrême', theme: THEME_EMBER_DIVE, freefall: true, fallSpeed: 360 },
  { index: 27, name: 'Gorge volcanique', difficulty: 'Sadique', theme: THEME_EMBER_DIVE, freefall: true, fallSpeed: 380 },
  { index: 28, name: 'Gouffre d’Elrik', difficulty: 'Infernal', theme: THEME_VOID_DIVE, freefall: true, fallSpeed: 395 },
  { index: 29, name: 'Chute ultime', difficulty: 'Ultime', theme: THEME_VOID_DIVE, freefall: true, fallSpeed: 415 },
  // 10 World 4 Doodle Jump vertical ascending notebook levels!
  { index: 30, name: 'Carnet à ressorts', difficulty: 'Moyen+', theme: THEME_NOTEBOOK, doodle: true, doodleHeight: 3200 },
  { index: 31, name: 'Sauts en papier', difficulty: 'Difficile-', theme: THEME_BLUEPRINT, doodle: true, doodleHeight: 3600 },
  { index: 32, name: 'Plateformes mobiles', difficulty: 'Difficile', theme: THEME_MINT_PAD, doodle: true, doodleHeight: 4000 },
  { index: 33, name: 'Pièges en carton', difficulty: 'Difficile+', theme: THEME_SUNSET_PAD, doodle: true, doodleHeight: 4400 },
  { index: 34, name: 'Tour du cahier', difficulty: 'Très difficile', theme: THEME_LAVENDER_PAD, doodle: true, doodleHeight: 4800 },
  { index: 35, name: 'Éclairs de ressort', difficulty: 'Très difficile+', theme: THEME_GOLD_PAD, doodle: true, doodleHeight: 5200 },
  { index: 36, name: 'Pics et croquis', difficulty: 'Extrême', theme: THEME_CORAL_PAD, doodle: true, doodleHeight: 5600 },
  { index: 37, name: 'Ascension folle', difficulty: 'Sadique', theme: THEME_CHALK_PAD, doodle: true, doodleHeight: 6000 },
  { index: 38, name: 'Cahier d’Elrik', difficulty: 'Infernal', theme: THEME_MAGMA_PAD, doodle: true, doodleHeight: 6400 },
  { index: 39, name: 'Sommet ultime', difficulty: 'Ultime', theme: THEME_BOSS_PAD, doodle: true, doodleHeight: 6800 },
  // 10 World 5 Micro Machines '96 tabletop racing circuits!
  { index: 40, name: 'Bureau d’Elrik', difficulty: 'Moyen+', theme: THEME_MICRO_WOOD, micro: true, microLaps: 2, microTableStyle: 'wood' },
  { index: 41, name: 'Table du petit-déj', difficulty: 'Difficile-', theme: THEME_MICRO_PICNIC, micro: true, microLaps: 2, microTableStyle: 'picnic' },
  { index: 42, name: 'Tapis de billard', difficulty: 'Difficile', theme: THEME_MICRO_FELT, micro: true, microLaps: 2, microTableStyle: 'felt' },
  { index: 43, name: 'Atelier bricolage', difficulty: 'Difficile+', theme: THEME_MICRO_WORKBENCH, micro: true, microLaps: 2, microTableStyle: 'workbench' },
  { index: 44, name: 'Trousse d’école', difficulty: 'Très difficile', theme: THEME_MICRO_NOTEBOOK, micro: true, microLaps: 3, microTableStyle: 'notebook' },
  { index: 45, name: 'Comptoir rétro', difficulty: 'Très difficile+', theme: THEME_MICRO_DINER, micro: true, microLaps: 3, microTableStyle: 'diner' },
  { index: 46, name: 'Jardin miniature', difficulty: 'Extrême', theme: THEME_MICRO_GARDEN, micro: true, microLaps: 3, microTableStyle: 'garden' },
  { index: 47, name: 'Circuit de liège', difficulty: 'Sadique', theme: THEME_MICRO_CORK, micro: true, microLaps: 3, microTableStyle: 'cork' },
  { index: 48, name: 'Garage d’Elrik', difficulty: 'Infernal', theme: THEME_MICRO_GARAGE, micro: true, microLaps: 3, microTableStyle: 'garage' },
  { index: 49, name: 'Grand Prix ultime', difficulty: 'Ultime', theme: THEME_MICRO_VELVET, micro: true, microLaps: 3, microTableStyle: 'velvet' },
];

export const LEVEL_COUNT = LEVEL_METAS.length;

const MIN_TERRAIN_ROW = 6; // High summit cliff (y = 288, plenty of sky headroom for jumps/flags/falling blocks)
const MAX_TERRAIN_ROW = 13; // Sunken canyon floor (y = 624, safely above pit death line y = 720)

interface Builder {
  tiles: Tile[];
  spikes: Spike[];
  fallingBlocks: FallingBlock[];
  platforms: MovingPlatform[];
  coins: Coin[];
  signs: { x: number; y: number; text: string }[];
  cursor: number;
  row: number; // Current terrain elevation row (lower = higher altitude)
  startRow: number;
  checkpointX: number;
  checkpointRow: number;
  goalRow: number;
  uid: () => number;
}

function createBuilder(): Builder {
  let id = 1;
  return {
    tiles: [],
    spikes: [],
    fallingBlocks: [],
    platforms: [],
    coins: [],
    signs: [],
    cursor: 0,
    row: GROUND_ROW,
    startRow: GROUND_ROW,
    checkpointX: 0,
    checkpointRow: GROUND_ROW,
    goalRow: GROUND_ROW,
    uid: () => id++,
  };
}

function clampRow(r: number): number {
  return Math.max(MIN_TERRAIN_ROW, Math.min(MAX_TERRAIN_ROW, Math.round(r * 2) / 2));
}

function trapCeilingRow(floorRow: number, heightAbove = 7.2): number {
  return Math.max(0.9, floorRow - heightAbove);
}

function makeTile(
  b: Builder,
  col: number,
  row: number,
  kind: TileKind,
  opts?: { hasGrassTop?: boolean; hasJokeFace?: boolean }
): Tile {
  const isHidden = kind === 'invisible';
  return {
    id: b.uid(),
    x: col * TILE_SIZE,
    y: row * TILE_SIZE,
    w: TILE_SIZE,
    h: TILE_SIZE,
    kind,
    revealed: !isHidden,
    solid: !isHidden,
    hitBump: 0,
    crumbleState: 'idle',
    crumbleTimer: 0,
    vy: 0,
    origY: row * TILE_SIZE,
    hasGrassTop: opts?.hasGrassTop,
    hasJokeFace: opts?.hasJokeFace,
  };
}

function addGround(b: Builder, startCol: number, len: number, topRow = b.row) {
  const rTop = clampRow(topRow);
  for (let c = startCol; c < startCol + len; c++) {
    b.tiles.push(makeTile(b, c, rTop, 'grass', { hasGrassTop: true }));
    for (let r = rTop + 1; r < 15.5; r++) {
      b.tiles.push(makeTile(b, c, r, 'dirt'));
    }
  }
}

function addFloatingLedge(
  b: Builder,
  startCol: number,
  row: number,
  len: number,
  kind: TileKind = 'stone',
  hasGrassTop = false
) {
  for (let c = 0; c < len; c++) {
    b.tiles.push(
      makeTile(b, startCol + c, row, kind, {
        hasGrassTop: hasGrassTop || kind === 'grass',
      })
    );
  }
}

function addSpike(
  b: Builder,
  col: number,
  row: number,
  dir: 'up' | 'down',
  hidden: boolean,
  triggerRadiusX = TILE_SIZE * 1.9,
  triggerRadiusY = TILE_SIZE * 3.5
) {
  const h = 34;
  const w = 40;
  const x = col * TILE_SIZE + (TILE_SIZE - w) / 2;
  const y = dir === 'up' ? (row + 1) * TILE_SIZE - h : row * TILE_SIZE;
  b.spikes.push({
    id: b.uid(),
    x,
    y,
    w,
    h,
    dir,
    hidden,
    triggerRadiusX,
    triggerRadiusY,
    extendProgress: hidden ? 0 : 1,
    triggered: !hidden,
    origY: y,
  });
}

function addFallingBlock(
  b: Builder,
  col: number,
  row: number,
  triggerCol: number,
  opts?: { widthTiles?: number; triggerWidthTiles?: number; requireCoinId?: number; spikedBottom?: boolean }
) {
  const w = (opts?.widthTiles ?? 1) * TILE_SIZE;
  const h = TILE_SIZE;
  const safeRow = Math.max(0.8, row);
  b.fallingBlocks.push({
    id: b.uid(),
    x: col * TILE_SIZE,
    y: safeRow * TILE_SIZE,
    w,
    h,
    origY: safeRow * TILE_SIZE,
    triggerX: triggerCol * TILE_SIZE,
    triggerWidth: (opts?.triggerWidthTiles ?? 2.3) * TILE_SIZE,
    requireCoinId: opts?.requireCoinId,
    state: 'waiting',
    rumbleTimer: 0,
    vy: 0,
    spikedBottom: opts?.spikedBottom ?? true,
  });
}

function addPlatform(
  b: Builder,
  col: number,
  row: number,
  widthTiles: number,
  targetCol: number,
  targetRow: number,
  opts?: { dodgeOnJump?: boolean; speed?: number; oscillate?: boolean; radiusTiles?: number }
) {
  b.platforms.push({
    id: b.uid(),
    x: col * TILE_SIZE,
    y: row * TILE_SIZE,
    w: widthTiles * TILE_SIZE,
    h: 24,
    origX: col * TILE_SIZE,
    origY: row * TILE_SIZE,
    targetX: targetCol * TILE_SIZE,
    targetY: targetRow * TILE_SIZE,
    dodgeOnJump: opts?.dodgeOnJump ?? true,
    dodgeTriggerRadius: (opts?.radiusTiles ?? 3.1) * TILE_SIZE,
    dodged: false,
    moveProgress: 0,
    speed: opts?.speed ?? 3.4,
    oscillateAfterDodge: opts?.oscillate ?? true,
    oscDir: -1,
    vx: 0,
    vy: 0,
  });
}

function addCoin(b: Builder, col: number, row: number, kind: Coin['kind'], label?: string): number {
  const id = b.uid();
  b.coins.push({
    id,
    x: col * TILE_SIZE + TILE_SIZE / 2,
    y: row * TILE_SIZE + TILE_SIZE / 2,
    r: kind === 'mercy' ? 18 : 14,
    kind,
    collected: false,
    label,
    bobOffset: col * 0.7,
  });
  return id;
}

// ── New Vertical Setpieces (100% passable: single jump ~2.3t, double jump ~4.5t) ──

/** Multi-step cliff ascent or descent connecting terrain elevations smoothly. */
function addTerraceSlope(
  b: Builder,
  targetRow: number,
  stepWidth = 3,
  withTraps = true
) {
  const goalR = clampRow(targetRow);
  const diff = goalR - b.row;
  if (Math.abs(diff) < 0.5) return;

  const stepMag = diff < 0 ? -2 : 2; // Max 2 rows per step = comfortable single jump up!
  const steps = Math.ceil(Math.abs(diff) / 2);

  for (let i = 0; i < steps; i++) {
    const nextR = i === steps - 1 ? goalR : clampRow(b.row + stepMag);
    const isRise = nextR < b.row;
    const isCrumbleStep = withTraps && steps >= 2 && i === 1 && !isRise;

    if (isCrumbleStep) {
      addFloatingLedge(b, b.cursor, nextR, stepWidth, 'crumble', true);
    } else {
      addGround(b, b.cursor, stepWidth, nextR);
    }

    if (withTraps && i % 2 === 1 && stepWidth >= 3) {
      addSpike(b, b.cursor + 1.5, nextR - 1, 'up', true, TILE_SIZE * 1.7, TILE_SIZE * 3.2);
    } else if (withTraps && isRise && i === 0) {
      // Sneaky overhead Kaizo block on steep climb edge
      b.tiles.push(makeTile(b, b.cursor + 0.5, nextR - 2.6, 'invisible', { hasJokeFace: true }));
    }
    addCoin(b, b.cursor + stepWidth * 0.5 - 0.5, nextR - 1.5, 'normal');
    b.row = nextR;
    b.cursor += stepWidth;
  }
}

/** Floating ascending/descending sky islands over an open abyss. */
function addSkyIslandChain(
  b: Builder,
  deltas: number[],
  opts?: { islandLen?: number; gap?: number; withTraps?: boolean; crumbleOdds?: number }
) {
  const islandLen = opts?.islandLen ?? 3;
  const gap = opts?.gap ?? 2.5;
  const withTraps = opts?.withTraps ?? true;

  for (let i = 0; i < deltas.length; i++) {
    const nextR = clampRow(b.row + deltas[i]);
    const useCrumble = withTraps && i % 2 === 1;
    b.cursor += gap;
    addFloatingLedge(
      b,
      b.cursor,
      nextR,
      islandLen,
      useCrumble ? 'crumble' : 'stone',
      !useCrumble
    );
    // Visual coin trail arcing up/down to guide jumps
    addCoin(b, b.cursor + islandLen * 0.5 - 0.5, nextR - 1.6, 'normal');
    if (withTraps && i % 2 === 0 && islandLen >= 3) {
      addSpike(b, b.cursor + 1.6, nextR - 1, 'up', true, TILE_SIZE * 1.7, TILE_SIZE * 3.1);
    }
    if (withTraps && deltas[i] < 0 && nextR >= 7) {
      // Falling ambush on peak sky islands
      addFallingBlock(b, b.cursor + 1, trapCeilingRow(nextR, 5.2), b.cursor - 1.1, {
        triggerWidthTiles: 2.3,
      });
    }
    b.row = nextR;
    b.cursor += islandLen;
  }

  // Solid landing terrace at ending elevation
  b.cursor += Math.min(2.2, gap);
  addGround(b, b.cursor, 4, b.row);
  b.cursor += 4;
}

/** Classic dual-path high road / low road with vertical risk-reward! */
function addSplitRoute(
  b: Builder,
  len: number,
  highOffset = 3.5,
  withTrapHigh = true
) {
  if (b.row < MIN_TERRAIN_ROW + 3) {
    addTerraceSlope(b, MIN_TERRAIN_ROW + 3, 2, false);
  }
  const lowRow = b.row;
  const highRow = clampRow(Math.max(MIN_TERRAIN_ROW, lowRow - highOffset));
  const start = b.cursor;

  // Lower solid cliff path (trap-heavy low road)
  addGround(b, start, len, lowRow);
  // Stepping ledge to reach upper skybridge cleanly
  addFloatingLedge(b, start + 1, lowRow - 1.8, 2, 'stone');

  // Upper floating skybridge (faster, coins, vertical thrill)
  const bridgeStart = start + 3.5;
  const bridgeEnd = start + len - 3;
  for (let c = bridgeStart; c < bridgeEnd; c++) {
    const isCrumble = withTrapHigh && Math.floor(c - bridgeStart) % 4 === 2;
    b.tiles.push(
      makeTile(b, c, highRow, isCrumble ? 'crumble' : 'brick', {
        hasGrassTop: isCrumble,
      })
    );
    if ((Math.floor(c) % 2) === 0) {
      addCoin(b, c, highRow - 1.4, 'normal');
    }
  }

  if (withTrapHigh && bridgeEnd - bridgeStart >= 5) {
    const midHigh = bridgeStart + Math.floor((bridgeEnd - bridgeStart) / 2);
    addSpike(b, midHigh, highRow - 1, 'up', true, TILE_SIZE * 1.7, TILE_SIZE * 3.0);
    // Cheeky trap coin hovering over upper route
    const cid = addCoin(b, midHigh + 1.5, highRow - 2.3, 'trap');
    addFallingBlock(b, midHigh + 1.5, trapCeilingRow(highRow, 4.6), midHigh + 0.2, {
      requireCoinId: cid,
      triggerWidthTiles: 2.5,
    });
  }

  // Lower road hazards: hidden spikes + falling ceiling blocks (only add ceiling spikes if >= 3 rows clearance)
  const lowStep = 4;
  const hasCeilingClearance = lowRow - highRow >= 3.0;
  for (let c = start + 4; c < start + len - 2; c += lowStep) {
    addSpike(b, c, lowRow - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3.2);
    if (hasCeilingClearance) {
      addSpike(b, c + 1.5, highRow + 1, 'down', true, TILE_SIZE * 1.7, TILE_SIZE * 3.4);
    }
    addCoin(b, c, lowRow - 1.3, 'normal');
  }

  b.cursor += len;
}

/** Dramatic vertical elevator lift shuttling between two distinct elevations. */
function addVerticalElevator(
  b: Builder,
  targetRow: number,
  opts?: { dodge?: boolean; speed?: number; fast?: boolean }
) {
  const fromR = b.row;
  const toR = clampRow(targetRow);
  const gapW = opts?.fast ? 4.8 : 5.6;
  const platCol = b.cursor + 1.2;

  addPlatform(b, platCol, fromR - 0.1, 2.5, platCol + (opts?.fast ? 1.4 : 0.8), toR - 0.1, {
    dodgeOnJump: opts?.dodge ?? false,
    speed: opts?.speed ?? (opts?.fast ? 3.2 : 2.3),
    oscillate: true,
    radiusTiles: 2.8,
  });
  addCoin(b, platCol + 1.2, Math.min(fromR, toR) - 1.5, 'normal');
  addCoin(b, platCol + 1.0, (fromR + toR) * 0.5 - 1.2, 'normal');

  // Safety lower stepping ledge so impatient runners can also jump across
  if (Math.abs(toR - fromR) >= 2 && fromR < 11) {
    addFloatingLedge(b, b.cursor + 2.2, Math.max(fromR, toR), 2, 'crumble', true);
  }

  b.cursor += gapW;
  addGround(b, b.cursor, 4, toR);
  addSpike(b, b.cursor + 2.1, toR - 1, 'up', true, TILE_SIZE * 1.6, TILE_SIZE * 3.0);
  b.row = toR;
  b.cursor += 4;
}

/** Plunge off a cliff into a sunken trench, then climb back up out of it. */
function addCanyonDrop(
  b: Builder,
  dropRows: number,
  floorLen: number,
  exitRow?: number
) {
  const startR = b.row;
  const trenchR = clampRow(startR + dropRows);
  const endR = clampRow(exitRow ?? startR);

  // Drop hint coin arc
  addCoin(b, b.cursor + 1.0, startR - 0.5, 'normal');
  addCoin(b, b.cursor + 2.0, (startR + trenchR) * 0.5, 'normal');
  b.cursor += 2.2;

  // Sunken canyon floor with crumble + hidden spikes + low overhang
  addGround(b, b.cursor, floorLen, trenchR);
  for (let i = 1; i < floorLen - 1; i += 3) {
    addSpike(b, b.cursor + i + 0.5, trenchR - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3.3);
    if (i + 2 < floorLen - 1) {
      addFallingBlock(b, b.cursor + i + 1.6, trapCeilingRow(trenchR, 6.2), b.cursor + i, {
        triggerWidthTiles: 2.3,
      });
    }
  }
  b.tiles.push(makeTile(b, b.cursor + Math.floor(floorLen * 0.5), trenchR - 3.6, 'invisible', { hasJokeFace: true }));
  addCoin(b, b.cursor + floorLen * 0.5, trenchR - 1.4, 'normal');
  b.cursor += floorLen;
  b.row = trenchR;

  // Climb back out using crisp terraced ledges (max 2 rows per step)
  addTerraceSlope(b, endR, 2.5, true);
}

/** Compact zig-zag vertical tower climb rising up onto a high cliff! */
function addTowerClimb(b: Builder, targetHighRow: number, withAmbush = true) {
  const goalR = clampRow(Math.min(b.row - 2, targetHighRow));
  let curR = b.row;
  const baseCol = b.cursor;
  let stepIdx = 0;

  // Solid base anchor wall under the tower
  addGround(b, baseCol, 7, curR);

  while (curR > goalR) {
    const nextR = Math.max(goalR, curR - 2);
    const leftSide = stepIdx % 2 === 0;
    const ledgeCol = leftSide ? baseCol + 1.2 : baseCol + 3.8;
    const isCrumble = withAmbush && stepIdx === 1;
    addFloatingLedge(b, ledgeCol, nextR, 2.4, isCrumble ? 'crumble' : 'stone', !isCrumble);
    addCoin(b, ledgeCol + 0.7, nextR - 1.4, 'normal');
    if (withAmbush && stepIdx === 2) {
      b.tiles.push(makeTile(b, ledgeCol + 0.6, nextR - 2.6, 'invisible', { hasJokeFace: true }));
    }
    curR = nextR;
    stepIdx++;
  }

  // Summit bridge launching forward at high elevation
  b.cursor = baseCol + 7;
  addGround(b, b.cursor, 4, goalR);
  if (withAmbush) {
    addSpike(b, b.cursor + 1.8, goalR - 1, 'up', true, TILE_SIZE * 1.6, TILE_SIZE * 3.0);
  }
  b.row = goalR;
  b.cursor += 4;
}

/** High fragile skybridge suspended above a sunken spike-lined comeback pit! */
function addSkyBridgeOverPit(b: Builder, span: number, withDodge = true) {
  const highR = b.row;
  const pitR = MAX_TERRAIN_ROW;
  const start = b.cursor;

  // Lower safety-ish trap trench so falling isn't boring instant void
  if (highR <= 10) {
    addGround(b, start, span, pitR);
    for (let c = start + 1; c < start + span - 1; c += 2) {
      addSpike(b, c, pitR - 1, 'up', false); // Visible menacing spike pit below!
    }
    // Exit comeback ledges at end of pit
    addFloatingLedge(b, start + span - 2.5, pitR - 1.8, 2, 'stone');
  }

  // Upper skybridge mixing crumble tiles + stone pillars + dodging platform
  let c = start;
  let seg = 0;
  while (c < start + span) {
    if (withDodge && seg === 1 && start + span - c >= 5) {
      addPlatform(b, c + 0.4, highR, 2.2, c + 2.1, Math.max(MIN_TERRAIN_ROW, highR - 1.2), {
        dodgeOnJump: true,
        speed: 3.9,
        oscillate: true,
      });
      c += 4.8;
    } else {
      const len = Math.min(3, start + span - c);
      const isCrumble = seg % 2 === 0;
      addFloatingLedge(b, c, highR, len, isCrumble ? 'crumble' : 'stone', true);
      if (!isCrumble && len >= 2) {
        addFallingBlock(b, c + 0.8, trapCeilingRow(highR, 5.5), c - 0.6, { triggerWidthTiles: 2.2 });
      }
      addCoin(b, c + len * 0.5 - 0.5, highR - 1.5, 'normal');
      c += len + (c + len < start + span ? 1.4 : 0);
    }
    seg++;
  }

  b.cursor = start + span + 1.0;
  addGround(b, b.cursor, 4, highR);
  b.cursor += 4;
}

// ── Upgraded Elevation-Aware Unfair Setpieces ─────────────────────────────────

function addSafeStart(b: Builder, text: string, len = 10, startRow = GROUND_ROW) {
  b.row = clampRow(startRow);
  b.startRow = b.row;
  addGround(b, b.cursor, len, b.row);
  b.signs.push({ x: (b.cursor + 4.5) * TILE_SIZE, y: b.row * TILE_SIZE, text });
  b.tiles.push(makeTile(b, b.cursor + 6.5, b.row - 3.2, 'question'));
  addCoin(b, b.cursor + 6.5, b.row - 4.4, 'normal');
  b.cursor += len;
}

function addKaizoPit(b: Builder, pitWidth: number, blockCount = 1, landingLen = 5, exitDeltaRow = 0) {
  const r = b.row;
  const pitStart = b.cursor;
  for (let i = 0; i < blockCount; i++) {
    const col = pitStart + 0.6 + i * 1.4;
    b.tiles.push(makeTile(b, col, r - 3.7 - (i % 2) * 0.5, 'invisible', { hasJokeFace: true }));
  }
  b.cursor += pitWidth;
  const nextR = clampRow(r + exitDeltaRow);
  addGround(b, b.cursor, landingLen, nextR);
  b.row = nextR;
  b.cursor += landingLen;
}

function addCrumbleBridge(b: Builder, bridgeLen: number, withSpikeOnExit = true, exitLen = 5) {
  const r = b.row;
  for (let i = 0; i < bridgeLen; i++) {
    b.tiles.push(makeTile(b, b.cursor + i, r, 'crumble', { hasGrassTop: true }));
  }
  addCoin(b, b.cursor + bridgeLen / 2 - 0.5, r - 2.3, 'normal');
  b.cursor += bridgeLen;
  addGround(b, b.cursor, exitLen, r);
  if (withSpikeOnExit) {
    addSpike(b, b.cursor + 2.2, r - 1, 'up', true, TILE_SIZE * 1.9, TILE_SIZE * 3.2);
  }
  b.cursor += exitLen;
}

function addTrapCoinBrick(b: Builder, count = 1) {
  const r = b.row;
  const totalLen = count * 6 + 3;
  addGround(b, b.cursor, totalLen, r);
  for (let i = 0; i < count; i++) {
    const col = b.cursor + 2 + i * 6;
    b.tiles.push(makeTile(b, col, r - 3.2, 'brick'));
    const cid = addCoin(b, col, r - 4.4, 'trap');
    addFallingBlock(b, col, trapCeilingRow(r, 9.2), col - 0.8, {
      requireCoinId: cid,
      triggerWidthTiles: 2.8,
    });
    if (i > 0) {
      addSpike(b, col - 2.6, r - 1, 'up', true, TILE_SIZE * 1.7, TILE_SIZE * 3);
    }
  }
  b.cursor += totalLen;
}

function addCursedArch(b: Builder, spikeCount = 3, withTrapCoin = true) {
  const r = b.row;
  const len = Math.max(8, spikeCount + 5);
  addGround(b, b.cursor, len, r);
  const archStart = b.cursor + 1;
  const archLen = Math.max(4, spikeCount + 2);
  const archRow = Math.max(2.2, r - 4.8);
  for (let c = archStart; c < archStart + archLen; c++) {
    b.tiles.push(makeTile(b, c, archRow, 'brick'));
  }
  for (let s = 0; s < spikeCount; s++) {
    addSpike(b, archStart + 1 + s, archRow + 1, 'down', true, TILE_SIZE * 1.7, TILE_SIZE * 5);
  }
  if (withTrapCoin) {
    const mid = archStart + Math.floor(archLen / 2);
    const cid = addCoin(b, mid, r - 2.4, 'trap');
    addFallingBlock(b, mid, trapCeilingRow(archRow, 4.2), mid - 1, {
      requireCoinId: cid,
      triggerWidthTiles: 2.8,
    });
  }
  b.cursor += len;
}

function addCheckpointZone(b: Builder, withMercy = true, withSneakySpike = false) {
  const r = b.row;
  addGround(b, b.cursor, 9, r);
  b.checkpointX = (b.cursor + 3.2) * TILE_SIZE;
  b.checkpointRow = r;
  b.signs.push({ x: (b.cursor + 1.4) * TILE_SIZE, y: r * TILE_SIZE, text: 'Courage...' });
  if (withMercy) {
    addCoin(b, b.cursor + 5.6, r - 3.3, 'mercy', '-1');
  }
  if (withSneakySpike) {
    addSpike(b, b.cursor + 6.9, r - 1, 'up', true, TILE_SIZE * 1.6, TILE_SIZE * 3);
  }
  b.cursor += 9;
}

function addDodgeChasm(b: Builder, platCount: number, speed = 3.4) {
  for (let i = 0; i < platCount; i++) {
    const r = b.row;
    const startCol = b.cursor + 1.2;
    const dodgeDist = i % 2 === 0 ? 2.8 : 2.1;
    const deltaY = i % 2 === 0 ? -1.4 : 1.0;
    const targetR = clampRow(r + deltaY);
    addPlatform(b, startCol, r - 0.8 - (i % 2) * 0.4, 2.2, startCol + dodgeDist, targetR - 0.9, {
      dodgeOnJump: true,
      speed,
      oscillate: true,
    });
    b.cursor += 7.2;

    if (i < platCount - 1) {
      const landR = clampRow(r + (i % 2 === 0 ? -1 : 1));
      addGround(b, b.cursor, 3, landR);
      b.tiles.push(makeTile(b, b.cursor + 2, landR, 'crumble', { hasGrassTop: true }));
      if (speed >= 3.6) {
        addFallingBlock(b, b.cursor + 1, trapCeilingRow(landR, 7.2), b.cursor - 0.2, {
          triggerWidthTiles: 2.8,
        });
      }
      addCoin(b, b.cursor + 1, landR - 2.6, 'normal');
      b.row = landR;
      b.cursor += 3;
    }
  }
  addGround(b, b.cursor, 5, b.row);
  b.cursor += 5;
}

function addFakeStairs(b: Builder, withOverheadBlock = true, withExitSpike = true) {
  if (b.row < 8.5) {
    addTerraceSlope(b, 9, 2, false);
  }
  const r = b.row;
  const climbEndR = clampRow(r - 2);
  addGround(b, b.cursor, 11, r);
  const s = b.cursor + 2;
  b.tiles.push(makeTile(b, s, r - 1, 'stone'));
  b.tiles.push(makeTile(b, s + 1, r - 1, 'stone'));
  b.tiles.push(makeTile(b, s + 1, r - 2, 'stone'));
  b.tiles.push(makeTile(b, s + 2, r - 1, 'stone'));
  b.tiles.push(makeTile(b, s + 2, r - 2, 'stone'));
  b.tiles.push(makeTile(b, s + 2, r - 3, 'crumble')); // Top step betrays you!
  // Elevated continuation terrace above the staircase for vertical flow!
  addFloatingLedge(b, s + 4, climbEndR, 3, 'stone');
  if (withExitSpike) {
    addSpike(b, s + 4.5, r - 1, 'up', true, TILE_SIZE * 2.0, TILE_SIZE * 4);
  }
  if (withOverheadBlock) {
    b.tiles.push(makeTile(b, s + 6.0, r - 4.4, 'invisible', { hasJokeFace: true }));
  }
  addCoin(b, s + 5.2, climbEndR - 1.4, 'normal');
  b.cursor += 11;
}

function addThwompCorridor(b: Builder, count: number) {
  const r = b.row;
  const len = count * 4 + 4;
  addGround(b, b.cursor, len, r);
  for (let i = 0; i < count; i++) {
    const col = b.cursor + 2 + i * 4;
    addFallingBlock(b, col, trapCeilingRow(r, 7.2 - (i % 2) * 0.5), col - 1.3, {
      triggerWidthTiles: 2.3,
    });
    if (i % 2 === 1) {
      addSpike(b, col + 2, r - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3);
    }
    addCoin(b, col, r - 2.2, 'normal');
  }
  b.cursor += len;
}

function addFinalAmbush(b: Builder, levelIndex: number): number {
  // Elevate final flag onto a dramatic terraced summit cliff (rows 7..9)!
  const summitR = Math.max(7, Math.min(9, b.row - 2));
  if (b.row > summitR) {
    addTerraceSlope(b, summitR, 2.5, true);
  }
  const r = b.row;
  const intensity = Math.min(4, 2 + Math.floor(levelIndex / 3));
  addGround(b, b.cursor, 3, r);
  b.signs.push({ x: (b.cursor + 1.4) * TILE_SIZE, y: r * TILE_SIZE, text: 'Presque ! →' });
  b.cursor += 3;

  // Aggressive crumbling turf right before the flag
  const crumbleLen = Math.min(5, 2 + Math.floor(levelIndex / 3));
  for (let i = 0; i < crumbleLen; i++) {
    b.tiles.push(makeTile(b, b.cursor + i, r, 'crumble', { hasGrassTop: true }));
  }
  b.tiles.push(makeTile(b, b.cursor + Math.floor(crumbleLen / 2), r - 3.8, 'invisible', { hasJokeFace: true }));
  b.cursor += crumbleLen;

  addGround(b, b.cursor, 14, r);
  for (let s = 0; s < intensity; s++) {
    addSpike(b, b.cursor + 1.3 + s * 0.95, r - 1, 'up', true, TILE_SIZE * 2.2, TILE_SIZE * 3.5);
  }
  addFallingBlock(b, b.cursor + 2.8, trapCeilingRow(r, 6.2), b.cursor + 0.9, { triggerWidthTiles: 2.5 });
  addFallingBlock(b, b.cursor + 4.4, trapCeilingRow(r, 6.5), b.cursor + 2.5, { triggerWidthTiles: 2.5 });
  if (levelIndex >= 4) {
    addSpike(b, b.cursor + 5.7, r - 1, 'up', true, TILE_SIZE * 1.9, TILE_SIZE * 3.3);
    addFallingBlock(b, b.cursor + 6.4, trapCeilingRow(r, 6.2), b.cursor + 4.4, { triggerWidthTiles: 2.4 });
  }
  addCoin(b, b.cursor + 2.4, r - 3.8, 'normal');
  addCoin(b, b.cursor + 4.0, r - 4.4, 'normal');

  b.goalRow = r;
  const goalX = (b.cursor + 8.4) * TILE_SIZE;
  b.cursor += 14;
  return goalX;
}

// ── Brutal Underground Setpieces (built for forced auto-scroll pressure) ────

function addSpikeGauntlet(b: Builder, pairs: number, withKaizo = true) {
  const r = b.row;
  const len = pairs * 4 + 4;
  addGround(b, b.cursor, len, r);
  for (let i = 0; i < pairs; i++) {
    const col = b.cursor + 2 + i * 4;
    const ceilRow = Math.max(2.2, r - 4.4);
    addSpike(b, col, r - 1, 'up', true, TILE_SIZE * 1.9, TILE_SIZE * 3.4);
    b.tiles.push(makeTile(b, col + 1.5, ceilRow, 'brick'));
    addSpike(b, col + 1.5, ceilRow + 1, 'down', true, TILE_SIZE * 1.8, TILE_SIZE * 5);
    if (withKaizo && i % 2 === 0) {
      b.tiles.push(makeTile(b, col + 0.3, r - 3.6, 'invisible', { hasJokeFace: true }));
    }
    addCoin(b, col, r - 2.3, 'normal');
  }
  b.cursor += len;
}

function addSpeedCrumbleRun(b: Builder, segments: number) {
  for (let i = 0; i < segments; i++) {
    const r = b.row;
    const bridgeLen = 4;
    for (let j = 0; j < bridgeLen; j++) {
      b.tiles.push(makeTile(b, b.cursor + j, r, 'crumble', { hasGrassTop: true }));
    }
    if (i % 2 === 0) {
      b.tiles.push(makeTile(b, b.cursor + 1.5, r - 3.8, 'invisible', { hasJokeFace: true }));
    }
    addCoin(b, b.cursor + 1.5, r - 2.4, 'normal');
    b.cursor += bridgeLen;

    // Alternating stepped safe-ish islands (+/- 1.5 rows for exciting vertical rhythm!)
    const nextR = clampRow(r + (i % 2 === 0 ? -1.5 : 1.5));
    addGround(b, b.cursor, 3, nextR);
    addSpike(b, b.cursor + 1.2, nextR - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3.2);
    if (i % 2 === 1) {
      addFallingBlock(b, b.cursor + 1, trapCeilingRow(nextR, 6.8), b.cursor - 0.6, {
        triggerWidthTiles: 2.5,
      });
    }
    b.row = nextR;
    b.cursor += 3;
  }
  addGround(b, b.cursor, 4, b.row);
  b.cursor += 4;
}

function addTwinThwompBridge(b: Builder, pairs: number) {
  const r = b.row;
  const len = pairs * 5 + 4;
  addGround(b, b.cursor, len, r);
  for (let i = 0; i < pairs; i++) {
    const col = b.cursor + 2 + i * 5;
    addFallingBlock(b, col, trapCeilingRow(r, 7.2), col - 1.5, { triggerWidthTiles: 2.1 });
    addFallingBlock(b, col + 1.6, trapCeilingRow(r, 6.4), col - 0.3, { triggerWidthTiles: 2.2 });
    b.tiles.push(makeTile(b, col + 0.8, r, 'crumble', { hasGrassTop: true }));
    addSpike(b, col + 3.2, r - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3.2);
    addCoin(b, col + 0.8, r - 2.5, 'normal');
  }
  b.cursor += len;
}

function addUndergroundAmbush(b: Builder, tier: number): number {
  const summitR = Math.max(7, Math.min(9.5, b.row - 1.5));
  if (b.row > summitR) {
    addTerraceSlope(b, summitR, 2.5, true);
  }
  const r = b.row;
  addGround(b, b.cursor, 3, r);
  b.signs.push({ x: (b.cursor + 1.3) * TILE_SIZE, y: r * TILE_SIZE, text: 'VITE ! →' });
  b.cursor += 3;

  const crumbleLen = Math.min(5, 2 + Math.floor(tier / 3));
  for (let i = 0; i < crumbleLen; i++) {
    b.tiles.push(makeTile(b, b.cursor + i, r, 'crumble', { hasGrassTop: true }));
  }
  b.cursor += crumbleLen;

  addGround(b, b.cursor, 13, r);
  const spikeCount = Math.min(4, 2 + Math.floor(tier / 4));
  for (let s = 0; s < spikeCount; s++) {
    addSpike(b, b.cursor + 1.3 + s * 0.95, r - 1, 'up', true, TILE_SIZE * 2.1, TILE_SIZE * 3.5);
  }
  b.tiles.push(makeTile(b, b.cursor + 2.5, r - 4.4, 'invisible', { hasJokeFace: true }));
  addFallingBlock(b, b.cursor + 3.2, trapCeilingRow(r, 6.2), b.cursor + 0.8, { triggerWidthTiles: 2.6 });
  addFallingBlock(b, b.cursor + 5.0, trapCeilingRow(r, 6.5), b.cursor + 2.6, { triggerWidthTiles: 2.6 });
  addSpike(b, b.cursor + 6.0, r - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3.2);
  addCoin(b, b.cursor + 4.1, r - 4.2, 'normal');

  b.goalRow = r;
  const goalX = (b.cursor + 7.4) * TILE_SIZE;
  b.cursor += 13;
  return goalX;
}

// ── World 3: Free-Fall Vertical Shaft Generator (Levels 21–30) ──────────────

const FF_COLS = FREEFALL_SHAFT_WIDTH / TILE_SIZE; // 15 columns (0..14)

interface FreefallBuilder {
  spikeBlocks: SpikeBlock[];
  coins: Coin[];
  signs: { x: number; y: number; text: string }[];
  y: number;
  checkpointY: number;
  uid: () => number;
}

function createFreefallBuilder(): FreefallBuilder {
  let id = 1;
  return {
    spikeBlocks: [],
    coins: [],
    signs: [],
    y: 0,
    checkpointY: 0,
    uid: () => id++,
  };
}

function addSpikeBlock(
  fb: FreefallBuilder,
  col: number,
  y: number,
  wCols = 1,
  hRows = 1,
  opts?: {
    moveAmpX?: number;
    moveSpeed?: number;
    movePhase?: number;
    trollTriggerDist?: number;
    trollShiftX?: number;
  }
) {
  const x = col * TILE_SIZE;
  const w = wCols * TILE_SIZE;
  const h = hRows * TILE_SIZE;
  fb.spikeBlocks.push({
    id: fb.uid(),
    x,
    y,
    w,
    h,
    origX: x,
    origY: y,
    moveAmpX: opts?.moveAmpX ?? 0,
    moveSpeed: opts?.moveSpeed ?? 0,
    movePhase: opts?.movePhase ?? 0,
    trollTriggerDist: opts?.trollTriggerDist,
    trollShiftX: opts?.trollShiftX,
    trollTriggered: false,
    trollProgress: 0,
  });
}

function addFfCoin(fb: FreefallBuilder, colCenter: number, y: number, kind: Coin['kind'] = 'normal', label?: string) {
  fb.coins.push({
    id: fb.uid(),
    x: colCenter * TILE_SIZE,
    y,
    r: kind === 'mercy' ? 18 : 13,
    kind,
    collected: false,
    label,
    bobOffset: y * 0.01 + colCenter * 0.5,
  });
}

const MAX_BLOCK_COLS = 3.0;

/**
 * Splits any wide horizontal wall span into compact modular spike blocks
 * (each <= MAX_BLOCK_COLS wide, 1 row tall) so no monolith slab dominates the shaft.
 */
function addSegmentedRow(fb: FreefallBuilder, startCol: number, totalCols: number, y: number) {
  let rem = Math.max(0, totalCols);
  let col = startCol;
  while (rem > 0.05) {
    const segW = rem > MAX_BLOCK_COLS + 0.6 ? MAX_BLOCK_COLS : Math.min(MAX_BLOCK_COLS, rem);
    addSpikeBlock(fb, col, y, segW, 1);
    col += segW;
    rem -= segW;
  }
}

/** Horizontal barrier spanning the shaft with one clear passable gap. */
function ffBarrier(fb: FreefallBuilder, gapStartCol: number, gapCols: number, spacingAfter = 250) {
  const y = fb.y;
  const safeGap = Math.max(3.8, gapCols);
  const clampedStart = Math.max(0, Math.min(FF_COLS - safeGap, gapStartCol));
  if (clampedStart > 0.1) {
    addSegmentedRow(fb, 0, clampedStart, y);
  }
  const rightStart = clampedStart + safeGap;
  if (rightStart < FF_COLS - 0.1) {
    addSegmentedRow(fb, rightStart, FF_COLS - rightStart, y);
  }
  // Sightline coin ribbon right down the gap center
  addFfCoin(fb, clampedStart + safeGap / 2, y + TILE_SIZE / 2);
  addFfCoin(fb, clampedStart + safeGap / 2, y + TILE_SIZE + spacingAfter * 0.45);
  fb.y += TILE_SIZE + spacingAfter;
}

/** Alternating side-to-side slalom ledges with generous lanes and modular blocks. */
function ffSlalom(fb: FreefallBuilder, count: number, gapCols: number, stepY = 240) {
  const safeGap = Math.max(4.4, gapCols);
  const blockTotal = Math.min(7.5, Math.max(4.5, FF_COLS - safeGap - 3.0));
  for (let i = 0; i < count; i++) {
    const leftSide = i % 2 === 0;
    const col = leftSide ? 0 : FF_COLS - blockTotal;
    addSegmentedRow(fb, col, blockTotal, fb.y);
    const safeCol = leftSide ? blockTotal + (FF_COLS - blockTotal) * 0.5 : col * 0.5;
    addFfCoin(fb, safeCol, fb.y + TILE_SIZE / 2);
    fb.y += TILE_SIZE + stepY;
  }
}

/** Single compact armored spike block sweeping smoothly horizontally across the shaft. */
function ffSweeper(fb: FreefallBuilder, blockCols: number, speed: number, phase = 0, spacingAfter = 260) {
  const wCols = Math.min(MAX_BLOCK_COLS, Math.max(1.8, blockCols));
  const maxTravelCols = Math.max(2, FF_COLS - wCols - 2.4);
  const centerCol = (FF_COLS - wCols) / 2;
  addSpikeBlock(fb, centerCol, fb.y, wCols, 1, {
    moveAmpX: (maxTravelCols * TILE_SIZE) / 2,
    moveSpeed: speed,
    movePhase: phase,
  });
  addFfCoin(fb, 1.5, fb.y + TILE_SIZE + spacingAfter * 0.4);
  addFfCoin(fb, FF_COLS - 1.5, fb.y + TILE_SIZE + spacingAfter * 0.4);
  fb.y += TILE_SIZE + spacingAfter;
}

/** Symmetric closing/opening pinch gates guaranteed to leave >= 3.6 cols open even at peak pinch. */
function ffPinchGate(fb: FreefallBuilder, blockCols: number, ampCols: number, speed: number, phase = 0, spacingAfter = 270) {
  const y = fb.y;
  const wCols = Math.min(2.8, Math.max(2.0, blockCols));
  const minCenterGap = 3.8;
  // Base resting position starts at edgePad + safeAmp, so inward peak is edgePad + 2*safeAmp per side (4*safeAmp total)
  const edgePad = 0.8;
  const maxAmp = Math.max(0.5, (FF_COLS - 2 * wCols - 2 * edgePad - minCenterGap) / 4);
  const safeAmp = Math.min(ampCols, maxAmp);
  const leftBaseCol = edgePad + safeAmp;
  const rightBaseCol = FF_COLS - edgePad - wCols - safeAmp;
  addSpikeBlock(fb, leftBaseCol, y, wCols, 1, {
    moveAmpX: safeAmp * TILE_SIZE,
    moveSpeed: speed,
    movePhase: phase,
  });
  addSpikeBlock(fb, rightBaseCol, y, wCols, 1, {
    moveAmpX: safeAmp * TILE_SIZE,
    moveSpeed: speed,
    movePhase: phase + Math.PI,
  });
  addFfCoin(fb, FF_COLS / 2, y + TILE_SIZE / 2);
  fb.y += TILE_SIZE + spacingAfter;
}

/** Winding vertical chute corridor with compact modular blocks and strictly reachable shifts. */
function ffTunnel(fb: FreefallBuilder, segments: number, corridorCols: number, stepY = 185, startCol = 5) {
  const safeCorridor = Math.max(4.6, corridorCols);
  const safeStepY = Math.max(176, stepY);
  let col = Math.max(1, Math.min(FF_COLS - safeCorridor - 1, startCol));
  for (let i = 0; i < segments; i++) {
    if (col > 0.1) {
      addSegmentedRow(fb, 0, col, fb.y);
    }
    const rightStart = col + safeCorridor;
    if (rightStart < FF_COLS - 0.1) {
      addSegmentedRow(fb, rightStart, FF_COLS - rightStart, fb.y);
    }
    addFfCoin(fb, col + safeCorridor / 2, fb.y + TILE_SIZE * 0.5);
    addFfCoin(fb, col + safeCorridor / 2, fb.y + safeStepY * 0.6);
    fb.y += safeStepY;
    // Strict gentle shift (max 1.5 cols per row) so full-speed free-fall always clears effortlessly
    const shift = i % 2 === 0 ? 1.5 : -1.5;
    col = Math.max(1.2, Math.min(FF_COLS - safeCorridor - 1.2, col + shift));
  }
  fb.y += 170;
}

/** Signature Rage Elrik troll surprise block that darts sideways with generous opposite lane. */
function ffTrollSlide(fb: FreefallBuilder, fromLeft: boolean, blockCols = 3.0, shiftCols = 2.4, spacingAfter = 250) {
  const wCols = Math.min(MAX_BLOCK_COLS, Math.max(2.0, blockCols));
  const safeShift = Math.min(2.6, Math.max(1.4, shiftCols));
  const startCol = fromLeft ? 0.6 : FF_COLS - wCols - 0.6;
  const shiftPx = (fromLeft ? 1 : -1) * safeShift * TILE_SIZE;
  addSpikeBlock(fb, startCol, fb.y, wCols, 1, {
    trollTriggerDist: 330,
    trollShiftX: shiftPx,
  });
  const safeSide = fromLeft ? FF_COLS - 2.6 : 2.6;
  addFfCoin(fb, safeSide, fb.y + TILE_SIZE * 0.6);
  fb.y += TILE_SIZE + spacingAfter;
}

/** Mid-shaft asteroid-style scattered field with compact blocks and guaranteed wide clear lane. */
function ffClusterField(fb: FreefallBuilder, rows: number, stepY: number, laneStart: number, tier: number) {
  let safeLane = laneStart;
  const safeStepY = Math.max(205, stepY);
  for (let r = 0; r < rows; r++) {
    const gap = Math.max(4.0, 4.9 - tier * 0.09);
    const colsUsed: [number, number][] = [[safeLane, safeLane + gap]];
    const placed = tier >= 5 ? 3 : 2;
    for (let k = 0; k < placed; k++) {
      const candW = k === 0 ? 2 : 1 + ((r + k + tier) % 2);
      const candCol = (r * 5 + k * 4 + tier * 2) % (FF_COLS - candW);
      const overlapsLane = colsUsed.some(([a, b]) => candCol < b + 0.35 && candCol + candW > a - 0.35);
      if (!overlapsLane) {
        addSpikeBlock(fb, candCol, fb.y, candW, 1);
      }
    }
    addFfCoin(fb, safeLane + gap / 2, fb.y + TILE_SIZE / 2);
    fb.y += safeStepY;
    // Gently shift guaranteed clear lane by at most 2.0 cols per row
    const dir = (r + tier) % 2 === 0 ? 2.0 : -2.0;
    safeLane = Math.max(0.8, Math.min(FF_COLS - gap - 0.8, safeLane + dir));
  }
  fb.y += 150;
}

/** Safe breather pocket with optional -1 death mercy star. */
function ffCheckpointPocket(fb: FreefallBuilder, withMercy = true) {
  fb.y += 220;
  fb.checkpointY = fb.y;
  fb.signs.push({ x: FREEFALL_SHAFT_WIDTH / 2, y: fb.y, text: 'Checkpoint !' });
  if (withMercy) {
    addFfCoin(fb, FF_COLS / 2, fb.y + 70, 'mercy', '-1');
  }
  fb.y += 380;
}

function buildFreefallLevel(meta: LevelMeta): LevelData {
  const tier = meta.index - 20; // 0..9 across levels 21..30
  const fb = createFreefallBuilder();

  const spawnX = (FREEFALL_SHAFT_WIDTH - PLAYER_HITBOX_W) / 2;
  const spawnY = 110;

  // Generous clear sky launch chute (survives >= 2.5s+ without any input!)
  fb.signs.push({ x: FREEFALL_SHAFT_WIDTH / 2, y: 240, text: '← → Esquive · Espace Frein' });
  addFfCoin(fb, FF_COLS / 2, 460);
  addFfCoin(fb, FF_COLS / 2, 580);
  addFfCoin(fb, FF_COLS / 2, 700);
  fb.y = 820;

  // First framing opening is guaranteed WIDE RIGHT DOWN THE CENTER so zero-input stays safe >3s!
  ffBarrier(fb, 4.5, 6, 260);

  const gapTight = Math.max(4.0, 5.2 - tier * 0.13);
  const baseStep = Math.max(225, 275 - tier * 5);

  // First half gauntlet tailored per World 3 level
  switch (tier) {
    case 0: // 21. Plongeon céleste
      ffSlalom(fb, 3, 5.4, 265);
      ffBarrier(fb, 2, 5.2, 265);
      ffSweeper(fb, 2.5, 1.5, 0, 270);
      ffClusterField(fb, 4, 240, 6, 0);
      break;
    case 1: // 22. Slalom des nuages
      ffSlalom(fb, 4, 5.0, 255);
      ffBarrier(fb, 8.5, 4.8, 255);
      ffBarrier(fb, 4.5, 5.0, 255);
      ffBarrier(fb, 1.5, 4.8, 255);
      ffSweeper(fb, 2.5, 1.8, 1, 260);
      ffClusterField(fb, 4, 235, 3, 1);
      break;
    case 2: // 23. Tempête d'acier
      ffSweeper(fb, 2.5, 2.0, 0, 255);
      ffPinchGate(fb, 2.5, 1.4, 1.7, 0, 265);
      ffSlalom(fb, 4, 4.8, 250);
      ffTrollSlide(fb, true, 2.8, 2.2, 255);
      ffClusterField(fb, 4, 230, 8, 2);
      break;
    case 3: // 24. Pinces de foudre
      ffPinchGate(fb, 2.6, 1.6, 1.9, 0, 255);
      ffPinchGate(fb, 2.6, 1.7, 2.1, 1.2, 255);
      ffBarrier(fb, 5.5, 4.6, 245);
      ffTrollSlide(fb, false, 2.8, 2.3, 250);
      ffSweeper(fb, 3.0, 2.1, 0.5, 255);
      ffClusterField(fb, 5, 225, 4, 3);
      break;
    case 4: // 25. Aube écarlate
      ffTunnel(fb, 5, 5.4, 195, 4);
      ffSweeper(fb, 2.8, 2.2, 0, 245);
      ffTrollSlide(fb, true, 3.0, 2.4, 250);
      ffBarrier(fb, 9.0, 4.5, 245);
      ffBarrier(fb, 5.0, 4.6, 245);
      ffBarrier(fb, 1.5, 4.5, 245);
      break;
    case 5: // 26. Tunnel de pics
      ffTunnel(fb, 6, 5.2, 190, 5);
      ffPinchGate(fb, 2.6, 1.7, 2.1, 0, 250);
      ffSlalom(fb, 4, 4.6, 240);
      ffClusterField(fb, 5, 220, 5, 5);
      break;
    case 6: // 27. Pluie de cendres
      ffClusterField(fb, 6, 215, 6, 6);
      ffTrollSlide(fb, true, 3.0, 2.4, 240);
      ffTrollSlide(fb, false, 3.0, 2.4, 240);
      ffSweeper(fb, 3.0, 2.5, 0.3, 240);
      ffPinchGate(fb, 2.8, 1.6, 2.2, 0.8, 245);
      break;
    case 7: // 28. Gorge volcanique
      ffTunnel(fb, 6, 4.9, 185, 3);
      ffSlalom(fb, 4, 4.5, 235);
      ffPinchGate(fb, 2.8, 1.7, 2.4, 0, 240);
      ffSweeper(fb, 3.0, 2.6, 1.5, 240);
      ffTrollSlide(fb, true, 3.0, 2.5, 235);
      break;
    case 8: // 29. Gouffre d'Elrik
      ffBarrier(fb, 1.5, 4.2, 235);
      ffBarrier(fb, 5.4, 4.2, 235);
      ffBarrier(fb, 9.3, 4.2, 235);
      ffSweeper(fb, 3.0, 2.7, 0, 235);
      ffPinchGate(fb, 2.8, 1.8, 2.5, 0.5, 235);
      ffTunnel(fb, 5, 4.8, 182, 5);
      ffClusterField(fb, 6, 212, 7, 8);
      break;
    case 9: // 30. Chute ultime
    default:
      ffTunnel(fb, 5, 4.6, 180, 5);
      ffTrollSlide(fb, true, 3.0, 2.5, 235);
      ffTrollSlide(fb, false, 3.0, 2.5, 235);
      ffPinchGate(fb, 2.8, 1.8, 2.6, 0, 235);
      ffSweeper(fb, 3.0, 2.8, 0.9, 235);
      ffClusterField(fb, 6, 210, 4, 9);
      break;
  }

  // Safe breathing checkpoint halfway down the shaft
  ffCheckpointPocket(fb, tier !== 5 && tier !== 8);

  // Second half escalating finale toward the cushions & goal flag (always smooth Left → Center → Right!)
  ffSlalom(fb, 3 + Math.floor(tier / 4), Math.max(4.4, gapTight), baseStep);
  ffPinchGate(fb, 2.6, 1.4 + tier * 0.04, 1.8 + tier * 0.1, 0.4, baseStep);
  ffTrollSlide(fb, tier % 2 === 0, 2.8 + (tier >= 5 ? 0.2 : 0), 2.1 + tier * 0.05, baseStep - 10);
  ffSweeper(fb, 2.6 + (tier >= 4 ? 0.4 : 0), 1.9 + tier * 0.1, 1.1, baseStep);
  ffClusterField(fb, 4 + Math.floor(tier / 3), Math.max(208, 230 - tier * 2.5), 5, tier);
  ffBarrier(fb, 2.0, gapTight, baseStep);
  ffBarrier(fb, (FF_COLS - gapTight) / 2, gapTight, baseStep);
  ffBarrier(fb, FF_COLS - gapTight - 2.0, gapTight, baseStep);
  ffTrollSlide(fb, tier % 2 === 1, 2.8, 2.2, 230);

  // Final wide triumph drop runway onto cushioned grass floor!
  fb.y += 300;
  const goalY = fb.y;
  const tiles: Tile[] = [];
  let tileId = 9000;
  for (let c = 0; c < FF_COLS; c++) {
    tiles.push({
      id: tileId++,
      x: c * TILE_SIZE,
      y: goalY,
      w: TILE_SIZE,
      h: TILE_SIZE,
      kind: 'grass',
      revealed: true,
      solid: true,
      hitBump: 0,
      crumbleState: 'idle',
      crumbleTimer: 0,
      vy: 0,
      origY: goalY,
      hasGrassTop: true,
    });
    for (let r = 1; r <= 3; r++) {
      tiles.push({
        id: tileId++,
        x: c * TILE_SIZE,
        y: goalY + r * TILE_SIZE,
        w: TILE_SIZE,
        h: TILE_SIZE,
        kind: 'dirt',
        revealed: true,
        solid: true,
        hitBump: 0,
        crumbleState: 'idle',
        crumbleTimer: 0,
        vy: 0,
        origY: goalY + r * TILE_SIZE,
      });
    }
  }

  const baseCp: Checkpoint = {
    x: FREEFALL_SHAFT_WIDTH / 2,
    y: fb.checkpointY,
    activated: false,
  };

  return {
    index: meta.index,
    name: meta.name,
    difficulty: meta.difficulty,
    theme: meta.theme,
    underground: false,
    scrollSpeed: 0,
    freefall: true,
    fallSpeed: meta.fallSpeed ?? 260,
    doodle: false,
    micro: false,
    microLaps: 0,
    microRoadHalfW: 0,
    microTableStyle: 'wood',
    microTrack: [],
    microCheckpointSegs: [],
    microHazards: [],
    microProps: [],
    shaftWidth: FREEFALL_SHAFT_WIDTH,
    width: FREEFALL_SHAFT_WIDTH,
    height: goalY + TILE_SIZE * 4,
    spawnX,
    spawnY,
    tiles,
    spikes: [],
    spikeBlocks: fb.spikeBlocks,
    doodlePlatforms: [],
    doodleHazards: [],
    fallingBlocks: [],
    platforms: [],
    coins: fb.coins,
    signs: fb.signs,
    checkpoint: baseCp,
    checkpoints: [baseCp],
    goal: {
      x: FREEFALL_SHAFT_WIDTH / 2,
      y: goalY,
      poleHeight: TILE_SIZE * 4.4,
      reached: false,
      wavePhase: 0,
    },
  };
}

// ── World 4: Doodle Jump Ascending Notebook Generator (Levels 31–40) ────────

/** Simple deterministic PRNG so every Doodle Jump level is 100% reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDoodleLevel(meta: LevelMeta): LevelData {
  const tier = meta.index - 30; // 0..9 across levels 31..40
  const rng = mulberry32(31001 + tier * 7919);
  const shaftW = DOODLE_SHAFT_WIDTH;
  const climbH = meta.doodleHeight ?? 3600 + tier * 380;
  const startFloorY = climbH; // Bottom floor (higher Y = lower altitude!)
  const goalY = 260; // Top summit terrace Y
  const totalHeight = startFloorY + 180;

  const platforms: DoodlePlatform[] = [];
  const hazards: DoodleHazard[] = [];
  const coins: Coin[] = [];
  const signs: { x: number; y: number; text: string }[] = [];
  let uid = 1;

  const makePad = (
    x: number,
    y: number,
    w: number,
    kind: DoodlePlatformKind,
    moveAmpX = 0,
    moveSpeed = 0,
    movePhase = 0
  ): DoodlePlatform => ({
    id: uid++,
    x,
    y,
    w,
    h: 18,
    origX: x,
    origY: y,
    kind,
    moveAmpX,
    moveSpeed,
    movePhase,
    broken: false,
    breakTimer: 0,
    fallVy: 0,
    vanished: false,
    springAnim: 0,
  });

  // Solid full-width starting floor so standing still bounces safely forever!
  platforms.push(makePad(0, startFloorY, shaftW, 'normal'));
  signs.push({ x: shaftW / 2, y: startFloorY - 2, text: '← → Bouge · Saut auto !' });

  // Reserve 3 guaranteed checkpoint elevations (1st ~28%, 2nd ~52%, 3rd ~76%)
  // Lower Y = higher up! Progress goes startFloorY -> goalY.
  const spanY = startFloorY - goalY;
  const cpTargets = [
    startFloorY - spanY * 0.28,
    startFloorY - spanY * 0.53,
    startFloorY - spanY * 0.77,
  ];
  const cpPlaced: Checkpoint[] = [];
  let nextCpIdx = 0;

  const padBaseW = Math.max(78, 102 - tier * 2.2);
  let curY = startFloorY - 92;
  let lastCenterX = shaftW / 2;
  let stepCount = 0;

  // Guaranteed passable spine climbing strictly upward (every step dy <= 116px < 156px max jump!)
  let lastPlacedY = startFloorY;
  while (curY > goalY + 85) {
    // Place dedicated wide safe checkpoint terrace when crossing each target elevation
    if (nextCpIdx < cpTargets.length && curY <= cpTargets[nextCpIdx]) {
      const cpY = Math.round(curY);
      const cpW = 240;
      const cpX = (shaftW - cpW) / 2;
      platforms.push(makePad(cpX, cpY, cpW, 'normal'));
      lastPlacedY = cpY;
      cpPlaced.push({ x: shaftW / 2, y: cpY, activated: false });
      coins.push({
        id: uid++,
        x: shaftW / 2,
        y: cpY - 42,
        r: 16,
        kind: nextCpIdx === 1 ? 'mercy' : 'normal',
        collected: false,
        label: nextCpIdx === 1 ? '-1' : undefined,
        bobOffset: cpY * 0.01,
      });
      signs.push({ x: shaftW / 2, y: cpY - 2, text: `Palier ${nextCpIdx + 1}` });
      lastCenterX = shaftW / 2;
      nextCpIdx++;
      curY -= 94;
      stepCount++;
      continue;
    }

    // Pick spine platform type (NEVER 'breakable' or 'spike' so the golden path is 100% beatable!)
    const roll = rng();
    let kind: DoodlePlatformKind = 'normal';
    if (stepCount <= 2) {
      kind = 'normal';
    } else if (roll < 0.09 + (tier >= 5 ? 0.02 : 0)) {
      kind = 'spring';
    } else if (roll < 0.14) {
      kind = 'trampoline';
    } else if (roll < 0.16 + tier * 0.032) {
      kind = 'moving';
    } else if (tier >= 2 && roll < 0.18 + tier * 0.045) {
      kind = 'vanish';
    }

    const w = kind === 'spring' || kind === 'trampoline' ? Math.max(84, padBaseW + 6) : padBaseW;
    // Place horizontally reachable (max delta ~210px, wrapping also helps!)
    const shift = (rng() * 2 - 1) * Math.min(200, 120 + tier * 10);
    let centerX = lastCenterX + shift;
    if (centerX < w / 2 + 18) centerX = w / 2 + 18 + rng() * 90;
    if (centerX > shaftW - w / 2 - 18) centerX = shaftW - w / 2 - 18 - rng() * 90;
    const px = Math.round(centerX - w / 2);

    const moveAmpX =
      kind === 'moving'
        ? Math.min(
            Math.max(45, 70 + tier * 8),
            Math.max(30, Math.min(px - 10, shaftW - px - w - 10))
          )
        : 0;
    const moveSpeed = kind === 'moving' ? 1.5 + tier * 0.18 + rng() * 0.45 : 0;

    const py = Math.round(curY);
    platforms.push(makePad(px, py, Math.round(w), kind, moveAmpX, moveSpeed, rng() * Math.PI * 2));
    lastPlacedY = py;

    // Cheerful coin arc above normal/spring pads
    if (kind === 'spring' || kind === 'trampoline') {
      coins.push({
        id: uid++,
        x: px + w / 2,
        y: curY - 78,
        r: 13,
        kind: 'normal',
        collected: false,
        bobOffset: curY * 0.02,
      });
    } else if (rng() < 0.32) {
      coins.push({
        id: uid++,
        x: px + w / 2,
        y: curY - 40,
        r: 13,
        kind: 'normal',
        collected: false,
        bobOffset: curY * 0.02,
      });
    }

    // Offset decoy / troll pads on the opposite side of the shaft (always leaves golden path open!)
    const farLeft = centerX > shaftW / 2;
    const decoyW = Math.round(Math.max(72, padBaseW - 8));
    const decoyX = farLeft
      ? Math.round(24 + rng() * Math.max(20, shaftW * 0.32 - decoyW))
      : Math.round(shaftW * 0.62 + rng() * Math.max(20, shaftW * 0.36 - decoyW));
    const decoyY = Math.round(curY + (rng() * 34 - 17));
    const clearOfSpine = Math.abs(decoyX + decoyW / 2 - centerX) >= w / 2 + decoyW / 2 + 24;

    if (clearOfSpine && stepCount >= 2) {
      const decoyRoll = rng();
      if (decoyRoll < 0.28 + tier * 0.025) {
        platforms.push(makePad(decoyX, decoyY, decoyW, 'breakable'));
      } else if (tier >= 1 && decoyRoll < 0.42 + tier * 0.032) {
        platforms.push(makePad(decoyX, decoyY, decoyW, 'spike'));
      } else if (rng() < 0.28) {
        platforms.push(makePad(decoyX, decoyY, decoyW, 'normal'));
      }
    }

    // Occasional hovering doodle spike-mine hazards (kept strictly clear of checkpoint pockets!)
    const nearCp = cpTargets.some((ty) => Math.abs(curY - ty) < 150);
    if (
      !nearCp &&
      stepCount >= 4 &&
      stepCount % Math.max(4, 9 - Math.floor(tier / 2)) === 0 &&
      tier >= 1
    ) {
      const hx = farLeft ? 95 + rng() * 90 : shaftW - 185 + rng() * 90;
      const hy = curY - 46;
      hazards.push({
        id: uid++,
        x: hx,
        y: hy,
        origX: hx,
        origY: hy,
        r: 18,
        moveAmpX: tier >= 4 ? 38 + tier * 3 : 0,
        moveSpeed: tier >= 4 ? 1.4 + tier * 0.14 : 0,
        movePhase: rng() * Math.PI * 2,
      });
    }

    // Keep vertical step STRICTLY within safe single auto-bounce height (~156px apex)
    const maxStep = Math.min(116, 94 + tier * 2.2);
    const minStep = Math.min(82, 70 + tier * 1.2);
    const dy = minStep + rng() * (maxStep - minStep);
    curY -= dy;
    lastCenterX = centerX;
    stepCount++;
  }

  // Ensure final climb onto the summit terrace never exceeds 112px
  if (lastPlacedY - goalY > 112) {
    const midY = Math.round((lastPlacedY + goalY) / 2);
    const midW = Math.max(96, padBaseW);
    platforms.push(makePad(Math.round((shaftW - midW) / 2), midY, Math.round(midW), 'normal'));
  }

  // Final wide triumph summit terrace spanning the whole shaft width!
  platforms.push(makePad(0, goalY, shaftW, 'normal'));

  // Guarantee exactly 3 ordered checkpoints (bottom-to-top: ascending progress!)
  while (cpPlaced.length < 3) {
    const idx = cpPlaced.length;
    const fallbackY = cpTargets[idx] ?? startFloorY - spanY * (0.28 + idx * 0.24);
    platforms.push(makePad((shaftW - 240) / 2, Math.round(fallbackY), 240, 'normal'));
    cpPlaced.push({ x: shaftW / 2, y: Math.round(fallbackY), activated: false });
  }
  // Sort ascending by altitude (largest Y first = earliest checkpoint climbed to!)
  cpPlaced.sort((a, b) => b.y - a.y);

  const spawnX = (shaftW - PLAYER_HITBOX_W) / 2;
  const spawnY = startFloorY - PLAYER_HITBOX_H - 6;

  return {
    index: meta.index,
    name: meta.name,
    difficulty: meta.difficulty,
    theme: meta.theme,
    underground: false,
    scrollSpeed: 0,
    freefall: false,
    fallSpeed: 0,
    doodle: true,
    micro: false,
    microLaps: 0,
    microRoadHalfW: 0,
    microTableStyle: 'wood',
    microTrack: [],
    microCheckpointSegs: [],
    microHazards: [],
    microProps: [],
    shaftWidth: shaftW,
    width: shaftW,
    height: totalHeight,
    spawnX,
    spawnY,
    tiles: [],
    spikes: [],
    spikeBlocks: [],
    doodlePlatforms: platforms,
    doodleHazards: hazards,
    fallingBlocks: [],
    platforms: [],
    coins,
    signs,
    checkpoint: cpPlaced[1] ?? cpPlaced[0],
    checkpoints: cpPlaced,
    goal: {
      x: shaftW / 2,
      y: goalY,
      poleHeight: 150,
      reached: false,
      wavePhase: 0,
    },
  };
}

// ── World 5: Micro Machines '96 Tabletop Track Generator (Levels 41–50) ─────

function sampleClosedLoop(controlPts: MicroPoint[], samplesPerSeg: number): MicroPoint[] {
  const n = controlPts.length;
  const out: MicroPoint[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = controlPts[(i - 1 + n) % n];
    const p1 = controlPts[i];
    const p2 = controlPts[(i + 1) % n];
    const p3 = controlPts[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      // Uniform Catmull-Rom closed loop interpolation
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      out.push({ x, y });
    }
  }
  return out;
}

function minDistToTrackPts(pts: MicroPoint[], x: number, y: number): number {
  let bestSq = Infinity;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq > 1e-6 ? ((x - a.x) * dx + (y - a.y) * dy) / lenSq : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const px = a.x + dx * t;
    const py = a.y + dy * t;
    const dSq = (x - px) * (x - px) + (y - py) * (y - py);
    if (dSq < bestSq) bestSq = dSq;
  }
  return Math.sqrt(bestSq);
}

const MICRO_TRACK_DESIGNS: {
  roadHalfW: number;
  pts: MicroPoint[];
}[] = [
  // 41: Bureau d'Elrik — classic friendly tabletop oval with sweeping right chicane
  {
    roadHalfW: 86,
    pts: [
      { x: 900, y: 1280 },
      { x: 1520, y: 1280 },
      { x: 1960, y: 1080 },
      { x: 1980, y: 660 },
      { x: 1540, y: 440 },
      { x: 1080, y: 620 },
      { x: 640, y: 480 },
      { x: 380, y: 800 },
      { x: 460, y: 1180 },
    ],
  },
  // 42: Table du petit-déj — wide kidney circuit with sweeping hairpin
  {
    roadHalfW: 84,
    pts: [
      { x: 860, y: 1360 },
      { x: 1560, y: 1360 },
      { x: 2080, y: 1120 },
      { x: 2040, y: 620 },
      { x: 1560, y: 380 },
      { x: 1180, y: 540 },
      { x: 1040, y: 860 },
      { x: 680, y: 880 },
      { x: 480, y: 580 },
      { x: 340, y: 980 },
      { x: 460, y: 1300 },
    ],
  },
  // 43: Tapis de billard — long fast straights + tight corner pockets
  {
    roadHalfW: 82,
    pts: [
      { x: 980, y: 1420 },
      { x: 1760, y: 1420 },
      { x: 2180, y: 1160 },
      { x: 2180, y: 620 },
      { x: 1780, y: 380 },
      { x: 1120, y: 380 },
      { x: 860, y: 640 },
      { x: 520, y: 480 },
      { x: 340, y: 840 },
      { x: 460, y: 1280 },
    ],
  },
  // 44: Atelier bricolage — technical S-curves around workbench
  {
    roadHalfW: 80,
    pts: [
      { x: 920, y: 1480 },
      { x: 1620, y: 1480 },
      { x: 2120, y: 1260 },
      { x: 2140, y: 880 },
      { x: 1700, y: 740 },
      { x: 1960, y: 420 },
      { x: 1400, y: 340 },
      { x: 960, y: 560 },
      { x: 560, y: 420 },
      { x: 340, y: 780 },
      { x: 560, y: 1120 },
      { x: 440, y: 1380 },
    ],
  },
  // 45: Trousse d'école — notebook grand loop with double hairpin
  {
    roadHalfW: 79,
    pts: [
      { x: 1020, y: 1520 },
      { x: 1760, y: 1520 },
      { x: 2240, y: 1280 },
      { x: 2240, y: 780 },
      { x: 1860, y: 440 },
      { x: 1400, y: 420 },
      { x: 1240, y: 820 },
      { x: 920, y: 920 },
      { x: 820, y: 480 },
      { x: 440, y: 460 },
      { x: 340, y: 940 },
      { x: 480, y: 1400 },
    ],
  },
  // 46: Comptoir rétro — diner fast outer loop + dipping inner bay
  {
    roadHalfW: 78,
    pts: [
      { x: 1040, y: 1540 },
      { x: 1820, y: 1540 },
      { x: 2320, y: 1280 },
      { x: 2340, y: 720 },
      { x: 1960, y: 380 },
      { x: 1440, y: 380 },
      { x: 1180, y: 660 },
      { x: 960, y: 400 },
      { x: 480, y: 420 },
      { x: 340, y: 820 },
      { x: 660, y: 1060 },
      { x: 420, y: 1360 },
    ],
  },
  // 47: Jardin miniature — winding botanical loop
  {
    roadHalfW: 76,
    pts: [
      { x: 1000, y: 1580 },
      { x: 1760, y: 1580 },
      { x: 2280, y: 1380 },
      { x: 2340, y: 940 },
      { x: 1880, y: 860 },
      { x: 2140, y: 460 },
      { x: 1560, y: 360 },
      { x: 1180, y: 620 },
      { x: 780, y: 380 },
      { x: 380, y: 600 },
      { x: 360, y: 1080 },
      { x: 680, y: 1260 },
      { x: 480, y: 1480 },
    ],
  },
  // 48: Circuit de liège — wide Grand Prix corkboard track
  {
    roadHalfW: 75,
    pts: [
      { x: 1100, y: 1600 },
      { x: 1920, y: 1600 },
      { x: 2420, y: 1320 },
      { x: 2400, y: 760 },
      { x: 2020, y: 420 },
      { x: 1560, y: 440 },
      { x: 1440, y: 880 },
      { x: 1080, y: 980 },
      { x: 960, y: 440 },
      { x: 520, y: 420 },
      { x: 340, y: 840 },
      { x: 560, y: 1260 },
      { x: 480, y: 1500 },
    ],
  },
  // 49: Garage d'Elrik — sharp switchbacks + rapid straightaways
  {
    roadHalfW: 74,
    pts: [
      { x: 1120, y: 1640 },
      { x: 1960, y: 1640 },
      { x: 2460, y: 1360 },
      { x: 2440, y: 940 },
      { x: 1980, y: 880 },
      { x: 2280, y: 480 },
      { x: 1760, y: 360 },
      { x: 1360, y: 660 },
      { x: 1120, y: 380 },
      { x: 560, y: 420 },
      { x: 340, y: 840 },
      { x: 740, y: 1120 },
      { x: 420, y: 1420 },
    ],
  },
  // 50: Grand Prix ultime — legendary championship velvet circuit
  {
    roadHalfW: 73,
    pts: [
      { x: 1140, y: 1680 },
      { x: 2040, y: 1680 },
      { x: 2540, y: 1380 },
      { x: 2520, y: 860 },
      { x: 2140, y: 760 },
      { x: 2380, y: 420 },
      { x: 1780, y: 340 },
      { x: 1460, y: 680 },
      { x: 1140, y: 420 },
      { x: 720, y: 380 },
      { x: 360, y: 680 },
      { x: 640, y: 1020 },
      { x: 360, y: 1340 },
      { x: 560, y: 1580 },
    ],
  },
];

const MICRO_STYLE_PROPS: Record<MicroTableStyle, { kinds: MicroPropKind[]; colors: string[] }> = {
  wood: { kinds: ['pencil', 'eraser', 'mug', 'ruler', 'paperclip'], colors: ['#f59e0b', '#ec4899', '#38bdf8', '#fde68a', '#94a3b8'] },
  picnic: { kinds: ['plate', 'mug', 'coaster', 'chip', 'die'], colors: ['#f8fafc', '#ef4444', '#facc15', '#fb923c', '#22c55e'] },
  felt: { kinds: ['domino', 'die', 'chip', 'coaster', 'trophy'], colors: ['#f8fafc', '#ef4444', '#3b82f6', '#eab308', '#a855f7'] },
  workbench: { kinds: ['nut', 'ruler', 'pencil', 'paperclip', 'eraser'], colors: ['#cbd5e1', '#facc15', '#ef4444', '#94a3b8', '#f97316'] },
  notebook: { kinds: ['pencil', 'crayon', 'eraser', 'ruler', 'paperclip'], colors: ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#ec4899'] },
  diner: { kinds: ['plate', 'mug', 'coaster', 'chip', 'die'], colors: ['#22d3ee', '#f43f5e', '#fef08a', '#f8fafc', '#fb923c'] },
  garden: { kinds: ['pot', 'plate', 'coaster', 'crayon', 'die'], colors: ['#c2410c', '#4ade80', '#fde047', '#f472b6', '#38bdf8'] },
  cork: { kinds: ['paperclip', 'ruler', 'pencil', 'domino', 'coaster'], colors: ['#eab308', '#fb923c', '#ef4444', '#f8fafc', '#3b82f6'] },
  garage: { kinds: ['nut', 'coaster', 'ruler', 'trophy', 'chip'], colors: ['#94a3b8', '#facc15', '#ef4444', '#38bdf8', '#f97316'] },
  velvet: { kinds: ['trophy', 'chip', 'die', 'domino', 'coaster'], colors: ['#facc15', '#a855f7', '#ec4899', '#f8fafc', '#22d3ee'] },
};

function buildMicroLevel(meta: LevelMeta): LevelData {
  const tier = Math.max(0, Math.min(9, meta.index - 40));
  const design = MICRO_TRACK_DESIGNS[tier];
  const style = meta.microTableStyle ?? 'wood';
  const laps = meta.microLaps ?? (tier < 4 ? 2 : 3);
  const track = sampleClosedLoop(design.pts, 14);
  const n = track.length;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of track) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const worldPad = 420;
  const shiftX = worldPad - minX;
  const shiftY = worldPad - minY;
  for (const p of track) {
    p.x += shiftX;
    p.y += shiftY;
  }
  const width = Math.ceil(maxX - minX + worldPad * 2);
  const height = Math.ceil(maxY - minY + worldPad * 2);
  const roadHalfW = design.roadHalfW;

  // Ordered checkpoint gates at 25%, 50%, 75% around the closed loop
  const cpSegs = [
    Math.floor(n * 0.25),
    Math.floor(n * 0.5),
    Math.floor(n * 0.75),
  ];
  const checkpoints: Checkpoint[] = cpSegs.map((seg) => ({
    x: track[seg].x,
    y: track[seg].y,
    activated: false,
  }));

  const spawnX = track[0].x;
  const spawnY = track[0].y;
  const rng = mulberry32(4100 + tier * 173 + 91);

  const isNearGate = (seg: number, distSegs: number) => {
    const checkList = [0, ...cpSegs];
    return checkList.some((g) => {
      const diff = Math.abs(seg - g);
      return Math.min(diff, n - diff) <= distSegs;
    });
  };

  // Scatter coins along sweeping apexes (both rewarding racing lines and enabling shield perks)
  const coins: Coin[] = [];
  let coinId = 1;
  const coinCount = 16 + Math.min(10, tier);
  for (let i = 0; i < coinCount; i++) {
    const seg = Math.floor(((i + 0.5) / coinCount) * n) % n;
    if (isNearGate(seg, 2)) continue;
    const p = track[seg];
    const pNext = track[(seg + 1) % n];
    const dx = pNext.x - p.x;
    const dy = pNext.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const offset = (i % 3 === 0 ? 0.34 : i % 3 === 1 ? -0.34 : 0) * roadHalfW;
    coins.push({
      id: coinId++,
      x: p.x + nx * offset,
      y: p.y + ny * offset,
      r: 12,
      kind: 'normal',
      collected: false,
      bobOffset: rng() * Math.PI * 2,
    });
  }

  // Place tabletop hazards: boost pads, oil slicks, glue spills, thumbtack spikes, rolling balls
  const hazards: MicroHazard[] = [];
  let hazId = 1;
  const totalSlots = 8 + tier * 2;
  for (let i = 0; i < totalSlots; i++) {
    const seg = Math.floor(((i + 0.4) / totalSlots) * n) % n;
    if (isNearGate(seg, 4)) continue;
    const p = track[seg];
    const pNext = track[(seg + 1) % n];
    const dx = pNext.x - p.x;
    const dy = pNext.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;
    const tangentAngle = Math.atan2(ty, tx);

    let kind: MicroHazardKind;
    const mod = (i + tier) % 5;
    if (mod === 0) kind = 'boost';
    else if (mod === 1) kind = 'oil';
    else if (mod === 2) kind = 'tack';
    else if (mod === 3) kind = 'glue';
    else kind = tier >= 1 ? 'ball' : 'oil';

    const sideSign = i % 2 === 0 ? 1 : -1;
    const latOffset =
      kind === 'boost'
        ? 0
        : kind === 'ball'
        ? 0
        : sideSign * roadHalfW * (0.3 + rng() * 0.25);

    const hx = p.x + nx * latOffset;
    const hy = p.y + ny * latOffset;
    hazards.push({
      id: hazId++,
      kind,
      x: hx,
      y: hy,
      origX: hx,
      origY: hy,
      r: kind === 'boost' ? 26 : kind === 'oil' ? 24 : kind === 'glue' ? 26 : kind === 'ball' ? 16 : 13,
      angle: kind === 'ball' ? tangentAngle + Math.PI / 2 : tangentAngle,
      moveAmp: kind === 'ball' ? roadHalfW * 0.56 : 0,
      moveSpeed: kind === 'ball' ? 1.55 + tier * 0.14 : 0,
      movePhase: rng() * Math.PI * 2,
    });
  }

  // Place giant decorative tabletop props strictly outside the road curbs
  const propPool = MICRO_STYLE_PROPS[style];
  const props: MicroProp[] = [];
  const safeClearance = roadHalfW + 66;
  let attempts = 0;
  const targetProps = 26;
  while (props.length < targetProps && attempts < 360) {
    attempts += 1;
    const px = 90 + rng() * (width - 180);
    const py = 90 + rng() * (height - 180);
    if (minDistToTrackPts(track, px, py) < safeClearance) continue;
    if (props.some((pr) => Math.hypot(pr.x - px, pr.y - py) < 110)) continue;
    props.push({
      kind: propPool.kinds[Math.floor(rng() * propPool.kinds.length)],
      x: px,
      y: py,
      angle: rng() * Math.PI * 2,
      scale: 0.85 + rng() * 0.45,
      color: propPool.colors[Math.floor(rng() * propPool.colors.length)],
    });
  }

  return {
    index: meta.index,
    name: meta.name,
    difficulty: meta.difficulty,
    theme: meta.theme,
    underground: false,
    scrollSpeed: 0,
    freefall: false,
    fallSpeed: 0,
    doodle: false,
    micro: true,
    microLaps: laps,
    microRoadHalfW: roadHalfW,
    microTableStyle: style,
    microTrack: track,
    microCheckpointSegs: cpSegs,
    microHazards: hazards,
    microProps: props,
    shaftWidth: 0,
    width,
    height,
    spawnX,
    spawnY,
    tiles: [],
    spikes: [],
    spikeBlocks: [],
    doodlePlatforms: [],
    doodleHazards: [],
    fallingBlocks: [],
    platforms: [],
    coins,
    signs: [],
    checkpoint: checkpoints[1] ?? checkpoints[0],
    checkpoints,
    goal: {
      x: spawnX,
      y: spawnY,
      poleHeight: 0,
      reached: false,
      wavePhase: 0,
    },
  };
}

// ── Difficulty-based Checkpoint Builders (easy: 1, normal: 2, max: 3) ──────

function findSafeHorizontalCheckpoint(
  level: LevelData,
  targetX: number,
  avoidXs: number[]
): { cp: Checkpoint; tileRow: number } | null {
  const solidSurfaceTiles = level.tiles.filter(
    (t) =>
      (t.kind === 'grass' || t.kind === 'stone' || t.kind === 'brick') &&
      t.solid &&
      t.y >= 5 * TILE_SIZE &&
      t.y <= 14 * TILE_SIZE
  );
  if (solidSurfaceTiles.length === 0) return null;

  // Prefer tiles that have open air directly above them (not buried underground dirt/walls)
  const openTiles = solidSurfaceTiles.filter((t) => {
    const cx = t.x + t.w / 2;
    if (cx < level.spawnX + TILE_SIZE * 8 || cx > level.goal.x - TILE_SIZE * 8) return false;
    if (avoidXs.some((ax) => Math.abs(cx - ax) < TILE_SIZE * 8)) return false;
    const blockedAbove = level.tiles.some(
      (u) =>
        u.solid &&
        u.id !== t.id &&
        u.x < cx &&
        u.x + u.w > cx &&
        u.y < t.y &&
        u.y + u.h > t.y - PLAYER_HITBOX_H - 18
    );
    return !blockedAbove;
  });

  const pool = openTiles.length > 0 ? openTiles : solidSurfaceTiles;
  let best: Tile | null = null;
  let bestDist = Infinity;
  for (const t of pool) {
    const cx = t.x + t.w / 2;
    const d = Math.abs(cx - targetX);
    if (d < bestDist) {
      bestDist = d;
      best = t;
    }
  }
  if (!best) return null;
  return {
    cp: { x: best.x + best.w / 2, y: best.y, activated: false },
    tileRow: best.y,
  };
}

function findSafeFreefallCheckpointY(level: LevelData, targetY: number): number {
  // Scan vertically around targetY for a clear safe band with zero spike blocks near spawn
  const minY = level.spawnY + 420;
  const maxY = level.goal.y - 420;
  const clamped = Math.max(minY, Math.min(maxY, targetY));

  const isSafe = (y: number) =>
    !level.spikeBlocks.some(
      (sb) => sb.origY + sb.h > y - 95 && sb.origY < y + 125
    );

  if (isSafe(clamped)) return Math.round(clamped);

  for (let delta = 24; delta <= 600; delta += 24) {
    const down = clamped + delta;
    if (down <= maxY && isSafe(down)) return Math.round(down);
    const up = clamped - delta;
    if (up >= minY && isSafe(up)) return Math.round(up);
  }
  return Math.round(clamped);
}

function applyCheckpointsForDifficulty(level: LevelData, difficulty: Difficulty): LevelData {
  const desiredCount = getCheckpointCountForDifficulty(difficulty);

  if (level.micro) {
    const allSegs = level.microCheckpointSegs;
    const chosenSegs =
      desiredCount >= 3
        ? allSegs.slice(0, 3)
        : desiredCount === 2
        ? [Math.floor(level.microTrack.length * 0.34), Math.floor(level.microTrack.length * 0.67)]
        : [Math.floor(level.microTrack.length * 0.5)];
    const cps: Checkpoint[] = chosenSegs.map((seg) => ({
      x: level.microTrack[seg].x,
      y: level.microTrack[seg].y,
      activated: false,
    }));
    return {
      ...level,
      microCheckpointSegs: chosenSegs,
      checkpoint: cps[0] ?? level.checkpoint,
      checkpoints: cps,
    };
  }

  if (level.doodle) {
    const all = [...level.checkpoints].sort((a, b) => b.y - a.y); // Bottom -> top
    const chosen =
      desiredCount >= 3
        ? all.slice(0, 3)
        : desiredCount === 2
        ? [all[0], all[2] ?? all[1]].filter(Boolean)
        : [all[1] ?? all[0]].filter(Boolean);
    chosen.sort((a, b) => b.y - a.y);
    return {
      ...level,
      checkpoint: chosen[0] ?? level.checkpoint,
      checkpoints: chosen.map((c) => ({ ...c, activated: false })),
    };
  }

  if (level.freefall) {
    const mid = { ...level.checkpoint, activated: false };
    if (desiredCount === 1) {
      return { ...level, checkpoint: mid, checkpoints: [mid] };
    }
    const span = level.goal.y - level.spawnY;
    const list: Checkpoint[] = [mid];
    if (desiredCount >= 2) {
      const lateY = findSafeFreefallCheckpointY(level, level.spawnY + span * 0.76);
      list.push({ x: level.shaftWidth / 2, y: lateY, activated: false });
    }
    if (desiredCount >= 3) {
      const earlyY = findSafeFreefallCheckpointY(level, level.spawnY + span * 0.27);
      list.push({ x: level.shaftWidth / 2, y: earlyY, activated: false });
    }
    list.sort((a, b) => a.y - b.y);
    return {
      ...level,
      checkpoint: list[Math.floor(list.length / 2)],
      checkpoints: list,
    };
  }

  // Worlds 1 & 2 (Surface & Underground horizontal levels)
  const mid = { ...level.checkpoint, activated: false };
  if (desiredCount === 1) {
    return { ...level, checkpoint: mid, checkpoints: [mid] };
  }

  const spanX = level.goal.x - level.spawnX;
  const list: Checkpoint[] = [mid];
  const avoidXs: number[] = [mid.x];
  const extraTargets =
    desiredCount >= 3
      ? [level.spawnX + spanX * 0.26, level.spawnX + spanX * 0.76]
      : [level.spawnX + spanX * 0.75];

  const addedXs: number[] = [];
  for (const tx of extraTargets) {
    const found = findSafeHorizontalCheckpoint(level, tx, avoidXs);
    if (found) {
      list.push(found.cp);
      avoidXs.push(found.cp.x);
      addedXs.push(found.cp.x);
    }
  }

  // Guarantee zero spikes or falling blocks sit directly on newly added checkpoint spawn zones
  const spikes =
    addedXs.length > 0
      ? level.spikes.filter(
          (s) => !addedXs.some((ax) => Math.abs(s.x + s.w / 2 - ax) < TILE_SIZE * 1.35)
        )
      : level.spikes;
  const fallingBlocks =
    addedXs.length > 0
      ? level.fallingBlocks.filter(
          (fb) => !addedXs.some((ax) => Math.abs(fb.x + fb.w / 2 - ax) < TILE_SIZE * 1.3)
        )
      : level.fallingBlocks;

  list.sort((a, b) => a.x - b.x);
  return {
    ...level,
    spikes,
    fallingBlocks,
    checkpoint: list[Math.floor(list.length / 2)],
    checkpoints: list,
  };
}

/**
 * Pure deterministic trap thinning for lower difficulty modes.
 * 'max' leaves 100% of traps and speeds untouched (original challenge),
 * while scaling checkpoint counts: easy = 1, normal = 2, max = 3.
 */
export function applyDifficulty(level: LevelData, difficulty: Difficulty): LevelData {
  if (difficulty === 'max') {
    return applyCheckpointsForDifficulty(level, difficulty);
  }

  if (level.micro) {
    const roadMult = difficulty === 'easy' ? 1.18 : 1.08;
    const speedMult = difficulty === 'easy' ? 0.68 : 0.85;
    let tackSeen = 0;
    let ballSeen = 0;
    const microHazards = level.microHazards
      .filter((h) => {
        if (h.kind === 'boost') return true;
        if (h.kind === 'tack') {
          tackSeen += 1;
          return difficulty === 'easy' ? tackSeen % 3 === 0 : tackSeen % 2 === 1;
        }
        if (h.kind === 'ball') {
          ballSeen += 1;
          return difficulty === 'easy' ? ballSeen % 3 === 0 : ballSeen % 2 === 1;
        }
        return true;
      })
      .map((h) => ({
        ...h,
        moveSpeed: h.moveSpeed * speedMult,
      }));
    return applyCheckpointsForDifficulty(
      {
        ...level,
        microRoadHalfW: Math.round(level.microRoadHalfW * roadMult),
        microHazards,
      },
      difficulty
    );
  }

  if (level.doodle) {
    let spikeIdx = 0;
    let breakIdx = 0;
    const doodlePlatforms = level.doodlePlatforms.map((p) => {
      if (p.kind === 'spike') {
        spikeIdx += 1;
        // Easy turns most spike pads into friendly normal pads; Normal turns half into normal pads
        const soften = difficulty === 'easy' ? spikeIdx % 4 !== 0 : spikeIdx % 2 === 0;
        if (soften) return { ...p, kind: 'normal' as const };
      } else if (p.kind === 'breakable' && difficulty === 'easy') {
        breakIdx += 1;
        if (breakIdx % 2 === 0) return { ...p, kind: 'normal' as const };
      } else if (p.kind === 'moving') {
        return {
          ...p,
          moveSpeed: p.moveSpeed * (difficulty === 'easy' ? 0.65 : 0.85),
        };
      }
      return p;
    });

    const doodleHazards = level.doodleHazards.filter((_, i) =>
      difficulty === 'easy' ? i % 3 === 0 : i % 2 === 0
    );

    return applyCheckpointsForDifficulty(
      {
        ...level,
        doodlePlatforms,
        doodleHazards,
      },
      difficulty
    );
  }

  if (level.freefall) {
    const fallSpeed = getEffectiveSpeed(level.fallSpeed, difficulty, 'fall');
    const keepBlocks: SpikeBlock[] = [];
    // Group blocks by approximate vertical row so thinning opens real extra breathing room
    const rowCounts = new Map<number, number>();
    for (const sb of level.spikeBlocks) {
      const rowKey = Math.round(sb.origY / 24);
      rowCounts.set(rowKey, (rowCounts.get(rowKey) ?? 0) + 1);
    }

    let soloIndex = 0;
    const rowSeen = new Map<number, number>();
    for (const sb of level.spikeBlocks) {
      const rowKey = Math.round(sb.origY / 24);
      const count = rowCounts.get(rowKey) ?? 1;
      const posInRow = rowSeen.get(rowKey) ?? 0;
      rowSeen.set(rowKey, posInRow + 1);

      let drop = false;
      if (count >= 2) {
        if (difficulty === 'easy') {
          // Drop ~45% of blocks across multi-block rows so barriers open into wide friendly lanes
          drop = (rowKey + posInRow) % 2 === 1;
        } else {
          // Normal: drop 1 in 4 blocks in multi-block rows
          drop = (rowKey + posInRow) % 4 === 3;
        }
      } else {
        if (difficulty === 'easy') {
          drop = soloIndex % 3 === 1;
        } else {
          drop = soloIndex % 5 === 3;
        }
        soloIndex += 1;
      }

      if (drop) continue;

      if (difficulty === 'easy') {
        keepBlocks.push({
          ...sb,
          moveSpeed: sb.moveSpeed * 0.7,
          trollTriggerDist: undefined,
          trollShiftX: undefined,
        });
      } else {
        keepBlocks.push({
          ...sb,
          moveSpeed: sb.moveSpeed * 0.85,
          trollShiftX: sb.trollShiftX !== undefined ? sb.trollShiftX * 0.55 : undefined,
        });
      }
    }

    return applyCheckpointsForDifficulty(
      {
        ...level,
        fallSpeed,
        spikeBlocks: keepBlocks,
      },
      difficulty
    );
  }

  // Worlds 1 & 2 (Surface + Underground auto-scroll)
  const scrollSpeed = getEffectiveSpeed(level.scrollSpeed, difficulty, 'scroll');

  const spikes = level.spikes.filter((_, i) =>
    difficulty === 'easy' ? i % 3 === 0 : i % 3 !== 1
  );

  const keptBlockIds = new Set<number>();
  const fallingBlocks = level.fallingBlocks.filter((b, i) => {
    const keep = difficulty === 'easy' ? i % 3 === 0 : i % 3 !== 1;
    if (keep) keptBlockIds.add(b.id);
    return keep;
  });

  // Avoid dangling trap coins whose falling block was removed
  const linkedCoinIds = new Set<number>();
  for (const b of fallingBlocks) {
    if (b.requireCoinId !== undefined) {
      linkedCoinIds.add(b.requireCoinId);
    }
  }
  const coins = level.coins.map((c) => {
    if (c.kind === 'trap' && !linkedCoinIds.has(c.id)) {
      return { ...c, kind: 'normal' as const };
    }
    return c;
  });

  let crumbleIdx = 0;
  let invIdx = 0;
  const tiles: Tile[] = [];
  for (const t of level.tiles) {
    if (t.kind === 'crumble') {
      const solidify = difficulty === 'easy' ? crumbleIdx % 3 !== 0 : crumbleIdx % 3 === 1;
      crumbleIdx += 1;
      if (solidify) {
        tiles.push({
          ...t,
          kind: t.hasGrassTop ? 'grass' : 'stone',
        });
        continue;
      }
    } else if (t.kind === 'invisible') {
      const remove = difficulty === 'easy' ? invIdx % 3 !== 0 : invIdx % 3 === 1;
      invIdx += 1;
      if (remove) {
        continue;
      }
    }
    tiles.push(t);
  }

  return applyCheckpointsForDifficulty(
    {
      ...level,
      scrollSpeed,
      tiles,
      spikes,
      fallingBlocks,
      coins,
    },
    difficulty
  );
}

/**
 * Builds any of the 50 escalating levels for Rage Elrik Rage
 * (1–10: surface, 11–20: underground auto-scroll, 21–30: free-fall, 31–40: Doodle Jump, 41–50: Micro Machines '96).
 */
export function buildLevel(rawIndex = 0, difficulty: Difficulty = 'max'): LevelData {
  const levelIndex = Math.max(0, Math.min(LEVEL_COUNT - 1, Math.floor(rawIndex)));
  const meta = LEVEL_METAS[levelIndex];
  if (meta.micro) {
    return applyDifficulty(buildMicroLevel(meta), difficulty);
  }
  if (meta.doodle) {
    return applyDifficulty(buildDoodleLevel(meta), difficulty);
  }
  if (meta.freefall) {
    return applyDifficulty(buildFreefallLevel(meta), difficulty);
  }
  const b = createBuilder();

  let goalX = 0;

  switch (levelIndex) {
    case 0: // 1. Prairie piégée (doubled, hills + split route + sky islands + elevated flag)
      addSafeStart(b, 'C’est facile ? →', 10, 12);
      addTerraceSlope(b, 10, 3, true);
      addKaizoPit(b, 3, 2, 4, 0);
      addSkyBridgeOverPit(b, 10, false);
      addCanyonDrop(b, 3, 7, 10);
      addTrapCoinBrick(b, 1);
      addCheckpointZone(b, true, true);
      addSplitRoute(b, 15, 3.5, true);
      addSkyIslandChain(b, [-1.5, -1.5, 2], { islandLen: 3, gap: 2.3 });
      addFakeStairs(b, true, true);
      addKaizoPit(b, 3.5, 2, 4, 0);
      goalX = addFinalAmbush(b, 0);
      break;

    case 1: // 2. Pluie de blocs
      addSafeStart(b, 'Regarde en haut ↑', 9, 12);
      addTowerClimb(b, 8, true);
      addTrapCoinBrick(b, 2);
      addCanyonDrop(b, 4.5, 8, 10);
      addThwompCorridor(b, 3);
      addSkyIslandChain(b, [-2, 1.5, -1.5], { islandLen: 3, gap: 2.4 });
      addCheckpointZone(b, true, true);
      addSplitRoute(b, 16, 3.5, true);
      addThwompCorridor(b, 3);
      addTerraceSlope(b, 12, 3, true);
      addCursedArch(b, 3, true);
      addSkyBridgeOverPit(b, 11, true);
      goalX = addFinalAmbush(b, 1);
      break;

    case 2: // 3. Pont trompeur
      addSafeStart(b, 'Cours vite ! →', 9, 11);
      addSkyBridgeOverPit(b, 12, true);
      addVerticalElevator(b, 7, { dodge: false, speed: 2.6 });
      addCrumbleBridge(b, 5, true, 4);
      addCanyonDrop(b, 5, 7, 9);
      addSplitRoute(b, 16, 3.2, true);
      addCheckpointZone(b, true, true);
      addDodgeChasm(b, 2, 3.9);
      addSkyIslandChain(b, [-2, -1.5, 2.5, -2], { islandLen: 3, gap: 2.5 });
      addThwompCorridor(b, 3);
      goalX = addFinalAmbush(b, 2);
      break;

    case 3: // 4. Arche maudite
      addSafeStart(b, 'Tête baissée ?', 9, 12);
      addCursedArch(b, 4, true);
      addTerraceSlope(b, 8, 3, true);
      addSplitRoute(b, 16, 3.0, true);
      addCanyonDrop(b, 5, 8, 11);
      addCursedArch(b, 4, true);
      addTowerClimb(b, 7, true);
      addCheckpointZone(b, true, true);
      addCursedArch(b, 5, true);
      addVerticalElevator(b, 12, { dodge: true, speed: 3.1 });
      addKaizoPit(b, 3.8, 2, 4, -2);
      addCursedArch(b, 5, true);
      goalX = addFinalAmbush(b, 3);
      break;

    case 4: // 5. Danse fuyante
      addSafeStart(b, 'Elles bougent...', 9, 10);
      addDodgeChasm(b, 3, 4.0);
      addSkyIslandChain(b, [-2, 3, -2, -1.5], { islandLen: 3, gap: 2.6 });
      addVerticalElevator(b, 12, { dodge: true, speed: 3.2 });
      addSplitRoute(b, 16, 3.5, true);
      addCheckpointZone(b, true, true);
      addTowerClimb(b, 7, true);
      addDodgeChasm(b, 3, 4.3);
      addCanyonDrop(b, 4, 7, 9);
      addDodgeChasm(b, 2, 4.4);
      goalX = addFinalAmbush(b, 4);
      break;

    case 5: // 6. Escalier traître
      addSafeStart(b, 'Monte en douceur', 9, 13);
      addFakeStairs(b, true, true);
      addTowerClimb(b, 7, true);
      addSkyBridgeOverPit(b, 12, true);
      addCanyonDrop(b, 5, 7, 11);
      addFakeStairs(b, true, true);
      addCheckpointZone(b, false, true);
      addTerraceSlope(b, 7, 2.5, true);
      addSplitRoute(b, 16, 2.6, true);
      addThwompCorridor(b, 3);
      addCanyonDrop(b, 5, 8, 9);
      addFakeStairs(b, true, true);
      goalX = addFinalAmbush(b, 5);
      break;

    case 6: // 7. Pluie d'enclumes
      addSafeStart(b, 'Casque obligatoire', 9, 12);
      addThwompCorridor(b, 4);
      addTerraceSlope(b, 8, 3, true);
      addTwinThwompBridge(b, 2);
      addCanyonDrop(b, 5, 8, 12);
      addSkyIslandChain(b, [-2, -2, 2.5, -1.5], { islandLen: 3, gap: 2.5 });
      addCheckpointZone(b, true, true);
      addSplitRoute(b, 16, 3.4, true);
      addTwinThwompBridge(b, 3);
      addVerticalElevator(b, 7, { dodge: true, speed: 3.3 });
      addCursedArch(b, 4, true);
      goalX = addFinalAmbush(b, 6);
      break;

    case 7: // 8. Saut de la foi
      addSafeStart(b, 'Double saut vital', 9, 9);
      addSkyBridgeOverPit(b, 13, true);
      addCanyonDrop(b, 4, 7, 10);
      addDodgeChasm(b, 3, 4.3);
      addTowerClimb(b, 6, true);
      addCursedArch(b, 4, true);
      addCheckpointZone(b, false, true);
      addVerticalElevator(b, 12, { dodge: true, speed: 3.5 });
      addSkyIslandChain(b, [-2, -2, 3, -2, -1], { islandLen: 2.8, gap: 2.6 });
      addSplitRoute(b, 16, 3.3, true);
      addCrumbleBridge(b, 5, true, 4);
      goalX = addFinalAmbush(b, 7);
      break;

    case 8: // 9. Labyrinthe troll
      addSafeStart(b, 'Confiance = 0', 8, 12);
      addTowerClimb(b, 7, true);
      addCursedArch(b, 5, true);
      addSkyBridgeOverPit(b, 13, true);
      addCanyonDrop(b, 5, 8, 11);
      addSplitRoute(b, 18, 3.5, true);
      addFakeStairs(b, true, true);
      addCheckpointZone(b, true, true);
      addDodgeChasm(b, 3, 4.6);
      addVerticalElevator(b, 7, { dodge: true, speed: 3.6 });
      addTwinThwompBridge(b, 3);
      addSkyIslandChain(b, [3, -2, -2, 2], { islandLen: 2.8, gap: 2.6 });
      addKaizoPit(b, 4, 2, 4, -2);
      goalX = addFinalAmbush(b, 8);
      break;

    case 9: // 10. Citadelle d'Elrik (Cauchemar — vertical epic finale!)
      addSafeStart(b, 'RAGE ELRIK RAGE', 8, 12);
      addTowerClimb(b, 6.5, true);
      addSkyBridgeOverPit(b, 13, true);
      addCanyonDrop(b, 6, 9, 10);
      addSplitRoute(b, 18, 3.5, true);
      addDodgeChasm(b, 3, 4.6);
      addTwinThwompBridge(b, 3);
      addVerticalElevator(b, 7, { dodge: true, speed: 3.7 });
      addCheckpointZone(b, true, true);
      addDodgeChasm(b, 3, 4.7);
      addThwompCorridor(b, 4);
      addCanyonDrop(b, 5, 8, 11);
      addTrapCoinBrick(b, 2);
      addSkyIslandChain(b, [-2, -2, 2.5, -2], { islandLen: 2.7, gap: 2.6 });
      addTwinThwompBridge(b, 3);
      addCursedArch(b, 5, true);
      addTowerClimb(b, 7, true);
      goalX = addFinalAmbush(b, 9);
      break;

    // ── 10 UNDERGROUND AUTO-SCROLL LEVELS (11–20, vertical caverns + fast chase!) ──
    case 10: // 11. Galerie maudite (76 px/s)
      addSafeStart(b, 'Ne traîne pas →', 8, 12);
      addTerraceSlope(b, 9.5, 2.5, true);
      addSpeedCrumbleRun(b, 3);
      addSplitRoute(b, 15, 3.3, true);
      addCanyonDrop(b, 3.5, 7, 10);
      addSpikeGauntlet(b, 3, true);
      addCheckpointZone(b, true, true);
      addTowerClimb(b, 7, true);
      addSkyIslandChain(b, [2, 2, -2, -1], { islandLen: 3, gap: 2.3 });
      addSpeedCrumbleRun(b, 3);
      addSpikeGauntlet(b, 3, true);
      goalX = addUndergroundAmbush(b, 1);
      break;

    case 11: // 12. Puits des pics (84 px/s)
      addSafeStart(b, 'Regarde le sol !', 8, 10);
      addCanyonDrop(b, 3, 8, 9);
      addSpikeGauntlet(b, 4, true);
      addSkyBridgeOverPit(b, 12, true);
      addSplitRoute(b, 16, 3.2, true);
      addCheckpointZone(b, false, true);
      addSpikeGauntlet(b, 3, true);
      addTowerClimb(b, 7, true);
      addCursedArch(b, 5, true);
      addSpeedCrumbleRun(b, 2);
      addCanyonDrop(b, 5, 7, 10);
      goalX = addUndergroundAmbush(b, 2);
      break;

    case 12: // 13. Grotte effondrée (92 px/s)
      addSafeStart(b, 'Le sol s’effondre', 8, 11);
      addSpeedCrumbleRun(b, 3);
      addSkyIslandChain(b, [-2, -1.5, 3, -2], { islandLen: 3, gap: 2.4 });
      addDodgeChasm(b, 3, 4.3);
      addCanyonDrop(b, 4, 8, 10);
      addCheckpointZone(b, true, true);
      addSplitRoute(b, 16, 3.3, true);
      addSkyBridgeOverPit(b, 12, true);
      addTowerClimb(b, 7, true);
      addSpeedCrumbleRun(b, 3);
      goalX = addUndergroundAmbush(b, 3);
      break;

    case 13: // 14. Voûte d’ombres (100 px/s)
      addSafeStart(b, 'Plafond bas !', 8, 12);
      addCursedArch(b, 5, true);
      addTerraceSlope(b, 8.5, 2.5, true);
      addSpikeGauntlet(b, 3, true);
      addSplitRoute(b, 16, 2.8, true);
      addCanyonDrop(b, 4.5, 8, 11);
      addCheckpointZone(b, false, true);
      addTowerClimb(b, 7, true);
      addCursedArch(b, 5, true);
      addSpeedCrumbleRun(b, 3);
      addThwompCorridor(b, 3);
      goalX = addUndergroundAmbush(b, 4);
      break;

    case 14: // 15. Mine aux enclumes (107 px/s)
      addSafeStart(b, 'Alerte chute !', 8, 11);
      addTwinThwompBridge(b, 3);
      addSkyIslandChain(b, [-2, 3, -2, -1.5], { islandLen: 2.9, gap: 2.4 });
      addVerticalElevator(b, 12, { dodge: false, fast: true });
      addThwompCorridor(b, 4);
      addCheckpointZone(b, true, true);
      addTowerClimb(b, 7, true);
      addTwinThwompBridge(b, 3);
      addSplitRoute(b, 16, 3.0, true);
      addCanyonDrop(b, 4, 7, 10);
      addThwompCorridor(b, 4);
      goalX = addUndergroundAmbush(b, 5);
      break;

    case 15: // 16. Faille fuyante (114 px/s)
      addSafeStart(b, 'Saute sans hésiter', 8, 9);
      addSkyBridgeOverPit(b, 13, true);
      addDodgeChasm(b, 3, 4.6);
      addCanyonDrop(b, 4, 7, 11);
      addSpeedCrumbleRun(b, 3);
      addCheckpointZone(b, false, true);
      addTowerClimb(b, 7, true);
      addDodgeChasm(b, 3, 4.8);
      addSkyIslandChain(b, [3, -2, -2, 2], { islandLen: 2.8, gap: 2.5 });
      addSpikeGauntlet(b, 3, true);
      goalX = addUndergroundAmbush(b, 6);
      break;

    case 16: // 17. Escalier des enfers (121 px/s)
      addSafeStart(b, 'Ne fais confiance à rien', 8, 13);
      addFakeStairs(b, true, true);
      addTowerClimb(b, 7, true);
      addTwinThwompBridge(b, 3);
      addSplitRoute(b, 17, 3.1, true);
      addCanyonDrop(b, 5, 8, 10);
      addCheckpointZone(b, false, true);
      addTerraceSlope(b, 7, 2.5, true);
      addCursedArch(b, 5, true);
      addSkyBridgeOverPit(b, 12, true);
      addTwinThwompBridge(b, 3);
      addSpikeGauntlet(b, 3, true);
      goalX = addUndergroundAmbush(b, 7);
      break;

    case 17: // 18. Couloir infernal (128 px/s)
      addSafeStart(b, 'COUREZ ! →', 7, 12);
      addTerraceSlope(b, 8, 2.5, true);
      addTrapCoinBrick(b, 2);
      addSpeedCrumbleRun(b, 3);
      addCanyonDrop(b, 5, 8, 10);
      addTwinThwompBridge(b, 3);
      addCheckpointZone(b, true, true);
      addSplitRoute(b, 18, 3.5, true);
      addSkyIslandChain(b, [-2, 3, -2, -1], { islandLen: 2.8, gap: 2.5 });
      addSpikeGauntlet(b, 3, true);
      addTwinThwompBridge(b, 3);
      addCursedArch(b, 5, true);
      goalX = addUndergroundAmbush(b, 8);
      break;

    case 18: // 19. Fosse d’Elrik (135 px/s)
      addSafeStart(b, 'La lave monte !', 7, 10);
      addCanyonDrop(b, 3, 7, 9);
      addTwinThwompBridge(b, 3);
      addDodgeChasm(b, 3, 4.9);
      addSkyBridgeOverPit(b, 13, true);
      addTowerClimb(b, 6.5, true);
      addCheckpointZone(b, false, true);
      addSplitRoute(b, 18, 3.2, true);
      addSpikeGauntlet(b, 4, true);
      addCanyonDrop(b, 5, 8, 11);
      addDodgeChasm(b, 3, 5.0);
      addSpeedCrumbleRun(b, 3);
      goalX = addUndergroundAmbush(b, 9);
      break;

    case 19: // 20. Cœur de lave (142 px/s — ultimate vertical cavern gauntlet!)
    default:
      addSafeStart(b, 'RAGE SOUS-TERRAINE', 7, 12);
      addTowerClimb(b, 6.5, true);
      addSkyBridgeOverPit(b, 13, true);
      addCanyonDrop(b, 6, 9, 10);
      addTwinThwompBridge(b, 3);
      addSplitRoute(b, 18, 3.5, true);
      addDodgeChasm(b, 3, 5.0);
      addSpikeGauntlet(b, 3, true);
      addCheckpointZone(b, true, true);
      addDodgeChasm(b, 4, 5.1);
      addCanyonDrop(b, 5, 8, 11);
      addTowerClimb(b, 6.5, true);
      addTwinThwompBridge(b, 3);
      addSkyIslandChain(b, [3, -2, -2, 2.5, -2], { islandLen: 2.7, gap: 2.5 });
      addCursedArch(b, 6, true);
      addSpeedCrumbleRun(b, 3);
      addFakeStairs(b, true, true);
      goalX = addUndergroundAmbush(b, 10);
      break;
  }

  const cpX = b.checkpointX > 0 ? b.checkpointX : 12 * TILE_SIZE;
  const cpRow = b.checkpointX > 0 ? b.checkpointRow : GROUND_ROW;
  const goalRow = b.goalRow;
  // Keep flag pole heroically tall without ever clipping off the top of the 720px screen
  const poleHeight = Math.min(TILE_SIZE * 5.2, Math.max(TILE_SIZE * 3.4, (goalRow - 1.2) * TILE_SIZE));

  const baseCp: Checkpoint = {
    x: cpX,
    y: cpRow * TILE_SIZE,
    activated: false,
  };

  const rawLevel: LevelData = {
    index: meta.index,
    name: meta.name,
    difficulty: meta.difficulty,
    theme: meta.theme,
    underground: Boolean(meta.underground),
    scrollSpeed: meta.scrollSpeed ?? 0,
    freefall: false,
    fallSpeed: 0,
    doodle: false,
    micro: false,
    microLaps: 0,
    microRoadHalfW: 0,
    microTableStyle: 'wood',
    microTrack: [],
    microCheckpointSegs: [],
    microHazards: [],
    microProps: [],
    shaftWidth: 0,
    width: b.cursor * TILE_SIZE,
    height: WORLD_HEIGHT,
    spawnX: 2.2 * TILE_SIZE,
    spawnY: b.startRow * TILE_SIZE - PLAYER_HITBOX_H,
    tiles: b.tiles,
    spikes: b.spikes,
    spikeBlocks: [],
    doodlePlatforms: [],
    doodleHazards: [],
    fallingBlocks: b.fallingBlocks,
    platforms: b.platforms,
    coins: b.coins,
    signs: b.signs,
    checkpoint: baseCp,
    checkpoints: [baseCp],
    goal: {
      x: goalX,
      y: goalRow * TILE_SIZE,
      poleHeight,
      reached: false,
      wavePhase: 0,
    },
  };
  return applyDifficulty(rawLevel, difficulty);
}
