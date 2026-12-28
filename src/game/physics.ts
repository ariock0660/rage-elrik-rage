import { buildLevel, SARCASTIC_QUIPS } from './level';
import {
  AIR_ACCEL,
  AIR_DECEL,
  COIN_SHIELD_COST,
  COYOTE_TIME,
  Coin,
  CoinPerkId,
  DOODLE_ACCEL,
  DOODLE_BOUNCE_VY,
  DOODLE_DECEL,
  DOODLE_FAST_FALL_MULT,
  DOODLE_GRAVITY_DOWN,
  DOODLE_GRAVITY_UP,
  DOODLE_MAX_FALL_SPEED,
  DOODLE_MOVE_SPEED,
  DOODLE_SPRING_VY,
  DOODLE_TRAMPOLINE_VY,
  DOUBLE_JUMP_VY,
  Difficulty,
  FREEFALL_ACCEL,
  FREEFALL_BRAKE_MULT,
  FREEFALL_DECEL,
  FREEFALL_DIVE_MULT,
  FREEFALL_MOVE_SPEED,
  GRAVITY_DOWN,
  GRAVITY_UP,
  GROUND_ACCEL,
  GROUND_DECEL,
  HudSnapshot,
  InputState,
  JUMP_BUFFER_TIME,
  JUMP_CUT_MULT,
  JUMP_VY,
  LevelData,
  MAX_FALL_SPEED,
  MAX_RUN_SPEED,
  MAX_SHIELD_CHARGES,
  PLAYER_HITBOX_H,
  PLAYER_HITBOX_W,
  Particle,
  Player,
  RESPAWN_DELAY,
  RemotePlayerState,
  SHIELD_INVULN_DURATION,
  SHOP_PRICES,
  SKID_DECEL,
  SKID_DURATION,
  TILE_SIZE,
  TURN_DURATION,
  WorldState,
} from './types';

const PARTICLE_POOL_SIZE = 120;
export const SCROLL_GRACE_TIME = 1.6;
export const CHASE_START_OFFSET = 250; // px behind spawnX / checkpointX (visible near left edge)

export function createParticlePool(): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#ffffff',
      life: 0,
      maxLife: 0.4,
      gravity: 0,
      shape: 'square',
    });
  }
  return pool;
}

export function spawnParticle(
  pool: Particle[],
  opts: Omit<Particle, 'active' | 'life'>
): void {
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) {
      p.active = true;
      p.x = opts.x;
      p.y = opts.y;
      p.vx = opts.vx;
      p.vy = opts.vy;
      p.size = opts.size;
      p.color = opts.color;
      p.life = opts.maxLife;
      p.maxLife = opts.maxLife;
      p.gravity = opts.gravity;
      p.shape = opts.shape;
      return;
    }
  }
}

export function spawnBurst(
  pool: Particle[],
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 160,
  gravity = 520,
  size = 5
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
    const spd = speed * (0.45 + Math.random() * 0.75);
    spawnParticle(pool, {
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 45,
      size: size * (0.7 + Math.random() * 0.6),
      color,
      maxLife: 0.35 + Math.random() * 0.25,
      gravity,
      shape: 'square',
    });
  }
}

export function createPlayer(spawnX: number, spawnY: number): Player {
  return {
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: 0,
    w: PLAYER_HITBOX_W,
    h: PLAYER_HITBOX_H,
    facing: 1,
    grounded: false,
    onPlatformId: null,
    jumpsRemaining: 2,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    skidTimer: 0,
    skidMaxDuration: SKID_DURATION,
    action: 'run',
    animTime: 0,
    idleTime: 0,
    runDist: 0,
    squashX: 1,
    squashY: 1,
    dead: false,
    respawnTimer: 0,
    deathVy: 0,
    deathVx: 0,
    deathRot: 0,
    aliveTime: 0,
    invulnTimer: 0,
    prevJumpHeld: false,
    justUsedDoubleJump: false,
  };
}

export function createInitialWorld(
  bestTime: number | null = null,
  levelIndex = 0,
  difficulty: Difficulty = 'max'
): WorldState {
  const level = buildLevel(levelIndex, difficulty);
  const initialChaseX = level.scrollSpeed > 0 ? level.spawnX - CHASE_START_OFFSET : -9999;
  const initialCamY = level.doodle
    ? Math.max(0, Math.min(level.height - 720, level.spawnY - 470))
    : 0;
  return {
    mode: 'title',
    difficulty,
    levelIndex: level.index,
    level,
    player: createPlayer(level.spawnX, level.spawnY),
    deaths: 0,
    mercyBonus: 0,
    elapsedTime: 0,
    coinsCollected: 0,
    newCoinsEarned: 0,
    earnedCoinIds: new Set<number>(),
    shieldCharges: 0,
    shieldProgress: 0,
    speedBoostActive: false,
    trapsTriggered: 0,
    cameraX: 0,
    cameraY: initialCamY,
    chaseX: initialChaseX,
    scrollGraceTimer: level.scrollSpeed > 0 ? SCROLL_GRACE_TIME : 0,
    shakeTrauma: 0,
    hitstopTimer: 0,
    lastQuip: '',
    quipTimer: 0,
    deathMarkers: [],
    floatingTexts: [],
    particles: createParticlePool(),
    events: [],
    activeCheckpointIndex: -1,
    checkpointReached: false,
    bestTime,
  };
}

export function loadLevelIntoWorld(
  world: WorldState,
  levelIndex: number,
  bestTime: number | null = null,
  startPlaying = true,
  difficulty?: Difficulty
): void {
  const nextDifficulty = difficulty ?? world.difficulty ?? 'max';
  const level = buildLevel(levelIndex, nextDifficulty);
  world.difficulty = nextDifficulty;
  world.levelIndex = level.index;
  world.level = level;
  world.player = createPlayer(level.spawnX, level.spawnY);
  world.deaths = 0;
  world.mercyBonus = 0;
  world.elapsedTime = 0;
  world.coinsCollected = 0;
  world.newCoinsEarned = 0;
  world.earnedCoinIds.clear();
  world.shieldCharges = 0;
  world.shieldProgress = 0;
  world.speedBoostActive = false;
  world.trapsTriggered = 0;
  world.cameraX = 0;
  world.cameraY = level.doodle
    ? Math.max(0, Math.min(level.height - 720, level.spawnY - 470))
    : 0;
  world.chaseX = level.scrollSpeed > 0 ? level.spawnX - CHASE_START_OFFSET : -9999;
  world.scrollGraceTimer = level.scrollSpeed > 0 ? SCROLL_GRACE_TIME : 0;
  world.shakeTrauma = 0;
  world.hitstopTimer = 0;
  world.lastQuip = '';
  world.quipTimer = 0;
  world.deathMarkers = [];
  world.floatingTexts = [];
  world.events = [];
  world.activeCheckpointIndex = -1;
  world.checkpointReached = false;
  world.bestTime = bestTime;
  world.mode = startPlaying ? 'playing' : 'title';
}

export function resetLevelEntities(level: LevelData): void {
  for (const t of level.tiles) {
    t.y = t.origY;
    t.vy = 0;
    t.hitBump = 0;
    t.crumbleState = 'idle';
    t.crumbleTimer = 0;
    if (t.kind === 'invisible') {
      t.revealed = false;
      t.solid = false;
    } else {
      t.solid = true;
    }
    if (t.kind === 'used') {
      t.kind = 'question';
    }
  }
  for (const s of level.spikes) {
    if (s.hidden) {
      s.extendProgress = 0;
      s.triggered = false;
      s.y = s.origY;
    }
  }
  for (const b of level.fallingBlocks) {
    b.y = b.origY;
    b.vy = 0;
    b.state = 'waiting';
    b.rumbleTimer = 0;
  }
  for (const p of level.platforms) {
    p.x = p.origX;
    p.y = p.origY;
    p.dodged = false;
    p.moveProgress = 0;
    p.oscDir = -1;
    p.vx = 0;
    p.vy = 0;
  }
  for (const sb of level.spikeBlocks) {
    sb.x = sb.origX;
    sb.y = sb.origY;
    sb.trollTriggered = false;
    sb.trollProgress = 0;
  }
  for (const dp of level.doodlePlatforms) {
    dp.x = dp.origX;
    dp.y = dp.origY;
    dp.broken = false;
    dp.breakTimer = 0;
    dp.fallVy = 0;
    dp.vanished = false;
    dp.springAnim = 0;
  }
  for (const dh of level.doodleHazards) {
    dh.x = dh.origX;
    dh.y = dh.origY;
  }
  for (const c of level.coins) {
    if (c.kind === 'trap' || c.kind === 'normal') {
      c.collected = false;
    }
  }
  level.goal.reached = false;
}

