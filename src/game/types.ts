export const TILE_SIZE = 48;
export const WORLD_ROWS = 15;
export const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE; // 720
export const GROUND_ROW = 12;
export const GROUND_Y = GROUND_ROW * TILE_SIZE; // 576
export const FREEFALL_SHAFT_WIDTH = 720; // 15 tiles wide vertical drop shaft
export const FREEFALL_MOVE_SPEED = 390;
export const FREEFALL_ACCEL = 3200;
export const FREEFALL_DECEL = 2600;
export const FREEFALL_BRAKE_MULT = 0.56;
export const FREEFALL_DIVE_MULT = 1.48;

// World 4 Doodle Jump vertical ascending physics constants
export const DOODLE_SHAFT_WIDTH = 560; // Classic crisp portrait notebook tower width
export const DOODLE_MOVE_SPEED = 415;
export const DOODLE_ACCEL = 3500;
export const DOODLE_DECEL = 2500;
export const DOODLE_GRAVITY_UP = 1520;
export const DOODLE_GRAVITY_DOWN = 1760;
export const DOODLE_BOUNCE_VY = -690; // ~156px max jump apex (spine gaps kept <= 118px!)
export const DOODLE_TRAMPOLINE_VY = -900; // ~266px high bounce
export const DOODLE_SPRING_VY = -1045; // ~359px super spring launch
export const DOODLE_MAX_FALL_SPEED = 820;
export const DOODLE_FAST_FALL_MULT = 1.38;

// World 5 Micro Machines '96 top-down tabletop racing constants
export const MICRO_CAR_W = 28;
export const MICRO_CAR_H = 16;
export const MICRO_MAX_SPEED = 395;
export const MICRO_BOOST_SPEED = 590;
export const MICRO_REVERSE_SPEED = 140;
export const MICRO_ACCEL = 420;
export const MICRO_BRAKE_DECEL = 520;
export const MICRO_COAST_DRAG = 190;
export const MICRO_TURN_RATE = 3.15; // rad/s crisp arcade steering
export const MICRO_ROAD_GRIP = 7.6; // high lateral grip on tabletop track
export const MICRO_OIL_GRIP = 1.5; // slippery troll oil slick slide
export const MICRO_OFFROAD_DRAG = 0.52; // speed multiplier outside road curbs
export const MICRO_OFFROAD_DEATH_MARGIN = 115; // falling off table edge beyond curb

// Player physics constants
export const PLAYER_VISUAL_W = 54;
export const PLAYER_VISUAL_H = 66;
// Forgiving Celeste-style hitbox (smaller than visual sprite)
export const PLAYER_HITBOX_W = 24;
export const PLAYER_HITBOX_H = 40;

export const MAX_RUN_SPEED = 315;
export const GROUND_ACCEL = 2650;
export const GROUND_DECEL = 2900;
export const SKID_DECEL = 4000;
export const AIR_ACCEL = 2100;
export const AIR_DECEL = 1100;

export const GRAVITY_UP = 1550;
export const GRAVITY_DOWN = 2250;
export const MAX_FALL_SPEED = 860;

export const JUMP_VY = -595;
export const DOUBLE_JUMP_VY = -565;
export const JUMP_CUT_MULT = 0.45;

export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.12;
export const SKID_DURATION = 0.34;
export const TURN_DURATION = 0.24;
export const RESPAWN_DELAY = 0.52;

// Coin utility: every 10 coins grants a Golden Shield; persistent bank unlocks perks
export const COIN_SHIELD_COST = 10;
export const MAX_SHIELD_CHARGES = 3;
export const SHIELD_INVULN_DURATION = 1.25;
export type CoinPerkId = 'shield' | 'mercy' | 'boost';
export const SHOP_PRICES: Record<CoinPerkId, number> = {
  shield: 20,
  mercy: 15,
  boost: 30,
};

export type GameMode = 'title' | 'playing' | 'paused' | 'victory';

export type Difficulty = 'easy' | 'normal' | 'max';

export type PlayerAction = 'run' | 'jump' | 'doubleJump' | 'turn';

export type TileKind = 'grass' | 'dirt' | 'brick' | 'question' | 'stone' | 'invisible' | 'crumble' | 'used';

