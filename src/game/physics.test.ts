import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCoinPerk,
  createInitialWorld,
  findNearestTrackPoint,
  getHudSnapshot,
  killPlayer,
  resolveRemotePlayerCollisions,
  respawnPlayer,
  stepWorld,
} from './physics';
import { buildLevel, getCheckpointCountForDifficulty, getEffectiveSpeed } from './level';
import { createEmptyGamepadPrev, mapGamepadState, selectActiveGamepad } from './gamepad';
import {
  InterpolatedRemoteEntry,
  MAX_GUESTS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  advanceRemoteInterpolation,
  buildInviteUrl,
  canAcceptGuest,
  canTriggerAutoAdvance,
  generateRoomCode,
  isGitHubPagesHost,
  isMultiplayerAutoEnabled,
  normalizeRoomCode,
  parseRoomCodeFromUrl,
  peerIdFromCode,
  pickNextLevelIndex,
  upsertRemotePlayer,
} from './multiplayer';
import { LEVEL_COUNT } from './level';
import { MUSIC_TRACKS, getNextTrackIndex } from './music';
import {
  COIN_SHIELD_COST,
  COYOTE_TIME,
  DOODLE_BOUNCE_VY,
  DOODLE_SHAFT_WIDTH,
  DOODLE_SPRING_VY,
  FREEFALL_SHAFT_WIDTH,
  InputState,
  MAX_SHIELD_CHARGES,
  OUTFIT_COLORS,
  JUMP_BUFFER_TIME,
  PLAYER_VISUAL_H,
  PLAYER_VISUAL_W,
  RemotePlayerState,
  SHOP_PRICES,
  TILE_SIZE,
} from './types';

const idleInput = (): InputState => ({
  left: false,
  right: false,
  jumpHeld: false,
  jumpJustPressed: false,
});

function startWorld() {
  const w = createInitialWorld();
  w.mode = 'playing';
  // Settle player onto ground
  for (let i = 0; i < 15; i++) {
    stepWorld(w, idleInput(), 1 / 60, 1024);
  }
  return w;
}

test('spawn is safe indefinitely with zero input', () => {
  const w = startWorld();
  for (let i = 0; i < 180; i++) {
    stepWorld(w, idleInput(), 1 / 60, 1024);
  }
  assert.equal(w.player.dead, false);
  assert.equal(w.player.grounded, true);
  assert.equal(w.deaths, 0);
});

test('hitbox is smaller and more forgiving than visual sprite', () => {
  const w = startWorld();
  assert.ok(w.player.w < PLAYER_VISUAL_W);
  assert.ok(w.player.h < PLAYER_VISUAL_H);
});

test('coyote time permits jumping right after leaving a ledge', () => {
  const w = startWorld();
  // Move player off the ground artificially right after leaving ledge
  w.player.grounded = false;
  w.player.coyoteTimer = COYOTE_TIME;
  w.player.jumpsRemaining = 2;

  stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: true }, 1 / 60, 1024);
  assert.ok(w.player.vy < -400, 'Player should jump during coyote time');
  assert.equal(w.player.jumpsRemaining, 1, 'Coyote jump should consume first jump only');
});

test('double jump works in mid-air and resets upon landing', () => {
  const w = startWorld();
  // First jump
  stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: true }, 1 / 60, 1024);
  assert.equal(w.player.action, 'jump');
  assert.equal(w.player.jumpsRemaining, 1);

  // Wait a bit in air
  for (let i = 0; i < 8; i++) {
    stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: false }, 1 / 60, 1024);
  }

  // Double jump
  stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: true }, 1 / 60, 1024);
  assert.equal(w.player.action, 'doubleJump');
  assert.equal(w.player.jumpsRemaining, 0);

  // Land back on ground
  for (let i = 0; i < 90; i++) {
    stepWorld(w, idleInput(), 1 / 60, 1024);
  }
  assert.equal(w.player.grounded, true);
  assert.equal(w.player.jumpsRemaining, 2);
});

test('jump buffering triggers jump immediately on touching the ground', () => {
  const w = startWorld();
  w.player.grounded = false;
  w.player.y -= 10;
  w.player.vy = 200;
  w.player.jumpBufferTimer = JUMP_BUFFER_TIME;
  stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: true }, 1 / 60, 1024);
  // Advance a few frames until landing fires buffered jump
  let jumped = w.player.vy < 0;
  for (let i = 0; i < 10 && !jumped; i++) {
    stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: false }, 1 / 60, 1024);
    if (w.player.vy < -300) jumped = true;
  }
  assert.equal(jumped, true);
});

test('variable jump cut reduces upward velocity when button is released early', () => {
  const w = startWorld();
  stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: true }, 1 / 60, 1024);
  const vyWhileHeld = w.player.vy;
  stepWorld(w, { left: false, right: false, jumpHeld: false, jumpJustPressed: false }, 1 / 60, 1024);
  assert.ok(w.player.vy > vyWhileHeld * 0.65, 'Early release must cut upward momentum sharply');
});

test('abrupt reversal while running triggers turn-around skid animation', () => {
  const w = startWorld();
  for (let i = 0; i < 20; i++) {
    stepWorld(w, { left: false, right: true, jumpHeld: false, jumpJustPressed: false }, 1 / 60, 1024);
  }
  assert.ok(w.player.vx > 150);
  stepWorld(w, { left: true, right: false, jumpHeld: false, jumpJustPressed: false }, 1 / 60, 1024);
  assert.equal(w.player.facing, -1);
  assert.equal(w.player.action, 'turn');
});

test('campaign finale (level 10) contains every requested unfair trap category', () => {
  const w = createInitialWorld(null, 9);
  const kinds = new Set(w.level.tiles.map((t) => t.kind));
  assert.ok(kinds.has('invisible'), 'Must include invisible Kaizo blocks');
  assert.ok(kinds.has('crumble'), 'Must include crumbling floor tiles');
  assert.ok(w.level.spikes.some((s) => s.hidden && s.dir === 'up'), 'Must include hidden floor spikes');
  assert.ok(w.level.spikes.some((s) => s.hidden && s.dir === 'down'), 'Must include hidden ceiling spikes');
  assert.ok(w.level.coins.some((c) => c.kind === 'trap'), 'Must include fake trap coin');
  assert.ok(w.level.coins.some((c) => c.kind === 'mercy'), 'Must include -1 death mercy star');
  assert.ok(w.level.platforms.some((p) => p.dodgeOnJump), 'Must include last-second dodging platform');
  assert.ok(w.level.fallingBlocks.some((b) => b.x > w.level.goal.x - TILE_SIZE * 8), 'Must include final trap before goal');
});

test('instant respawn resets crumbling & hidden trap states cleanly', () => {
  const w = startWorld();
  const invis = w.level.tiles.find((t) => t.kind === 'invisible')!;
  const crumble = w.level.tiles.find((t) => t.kind === 'crumble')!;
  invis.revealed = true;
  invis.solid = true;
  crumble.crumbleState = 'gone';
  crumble.solid = false;

  respawnPlayer(w, true);
  assert.equal(invis.revealed, false);
  assert.equal(invis.solid, false);
  assert.equal(crumble.crumbleState, 'idle');
  assert.equal(crumble.solid, true);
});

test('mercy star allows displayed death count to go negative', () => {
  const w = startWorld();
  const mercy = w.level.coins.find((c) => c.kind === 'mercy')!;
  w.player.x = mercy.x - w.player.w / 2;
  w.player.y = mercy.y - w.player.h / 2;
  stepWorld(w, idleInput(), 1 / 60, 1024);
  const hud = getHudSnapshot(w);
  assert.equal(hud.displayDeaths, -1);
});

