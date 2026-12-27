import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialWorld, getHudSnapshot, respawnPlayer, stepWorld } from './physics';
import { createEmptyGamepadPrev, mapGamepadState, selectActiveGamepad } from './gamepad';
import {
  MAX_GUESTS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  buildInviteUrl,
  canAcceptGuest,
  generateRoomCode,
  isGitHubPagesHost,
  isMultiplayerAutoEnabled,
  normalizeRoomCode,
  parseRoomCodeFromUrl,
  peerIdFromCode,
  upsertRemotePlayer,
} from './multiplayer';
import { MUSIC_TRACKS, getNextTrackIndex } from './music';
import { COYOTE_TIME, InputState, JUMP_BUFFER_TIME, PLAYER_VISUAL_H, PLAYER_VISUAL_W, RemotePlayerState, TILE_SIZE } from './types';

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