export interface Tile {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: TileKind;
  // Runtime state
  revealed: boolean; // For invisible blocks
  solid: boolean;
  hitBump: number; // Visual bounce timer after hitting from below
  // Crumble state
  crumbleState: 'idle' | 'shaking' | 'falling' | 'gone';
  crumbleTimer: number;
  vy: number;
  origY: number;
  // Optional cosmetic text/clue
  hasGrassTop?: boolean;
  hasJokeFace?: boolean;
}

export interface Spike {
  id: number;
  x: number;
  y: number; // Base Y when retracted/hidden position anchor
  w: number;
  h: number;
  dir: 'up' | 'down';
  hidden: boolean;
  triggerRadiusX: number;
  triggerRadiusY: number;
  extendProgress: number; // 0 = hidden, 1 = fully out
  triggered: boolean;
  origY: number;
}

export interface FallingBlock {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  origY: number;
  triggerX: number;
  triggerWidth: number;
  requireCoinId?: number;
  state: 'waiting' | 'rumbling' | 'falling' | 'landed';
  rumbleTimer: number;
  vy: number;
  spikedBottom: boolean;
  hiddenUntilTriggered?: boolean;
}

export interface MovingPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  origX: number;
  origY: number;
  targetX: number;
  targetY: number;
  // Troll dodge mechanic: dashes away suddenly once player jumps near it
  dodgeOnJump: boolean;
  dodgeTriggerRadius: number;
  dodged: boolean;
  moveProgress: number; // 0..1
  speed: number;
  oscillateAfterDodge: boolean;
  oscDir: number;
  vx: number;
  vy: number;
}

export interface SpikeBlock {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  origX: number;
  origY: number;
  // Optional horizontal oscillation / troll slide motion
  moveAmpX: number;
  moveSpeed: number;
  movePhase: number;
  // Optional surprise slide-in triggered as player approaches vertically
  trollTriggerDist?: number;
  trollShiftX?: number;
  trollTriggered?: boolean;
  trollProgress?: number;
}

export type DoodlePlatformKind =
  | 'normal'
  | 'moving'
  | 'breakable'
  | 'vanish'
  | 'spring'
  | 'trampoline'
  | 'spike';

export interface DoodlePlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  origX: number;
  origY: number;
  kind: DoodlePlatformKind;
  moveAmpX: number;
  moveSpeed: number;
  movePhase: number;
  // Runtime states (reset cleanly on respawn)
  broken: boolean;
  breakTimer: number;
  fallVy: number;
  vanished: boolean;
  springAnim: number; // 0..1 bounce compression flash
}

export interface DoodleHazard {
  id: number;
  x: number;
  y: number;
  origX: number;
  origY: number;
  r: number;
  moveAmpX: number;
  moveSpeed: number;
  movePhase: number;
}

// ── World 5: Micro Machines '96 Tabletop Track Types ────────────────────────

export interface MicroPoint {
  x: number;
  y: number;
}

export type MicroTableStyle =
  | 'wood'
  | 'picnic'
  | 'felt'
  | 'workbench'
  | 'notebook'
  | 'diner'
  | 'garden'
  | 'cork'
  | 'garage'
  | 'velvet';

export type MicroHazardKind = 'oil' | 'glue' | 'boost' | 'tack' | 'ball';

export interface MicroHazard {
  id: number;
  kind: MicroHazardKind;
  x: number;
  y: number;
  origX: number;
  origY: number;
  r: number;
  angle: number; // Direction for boost pads / moving balls
  moveAmp: number;
  moveSpeed: number;
  movePhase: number;
}

export type MicroPropKind =
  | 'pencil'
  | 'eraser'
  | 'mug'
  | 'ruler'
  | 'domino'
  | 'die'
  | 'plate'
  | 'crayon'
  | 'nut'
  | 'pot'
  | 'paperclip'
  | 'coaster'
  | 'trophy'
  | 'chip';

export interface MicroProp {
  kind: MicroPropKind;
  x: number;
  y: number;
  angle: number;
  scale: number;
  color: string;
}

export interface MicroSkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

export interface Coin {
  id: number;
  x: number;
  y: number;
  r: number;
  kind: 'normal' | 'trap' | 'mercy';
  collected: boolean;
  label?: string;
  bobOffset: number;
}

export interface Signpost {
  x: number;
  y: number;
  text: string;
}