test('reaching goal flag triggers victory mode', () => {
  const w = startWorld();
  w.player.x = w.level.goal.x - w.player.w / 2;
  w.player.y = w.level.goal.y - w.player.h - 20;
  stepWorld(w, idleInput(), 1 / 60, 1024);
  assert.equal(w.mode, 'victory');
  assert.equal(getHudSnapshot(w).progressPct, 100);
});

test('standing demi-tour triggers turn animation even from rest', () => {
  const w = startWorld();
  assert.equal(w.player.facing, 1);
  assert.equal(w.player.vx, 0);
  stepWorld(w, { left: true, right: false, jumpHeld: false, jumpJustPressed: false }, 1 / 60, 1024);
  assert.equal(w.player.facing, -1);
  assert.equal(w.player.action, 'turn');
  assert.ok(w.player.skidTimer > 0 && w.player.skidMaxDuration > 0);
});

test('idle time accumulates while standing still and resets when moving', () => {
  const w = startWorld();
  const initialIdle = w.player.idleTime;
  for (let i = 0; i < 30; i++) {
    stepWorld(w, idleInput(), 1 / 60, 1024);
  }
  assert.ok(w.player.idleTime > initialIdle + 0.4);
  stepWorld(w, { left: false, right: true, jumpHeld: false, jumpJustPressed: false }, 1 / 60, 1024);
  assert.equal(w.player.idleTime, 0);
});

test('gamepad mapper applies stick deadzone and edge-triggers buttons', () => {
  const emptyBtns = (activeIdx: number[] = []) =>
    Array.from({ length: 16 }, (_, i) => ({ pressed: activeIdx.includes(i) }));

  // Small stick drift inside deadzone is ignored
  const drift = mapGamepadState({ axes: [0.12], buttons: emptyBtns() }, createEmptyGamepadPrev());
  assert.equal(drift.snapshot.left, false);
  assert.equal(drift.snapshot.right, false);

  // Pushing stick right + pressing A (0) fires jumpJustPressed once
  const first = mapGamepadState(
    { axes: [0.85], buttons: emptyBtns([0, 9]) },
    createEmptyGamepadPrev()
  );
  assert.equal(first.snapshot.connected, true);
  assert.equal(first.snapshot.right, true);
  assert.equal(first.snapshot.jumpHeld, true);
  assert.equal(first.snapshot.jumpJustPressed, true);
  assert.equal(first.snapshot.pauseJustPressed, true);

  // Holding A on next frame keeps jumpHeld true but clears jumpJustPressed
  const second = mapGamepadState({ axes: [0.85], buttons: emptyBtns([0, 9]) }, first.nextPrev);
  assert.equal(second.snapshot.jumpHeld, true);
  assert.equal(second.snapshot.jumpJustPressed, false);
  assert.equal(second.snapshot.pauseJustPressed, false);

  // Pressing B (1) fires instant respawn edge trigger
  const respawn = mapGamepadState({ axes: [0], buttons: emptyBtns([1]) }, second.nextPrev);
  assert.equal(respawn.snapshot.respawnJustPressed, true);
});

test('gamepad mapper supports D-Pad buttons[14]/[15], custom bindings, and multi-pad selection', () => {
  const emptyBtns = (activeIdx: number[] = []) =>
    Array.from({ length: 16 }, (_, i) => ({ pressed: activeIdx.includes(i) }));

  // D-Pad Left (14) & Right (15)
  const dpadLeft = mapGamepadState({ axes: [0], buttons: emptyBtns([14]) }, createEmptyGamepadPrev());
  assert.equal(dpadLeft.snapshot.left, true);
  assert.equal(dpadLeft.snapshot.right, false);

  const dpadRight = mapGamepadState({ axes: [0], buttons: emptyBtns([15]) }, createEmptyGamepadPrev());
  assert.equal(dpadRight.snapshot.right, true);
  assert.equal(dpadRight.snapshot.left, false);

  // Custom remapped jump button (e.g. button 7 = R2)
  const customJump = mapGamepadState(
    { axes: [0], buttons: emptyBtns([7]) },
    createEmptyGamepadPrev(),
    { jump: [7], respawn: [6], pause: [9], leftBtn: [14], rightBtn: [15] }
  );
  assert.equal(customJump.snapshot.jumpJustPressed, true);

  // Multi-pad: skips idle ghost HID device at index 0 and selects active pad at index 1
  const ghostPad = { index: 0, axes: [0], buttons: emptyBtns(), id: 'Ghost HID' };
  const realPad = { index: 1, axes: [0], buttons: emptyBtns([0]), id: 'Xbox Controller' };
  const picked = selectActiveGamepad([ghostPad, realPad], 0);
  assert.equal(picked?.index, 1);
  assert.equal(picked?.id, 'Xbox Controller');
});

test('all 20 levels build cleanly, keep spawn safe, and place a goal flag past spawn', () => {
  for (let i = 0; i < 20; i++) {
    const w = createInitialWorld(null, i);
    w.mode = 'playing';
    assert.equal(w.level.index, i);
    assert.ok(w.level.goal.x > w.level.spawnX + TILE_SIZE * 20, `Level ${i + 1} goal must be ahead`);
    assert.ok(
      w.level.tiles.some((t) => t.kind === 'crumble') ||
        w.level.spikes.length > 0 ||
        w.level.fallingBlocks.length > 0,
      `Level ${i + 1} must contain traps`
    );
    if (i < 10) {
      assert.equal(w.level.underground, false, `Level ${i + 1} should be surface`);
      assert.equal(w.level.scrollSpeed, 0, `Level ${i + 1} should have no forced scroll`);
    } else {
      assert.equal(w.level.underground, true, `Level ${i + 1} should be underground`);
      assert.ok(w.level.scrollSpeed > 0, `Level ${i + 1} should have forced auto-scroll`);
    }
    // Survive first 1.5s with zero input
    for (let f = 0; f < 90; f++) {
      stepWorld(w, idleInput(), 1 / 60, 1024);
    }
    assert.equal(w.player.dead, false, `Level ${i + 1} spawn must be safe without input`);
  }
});

test('underground finale (level 20) contains every trap category and more traps than level 1', () => {
  const lvl1 = createInitialWorld(null, 0).level;
  const lvl20 = createInitialWorld(null, 19).level;
  const kinds20 = new Set(lvl20.tiles.map((t) => t.kind));
  assert.ok(kinds20.has('invisible'));
  assert.ok(kinds20.has('crumble'));
  assert.ok(lvl20.spikes.some((s) => s.hidden && s.dir === 'up'));
  assert.ok(lvl20.spikes.some((s) => s.hidden && s.dir === 'down'));
  assert.ok(lvl20.coins.some((c) => c.kind === 'trap'));
  assert.ok(lvl20.platforms.some((p) => p.dodgeOnJump));
  assert.ok(lvl20.fallingBlocks.length > lvl1.fallingBlocks.length);
  assert.ok(lvl20.spikes.length > lvl1.spikes.length);
});

test('underground auto-scroll wall advances after grace time, kills caught player, and resets on respawn', () => {
  const w = createInitialWorld(null, 10); // Level 11 (64 px/s)
  w.mode = 'playing';
  const startChase = w.chaseX;
  assert.ok(w.scrollGraceTimer > 0);
  assert.ok(startChase < w.player.x);

  // During grace window chaseX does not advance
  for (let i = 0; i < 30; i++) {
    stepWorld(w, idleInput(), 1 / 60, 1024);
  }
  assert.equal(w.chaseX, startChase);

  // Wait long enough with zero input for wall to creep forward and catch player
  let died = false;
  for (let i = 0; i < 600; i++) {
    stepWorld(w, idleInput(), 1 / 60, 1024);
    if (w.player.dead) {
      died = true;
      break;
    }
  }
  assert.equal(died, true, 'Standing still in underground level must be caught by auto-scroll');
  assert.ok(w.deaths >= 1);

  // Checkpoint respawn resets chaseX safely behind checkpoint + grace timer
  w.checkpointReached = true;
  respawnPlayer(w, true);
  assert.ok(w.chaseX < w.level.checkpoint.x - 100);
  assert.ok(w.scrollGraceTimer > 0);
  assert.equal(w.player.dead, false);
});

