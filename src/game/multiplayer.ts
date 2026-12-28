import Peer, { DataConnection } from 'peerjs';
import { DIFFICULTY_CONFIGS, LEVEL_COUNT, LEVEL_METAS } from './level';
import {
  Difficulty,
  MpConnectionStatus,
  MpPlayerInfo,
  MpProgressionMode,
  MpRole,
  PlayerAction,
  RemotePlayerState,
} from './types';

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;
export const MAX_GUESTS = 4; // Host + up to 4 friends = 5 players total
export const MAX_PLAYERS = MAX_GUESTS + 1;
export const PEER_ID_PREFIX = 'rage-elrik-rage-room-';

export const STATE_SEND_INTERVAL_MS = 33; // ~30 Hz fast position updates
export const HOST_BATCH_INTERVAL_MS = 33; // ~30 Hz relay (no React re-render spam)
export const ROSTER_SYNC_INTERVAL_MS = 500; // 2 Hz leaderboard/UI refresh
export const MAX_EXTRAPOLATION_SEC = 0.12; // Clamp dead-reckoning to avoid overshoot
export const SNAP_DISTANCE_PX = 180; // Snap instead of gliding across respawns/teleports
export const AUTO_ADVANCE_DELAY_MS = 3000; // Brief celebration before auto-chaining next level

export const PLAYER_COLORS = [
  '#38bdf8', // Sky blue (Host)
  '#34d399', // Emerald
  '#f472b6', // Pink
  '#fbbf24', // Amber
  '#a78bfa', // Violet
];

export interface LocalSyncPayload {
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
}

export type MpMessage =
  | { type: 'hello'; name: string; color?: string; tintHex?: string | null }
  | {
      type: 'welcome';
      playerId: string;
      color: string;
      tintHex: string | null;
      roomCode: string;
      levelIndex: number;
      roundId: number;
      roster: MpPlayerInfo[];
      started: boolean;
      collisionsEnabled: boolean;
      difficulty: Difficulty;
      progressionMode: MpProgressionMode;
    }
  | { type: 'full'; reason: string }
  | { type: 'roster'; roster: MpPlayerInfo[] }
  | {
      type: 'settings';
      collisionsEnabled?: boolean;
      difficulty?: Difficulty;
      progressionMode?: MpProgressionMode;
    }
  | { type: 'color'; playerId?: string; color: string; tintHex: string | null }
  | {
      type: 'start';
      levelIndex: number;
      roundId: number;
      startedAt: number;
      collisionsEnabled: boolean;
      difficulty: Difficulty;
      progressionMode: MpProgressionMode;
    }
  | {
      type: 'advance';
      winnerName: string;
      nextLevelIndex: number;
      delayMs: number;
      roundId: number;
    }
  | { type: 'state'; state: RemotePlayerState }
  | { type: 'batch'; states: RemotePlayerState[] }
  | {
      type: 'event';
      playerId: string;
      name: string;
      kind: 'death' | 'victory';
      time?: number;
      levelIndex?: number;
      roundId?: number;
    };

export interface MpSnapshot {
  role: MpRole;
  status: MpConnectionStatus;
  roomCode: string;
  localId: string;
  localName: string;
  localColor: string;
  localTintHex: string | null;
  collisionsEnabled: boolean;
  difficulty: Difficulty;
  progressionMode: MpProgressionMode;
  pendingNextLevelIndex: number | null;
  pendingWinnerName: string | null;
  pendingAdvanceAt: number | null;
  roster: MpPlayerInfo[];
  error: string | null;
  lastNotice: string | null;
  isGitHubPages: boolean;
  autoActivated: boolean;
}

export interface MpCallbacks {
  onSnapshot: (snap: MpSnapshot) => void;
  onStartLevel: (levelIndex: number, difficulty: Difficulty) => void;
  onDifficultySync?: (difficulty: Difficulty) => void;
  onNotice?: (text: string) => void;
}

export interface InterpolatedRemoteEntry {
  renderX: number;
  renderY: number;
  renderAnimTime: number;
  renderIdleTime: number;
  renderRunDist: number;
  levelIndex: number;
}

// ── Pure helpers (unit-tested) ──────────────────────────────────────────────

export function generateRoomCode(rng: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const idx = Math.floor(rng() * ROOM_CODE_ALPHABET.length) % ROOM_CODE_ALPHABET.length;
    out += ROOM_CODE_ALPHABET[idx];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function peerIdFromCode(code: string): string {
  return `${PEER_ID_PREFIX}${normalizeRoomCode(code)}`;
}

export function isGitHubPagesHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  return h.endsWith('.github.io') || h === 'github.io';
}

export function parseRoomCodeFromUrl(search: string, hash = ''): string | null {
  try {
    const params = new URLSearchParams(search);
    const direct = params.get('room');
    if (direct) {
      const clean = normalizeRoomCode(direct);
      if (clean.length === ROOM_CODE_LENGTH) return clean;
    }
    const hashQueryIdx = hash.indexOf('?');
    if (hashQueryIdx >= 0) {
      const hashParams = new URLSearchParams(hash.slice(hashQueryIdx + 1));
      const fromHash = hashParams.get('room');
      if (fromHash) {
        const clean = normalizeRoomCode(fromHash);
        if (clean.length === ROOM_CODE_LENGTH) return clean;
      }
    }
  } catch {
    // ignore malformed URLs
  }
  return null;
}

