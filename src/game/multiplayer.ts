import Peer, { DataConnection } from 'peerjs';
import {
  MpConnectionStatus,
  MpPlayerInfo,
  MpRole,
  PlayerAction,
  RemotePlayerState,
} from './types';

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;
export const MAX_GUESTS = 4; // Host + up to 4 friends = 5 players total
export const MAX_PLAYERS = MAX_GUESTS + 1;
export const PEER_ID_PREFIX = 'rage-elrik-rage-room-';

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
}

export type MpMessage =
  | { type: 'hello'; name: string }
  | {
      type: 'welcome';
      playerId: string;
      color: string;
      roomCode: string;
      levelIndex: number;
      roster: MpPlayerInfo[];
      started: boolean;
    }
  | { type: 'full'; reason: string }
  | { type: 'roster'; roster: MpPlayerInfo[] }
  | { type: 'start'; levelIndex: number; startedAt: number }
  | { type: 'state'; state: RemotePlayerState }
  | { type: 'batch'; states: RemotePlayerState[] }
  | { type: 'event'; playerId: string; name: string; kind: 'death' | 'victory'; time?: number };

export interface MpSnapshot {
  role: MpRole;
  status: MpConnectionStatus;
  roomCode: string;
  localId: string;
  localName: string;
  localColor: string;
  roster: MpPlayerInfo[];
  error: string | null;
  lastNotice: string | null;
  isGitHubPages: boolean;
  autoActivated: boolean;
}

export interface MpCallbacks {
  onSnapshot: (snap: MpSnapshot) => void;
  onStartLevel: (levelIndex: number) => void;
  onNotice?: (text: string) => void;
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

export function upsertRemotePlayer(
  map: Map<string, RemotePlayerState>,
  incoming: RemotePlayerState,
  now: number
): RemotePlayerState {
  const next: RemotePlayerState = {
    ...incoming,
    lastUpdated: now,
  };
  map.set(incoming.id, next);
  return next;
}

function sanitizePlayerName(raw: string, fallback: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 14);
  return trimmed.length > 0 ? trimmed : fallback;
}

// ── WebRTC PeerJS P2P Client ────────────────────────────────────────────────

export class MultiplayerClient {
  private peer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  private guestConns = new Map<string, DataConnection>();
  private guestInfo = new Map<string, MpPlayerInfo>();
  private remoteStates = new Map<string, RemotePlayerState>();