export interface Checkpoint {
  x: number;
  y: number;
  activated: boolean;
}

export interface GoalFlag {
  x: number;
  y: number; // Bottom Y anchored on ground
  poleHeight: number;
  reached: boolean;
  wavePhase: number;
}

export interface DeathMarker {
  x: number;
  y: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'square' | 'circle' | 'ring';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  onPlatformId: number | null;
  jumpsRemaining: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  skidTimer: number;
  skidMaxDuration: number;
  action: PlayerAction;
  animTime: number;
  idleTime: number;
  runDist: number;
  squashX: number;
  squashY: number;
  dead: boolean;
  respawnTimer: number;
  deathVy: number;
  deathVx: number;
  deathRot: number;
  aliveTime: number;
  invulnTimer: number; // Brief golden shield grace period after absorbing a fatal hit
  // Previous step state for jump-cut & platform carry
  prevJumpHeld: boolean;
  justUsedDoubleJump: boolean;
}

export type GameEventType =
  | 'jump'
  | 'doubleJump'
  | 'land'
  | 'skid'
  | 'coin'
  | 'trapCoin'
  | 'mercyCoin'
  | 'bonk'
  | 'invisibleReveal'
  | 'crumbleStart'
  | 'spikePop'
  | 'blockRumble'
  | 'blockLand'
  | 'platformDodge'
  | 'checkpoint'
  | 'springBounce'
  | 'shieldGain'
  | 'shieldBreak'
  | 'perkBuy'
  | 'boostPad'
  | 'oilSlip'
  | 'lapComplete'
  | 'death'
  | 'victory';

export interface GameEvent {
  type: GameEventType;
  x: number;
  y: number;
  message?: string;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  down?: boolean;
}

export interface LevelTheme {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  hillLight: string;
  hillDark: string;
}

export interface LevelData {
  index: number;
  name: string;
  difficulty: string;
  theme: LevelTheme;
  underground: boolean;
  scrollSpeed: number; // px/s (0 = no forced scroll)
  freefall: boolean;
  fallSpeed: number; // px/s vertical descent speed (World 3)
  doodle: boolean; // Vertical auto-bounce notebook tower (World 4)
  micro: boolean; // Top-down Micro Machines '96 tabletop race (World 5)
  microLaps: number;
  microRoadHalfW: number;
  microTableStyle: MicroTableStyle;
  microTrack: MicroPoint[]; // Closed loop sampled track centerline
  microCheckpointSegs: number[]; // Ordered segment indices along loop for anti-cheat & respawn
  microHazards: MicroHazard[];
  microProps: MicroProp[];
  shaftWidth: number; // Used for free-fall & doodle vertical shafts
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  tiles: Tile[];
  spikes: Spike[];
  spikeBlocks: SpikeBlock[];
  doodlePlatforms: DoodlePlatform[];
  doodleHazards: DoodleHazard[];
  fallingBlocks: FallingBlock[];
  platforms: MovingPlatform[];
  coins: Coin[];
  signs: Signpost[];
  checkpoint: Checkpoint; // Primary/mid checkpoint (kept for compat)
  checkpoints: Checkpoint[]; // Ordered list of all checkpoints (1 easy, 2 normal, 3 max)
  goal: GoalFlag;
}