test('doubled level lengths and strictly increasing harder underground scroll speeds (76..142)', () => {
  const lvl1 = createInitialWorld(null, 0).level;
  const lvl10 = createInitialWorld(null, 9).level;
  const lvl20 = createInitialWorld(null, 19).level;
  assert.ok(lvl1.goal.x / TILE_SIZE >= 90, `Level 1 should be doubled (>=90 tiles), got ${lvl1.goal.x / TILE_SIZE}`);
  assert.ok(lvl10.goal.x / TILE_SIZE >= 200, `Level 10 should be doubled (>=200 tiles), got ${lvl10.goal.x / TILE_SIZE}`);
  assert.ok(lvl20.goal.x / TILE_SIZE >= 240, `Level 20 should be doubled (>=240 tiles), got ${lvl20.goal.x / TILE_SIZE}`);

  let prevSpeed = 0;
  for (let i = 10; i < 20; i++) {
    const lvl = createInitialWorld(null, i).level;
    assert.ok(lvl.scrollSpeed > prevSpeed, `Level ${i + 1} scrollSpeed must increase`);
    prevSpeed = lvl.scrollSpeed;
  }
  assert.equal(createInitialWorld(null, 10).level.scrollSpeed, 76);
  assert.equal(lvl20.scrollSpeed, 142);
});

test('multiplayer room code, GitHub Pages detection, invite URL, and max-guest helpers', () => {
  // generateRoomCode produces unambiguous 6-char codes
  const code = generateRoomCode(() => 0.5);
  assert.equal(code.length, ROOM_CODE_LENGTH);
  for (const ch of code) {
    assert.ok(ROOM_CODE_ALPHABET.includes(ch));
  }
  assert.equal(normalizeRoomCode('ab-23 cd!!9'), 'AB23CD');
  assert.equal(peerIdFromCode('ab23cd'), 'rage-elrik-rage-room-AB23CD');

  // GitHub Pages auto-activation detection
  assert.equal(isGitHubPagesHost('elrik.github.io'), true);
  assert.equal(isGitHubPagesHost('localhost'), false);
  assert.equal(isMultiplayerAutoEnabled('elrik.github.io', ''), true);
  assert.equal(isMultiplayerAutoEnabled('localhost', '?room=AB23CD'), true);
  assert.equal(isMultiplayerAutoEnabled('localhost', '?mp=1'), true);
  assert.equal(isMultiplayerAutoEnabled('localhost', ''), false);

  // Invite URL builder & parser (query & hash)
  const url = buildInviteUrl('https://elrik.github.io', '/rage-elrik/', 'ab23cd');
  assert.equal(url, 'https://elrik.github.io/rage-elrik/?room=AB23CD');
  assert.equal(parseRoomCodeFromUrl('?room=ab23cd'), 'AB23CD');
  assert.equal(parseRoomCodeFromUrl('', '#/play?room=XY9K72'), 'XY9K72');
  assert.equal(parseRoomCodeFromUrl('?room=12'), null);

  // Max 4 guests (5 players total including host)
  assert.equal(canAcceptGuest(0), true);
  assert.equal(canAcceptGuest(MAX_GUESTS - 1), true);
  assert.equal(canAcceptGuest(MAX_GUESTS), false);

  // Idempotent upsertRemotePlayer
  const map = new Map<string, RemotePlayerState>();
  const base: RemotePlayerState = {
    id: 'peer-1',
    name: 'Ami',
    color: '#34d399',
    x: 100,
    y: 200,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    action: 'run',
    animTime: 0,
    idleTime: 0,
    runDist: 0,
    skidTimer: 0,
    skidMaxDuration: 0.14,
    dead: false,
    deathRot: 0,
    deaths: 0,
    progressPct: 10,
    levelIndex: 0,
    finished: false,
    finishTime: null,
    lastUpdated: 0,
  };
  upsertRemotePlayer(map, base, 1000);
  assert.equal(map.size, 1);
  assert.equal(map.get('peer-1')?.lastUpdated, 1000);
  upsertRemotePlayer(map, { ...base, x: 250, progressPct: 25 }, 1100);
  assert.equal(map.size, 1);
  assert.equal(map.get('peer-1')?.x, 250);
  assert.equal(map.get('peer-1')?.lastUpdated, 1100);
});

test('all 20 levels feature real verticality (>=4 rows range) and keep elevated flags inside screen', () => {
  for (let i = 0; i < 20; i++) {
    const w = createInitialWorld(null, i);
    const surfaceTiles = w.level.tiles.filter(
      (t) => t.kind === 'grass' || t.kind === 'stone' || t.kind === 'crumble'
    );
    const rows = surfaceTiles.map((t) => t.y / TILE_SIZE);
    const minRow = Math.min(...rows);
    const maxRow = Math.max(...rows);
    const spanRows = maxRow - minRow;
    assert.ok(
      spanRows >= 4,
      `Level ${i + 1} should have real vertical range (>=4 rows), got ${spanRows} (min=${minRow}, max=${maxRow})`
    );
    assert.ok(
      w.level.goal.y - w.level.goal.poleHeight >= 20,
      `Level ${i + 1} goal pole clips above screen top (y=${w.level.goal.y}, pole=${w.level.goal.poleHeight})`
    );
    assert.ok(
      w.level.checkpoint.y >= 5 * TILE_SIZE && w.level.checkpoint.y <= 14 * TILE_SIZE,
      `Level ${i + 1} checkpoint Y out of bounds: ${w.level.checkpoint.y}`
    );
    // Verify spawn lands solidly on ground regardless of startRow
    w.mode = 'playing';
    for (let f = 0; f < 15; f++) {
      stepWorld(w, idleInput(), 1 / 60, 1024);
    }
    assert.equal(w.player.dead, false, `Level ${i + 1} spawn must not die`);
    assert.equal(w.player.grounded, true, `Level ${i + 1} spawn must stand on solid terrain`);
  }
});

test('music playlist includes all 3 relative MP3 tracks and loops 0 -> 1 -> 2 -> 0', () => {
  assert.equal(MUSIC_TRACKS.length, 3);
  for (const track of MUSIC_TRACKS) {
    assert.ok(track.src.startsWith('./assets/aistudio/'), `Expected relative path: ${track.src}`);
    assert.ok(track.src.endsWith('.mp3'), `Expected .mp3 extension: ${track.src}`);
    assert.ok(track.title.length > 0);
  }
  assert.equal(getNextTrackIndex(0, 3), 1);
  assert.equal(getNextTrackIndex(1, 3), 2);
  assert.equal(getNextTrackIndex(2, 3), 0);
  assert.equal(getNextTrackIndex(0, 0), 0);
});