export function isMultiplayerAutoEnabled(hostname: string, search: string, hash = ''): boolean {
  if (isGitHubPagesHost(hostname)) return true;
  if (parseRoomCodeFromUrl(search, hash) !== null) return true;
  try {
    const params = new URLSearchParams(search);
    return params.get('mp') === '1';
  } catch {
    return false;
  }
}

export function buildInviteUrl(origin: string, pathname: string, code: string): string {
  const cleanCode = normalizeRoomCode(code);
  const safePath = pathname || '/';
  return `${origin}${safePath}?room=${cleanCode}`;
}

export function canAcceptGuest(currentGuestCount: number): boolean {
  return currentGuestCount < MAX_GUESTS;
}

/**
 * Picks the next multiplayer level index according to the host's progression mode.
 * Sequential wraps cleanly after the final level; random always avoids repeating the current level.
 */
export function pickNextLevelIndex(
  currentIndex: number,
  mode: MpProgressionMode,
  totalLevels: number = LEVEL_COUNT,
  rng: () => number = Math.random
): number {
  if (totalLevels <= 1) return 0;
  const safeCurrent = ((Math.floor(currentIndex) % totalLevels) + totalLevels) % totalLevels;
  if (mode === 'sequential') {
    return (safeCurrent + 1) % totalLevels;
  }
  const offset = 1 + (Math.floor(rng() * (totalLevels - 1)) % (totalLevels - 1));
  return (safeCurrent + offset) % totalLevels;
}

/**
 * Idempotency guard ensuring only the first valid victory in the current round
 * triggers the automatic level advance (ignoring stale packets or simultaneous finishers).
 */
export function canTriggerAutoAdvance(
  currentRoundId: number,
  alreadyAdvancedRoundId: number,
  currentLevelIndex: number,
  eventRoundId?: number,
  eventLevelIndex?: number
): boolean {
  if (alreadyAdvancedRoundId === currentRoundId) return false;
  if (eventRoundId !== undefined && eventRoundId !== currentRoundId) return false;
  if (eventLevelIndex !== undefined && eventLevelIndex !== currentLevelIndex) return false;
  return true;
}

/**
 * Inserts/updates remote player state while discarding stale out-of-order packets
 * when monotonic sequence numbers (`seq`) are present.
 */
export function upsertRemotePlayer(
  map: Map<string, RemotePlayerState>,
  incoming: RemotePlayerState,
  now: number
): RemotePlayerState {
  const existing = map.get(incoming.id);
  if (
    existing &&
    typeof existing.seq === 'number' &&
    typeof incoming.seq === 'number' &&
    incoming.seq < existing.seq &&
    existing.seq - incoming.seq < 10000 // Guard against manual reconnect/reset
  ) {
    return existing;
  }
  const next: RemotePlayerState = {
    ...incoming,
    lastUpdated: now,
  };
  map.set(incoming.id, next);
  return next;
}

/**
 * Smoothly advances visual coordinates of all remote players every render frame
 * using clamped velocity dead-reckoning + exponential smoothing (snaps on respawns).
 */
export function advanceRemoteInterpolation(
  interpMap: Map<string, InterpolatedRemoteEntry>,
  remoteMap: Map<string, RemotePlayerState>,
  localId: string,
  dt: number,
  now: number
): void {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const blend = 1 - Math.exp(-18 * safeDt);

  // Drop stale visual entries
  for (const id of Array.from(interpMap.keys())) {
    if (!remoteMap.has(id) || id === localId) {
      interpMap.delete(id);
    }
  }

  for (const [id, st] of remoteMap) {
    if (id === localId) continue;

    const ageSec = Math.max(0, Math.min(MAX_EXTRAPOLATION_SEC, (now - st.lastUpdated) / 1000));
    const predX = st.dead ? st.x : st.x + st.vx * ageSec;
    const predY = st.dead ? st.y : st.y + st.vy * ageSec;

    const entry = interpMap.get(id);
    if (!entry || entry.levelIndex !== st.levelIndex) {
      interpMap.set(id, {
        renderX: st.x,
        renderY: st.y,
        renderAnimTime: st.animTime,
        renderIdleTime: st.idleTime,
        renderRunDist: st.runDist,
        levelIndex: st.levelIndex,
      });
      continue;
    }

    const dx = predX - entry.renderX;
    const dy = predY - entry.renderY;
    if (dx * dx + dy * dy > SNAP_DISTANCE_PX * SNAP_DISTANCE_PX) {
      entry.renderX = st.x;
      entry.renderY = st.y;
    } else {
      entry.renderX += dx * blend;
      entry.renderY += dy * blend;
    }

    entry.renderAnimTime = st.animTime + (st.dead ? 0 : safeDt * 0.5);
    entry.renderIdleTime = st.idleTime + (!st.dead && st.grounded && Math.abs(st.vx) < 12 ? safeDt : 0);
    if (st.action === 'run' && !st.dead) {
      entry.renderRunDist += Math.abs(st.vx) * safeDt;
    } else {
      entry.renderRunDist = st.runDist;
    }
  }
}