export interface WorldState {
  mode: GameMode;
  difficulty: Difficulty;
  levelIndex: number;
  level: LevelData;
  player: Player;
  deaths: number; // Real deaths count
  mercyBonus: number; // Subtracted from displayed deaths (can go negative!)
  elapsedTime: number;
  coinsCollected: number;
  newCoinsEarned: number; // Unbanked unique coins collected since last HUD bank flush
  earnedCoinIds: Set<number>; // Prevents infinite coin-bank farming after respawn
  shieldCharges: number; // Absorbs fatal hits (auto-earned every 10 coins or bought)
  shieldProgress: number; // 0..COIN_SHIELD_COST-1 progress toward next free shield
  speedBoostActive: boolean; // +18% movement & air steering boost for current level
  trapsTriggered: number;
  cameraX: number;
  cameraY: number;
  chaseX: number; // Left deadly auto-scroll wall X (used on underground levels)
  scrollGraceTimer: number; // Brief pause before auto-scroll starts creeping
  shakeTrauma: number;
  hitstopTimer: number;
  lastQuip: string;
  quipTimer: number;
  deathMarkers: DeathMarker[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  events: GameEvent[];
  activeCheckpointIndex: number; // -1 = none, else furthest activated checkpoint index
  checkpointReached: boolean;
  // World 5 Micro Machines '96 runtime race state
  carAngle: number;
  carSpeed: number;
  carBoostTimer: number;
  carOilTimer: number;
  microLap: number; // Current lap (1..microLaps)
  microTrackSeg: number; // Closest track segment index for progress & lap validation
  microNextGateIdx: number; // Ordered checkpoint gate required before finish line counts
  microSkids: MicroSkidMark[];
  bestTime: number | null;
}

export interface HudSnapshot {
  mode: GameMode;
  difficulty: Difficulty;
  levelIndex: number;
  levelName: string;
  levelDifficulty: string;
  isUnderground: boolean;
  isFreefall: boolean;
  isDoodle: boolean;
  isMicro: boolean;
  microLap: number;
  microLaps: number;
  carSpeedKmh: number;
  scrollSpeed: number;
  fallSpeed: number;
  chaseClose: boolean;
  displayDeaths: number;
  realDeaths: number;
  mercyBonus: number;
  elapsedTime: number;
  progressPct: number;
  coinsCollected: number;
  newCoinsEarned: number;
  shieldCharges: number;
  shieldProgress: number;
  shieldProgressMax: number;
  speedBoostActive: boolean;
  invulnActive: boolean;
  trapsTriggered: number;
  checkpointReached: boolean;
  checkpointsActivated: number;
  checkpointsTotal: number;
  lastQuip: string;
  quipVisible: boolean;
  bestTime: number | null;
}

export type SpriteSourceMode = 'valkyrie' | 'custom' | 'placeholder';
export type SpriteLayout = '4x4' | '16x1' | '8x2';
export type FrameSizePreset = 'auto' | '32' | '64' | '96' | '128' | 'custom';

export interface SpritesheetConfig {
  mode: SpriteSourceMode;
  layout: SpriteLayout;
  framePreset: FrameSizePreset;
  customFrameW: number;
  customFrameH: number;
  removeWhiteBg: boolean;
  customImageName: string | null;
}

// ── Character Outfit Color Presets ──────────────────────────────────────────

export interface OutfitColorOption {
  id: string;
  label: string;
  hex: string; // Badge / ring / swatch color
  tintHex: string | null; // null keeps original untouched Valkyrie outfit
}

export const OUTFIT_COLORS: OutfitColorOption[] = [
  { id: 'classic', label: 'Classique', hex: '#cbd5e1', tintHex: null },
  { id: 'sky', label: 'Bleu ciel', hex: '#38bdf8', tintHex: '#38bdf8' },
  { id: 'emerald', label: 'Émeraude', hex: '#34d399', tintHex: '#34d399' },
  { id: 'crimson', label: 'Rouge', hex: '#fb7185', tintHex: '#f43f5e' },
  { id: 'pink', label: 'Rose', hex: '#f472b6', tintHex: '#ec4899' },
  { id: 'amber', label: 'Or', hex: '#fbbf24', tintHex: '#f59e0b' },
  { id: 'violet', label: 'Violet', hex: '#a78bfa', tintHex: '#8b5cf6' },
  { id: 'orange', label: 'Orange', hex: '#fb923c', tintHex: '#f97316' },
];

// ── WebRTC P2P Multiplayer (PeerJS) ─────────────────────────────────────────

export type MpRole = 'none' | 'host' | 'guest';
export type MpConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';
export type MpProgressionMode = 'sequential' | 'random';

export interface MpPlayerInfo {
  id: string;
  name: string;
  color: string;
  tintHex?: string | null;
  isHost: boolean;
  deaths: number;
  progressPct: number;
  levelIndex: number;
  finished: boolean;
  finishTime: number | null;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  color: string;
  tintHex?: string | null;
  seq?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  action: PlayerAction;
  animTime: number;
  idleTime: number;
  runDist: number;
  skidTimer: number;
  skidMaxDuration: number;
  dead: boolean;
  deathRot: number;
  deaths: number;
  progressPct: number;
  levelIndex: number;
  finished: boolean;
  finishTime: number | null;
  carAngle?: number;
  lastUpdated: number;
}