export function respawnPlayer(world: WorldState, keepCheckpoint = true): void {
  const { level } = world;
  resetLevelEntities(level);

  const cps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
  let cpIdx = world.activeCheckpointIndex;
  // Backward-compat if a test sets checkpointReached = true manually
  if (keepCheckpoint && world.checkpointReached && cpIdx < 0) {
    cpIdx = 0;
  }
  const activeCp =
    keepCheckpoint && cpIdx >= 0 && cpIdx < cps.length ? cps[cpIdx] : null;

  const spawnX = activeCp
    ? level.freefall || level.doodle
      ? activeCp.x - PLAYER_HITBOX_W / 2
      : activeCp.x
    : level.spawnX;
  const spawnY = activeCp
    ? level.freefall
      ? activeCp.y - 40
      : level.doodle
      ? activeCp.y - PLAYER_HITBOX_H - 12
      : activeCp.y - PLAYER_HITBOX_H
    : level.spawnY;

  world.player = createPlayer(spawnX, spawnY);
  world.hitstopTimer = 0;
  world.shakeTrauma = 0;
  world.floatingTexts = [];
  if (!keepCheckpoint) {
    level.checkpoint.activated = false;
    for (const c of level.checkpoints) {
      c.activated = false;
    }
    world.activeCheckpointIndex = -1;
    world.checkpointReached = false;
    world.deaths = 0;
    world.mercyBonus = 0;
    world.elapsedTime = 0;
    world.coinsCollected = 0;
    world.newCoinsEarned = 0;
    world.earnedCoinIds.clear();
    world.shieldCharges = 0;
    world.shieldProgress = 0;
    world.speedBoostActive = false;
    world.trapsTriggered = 0;
    world.deathMarkers = [];
    world.lastQuip = '';
    world.quipTimer = 0;
    for (const c of level.coins) {
      c.collected = false;
    }
  }
  if (level.doodle) {
    world.cameraX = 0;
    world.cameraY = Math.max(0, Math.min(level.height - 720, spawnY - 470));
  } else if (level.freefall) {
    world.cameraX = 0;
    world.cameraY = Math.max(0, spawnY - 170);
  } else {
    world.cameraX = Math.max(0, spawnX - 240);
    world.cameraY = 0;
  }
  world.chaseX = level.scrollSpeed > 0 ? spawnX - CHASE_START_OFFSET : -9999;
  world.scrollGraceTimer = level.scrollSpeed > 0 ? SCROLL_GRACE_TIME : 0;
}

