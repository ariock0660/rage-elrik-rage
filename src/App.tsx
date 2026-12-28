import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Car,
  ChevronLeft,
  ChevronRight,
  Coins,
  Feather,
  Flag,
  Flame,
  Gamepad2,
  LayoutGrid,
  ListOrdered,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Shuffle,
  Skull,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { CoinShopModal } from './components/CoinShopModal';
import { DifficultySelector } from './components/DifficultySelector';
import { GamepadModal } from './components/GamepadModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { OutfitColorPicker } from './components/OutfitColorPicker';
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
import { MUSIC_TRACKS, MusicPlayer } from './game/music';
import {
  applyCoinPerk,
  createInitialWorld,
  getHudSnapshot,
  loadLevelIntoWorld,
  resolveRemotePlayerCollisions,
  respawnPlayer,
  restartFullRun,
  stepWorld,
} from './game/physics';
import { renderWorld } from './game/renderer';
import {
  ActionFrames,
  DEFAULT_SPRITESHEET_CONFIG,
  loadValkyrieSprites,
} from './game/sprites';
import {
  CoinPerkId,
  Difficulty,
  HudSnapshot,
  InputState,
  MpProgressionMode,
  OUTFIT_COLORS,
  OutfitColorOption,
  SpritesheetConfig,
  WorldState,
} from './game/types';

const PROGRESS_KEY = 'rage_elrik_rage_progress_v1';
const GAMEPAD_CFG_KEY = 'rage_elrik_rage_gamepad_cfg';
const MP_NAME_KEY = 'rage_elrik_rage_mp_name_v1';
const MUSIC_MUTED_KEY = 'rage_elrik_rage_music_muted_v1';
const DIFFICULTY_KEY = 'rage_elrik_rage_difficulty_v1';
const OUTFIT_KEY = 'rage_elrik_rage_outfit_v1';
const MP_COLLISIONS_KEY = 'rage_elrik_rage_mp_collisions_v1';
const MP_PROGRESSION_KEY = 'rage_elrik_rage_mp_progression_v1';
const COIN_BANK_KEY = 'rage_elrik_rage_coins_v1';