test('all 10 World 3 free-fall levels (21–30) escalate fall speed, contain spike blocks, and keep drop start safe', () => {
  assert.equal(LEVEL_COUNT, 50);
  let prevFall = 0;
  for (let i = 20; i < 30; i++) {
    const w = createInitialWorld(null, i);
    w.mode = 'playing';
    assert.equal(w.level.freefall, true, `Level ${i + 1} must be freefall`);
    assert.equal(w.level.underground, false, `Level ${i + 1} must not be underground`);
    assert.equal(w.level.shaftWidth, FREEFALL_SHAFT_WIDTH);
    assert.ok(w.level.fallSpeed > prevFall, `Level ${i + 1} fallSpeed must strictly increase`);
    prevFall = w.level.fallSpeed;
    assert.ok(w.level.spikeBlocks.length >= 15, `Level ${i + 1} must contain ample spike blocks`);
    assert.ok(w.level.goal.y > w.level.checkpoint.y + 800, `Level ${i + 1} goal must sit well below checkpoint`);

    // Must survive at least 2.0s of free-fall with zero input
    for (let f = 0; f < 120; f++) {
      stepWorld(w, idleInput(), 1 / 60, 1024);
    }
    assert.equal(w.player.dead, false, `Level ${i + 1} free-fall start must survive 2s without input`);
    assert.ok(w.player.y > w.level.spawnY + 300, `Level ${i + 1} player must be actively falling`);
    assert.ok(w.cameraY > 0, `Level ${i + 1} vertical camera must follow descent`);
  }
});

test('free-fall mode kills player immediately upon touching any spike block', () => {
  const w = createInitialWorld(null, 20);
  w.mode = 'playing';
  const sb = w.level.spikeBlocks[0];
  w.player.x = sb.x + sb.w / 2 - w.player.w / 2;
  w.player.y = sb.y + sb.h / 2 - w.player.h / 2;
  stepWorld(w, idleInput(), 1 / 60, 1024);
  assert.equal(w.player.dead, true, 'Touching a spike block must kill the player immediately');
  assert.equal(w.deaths, 1);
});

test('free-fall supports horizontal shaft clamping, air-brake slowing, and dive speed boost', () => {
  const base = createInitialWorld(null, 20);
  const braked = createInitialWorld(null, 20);
  const dived = createInitialWorld(null, 20);
  base.mode = braked.mode = dived.mode = 'playing';

  for (let i = 0; i < 45; i++) {
    stepWorld(base, idleInput(), 1 / 60, 1024);
    stepWorld(braked, { left: false, right: false, jumpHeld: true, jumpJustPressed: false }, 1 / 60, 1024);
    stepWorld(dived, { left: false, right: false, jumpHeld: false, jumpJustPressed: false, down: true }, 1 / 60, 1024);
  }
  assert.ok(braked.player.y < base.player.y - 40, 'Air-brake must slow vertical fall');
  assert.ok(dived.player.y > base.player.y + 40, 'Dive must accelerate vertical fall');

  // Clamp cleanly against left shaft wall
  for (let i = 0; i < 120; i++) {
    stepWorld(base, { left: true, right: false, jumpHeld: false, jumpJustPressed: false }, 1 / 60, 1024);
  }
  assert.ok(base.player.x >= 6 && base.player.x <= 12);
});

test('free-fall checkpoint respawn stays safe and reaching bottom floor triggers victory', () => {
  const w = createInitialWorld(null, 20);
  w.mode = 'playing';
  w.player.y = w.level.checkpoint.y - w.player.h + 10;
  stepWorld(w, idleInput(), 1 / 60, 1024);
  assert.equal(w.checkpointReached, true);

  respawnPlayer(w, true);
  assert.equal(w.player.dead, false);
  for (let f = 0; f < 45; f++) {
    stepWorld(w, idleInput(), 1 / 60, 1024);
  }
  assert.equal(w.player.dead, false, 'Mid-shaft checkpoint respawn must remain safe');

  // Reaching bottom arrival floor triggers victory & 100% progress
  w.player.y = w.level.goal.y - w.player.h + 4;
  stepWorld(w, idleInput(), 1 / 60, 1024);
  assert.equal(w.mode, 'victory');
  assert.equal(getHudSnapshot(w).progressPct, 100);
});

test('all 10 World 3 free-fall levels have compact spike blocks and guaranteed passable gaps', () => {
  for (let i = 20; i < 30; i++) {
    const level = buildLevel(i, 'max');
    const shaftW = level.shaftWidth;
    const minPassableGap = 3.4 * 48; // 163.2px (player hitbox is only 24px!)

    // Every individual block must stay compact (no giant wall slabs)
    for (const sb of level.spikeBlocks) {
      assert.ok(
        sb.w <= 3.1 * 48 + 0.1,
        `Level ${i + 1} block too wide: ${sb.w}px`
      );
      assert.ok(
        sb.h <= 48 + 0.1,
        `Level ${i + 1} block too tall: ${sb.h}px`
      );
      // Troll slide must never seal the whole shaft
      if (sb.trollShiftX !== undefined) {
        const finalX = Math.max(0, Math.min(shaftW - sb.w, sb.origX + sb.trollShiftX));
        const leftFree = finalX;
        const rightFree = shaftW - (finalX + sb.w);
        assert.ok(
          Math.max(leftFree, rightFree) >= minPassableGap,
          `Level ${i + 1} troll block leaves too little space`
        );
      }
    }

    // Check every row at worst-case horizontal expansion (pinch gates fully inward!)
    const rows = new Map<number, typeof level.spikeBlocks>();
    for (const sb of level.spikeBlocks) {
      const key = Math.round(sb.origY / 24);
      const list = rows.get(key) ?? [];
      list.push(sb);
      rows.set(key, list);
    }

    for (const [key, blocks] of rows.entries()) {
      // Sample worst-case pinch instant (t across full cycle)
      let worstMaxGap = shaftW;
      const samples = blocks.some((b) => b.moveAmpX !== 0) ? 24 : 1;
      for (let s = 0; s < samples; s++) {
        const phase = (s / samples) * Math.PI * 2;
        const intervals: [number, number][] = blocks.map((b) => {
          const offset = b.moveAmpX ? Math.sin(phase + b.movePhase) * b.moveAmpX : 0;
          const x = Math.max(0, Math.min(shaftW - b.w, b.origX + offset));
          return [x, x + b.w];
        });
        intervals.sort((a, b) => a[0] - b[0]);
        let cursor = 0;
        let maxGap = 0;
        for (const [a, b] of intervals) {
          if (a - cursor > maxGap) maxGap = a - cursor;
          if (b > cursor) cursor = b;
        }
        if (shaftW - cursor > maxGap) maxGap = shaftW - cursor;
        if (maxGap < worstMaxGap) worstMaxGap = maxGap;
      }
      assert.ok(
        worstMaxGap >= minPassableGap,
        `Level ${i + 1} row ${key} worst-case gap ${worstMaxGap.toFixed(1)}px < ${minPassableGap}px`
      );
    }
  }
});