function sanitizePlayerName(raw: string, fallback: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 14);
  return trimmed.length > 0 ? trimmed : fallback;
}

// ── WebRTC PeerJS P2P Client (Dual-channel + Interpolation) ─────────────────

export class MultiplayerClient {
  private peer: Peer | null = null;
  private hostControlConn: DataConnection | null = null;
  private hostStateConn: DataConnection | null = null;
  private guestControlConns = new Map<string, DataConnection>();
  private guestStateConns = new Map<string, DataConnection>();
  private guestInfo = new Map<string, MpPlayerInfo>();
  private remoteStates = new Map<string, RemotePlayerState>();
  private interpStates = new Map<string, InterpolatedRemoteEntry>();

  private role: MpRole = 'none';
  private status: MpConnectionStatus = 'idle';
  private roomCode = '';
  private localId = 'local';
  private localName = 'Elrik';
  private localColor = PLAYER_COLORS[0];
  private localTintHex: string | null = null;
  private collisionsEnabled = false;
  private difficulty: Difficulty = 'max';
  private progressionMode: MpProgressionMode = 'sequential';
  private currentLevelIndex = 0;
  private roundId = 1;
  private advanceTriggeredForRound = -1;
  private pendingNextLevelIndex: number | null = null;
  private pendingWinnerName: string | null = null;
  private pendingAdvanceAt: number | null = null;
  private autoAdvanceTimer: number | null = null;
  private started = false;
  private error: string | null = null;
  private lastNotice: string | null = null;
  private roster: MpPlayerInfo[] = [];

  private localSeq = 0;
  private lastSendAt = 0;
  private lastHeartbeatAt = 0;
  private lastSentSig = '';
  private lastRosterDirty = false;
  private lastLocalState: RemotePlayerState | null = null;
  private broadcastTimer: number | null = null;
  private rosterTimer: number | null = null;

  private readonly callbacks: MpCallbacks;
  private readonly onGhPages: boolean;
  private readonly autoActivated: boolean;

  constructor(callbacks: MpCallbacks) {
    this.callbacks = callbacks;
    if (typeof window !== 'undefined') {
      this.onGhPages = isGitHubPagesHost(window.location.hostname);
      this.autoActivated = isMultiplayerAutoEnabled(
        window.location.hostname,
        window.location.search,
        window.location.hash
      );
    } else {
      this.onGhPages = false;
      this.autoActivated = false;
    }
  }

  public getSnapshot(): MpSnapshot {
    return {
      role: this.role,
      status: this.status,
      roomCode: this.roomCode,
      localId: this.localId,
      localName: this.localName,
      localColor: this.localColor,
      localTintHex: this.localTintHex,
      collisionsEnabled: this.collisionsEnabled,
      difficulty: this.difficulty,
      progressionMode: this.progressionMode,
      pendingNextLevelIndex: this.pendingNextLevelIndex,
      pendingWinnerName: this.pendingWinnerName,
      pendingAdvanceAt: this.pendingAdvanceAt,
      roster: this.roster.map((r) => ({ ...r })),
      error: this.error,
      lastNotice: this.lastNotice,
      isGitHubPages: this.onGhPages,
      autoActivated: this.autoActivated,
    };
  }

  public areCollisionsEnabled(): boolean {
    return this.status === 'connected' && this.collisionsEnabled;
  }

  public advanceInterpolation(dt: number): void {
    if (this.status !== 'connected' || this.remoteStates.size === 0) return;
    advanceRemoteInterpolation(
      this.interpStates,
      this.remoteStates,
      this.localId,
      dt,
      performance.now()
    );
  }

  public getRemotePlayers(): RemotePlayerState[] {
    if (this.remoteStates.size === 0) return [];
    const out: RemotePlayerState[] = [];
    const now = performance.now();
    for (const [id, st] of this.remoteStates) {
      if (id === this.localId) continue;
      if (now - st.lastUpdated > 12000) continue;
      const interp = this.interpStates.get(id);
      if (interp && interp.levelIndex === st.levelIndex) {
        out.push({
          ...st,
          x: interp.renderX,
          y: interp.renderY,
          animTime: interp.renderAnimTime,
          idleTime: interp.renderIdleTime,
          runDist: interp.renderRunDist,
        });
      } else {
        out.push(st);
      }
    }
    return out;
  }

  public getRole(): MpRole {
    return this.role;
  }

  public isConnected(): boolean {
    return this.status === 'connected';
  }

  public setLocalColor(colorHex: string, tintHex: string | null): void {
    this.localColor = colorHex;
    this.localTintHex = tintHex;

    if (this.status === 'connected') {
      if (this.role === 'host') {
        this.rebuildHostRoster();
        this.broadcastControl({
          type: 'color',
          playerId: this.localId,
          color: colorHex,
          tintHex,
        });
        this.broadcastRoster();
      } else if (this.hostControlConn?.open) {
        try {
          this.hostControlConn.send({
            type: 'color',
            color: colorHex,
            tintHex,
          } satisfies MpMessage);
        } catch {
          // ignore transient error
        }
      }
    }

    this.emitSnapshot();
  }