  private role: MpRole = 'none';
  private status: MpConnectionStatus = 'idle';
  private roomCode = '';
  private localId = 'local';
  private localName = 'Viking';
  private localColor = PLAYER_COLORS[0];
  private currentLevelIndex = 0;
  private started = false;
  private error: string | null = null;
  private lastNotice: string | null = null;
  private roster: MpPlayerInfo[] = [];
  private lastSendAt = 0;
  private lastLocalState: RemotePlayerState | null = null;
  private broadcastTimer: number | null = null;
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
      roster: this.roster.map((r) => ({ ...r })),
      error: this.error,
      lastNotice: this.lastNotice,
      isGitHubPages: this.onGhPages,
      autoActivated: this.autoActivated,
    };
  }

  public getRemotePlayers(): RemotePlayerState[] {
    const out: RemotePlayerState[] = [];
    const now = performance.now();
    for (const [id, st] of this.remoteStates) {
      if (id === this.localId) continue;
      if (now - st.lastUpdated > 12000) continue;
      out.push(st);
    }
    return out;
  }

  public getRole(): MpRole {
    return this.role;
  }

  public isConnected(): boolean {
    return this.status === 'connected';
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
    return id
      ? new Peer(id, { debug: 0, config })
      : new Peer({ debug: 0, config });
  }

  public hostRoom(playerName: string, levelIndex: number): void {
    this.leave();
    this.role = 'host';
    this.status = 'connecting';
    this.roomCode = generateRoomCode();
    this.localId = 'host';
    this.localName = sanitizePlayerName(playerName, 'Hôte');
    this.localColor = PLAYER_COLORS[0];
    this.currentLevelIndex = levelIndex;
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
      this.handleIncomingGuest(conn);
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

  private handleIncomingGuest(conn: DataConnection): void {
    conn.on('open', () => {
      if (!canAcceptGuest(this.guestConns.size)) {
        conn.send({
          type: 'full',
          reason: `Salon complet (${MAX_PLAYERS} joueurs maximum).`,
        } satisfies MpMessage);
        setTimeout(() => conn.close(), 150);
        return;
      }

      const guestId = conn.peer;
      this.guestConns.set(guestId, conn);

      conn.on('data', (raw) => {
        const msg = raw as MpMessage;
        if (!msg || typeof msg !== 'object') return;
        this.handleHostMessage(guestId, conn, msg);
      });

      const onDrop = () => {
        const info = this.guestInfo.get(guestId);
        this.guestConns.delete(guestId);
        this.guestInfo.delete(guestId);
        this.remoteStates.delete(guestId);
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

  private handleHostMessage(guestId: string, conn: DataConnection, msg: MpMessage): void {
    if (msg.type === 'hello') {
      const color = this.pickFreeColor();
      const name = sanitizePlayerName(msg.name, `Ami ${this.guestInfo.size + 1}`);
      const info: MpPlayerInfo = {
        id: guestId,
        name,
        color,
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
        roomCode: this.roomCode,
        levelIndex: this.currentLevelIndex,
        roster: this.roster,
        started: this.started,
      };
      conn.send(welcome);
      this.broadcastRoster();
      this.setNotice(`${name} a rejoint le salon !`);
      return;
    }

    if (msg.type === 'state') {
      const info = this.guestInfo.get(guestId);
      if (!info) return;
      const stamped: RemotePlayerState = {
        ...msg.state,
        id: guestId,
        name: info.name,
        color: info.color,
      };
      upsertRemotePlayer(this.remoteStates, stamped, performance.now());
      info.deaths = stamped.deaths;
      info.progressPct = stamped.progressPct;
      info.levelIndex = stamped.levelIndex;
      info.finished = stamped.finished;
      info.finishTime = stamped.finishTime;
      this.rebuildHostRoster();
      return;
    }

    if (msg.type === 'event') {
      const info = this.guestInfo.get(guestId);
      if (!info) return;
      if (msg.kind === 'victory') {
        const suffix = typeof msg.time === 'number' ? ` (${msg.time.toFixed(1)}s)` : '';
        this.setNotice(`${info.name} a fini le niveau${suffix} !`);
      }
      this.broadcastToGuests({
        ...msg,
        playerId: guestId,
        name: info.name,
      });
    }
  }

  private rebuildHostRoster(): void {
    const hostEntry: MpPlayerInfo = {
      id: this.localId,
      name: this.localName,
      color: this.localColor,
      isHost: true,
      deaths: this.lastLocalState?.deaths ?? 0,
      progressPct: this.lastLocalState?.progressPct ?? 0,
      levelIndex: this.currentLevelIndex,
      finished: this.lastLocalState?.finished ?? false,
      finishTime: this.lastLocalState?.finishTime ?? null,
    };
    this.roster = [hostEntry, ...Array.from(this.guestInfo.values())];
  }

  private broadcastToGuests(msg: MpMessage): void {
    for (const conn of this.guestConns.values()) {
      if (conn.open) {
        try {
          conn.send(msg);
        } catch {
          // ignore transient send errors
        }
      }
    }
  }

  private broadcastRoster(): void {
    this.broadcastToGuests({ type: 'roster', roster: this.roster });
  }

  private startHostBroadcastLoop(): void {
    if (this.broadcastTimer !== null) {
      window.clearInterval(this.broadcastTimer);
    }
    this.broadcastTimer = window.setInterval(() => {
      if (this.role !== 'host' || this.guestConns.size === 0) return;
      const states: RemotePlayerState[] = [];
      if (this.lastLocalState) {
        states.push(this.lastLocalState);
      }
      for (const st of this.remoteStates.values()) {
        states.push(st);
      }
      if (states.length > 0) {
        this.broadcastToGuests({ type: 'batch', states });
      }
      this.broadcastRoster();
      this.emitSnapshot();
    }, 85);
  }

  public joinRoom(rawCode: string, playerName: string): void {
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
    this.localColor = PLAYER_COLORS[1];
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
      const conn = peer.connect(peerIdFromCode(code), { reliable: true });
      this.hostConn = conn;

      conn.on('open', () => {
        if (this.hostConn !== conn) return;
        conn.send({ type: 'hello', name: this.localName } satisfies MpMessage);
      });

      conn.on('data', (raw) => {
        const msg = raw as MpMessage;
        if (!msg || typeof msg !== 'object') return;
        this.handleGuestMessage(msg);
      });

      conn.on('close', () => {
        if (this.hostConn !== conn) return;
        this.status = 'error';
        this.error = 'Connexion perdue avec l’hôte.';
        this.remoteStates.clear();
        this.emitSnapshot();
      });

      conn.on('error', () => {
        if (this.hostConn !== conn) return;
        this.status = 'error';
        this.error = 'Impossible de joindre ce salon.';
        this.emitSnapshot();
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
      this.roomCode = msg.roomCode;
      this.currentLevelIndex = msg.levelIndex;
      this.roster = msg.roster;
      this.error = null;
      this.setNotice(`Connecté au salon ${msg.roomCode} !`);
      if (msg.started) {
        this.callbacks.onStartLevel(msg.levelIndex);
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
      this.remoteStates.clear();
      this.callbacks.onStartLevel(msg.levelIndex);
      this.setNotice(`Départ sur le niveau ${msg.levelIndex + 1} !`);
      return;
    }

    if (msg.type === 'batch') {
      const now = performance.now();
      for (const st of msg.states) {
        if (st.id === this.localId) continue;
        upsertRemotePlayer(this.remoteStates, st, now);
      }
      return;
    }

    if (msg.type === 'event' && msg.kind === 'victory' && msg.playerId !== this.localId) {
      const suffix = typeof msg.time === 'number' ? ` (${msg.time.toFixed(1)}s)` : '';
      this.setNotice(`${msg.name} a fini le niveau${suffix} !`);
    }
  }

  public startLevel(levelIndex: number): void {
    if (this.role !== 'host' || this.status !== 'connected') return;
    this.currentLevelIndex = levelIndex;
    this.started = true;
    this.rebuildHostRoster();
    this.broadcastToGuests({
      type: 'start',
      levelIndex,
      startedAt: Date.now(),
    });
    this.broadcastRoster();
    this.emitSnapshot();
  }

  public sendLocalState(payload: LocalSyncPayload): void {
    if (this.status !== 'connected' || this.role === 'none') return;
    const now = performance.now();
    if (now - this.lastSendAt < 65) return; // ~15 Hz throttle
    this.lastSendAt = now;

    const state: RemotePlayerState = {
      id: this.localId,
      name: this.localName,
      color: this.localColor,
      ...payload,
      lastUpdated: now,
    };
    this.lastLocalState = state;

    if (this.role === 'host') {
      this.currentLevelIndex = payload.levelIndex;
      this.rebuildHostRoster();
    } else if (this.hostConn && this.hostConn.open) {
      try {
        this.hostConn.send({ type: 'state', state } satisfies MpMessage);
      } catch {
        // ignore transient send errors
      }
    }
  }

  public notifyEvent(kind: 'death' | 'victory', time?: number): void {
    if (this.status !== 'connected' || this.role === 'none') return;
    const msg: MpMessage = {
      type: 'event',
      playerId: this.localId,
      name: this.localName,
      kind,
      time,
    };
    if (this.role === 'host') {
      this.broadcastToGuests(msg);
      if (kind === 'victory') {
        const suffix = typeof time === 'number' ? ` (${time.toFixed(1)}s)` : '';
        this.setNotice(`Tu as fini le niveau${suffix} !`);
      }
    } else if (this.hostConn && this.hostConn.open) {
      try {
        this.hostConn.send(msg);
      } catch {
        // ignore
      }
    }
  }

  public leave(preserveError = false): void {
    if (this.broadcastTimer !== null) {
      window.clearInterval(this.broadcastTimer);
      this.broadcastTimer = null;
    }
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch {
        // ignore
      }
      this.hostConn = null;
    }
    for (const conn of this.guestConns.values()) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    this.guestConns.clear();
    this.guestInfo.clear();
    this.remoteStates.clear();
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
    this.emitSnapshot();
  }
}