test('difficulty system keeps max untouched and scales traps/speeds down for normal and easy', () => {
  // World 1 (Surface)
  const w1Max = buildLevel(0, 'max');
  const w1Norm = buildLevel(0, 'normal');
  const w1Easy = buildLevel(0, 'easy');
  const countSurfaceTraps = (l: typeof w1Max) =>
    l.spikes.length +
    l.fallingBlocks.length +
    l.tiles.filter((t) => t.kind === 'crumble' || t.kind === 'invisible').length;

  assert.ok(countSurfaceTraps(w1Easy) < countSurfaceTraps(w1Norm), 'World 1 easy < normal traps');
  assert.ok(countSurfaceTraps(w1Norm) < countSurfaceTraps(w1Max), 'World 1 normal < max traps');

  // Ensure no dangling trap coins when falling blocks are thinned
  for (const lvl of [w1Norm, w1Easy]) {
    const reqCoins = new Set(lvl.fallingBlocks.map((b) => b.requireCoinId).filter((x) => x !== undefined));
    for (const c of lvl.coins) {
      if (c.kind === 'trap') {
        assert.ok(reqCoins.has(c.id), `Trap coin ${c.id} has no matching falling block`);
      }
    }
  }

  // World 2 (Underground auto-scroll)
  const w2Max = buildLevel(19, 'max');
  const w2Norm = buildLevel(19, 'normal');
  const w2Easy = buildLevel(19, 'easy');
  assert.equal(w2Max.scrollSpeed, getEffectiveSpeed(w2Max.scrollSpeed, 'max', 'scroll'));
  assert.ok(w2Easy.scrollSpeed < w2Norm.scrollSpeed && w2Norm.scrollSpeed < w2Max.scrollSpeed);
  assert.ok(w2Easy.spikes.length < w2Norm.spikes.length && w2Norm.spikes.length < w2Max.spikes.length);

  // World 3 (Free-fall)
  const w3Max = buildLevel(29, 'max');
  const w3Norm = buildLevel(29, 'normal');
  const w3Easy = buildLevel(29, 'easy');
  assert.ok(w3Easy.fallSpeed < w3Norm.fallSpeed && w3Norm.fallSpeed < w3Max.fallSpeed);
  assert.ok(
    w3Easy.spikeBlocks.length < w3Norm.spikeBlocks.length &&
      w3Norm.spikeBlocks.length < w3Max.spikeBlocks.length,
    'World 3 block counts must strictly decrease: easy < normal < max'
  );
  assert.equal(
    w3Easy.spikeBlocks.filter((sb) => sb.trollShiftX !== undefined).length,
    0,
    'Easy mode must disable surprise troll slides in World 3'
  );

  // Default world state uses 'max'
  const defaultWorld = createInitialWorld(null, 29);
  assert.equal(defaultWorld.difficulty, 'max');
  assert.equal(getHudSnapshot(defaultWorld).difficulty, 'max');
  assert.equal(defaultWorld.level.spikeBlocks.length, w3Max.spikeBlocks.length);
});

function makeRemoteFriend(overrides: Partial<RemotePlayerState> = {}): RemotePlayerState {
  return {
    id: 'friend-1',
    name: 'Ami',
    color: '#34d399',
    tintHex: '#34d399',
    seq: 1,
    x: 100,
    y: 500,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: true,
    action: 'run',
    animTime: 0,
    idleTime: 0,
    runDist: 0,
    skidTimer: 0,
    skidMaxDuration: 0.34,
    dead: false,
    deathRot: 0,
    deaths: 0,
    progressPct: 10,
    levelIndex: 0,
    finished: false,
    finishTime: null,
    lastUpdated: 1000,
    ...overrides,
  };
}

test('multiplayer discards stale out-of-order seq packets and smoothly interpolates movement', () => {
  const remoteMap = new Map<string, RemotePlayerState>();
  const interpMap = new Map<string, InterpolatedRemoteEntry>();

  upsertRemotePlayer(remoteMap, makeRemoteFriend({ seq: 10, x: 200, vx: 120 }), 1000);
  // Stale packet with seq 9 must be discarded!
  upsertRemotePlayer(remoteMap, makeRemoteFriend({ seq: 9, x: 80, vx: 0 }), 1010);
  assert.equal(remoteMap.get('friend-1')?.x, 200);
  assert.equal(remoteMap.get('friend-1')?.seq, 10);

  // Initial snap
  advanceRemoteInterpolation(interpMap, remoteMap, 'local', 1 / 60, 1000);
  assert.equal(interpMap.get('friend-1')?.renderX, 200);

  // Newer packet slightly ahead -> should smoothly blend, not teleport all at once
  upsertRemotePlayer(remoteMap, makeRemoteFriend({ seq: 11, x: 240, vx: 120 }), 1033);
  advanceRemoteInterpolation(interpMap, remoteMap, 'local', 1 / 60, 1033);
  const midX = interpMap.get('friend-1')?.renderX ?? 0;
  assert.ok(midX > 200 && midX < 240, `Expected smooth glide between 200 and 240, got ${midX}`);

  // Huge respawn jump (> 180px) must snap immediately
  upsertRemotePlayer(remoteMap, makeRemoteFriend({ seq: 12, x: 600, vx: 0 }), 1066);
  advanceRemoteInterpolation(interpMap, remoteMap, 'local', 1 / 60, 1066);
  assert.equal(interpMap.get('friend-1')?.renderX, 600);
});

test('multiplayer collisions toggle supports ghost pass-through, head bounce, and side bump', () => {
  // Ghost mode (disabled) produces zero hits and zero displacement
  const wGhost = createInitialWorld(null, 0);
  wGhost.mode = 'playing';
  const startX = wGhost.player.x;
  const friendOnSameSpot = makeRemoteFriend({ x: startX, y: wGhost.player.y, levelIndex: 0 });
  assert.equal(resolveRemotePlayerCollisions(wGhost, [friendOnSameSpot], false), 0);
  assert.equal(wGhost.player.x, startX);

  // Side bump in platformer (enabled)
  const wBump = createInitialWorld(null, 0);
  wBump.mode = 'playing';
  const friendRight = makeRemoteFriend({
    x: wBump.player.x + 12,
    y: wBump.player.y,
    levelIndex: 0,
  });
  const bumpHits = resolveRemotePlayerCollisions(wBump, [friendRight], true);
  assert.equal(bumpHits, 1);
  assert.ok(wBump.player.vx < -100, 'Side collision must push local player left');

  // Head-stomp bounce off a friend
  const wStomp = createInitialWorld(null, 0);
  wStomp.mode = 'playing';
  wStomp.player.vy = 180;
  const friendBelow = makeRemoteFriend({
    x: wStomp.player.x,
    y: wStomp.player.y + wStomp.player.h - 6,
    levelIndex: 0,
  });
  assert.equal(resolveRemotePlayerCollisions(wStomp, [friendBelow], true), 1);
  assert.ok(wStomp.player.vy < -300, 'Head stomp must bounce local player upward');

  // Dead or different-level friends never collide
  assert.equal(
    resolveRemotePlayerCollisions(wBump, [makeRemoteFriend({ x: wBump.player.x, y: wBump.player.y, dead: true })], true),
    0
  );
  assert.equal(
    resolveRemotePlayerCollisions(wBump, [makeRemoteFriend({ x: wBump.player.x, y: wBump.player.y, levelIndex: 2 })], true),
    0
  );
});

test('outfit color palette contains classic untouched preset plus distinct tints', () => {
  assert.ok(OUTFIT_COLORS.length >= 6);
  const classic = OUTFIT_COLORS.find((c) => c.id === 'classic');
  assert.ok(classic && classic.tintHex === null);
  const tintedIds = new Set(OUTFIT_COLORS.filter((c) => c.tintHex !== null).map((c) => c.id));
  assert.ok(tintedIds.size >= 5);
});