  public setCollisionsEnabled(enabled: boolean): void {
    if (this.role !== 'host') return;
    this.collisionsEnabled = enabled;
    if (this.status === 'connected') {
      this.broadcastControl({ type: 'settings', collisionsEnabled: enabled });
      this.setNotice(
        enabled
          ? 'Collisions entre joueurs activées !'
          : 'Mode fantôme (sans collisions).'
      );
    } else {
      this.emitSnapshot();
    }
  }

  public setDifficulty(difficulty: Difficulty): void {
    if (this.role !== 'host') {
      this.difficulty = difficulty;
      return;
    }
    this.difficulty = difficulty;
    if (this.status === 'connected') {
      this.broadcastControl({ type: 'settings', difficulty });
      this.setNotice(`Difficulté du salon : ${DIFFICULTY_CONFIGS[difficulty].label} !`);
    } else {
      this.emitSnapshot();
    }
  }

  public setProgressionMode(mode: MpProgressionMode): void {
    if (this.role !== 'host' && this.status === 'connected') {
      return;
    }
    this.progressionMode = mode;
    if (this.status === 'connected' && this.role === 'host') {
      this.broadcastControl({ type: 'settings', progressionMode: mode });
      this.setNotice(
        mode === 'random'
          ? 'Enchaînement : niveaux aléatoires !'
          : 'Enchaînement : niveaux à la suite !'
      );
    } else {
      this.emitSnapshot();
    }
  }

  private clearAutoAdvance(): void {
    if (this.autoAdvanceTimer !== null) {
      window.clearTimeout(this.autoAdvanceTimer);
      this.autoAdvanceTimer = null;
    }
    this.pendingNextLevelIndex = null;
    this.pendingWinnerName = null;
    this.pendingAdvanceAt = null;
  }

  private triggerHostAutoAdvance(
    winnerName: string,
    eventLevelIndex?: number,
    eventRoundId?: number
  ): void {
    if (this.role !== 'host' || this.status !== 'connected') return;
    if (
      !canTriggerAutoAdvance(
        this.roundId,
        this.advanceTriggeredForRound,
        this.currentLevelIndex,
        eventRoundId,
        eventLevelIndex
      )
    ) {
      return;
    }

    this.advanceTriggeredForRound = this.roundId;
    const nextIdx = pickNextLevelIndex(
      this.currentLevelIndex,
      this.progressionMode,
      LEVEL_COUNT
    );
    const nextName = LEVEL_METAS[nextIdx]?.name ?? `Niveau ${nextIdx + 1}`;
    const roundAtSchedule = this.roundId;

    this.clearAutoAdvance();
    this.pendingNextLevelIndex = nextIdx;
    this.pendingWinnerName = winnerName;
    this.pendingAdvanceAt = Date.now() + AUTO_ADVANCE_DELAY_MS;

    this.broadcastControl({
      type: 'advance',
      winnerName,
      nextLevelIndex: nextIdx,
      delayMs: AUTO_ADVANCE_DELAY_MS,
      roundId: roundAtSchedule,
    });
    this.setNotice(
      `${winnerName} a fini ! Niv. ${nextIdx + 1} (${nextName}) dans 3s...`
    );

    this.autoAdvanceTimer = window.setTimeout(() => {
      if (
        this.role !== 'host' ||
        this.status !== 'connected' ||
        this.roundId !== roundAtSchedule
      ) {
        return;
      }
      this.startLevel(nextIdx);
      this.callbacks.onStartLevel(nextIdx, this.difficulty);
    }, AUTO_ADVANCE_DELAY_MS);
  }

  private emitSnapshot(): void {
    this.callbacks.onSnapshot(this.getSnapshot());
  }

  private setNotice(text: string): void {
    this.lastNotice = text;
    this.callbacks.onNotice?.(text);
    this.emitSnapshot();
  }

