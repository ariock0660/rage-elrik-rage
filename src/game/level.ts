import {
  Coin,
  FallingBlock,
  GROUND_ROW,
  LevelData,
  LevelTheme,
  MovingPlatform,
  PLAYER_HITBOX_H,
  Spike,
  TILE_SIZE,
  Tile,
  TileKind,
  WORLD_HEIGHT,
} from './types';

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
];

export const LEVEL_COUNT = LEVEL_METAS.length;

interface Builder {
  tiles: Tile[];
  spikes: Spike[];
  fallingBlocks: FallingBlock[];
  platforms: MovingPlatform[];
  coins: Coin[];
  signs: { x: number; y: number; text: string }[];
  cursor: number;
  checkpointX: number;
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
    checkpointX: 0,
    uid: () => id++,
  };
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

function addGround(b: Builder, startCol: number, len: number, topRow = GROUND_ROW) {
  for (let c = startCol; c < startCol + len; c++) {
    b.tiles.push(makeTile(b, c, topRow, 'grass', { hasGrassTop: true }));
    for (let r = topRow + 1; r < 15; r++) {
      b.tiles.push(makeTile(b, c, r, 'dirt'));
    }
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
  b.fallingBlocks.push({
    id: b.uid(),
    x: col * TILE_SIZE,
    y: row * TILE_SIZE,
    w,
    h,
    origY: row * TILE_SIZE,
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

// ── Reusable Unfair Setpieces (100% passable with double jump!) ──────────────

function addSafeStart(b: Builder, text: string, len = 10) {
  addGround(b, b.cursor, len);
  b.signs.push({ x: (b.cursor + 4.5) * TILE_SIZE, y: GROUND_ROW * TILE_SIZE, text });
  b.tiles.push(makeTile(b, b.cursor + 6.5, 8.8, 'question'));
  addCoin(b, b.cursor + 6.5, 7.6, 'normal');
  b.cursor += len;
}

function addKaizoPit(b: Builder, pitWidth: number, blockCount = 1, landingLen = 5) {
  const pitStart = b.cursor;
  for (let i = 0; i < blockCount; i++) {
    const col = pitStart + 0.6 + i * 1.4;
    b.tiles.push(makeTile(b, col, 8.3 - (i % 2) * 0.5, 'invisible', { hasJokeFace: true }));
  }
  b.cursor += pitWidth;
  addGround(b, b.cursor, landingLen);
  b.cursor += landingLen;
}

function addCrumbleBridge(b: Builder, bridgeLen: number, withSpikeOnExit = true, exitLen = 5) {
  for (let i = 0; i < bridgeLen; i++) {
    b.tiles.push(makeTile(b, b.cursor + i, GROUND_ROW, 'crumble', { hasGrassTop: true }));
  }
  addCoin(b, b.cursor + bridgeLen / 2 - 0.5, 9.5, 'normal');
  b.cursor += bridgeLen;
  addGround(b, b.cursor, exitLen);
  if (withSpikeOnExit) {
    addSpike(b, b.cursor + 2.2, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.9, TILE_SIZE * 3.2);
  }
  b.cursor += exitLen;
}

function addTrapCoinBrick(b: Builder, count = 1) {
  const totalLen = count * 6 + 3;
  addGround(b, b.cursor, totalLen);
  for (let i = 0; i < count; i++) {
    const col = b.cursor + 2 + i * 6;
    b.tiles.push(makeTile(b, col, 8.8, 'brick'));
    const cid = addCoin(b, col, 7.6, 'trap');
    addFallingBlock(b, col, 1.4, col - 0.8, { requireCoinId: cid, triggerWidthTiles: 2.8 });
    if (i > 0) {
      addSpike(b, col - 2.6, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.7, TILE_SIZE * 3);
    }
  }
  b.cursor += totalLen;
}

function addCursedArch(b: Builder, spikeCount = 3, withTrapCoin = true) {
  const len = Math.max(8, spikeCount + 5);
  addGround(b, b.cursor, len);
  const archStart = b.cursor + 1;
  const archLen = Math.max(4, spikeCount + 2);
  for (let c = archStart; c < archStart + archLen; c++) {
    b.tiles.push(makeTile(b, c, 7, 'brick'));
  }
  for (let s = 0; s < spikeCount; s++) {
    addSpike(b, archStart + 1 + s, 8, 'down', true, TILE_SIZE * 1.7, TILE_SIZE * 5);
  }
  if (withTrapCoin) {
    const mid = archStart + Math.floor(archLen / 2);
    const cid = addCoin(b, mid, 9.6, 'trap');
    addFallingBlock(b, mid, 2.0, mid - 1, { requireCoinId: cid, triggerWidthTiles: 2.8 });
  }
  b.cursor += len;
}

function addCheckpointZone(b: Builder, withMercy = true, withSneakySpike = false) {
  addGround(b, b.cursor, 9);
  b.checkpointX = (b.cursor + 3.2) * TILE_SIZE;
  b.signs.push({ x: (b.cursor + 1.4) * TILE_SIZE, y: GROUND_ROW * TILE_SIZE, text: 'Courage...' });
  if (withMercy) {
    addCoin(b, b.cursor + 5.6, 8.6, 'mercy', '-1');
  }
  if (withSneakySpike) {
    addSpike(b, b.cursor + 6.9, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.6, TILE_SIZE * 3);
  }
  b.cursor += 9;
}

function addDodgeChasm(b: Builder, platCount: number, speed = 3.4) {
  for (let i = 0; i < platCount; i++) {
    const startCol = b.cursor + 1.2;
    const dodgeDist = i % 2 === 0 ? 2.8 : 2.1;
    const targetY = i % 2 === 0 ? 10.6 : 9.7;
    addPlatform(b, startCol, 11.1 - (i % 2) * 0.3, 2.2, startCol + dodgeDist, targetY, {
      dodgeOnJump: true,
      speed,
      oscillate: true,
    });
    b.cursor += 7.2;

    if (i < platCount - 1) {
      addGround(b, b.cursor, 3, GROUND_ROW);
      b.tiles.push(makeTile(b, b.cursor + 2, GROUND_ROW, 'crumble', { hasGrassTop: true }));
      if (speed >= 3.6) {
        addFallingBlock(b, b.cursor + 1, 1.5, b.cursor - 0.2, { triggerWidthTiles: 2.8 });
      }
      addCoin(b, b.cursor + 1, 9.2, 'normal');
      b.cursor += 3;
    }
  }
  addGround(b, b.cursor, 5);
  b.cursor += 5;
}

function addFakeStairs(b: Builder, withOverheadBlock = true, withExitSpike = true) {
  addGround(b, b.cursor, 11);
  const s = b.cursor + 2;
  b.tiles.push(makeTile(b, s, 11, 'stone'));
  b.tiles.push(makeTile(b, s + 1, 11, 'stone'));
  b.tiles.push(makeTile(b, s + 1, 10, 'stone'));
  b.tiles.push(makeTile(b, s + 2, 11, 'stone'));
  b.tiles.push(makeTile(b, s + 2, 10, 'stone'));
  b.tiles.push(makeTile(b, s + 2, 9, 'crumble')); // Top step betrays you!
  if (withExitSpike) {
    addSpike(b, s + 4.5, GROUND_ROW - 1, 'up', true, TILE_SIZE * 2.0, TILE_SIZE * 4);
  }
  if (withOverheadBlock) {
    b.tiles.push(makeTile(b, s + 6.0, 7.6, 'invisible', { hasJokeFace: true }));
  }
  addCoin(b, s + 5.2, 9.4, 'normal');
  b.cursor += 11;
}

function addThwompCorridor(b: Builder, count: number) {
  const len = count * 4 + 4;
  addGround(b, b.cursor, len);
  for (let i = 0; i < count; i++) {
    const col = b.cursor + 2 + i * 4;
    addFallingBlock(b, col, 1.6 + (i % 2) * 0.4, col - 1.3, { triggerWidthTiles: 2.3 });
    if (i % 2 === 1) {
      addSpike(b, col + 2, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3);
    }
    addCoin(b, col, 9.8, 'normal');
  }
  b.cursor += len;
}

function addFinalAmbush(b: Builder, levelIndex: number): number {
  const intensity = Math.min(4, 2 + Math.floor(levelIndex / 3));
  addGround(b, b.cursor, 3);
  b.signs.push({ x: (b.cursor + 1.4) * TILE_SIZE, y: GROUND_ROW * TILE_SIZE, text: 'Presque ! →' });
  b.cursor += 3;

  // Aggressive crumbling turf right before the flag
  const crumbleLen = Math.min(5, 2 + Math.floor(levelIndex / 3));
  for (let i = 0; i < crumbleLen; i++) {
    b.tiles.push(makeTile(b, b.cursor + i, GROUND_ROW, 'crumble', { hasGrassTop: true }));
  }
  b.tiles.push(makeTile(b, b.cursor + Math.floor(crumbleLen / 2), 7.8, 'invisible', { hasJokeFace: true }));
  b.cursor += crumbleLen;

  addGround(b, b.cursor, 14);
  // Final spike ambush + cascading dropping blocks + overhead Kaizo surprise
  for (let s = 0; s < intensity; s++) {
    addSpike(b, b.cursor + 1.3 + s * 0.95, GROUND_ROW - 1, 'up', true, TILE_SIZE * 2.2, TILE_SIZE * 3.5);
  }
  addFallingBlock(b, b.cursor + 2.8, 1.5, b.cursor + 0.9, { triggerWidthTiles: 2.5 });
  addFallingBlock(b, b.cursor + 4.4, 1.4, b.cursor + 2.5, { triggerWidthTiles: 2.5 });
  if (levelIndex >= 4) {
    addSpike(b, b.cursor + 5.7, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.9, TILE_SIZE * 3.3);
    addFallingBlock(b, b.cursor + 6.4, 1.6, b.cursor + 4.4, { triggerWidthTiles: 2.4 });
  }
  addCoin(b, b.cursor + 2.4, 7.6, 'normal');
  addCoin(b, b.cursor + 4.0, 7.0, 'normal');

  const goalX = (b.cursor + 8.4) * TILE_SIZE;
  b.cursor += 14;
  return goalX;
}

// ── Brutal Underground Setpieces (built for forced auto-scroll pressure) ────

function addSpikeGauntlet(b: Builder, pairs: number, withKaizo = true) {
  const len = pairs * 4 + 4;
  addGround(b, b.cursor, len);
  for (let i = 0; i < pairs; i++) {
    const col = b.cursor + 2 + i * 4;
    // Hidden floor spikes alternating with surprise low ceiling spikes
    addSpike(b, col, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.9, TILE_SIZE * 3.4);
    b.tiles.push(makeTile(b, col + 1.5, 7.6, 'brick'));
    addSpike(b, col + 1.5, 8.6, 'down', true, TILE_SIZE * 1.8, TILE_SIZE * 5);
    if (withKaizo && i % 2 === 0) {
      b.tiles.push(makeTile(b, col + 0.3, 8.2, 'invisible', { hasJokeFace: true }));
    }
    addCoin(b, col, 9.7, 'normal');
  }
  b.cursor += len;
}

function addSpeedCrumbleRun(b: Builder, segments: number) {
  for (let i = 0; i < segments; i++) {
    const bridgeLen = 4;
    for (let j = 0; j < bridgeLen; j++) {
      b.tiles.push(makeTile(b, b.cursor + j, GROUND_ROW, 'crumble', { hasGrassTop: true }));
    }
    // Overhead Kaizo trap punishing greedy high jumps mid-bridge
    if (i % 2 === 0) {
      b.tiles.push(makeTile(b, b.cursor + 1.5, 8.1, 'invisible', { hasJokeFace: true }));
    }
    addCoin(b, b.cursor + 1.5, 9.6, 'normal');
    b.cursor += bridgeLen;

    // Tiny deceptive safe island with hidden spike & falling rock
    addGround(b, b.cursor, 3);
    addSpike(b, b.cursor + 1.2, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3.2);
    if (i % 2 === 1) {
      addFallingBlock(b, b.cursor + 1, 1.5, b.cursor - 0.6, { triggerWidthTiles: 2.5 });
    }
    b.cursor += 3;
  }
  addGround(b, b.cursor, 4);
  b.cursor += 4;
}

function addTwinThwompBridge(b: Builder, pairs: number) {
  const len = pairs * 5 + 4;
  addGround(b, b.cursor, len);
  for (let i = 0; i < pairs; i++) {
    const col = b.cursor + 2 + i * 5;
    addFallingBlock(b, col, 1.4, col - 1.5, { triggerWidthTiles: 2.1 });
    addFallingBlock(b, col + 1.6, 1.9, col - 0.3, { triggerWidthTiles: 2.2 });
    b.tiles.push(makeTile(b, col + 0.8, GROUND_ROW, 'crumble', { hasGrassTop: true }));
    addSpike(b, col + 3.2, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3.2);
    addCoin(b, col + 0.8, 9.5, 'normal');
  }
  b.cursor += len;
}

function addUndergroundAmbush(b: Builder, tier: number): number {
  addGround(b, b.cursor, 3);
  b.signs.push({ x: (b.cursor + 1.3) * TILE_SIZE, y: GROUND_ROW * TILE_SIZE, text: 'VITE ! →' });
  b.cursor += 3;

  // Aggressive crumbling sprint right before the goal
  const crumbleLen = Math.min(5, 2 + Math.floor(tier / 3));
  for (let i = 0; i < crumbleLen; i++) {
    b.tiles.push(makeTile(b, b.cursor + i, GROUND_ROW, 'crumble', { hasGrassTop: true }));
  }
  b.cursor += crumbleLen;

  addGround(b, b.cursor, 13);
  const spikeCount = Math.min(4, 2 + Math.floor(tier / 4));
  for (let s = 0; s < spikeCount; s++) {
    addSpike(b, b.cursor + 1.3 + s * 0.95, GROUND_ROW - 1, 'up', true, TILE_SIZE * 2.1, TILE_SIZE * 3.5);
  }
  // Low ambush arch + dual thwomps before the exit flag
  b.tiles.push(makeTile(b, b.cursor + 2.5, 7.2, 'invisible', { hasJokeFace: true }));
  addFallingBlock(b, b.cursor + 3.2, 1.5, b.cursor + 0.8, { triggerWidthTiles: 2.6 });
  addFallingBlock(b, b.cursor + 5.0, 1.3, b.cursor + 2.6, { triggerWidthTiles: 2.6 });
  addSpike(b, b.cursor + 6.0, GROUND_ROW - 1, 'up', true, TILE_SIZE * 1.8, TILE_SIZE * 3.2);
  addCoin(b, b.cursor + 4.1, 7.4, 'normal');

  const goalX = (b.cursor + 7.4) * TILE_SIZE;
  b.cursor += 13;
  return goalX;
}

/**
 * Builds any of the 20 escalating "Unfair / Troll" levels for Rage Elrik Rage
 * (1–10: surface, 11–20: underground auto-scroll with denser traps).
 */
export function buildLevel(rawIndex = 0): LevelData {
  const levelIndex = Math.max(0, Math.min(LEVEL_COUNT - 1, Math.floor(rawIndex)));
  const meta = LEVEL_METAS[levelIndex];
  const b = createBuilder();

  let goalX = 0;

  switch (levelIndex) {
    case 0: // 1. Prairie piégée (doubled & upgraded)
      addSafeStart(b, 'C’est facile ? →', 10);
      addKaizoPit(b, 3, 2, 4);
      addCrumbleBridge(b, 4, true, 5);
      addTrapCoinBrick(b, 1);
      addKaizoPit(b, 4, 2, 4);
      addThwompCorridor(b, 2);
      addCheckpointZone(b, true, true);
      addCrumbleBridge(b, 5, true, 4);
      addFakeStairs(b, true, true);
      addTrapCoinBrick(b, 1);
      addKaizoPit(b, 4, 2, 5);
      goalX = addFinalAmbush(b, 0);
      break;

    case 1: // 2. Pluie de blocs
      addSafeStart(b, 'Regarde en haut ↑', 9);
      addTrapCoinBrick(b, 2);
      addKaizoPit(b, 4, 2, 4);
      addThwompCorridor(b, 3);
      addCrumbleBridge(b, 5, true, 4);
      addTrapCoinBrick(b, 2);
      addCheckpointZone(b, true, true);
      addThwompCorridor(b, 4);
      addKaizoPit(b, 4, 2, 4);
      addCursedArch(b, 3, true);
      addCrumbleBridge(b, 5, true, 4);
      goalX = addFinalAmbush(b, 1);
      break;

    case 2: // 3. Pont trompeur
      addSafeStart(b, 'Cours vite ! →', 9);
      addCrumbleBridge(b, 5, true, 4);
      addDodgeChasm(b, 2, 3.7);
      addCrumbleBridge(b, 5, true, 4);
      addKaizoPit(b, 4, 2, 4);
      addFakeStairs(b, true, true);
      addCheckpointZone(b, true, true);
      addDodgeChasm(b, 2, 3.9);
      addCrumbleBridge(b, 5, true, 4);
      addThwompCorridor(b, 3);
      addCrumbleBridge(b, 5, true, 4);
      goalX = addFinalAmbush(b, 2);
      break;

    case 3: // 4. Arche maudite
      addSafeStart(b, 'Tête baissée ?', 9);
      addCursedArch(b, 4, true);
      addKaizoPit(b, 4, 2, 4);
      addTrapCoinBrick(b, 2);
      addCursedArch(b, 4, true);
      addThwompCorridor(b, 3);
      addCheckpointZone(b, true, true);
      addCursedArch(b, 5, true);
      addKaizoPit(b, 4, 2, 4);
      addCrumbleBridge(b, 5, true, 4);
      addCursedArch(b, 5, true);
      goalX = addFinalAmbush(b, 3);
      break;

    case 4: // 5. Danse fuyante
      addSafeStart(b, 'Elles bougent...', 9);
      addDodgeChasm(b, 3, 4.0);
      addKaizoPit(b, 4, 2, 4);
      addCrumbleBridge(b, 5, true, 4);
      addDodgeChasm(b, 2, 4.2);
      addCheckpointZone(b, true, true);
      addKaizoPit(b, 4, 3, 4);
      addDodgeChasm(b, 3, 4.3);
      addThwompCorridor(b, 3);
      addDodgeChasm(b, 2, 4.4);
      goalX = addFinalAmbush(b, 4);
      break;

    case 5: // 6. Escalier traître
      addSafeStart(b, 'Monte en douceur', 9);
      addFakeStairs(b, true, true);
      addCrumbleBridge(b, 5, true, 4);
      addTrapCoinBrick(b, 2);
      addFakeStairs(b, true, true);
      addKaizoPit(b, 4, 2, 4);
      addCheckpointZone(b, false, true);
      addFakeStairs(b, true, true);
      addThwompCorridor(b, 4);
      addTrapCoinBrick(b, 2);
      addCrumbleBridge(b, 5, true, 4);
      addFakeStairs(b, true, true);
      goalX = addFinalAmbush(b, 5);
      break;

    case 6: // 7. Pluie d'enclumes
      addSafeStart(b, 'Casque obligatoire', 9);
      addThwompCorridor(b, 4);
      addKaizoPit(b, 4, 2, 4);
      addTwinThwompBridge(b, 2);
      addCrumbleBridge(b, 5, true, 4);
      addThwompCorridor(b, 4);
      addCheckpointZone(b, true, true);
      addTwinThwompBridge(b, 3);
      addKaizoPit(b, 4, 2, 4);
      addThwompCorridor(b, 4);
      addCursedArch(b, 4, true);
      goalX = addFinalAmbush(b, 6);
      break;

    case 7: // 8. Saut de la foi
      addSafeStart(b, 'Double saut vital', 9);
      addCrumbleBridge(b, 5, true, 3);
      addDodgeChasm(b, 3, 4.3);
      addKaizoPit(b, 4, 2, 3);
      addFakeStairs(b, true, true);
      addCursedArch(b, 5, true);
      addCheckpointZone(b, false, true);
      addDodgeChasm(b, 3, 4.5);
      addFakeStairs(b, true, true);
      addKaizoPit(b, 4, 3, 4);
      addCursedArch(b, 5, true);
      addCrumbleBridge(b, 5, true, 4);
      goalX = addFinalAmbush(b, 7);
      break;

    case 8: // 9. Labyrinthe troll
      addSafeStart(b, 'Confiance = 0', 8);
      addKaizoPit(b, 4, 3, 3);
      addCursedArch(b, 5, true);
      addThwompCorridor(b, 4);
      addDodgeChasm(b, 2, 4.5);
      addTrapCoinBrick(b, 2);
      addFakeStairs(b, true, true);
      addCheckpointZone(b, true, true);
      addDodgeChasm(b, 3, 4.6);
      addCrumbleBridge(b, 5, true, 3);
      addTwinThwompBridge(b, 3);
      addCursedArch(b, 5, true);
      addFakeStairs(b, true, true);
      addKaizoPit(b, 4, 2, 4);
      goalX = addFinalAmbush(b, 8);
      break;

    case 9: // 10. Citadelle d'Elrik (Cauchemar — 2x epic finale)
      addSafeStart(b, 'RAGE ELRIK RAGE', 8);
      addTrapCoinBrick(b, 2);
      addCrumbleBridge(b, 5, true, 3);
      addCursedArch(b, 5, true);
      addKaizoPit(b, 4, 3, 3);
      addDodgeChasm(b, 3, 4.6);
      addTwinThwompBridge(b, 3);
      addFakeStairs(b, true, true);
      addCheckpointZone(b, true, true);
      addDodgeChasm(b, 3, 4.7);
      addThwompCorridor(b, 5);
      addTrapCoinBrick(b, 3);
      addCrumbleBridge(b, 5, true, 3);
      addCursedArch(b, 5, true);
      addKaizoPit(b, 4, 3, 3);
      addTwinThwompBridge(b, 3);
      addFakeStairs(b, true, true);
      goalX = addFinalAmbush(b, 9);
      break;

    // ── 10 UNDERGROUND AUTO-SCROLL LEVELS (11–20, doubled & faster!) ────────
    case 10: // 11. Galerie maudite (76 px/s)
      addSafeStart(b, 'Ne traîne pas →', 8);
      addSpeedCrumbleRun(b, 3);
      addSpikeGauntlet(b, 3, true);
      addKaizoPit(b, 4, 2, 3);
      addTrapCoinBrick(b, 2);
      addCrumbleBridge(b, 5, true, 4);
      addCheckpointZone(b, true, true);
      addSpeedCrumbleRun(b, 3);
      addKaizoPit(b, 4, 2, 3);
      addSpikeGauntlet(b, 3, true);
      addCrumbleBridge(b, 5, true, 4);
      goalX = addUndergroundAmbush(b, 1);
      break;

    case 11: // 12. Puits des pics (84 px/s)
      addSafeStart(b, 'Regarde le sol !', 8);
      addSpikeGauntlet(b, 4, true);
      addTrapCoinBrick(b, 2);
      addCursedArch(b, 5, true);
      addSpeedCrumbleRun(b, 2);
      addCheckpointZone(b, false, true);
      addSpikeGauntlet(b, 4, true);
      addCursedArch(b, 5, true);
      addTrapCoinBrick(b, 2);
      addSpikeGauntlet(b, 3, true);
      goalX = addUndergroundAmbush(b, 2);
      break;

    case 12: // 13. Grotte effondrée (92 px/s)
      addSafeStart(b, 'Le sol s’effondre', 8);
      addSpeedCrumbleRun(b, 4);
      addDodgeChasm(b, 3, 4.3);
      addKaizoPit(b, 4, 2, 3);
      addSpeedCrumbleRun(b, 3);
      addCheckpointZone(b, true, true);
      addSpeedCrumbleRun(b, 4);
      addDodgeChasm(b, 2, 4.5);
      addKaizoPit(b, 4, 3, 3);
      addSpikeGauntlet(b, 3, true);
      goalX = addUndergroundAmbush(b, 3);
      break;

    case 13: // 14. Voûte d’ombres (100 px/s)
      addSafeStart(b, 'Plafond bas !', 8);
      addCursedArch(b, 6, true);
      addSpikeGauntlet(b, 3, true);
      addThwompCorridor(b, 4);
      addSpeedCrumbleRun(b, 2);
      addCursedArch(b, 5, true);
      addCheckpointZone(b, false, true);
      addCursedArch(b, 6, true);
      addSpeedCrumbleRun(b, 3);
      addSpikeGauntlet(b, 3, true);
      addThwompCorridor(b, 4);
      goalX = addUndergroundAmbush(b, 4);
      break;

    case 14: // 15. Mine aux enclumes (107 px/s)
      addSafeStart(b, 'Alerte chute !', 8);
      addTwinThwompBridge(b, 3);
      addKaizoPit(b, 4, 2, 3);
      addThwompCorridor(b, 5);
      addSpeedCrumbleRun(b, 2);
      addTwinThwompBridge(b, 2);
      addCheckpointZone(b, true, true);
      addTwinThwompBridge(b, 4);
      addKaizoPit(b, 4, 3, 3);
      addThwompCorridor(b, 5);
      goalX = addUndergroundAmbush(b, 5);
      break;

    case 15: // 16. Faille fuyante (114 px/s)
      addSafeStart(b, 'Saute sans hésiter', 8);
      addDodgeChasm(b, 3, 4.6);
      addSpikeGauntlet(b, 3, true);
      addSpeedCrumbleRun(b, 3);
      addDodgeChasm(b, 3, 4.7);
      addCheckpointZone(b, false, true);
      addSpeedCrumbleRun(b, 3);
      addDodgeChasm(b, 4, 4.8);
      addKaizoPit(b, 4, 3, 3);
      addSpikeGauntlet(b, 3, true);
      goalX = addUndergroundAmbush(b, 6);
      break;

    case 16: // 17. Escalier des enfers (121 px/s)
      addSafeStart(b, 'Ne fais confiance à rien', 8);
      addFakeStairs(b, true, true);
      addTwinThwompBridge(b, 3);
      addSpikeGauntlet(b, 3, true);
      addCursedArch(b, 5, true);
      addFakeStairs(b, true, true);
      addCheckpointZone(b, false, true);
      addFakeStairs(b, true, true);
      addCursedArch(b, 6, true);
      addTrapCoinBrick(b, 3);
      addTwinThwompBridge(b, 3);
      addSpikeGauntlet(b, 3, true);
      goalX = addUndergroundAmbush(b, 7);
      break;

    case 17: // 18. Couloir infernal (128 px/s)
      addSafeStart(b, 'COUREZ ! →', 7);
      addTrapCoinBrick(b, 3);
      addSpeedCrumbleRun(b, 3);
      addCursedArch(b, 6, true);
      addTwinThwompBridge(b, 3);
      addSpikeGauntlet(b, 3, true);
      addCheckpointZone(b, true, true);
      addSpikeGauntlet(b, 4, true);
      addKaizoPit(b, 4, 3, 3);
      addTwinThwompBridge(b, 3);
      addSpeedCrumbleRun(b, 3);
      addCursedArch(b, 6, true);
      goalX = addUndergroundAmbush(b, 8);
      break;

    case 18: // 19. Fosse d’Elrik (135 px/s)
      addSafeStart(b, 'La lave monte !', 7);
      addSpeedCrumbleRun(b, 3);
      addTwinThwompBridge(b, 3);
      addDodgeChasm(b, 3, 4.9);
      addCursedArch(b, 6, true);
      addTrapCoinBrick(b, 3);
      addCheckpointZone(b, false, true);
      addSpikeGauntlet(b, 4, true);
      addFakeStairs(b, true, true);
      addTrapCoinBrick(b, 3);
      addTwinThwompBridge(b, 3);
      addDodgeChasm(b, 3, 5.0);
      addSpeedCrumbleRun(b, 3);
      goalX = addUndergroundAmbush(b, 9);
      break;

    case 19: // 20. Cœur de lave (142 px/s — ultimate doubled gauntlet!)
    default:
      addSafeStart(b, 'RAGE SOUS-TERRAINE', 7);
      addTrapCoinBrick(b, 3);
      addSpeedCrumbleRun(b, 3);
      addCursedArch(b, 6, true);
      addTwinThwompBridge(b, 3);
      addKaizoPit(b, 4, 3, 3);
      addDodgeChasm(b, 3, 5.0);
      addSpikeGauntlet(b, 4, true);
      addFakeStairs(b, true, true);
      addCheckpointZone(b, true, true);
      addDodgeChasm(b, 4, 5.1);
      addSpikeGauntlet(b, 4, true);
      addThwompCorridor(b, 5);
      addTrapCoinBrick(b, 3);
      addTwinThwompBridge(b, 4);
      addCursedArch(b, 6, true);
      addSpeedCrumbleRun(b, 3);
      addFakeStairs(b, true, true);
      addKaizoPit(b, 4, 3, 3);
      goalX = addUndergroundAmbush(b, 10);
      break;
  }

  // Fallback safety checkpoint near start if unset
  const cpX = b.checkpointX > 0 ? b.checkpointX : 12 * TILE_SIZE;

  return {
    index: meta.index,
    name: meta.name,
    difficulty: meta.difficulty,
    theme: meta.theme,
    underground: Boolean(meta.underground),
    scrollSpeed: meta.scrollSpeed ?? 0,
    width: b.cursor * TILE_SIZE,
    height: WORLD_HEIGHT,
    spawnX: 2.2 * TILE_SIZE,
    spawnY: GROUND_ROW * TILE_SIZE - PLAYER_HITBOX_H,
    tiles: b.tiles,
    spikes: b.spikes,
    fallingBlocks: b.fallingBlocks,
    platforms: b.platforms,
    coins: b.coins,
    signs: b.signs,
    checkpoint: {
      x: cpX,
      y: GROUND_ROW * TILE_SIZE,
      activated: false,
    },
    goal: {
      x: goalX,
      y: GROUND_ROW * TILE_SIZE,
      poleHeight: TILE_SIZE * 5.2,
      reached: false,
      wavePhase: 0,
    },
  };
}