export function restartFullRun(world: WorldState): void {
  respawnPlayer(world, false);
  world.mode = 'playing';
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export type KillRescueKind = 'hazard' | 'pit' | 'chase' | 'doodleFall' | 'freefall';

export function applyCoinPerk(
  world: WorldState,
  perk: CoinPerkId,
  coinBank: number
): { ok: boolean; nextCoins: number; message: string } {
  const cost = SHOP_PRICES[perk];
  if (coinBank < cost) {
    return {
      ok: false,
      nextCoins: coinBank,
      message: `Il faut ${cost} pièces (tu en as ${coinBank}).`,
    };
  }
  const px = world.player.x + world.player.w / 2;
  const py = world.player.y;

  if (perk === 'shield') {
    if (world.shieldCharges >= MAX_SHIELD_CHARGES) {
      return {
        ok: false,
        nextCoins: coinBank,
        message: `Bouclier déjà au maximum (${MAX_SHIELD_CHARGES}/${MAX_SHIELD_CHARGES}).`,
      };
    }
    world.shieldCharges += 1;
    world.events.push({ type: 'perkBuy', x: px, y: py });
    spawnBurst(world.particles, px, py + 12, 16, '#fde047', 175, 160, 5);
    world.floatingTexts.push({
      x: px,
      y: py - 20,
      text: 'Bouclier +1 !',
      color: '#fde047',
      life: 1.3,
      maxLife: 1.3,
    });
    return {
      ok: true,
      nextCoins: coinBank - cost,
      message: `Bouclier doré équipé (${world.shieldCharges}/${MAX_SHIELD_CHARGES}) !`,
    };
  }

  if (perk === 'mercy') {
    world.mercyBonus += 3;
    world.events.push({ type: 'perkBuy', x: px, y: py });
    spawnBurst(world.particles, px, py + 12, 16, '#34d399', 165, 180, 5);
    world.floatingTexts.push({
      x: px,
      y: py - 20,
      text: '-3 Morts !',
      color: '#6ee7b7',
      life: 1.3,
      maxLife: 1.3,
    });
    return {
      ok: true,
      nextCoins: coinBank - cost,
      message: '3 morts effacées du compteur !',
    };
  }

  if (world.speedBoostActive) {
    return {
      ok: false,
      nextCoins: coinBank,
      message: 'Boost Plume déjà actif sur ce niveau !',
    };
  }
  world.speedBoostActive = true;
  world.events.push({ type: 'perkBuy', x: px, y: py });
  spawnBurst(world.particles, px, py + 12, 16, '#38bdf8', 185, 140, 5);
  world.floatingTexts.push({
    x: px,
    y: py - 20,
    text: 'Boost Plume !',
    color: '#7dd3fc',
    life: 1.3,
    maxLife: 1.3,
  });
  return {
    ok: true,
    nextCoins: coinBank - cost,
    message: 'Boost Plume actif (+18% vitesse) pour tout le niveau !',
  };
}

function collectCoin(world: WorldState, c: Coin): void {
  c.collected = true;
  world.coinsCollected += 1;

  // Add to persistent coin wallet & shield meter only once per unique coin id in this level attempt
  const isNewCoin = !world.earnedCoinIds.has(c.id);
  if (isNewCoin) {
    world.earnedCoinIds.add(c.id);
    world.newCoinsEarned += 1;
  }

  if (c.kind === 'mercy') {
    world.mercyBonus += 1;
    world.events.push({ type: 'mercyCoin', x: c.x, y: c.y });
    spawnBurst(world.particles, c.x, c.y, 14, '#34d399', 165, 220, 5);
    world.floatingTexts.push({
      x: c.x,
      y: c.y - 16,
      text: '-1 Mort !',
      color: '#6ee7b7',
      life: 1.3,
      maxLife: 1.3,
    });
  } else if (c.kind === 'trap') {
    world.events.push({ type: 'trapCoin', x: c.x, y: c.y });
    spawnBurst(world.particles, c.x, c.y, 10, '#f59e0b', 140, 220, 4.5);
    world.floatingTexts.push({
      x: c.x,
      y: c.y - 16,
      text: 'Piège !',
      color: '#fb7185',
      life: 1.0,
      maxLife: 1.0,
    });
    for (const fb of world.level.fallingBlocks) {
      if (fb.requireCoinId === c.id && fb.state === 'waiting') {
        fb.state = 'rumbling';
        fb.rumbleTimer = 0.14;
        world.trapsTriggered += 1;
        world.events.push({ type: 'blockRumble', x: fb.x + fb.w / 2, y: fb.y });
      }
    }
  } else {
    world.events.push({ type: 'coin', x: c.x, y: c.y });
    spawnBurst(world.particles, c.x, c.y, 8, '#fde047', 120, 200, 4);
  }

  // Every 10 unique collected coins grants a free Golden Shield!
  if (isNewCoin) {
    world.shieldProgress += 1;
    if (world.shieldProgress >= COIN_SHIELD_COST) {
      world.shieldProgress = 0;
      if (world.shieldCharges < MAX_SHIELD_CHARGES) {
        world.shieldCharges += 1;
        world.events.push({ type: 'shieldGain', x: c.x, y: c.y });
        spawnBurst(world.particles, c.x, c.y, 16, '#facc15', 195, 160, 5.5);
        world.floatingTexts.push({
          x: c.x,
          y: c.y - 34,
          text: 'Bouclier d’or !',
          color: '#fde047',
          life: 1.5,
          maxLife: 1.5,
        });
      } else {
        world.floatingTexts.push({
          x: c.x,
          y: c.y - 34,
          text: 'Bouclier max !',
          color: '#fde047',
          life: 1.1,
          maxLife: 1.1,
        });
      }
    }
  }
}

export function killPlayer(
  world: WorldState,
  reasonX?: number,
  reasonY?: number,
  rescueKind: KillRescueKind = 'hazard'
): void {
  const p = world.player;
  if (p.dead || world.mode !== 'playing') return;

  // Brief invulnerability grace period right after a shield shatters
  if (p.invulnTimer > 0) {
    if (rescueKind === 'pit') {
      p.y = world.level.height - 64;
      p.vy = -780;
      p.jumpsRemaining = Math.max(1, p.jumpsRemaining);
    } else if (rescueKind === 'doodleFall') {
      p.y = world.cameraY + 635;
      p.vy = DOODLE_SPRING_VY;
    } else if (rescueKind === 'chase') {
      p.x = Math.min(world.level.width - p.w - 16, world.chaseX + 165);
    }
    return;
  }

  // Golden Shield absorbs 1 fatal hit across all 4 worlds!
  if (world.shieldCharges > 0) {
    world.shieldCharges -= 1;
    p.invulnTimer = SHIELD_INVULN_DURATION;
    world.hitstopTimer = 0.045;
    world.shakeTrauma = 0.55;

    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    if (rescueKind === 'pit') {
      p.y = world.level.height - 64;
      p.vy = -780;
      p.jumpsRemaining = 1;
    } else if (rescueKind === 'chase') {
      p.x = Math.min(world.level.width - p.w - 16, world.chaseX + 165);
      p.vy = -420;
    } else if (rescueKind === 'doodleFall') {
      p.y = world.cameraY + 635;
      p.vy = DOODLE_SPRING_VY;
    } else if (rescueKind === 'freefall') {
      const center = world.level.shaftWidth / 2 - p.w / 2;
      p.vx = p.x < center ? 160 : -160;
    } else {
      p.vy = world.level.doodle ? DOODLE_SPRING_VY * 0.85 : -460;
      if (!world.level.doodle) p.jumpsRemaining = Math.max(1, p.jumpsRemaining);
    }

    spawnBurst(world.particles, cx, cy, 18, '#fde047', 235, 320, 6);
    spawnParticle(world.particles, {
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: 16,
      color: '#fde047',
      maxLife: 0.35,
      gravity: 0,
      shape: 'ring',
    });
    world.floatingTexts.push({
      x: cx,
      y: Math.max(96, p.y - 24),
      text: 'Bouclier sauvé !',
      color: '#fde047',
      life: 1.3,
      maxLife: 1.3,
    });
    world.events.push({ type: 'shieldBreak', x: cx, y: cy });
    return;
  }

  p.dead = true;
  p.respawnTimer = RESPAWN_DELAY;
  p.deathVx = -p.facing * 95;
  p.deathVy = -420;
  p.deathRot = 0;
  world.deaths += 1;
  world.hitstopTimer = 0.055;
  world.shakeTrauma = 0.85;

  const quip = SARCASTIC_QUIPS[(world.deaths - 1) % SARCASTIC_QUIPS.length];
  world.lastQuip = quip;
  world.quipTimer = 2.6;

  // Record a subtle chalk X marker so players laugh & learn from earlier deaths
  const mx = Math.max(24, Math.min(world.level.width - 24, reasonX ?? p.x + p.w / 2));
  const my = Math.min(world.level.height - 60, reasonY ?? p.y + p.h / 2);
  world.deathMarkers.push({ x: mx, y: my });
  if (world.deathMarkers.length > 24) {
    world.deathMarkers.shift();
  }

  world.floatingTexts.push({
    x: mx,
    y: Math.max(96, my - 26),
    text: quip,
    color: '#ffe169',
    life: 1.5,
    maxLife: 1.5,
  });

  spawnBurst(world.particles, p.x + p.w / 2, p.y + p.h / 2, 18, '#ff5c5c', 220, 620, 6);
  spawnBurst(world.particles, p.x + p.w / 2, p.y + p.h / 2, 10, '#fff3b0', 150, 420, 4);
  world.events.push({ type: 'death', x: p.x, y: p.y, message: quip });
}

export function getHudSnapshot(world: WorldState): HudSnapshot {
  let progressPct = 0;
  if (world.level.doodle) {
    const maxClimb = Math.max(1, world.level.spawnY - world.level.goal.y);
    progressPct = Math.max(
      0,
      Math.min(100, Math.round(((world.level.spawnY - world.player.y) / maxClimb) * 100))
    );
  } else if (world.level.freefall) {
    const maxDrop = Math.max(1, world.level.goal.y - world.level.spawnY);
    progressPct = Math.max(
      0,
      Math.min(100, Math.round(((world.player.y + world.player.h - world.level.spawnY) / maxDrop) * 100))
    );
  } else {
    const maxGoalX = Math.max(1, world.level.goal.x - world.level.spawnX);
    progressPct = Math.max(
      0,
      Math.min(100, Math.round(((world.player.x - world.level.spawnX) / maxGoalX) * 100))
    );
  }
  const cps = world.level.checkpoints.length > 0 ? world.level.checkpoints : [world.level.checkpoint];
  const checkpointsActivated = cps.filter((c) => c.activated).length;
  const chaseClose =
    world.level.scrollSpeed > 0 && world.player.x - world.chaseX < 180;
  return {
    mode: world.mode,
    difficulty: world.difficulty,
    levelIndex: world.levelIndex,
    levelName: world.level.name,
    levelDifficulty: world.level.difficulty,
    isUnderground: world.level.underground,
    isFreefall: world.level.freefall,
    isDoodle: world.level.doodle,
    scrollSpeed: world.level.scrollSpeed,
    fallSpeed: world.level.fallSpeed,
    chaseClose,
    displayDeaths: world.deaths - world.mercyBonus,
    realDeaths: world.deaths,
    mercyBonus: world.mercyBonus,
    elapsedTime: world.elapsedTime,
    progressPct: world.mode === 'victory' ? 100 : progressPct,
    coinsCollected: world.coinsCollected,
    newCoinsEarned: world.newCoinsEarned,
    shieldCharges: world.shieldCharges,
    shieldProgress: world.shieldProgress,
    shieldProgressMax: COIN_SHIELD_COST,
    speedBoostActive: world.speedBoostActive,
    invulnActive: world.player.invulnTimer > 0,
    trapsTriggered: world.trapsTriggered,
    checkpointReached: world.checkpointReached,
    checkpointsActivated,
    checkpointsTotal: cps.length,
    lastQuip: world.lastQuip,
    quipVisible: world.quipTimer > 0,
    bestTime: world.bestTime,
  };
}

function updateParticles(pool: Particle[], dt: number): void {
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function stepWorld(
  world: WorldState,
  input: InputState,
  rawDt: number,
  viewportWidth = 1024
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  world.events.length = 0;

  // Always tick waving flag, ambient coins & particles
  world.level.goal.wavePhase += dt * 4.2;
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 2.6);
  if (world.quipTimer > 0) {
    world.quipTimer = Math.max(0, world.quipTimer - dt);
  }
  updateParticles(world.particles, dt);

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life -= dt;
    ft.y -= dt * 34;
    if (ft.life <= 0) world.floatingTexts.splice(i, 1);
  }

  if (world.mode === 'title') {
    // Gentle idle breathing & occasional glance on the title screen
    world.player.animTime += dt;
    world.player.idleTime += dt;
    world.player.grounded = true;
    world.player.vx = 0;
    world.player.action = 'run';
    return;
  }

  if (world.mode === 'paused' || world.mode === 'victory') {
    return;
  }

  // Hitstop freeze keeps rendering & shake alive while pausing physics briefly
  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  const { level, player: p } = world;
  world.elapsedTime += dt;

  // Handle death arc + automatic instant respawn
  if (p.dead) {
    p.deathVy += GRAVITY_UP * 0.9 * dt;
    p.x += p.deathVx * dt;
    p.y += p.deathVy * dt;
    p.deathRot += dt * 9 * p.facing;
    p.respawnTimer -= dt;
    if (p.respawnTimer <= 0) {
      respawnPlayer(world, true);
    }
    return;
  }

  // Delegate World 4 Doodle Jump vertical ascending gameplay cleanly
  if (level.doodle) {
    stepDoodleWorld(world, input, dt);
    return;
  }

  // Delegate World 3 vertical free-fall gameplay cleanly
  if (level.freefall) {
    stepFreefallWorld(world, input, dt);
    return;
  }

  p.aliveTime += dt;
  p.animTime += dt;
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  // ── Update Platforms ──────────────────────────────────────────────────────
  const pCenterX = p.x + p.w / 2;
  const pCenterY = p.y + p.h / 2;

  for (const plat of level.platforms) {
    const prevX = plat.x;
    const prevY = plat.y;

    if (!plat.dodged && plat.dodgeOnJump) {
      const dx = Math.abs(pCenterX - (plat.x + plat.w / 2));
      const dy = Math.abs(pCenterY - plat.y);
      if (!p.grounded && dx < plat.dodgeTriggerRadius && dy < 220) {
        plat.dodged = true;
        world.trapsTriggered += 1;
        world.events.push({ type: 'platformDodge', x: plat.x, y: plat.y });
        spawnBurst(world.particles, plat.x + plat.w / 2, plat.y + plat.h / 2, 8, '#fde68a', 130, 80, 4);
      }
    }

    if (plat.dodged) {
      if (plat.moveProgress < 1) {
        plat.moveProgress = Math.min(1, plat.moveProgress + dt * plat.speed);
        const eased = 1 - Math.pow(1 - plat.moveProgress, 3);
        plat.x = plat.origX + (plat.targetX - plat.origX) * eased;
        plat.y = plat.origY + (plat.targetY - plat.origY) * eased;
      } else if (plat.oscillateAfterDodge) {
        plat.moveProgress = 1;
        const speed = 0.65;
        plat.x += plat.oscDir * speed * 115 * dt;
        const minX = Math.min(plat.origX, plat.targetX);
        const maxX = Math.max(plat.origX, plat.targetX);
        if (plat.x <= minX) {
          plat.x = minX;
          plat.oscDir = 1;
        } else if (plat.x >= maxX) {
          plat.x = maxX;
          plat.oscDir = -1;
        }
      }
    }

    plat.vx = plat.x - prevX;
    plat.vy = plat.y - prevY;
  }

  // Carry player with the moving platform they're standing on
  if (p.grounded && p.onPlatformId !== null) {
    const plat = level.platforms.find((pl) => pl.id === p.onPlatformId);
    if (plat) {
      p.x += plat.vx;
      p.y += plat.vy;
    }
  }

  // ── Horizontal movement & Turn-around / Skid detection ────────────────────
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  if (moveDir !== 0) {
    const isFacingChange = p.grounded && moveDir !== p.facing;
    const isSharpReverse =
      p.grounded &&
      Math.sign(p.vx) !== 0 &&
      Math.sign(p.vx) !== moveDir &&
      Math.abs(p.vx) > 95;

    if (isSharpReverse || isFacingChange) {
      const dur = isSharpReverse ? SKID_DURATION : TURN_DURATION;
      p.skidTimer = dur;
      p.skidMaxDuration = dur;
      world.events.push({ type: 'skid', x: p.x + p.w / 2, y: p.y + p.h });
      spawnParticle(world.particles, {
        x: p.x + p.w / 2,
        y: p.y + p.h - 2,
        vx: -moveDir * (isSharpReverse ? 68 : 35) + (Math.random() - 0.5) * 24,
        vy: -30 - Math.random() * 22,
        size: isSharpReverse ? 6.5 : 4.5,
        color: '#f5f0e1',
        maxLife: isSharpReverse ? 0.28 : 0.18,
        gravity: 90,
        shape: 'circle',
      });
    }

    p.facing = moveDir as 1 | -1;
    const maxRun = MAX_RUN_SPEED * (world.speedBoostActive ? 1.18 : 1);
    const accel = p.grounded ? (isSharpReverse ? SKID_DECEL : GROUND_ACCEL) : AIR_ACCEL;
    p.vx += moveDir * accel * dt;
    if (p.vx > maxRun) p.vx = maxRun;
    if (p.vx < -maxRun) p.vx = -maxRun;
  } else {
    const decel = p.grounded ? GROUND_DECEL : AIR_DECEL;
    if (Math.abs(p.vx) <= decel * dt) {
      p.vx = 0;
    } else {
      p.vx -= Math.sign(p.vx) * decel * dt;
    }
  }

  if (p.skidTimer > 0) {
    p.skidTimer = Math.max(0, p.skidTimer - dt);
  }

  // ── Coyote Time & Jump Buffering ──────────────────────────────────────────
  if (p.grounded) {
    p.coyoteTimer = COYOTE_TIME;
    p.jumpsRemaining = 2;
    p.justUsedDoubleJump = false;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    p.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  if (p.jumpBufferTimer > 0) {
    if (p.coyoteTimer > 0) {
      // First jump (ground or coyote time)
      p.vy = JUMP_VY * (world.speedBoostActive ? 1.06 : 1);
      p.grounded = false;
      p.onPlatformId = null;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.jumpsRemaining = 1;
      p.justUsedDoubleJump = false;
      p.skidTimer = 0;
      p.animTime = 0;
      p.squashX = 0.82;
      p.squashY = 1.22;
      world.events.push({ type: 'jump', x: p.x + p.w / 2, y: p.y + p.h });
      spawnBurst(world.particles, p.x + p.w / 2, p.y + p.h, 5, '#fef3c7', 95, 180, 4);
    } else if (p.jumpsRemaining > 0) {
      // Double jump in mid-air!
      p.vy = DOUBLE_JUMP_VY * (world.speedBoostActive ? 1.06 : 1);
      p.jumpBufferTimer = 0;
      p.jumpsRemaining -= 1;
      p.justUsedDoubleJump = true;
      p.skidTimer = 0;
      p.animTime = 0;
      p.squashX = 0.78;
      p.squashY = 1.28;
      world.events.push({ type: 'doubleJump', x: p.x + p.w / 2, y: p.y + p.h });
      spawnParticle(world.particles, {
        x: p.x + p.w / 2,
        y: p.y + p.h,
        vx: 0,
        vy: 15,
        size: 16,
        color: '#ffffff',
        maxLife: 0.28,
        gravity: 0,
        shape: 'ring',
      });
      spawnBurst(world.particles, p.x + p.w / 2, p.y + p.h, 7, '#e0f2fe', 120, 120, 4);
    }
  }

  // Variable jump height cut when jump key is released early while rising
  if (!input.jumpHeld && p.prevJumpHeld && p.vy < -120) {
    p.vy *= JUMP_CUT_MULT;
  }
  p.prevJumpHeld = input.jumpHeld;

  // ── Gravity (heavier when falling) ────────────────────────────────────────
  const gravity = p.vy < 0 ? GRAVITY_UP : GRAVITY_DOWN;
  p.vy = Math.min(MAX_FALL_SPEED, p.vy + gravity * dt);

  // ── Update crumbling tiles ────────────────────────────────────────────────
  for (const t of level.tiles) {
    if (t.hitBump > 0) t.hitBump = Math.max(0, t.hitBump - dt * 5);
    if (t.kind === 'crumble') {
      if (t.crumbleState === 'shaking') {
        t.crumbleTimer -= dt;
        if (t.crumbleTimer <= 0) {
          t.crumbleState = 'falling';
          t.solid = false;
          t.vy = 60;
          spawnBurst(world.particles, t.x + t.w / 2, t.y + t.h / 2, 7, '#b45309', 110, 480, 5);
        }
      } else if (t.crumbleState === 'falling') {
        t.vy += 1200 * dt;
        t.y += t.vy * dt;
        if (t.y > level.height + 120) {
          t.crumbleState = 'gone';
        }
      }
    }
  }

  // ── Horizontal Collision ──────────────────────────────────────────────────
  p.x += p.vx * dt;
  if (p.x < 4) {
    p.x = 4;
    p.vx = 0;
  }
  if (p.x + p.w > level.width - 4) {
    p.x = level.width - 4 - p.w;
    p.vx = 0;
  }

  for (const t of level.tiles) {
    if (!t.solid) continue;
    if (rectsOverlap(p.x, p.y, p.w, p.h, t.x, t.y, t.w, t.h)) {
      if (p.vx > 0) {
        p.x = t.x - p.w;
      } else if (p.vx < 0) {
        p.x = t.x + t.w;
      }
      p.vx = 0;
    }
  }

  // ── Vertical Collision ────────────────────────────────────────────────────
  const wasGrounded = p.grounded;
  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  p.grounded = false;
  p.onPlatformId = null;

  for (const t of level.tiles) {
    if (t.kind === 'invisible' && !t.revealed) {
      // Classic Kaizo trap: only blocks you when jumping UP from underneath!
      if (p.vy < 0 && rectsOverlap(p.x, p.y, p.w, p.h, t.x, t.y, t.w, t.h)) {
        const prevTop = p.y - p.vy * dt;
        if (prevTop >= t.y + t.h - 14) {
          t.revealed = true;
          t.solid = true;
          t.hitBump = 1;
          p.y = t.y + t.h;
          p.vy = 45;
          world.trapsTriggered += 1;
          world.shakeTrauma = Math.max(world.shakeTrauma, 0.35);
          world.events.push({ type: 'invisibleReveal', x: t.x + t.w / 2, y: t.y + t.h / 2 });
          spawnBurst(world.particles, t.x + t.w / 2, t.y + t.h / 2, 10, '#fcd34d', 140, 380, 5);
          world.floatingTexts.push({
            x: t.x + t.w / 2,
            y: t.y - 12,
            text: 'Surprise !',
            color: '#fff',
            life: 0.9,
            maxLife: 0.9,
          });
        }
      }
      continue;
    }

    if (!t.solid) continue;
    if (rectsOverlap(p.x, p.y, p.w, p.h, t.x, t.y, t.w, t.h)) {
      if (p.vy > 0) {
        p.y = t.y - p.h;
        p.vy = 0;
        p.grounded = true;
        if (t.kind === 'crumble' && t.crumbleState === 'idle') {
          t.crumbleState = 'shaking';
          t.crumbleTimer = 0.19;
          world.trapsTriggered += 1;
          world.events.push({ type: 'crumbleStart', x: t.x + t.w / 2, y: t.y });
        }
      } else if (p.vy < 0) {
        p.y = t.y + t.h;
        p.vy = 20;
        t.hitBump = 1;
        if (t.kind === 'question') {
          t.kind = 'used';
          world.events.push({ type: 'bonk', x: t.x + t.w / 2, y: t.y });
        } else {
          world.events.push({ type: 'bonk', x: t.x + t.w / 2, y: t.y });
        }
      }
    }
  }

  // One-way collision with moving platforms
  if (p.vy >= 0) {
    for (const plat of level.platforms) {
      const withinX = p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2;
      const crossedTop = prevBottom <= plat.y + 10 && p.y + p.h >= plat.y;
      if (withinX && crossedTop) {
        p.y = plat.y - p.h;
        p.vy = 0;
        p.grounded = true;
        p.onPlatformId = plat.id;
      }
    }
  }

  // Landing feedback
  if (p.grounded && !wasGrounded) {
    p.squashX = 1.2;
    p.squashY = 0.8;
    world.events.push({ type: 'land', x: p.x + p.w / 2, y: p.y + p.h });
    spawnBurst(world.particles, p.x + p.w / 2, p.y + p.h, 4, '#f5f0e1', 70, 160, 3.5);
  }

  // Track distance traveled for crisp run cycle sync & idle breathing clock
  if (p.grounded && Math.abs(p.vx) > 10) {
    p.runDist += Math.abs(p.vx) * dt;
    p.idleTime = 0;
  } else if (p.grounded && p.skidTimer <= 0 && moveDir === 0) {
    p.idleTime += dt;
  } else {
    p.idleTime = 0;
  }

  // Determine character animation action (16-frame 4-action contract)
  if (!p.grounded) {
    p.action = p.justUsedDoubleJump ? 'doubleJump' : 'jump';
  } else if (p.skidTimer > 0) {
    p.action = 'turn';
  } else {
    p.action = 'run';
  }

  // ── Pit death check ───────────────────────────────────────────────────────
  if (p.y > level.height + 56) {
    killPlayer(world, p.x + p.w / 2, level.height - 20, 'pit');
    return;
  }

  // ── Coins & Fake Trap Bonuses ─────────────────────────────────────────────
  for (const c of level.coins) {
    if (c.collected) continue;
    const dx = p.x + p.w / 2 - c.x;
    const dy = p.y + p.h / 2 - c.y;
    const hitR = c.r + 14;
    if (dx * dx + dy * dy <= hitR * hitR) {
      collectCoin(world, c);
    }
  }

  // ── Proximity Hidden Spikes ───────────────────────────────────────────────
  for (const s of level.spikes) {
    if (!s.triggered) {
      const dx = Math.abs(p.x + p.w / 2 - (s.x + s.w / 2));
      const dy = Math.abs(p.y + p.h / 2 - (s.y + s.h / 2));
      if (dx < s.triggerRadiusX && dy < s.triggerRadiusY) {
        s.triggered = true;
        world.trapsTriggered += 1;
        world.events.push({ type: 'spikePop', x: s.x + s.w / 2, y: s.y });
      }
    }
    if (s.triggered && s.extendProgress < 1) {
      s.extendProgress = Math.min(1, s.extendProgress + dt * 11);
    }

    // Active spike collision (slightly forgiving inset!)
    if (s.extendProgress > 0.35) {
      const visH = s.h * s.extendProgress;
      const sx = s.x + 6;
      const sw = s.w - 12;
      const sy = s.dir === 'up' ? s.origY + s.h - visH + 5 : s.origY;
      const sh = Math.max(4, visH - 6);
      if (rectsOverlap(p.x, p.y, p.w, p.h, sx, sy, sw, sh)) {
        killPlayer(world, s.x + s.w / 2, s.origY);
        return;
      }
    }
  }

  // ── Falling Spiked Blocks ─────────────────────────────────────────────────
  for (const fb of level.fallingBlocks) {
    if (fb.state === 'waiting' && fb.requireCoinId === undefined) {
      if (p.x + p.w / 2 >= fb.triggerX && p.x + p.w / 2 <= fb.triggerX + fb.triggerWidth) {
        fb.state = 'rumbling';
        fb.rumbleTimer = 0.16;
        world.trapsTriggered += 1;
        world.events.push({ type: 'blockRumble', x: fb.x + fb.w / 2, y: fb.y });
      }
    } else if (fb.state === 'rumbling') {
      fb.rumbleTimer -= dt;
      if (fb.rumbleTimer <= 0) {
        fb.state = 'falling';
        fb.vy = 140;
      }
    } else if (fb.state === 'falling') {
      fb.vy += 1550 * dt;
      fb.y += fb.vy * dt;
      // Stop on solid ground tile
      for (const t of level.tiles) {
        if (!t.solid || t.kind === 'crumble') continue;
        if (rectsOverlap(fb.x + 2, fb.y, fb.w - 4, fb.h, t.x, t.y, t.w, t.h)) {
          fb.y = t.y - fb.h;
          fb.state = 'landed';
          fb.vy = 0;
          world.shakeTrauma = Math.max(world.shakeTrauma, 0.45);
          world.events.push({ type: 'blockLand', x: fb.x + fb.w / 2, y: fb.y + fb.h });
          spawnBurst(world.particles, fb.x + fb.w / 2, fb.y + fb.h, 9, '#d6d3d1', 150, 420, 5);
          break;
        }
      }
    }

    if (fb.state === 'falling' || fb.state === 'landed') {
      const hitX = fb.x + 4;
      const hitW = fb.w - 8;
      const hitY = fb.y + 4;
      const hitH = fb.h + (fb.spikedBottom ? 8 : -6);
      if (rectsOverlap(p.x, p.y, p.w, p.h, hitX, hitY, hitW, hitH)) {
        if (fb.state === 'falling' || (fb.spikedBottom && p.y > fb.y + fb.h - 14)) {
          killPlayer(world, p.x + p.w / 2, p.y + p.h / 2);
          return;
        }
        // Landed blocks act as harmless solid ledges from the sides/top!
        if (p.vy > 0 && p.y + p.h <= fb.y + 18) {
          p.y = fb.y - p.h;
          p.vy = 0;
          p.grounded = true;
        }
      }
    }
  }

  // ── Checkpoint Flags (supports 1 easy / 2 normal / 3 max) ─────────────────
  const cps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
  for (let i = 0; i < cps.length; i++) {
    const cp = cps[i];
    if (!cp.activated && Math.abs(p.x + p.w / 2 - cp.x) < 40) {
      cp.activated = true;
      if (i > world.activeCheckpointIndex) {
        world.activeCheckpointIndex = i;
      }
      world.checkpointReached = true;
      world.events.push({ type: 'checkpoint', x: cp.x, y: cp.y - 60 });
      spawnBurst(world.particles, cp.x, cp.y - 64, 14, '#38bdf8', 150, 180, 5);
      const label = cps.length > 1 ? `Checkpoint ${i + 1}/${cps.length} !` : 'Checkpoint !';
      world.floatingTexts.push({
        x: cp.x,
        y: cp.y - 96,
        text: label,
        color: '#bae6fd',
        life: 1.4,
        maxLife: 1.4,
      });
    }
  }

  // ── Goal Flagpole (Victory!) ──────────────────────────────────────────────
  if (
    !level.goal.reached &&
    rectsOverlap(
      p.x,
      p.y,
      p.w,
      p.h,
      level.goal.x - 18,
      level.goal.y - level.goal.poleHeight,
      36,
      level.goal.poleHeight
    )
  ) {
    level.goal.reached = true;
    world.mode = 'victory';
    if (world.bestTime === null || world.elapsedTime < world.bestTime) {
      world.bestTime = world.elapsedTime;
    }
    world.events.push({ type: 'victory', x: level.goal.x, y: level.goal.y - 120 });
    spawnBurst(world.particles, level.goal.x, level.goal.y - 150, 24, '#facc15', 240, 220, 6);
    spawnBurst(world.particles, level.goal.x, level.goal.y - 120, 18, '#fb7185', 200, 220, 5);
    return;
  }

  // ── Forced Auto-Scroll Chase Wall (Underground Levels 11–20) ──────────────
  if (level.scrollSpeed > 0) {
    if (world.scrollGraceTimer > 0) {
      world.scrollGraceTimer = Math.max(0, world.scrollGraceTimer - dt);
    } else {
      world.chaseX += level.scrollSpeed * dt;
    }

    // Subtle tension embers along the approaching wall
    if (Math.random() < dt * 10) {
      spawnParticle(world.particles, {
        x: world.chaseX + 4,
        y: 80 + Math.random() * (level.height - 140),
        vx: 45 + Math.random() * 55,
        vy: -30 - Math.random() * 40,
        size: 3.5 + Math.random() * 3,
        color: Math.random() > 0.4 ? '#fb923c' : '#fde047',
        maxLife: 0.55 + Math.random() * 0.35,
        gravity: -40,
        shape: 'circle',
      });
    }

    // Caught by the scrolling death wall!
    if (p.x + p.w * 0.45 <= world.chaseX) {
      killPlayer(world, world.chaseX + 18, p.y + p.h / 2, 'chase');
      return;
    }

    // Never let the chase wall push off the left side of the viewport unfairly
    const maxChaseX = level.goal.x - TILE_SIZE * 2;
    if (world.chaseX > maxChaseX) {
      world.chaseX = maxChaseX;
    }
  }

  // ── Smooth Look-Ahead Camera (floored at chaseX on auto-scroll levels) ───
  const lookAhead = p.facing * 90;
  const targetCamX = p.x + lookAhead - viewportWidth * 0.36;
  const minCamX = level.scrollSpeed > 0 ? Math.max(0, world.chaseX - 56) : 0;
  const clampedTarget = Math.max(minCamX, Math.min(level.width - viewportWidth, targetCamX));
  world.cameraX += (clampedTarget - world.cameraX) * Math.min(1, dt * 7.5);
  if (level.scrollSpeed > 0 && world.cameraX < minCamX) {
    world.cameraX = minCamX;
  }
}

function stepFreefallWorld(world: WorldState, input: InputState, dt: number): void {
  const { level, player: p } = world;
  p.aliveTime += dt;
  p.animTime += dt;
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.grounded = false;
  p.onPlatformId = null;
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  // Snappy horizontal air steering
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    if (moveDir !== p.facing) {
      p.facing = moveDir as 1 | -1;
      p.skidTimer = 0.14;
      p.skidMaxDuration = 0.14;
    }
    const maxFfSpeed = FREEFALL_MOVE_SPEED * (world.speedBoostActive ? 1.18 : 1);
    p.vx += moveDir * FREEFALL_ACCEL * dt;
    if (p.vx > maxFfSpeed) p.vx = maxFfSpeed;
    if (p.vx < -maxFfSpeed) p.vx = -maxFfSpeed;
  } else {
    if (Math.abs(p.vx) <= FREEFALL_DECEL * dt) {
      p.vx = 0;
    } else {
      p.vx -= Math.sign(p.vx) * FREEFALL_DECEL * dt;
    }
  }
  if (p.skidTimer > 0) p.skidTimer = Math.max(0, p.skidTimer - dt);

  p.x += p.vx * dt;
  const minX = 6;
  const maxX = level.shaftWidth - p.w - 6;
  if (p.x < minX) {
    p.x = minX;
    p.vx = 0;
  } else if (p.x > maxX) {
    p.x = maxX;
    p.vx = 0;
  }

  // Vertical descent speed: hold Jump/Up to air-brake, hold Down to dive faster
  let speedMult = 1;
  if (input.jumpHeld) {
    speedMult = FREEFALL_BRAKE_MULT;
  } else if (input.down) {
    speedMult = FREEFALL_DIVE_MULT;
  }
  const targetVy = level.fallSpeed * speedMult;
  p.vy += (targetVy - p.vy) * Math.min(1, dt * 10);
  p.y += p.vy * dt;

  // Expressive aerial animation: doubleJump pose when braking, jump pose when plunging
  p.action = input.jumpHeld ? 'doubleJump' : 'jump';
  p.idleTime = 0;

  // Subtle upward rushing wind streaks scaled to fall speed
  if (Math.random() < dt * (input.jumpHeld ? 7 : 16)) {
    spawnParticle(world.particles, {
      x: 20 + Math.random() * (level.shaftWidth - 40),
      y: p.y + 420 + Math.random() * 140,
      vx: 0,
      vy: -240 - Math.random() * 140,
      size: 3,
      color: input.jumpHeld ? 'rgba(224,242,254,0.85)' : 'rgba(255,255,255,0.6)',
      maxLife: 0.42,
      gravity: 0,
      shape: 'square',
    });
  }

  // Update moving & surprise-sliding spike blocks + lethal instant-death check
  for (const sb of level.spikeBlocks) {
    let bx = sb.origX;

    if (sb.moveAmpX !== 0 && sb.moveSpeed !== 0) {
      bx += Math.sin(world.elapsedTime * sb.moveSpeed + sb.movePhase) * sb.moveAmpX;
    }

    if (sb.trollTriggerDist !== undefined && sb.trollShiftX !== undefined) {
      const vertDist = sb.origY - (p.y + p.h);
      if (!sb.trollTriggered && vertDist <= sb.trollTriggerDist && vertDist > -80) {
        sb.trollTriggered = true;
        world.trapsTriggered += 1;
        world.events.push({ type: 'platformDodge', x: sb.x + sb.w / 2, y: sb.y });
      }
      if (sb.trollTriggered) {
        sb.trollProgress = Math.min(1, (sb.trollProgress ?? 0) + dt * 3.8);
        const eased = 1 - Math.pow(1 - sb.trollProgress, 3);
        bx += sb.trollShiftX * eased;
      }
    }

    sb.x = Math.max(0, Math.min(level.shaftWidth - sb.w, bx));

    // Slightly forgiving 5px inset so near-misses feel thrilling and fair
    const inset = 5;
    if (
      rectsOverlap(
        p.x,
        p.y,
        p.w,
        p.h,
        sb.x + inset,
        sb.y + inset,
        sb.w - inset * 2,
        sb.h - inset * 2
      )
    ) {
      killPlayer(world, p.x + p.w / 2, p.y + p.h / 2, 'freefall');
      if (p.dead) return;
    }
  }

  // Coins & -1 mercy stars
  for (const c of level.coins) {
    if (c.collected) continue;
    const dx = p.x + p.w / 2 - c.x;
    const dy = p.y + p.h / 2 - c.y;
    const hitR = c.r + 16;
    if (dx * dx + dy * dy <= hitR * hitR) {
      collectCoin(world, c);
    }
  }

  // Free-fall Checkpoint banners (supports 1 easy / 2 normal / 3 max)
  const ffCps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
  for (let i = 0; i < ffCps.length; i++) {
    const cp = ffCps[i];
    if (!cp.activated && p.y + p.h >= cp.y) {
      cp.activated = true;
      if (i > world.activeCheckpointIndex) {
        world.activeCheckpointIndex = i;
      }
      world.checkpointReached = true;
      world.events.push({ type: 'checkpoint', x: cp.x, y: cp.y });
      spawnBurst(world.particles, p.x + p.w / 2, p.y + p.h / 2, 14, '#38bdf8', 160, 120, 5);
      const label = ffCps.length > 1 ? `Checkpoint ${i + 1}/${ffCps.length} !` : 'Checkpoint !';
      world.floatingTexts.push({
        x: level.shaftWidth / 2,
        y: cp.y - 24,
        text: label,
        color: '#bae6fd',
        life: 1.4,
        maxLife: 1.4,
      });
    }
  }

  // Safe bottom landing floor -> Victory!
  if (p.y + p.h >= level.goal.y) {
    p.y = level.goal.y - p.h;
    p.vy = 0;
    p.grounded = true;
    level.goal.reached = true;
    world.mode = 'victory';
    if (world.bestTime === null || world.elapsedTime < world.bestTime) {
      world.bestTime = world.elapsedTime;
    }
    world.events.push({ type: 'victory', x: level.goal.x, y: level.goal.y - 80 });
    spawnBurst(world.particles, p.x + p.w / 2, p.y, 24, '#facc15', 240, 220, 6);
    spawnBurst(world.particles, level.goal.x, level.goal.y - 100, 18, '#fb7185', 200, 220, 5);
    return;
  }

  // Keep player near upper third of viewport (~72% forward look-down sightline!)
  const maxCamY = Math.max(0, level.height - 720);
  const targetCamX = 0;
  world.cameraX = targetCamX;
  const targetCamY = Math.max(0, Math.min(maxCamY, p.y - 190));
  world.cameraY += (targetCamY - world.cameraY) * Math.min(1, dt * 11);
}