test('checkpoints scale by difficulty across all 4 worlds (1 easy, 2 normal, 3 max) and respawn sequentially', () => {
  assert.equal(getCheckpointCountForDifficulty('easy'), 1);
  assert.equal(getCheckpointCountForDifficulty('normal'), 2);
  assert.equal(getCheckpointCountForDifficulty('max'), 3);

  const sampleIndices = [0, 10, 20, 30, 39, 40, 49];
  for (const idx of sampleIndices) {
    for (const diff of ['easy', 'normal', 'max'] as const) {
      const lvl = buildLevel(idx, diff);
      const expected = getCheckpointCountForDifficulty(diff);
      assert.equal(
        lvl.checkpoints.length,
        expected,
        `Level ${idx + 1} (${diff}) expected ${expected} checkpoints, got ${lvl.checkpoints.length}`
      );
      if (lvl.micro) {
        for (let c = 1; c < lvl.microCheckpointSegs.length; c++) {
          assert.ok(
            lvl.microCheckpointSegs[c] > lvl.microCheckpointSegs[c - 1],
            `Micro level ${idx + 1} (${diff}) checkpoints must progress sequentially along track`
          );
        }
      } else if (lvl.freefall) {
        for (let c = 1; c < lvl.checkpoints.length; c++) {
          assert.ok(
            lvl.checkpoints[c].y > lvl.checkpoints[c - 1].y,
            `Freefall level ${idx + 1} (${diff}) checkpoints must increase in Y`
          );
        }
      } else if (lvl.doodle) {
        for (let c = 1; c < lvl.checkpoints.length; c++) {
          assert.ok(
            lvl.checkpoints[c].y < lvl.checkpoints[c - 1].y,
            `Doodle level ${idx + 1} (${diff}) checkpoints must ascend (decrease in Y)`
          );
        }
      } else {
        for (let c = 1; c < lvl.checkpoints.length; c++) {
          assert.ok(
            lvl.checkpoints[c].x > lvl.checkpoints[c - 1].x,
            `Horizontal level ${idx + 1} (${diff}) checkpoints must increase in X`
          );
        }
      }
    }
  }

  // Test sequential activation & HUD counter in max (3 cp)
  const wMax = createInitialWorld(null, 0, 'max');
  wMax.mode = 'playing';
  const snap = getHudSnapshot(wMax);
  assert.equal(snap.checkpointsTotal, 3);
  assert.equal(snap.checkpointsActivated, 0);

  const [cp0, cp1] = wMax.level.checkpoints;
  wMax.player.x = cp0.x - wMax.player.w / 2;
  wMax.player.y = cp0.y - wMax.player.h;
  stepWorld(wMax, idleInput(), 1 / 60, 1024);
  assert.equal(wMax.activeCheckpointIndex, 0);
  assert.equal(getHudSnapshot(wMax).checkpointsActivated, 1);

  wMax.player.x = cp1.x - wMax.player.w / 2;
  wMax.player.y = cp1.y - wMax.player.h;
  stepWorld(wMax, idleInput(), 1 / 60, 1024);
  assert.equal(wMax.activeCheckpointIndex, 1);
  assert.equal(getHudSnapshot(wMax).checkpointsActivated, 2);

  respawnPlayer(wMax, true);
  assert.ok(Math.abs(wMax.player.x - cp1.x) < 40, 'Respawn must use the furthest reached checkpoint (cp1)');
  assert.ok(Math.abs(wMax.player.y - (cp1.y - wMax.player.h)) < 40);

  // Full restart resets checkpoints
  respawnPlayer(wMax, false);
  assert.equal(wMax.activeCheckpointIndex, -1);
  assert.equal(getHudSnapshot(wMax).checkpointsActivated, 0);
});

test('all 10 World 4 Doodle Jump levels (31–40) are reachable, safe at spawn, and ascend to the summit', () => {
  for (let i = 30; i < 40; i++) {
    const w = createInitialWorld(null, i, 'max');
    w.mode = 'playing';
    assert.equal(w.level.doodle, true, `Level ${i + 1} must be doodle mode`);
    assert.equal(w.level.freefall, false);
    assert.equal(w.level.underground, false);
    assert.equal(w.level.shaftWidth, DOODLE_SHAFT_WIDTH);
    assert.ok(w.level.doodlePlatforms.length >= 25, `Level ${i + 1} must contain enough doodle pads`);
    assert.ok(w.level.goal.y < w.level.spawnY - 2000, `Level ${i + 1} summit must be far above spawn`);
    assert.ok(
      w.level.doodlePlatforms.some((p) => p.kind === 'spring' || p.kind === 'trampoline'),
      `Level ${i + 1} must have jump boost pads`
    );

    // Every level's safe solid path (non-breakable, non-spike) must have vertical gaps <= 130px (< 156px bounce apex)
    const safeYs = w.level.doodlePlatforms
      .filter((p) => p.kind !== 'breakable' && p.kind !== 'spike')
      .map((p) => p.origY)
      .sort((a, b) => b - a);
    safeYs.unshift(w.level.spawnY + 40);
    safeYs.push(w.level.goal.y);
    for (let k = 1; k < safeYs.length; k++) {
      const dy = safeYs[k - 1] - safeYs[k];
      assert.ok(
        dy <= 130,
        `Level ${i + 1} has an unreachable vertical gap of ${dy.toFixed(1)}px`
      );
    }

    // Must survive 3 seconds of idle auto-bouncing on bottom safety floor
    for (let f = 0; f < 180; f++) {
      stepWorld(w, idleInput(), 1 / 60, 1024);
    }
    assert.equal(w.player.dead, false, `Level ${i + 1} spawn must stay safe while idle bouncing`);

    // Reaching the summit terrace triggers victory & 100% progress
    w.player.x = w.level.goal.x - w.player.w / 2;
    w.player.y = w.level.goal.y - w.player.h - 2;
    w.player.vy = 20;
    stepWorld(w, idleInput(), 1 / 60, 1024);
    assert.equal(w.mode, 'victory', `Level ${i + 1} summit must trigger victory`);
    assert.equal(getHudSnapshot(w).progressPct, 100);
    assert.equal(getHudSnapshot(w).isDoodle, true);
  }
});

test('Doodle Jump mechanics: spring boost, breakable cardboard, vanish pad, spike pad, hazard, wrap-around, and fall death', () => {
  const makeDoodle = () => {
    const w = createInitialWorld(null, 30, 'max');
    w.mode = 'playing';
    w.level.doodleHazards = [];
    return w;
  };

  // Spring super-bounce
  const wSpring = makeDoodle();
  const springPad = {
    id: 9001,
    x: 200,
    y: wSpring.player.y + wSpring.player.h + 4,
    w: 96,
    h: 18,
    origX: 200,
    origY: wSpring.player.y + wSpring.player.h + 4,
    kind: 'spring' as const,
    moveAmpX: 0,
    moveSpeed: 0,
    movePhase: 0,
    broken: false,
    breakTimer: 0,
    fallVy: 0,
    vanished: false,
    springAnim: 0,
  };
  wSpring.level.doodlePlatforms = [springPad];
  wSpring.player.x = 220;
  wSpring.player.vy = 260;
  stepWorld(wSpring, idleInput(), 1 / 60, 1024);
  assert.ok(wSpring.player.vy <= DOODLE_SPRING_VY + 40, `Expected super spring bounce, got ${wSpring.player.vy}`);
  assert.ok(springPad.springAnim > 0);

  // Breakable cardboard collapses without bouncing upward
  const wBreak = makeDoodle();
  const brkPad = { ...springPad, id: 9002, kind: 'breakable' as const };
  wBreak.level.doodlePlatforms = [brkPad];
  wBreak.player.x = 220;
  wBreak.player.vy = 260;
  stepWorld(wBreak, idleInput(), 1 / 60, 1024);
  assert.equal(brkPad.broken, true);
  assert.ok(wBreak.player.vy > 0, 'Breakable cardboard must not bounce the player up');

  // Vanish pad bounces once and then disappears
  const wVanish = makeDoodle();
  const vanPad = { ...springPad, id: 9003, kind: 'vanish' as const };
  wVanish.level.doodlePlatforms = [vanPad];
  wVanish.player.x = 220;
  wVanish.player.vy = 260;
  stepWorld(wVanish, idleInput(), 1 / 60, 1024);
  assert.equal(vanPad.vanished, true);
  assert.ok(wVanish.player.vy <= DOODLE_BOUNCE_VY + 40);

  // Spike pad kills player on landing
  const wSpike = makeDoodle();
  const spkPad = { ...springPad, id: 9004, kind: 'spike' as const };
  wSpike.level.doodlePlatforms = [spkPad];
  wSpike.player.x = 220;
  wSpike.player.vy = 260;
  stepWorld(wSpike, idleInput(), 1 / 60, 1024);
  assert.equal(wSpike.player.dead, true);

  // Hovering doodle mine kills player on contact
  const wHaz = makeDoodle();
  wHaz.level.doodleHazards = [
    {
      id: 99,
      x: wHaz.player.x + wHaz.player.w / 2,
      y: wHaz.player.y + wHaz.player.h / 2,
      origX: wHaz.player.x + wHaz.player.w / 2,
      origY: wHaz.player.y + wHaz.player.h / 2,
      r: 22,
      moveAmpX: 0,
      moveSpeed: 0,
      movePhase: 0,
    },
  ];
  stepWorld(wHaz, idleInput(), 1 / 60, 1024);
  assert.equal(wHaz.player.dead, true);

  // Horizontal screen wrap-around left -> right and right -> left
  const wWrap = makeDoodle();
  wWrap.player.x = -wWrap.player.w - 4;
  wWrap.player.vx = -200;
  stepWorld(wWrap, { left: true, right: false, jumpHeld: false, jumpJustPressed: false }, 1 / 60, 1024);
  assert.ok(wWrap.player.x > DOODLE_SHAFT_WIDTH - 60, `Expected wrap to right edge, got ${wWrap.player.x}`);

  wWrap.player.x = DOODLE_SHAFT_WIDTH + 10;
  wWrap.player.vx = 200;
  stepWorld(wWrap, { left: false, right: true, jumpHeld: false, jumpJustPressed: false }, 1 / 60, 1024);
  assert.ok(wWrap.player.x < 40, `Expected wrap to left edge, got ${wWrap.player.x}`);

  // Falling below camera kills player
  const wFall = makeDoodle();
  wFall.player.y = wFall.cameraY + 800;
  stepWorld(wFall, idleInput(), 1 / 60, 1024);
  assert.equal(wFall.player.dead, true);
});

