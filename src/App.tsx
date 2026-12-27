import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Gamepad2,
  ImagePlus,
  LayoutGrid,
  Pause,
  Play,
  RotateCcw,
  Skull,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GamepadModal } from './components/GamepadModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { SpritesheetPanel } from './components/SpritesheetPanel';
import { SoundEngine } from './game/audio';
import {
  DEFAULT_GAMEPAD_BINDINGS,
  GamepadBindings,
  GamepadInputSnapshot,
  GamepadPoller,
  createEmptyGamepadPrev,
  mapGamepadState,
} from './game/gamepad';
import { LEVEL_COUNT } from './game/level';
import {
  MAX_PLAYERS,
  MpSnapshot,
  MultiplayerClient,
  PLAYER_COLORS,
  isGitHubPagesHost,
  isMultiplayerAutoEnabled,
  parseRoomCodeFromUrl,
} from './game/multiplayer';
import {
  createInitialWorld,
  getHudSnapshot,
  loadLevelIntoWorld,
  respawnPlayer,
  restartFullRun,
  stepWorld,
} from './game/physics';
import { renderWorld } from './game/renderer';
import {
  ActionFrames,
  DEFAULT_SPRITESHEET_CONFIG,
  loadImageFromDataUrl,
  loadValkyrieSprites,
  sliceCustomSpritesheet,
} from './game/sprites';
import {
  HudSnapshot,
  InputState,
  SpritesheetConfig,
  WorldState,
} from './game/types';

const PROGRESS_KEY = 'rage_elrik_rage_progress_v1';
const SPRITE_CFG_KEY = 'rage_elrik_rage_sprite_cfg';
const GAMEPAD_CFG_KEY = 'rage_elrik_rage_gamepad_cfg';
const MP_NAME_KEY = 'rage_elrik_rage_mp_name_v1';

function loadMpName(): string {
  try {
    return localStorage.getItem(MP_NAME_KEY) || 'Elrik';
  } catch {
    return 'Elrik';
  }
}

function makeInitialMpSnapshot(): MpSnapshot {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const hash = typeof window !== 'undefined' ? window.location.hash : '';
  return {
    role: 'none',
    status: 'idle',
    roomCode: '',
    localId: 'local',
    localName: loadMpName(),
    localColor: PLAYER_COLORS[0],
    roster: [],
    error: null,
    lastNotice: null,
    isGitHubPages: isGitHubPagesHost(host),
    autoActivated: isMultiplayerAutoEnabled(host, search, hash),
  };
}

interface SavedProgress {
  completedLevels: number[];
  bestTimes: Record<number, number>;
}

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { completedLevels: [], bestTimes: {} };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
    };
  } catch {
    return { completedLevels: [], bestTimes: {} };
  }
}

