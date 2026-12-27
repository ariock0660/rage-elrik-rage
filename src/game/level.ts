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

/**
 * Builds any of the 20 escalating, multi-tiered vertical "Unfair / Troll" levels
 * for Rage Elrik Rage (1–10: surface, 11–20: underground auto-scroll).
 */
export function buildLevel(rawIndex = 0): LevelData {
  const levelIndex = Math.max(0, Math.min(LEVEL_COUNT - 1, Math.floor(rawIndex)));
  const meta = LEVEL_METAS[levelIndex];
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
    spawnY: b.startRow * TILE_SIZE - PLAYER_HITBOX_H,
    tiles: b.tiles,
    spikes: b.spikes,
    fallingBlocks: b.fallingBlocks,
    platforms: b.platforms,
    coins: b.coins,
    signs: b.signs,
    checkpoint: {
      x: cpX,
      y: cpRow * TILE_SIZE,
      activated: false,
    },
    goal: {
      x: goalX,
      y: goalRow * TILE_SIZE,
      poleHeight,
      reached: false,
      wavePhase: 0,
    },
  };
}