function stepDoodleWorld(world: WorldState, input: InputState, dt: number): void {
  const { level, player: p } = world;
  p.aliveTime += dt;
  p.animTime += dt;
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.grounded = false;
  p.onPlatformId = null;
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 13);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 13);

  // Snappy horizontal Doodle steering
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    if (moveDir !== p.facing) {
      p.facing = moveDir as 1 | -1;
      p.skidTimer = 0.14;
      p.skidMaxDuration = 0.14;
    }
    const maxDoodleSpeed = DOODLE_MOVE_SPEED * (world.speedBoostActive ? 1.18 : 1);
    p.vx += moveDir * DOODLE_ACCEL * dt;
    if (p.vx > maxDoodleSpeed) p.vx = maxDoodleSpeed;
    if (p.vx < -maxDoodleSpeed) p.vx = -maxDoodleSpeed;
  } else {
    if (Math.abs(p.vx) <= DOODLE_DECEL * dt) {
      p.vx = 0;
    } else {
      p.vx -= Math.sign(p.vx) * DOODLE_DECEL * dt;
    }
  }
  if (p.skidTimer > 0) p.skidTimer = Math.max(0, p.skidTimer - dt);

  p.x += p.vx * dt;
  // Classic Doodle Jump horizontal screen wrap-around!
  const midX = p.x + p.w / 2;
  if (midX < 0) {
    p.x = level.shaftWidth - p.w / 2;
  } else if (midX > level.shaftWidth) {
    p.x = -p.w / 2;
  }

  // Gravity (snappy arc + optional fast-fall on Down/S)
  const grav =
    p.vy < 0
      ? DOODLE_GRAVITY_UP
      : DOODLE_GRAVITY_DOWN * (input.down ? DOODLE_FAST_FALL_MULT : 1);
  p.vy = Math.min(DOODLE_MAX_FALL_SPEED, p.vy + grav * dt);

  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;

  // Update moving platforms, breaking cardboard animations, and spring flashes
  for (const dp of level.doodlePlatforms) {
    if (dp.springAnim > 0) {
      dp.springAnim = Math.max(0, dp.springAnim - dt * 3.5);
    }
    if (dp.moveAmpX !== 0 && dp.moveSpeed !== 0) {
      const nextX = dp.origX + Math.sin(world.elapsedTime * dp.moveSpeed + dp.movePhase) * dp.moveAmpX;
      dp.x = Math.max(6, Math.min(level.shaftWidth - dp.w - 6, nextX));
    }
    if (dp.broken) {
      dp.breakTimer += dt;
      dp.fallVy += 1100 * dt;
      dp.y += dp.fallVy * dt;
    }
  }

  // One-way auto-bounce landing check when falling downward
  if (p.vy >= 0) {
    for (const dp of level.doodlePlatforms) {
      if (dp.broken || dp.vanished) continue;
      // Support wrap-around landing check across left/right shaft edges
      const overlapsX =
        (p.x + p.w > dp.x + 2 && p.x < dp.x + dp.w - 2) ||
        (p.x + p.w - level.shaftWidth > dp.x + 2 && p.x - level.shaftWidth < dp.x + dp.w - 2) ||
        (p.x + p.w + level.shaftWidth > dp.x + 2 && p.x + level.shaftWidth < dp.x + dp.w - 2);
      const crossedTop = prevBottom <= dp.y + 16 && p.y + p.h >= dp.y;

      if (overlapsX && crossedTop) {
        if (dp.kind === 'spike') {
          killPlayer(world, p.x + p.w / 2, dp.y);
          return;
        }
        if (dp.kind === 'breakable') {
          dp.broken = true;
          dp.fallVy = 80;
          world.trapsTriggered += 1;
          world.events.push({ type: 'crumbleStart', x: dp.x + dp.w / 2, y: dp.y });
          spawnBurst(world.particles, dp.x + dp.w / 2, dp.y + dp.h / 2, 7, '#a16207', 120, 420, 5);
          continue; // Falls straight through broken cardboard!
        }

        // Solid bounce!
        p.y = dp.y - p.h;
        p.grounded = true;
        p.animTime = 0;

        if (dp.kind === 'spring') {
          p.vy = DOODLE_SPRING_VY;
          p.justUsedDoubleJump = true;
          p.squashX = 0.72;
          p.squashY = 1.38;
          dp.springAnim = 1;
          world.events.push({ type: 'springBounce', x: dp.x + dp.w / 2, y: dp.y });
          spawnBurst(world.particles, dp.x + dp.w / 2, dp.y, 12, '#ef4444', 180, 220, 5);
          spawnBurst(world.particles, dp.x + dp.w / 2, dp.y, 8, '#fde047', 150, 140, 4);
        } else if (dp.kind === 'trampoline') {
          p.vy = DOODLE_TRAMPOLINE_VY;
          p.justUsedDoubleJump = true;
          p.squashX = 0.76;
          p.squashY = 1.3;
          dp.springAnim = 1;
          world.events.push({ type: 'springBounce', x: dp.x + dp.w / 2, y: dp.y });
          spawnBurst(world.particles, dp.x + dp.w / 2, dp.y, 10, '#f59e0b', 160, 200, 5);
        } else {
          p.vy = DOODLE_BOUNCE_VY;
          p.justUsedDoubleJump = false;
          p.squashX = 0.84;
          p.squashY = 1.22;
          world.events.push({ type: 'jump', x: p.x + p.w / 2, y: dp.y });
          spawnBurst(world.particles, p.x + p.w / 2, dp.y, 4, '#86efac', 90, 200, 4);
        }

        if (dp.kind === 'vanish') {
          dp.vanished = true;
          spawnBurst(world.particles, dp.x + dp.w / 2, dp.y + dp.h / 2, 8, '#f8fafc', 110, 80, 5);
        }
        break;
      }
    }
  }

  // Expressive aerial pose
  p.action = p.justUsedDoubleJump && p.vy < -120 ? 'doubleJump' : 'jump';
  p.idleTime = 0;

  // Hovering spiked doodle mine hazards
  for (const dh of level.doodleHazards) {
    if (dh.moveAmpX !== 0 && dh.moveSpeed !== 0) {
      dh.x = dh.origX + Math.sin(world.elapsedTime * dh.moveSpeed + dh.movePhase) * dh.moveAmpX;
    }
    const dx = p.x + p.w / 2 - dh.x;
    const dy = p.y + p.h / 2 - dh.y;
    const hitR = dh.r + 7; // Forgiving near-miss hitbox
    if (dx * dx + dy * dy <= hitR * hitR) {
      killPlayer(world, dh.x, dh.y);
      return;
    }
  }

  // Coins & -1 mercy stars
  for (const c of level.coins) {
    if (c.collected) continue;
    const dx = p.x + p.w / 2 - c.x;
    const dy = p.y + p.h / 2 - c.y;
    const hitR = c.r + 16;
    if (dx * dx + dy * dy <= hitR * hitR) {
      collectCoin(world, c);
    }
  }

  // Ordered Checkpoint banners (1 easy / 2 normal / 3 max)
  const dCps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
  for (let i = 0; i < dCps.length; i++) {
    const cp = dCps[i];
    if (!cp.activated && p.y + p.h <= cp.y + 8) {
      cp.activated = true;
      if (i > world.activeCheckpointIndex) {
        world.activeCheckpointIndex = i;
      }
      world.checkpointReached = true;
      world.events.push({ type: 'checkpoint', x: cp.x, y: cp.y });
      spawnBurst(world.particles, p.x + p.w / 2, p.y + p.h / 2, 14, '#0284c7', 160, 120, 5);
      const label = dCps.length > 1 ? `Checkpoint ${i + 1}/${dCps.length} !` : 'Checkpoint !';
      world.floatingTexts.push({
        x: level.shaftWidth / 2,
        y: cp.y - 30,
        text: label,
        color: '#38bdf8',
        life: 1.4,
        maxLife: 1.4,
      });
    }
  }

  // Summit terrace victory check!
  if (p.y + p.h <= level.goal.y + 6) {
    p.y = level.goal.y - p.h;
    p.vy = 0;
    p.grounded = true;
    level.goal.reached = true;
    world.mode = 'victory';
    if (world.bestTime === null || world.elapsedTime < world.bestTime) {
      world.bestTime = world.elapsedTime;
    }
    world.events.push({ type: 'victory', x: level.goal.x, y: level.goal.y - 60 });
    spawnBurst(world.particles, p.x + p.w / 2, p.y, 24, '#facc15', 240, 220, 6);
    spawnBurst(world.particles, level.goal.x, level.goal.y - 80, 18, '#fb7185', 200, 220, 5);
    return;
  }

  // Upward-only Doodle Jump camera tracking
  const desiredCamY = Math.max(0, p.y - 290);
  if (desiredCamY < world.cameraY) {
    world.cameraY += (desiredCamY - world.cameraY) * Math.min(1, dt * 10);
  }

  // Falling below the bottom edge of the visible notebook kills the player!
  if (p.y > world.cameraY + 756) {
    killPlayer(world, Math.max(24, Math.min(level.shaftWidth - 24, p.x + p.w / 2)), world.cameraY + 690, 'doodleFall');
  }
}