function saveProgress(p: SavedProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

function loadSpriteConfig(): SpritesheetConfig {
  try {
    const raw = localStorage.getItem(SPRITE_CFG_KEY);
    if (!raw) return { ...DEFAULT_SPRITESHEET_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SpritesheetConfig>;
    return {
      ...DEFAULT_SPRITESHEET_CONFIG,
      ...parsed,
      mode: parsed.mode === 'custom' ? 'valkyrie' : (parsed.mode ?? 'valkyrie'),
      customImageName: null,
    };
  } catch {
    return { ...DEFAULT_SPRITESHEET_CONFIG };
  }
}

function loadGamepadBindings(): GamepadBindings {
  try {
    const raw = localStorage.getItem(GAMEPAD_CFG_KEY);
    if (!raw) return { ...DEFAULT_GAMEPAD_BINDINGS };
    const parsed = JSON.parse(raw) as Partial<GamepadBindings>;
    return {
      jump: Array.isArray(parsed.jump) ? parsed.jump : DEFAULT_GAMEPAD_BINDINGS.jump,
      respawn: Array.isArray(parsed.respawn) ? parsed.respawn : DEFAULT_GAMEPAD_BINDINGS.respawn,
      pause: Array.isArray(parsed.pause) ? parsed.pause : DEFAULT_GAMEPAD_BINDINGS.pause,
      leftBtn: Array.isArray(parsed.leftBtn) ? parsed.leftBtn : DEFAULT_GAMEPAD_BINDINGS.leftBtn,
      rightBtn: Array.isArray(parsed.rightBtn) ? parsed.rightBtn : DEFAULT_GAMEPAD_BINDINGS.rightBtn,
    };
  } catch {
    return { ...DEFAULT_GAMEPAD_BINDINGS };
  }
}

function formatTime(sec: number): string {
  return `${sec.toFixed(1)}s`;
}

const EMPTY_PAD_SNAP = mapGamepadState(null, createEmptyGamepadPrev()).snapshot;

export default function App() {
  const initialProgress = useRef<SavedProgress>(loadProgress());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<WorldState>(
    createInitialWorld(initialProgress.current.bestTimes[0] ?? null, 0)
  );
  const audioRef = useRef<SoundEngine>(new SoundEngine());
  const gamepadRef = useRef<GamepadPoller>(new GamepadPoller());
  const keysRef = useRef<Set<string>>(new Set());
  const touchRef = useRef({ left: false, right: false, jump: false, jumpJust: false });
  const jumpQueuedRef = useRef(false);

  const valkyrieFramesRef = useRef<ActionFrames | null>(null);
  const customFramesRef = useRef<ActionFrames | null>(null);
  const customImageRef = useRef<HTMLImageElement | null>(null);

  const [completedLevels, setCompletedLevels] = useState<number[]>(
    initialProgress.current.completedLevels
  );
  const [bestTimes, setBestTimes] = useState<Record<number, number>>(
    initialProgress.current.bestTimes
  );

  const [spriteConfig, setSpriteConfig] = useState<SpritesheetConfig>(loadSpriteConfig);
  const spriteConfigRef = useRef<SpritesheetConfig>(spriteConfig);
  spriteConfigRef.current = spriteConfig;

  const [gamepadBindings, setGamepadBindings] = useState<GamepadBindings>(loadGamepadBindings);
  useEffect(() => {
    gamepadRef.current.setBindings(gamepadBindings);
    try {
      localStorage.setItem(GAMEPAD_CFG_KEY, JSON.stringify(gamepadBindings));
    } catch {
      // ignore storage errors
    }
  }, [gamepadBindings]);

  const [valkyrieFrames, setValkyrieFrames] = useState<ActionFrames | null>(null);
  const [customFrames, setCustomFrames] = useState<ActionFrames | null>(null);

  const [spritePanelOpen, setSpritePanelOpen] = useState(false);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [gamepadOpen, setGamepadOpen] = useState(false);
  const [mpOpen, setMpOpen] = useState(false);
  const [mpName, setMpName] = useState<string>(loadMpName);
  const [initialJoinCode, setInitialJoinCode] = useState<string>('');
  const [mpSnap, setMpSnap] = useState<MpSnapshot>(makeInitialMpSnapshot);
  const [mpToast, setMpToast] = useState<string | null>(null);
  const mpRef = useRef<MultiplayerClient | null>(null);
  const mpToastTimerRef = useRef<number | null>(null);

  const anyOverlayOpenRef = useRef(false);
  anyOverlayOpenRef.current = spritePanelOpen || levelsOpen || gamepadOpen || mpOpen;
  const gamepadOpenRef = useRef(false);
  gamepadOpenRef.current = gamepadOpen;

  const [muted, setMuted] = useState(false);
  const [livePad, setLivePad] = useState<GamepadInputSnapshot>(EMPTY_PAD_SNAP);
  const [importError, setImportError] = useState<string | null>(null);
  const [globalDragOver, setGlobalDragOver] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(() => getHudSnapshot(worldRef.current));

  const syncBodyState = useCallback((mode: WorldState['mode']) => {
    const mapped = mode === 'victory' ? 'gameover' : mode;
    document.body.dataset.state = mapped;
  }, []);

  const pushHudSnapshot = useCallback(() => {
    const snap = getHudSnapshot(worldRef.current);
    setHud(snap);
    syncBodyState(snap.mode);
  }, [syncBodyState]);

  const recordLevelVictory = useCallback((levelIndex: number, timeSec: number) => {
    setCompletedLevels((prevDone) => {
      const nextDone = prevDone.includes(levelIndex) ? prevDone : [...prevDone, levelIndex];
      setBestTimes((prevTimes) => {
        const curBest = prevTimes[levelIndex];
        const nextTimes =
          curBest === undefined || timeSec < curBest
            ? { ...prevTimes, [levelIndex]: timeSec }
            : prevTimes;
        saveProgress({ completedLevels: nextDone, bestTimes: nextTimes });
        return nextTimes;
      });
      return nextDone;
    });
  }, []);

  // Load user's 4 attached Viking girl spritesheets automatically
  useEffect(() => {
    let active = true;
    loadValkyrieSprites()
      .then((frames) => {
        if (!active) return;
        valkyrieFramesRef.current = frames;
        setValkyrieFrames(frames);
      })
      .catch(() => {
        // Fallback smoothly to procedural placeholder if images fail
      });
    return () => {
      active = false;
    };
  }, []);

  // Re-slice custom imported sheet when layout/size/bg settings change
  useEffect(() => {
    try {
      localStorage.setItem(
        SPRITE_CFG_KEY,
        JSON.stringify({
          layout: spriteConfig.layout,
          framePreset: spriteConfig.framePreset,
          customFrameW: spriteConfig.customFrameW,
          customFrameH: spriteConfig.customFrameH,
          removeWhiteBg: spriteConfig.removeWhiteBg,
          mode:
            spriteConfig.mode === 'custom' && !customImageRef.current
              ? 'valkyrie'
              : spriteConfig.mode,
        })
      );
    } catch {
      // ignore storage errors
    }

    if (customImageRef.current) {
      try {
        const sliced = sliceCustomSpritesheet(customImageRef.current, spriteConfig);
        customFramesRef.current = sliced;
        setCustomFrames(sliced);
      } catch {
        setImportError('Impossible de découper l’image avec ces dimensions.');
      }
    }
  }, [spriteConfig]);

  const handleImportFile = useCallback(async (file: File) => {
    setImportError(null);
    if (!file.type.startsWith('image/')) {
      setImportError('Veuillez sélectionner un fichier image (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const img = await loadImageFromDataUrl(String(reader.result));
        customImageRef.current = img;
        const nextCfg: SpritesheetConfig = {
          ...spriteConfigRef.current,
          mode: 'custom',
          customImageName: file.name,
        };
        const sliced = sliceCustomSpritesheet(img, nextCfg);
        customFramesRef.current = sliced;
        setCustomFrames(sliced);
        setSpriteConfig(nextCfg);
      } catch {
        setImportError('Erreur lors du chargement de la spritesheet.');
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const handleConfigChange = useCallback((partial: Partial<SpritesheetConfig>) => {
    setSpriteConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  const selectLevel = useCallback(
    (idx: number, startPlaying = true, broadcastIfHost = true) => {
      audioRef.current.unlock();
      keysRef.current.clear();
      jumpQueuedRef.current = false;
      const safeIdx = Math.max(0, Math.min(LEVEL_COUNT - 1, idx));
      const best = bestTimes[safeIdx] ?? null;
      loadLevelIntoWorld(worldRef.current, safeIdx, best, startPlaying);
      setLevelsOpen(false);
      setMpOpen(false);
      pushHudSnapshot();
      if (broadcastIfHost && mpRef.current?.getRole() === 'host' && mpRef.current.isConnected()) {
        mpRef.current.startLevel(safeIdx);
      }
    },
    [bestTimes, pushHudSnapshot]
  );

  const selectLevelRef = useRef(selectLevel);
  selectLevelRef.current = selectLevel;

  // Save player name for multiplayer lobby
  const handleMpNameChange = useCallback((name: string) => {
    setMpName(name);
    try {
      localStorage.setItem(MP_NAME_KEY, name);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Initialize WebRTC PeerJS Multiplayer client & auto-open invite links
  useEffect(() => {
    const showToast = (text: string) => {
      setMpToast(text);
      if (mpToastTimerRef.current !== null) {
        window.clearTimeout(mpToastTimerRef.current);
      }
      mpToastTimerRef.current = window.setTimeout(() => {
        setMpToast(null);
      }, 3600);
    };

    const client = new MultiplayerClient({
      onSnapshot: (snap) => setMpSnap(snap),
      onStartLevel: (levelIndex) => {
        selectLevelRef.current(levelIndex, true, false);
      },
      onNotice: showToast,
    });
    mpRef.current = client;
    setMpSnap(client.getSnapshot());

    const inviteCode = parseRoomCodeFromUrl(window.location.search, window.location.hash);
    if (inviteCode) {
      setInitialJoinCode(inviteCode);
      setMpOpen(true);
    }

    return () => {
      if (mpToastTimerRef.current !== null) {
        window.clearTimeout(mpToastTimerRef.current);
      }
      client.leave();
      mpRef.current = null;
    };
  }, []);

  const handleHostRoom = useCallback((name: string, levelIndex: number) => {
    mpRef.current?.hostRoom(name, levelIndex);
  }, []);

  const handleJoinRoom = useCallback((code: string, name: string) => {
    mpRef.current?.joinRoom(code, name);
  }, []);

  const handleStartRoom = useCallback(
    (levelIndex: number) => {
      selectLevel(levelIndex, true, true);
    },
    [selectLevel]
  );

  const handleLeaveRoom = useCallback(() => {
    mpRef.current?.leave();
  }, []);

  const startGame = useCallback(() => {
    audioRef.current.unlock();
    const w = worldRef.current;
    keysRef.current.clear();
    jumpQueuedRef.current = false;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (w.mode === 'title' || w.mode === 'victory') {
      restartFullRun(w);
    } else if (w.mode === 'paused') {
      w.mode = 'playing';
    }
    pushHudSnapshot();
  }, [pushHudSnapshot]);

  const togglePause = useCallback(() => {
    const w = worldRef.current;
    if (w.mode === 'playing') {
      w.mode = 'paused';
      keysRef.current.clear();
      pushHudSnapshot();
    } else if (w.mode === 'paused') {
      w.mode = 'playing';
      pushHudSnapshot();
    }
  }, [pushHudSnapshot]);

  const handleInstantRespawn = useCallback(() => {
    const w = worldRef.current;
    if (w.mode === 'title') return;
    audioRef.current.unlock();
    respawnPlayer(w, true);
    w.mode = 'playing';
    pushHudSnapshot();
  }, [pushHudSnapshot]);

  const handleFullRestart = useCallback(() => {
    audioRef.current.unlock();
    restartFullRun(worldRef.current);
    keysRef.current.clear();
    jumpQueuedRef.current = false;
    pushHudSnapshot();
  }, [pushHudSnapshot]);

  const handleToggleMute = useCallback(() => {
    audioRef.current.unlock();
    setMuted(audioRef.current.toggleMute());
  }, []);

  // Support `?autostart=1` query parameter and boot state
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      worldRef.current.mode = 'playing';
    }
    pushHudSnapshot();
  }, [pushHudSnapshot]);

  // Listen to explicit browser gamepad connection/disconnection events
  // (do NOT call poll() inside onConnect so we never swallow the first button-press edge!)
  useEffect(() => {
    const onConnect = (e: GamepadEvent) => {
      gamepadRef.current.setPreferredIndex(e.gamepad.index);
    };
    const onDisconnect = () => {
      gamepadRef.current.reset();
    };
    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);
    return () => {
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, []);

  // Global keyboard input listeners
  useEffect(() => {
    const isJumpCode = (code: string) =>
      code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ';

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      if (e.code === 'KeyM') {
        setMuted(audioRef.current.toggleMute());
        return;
      }

      if (e.code === 'Escape') {
        if (anyOverlayOpenRef.current) {
          setSpritePanelOpen(false);
          setLevelsOpen(false);
          setGamepadOpen(false);
          setMpOpen(false);
          return;
        }
        togglePause();
        return;
      }

      if (e.code === 'KeyP' && !anyOverlayOpenRef.current) {
        togglePause();
        return;
      }

      if (anyOverlayOpenRef.current) return;

      const w = worldRef.current;
      if (w.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        startGame();
        return;
      }

      if (w.mode === 'victory' && (e.code === 'Enter' || e.code === 'Space')) {
        const nextIdx = w.levelIndex + 1;
        if (nextIdx < LEVEL_COUNT) {
          selectLevel(nextIdx, true);
        } else {
          handleFullRestart();
        }
        return;
      }

      if (e.code === 'KeyR' && w.mode === 'playing') {
        handleInstantRespawn();
        return;
      }

      audioRef.current.unlock();
      if (!e.repeat && isJumpCode(e.code)) {
        jumpQueuedRef.current = true;
      }
      keysRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const clearAllInputs = () => {
      keysRef.current.clear();
      touchRef.current.left = false;
      touchRef.current.right = false;
      touchRef.current.jump = false;
      touchRef.current.jumpJust = false;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAllInputs);
    document.addEventListener('visibilitychange', clearAllInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAllInputs);
      document.removeEventListener('visibilitychange', clearAllInputs);
    };
  }, [handleFullRestart, handleInstantRespawn, selectLevel, startGame, togglePause]);

  // Keep recordLevelVictory ref fresh inside the isolated canvas loop
  const recordVictoryRef = useRef(recordLevelVictory);
  recordVictoryRef.current = recordLevelVictory;

  // Isolated 60FPS Canvas loop (never torn down on HUD updates)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;
    let padUiTimer = 0;
    let prevDeath = -1;
    let prevMode = worldRef.current.mode;
    let prevQuip = false;
    let prevPadConnected = false;
    let prevPadBlocked = false;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvas);

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const world = worldRef.current;
      const keys = keysRef.current;
      const touch = touchRef.current;
      const pad = gamepadRef.current.poll();

      padUiTimer += rawDt;
      if (
        pad.connected !== prevPadConnected ||
        pad.policyBlocked !== prevPadBlocked ||
        (gamepadOpenRef.current && padUiTimer >= 0.08)
      ) {
        padUiTimer = 0;
        prevPadConnected = pad.connected;
        prevPadBlocked = pad.policyBlocked;
        setLivePad(pad);
      }

      // Suppress jump on the exact frame Start/A launches or unpauses the game
      let suppressJumpThisFrame = false;

      if (!anyOverlayOpenRef.current) {
        if (pad.pauseJustPressed && (world.mode === 'playing' || world.mode === 'paused')) {
          world.mode = world.mode === 'playing' ? 'paused' : 'playing';
          keys.clear();
          suppressJumpThisFrame = true;
          const snap = getHudSnapshot(world);
          setHud(snap);
          document.body.dataset.state = snap.mode;
        } else if (pad.startJustPressed && world.mode === 'title') {
          audioRef.current.unlock();
          restartFullRun(world);
          suppressJumpThisFrame = true;
          const snap = getHudSnapshot(world);
          setHud(snap);
          document.body.dataset.state = snap.mode;
        } else if (pad.startJustPressed && world.mode === 'victory') {
          audioRef.current.unlock();
          const nextIdx = world.levelIndex + 1;
          if (nextIdx < LEVEL_COUNT) {
            loadLevelIntoWorld(world, nextIdx, null, true);
          } else {
            restartFullRun(world);
          }
          suppressJumpThisFrame = true;
          const snap = getHudSnapshot(world);
          setHud(snap);
          document.body.dataset.state = snap.mode;
        } else if (pad.respawnJustPressed && world.mode === 'playing') {
          audioRef.current.unlock();
          respawnPlayer(world, true);
          suppressJumpThisFrame = true;
        }
      }

      const input: InputState = {
        left:
          keys.has('ArrowLeft') ||
          keys.has('KeyA') ||
          keys.has('KeyQ') ||
          touch.left ||
          pad.left,
        right:
          keys.has('ArrowRight') ||
          keys.has('KeyD') ||
          touch.right ||
          pad.right,
        jumpHeld:
          !suppressJumpThisFrame &&
          (keys.has('Space') ||
            keys.has('ArrowUp') ||
            keys.has('KeyW') ||
            keys.has('KeyZ') ||
            touch.jump ||
            pad.jumpHeld),
        jumpJustPressed:
          !suppressJumpThisFrame &&
          (jumpQueuedRef.current || touch.jumpJust || pad.jumpJustPressed),
      };
      jumpQueuedRef.current = false;
      touch.jumpJust = false;

      if (pad.jumpJustPressed || pad.left || pad.right) {
        audioRef.current.unlock();
      }

      const rect = canvas.getBoundingClientRect();
      const viewW = Math.max(1, rect.width);
      const viewH = Math.max(1, rect.height);
      const worldViewW = (viewW / Math.max(1, viewH)) * 720;

      if (!anyOverlayOpenRef.current) {
        const wasMode = world.mode;
        const wasDeaths = world.deaths;
        stepWorld(world, input, rawDt, worldViewW);
        audioRef.current.playEvents(world.events);
        gamepadRef.current.playEventRumble(world.events);
        if (world.deaths > wasDeaths) {
          mpRef.current?.notifyEvent('death');
        }
        if (wasMode === 'playing' && world.mode === 'victory') {
          recordVictoryRef.current(world.levelIndex, world.elapsedTime);
          mpRef.current?.notifyEvent('victory', world.elapsedTime);
        }
      }

      if (world.mode === 'playing' || world.mode === 'victory') {
        const span = Math.max(1, world.level.goal.x - world.level.spawnX);
        const progressPct =
          world.mode === 'victory'
            ? 100
            : Math.max(0, Math.min(99, Math.round(((world.player.x - world.level.spawnX) / span) * 100)));
        mpRef.current?.sendLocalState({
          x: world.player.x,
          y: world.player.y,
          vx: world.player.vx,
          vy: world.player.vy,
          facing: world.player.facing,
          grounded: world.player.grounded,
          action: world.player.action,
          animTime: world.player.animTime,
          idleTime: world.player.idleTime,
          runDist: world.player.runDist,
          skidTimer: world.player.skidTimer,
          skidMaxDuration: world.player.skidMaxDuration,
          dead: world.player.dead,
          deathRot: world.player.deathRot,
          deaths: world.deaths,
          progressPct,
          levelIndex: world.levelIndex,
          finished: world.mode === 'victory',
          finishTime: world.mode === 'victory' ? world.elapsedTime : null,
        });
      }

      const dpr = canvas.width / viewW;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderWorld(
        ctx,
        world,
        {
          valkyrie: valkyrieFramesRef.current,
          custom: customFramesRef.current,
          spriteConfig: spriteConfigRef.current,
          remotePlayers: mpRef.current?.getRemotePlayers(),
        },
        viewW,
        viewH,
        now / 1000
      );

      hudTimer += rawDt;
      const quipNow = world.quipTimer > 0;
      if (
        hudTimer >= 0.1 ||
        world.deaths !== prevDeath ||
        world.mode !== prevMode ||
        quipNow !== prevQuip
      ) {
        hudTimer = 0;
        prevDeath = world.deaths;
        prevMode = world.mode;
        prevQuip = quipNow;
        const snap = getHudSnapshot(world);
        setHud(snap);
        document.body.dataset.state = snap.mode === 'victory' ? 'gameover' : snap.mode;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const onWindowDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      setGlobalDragOver(true);
    }
  };

  const onWindowDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setGlobalDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleImportFile(file);
      setSpritePanelOpen(true);
    }
  };

  const hasNextLevel = hud.levelIndex + 1 < LEVEL_COUNT;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#5c94fc]"
      onDragOver={onWindowDragOver}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setGlobalDragOver(false);
      }}
      onDrop={onWindowDrop}
    >
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block w-full h-full"
      />

      {globalDragOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e3a8a]/75 pointer-events-none">
          <div className="pixel-panel rounded-2xl px-8 py-6 text-center">
            <ImagePlus className="w-10 h-10 mx-auto mb-2 text-[#ea580c]" />
            <div className="font-display text-2xl font-bold text-[#2b2118]">
              Déposez votre spritesheet 16 frames
            </div>
          </div>
        </div>
      )}

      {/* ── PLAYING HUD ───────────────────────────────────────────────────── */}
      {hud.mode !== 'title' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
          <div className="flex items-start justify-between gap-3">
            {/* Top-left cluster: Deaths, Time, Level, Progress */}
            <div className="flex items-center gap-3 sm:gap-5 pointer-events-none">
              <div className="flex items-baseline gap-1.5">
                <Skull className="w-5 h-5 sm:w-6 sm:h-6 text-[#fee2e2] drop-shadow-[0_2px_0_#181822] self-center" />
                <div>
                  <div className="text-[10px] font-bold tracking-wider uppercase text-white hud-text-stroke-sm leading-none">
                    Morts
                  </div>
                  <div
                    data-testid="death-counter"
                    className={`font-display text-2xl sm:text-4xl font-bold leading-none font-mono-num hud-text-stroke ${
                      hud.displayDeaths < 0 ? 'text-[#6ee7b7]' : 'text-[#ffe066]'
                    }`}
                  >
                    {hud.displayDeaths}
                  </div>
                </div>
              </div>

              <div className="hidden sm:block">
                <div className="text-[10px] font-bold tracking-wider uppercase text-white hud-text-stroke-sm leading-none inline-flex items-center gap-1">
                  {hud.isUnderground && (
                    <Flame
                      className={`w-3 h-3 ${
                        hud.chaseClose ? 'text-[#ef4444]' : 'text-[#fb923c]'
                      }`}
                    />
                  )}
                  <span>
                    Niveau {hud.levelIndex + 1}/{LEVEL_COUNT}
                  </span>
                </div>
                <div className="font-display text-lg font-bold leading-tight text-white hud-text-stroke-sm whitespace-nowrap">
                  {hud.levelName}
                </div>
              </div>

              <div className="hidden md:block">
                <div className="text-[10px] font-bold tracking-wider uppercase text-white hud-text-stroke-sm leading-none">
                  Temps
                </div>
                <div className="font-display text-2xl font-bold leading-none text-white font-mono-num hud-text-stroke">
                  {formatTime(hud.elapsedTime)}
                </div>
              </div>

              <div className="hidden lg:block w-28">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-white hud-text-stroke-sm leading-none mb-1">
                  <span>Drapeau</span>
                  <span className="font-mono-num">{hud.progressPct}%</span>
                </div>
                <div className="h-3 rounded-full bg-[#1e293b]/80 border-2 border-[#181822] overflow-hidden">
                  <div
                    className="h-full bg-[#4ade80] transition-[width] duration-150"
                    style={{ width: `${hud.progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Top-center sarcastic death quip */}
            {hud.quipVisible && hud.lastQuip && (
              <div className="hidden xl:flex items-center px-4 py-1.5 rounded-lg bg-[#fff9eb] border-2 border-[#2b2118] shadow-[0_3px_0_#2b2118] text-[#2b2118] font-display text-sm font-bold">
                {hud.lastQuip}
              </div>
            )}

            {/* Top-right compact utility buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMpOpen(true);
                }}
                aria-label="Multijoueur WebRTC"
                title="Multijoueur P2P"
                className={`arcade-btn h-10 px-2.5 sm:px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  mpSnap.status === 'connected'
                    ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#14532d]'
                    : mpSnap.isGitHubPages
                    ? 'bg-[#bae6fd] hover:bg-[#7dd3fc] text-[#0c4a6e]'
                    : 'bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118]'
                }`}
              >
                <Users className="w-4 h-4 text-[#0284c7]" />
                <span className="hidden sm:inline">
                  {mpSnap.status === 'connected'
                    ? `${mpSnap.roster.length}/${MAX_PLAYERS}`
                    : 'Multi'}
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setLevelsOpen(true);
                }}
                aria-label="Choisir un niveau"
                className="arcade-btn h-10 px-2.5 sm:px-3 rounded-lg bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LayoutGrid className="w-4 h-4 text-[#0284c7]" />
                <span className="hidden sm:inline">Niveaux</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setGamepadOpen(true);
                }}
                aria-label="Configurer la manette"
                title="Manette"
                className={`arcade-btn h-10 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  livePad.connected
                    ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#14532d]'
                    : 'bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118]'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                <span className="hidden md:inline">Manette</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setSpritePanelOpen(true);
                }}
                aria-label="Configurer la spritesheet"
                className="arcade-btn h-10 px-2.5 rounded-lg bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ImagePlus className="w-4 h-4 text-[#ea580c]" />
                <span className="hidden md:inline">Sprites</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleMute();
                }}
                aria-label={muted ? 'Activer le son' : 'Couper le son'}
                className="arcade-btn w-10 h-10 rounded-lg bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118] flex items-center justify-center cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleInstantRespawn();
                }}
                aria-label="Respawn instantané (R)"
                title="Respawn (R)"
                className="arcade-btn w-10 h-10 rounded-lg bg-[#fde047] hover:bg-[#facc15] text-[#2b2118] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  togglePause();
                }}
                aria-label="Pause (P)"
                title="Pause (P)"
                className="arcade-btn w-10 h-10 rounded-lg bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118] flex items-center justify-center cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live mini leaderboard when connected in multiplayer */}
          {mpSnap.status === 'connected' && mpSnap.roster.length > 0 && (
            <div className="hidden sm:flex flex-wrap items-center gap-1.5 self-start pointer-events-none mt-1">
              {mpSnap.roster.map((p) => (
                <div
                  key={p.id}
                  className="px-2.5 py-1 rounded-md bg-[#181822]/75 border border-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1.5"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/70 shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="truncate max-w-[90px]">
                    {p.finished ? '★ ' : ''}
                    {p.name}
                  </span>
                  <span className="font-mono-num text-[#86efac]">{p.progressPct}%</span>
                  <span className="font-mono-num text-[#fca5a5]">{p.deaths}☠</span>
                </div>
              ))}
            </div>
          )}

          {hud.quipVisible && hud.lastQuip && (
            <div className="xl:hidden self-center px-3.5 py-1 rounded-lg bg-[#fff9eb] border-2 border-[#2b2118] shadow-[0_3px_0_#2b2118] text-[#2b2118] font-display text-xs font-bold -mt-auto">
              {hud.lastQuip}
            </div>
          )}

          {/* Mobile touch controls */}
          <div className="flex sm:hidden items-center justify-between pointer-events-auto pb-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Courir à gauche"
                onPointerDown={() => {
                  touchRef.current.left = true;
                }}
                onPointerUp={() => {
                  touchRef.current.left = false;
                }}
                onPointerLeave={() => {
                  touchRef.current.left = false;
                }}
                onPointerCancel={() => {
                  touchRef.current.left = false;
                }}
                className="arcade-btn w-14 h-14 rounded-xl bg-[#fff9eb]/90 text-[#2b2118] flex items-center justify-center"
              >
                <ChevronLeft className="w-7 h-7" />
              </button>
              <button
                type="button"
                aria-label="Courir à droite"
                onPointerDown={() => {
                  touchRef.current.right = true;
                }}
                onPointerUp={() => {
                  touchRef.current.right = false;
                }}
                onPointerLeave={() => {
                  touchRef.current.right = false;
                }}
                onPointerCancel={() => {
                  touchRef.current.right = false;
                }}
                className="arcade-btn w-14 h-14 rounded-xl bg-[#fff9eb]/90 text-[#2b2118] flex items-center justify-center"
              >
                <ChevronRight className="w-7 h-7" />
              </button>
            </div>
            <button
              type="button"
              aria-label="Sauter"
              onPointerDown={() => {
                audioRef.current.unlock();
                touchRef.current.jump = true;
                touchRef.current.jumpJust = true;
              }}
              onPointerUp={() => {
                touchRef.current.jump = false;
              }}
              onPointerLeave={() => {
                touchRef.current.jump = false;
              }}
              onPointerCancel={() => {
                touchRef.current.jump = false;
              }}
              className="arcade-btn px-6 h-14 rounded-xl bg-[#f59e0b] text-[#2b2118] font-display text-lg font-bold"
            >
              Saut
            </button>
          </div>
        </div>
      )}

      {/* ── TITLE SCREEN OVERLAY ──────────────────────────────────────────── */}
      {hud.mode === 'title' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-between p-5 sm:p-8 pointer-events-none">
          {/* Top utility buttons on Title screen */}
          <div className="w-full flex flex-wrap justify-end gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setMpOpen(true)}
              aria-label="Ouvrir le multijoueur WebRTC"
              className={`arcade-btn px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                mpSnap.status === 'connected'
                  ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#14532d]'
                  : mpSnap.isGitHubPages
                  ? 'bg-[#bae6fd] hover:bg-[#7dd3fc] text-[#0c4a6e]'
                  : 'bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118]'
              }`}
            >
              <Users className="w-4 h-4 text-[#0284c7]" />
              {mpSnap.status === 'connected'
                ? `Multijoueur (${mpSnap.roster.length}/${MAX_PLAYERS})`
                : mpSnap.isGitHubPages
                ? 'Multijoueur P2P'
                : 'Multijoueur'}
            </button>
            <button
              type="button"
              onClick={() => setLevelsOpen(true)}
              aria-label="Choisir un niveau"
              className="arcade-btn px-3.5 py-2 rounded-lg bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4 text-[#0284c7]" />
              20 niveaux
            </button>
            <button
              type="button"
              onClick={() => setGamepadOpen(true)}
              aria-label="Configurer la manette"
              className={`arcade-btn px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                livePad.connected
                  ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#14532d]'
                  : 'bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118]'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              {livePad.connected ? 'Manette prête' : 'Manette'}
            </button>
            <button
              type="button"
              onClick={() => setSpritePanelOpen(true)}
              aria-label="Importer ou ajuster la spritesheet"
              className="arcade-btn px-3.5 py-2 rounded-lg bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4 text-[#ea580c]" />
              Spritesheet
            </button>
          </div>

          {/* Centered custom SVG Title Lockup: RAGE ELRIK RAGE */}
          <div className="flex flex-col items-center text-center -mt-10 sm:-mt-14 pointer-events-auto">
            <svg
              viewBox="0 0 600 185"
              className="w-[310px] sm:w-[490px] md:w-[560px] h-auto drop-shadow-[0_6px_0_rgba(43,33,24,0.92)]"
              role="img"
              aria-label="Rage Elrik Rage"
            >
              {/* Horned Viking helmet crest */}
              <path
                d="M275 34 Q262 20 269 8 Q278 17 285 26 Z"
                fill="#fff9eb"
                stroke="#2b2118"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <path
                d="M325 34 Q338 20 331 8 Q322 17 315 26 Z"
                fill="#fff9eb"
                stroke="#2b2118"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <rect
                x="277"
                y="22"
                width="46"
                height="16"
                rx="8"
                fill="#64748b"
                stroke="#2b2118"
                strokeWidth="3.5"
              />
              <rect x="295" y="25" width="10" height="10" rx="2" fill="#facc15" />

              <text
                x="300"
                y="88"
                textAnchor="middle"
                fontFamily="Fredoka, system-ui, sans-serif"
                fontSize="58"
                fontWeight="700"
                fill="#ef4444"
                stroke="#2b2118"
                strokeWidth="12"
                paintOrder="stroke fill"
                letterSpacing="3"
              >
                RAGE
              </text>
              <text
                x="300"
                y="142"
                textAnchor="middle"
                fontFamily="Fredoka, system-ui, sans-serif"
                fontSize="66"
                fontWeight="700"
                fill="#fde047"
                stroke="#2b2118"
                strokeWidth="13"
                paintOrder="stroke fill"
                letterSpacing="3"
              >
                ELRIK
              </text>
              <text
                x="300"
                y="177"
                textAnchor="middle"
                fontFamily="Fredoka, system-ui, sans-serif"
                fontSize="40"
                fontWeight="700"
                fill="#ef4444"
                stroke="#2b2118"
                strokeWidth="10"
                paintOrder="stroke fill"
                letterSpacing="6"
              >
                RAGE
              </text>
            </svg>

            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="arcade-btn mt-5 px-10 py-3.5 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-white font-display text-2xl font-bold inline-flex items-center gap-2.5 cursor-pointer hud-text-stroke-sm"
            >
              <Play className="w-6 h-6 fill-white" />
              Jouer
            </button>
          </div>

          <div className="text-center text-xs sm:text-sm font-bold text-white hud-text-stroke-sm tracking-wide">
            Flèches / A-D / Manette Courir · Espace / Z / A Sauter &amp; Double saut · R / B Respawn · P / Start Pause
          </div>
        </div>
      )}

      {/* ── PAUSE MODAL ───────────────────────────────────────────────────── */}
      {hud.mode === 'paused' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/45 pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Jeu en pause"
        >
          <div className="pixel-panel rounded-2xl w-full max-w-xs p-6 text-center text-[#2b2118]">
            <h2 className="font-display text-3xl font-bold mb-1">Pause</h2>
            <div className="text-xs font-semibold text-[#6b5642] mb-5">
              Niv. {hud.levelIndex + 1}/{LEVEL_COUNT} ({hud.levelName}) · Morts :{' '}
              <span className="font-mono-num">{hud.displayDeaths}</span>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="arcade-btn py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-white font-display text-lg font-bold hud-text-stroke-sm cursor-pointer"
              >
                Reprendre
              </button>
              <button
                type="button"
                onClick={handleFullRestart}
                className="arcade-btn py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-[#2b2118] font-display text-base font-bold cursor-pointer"
              >
                Recommencer
              </button>
              <button
                type="button"
                onClick={() => setLevelsOpen(true)}
                className="arcade-btn py-2 rounded-xl bg-[#dbeafe] hover:bg-[#bfdbfe] text-[#1e3a8a] font-bold text-sm cursor-pointer"
              >
                Choisir un niveau
              </button>
              <button
                type="button"
                onClick={() => {
                  restartFullRun(worldRef.current);
                  worldRef.current.mode = 'title';
                  pushHudSnapshot();
                }}
                className="arcade-btn py-2 rounded-xl bg-[#f3e8d2] hover:bg-[#e7d6b5] text-[#2b2118] font-bold text-sm cursor-pointer"
              >
                Écran titre
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── VICTORY MODAL ─────────────────────────────────────────────────── */}
      {hud.mode === 'victory' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50 pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Victoire"
        >
          <div className="pixel-panel rounded-2xl w-full max-w-sm p-6 text-center text-[#2b2118]">
            <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-[#fde047] border-3 border-[#2b2118] flex items-center justify-center">
              <Trophy className="w-7 h-7 text-[#92400e]" />
            </div>
            <h2 className="font-display text-3xl font-bold mb-1">
              Niveau {hud.levelIndex + 1} réussi !
            </h2>
            <p className="text-sm text-[#6b5642] mb-4">
              {hasNextLevel
                ? hud.levelIndex === 9
                  ? 'Surface terminée ! Les 10 niveaux sous-terrains en auto-scroll t’attendent.'
                  : hud.displayDeaths <= 0
                  ? 'Score parfait ! Prêt pour la suite ?'
                  : `${hud.levelName} vaincu — le prochain pique davantage.`
                : 'Incroyable ! Tu as survécu aux 20 niveaux de Rage Elrik Rage !'}
            </p>

            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="rounded-lg bg-[#f3e8d2] border-2 border-[#2b2118]/20 p-2">
                <div className="text-[10px] font-bold uppercase text-[#6b5642]">Morts</div>
                <div className="font-display text-xl font-bold font-mono-num">
                  {hud.displayDeaths}
                </div>
              </div>
              <div className="rounded-lg bg-[#f3e8d2] border-2 border-[#2b2118]/20 p-2">
                <div className="text-[10px] font-bold uppercase text-[#6b5642]">Temps</div>
                <div className="font-display text-xl font-bold font-mono-num">
                  {formatTime(hud.elapsedTime)}
                </div>
              </div>
              <div className="rounded-lg bg-[#f3e8d2] border-2 border-[#2b2118]/20 p-2">
                <div className="text-[10px] font-bold uppercase text-[#6b5642]">Record</div>
                <div className="font-display text-xl font-bold font-mono-num">
                  {(bestTimes[hud.levelIndex] ?? hud.elapsedTime).toFixed(1)}s
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {hasNextLevel && (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => selectLevel(hud.levelIndex + 1, true)}
                  className="arcade-btn w-full py-3 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-white font-display text-xl font-bold hud-text-stroke-sm cursor-pointer"
                >
                  Niveau {hud.levelIndex + 2} →
                </button>
              )}
              <button
                type="button"
                data-start={!hasNextLevel ? 'true' : undefined}
                onClick={handleFullRestart}
                className="arcade-btn w-full py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-[#2b2118] font-display text-base font-bold cursor-pointer"
              >
                Rejouer ce niveau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODALS ────────────────────────────────────────────────────────── */}
      <LevelSelectModal
        open={levelsOpen}
        onClose={() => setLevelsOpen(false)}
        currentLevel={hud.levelIndex}
        completedLevels={completedLevels}
        bestTimes={bestTimes}
        onSelectLevel={(idx) => selectLevel(idx, true)}
      />

      <GamepadModal
        open={gamepadOpen}
        onClose={() => setGamepadOpen(false)}
        livePad={livePad}
        bindings={gamepadBindings}
        onBindingsChange={setGamepadBindings}
        onTestRumble={() => gamepadRef.current.rumble(260, 0.7, 0.85)}
      />

      <SpritesheetPanel
        open={spritePanelOpen}
        onClose={() => setSpritePanelOpen(false)}
        config={spriteConfig}
        onConfigChange={handleConfigChange}
        onImportFile={handleImportFile}
        valkyrieFrames={valkyrieFrames}
        customFrames={customFrames}
        importError={importError}
      />

      <MultiplayerModal
        open={mpOpen}
        onClose={() => setMpOpen(false)}
        snapshot={mpSnap}
        playerName={mpName}
        onPlayerNameChange={handleMpNameChange}
        initialJoinCode={initialJoinCode}
        currentLevel={hud.levelIndex}
        onHostRoom={handleHostRoom}
        onJoinRoom={handleJoinRoom}
        onStartRoom={handleStartRoom}
        onLeaveRoom={handleLeaveRoom}
      />

      {mpToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] pointer-events-none px-4 py-2 rounded-xl bg-[#0c4a6e] text-white border-2 border-[#2b2118] shadow-[0_3px_0_#2b2118] font-display text-sm font-bold whitespace-nowrap"
        >
          {mpToast}
        </div>
      )}
    </div>
  );
}