  private makePeer(id?: string): Peer {
    const config = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    };
    return id ? new Peer(id, { debug: 0, config }) : new Peer({ debug: 0, config });
  }

  public hostRoom(
    playerName: string,
    levelIndex: number,
    options?: {
      color?: string;
      tintHex?: string | null;
      collisionsEnabled?: boolean;
      difficulty?: Difficulty;
      progressionMode?: MpProgressionMode;
    }
  ): void {
    this.leave();
    this.role = 'host';
    this.status = 'connecting';
    this.roomCode = generateRoomCode();
    this.localId = 'host';
    this.localName = sanitizePlayerName(playerName, 'Hôte');
    this.localColor = options?.color ?? this.localColor ?? PLAYER_COLORS[0];
    this.localTintHex = options?.tintHex !== undefined ? options.tintHex : this.localTintHex;
    this.collisionsEnabled = options?.collisionsEnabled ?? this.collisionsEnabled;
    this.difficulty = options?.difficulty ?? this.difficulty;
    this.progressionMode = options?.progressionMode ?? this.progressionMode;
    this.currentLevelIndex = levelIndex;
    this.roundId = 1;
    this.advanceTriggeredForRound = -1;
    this.started = false;
    this.error = null;
    this.rebuildHostRoster();
    this.emitSnapshot();

    const peerId = peerIdFromCode(this.roomCode);
    let peer: Peer;
    try {
      peer = this.makePeer(peerId);
    } catch {
      this.status = 'error';
      this.error = 'Impossible d’initialiser WebRTC sur ce navigateur.';
      this.emitSnapshot();
      return;
    }
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer) return;
      this.status = 'connected';
      this.error = null;
      this.rebuildHostRoster();
      this.setNotice(`Salon ${this.roomCode} prêt ! Partage le code à tes amis (max 4).`);
      this.startHostBroadcastLoop();
    });

    peer.on('connection', (conn) => {
      this.handleIncomingGuestConn(conn);
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      const msg =
        err.type === 'unavailable-id'
          ? 'Ce code de salon est déjà utilisé, réessaie.'
          : err.type === 'network'
          ? 'Réseau indisponible pour PeerJS (vérifie ta connexion).'
          : `Erreur P2P : ${err.message || err.type}`;
      this.status = 'error';
      this.error = msg;
      this.emitSnapshot();
    });
  }

  private pickFreeColor(): string {
    const used = new Set<string>([this.localColor]);
    for (const info of this.guestInfo.values()) {
      used.add(info.color);
    }
    for (const c of PLAYER_COLORS) {
      if (!used.has(c)) return c;
    }
    return PLAYER_COLORS[this.guestInfo.size % PLAYER_COLORS.length];
  }

  private handleIncomingGuestConn(conn: DataConnection): void {
    const isStateChannel = conn.label === 'state';
    const guestId = conn.peer;

    conn.on('open', () => {
      if (isStateChannel) {
        // Fast unreliable position channel (only keep for known/accepted guests)
        if (!canAcceptGuest(this.guestControlConns.size) && !this.guestControlConns.has(guestId)) {
          conn.close();
          return;
        }
        this.guestStateConns.set(guestId, conn);
        conn.on('data', (raw) => {
          const msg = raw as MpMessage;
          if (!msg || msg.type !== 'state') return;
          this.handleHostStateMessage(guestId, msg.state);
        });
        conn.on('close', () => {
          if (this.guestStateConns.get(guestId) === conn) {
            this.guestStateConns.delete(guestId);
          }
        });
        return;
      }

      // Reliable control channel
      if (!canAcceptGuest(this.guestControlConns.size) && !this.guestControlConns.has(guestId)) {
        conn.send({
          type: 'full',
          reason: `Salon complet (${MAX_PLAYERS} joueurs maximum).`,
        } satisfies MpMessage);
        setTimeout(() => conn.close(), 150);
        return;
      }

      this.guestControlConns.set(guestId, conn);

      conn.on('data', (raw) => {
        const msg = raw as MpMessage;
        if (!msg || typeof msg !== 'object') return;
        this.handleHostControlMessage(guestId, conn, msg);
      });

      const onDrop = () => {
        if (this.guestControlConns.get(guestId) !== conn) return;
        const info = this.guestInfo.get(guestId);
        this.guestControlConns.delete(guestId);
        this.guestStateConns.get(guestId)?.close();
        this.guestStateConns.delete(guestId);
        this.guestInfo.delete(guestId);
        this.remoteStates.delete(guestId);
        this.interpStates.delete(guestId);
        this.rebuildHostRoster();
        this.broadcastRoster();
        if (info) {
          this.setNotice(`${info.name} a quitté le salon.`);
        } else {
          this.emitSnapshot();
        }
      };

      conn.on('close', onDrop);
      conn.on('error', onDrop);
    });
  }

  private handleHostStateMessage(guestId: string, incoming: RemotePlayerState): void {
    const info = this.guestInfo.get(guestId);
    if (!info) return;
    const stamped: RemotePlayerState = {
      ...incoming,
      id: guestId,
      name: info.name,
      color: info.color,
      tintHex: info.tintHex,
    };
    const saved = upsertRemotePlayer(this.remoteStates, stamped, performance.now());
    if (
      info.deaths !== saved.deaths ||
      info.progressPct !== saved.progressPct ||
      info.levelIndex !== saved.levelIndex ||
      info.finished !== saved.finished
    ) {
      info.deaths = saved.deaths;
      info.progressPct = saved.progressPct;
      info.levelIndex = saved.levelIndex;
      info.finished = saved.finished;
      info.finishTime = saved.finishTime;
      this.rebuildHostRoster();
      this.lastRosterDirty = true;
    }
  }

  private handleHostControlMessage(guestId: string, conn: DataConnection, msg: MpMessage): void {
    if (msg.type === 'hello') {
      const color = msg.color || this.pickFreeColor();
      const tintHex = msg.tintHex !== undefined ? msg.tintHex : color;
      const name = sanitizePlayerName(msg.name, `Ami ${this.guestInfo.size + 1}`);
      const info: MpPlayerInfo = {
        id: guestId,
        name,
        color,
        tintHex,
        isHost: false,
        deaths: 0,
        progressPct: 0,
        levelIndex: this.currentLevelIndex,
        finished: false,
        finishTime: null,
      };
      this.guestInfo.set(guestId, info);
      this.rebuildHostRoster();

      const welcome: MpMessage = {
        type: 'welcome',
        playerId: guestId,
        color,
        tintHex,
        roomCode: this.roomCode,
        levelIndex: this.currentLevelIndex,
        roundId: this.roundId,
        roster: this.roster,
        started: this.started,
        collisionsEnabled: this.collisionsEnabled,
        difficulty: this.difficulty,
        progressionMode: this.progressionMode,
      };
      conn.send(welcome);
      this.broadcastRoster();
      this.setNotice(`${name} a rejoint le salon !`);
      return;
    }

    if (msg.type === 'color') {
      const info = this.guestInfo.get(guestId);
      if (!info) return;
      info.color = msg.color;
      info.tintHex = msg.tintHex;
      const rs = this.remoteStates.get(guestId);
      if (rs) {
        rs.color = msg.color;
        rs.tintHex = msg.tintHex;
      }
      this.rebuildHostRoster();
      this.broadcastRoster();
      this.emitSnapshot();
      return;
    }

    // Fallback if guest sends state over control channel before unreliable channel opens
    if (msg.type === 'state') {
      this.handleHostStateMessage(guestId, msg.state);
      return;
    }

    if (msg.type === 'event') {
      const info = this.guestInfo.get(guestId);
      if (!info) return;
      this.broadcastControl({
        ...msg,
        playerId: guestId,
        name: info.name,
      });
      if (msg.kind === 'victory') {
        this.triggerHostAutoAdvance(info.name, msg.levelIndex, msg.roundId);
      }
    }
  }

  private rebuildHostRoster(): void {
    const hostEntry: MpPlayerInfo = {
      id: this.localId,
      name: this.localName,
      color: this.localColor,
      tintHex: this.localTintHex,
      isHost: true,
      deaths: this.lastLocalState?.deaths ?? 0,
      progressPct: this.lastLocalState?.progressPct ?? 0,
      levelIndex: this.currentLevelIndex,
      finished: this.lastLocalState?.finished ?? false,
      finishTime: this.lastLocalState?.finishTime ?? null,
    };
    this.roster = [hostEntry, ...Array.from(this.guestInfo.values())];
  }

  private broadcastControl(msg: MpMessage): void {
    for (const conn of this.guestControlConns.values()) {
      if (conn.open) {
        try {
          conn.send(msg);
        } catch {
          // ignore transient send errors
        }
      }
    }
  }

  private broadcastStateBatch(states: RemotePlayerState[]): void {
    const msg: MpMessage = { type: 'batch', states };
    for (const [guestId, ctrlConn] of this.guestControlConns) {
      const fastConn = this.guestStateConns.get(guestId);
      const target = fastConn && fastConn.open ? fastConn : ctrlConn;
      if (target.open) {
        try {
          target.send(msg);
        } catch {
          // ignore transient send errors
        }
      }
    }
  }

  private broadcastRoster(): void {
    this.broadcastControl({ type: 'roster', roster: this.roster });
  }

  private startHostBroadcastLoop(): void {
    if (this.broadcastTimer !== null) {
      window.clearInterval(this.broadcastTimer);
    }
    if (this.rosterTimer !== null) {
      window.clearInterval(this.rosterTimer);
    }

    // High-frequency (~30 Hz) lightweight position relay ONLY (zero React re-renders!)
    this.broadcastTimer = window.setInterval(() => {
      if (this.role !== 'host' || this.guestControlConns.size === 0) return;
      const states: RemotePlayerState[] = [];
      if (this.lastLocalState) {
        states.push(this.lastLocalState);
      }
      for (const st of this.remoteStates.values()) {
        states.push(st);
      }
      if (states.length > 0) {
        this.broadcastStateBatch(states);
      }
    }, HOST_BATCH_INTERVAL_MS);

    // Low-frequency (2 Hz) roster & UI refresh ONLY when values changed
    this.rosterTimer = window.setInterval(() => {
      if (this.role !== 'host' || !this.lastRosterDirty) return;
      this.lastRosterDirty = false;
      this.broadcastRoster();
      this.emitSnapshot();
    }, ROSTER_SYNC_INTERVAL_MS);
  }

  public joinRoom(
    rawCode: string,
    playerName: string,
    options?: { color?: string; tintHex?: string | null }
  ): void {
    const code = normalizeRoomCode(rawCode);
    if (code.length !== ROOM_CODE_LENGTH) {
      this.error = `Saisis un code valide à ${ROOM_CODE_LENGTH} caractères.`;
      this.status = 'error';
      this.emitSnapshot();
      return;
    }

    this.leave();
    this.role = 'guest';
    this.status = 'connecting';
    this.roomCode = code;
    this.localName = sanitizePlayerName(playerName, 'Viking');
    this.localColor = options?.color ?? this.localColor ?? PLAYER_COLORS[1];
    this.localTintHex = options?.tintHex !== undefined ? options.tintHex : this.localTintHex;
    this.error = null;
    this.emitSnapshot();

    let peer: Peer;
    try {
      peer = this.makePeer();
    } catch {
      this.status = 'error';
      this.error = 'Impossible d’initialiser WebRTC sur ce navigateur.';
      this.emitSnapshot();
      return;
    }
    this.peer = peer;

    peer.on('open', (myId) => {
      if (this.peer !== peer) return;
      this.localId = myId;
      const targetPeerId = peerIdFromCode(code);

      // 1. Reliable control channel for lobby, settings, colors, events & start
      const ctrlConn = peer.connect(targetPeerId, { label: 'control', reliable: true });
      this.hostControlConn = ctrlConn;

      ctrlConn.on('open', () => {
        if (this.hostControlConn !== ctrlConn) return;
        ctrlConn.send({
          type: 'hello',
          name: this.localName,
          color: this.localColor,
          tintHex: this.localTintHex,
        } satisfies MpMessage);
      });

      ctrlConn.on('data', (raw) => {
        const msg = raw as MpMessage;
        if (!msg || typeof msg !== 'object') return;
        this.handleGuestMessage(msg);
      });

      ctrlConn.on('close', () => {
        if (this.hostControlConn !== ctrlConn) return;
        this.status = 'error';
        this.error = 'Connexion perdue avec l’hôte.';
        this.remoteStates.clear();
        this.interpStates.clear();
        this.emitSnapshot();
      });

      ctrlConn.on('error', () => {
        if (this.hostControlConn !== ctrlConn) return;
        this.status = 'error';
        this.error = 'Impossible de joindre ce salon.';
        this.emitSnapshot();
      });

      // 2. Fast unordered unreliable channel for smooth 30 Hz position updates
      const stateConn = peer.connect(targetPeerId, { label: 'state', reliable: false });
      this.hostStateConn = stateConn;

      stateConn.on('data', (raw) => {
        const msg = raw as MpMessage;
        if (!msg || msg.type !== 'batch') return;
        this.handleGuestBatch(msg.states);
      });
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      this.status = 'error';
      this.error =
        err.type === 'peer-unavailable'
          ? `Salon ${code} introuvable (vérifie le code et que l’hôte est ouvert).`
          : `Erreur P2P : ${err.message || err.type}`;
      this.emitSnapshot();
    });
  }

  private handleGuestBatch(states: RemotePlayerState[]): void {
    const now = performance.now();
    for (const st of states) {
      if (st.id === this.localId) continue;
      upsertRemotePlayer(this.remoteStates, st, now);
    }
  }

  private handleGuestMessage(msg: MpMessage): void {
    if (msg.type === 'full') {
      this.status = 'error';
      this.error = msg.reason;
      this.leave(true);
      return;
    }

    if (msg.type === 'welcome') {
      this.status = 'connected';
      this.localId = msg.playerId;
      this.localColor = msg.color;
      this.localTintHex = msg.tintHex;
      this.roomCode = msg.roomCode;
      this.currentLevelIndex = msg.levelIndex;
      this.roundId = msg.roundId;
      this.collisionsEnabled = msg.collisionsEnabled;
      this.difficulty = msg.difficulty;
      this.progressionMode = msg.progressionMode ?? 'sequential';
      this.roster = msg.roster;
      this.error = null;
      this.callbacks.onDifficultySync?.(msg.difficulty);
      this.setNotice(`Connecté au salon ${msg.roomCode} (${DIFFICULTY_CONFIGS[msg.difficulty].label}) !`);
      if (msg.started) {
        this.callbacks.onStartLevel(msg.levelIndex, msg.difficulty);
      }
      return;
    }

    if (msg.type === 'settings') {
      const notices: string[] = [];
      if (msg.collisionsEnabled !== undefined) {
        this.collisionsEnabled = msg.collisionsEnabled;
        notices.push(
          msg.collisionsEnabled
            ? 'Collisions activées !'
            : 'Mode fantôme (sans collisions).'
        );
      }
      if (msg.difficulty !== undefined) {
        this.difficulty = msg.difficulty;
        this.callbacks.onDifficultySync?.(msg.difficulty);
        notices.push(`Difficulté : ${DIFFICULTY_CONFIGS[msg.difficulty].label}.`);
      }
      if (msg.progressionMode !== undefined) {
        this.progressionMode = msg.progressionMode;
        notices.push(
          msg.progressionMode === 'random'
            ? 'Enchaînement : Aléatoire.'
            : 'Enchaînement : À la suite.'
        );
      }
      if (notices.length > 0) {
        this.setNotice(`L’hôte : ${notices.join(' ')}`);
      } else {
        this.emitSnapshot();
      }
      return;
    }

    if (msg.type === 'roster') {
      this.roster = msg.roster;
      this.emitSnapshot();
      return;
    }

    if (msg.type === 'start') {
      this.currentLevelIndex = msg.levelIndex;
      this.roundId = msg.roundId;
      this.collisionsEnabled = msg.collisionsEnabled;
      this.difficulty = msg.difficulty;
      this.progressionMode = msg.progressionMode ?? this.progressionMode;
      this.clearAutoAdvance();
      this.remoteStates.clear();
      this.interpStates.clear();
      this.callbacks.onDifficultySync?.(msg.difficulty);
      this.callbacks.onStartLevel(msg.levelIndex, msg.difficulty);
      this.setNotice(
        `Départ niv. ${msg.levelIndex + 1} (${DIFFICULTY_CONFIGS[msg.difficulty].label}) !`
      );
      return;
    }

    if (msg.type === 'advance') {
      if (msg.roundId !== this.roundId) return;
      this.pendingNextLevelIndex = msg.nextLevelIndex;
      this.pendingWinnerName = msg.winnerName;
      this.pendingAdvanceAt = Date.now() + msg.delayMs;
      const nextName = LEVEL_METAS[msg.nextLevelIndex]?.name ?? `Niveau ${msg.nextLevelIndex + 1}`;
      const secs = Math.max(1, Math.round(msg.delayMs / 1000));
      this.setNotice(
        `${msg.winnerName} a fini ! Niv. ${msg.nextLevelIndex + 1} (${nextName}) dans ${secs}s...`
      );
      return;
    }

    if (msg.type === 'batch') {
      this.handleGuestBatch(msg.states);
      return;
    }

    if (msg.type === 'event' && msg.kind === 'victory' && msg.playerId !== this.localId) {
      if (this.pendingNextLevelIndex === null) {
        const suffix = typeof msg.time === 'number' ? ` (${msg.time.toFixed(1)}s)` : '';
        this.setNotice(`${msg.name} a fini le niveau${suffix} !`);
      }
    }
  }

  public startLevel(levelIndex: number): void {
    if (this.role !== 'host' || this.status !== 'connected') return;
    this.clearAutoAdvance();
    this.roundId += 1;
    this.advanceTriggeredForRound = -1;
    this.currentLevelIndex = levelIndex;
    this.started = true;
    this.rebuildHostRoster();
    this.broadcastControl({
      type: 'start',
      levelIndex,
      roundId: this.roundId,
      startedAt: Date.now(),
      collisionsEnabled: this.collisionsEnabled,
      difficulty: this.difficulty,
      progressionMode: this.progressionMode,
    });
    this.broadcastRoster();
    this.emitSnapshot();
  }

  public sendLocalState(payload: LocalSyncPayload): void {
    if (this.status !== 'connected' || this.role === 'none') return;
    const now = performance.now();
    if (now - this.lastSendAt < STATE_SEND_INTERVAL_MS) return;

    // Tiny delta skip when completely idle to save bandwidth (keep 200ms heartbeat)
    const sig = `${Math.round(payload.x)}|${Math.round(payload.y)}|${Math.round(payload.vx)}|${Math.round(payload.vy)}|${Math.round((payload.carAngle ?? 0) * 100)}|${payload.action}|${payload.dead ? 1 : 0}|${payload.levelIndex}|${payload.finished ? 1 : 0}`;
    if (sig === this.lastSentSig && now - this.lastHeartbeatAt < 200) return;

    this.lastSendAt = now;
    this.lastHeartbeatAt = now;
    this.lastSentSig = sig;
    this.localSeq += 1;

    const state: RemotePlayerState = {
      id: this.localId,
      name: this.localName,
      color: this.localColor,
      tintHex: this.localTintHex,
      seq: this.localSeq,
      ...payload,
      lastUpdated: now,
    };

    const prev = this.lastLocalState;
    this.lastLocalState = state;

    if (this.role === 'host') {
      this.currentLevelIndex = payload.levelIndex;
      if (
        !prev ||
        prev.deaths !== state.deaths ||
        prev.progressPct !== state.progressPct ||
        prev.levelIndex !== state.levelIndex ||
        prev.finished !== state.finished
      ) {
        this.rebuildHostRoster();
        this.lastRosterDirty = true;
      }
    } else {
      const target =
        this.hostStateConn && this.hostStateConn.open
          ? this.hostStateConn
          : this.hostControlConn;
      if (target && target.open) {
        try {
          target.send({ type: 'state', state } satisfies MpMessage);
        } catch {
          // ignore transient send errors
        }
      }
    }
  }

  public notifyEvent(kind: 'death' | 'victory', time?: number, levelIndex?: number): void {
    if (this.status !== 'connected' || this.role === 'none') return;
    const evLevel = levelIndex ?? this.currentLevelIndex;
    const msg: MpMessage = {
      type: 'event',
      playerId: this.localId,
      name: this.localName,
      kind,
      time,
      levelIndex: evLevel,
      roundId: this.roundId,
    };
    if (this.role === 'host') {
      this.broadcastControl(msg);
      if (kind === 'victory') {
        this.triggerHostAutoAdvance(this.localName, evLevel, this.roundId);
      }
    } else if (this.hostControlConn && this.hostControlConn.open) {
      try {
        this.hostControlConn.send(msg);
      } catch {
        // ignore
      }
    }
  }

  public leave(preserveError = false): void {
    this.clearAutoAdvance();
    if (this.broadcastTimer !== null) {
      window.clearInterval(this.broadcastTimer);
      this.broadcastTimer = null;
    }
    if (this.rosterTimer !== null) {
      window.clearInterval(this.rosterTimer);
      this.rosterTimer = null;
    }
    if (this.hostStateConn) {
      try {
        this.hostStateConn.close();
      } catch {
        // ignore
      }
      this.hostStateConn = null;
    }
    if (this.hostControlConn) {
      try {
        this.hostControlConn.close();
      } catch {
        // ignore
      }
      this.hostControlConn = null;
    }
    for (const conn of this.guestStateConns.values()) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    for (const conn of this.guestControlConns.values()) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    this.guestStateConns.clear();
    this.guestControlConns.clear();
    this.guestInfo.clear();
    this.remoteStates.clear();
    this.interpStates.clear();
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.role = 'none';
    if (!preserveError) {
      this.status = 'idle';
      this.error = null;
    }
    this.roomCode = '';
    this.roster = [];
    this.started = false;
    this.lastLocalState = null;
    this.lastSentSig = '';
    this.lastRosterDirty = false;
    this.emitSnapshot();
  }
}