test('World 4 Doodle Jump difficulty thins spike pads and hazards from max down to normal and easy', () => {
  const maxLvl = buildLevel(39, 'max');
  const normLvl = buildLevel(39, 'normal');
  const easyLvl = buildLevel(39, 'easy');

  const countTraps = (l: typeof maxLvl) =>
    l.doodlePlatforms.filter((p) => p.kind === 'spike').length + l.doodleHazards.length;

  assert.ok(
    countTraps(easyLvl) < countTraps(normLvl) && countTraps(normLvl) < countTraps(maxLvl),
    `Expected World 4 traps easy (${countTraps(easyLvl)}) < normal (${countTraps(normLvl)}) < max (${countTraps(maxLvl)})`
  );
  assert.equal(easyLvl.checkpoints.length, 1);
  assert.equal(normLvl.checkpoints.length, 2);
  assert.equal(maxLvl.checkpoints.length, 3);
});

test('collecting 10 coins grants a Golden Shield that absorbs fatal hits across all 4 worlds and avoids bank farming', () => {
  const w = createInitialWorld(null, 0, 'max');
  w.mode = 'playing';

  // Replace level coins with 10 deterministic coins near the player
  w.level.coins = Array.from({ length: COIN_SHIELD_COST }, (_, idx) => ({
    id: 5000 + idx,
    x: w.player.x + w.player.w / 2,
    y: w.player.y + w.player.h / 2,
    r: 14,
    kind: 'normal' as const,
    collected: false,
    bobOffset: 0,
  }));

  stepWorld(w, idleInput(), 1 / 60, 1024);
  assert.equal(w.coinsCollected, COIN_SHIELD_COST);
  assert.equal(w.newCoinsEarned, COIN_SHIELD_COST);
  assert.equal(w.shieldCharges, 1, '10 collected coins must grant 1 Golden Shield');
  assert.equal(w.shieldProgress, 0);
  assert.ok(w.events.some((e) => e.type === 'shieldGain'));

  // Respawn at checkpoint keeps unique coin tracking so re-grabbing coin 5000 doesn't farm bank
  const prevBanked = w.newCoinsEarned;
  respawnPlayer(w, true);
  assert.equal(w.shieldCharges, 1, 'Shield survives checkpoint respawn');
  w.player.x = w.level.coins[0].x - w.player.w / 2;
  w.player.y = w.level.coins[0].y - w.player.h / 2;
  stepWorld(w, idleInput(), 1 / 60, 1024);
  assert.equal(w.newCoinsEarned, prevBanked, 'Already-earned coin id must not duplicate bank coins');

  // Fatal hit consumes shield, triggers invulnerability grace period, and keeps player alive
  killPlayer(w, w.player.x, w.player.y, 'hazard');
  assert.equal(w.player.dead, false);
  assert.equal(w.deaths, 0);
  assert.equal(w.shieldCharges, 0);
  assert.ok(w.player.invulnTimer > 0.8);
  assert.ok(w.events.some((e) => e.type === 'shieldBreak'));

  // Immediate follow-up hit during invuln grace period does NOT kill
  killPlayer(w, w.player.x, w.player.y, 'hazard');
  assert.equal(w.player.dead, false);

  // Once invulnerability expires, hit kills normally
  w.player.invulnTimer = 0;
  killPlayer(w, w.player.x, w.player.y, 'hazard');
  assert.equal(w.player.dead, true);
  assert.equal(w.deaths, 1);

  // World 4 doodle fall rescue bounces player back upward with shield
  const wd = createInitialWorld(null, 30, 'max');
  wd.mode = 'playing';
  wd.shieldCharges = 1;
  wd.player.y = wd.cameraY + 790;
  killPlayer(wd, wd.player.x, wd.player.y, 'doodleFall');
  assert.equal(wd.player.dead, false);
  assert.equal(wd.shieldCharges, 0);
  assert.ok(wd.player.vy < -700, 'Shield must launch player back up from Doodle fall');
});

test('coin shop perks validate coin balance and apply shield, mercy forgiveness, and speed boost', () => {
  const w = createInitialWorld(null, 0, 'max');
  w.mode = 'playing';

  // Insufficient funds rejected
  const denied = applyCoinPerk(w, 'shield', 5);
  assert.equal(denied.ok, false);
  assert.equal(denied.nextCoins, 5);
  assert.equal(w.shieldCharges, 0);

  // Buy shields up to max capacity
  let bank = SHOP_PRICES.shield * MAX_SHIELD_CHARGES + SHOP_PRICES.mercy + SHOP_PRICES.boost;
  for (let i = 0; i < MAX_SHIELD_CHARGES; i++) {
    const res = applyCoinPerk(w, 'shield', bank);
    assert.equal(res.ok, true);
    bank = res.nextCoins;
  }
  assert.equal(w.shieldCharges, MAX_SHIELD_CHARGES);
  assert.equal(applyCoinPerk(w, 'shield', 99).ok, false, 'Cannot exceed MAX_SHIELD_CHARGES');

  // Buy -3 deaths mercy perk
  w.deaths = 2;
  const mercyRes = applyCoinPerk(w, 'mercy', bank);
  assert.equal(mercyRes.ok, true);
  bank = mercyRes.nextCoins;
  assert.equal(getHudSnapshot(w).displayDeaths, -1);

  // Buy speed boost (cannot buy twice on same level)
  const boostRes = applyCoinPerk(w, 'boost', bank);
  assert.equal(boostRes.ok, true);
  bank = boostRes.nextCoins;
  assert.equal(w.speedBoostActive, true);
  assert.equal(applyCoinPerk(w, 'boost', 99).ok, false);
});