/**
 * Resolves optional arcade player-vs-player collisions between the local player
 * and connected remote friends on the same level (head-stomp boost + playful bump).
 */
export function resolveRemotePlayerCollisions(
  world: WorldState,
  remotePlayers: RemotePlayerState[] | undefined,
  enabled: boolean
): number {
  if (!enabled || world.mode !== 'playing' || world.player.dead) return 0;
  if (!remotePlayers || remotePlayers.length === 0) return 0;

  const p = world.player;
  const level = world.level;
  let hits = 0;

  for (const rp of remotePlayers) {
    if (rp.levelIndex !== level.index || rp.dead || rp.finished) continue;

    if (!rectsOverlap(p.x, p.y, p.w, p.h, rp.x, rp.y, PLAYER_HITBOX_W, PLAYER_HITBOX_H)) {
      continue;
    }

    const overlapLeft = p.x + p.w - rp.x;
    const overlapRight = rp.x + PLAYER_HITBOX_W - p.x;
    const overlapTop = p.y + p.h - rp.y;
    const overlapBottom = rp.y + PLAYER_HITBOX_H - p.y;
    const minOverlapX = Math.min(overlapLeft, overlapRight);
    const minOverlapY = Math.min(overlapTop, overlapBottom);

    hits += 1;

    if (!level.freefall && minOverlapY <= minOverlapX && overlapTop < overlapBottom && p.vy >= -40) {
      // Head-stomp bounce off a friend!
      p.y = rp.y - p.h;
      p.vy = -445;
      p.grounded = false;
      p.jumpsRemaining = Math.max(p.jumpsRemaining, 1);
      p.squashX = 0.8;
      p.squashY = 1.24;
      spawnBurst(world.particles, p.x + p.w / 2, rp.y, 6, rp.color, 110, 260, 4);
    } else if (!level.freefall && minOverlapY < minOverlapX && overlapBottom <= overlapTop && p.vy < 0) {
      // Light bonk when jumping into a friend from underneath
      p.y = rp.y + PLAYER_HITBOX_H;
      p.vy = Math.max(p.vy, 60);
    } else {
      // Playful horizontal shoulder-bump (works cleanly in both platformer & free-fall!)
      const pushDir = p.x + p.w / 2 < rp.x + PLAYER_HITBOX_W / 2 ? -1 : 1;
      const pushDist = (pushDir < 0 ? overlapLeft : overlapRight) + 2;
      p.x += pushDir * pushDist;
      if (level.freefall || level.doodle) {
        p.x = Math.max(6, Math.min(level.shaftWidth - p.w - 6, p.x));
      } else {
        p.x = Math.max(0, Math.min(level.width - p.w, p.x));
      }
      const bumpSpeed = Math.max(Math.abs(p.vx) * 0.72, level.freefall ? 245 : 210);
      p.vx = pushDir * bumpSpeed;
      p.squashX = 1.22;
      p.squashY = 0.84;
      spawnBurst(
        world.particles,
        p.x + p.w / 2 - pushDir * (p.w / 2),
        p.y + p.h * 0.55,
        5,
        rp.color,
        120,
        220,
        4
      );
    }
  }

  return hits;
}