function loadCoinBank(): number {
  try {
    const raw = Number(localStorage.getItem(COIN_BANK_KEY));
    return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

function saveCoinBank(coins: number): void {
  try {
    localStorage.setItem(COIN_BANK_KEY, String(Math.max(0, Math.floor(coins))));
  } catch {
    // ignore storage errors
  }
}

function loadMpProgressionPref(): MpProgressionMode {
  try {
    return localStorage.getItem(MP_PROGRESSION_KEY) === 'random' ? 'random' : 'sequential';
  } catch {
    return 'sequential';
  }
}

function loadOutfitId(): string {
  try {
    const raw = localStorage.getItem(OUTFIT_KEY);
    if (raw && OUTFIT_COLORS.some((c) => c.id === raw)) return raw;
    return OUTFIT_COLORS[0].id;
  } catch {
    return OUTFIT_COLORS[0].id;
  }
}

function getOutfitOption(id: string): OutfitColorOption {
  return OUTFIT_COLORS.find((c) => c.id === id) ?? OUTFIT_COLORS[0];
}

function loadMpCollisionsPref(): boolean {
  try {
    return localStorage.getItem(MP_COLLISIONS_KEY) === '1';
  } catch {
    return false;
  }
}

function loadDifficulty(): Difficulty {
  try {
    const raw = localStorage.getItem(DIFFICULTY_KEY);
    if (raw === 'easy' || raw === 'normal' || raw === 'max') return raw;
    return 'max';
  } catch {
    return 'max';
  }
}

function loadMusicMuted(): boolean {
  try {
    return localStorage.getItem(MUSIC_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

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
    localTintHex: null,
    collisionsEnabled: false,
    difficulty: 'max',
    progressionMode: loadMpProgressionPref(),
    pendingNextLevelIndex: null,
    pendingWinnerName: null,
    pendingAdvanceAt: null,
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
  const initialDifficulty = useRef<Difficulty>(loadDifficulty());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<WorldState>(
    createInitialWorld(initialProgress.current.bestTimes[0] ?? null, 0, initialDifficulty.current)
  );
  const audioRef = useRef<SoundEngine>(new SoundEngine());
  const musicRef = useRef<MusicPlayer | null>(null);
  const gamepadRef = useRef<GamepadPoller>(new GamepadPoller());
  const keysRef = useRef<Set<string>>(new Set());
  const touchRef = useRef({ left: false, right: false, jump: false, jumpJust: false, down: false });
  const jumpQueuedRef = useRef(false);

  const valkyrieFramesRef = useRef<ActionFrames | null>(null);
  const spriteConfigRef = useRef<SpritesheetConfig>({
    ...DEFAULT_SPRITESHEET_CONFIG,
    mode: 'valkyrie',
  });

  const [completedLevels, setCompletedLevels] = useState<number[]>(
    initialProgress.current.completedLevels
  );
  const [bestTimes, setBestTimes] = useState<Record<number, number>>(
    initialProgress.current.bestTimes
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty.current);
  const difficultyRef = useRef<Difficulty>(difficulty);
  difficultyRef.current = difficulty;

  const [gamepadBindings, setGamepadBindings] = useState<GamepadBindings>(loadGamepadBindings);
  useEffect(() => {
    gamepadRef.current.setBindings(gamepadBindings);
    try {
      localStorage.setItem(GAMEPAD_CFG_KEY, JSON.stringify(gamepadBindings));
    } catch {
      // ignore storage errors
    }
  }, [gamepadBindings]);

  const [levelsOpen, setLevelsOpen] = useState(false);
  const [gamepadOpen, setGamepadOpen] = useState(false);
  const [mpOpen, setMpOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [coinBank, setCoinBank] = useState<number>(loadCoinBank);
  const coinBankRef = useRef<number>(coinBank);
  coinBankRef.current = coinBank;
  const [mpName, setMpName] = useState<string>(loadMpName);
  const [outfitId, setOutfitId] = useState<string>(loadOutfitId);
  const outfitRef = useRef<OutfitColorOption>(getOutfitOption(outfitId));
  outfitRef.current = getOutfitOption(outfitId);
  const [mpCollisionsPref, setMpCollisionsPref] = useState<boolean>(loadMpCollisionsPref);
  const mpCollisionsPrefRef = useRef<boolean>(mpCollisionsPref);
  mpCollisionsPrefRef.current = mpCollisionsPref;
  const [mpProgressionPref, setMpProgressionPref] = useState<MpProgressionMode>(loadMpProgressionPref);
  const mpProgressionPrefRef = useRef<MpProgressionMode>(mpProgressionPref);
  mpProgressionPrefRef.current = mpProgressionPref;
  const [initialJoinCode, setInitialJoinCode] = useState<string>('');
  const [mpSnap, setMpSnap] = useState<MpSnapshot>(makeInitialMpSnapshot);
  const [mpToast, setMpToast] = useState<string | null>(null);
  const [advanceCountdownSec, setAdvanceCountdownSec] = useState<number | null>(null);
  const mpRef = useRef<MultiplayerClient | null>(null);
  const mpToastTimerRef = useRef<number | null>(null);

  const anyOverlayOpenRef = useRef(false);
  anyOverlayOpenRef.current = levelsOpen || gamepadOpen || mpOpen || shopOpen;
  const gamepadOpenRef = useRef(false);
  gamepadOpenRef.current = gamepadOpen;

  const [muted, setMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState<boolean>(loadMusicMuted);
  const [musicTrackTitle, setMusicTrackTitle] = useState<string>(MUSIC_TRACKS[0].title);
  const [livePad, setLivePad] = useState<GamepadInputSnapshot>(EMPTY_PAD_SNAP);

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
      })
      .catch(() => {
        // Fallback smoothly to procedural placeholder if images fail
      });
    return () => {
      active = false;
    };
  }, []);

  // Initialize looping 3-track background music player & unlock on first user gesture
  useEffect(() => {
    const player = new MusicPlayer(loadMusicMuted(), (title) => {
      setMusicTrackTitle(title);
    });
    musicRef.current = player;

    const unlockOnGesture = () => {
      player.unlockAndPlay();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { once: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      player.dispose();
      musicRef.current = null;
    };
  }, []);

  const selectLevel = useCallback(
    (idx: number, startPlaying = true, broadcastIfHost = true) => {
      audioRef.current.unlock();
      musicRef.current?.unlockAndPlay();
      keysRef.current.clear();
      jumpQueuedRef.current = false;
      const safeIdx = Math.max(0, Math.min(LEVEL_COUNT - 1, idx));
      const best = bestTimes[safeIdx] ?? null;
      loadLevelIntoWorld(worldRef.current, safeIdx, best, startPlaying, difficultyRef.current);
      setLevelsOpen(false);
      setMpOpen(false);
      pushHudSnapshot();
      if (broadcastIfHost && mpRef.current?.getRole() === 'host' && mpRef.current.isConnected()) {
        mpRef.current.startLevel(safeIdx);
      }
    },
    [bestTimes, pushHudSnapshot]
  );

  const applyDifficultyLocal = useCallback(
    (next: Difficulty, persist: boolean) => {
      setDifficulty(next);
      difficultyRef.current = next;
      if (persist) {
        try {
          localStorage.setItem(DIFFICULTY_KEY, next);
        } catch {
          // ignore storage errors
        }
      }
      const w = worldRef.current;
      const prevMode = w.mode;
      const best = bestTimes[w.levelIndex] ?? null;
      loadLevelIntoWorld(w, w.levelIndex, best, prevMode === 'playing', next);
      if (prevMode === 'paused') {
        w.mode = 'paused';
      } else if (prevMode === 'victory') {
        w.mode = 'title';
      }
      pushHudSnapshot();
    },
    [bestTimes, pushHudSnapshot]
  );

  const applyDifficultyLocalRef = useRef(applyDifficultyLocal);
  applyDifficultyLocalRef.current = applyDifficultyLocal;

  const handleDifficultyChange = useCallback(
    (next: Difficulty) => {
      // Connected guests follow the host's difficulty
      if (mpRef.current?.getRole() === 'guest' && mpRef.current.isConnected()) {
        return;
      }
      applyDifficultyLocal(next, true);
      mpRef.current?.setDifficulty(next);
    },
    [applyDifficultyLocal]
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
      onStartLevel: (levelIndex, roomDifficulty) => {
        applyDifficultyLocalRef.current(roomDifficulty, false);
        selectLevelRef.current(levelIndex, true, false);
      },
      onDifficultySync: (roomDifficulty) => {
        applyDifficultyLocalRef.current(roomDifficulty, false);
      },
      onNotice: showToast,
    });
    mpRef.current = client;
    const savedOutfit = outfitRef.current;
    client.setLocalColor(savedOutfit.hex, savedOutfit.tintHex);
    client.setDifficulty(difficultyRef.current);
    client.setProgressionMode(mpProgressionPrefRef.current);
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

  const handleOutfitChange = useCallback((option: OutfitColorOption) => {
    setOutfitId(option.id);
    outfitRef.current = option;
    try {
      localStorage.setItem(OUTFIT_KEY, option.id);
    } catch {
      // ignore storage errors
    }
    mpRef.current?.setLocalColor(option.hex, option.tintHex);
  }, []);

  const handleCollisionsChange = useCallback((enabled: boolean) => {
    setMpCollisionsPref(enabled);
    mpCollisionsPrefRef.current = enabled;
    try {
      localStorage.setItem(MP_COLLISIONS_KEY, enabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    mpRef.current?.setCollisionsEnabled(enabled);
  }, []);

  const handleProgressionModeChange = useCallback((mode: MpProgressionMode) => {
    setMpProgressionPref(mode);
    mpProgressionPrefRef.current = mode;
    try {
      localStorage.setItem(MP_PROGRESSION_KEY, mode);
    } catch {
      // ignore storage errors
    }
    mpRef.current?.setProgressionMode(mode);
  }, []);

  const handleBuyPerk = useCallback(
    (perk: CoinPerkId) => {
      audioRef.current.unlock();
      const result = applyCoinPerk(worldRef.current, perk, coinBankRef.current);
      setShopFeedback(result.message);
      if (result.ok) {
        coinBankRef.current = result.nextCoins;
        setCoinBank(result.nextCoins);
        saveCoinBank(result.nextCoins);
        audioRef.current.playEvents(worldRef.current.events);
        worldRef.current.events = [];
        pushHudSnapshot();
      }
    },
    [pushHudSnapshot]
  );

  // Live countdown pill ticker when any multiplayer finisher triggers auto-advance
  useEffect(() => {
    if (mpSnap.pendingAdvanceAt === null || mpSnap.pendingNextLevelIndex === null) {
      setAdvanceCountdownSec(null);
      return;
    }
    const update = () => {
      const remMs = (mpSnap.pendingAdvanceAt ?? 0) - Date.now();
      setAdvanceCountdownSec(Math.max(1, Math.ceil(remMs / 1000)));
    };
    update();
    const id = window.setInterval(update, 200);
    return () => window.clearInterval(id);
  }, [mpSnap.pendingAdvanceAt, mpSnap.pendingNextLevelIndex]);

  const handleHostRoom = useCallback((name: string, levelIndex: number) => {
    const opt = outfitRef.current;
    mpRef.current?.hostRoom(name, levelIndex, {
      color: opt.hex,
      tintHex: opt.tintHex,
      collisionsEnabled: mpCollisionsPrefRef.current,
      difficulty: difficultyRef.current,
      progressionMode: mpProgressionPrefRef.current,
    });
  }, []);

  const handleJoinRoom = useCallback((code: string, name: string) => {
    const opt = outfitRef.current;
    mpRef.current?.joinRoom(code, name, {
      color: opt.hex,
      tintHex: opt.tintHex,
    });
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
    musicRef.current?.unlockAndPlay();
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

  const handleToggleMusicMute = useCallback(() => {
    const nextMuted = musicRef.current
      ? musicRef.current.toggleMute()
      : !musicMuted;
    setMusicMuted(nextMuted);
    try {
      localStorage.setItem(MUSIC_MUTED_KEY, nextMuted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [musicMuted]);

  // Support `?autostart=1` and optional `?level=N` (1-indexed) query parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawLevel = Number(params.get('level'));
    if (Number.isFinite(rawLevel) && rawLevel >= 1 && rawLevel <= LEVEL_COUNT) {
      loadLevelIntoWorld(
        worldRef.current,
        Math.floor(rawLevel) - 1,
        null,
        params.get('autostart') === '1',
        difficultyRef.current
      );
    } else if (params.get('autostart') === '1') {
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

      if (e.code === 'KeyN') {
        handleToggleMusicMute();
        return;
      }

      if (e.code === 'Escape') {
        if (anyOverlayOpenRef.current) {
          setLevelsOpen(false);
          setGamepadOpen(false);
          setMpOpen(false);
          setShopOpen(false);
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
      touchRef.current.down = false;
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
  }, [
    handleFullRestart,
    handleInstantRespawn,
    handleToggleMusicMute,
    selectLevel,
    startGame,
    togglePause,
  ]);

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
            loadLevelIntoWorld(world, nextIdx, null, true, difficultyRef.current);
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
        down: keys.has('ArrowDown') || keys.has('KeyS') || touch.down,
      };
      jumpQueuedRef.current = false;
      touch.jumpJust = false;

      if (pad.jumpJustPressed || pad.left || pad.right) {
        audioRef.current.unlock();
        musicRef.current?.unlockAndPlay();
      }

      const rect = canvas.getBoundingClientRect();
      const viewW = Math.max(1, rect.width);
      const viewH = Math.max(1, rect.height);
      const worldViewW = (viewW / Math.max(1, viewH)) * 720;

      if (!anyOverlayOpenRef.current) {
        const wasMode = world.mode;
        const wasDeaths = world.deaths;
        stepWorld(world, input, rawDt, worldViewW);
        if (world.newCoinsEarned > 0) {
          const nextBank = coinBankRef.current + world.newCoinsEarned;
          world.newCoinsEarned = 0;
          coinBankRef.current = nextBank;
          saveCoinBank(nextBank);
          setCoinBank(nextBank);
        }
        audioRef.current.playEvents(world.events);
        gamepadRef.current.playEventRumble(world.events);
        if (world.deaths > wasDeaths) {
          mpRef.current?.notifyEvent('death', undefined, world.levelIndex);
        }
        if (wasMode === 'playing' && world.mode === 'victory') {
          recordVictoryRef.current(world.levelIndex, world.elapsedTime);
          mpRef.current?.notifyEvent('victory', world.elapsedTime, world.levelIndex);
        }
      }

      if (world.mode === 'playing' || world.mode === 'victory') {
        const progressPct =
          world.mode === 'victory'
            ? 100
            : world.level.micro
            ? Math.max(
                0,
                Math.min(
                  99,
                  Math.round(
                    ((world.microLap -
                      1 +
                      (world.microNextGateIdx === 0 &&
                      world.microTrackSeg > world.level.microTrack.length * 0.82
                        ? 0
                        : world.microTrackSeg / Math.max(1, world.level.microTrack.length))) /
                      Math.max(1, world.level.microLaps)) *
                      100
                  )
                )
              )
            : world.level.doodle
            ? Math.max(
                0,
                Math.min(
                  99,
                  Math.round(
                    ((world.level.spawnY - world.player.y) /
                      Math.max(1, world.level.spawnY - world.level.goal.y)) *
                      100
                  )
                )
              )
            : world.level.freefall
            ? Math.max(
                0,
                Math.min(
                  99,
                  Math.round(
                    ((world.player.y + world.player.h - world.level.spawnY) /
                      Math.max(1, world.level.goal.y - world.level.spawnY)) *
                      100
                  )
                )
              )
            : Math.max(
                0,
                Math.min(
                  99,
                  Math.round(
                    ((world.player.x - world.level.spawnX) /
                      Math.max(1, world.level.goal.x - world.level.spawnX)) *
                      100
                  )
                )
              );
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
          carAngle: world.level.micro ? world.carAngle : undefined,
        });
      }

      mpRef.current?.advanceInterpolation(rawDt);
      const interpolatedRemotes = mpRef.current?.getRemotePlayers();
      const collisionsActive = Boolean(mpRef.current?.areCollisionsEnabled());
      if (!anyOverlayOpenRef.current && collisionsActive) {
        resolveRemotePlayerCollisions(world, interpolatedRemotes, true);
      }

      const dpr = canvas.width / viewW;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderWorld(
        ctx,
        world,
        {
          valkyrie: valkyrieFramesRef.current,
          custom: null,
          spriteConfig: spriteConfigRef.current,
          localTintHex: outfitRef.current.tintHex,
          mpCollisions: collisionsActive,
          remotePlayers: interpolatedRemotes,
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

  const hasNextLevel = hud.levelIndex + 1 < LEVEL_COUNT;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#5c94fc]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block w-full h-full"
      />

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
                  {hud.isFreefall && <Wind className="w-3 h-3 text-[#7dd3fc]" />}
                  {hud.isDoodle && <ArrowUp className="w-3 h-3 text-[#86efac] stroke-[3]" />}
                  {hud.isMicro && <Car className="w-3 h-3 text-[#fdba74]" />}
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

              {hud.isMicro && (
                <>
                  <div className="hidden md:block" data-testid="lap-counter">
                    <div className="text-[10px] font-bold tracking-wider uppercase text-[#fde68a] hud-text-stroke-sm leading-none">
                      Tour
                    </div>
                    <div className="font-display text-2xl font-bold leading-none text-[#fde047] font-mono-num hud-text-stroke">
                      {hud.microLap}/{hud.microLaps}
                    </div>
                  </div>
                  <div className="hidden xl:block" data-testid="speed-counter">
                    <div className="text-[10px] font-bold tracking-wider uppercase text-[#bae6fd] hud-text-stroke-sm leading-none">
                      Vitesse
                    </div>
                    <div className="font-display text-xl font-bold leading-none text-[#38bdf8] font-mono-num hud-text-stroke whitespace-nowrap">
                      {hud.carSpeedKmh} <span className="text-xs">km/h</span>
                    </div>
                  </div>
                </>
              )}

              <div className="hidden lg:block w-28">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-white hud-text-stroke-sm leading-none mb-1">
                  <span>
                    {hud.isMicro
                      ? 'Course'
                      : hud.isDoodle
                      ? 'Hauteur'
                      : hud.isFreefall
                      ? 'Chute'
                      : 'Drapeau'}
                  </span>
                  <span className="font-mono-num">{hud.progressPct}%</span>
                </div>
                <div className="h-3 rounded-full bg-[#1e293b]/80 border-2 border-[#181822] overflow-hidden">
                  <div
                    className="h-full bg-[#4ade80] transition-[width] duration-150"
                    style={{ width: `${hud.progressPct}%` }}
                  />
                </div>
              </div>

              {hud.checkpointsTotal > 1 && (
                <div
                  data-testid="checkpoint-counter"
                  className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-md bg-[#181822]/70 border border-white/30 text-white text-[11px] font-bold font-mono-num"
                  title="Checkpoints atteints"
                >
                  <Flag className="w-3 h-3 text-[#38bdf8]" />
                  {hud.checkpointsActivated}/{hud.checkpointsTotal}
                </div>
              )}

              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-coin-button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShopFeedback(null);
                  setShopOpen(true);
                }}
                aria-label="Ouvrir la boutique des pièces"
                title={`Boutique d'or — ${hud.shieldProgress}/${hud.shieldProgressMax} vers un bouclier gratuit`}
                className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#181822]/75 hover:bg-[#181822]/95 border border-[#fde047]/60 text-white text-xs font-bold font-mono-num cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5 text-[#facc15]" />
                <span>{coinBank}</span>
                {hud.shieldCharges > 0 && (
                  <span
                    data-testid="hud-shield-badge"
                    className="inline-flex items-center gap-0.5 pl-1 ml-0.5 border-l border-white/25 text-[#fde047]"
                  >
                    <Shield className="w-3 h-3" />
                    {hud.shieldCharges}
                  </span>
                )}
                {hud.speedBoostActive && (
                  <Feather className="w-3 h-3 text-[#7dd3fc]" />
                )}
              </button>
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
                  handleToggleMusicMute();
                }}
                aria-label={musicMuted ? 'Activer la musique' : 'Couper la musique'}
                aria-pressed={musicMuted}
                title={
                  musicMuted
                    ? 'Activer la musique (N)'
                    : `Couper la musique — ${musicTrackTitle} (N)`
                }
                className={`arcade-btn h-10 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  musicMuted
                    ? 'bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d]'
                    : 'bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center w-4 h-4">
                  <Music className="w-4 h-4" />
                  {musicMuted && (
                    <span
                      aria-hidden="true"
                      className="absolute w-5 h-0.5 bg-[#991b1b] -rotate-45 rounded-full"
                    />
                  )}
                </span>
                <span className="hidden md:inline">
                  {musicMuted ? 'Musique off' : 'Musique'}
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleMute();
                }}
                aria-label={muted ? 'Activer les effets sonores' : 'Couper les effets sonores'}
                aria-pressed={muted}
                title={muted ? 'Activer les effets (M)' : 'Couper les effets (M)'}
                className={`arcade-btn w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer ${
                  muted
                    ? 'bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d]'
                    : 'bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118]'
                }`}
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
              <div className="px-2 py-1 rounded-md bg-[#0c4a6e]/90 border border-white/35 text-white text-[10px] font-bold inline-flex items-center gap-1">
                {mpSnap.progressionMode === 'random' ? (
                  <>
                    <Shuffle className="w-3 h-3 text-[#c4b5fd]" />
                    Aléatoire
                  </>
                ) : (
                  <>
                    <ListOrdered className="w-3 h-3 text-[#7dd3fc]" />
                    À la suite
                  </>
                )}
              </div>
              {mpSnap.collisionsEnabled && (
                <div className="px-2 py-1 rounded-md bg-[#ea580c]/90 border border-white/40 text-white text-[10px] font-bold uppercase tracking-wider">
                  Collisions ON
                </div>
              )}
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
            {!hud.isDoodle && (
              <div className="flex gap-2">
                {hud.isMicro && (
                  <button
                    type="button"
                    aria-label="Freiner ou reculer"
                    onPointerDown={() => {
                      audioRef.current.unlock();
                      touchRef.current.down = true;
                    }}
                    onPointerUp={() => {
                      touchRef.current.down = false;
                    }}
                    onPointerLeave={() => {
                      touchRef.current.down = false;
                    }}
                    onPointerCancel={() => {
                      touchRef.current.down = false;
                    }}
                    className="arcade-btn px-4 h-14 rounded-xl bg-[#ef4444] text-white font-display text-base font-bold"
                  >
                    Frein
                  </button>
                )}
                <button
                  type="button"
                  aria-label={
                    hud.isMicro ? 'Accélérer' : hud.isFreefall ? 'Freiner la chute' : 'Sauter'
                  }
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
                  {hud.isMicro ? 'Gaz' : hud.isFreefall ? 'Frein' : 'Saut'}
                </button>
              </div>
            )}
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
              onClick={() => {
                setShopFeedback(null);
                setShopOpen(true);
              }}
              aria-label="Ouvrir la boutique des pièces"
              className="arcade-btn px-3.5 py-2 rounded-lg bg-[#fef3c7] hover:bg-[#fde68a] text-[#2b2118] text-xs font-bold font-mono-num inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Coins className="w-4 h-4 text-[#d97706]" />
              {coinBank}
            </button>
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
              {LEVEL_COUNT} niveaux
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
              onClick={handleToggleMusicMute}
              aria-label={musicMuted ? 'Activer la musique' : 'Couper la musique'}
              aria-pressed={musicMuted}
              title={
                musicMuted
                  ? 'Activer la musique (N)'
                  : `Couper la musique — ${musicTrackTitle} (N)`
              }
              className={`arcade-btn px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                musicMuted
                  ? 'bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d]'
                  : 'bg-[#fff9eb] hover:bg-[#fef3c7] text-[#2b2118]'
              }`}
            >
              <span className="relative inline-flex items-center justify-center w-4 h-4">
                <Music className="w-4 h-4" />
                {musicMuted && (
                  <span
                    aria-hidden="true"
                    className="absolute w-5 h-0.5 bg-[#991b1b] -rotate-45 rounded-full"
                  />
                )}
              </span>
              {musicMuted ? 'Musique off' : 'Musique'}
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

            <div className="mt-4">
              <DifficultySelector
                value={difficulty}
                onChange={handleDifficultyChange}
                variant="onDark"
              />
            </div>

            <div className="mt-3">
              <OutfitColorPicker
                value={outfitId}
                onChange={handleOutfitChange}
                variant="onDark"
              />
            </div>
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
            <div className="text-xs font-semibold text-[#6b5642] mb-4">
              Niv. {hud.levelIndex + 1}/{LEVEL_COUNT} ({hud.levelName}) · Morts :{' '}
              <span className="font-mono-num">{hud.displayDeaths}</span>
            </div>
            <div className="mb-4">
              <DifficultySelector
                value={difficulty}
                onChange={handleDifficultyChange}
                variant="onLight"
              />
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
                onClick={() => {
                  setShopFeedback(null);
                  setShopOpen(true);
                }}
                className="arcade-btn py-2 rounded-xl bg-[#fef3c7] hover:bg-[#fde68a] text-[#2b2118] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-4 h-4 text-[#d97706]" />
                Boutique ({coinBank})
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
                  ? 'Monde 1 terminé ! Les 10 niveaux sous-terrains en auto-scroll t’attendent.'
                  : hud.levelIndex === 19
                  ? 'Monde 2 terminé ! Place au Monde 3 : Chute libre entre les blocs pic !'
                  : hud.levelIndex === 29
                  ? 'Monde 3 terminé ! Place au Monde 4 : Ascension style Doodle Jump !'
                  : hud.levelIndex === 39
                  ? 'Monde 4 terminé ! Place au Monde 5 : Course Micro Machines ’96 !'
                  : hud.displayDeaths <= 0
                  ? 'Score parfait ! Prêt pour la suite ?'
                  : `${hud.levelName} vaincu — le prochain pique davantage.`
                : `Incroyable ! Tu as survécu aux ${LEVEL_COUNT} niveaux de Rage Elrik Rage !`}
            </p>

            <div className="grid grid-cols-4 gap-1.5 mb-5">
              <div className="rounded-lg bg-[#f3e8d2] border-2 border-[#2b2118]/20 p-2">
                <div className="text-[10px] font-bold uppercase text-[#6b5642]">Morts</div>
                <div className="font-display text-lg font-bold font-mono-num">
                  {hud.displayDeaths}
                </div>
              </div>
              <div className="rounded-lg bg-[#f3e8d2] border-2 border-[#2b2118]/20 p-2">
                <div className="text-[10px] font-bold uppercase text-[#6b5642]">Temps</div>
                <div className="font-display text-lg font-bold font-mono-num">
                  {formatTime(hud.elapsedTime)}
                </div>
              </div>
              <div className="rounded-lg bg-[#f3e8d2] border-2 border-[#2b2118]/20 p-2">
                <div className="text-[10px] font-bold uppercase text-[#6b5642]">Record</div>
                <div className="font-display text-lg font-bold font-mono-num">
                  {(bestTimes[hud.levelIndex] ?? hud.elapsedTime).toFixed(1)}s
                </div>
              </div>
              <div className="rounded-lg bg-[#fef3c7] border-2 border-[#f59e0b]/45 p-2">
                <div className="text-[10px] font-bold uppercase text-[#92400e]">Pièces</div>
                <div className="font-display text-lg font-bold font-mono-num text-[#92400e]">
                  +{hud.coinsCollected}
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
        difficulty={difficulty}
        onDifficultyChange={handleDifficultyChange}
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

      <CoinShopModal
        open={shopOpen}
        onClose={() => setShopOpen(false)}
        coinBank={coinBank}
        shieldCharges={hud.shieldCharges}
        shieldProgress={hud.shieldProgress}
        speedBoostActive={hud.speedBoostActive}
        inLevel={hud.mode !== 'title'}
        feedback={shopFeedback}
        onBuyPerk={handleBuyPerk}
      />

      <MultiplayerModal
        open={mpOpen}
        onClose={() => setMpOpen(false)}
        snapshot={mpSnap}
        playerName={mpName}
        onPlayerNameChange={handleMpNameChange}
        outfitId={outfitId}
        onOutfitChange={handleOutfitChange}
        collisionsEnabled={mpCollisionsPref}
        onCollisionsChange={handleCollisionsChange}
        difficulty={difficulty}
        onDifficultyChange={handleDifficultyChange}
        progressionMode={mpProgressionPref}
        onProgressionModeChange={handleProgressionModeChange}
        initialJoinCode={initialJoinCode}
        currentLevel={hud.levelIndex}
        onHostRoom={handleHostRoom}
        onJoinRoom={handleJoinRoom}
        onStartRoom={handleStartRoom}
        onLeaveRoom={handleLeaveRoom}
      />

      {mpSnap.pendingNextLevelIndex !== null && advanceCountdownSec !== null && (
        <div
          role="status"
          aria-live="assertive"
          data-testid="mp-advance-banner"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[55] pointer-events-none px-5 py-2.5 rounded-xl bg-[#7c3aed] text-white border-3 border-[#2b2118] shadow-[0_4px_0_#2b2118] font-display text-base sm:text-lg font-bold whitespace-nowrap"
        >
          {mpSnap.pendingWinnerName} a fini ! Niveau {mpSnap.pendingNextLevelIndex + 1} dans{' '}
          {advanceCountdownSec}s...
        </div>
      )}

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