test('multiplayer progression mode chooses sequential wrapping or non-repeating random and guards auto-advance idempotency', () => {
  // Sequential advances +1 and wraps cleanly at level 40 -> 0
  assert.equal(pickNextLevelIndex(0, 'sequential', 40), 1);
  assert.equal(pickNextLevelIndex(19, 'sequential', 40), 20);
  assert.equal(pickNextLevelIndex(39, 'sequential', 40), 0);

  // Random never repeats the current level
  for (let i = 0; i < 40; i++) {
    const rngVal = (i * 0.37) % 1;
    const next = pickNextLevelIndex(i, 'random', 40, () => rngVal);
    assert.ok(next >= 0 && next < 40);
    assert.notEqual(next, i, `Random next level must differ from current ${i}`);
  }
  assert.equal(pickNextLevelIndex(0, 'random', 1), 0);

  // Auto-advance guard allows only first valid victory for the active round
  assert.equal(canTriggerAutoAdvance(3, -1, 10, 3, 10), true);
  assert.equal(canTriggerAutoAdvance(3, 3, 10, 3, 10), false, 'Duplicate finisher in same round ignored');
  assert.equal(canTriggerAutoAdvance(3, -1, 10, 2, 10), false, 'Stale round packet ignored');
  assert.equal(canTriggerAutoAdvance(3, -1, 10, 3, 9), false, 'Stale level packet ignored');
});

test('all 10 World 5 Micro Machines levels (41–50) have valid closed tracks, safe spawns, outer props, and difficulty scaling', () => {
  const styles = new Set<string>();
  for (let i = 40; i < 50; i++) {
    const w = createInitialWorld(null, i, 'max');
    w.mode = 'playing';
    assert.equal(w.level.micro, true, `Level ${i + 1} must be micro mode`);
    assert.equal(w.level.doodle, false);
    assert.equal(w.level.freefall, false);
    assert.equal(w.level.underground, false);
    assert.ok(w.level.microTrack.length >= 90, `Level ${i + 1} track must be smoothly sampled`);
    assert.ok(w.level.microLaps >= 2 && w.level.microLaps <= 3);
    assert.ok(w.level.microRoadHalfW >= 70);
    assert.ok(w.level.coins.length >= 10, `Level ${i + 1} must scatter coins along apexes`);
    assert.ok(w.level.microHazards.length >= 6, `Level ${i + 1} must include tabletop hazards`);
    styles.add(w.level.microTableStyle);

    // Every tabletop prop must sit strictly outside the road curbs
    for (const pr of w.level.microProps) {
      const nearest = findNearestTrackPoint(w.level.microTrack, pr.x, pr.y);
      assert.ok(
        nearest.dist >= w.level.microRoadHalfW + 50,
        `Level ${i + 1} prop (${pr.kind}) sits too close to road (${nearest.dist.toFixed(1)}px)`
      );
    }

    // Must survive 2 seconds idle at the start line without dying
    for (let f = 0; f < 120; f++) {
      stepWorld(w, idleInput(), 1 / 60, 1280);
    }
    assert.equal(w.player.dead, false, `Level ${i + 1} spawn must be safe while idle`);

    // Difficulty widens road & scales checkpoints (easy: 1, normal: 2, max: 3)
    const easyLvl = buildLevel(i, 'easy');
    const normLvl = buildLevel(i, 'normal');
    assert.ok(easyLvl.microRoadHalfW > normLvl.microRoadHalfW);
    assert.ok(normLvl.microRoadHalfW > w.level.microRoadHalfW);
    assert.equal(easyLvl.checkpoints.length, 1);
    assert.equal(normLvl.checkpoints.length, 2);
    assert.equal(w.level.checkpoints.length, 3);
  }
  assert.equal(styles.size, 10, 'All 10 World 5 tracks must have distinct tabletop styles');
});

test('Micro Machines mechanics: gas, steering, boost pad, oil slip, table-edge death, shield rescue, bumper collision, and lap completion', () => {
  const w = createInitialWorld(null, 40, 'max');
  w.mode = 'playing';
  w.level.microHazards = [];
  const startX = w.player.x;
  const startY = w.player.y;
  const startAngle = w.carAngle;

  // Gas accelerates forward along carAngle
  for (let f = 0; f < 30; f++) {
    stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: false }, 1 / 60, 1280);
  }
  assert.ok(w.carSpeed > 150, `Expected car to accelerate, got ${w.carSpeed}`);
  assert.ok(Math.hypot(w.player.x - startX, w.player.y - startY) > 40);
  assert.ok(getHudSnapshot(w).carSpeedKmh > 60);

  // Steering rotates carAngle smoothly
  stepWorld(w, { left: false, right: true, jumpHeld: true, jumpJustPressed: false }, 1 / 60, 1280);
  assert.ok(w.carAngle > startAngle, 'Right steer must increase carAngle');

  // Boost pad triggers speed surge
  w.level.microHazards = [
    {
      id: 700,
      kind: 'boost',
      x: w.player.x,
      y: w.player.y,
      origX: w.player.x,
      origY: w.player.y,
      r: 30,
      angle: w.carAngle,
      moveAmp: 0,
      moveSpeed: 0,
      movePhase: 0,
    },
  ];
  stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: false }, 1 / 60, 1280);
  assert.ok(w.carBoostTimer > 0.5);
  assert.ok(w.carSpeed > 450, `Boost pad must surge speed, got ${w.carSpeed}`);

  // Oil slick triggers slippery state
  w.level.microHazards = [
    {
      id: 701,
      kind: 'oil',
      x: w.player.x,
      y: w.player.y,
      origX: w.player.x,
      origY: w.player.y,
      r: 30,
      angle: 0,
      moveAmp: 0,
      moveSpeed: 0,
      movePhase: 0,
    },
  ];
  stepWorld(w, { left: false, right: false, jumpHeld: true, jumpJustPressed: false }, 1 / 60, 1280);
  assert.ok(w.carOilTimer > 0.5);

  // Golden Shield rescues car off the tabletop edge back onto centerline
  w.level.microHazards = [];
  w.shieldCharges = 1;
  w.player.x = -500;
  w.player.y = -500;
  stepWorld(w, idleInput(), 1 / 60, 1280);
  assert.equal(w.player.dead, false);
  assert.equal(w.shieldCharges, 0);
  assert.ok(findNearestTrackPoint(w.level.microTrack, w.player.x, w.player.y).dist < 8);

  // Without shield, plunging off table edge kills player (clear shield-break hitstop first)
  w.hitstopTimer = 0;
  w.player.invulnTimer = 0;
  w.player.x = -500;
  w.player.y = -500;
  stepWorld(w, idleInput(), 1 / 60, 1280);
  assert.equal(w.player.dead, true);

  // Radial multiplayer car bumper collision
  respawnPlayer(w, false);
  const bumpFriend = makeRemoteFriend({
    x: w.player.x + 10,
    y: w.player.y,
    levelIndex: 40,
    carAngle: 0,
  });
  assert.equal(resolveRemotePlayerCollisions(w, [bumpFriend], true), 1);

  // Anti-cheat ordered checkpoint gates -> lap completion -> victory
  const n = w.level.microTrack.length;
  // Trying to cross finish without passing checkpoints does NOT complete lap
  w.microTrackSeg = n - 2;
  w.player.x = w.level.microTrack[0].x;
  w.player.y = w.level.microTrack[0].y;
  stepWorld(w, idleInput(), 1 / 60, 1280);
  assert.equal(w.microLap, 1);

  // Complete all laps cleanly in order
  for (let lap = 1; lap <= w.level.microLaps; lap++) {
    for (let g = 0; g < w.level.microCheckpointSegs.length; g++) {
      const seg = w.level.microCheckpointSegs[g];
      w.player.x = w.level.microTrack[seg].x;
      w.player.y = w.level.microTrack[seg].y;
      stepWorld(w, idleInput(), 1 / 60, 1280);
    }
    w.microTrackSeg = n - 2;
    w.player.x = w.level.microTrack[1].x;
    w.player.y = w.level.microTrack[1].y;
    stepWorld(w, idleInput(), 1 / 60, 1280);
  }
  assert.equal(w.mode, 'victory');
  assert.equal(getHudSnapshot(w).progressPct, 100);
});



