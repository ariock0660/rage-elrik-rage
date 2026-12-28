import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  ListOrdered,
  LogOut,
  Play,
  Shield,
  ShieldOff,
  Shuffle,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { DIFFICULTY_CONFIGS, LEVEL_METAS, getEffectiveSpeed } from '../game/level';
import {
  MAX_PLAYERS,
  MpSnapshot,
  ROOM_CODE_LENGTH,
  buildInviteUrl,
  normalizeRoomCode,
} from '../game/multiplayer';
import { Difficulty, MpProgressionMode, OutfitColorOption } from '../game/types';
import { DifficultySelector } from './DifficultySelector';
import { OutfitColorPicker } from './OutfitColorPicker';

interface MultiplayerModalProps {
  open: boolean;
  onClose: () => void;
  snapshot: MpSnapshot;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  outfitId: string;
  onOutfitChange: (option: OutfitColorOption) => void;
  collisionsEnabled: boolean;
  onCollisionsChange: (enabled: boolean) => void;
  difficulty: Difficulty;
  onDifficultyChange: (difficulty: Difficulty) => void;
  progressionMode: MpProgressionMode;
  onProgressionModeChange: (mode: MpProgressionMode) => void;
  initialJoinCode?: string;
  currentLevel: number;
  onHostRoom: (name: string, levelIndex: number) => void;
  onJoinRoom: (code: string, name: string) => void;
  onStartRoom: (levelIndex: number) => void;
  onLeaveRoom: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  open,
  onClose,
  snapshot,
  playerName,
  onPlayerNameChange,
  outfitId,
  onOutfitChange,
  collisionsEnabled,
  onCollisionsChange,
  difficulty,
  onDifficultyChange,
  progressionMode,
  onProgressionModeChange,
  initialJoinCode = '',
  currentLevel,
  onHostRoom,
  onJoinRoom,
  onStartRoom,
  onLeaveRoom,
}) => {
  const [joinCode, setJoinCode] = useState(() => normalizeRoomCode(initialJoinCode));
  const [selectedLevel, setSelectedLevel] = useState<number>(currentLevel);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(normalizeRoomCode(initialJoinCode));
    }
  }, [initialJoinCode]);

  useEffect(() => {
    setSelectedLevel(currentLevel);
  }, [currentLevel, open]);

  if (!open) return null;

  const isConnected = snapshot.status === 'connected' && snapshot.roomCode.length > 0;
  const isConnecting = snapshot.status === 'connecting';
  const isHost = snapshot.role === 'host';

  const copyText = async (text: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard environments
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(area);
    }
    if (kind === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const inviteUrl =
    isConnected && typeof window !== 'undefined'
      ? buildInviteUrl(window.location.origin, window.location.pathname, snapshot.roomCode)
      : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Multijoueur WebRTC"
      onClick={onClose}
    >
      <div
        className="pixel-panel rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 sm:p-6 text-[#2b2118]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#2b2118]/15">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#0284c7] border-2 border-[#2b2118] flex items-center justify-center text-white">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold leading-tight">
                Multijoueur P2P
              </h2>
              <p className="text-xs text-[#6b5642]">
                WebRTC direct · 1 hôte + jusqu’à 4 amis ({MAX_PLAYERS} joueurs max)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le multijoueur"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#f3e8d2] hover:bg-[#e7d6b5] border-2 border-[#2b2118] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auto-activation status banner */}
        <div
          className={`mb-4 rounded-xl px-3 py-2 border-2 text-xs font-semibold flex items-center gap-2 ${
            snapshot.isGitHubPages
              ? 'bg-[#dcfce7] border-[#16a34a]/50 text-[#14532d]'
              : 'bg-[#e0f2fe] border-[#0284c7]/40 text-[#0c4a6e]'
          }`}
        >
          <Wifi className="w-4 h-4 shrink-0" />
          <span>
            {snapshot.isGitHubPages
              ? 'Mode WebRTC P2P activé automatiquement sur GitHub Pages (aucun serveur dédié requis).'
              : 'S’active automatiquement sur GitHub Pages — utilisable aussi ici pour créer ou rejoindre un salon.'}
          </span>
        </div>

        {/* Error banner */}
        {snapshot.error && (
          <div className="mb-4 rounded-xl px-3 py-2 border-2 border-[#b91c1c] bg-[#fee2e2] text-[#7f1d1d] text-xs font-bold">
            {snapshot.error}
          </div>
        )}

        {/* DISCONNECTED / SETUP STATE */}
        {!isConnected && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="mp-player-name"
                className="block text-xs font-bold uppercase tracking-wider text-[#5c4835] mb-1.5"
              >
                Ton pseudo
              </label>
              <input
                id="mp-player-name"
                type="text"
                maxLength={14}
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                placeholder="Ex : Elrik"
                className="w-full h-11 px-3 rounded-lg bg-white border-2 border-[#2b2118] font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
              />
            </div>

            <div className="rounded-xl bg-[#f3e8d2] border-2 border-[#2b2118]/25 p-3 space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <OutfitColorPicker value={outfitId} onChange={onOutfitChange} variant="onLight" />
                <div className="flex flex-col items-center sm:items-end gap-1">
                  <div className="text-[11px] font-bold text-[#5c4835]">Mode (Hôte)</div>
                  <button
                    type="button"
                    data-testid="mp-collisions-toggle"
                    aria-pressed={collisionsEnabled}
                    onClick={() => onCollisionsChange(!collisionsEnabled)}
                    className={`arcade-btn px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      collisionsEnabled
                        ? 'bg-[#f97316] hover:bg-[#fb923c] text-white hud-text-stroke-sm'
                        : 'bg-white hover:bg-[#e2e8f0] text-[#334155]'
                    }`}
                  >
                    {collisionsEnabled ? (
                      <>
                        <Shield className="w-3.5 h-3.5" />
                        Avec collisions
                      </>
                    ) : (
                      <>
                        <ShieldOff className="w-3.5 h-3.5" />
                        Sans collisions
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="pt-2.5 border-t border-[#2b2118]/15 flex justify-center">
                <DifficultySelector
                  value={difficulty}
                  onChange={onDifficultyChange}
                  variant="onLight"
                />
              </div>
              <div className="pt-2.5 border-t border-[#2b2118]/15 flex flex-col sm:flex-row items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#5c4835]">
                  Enchaînement (auto à la fin)
                </span>
                <div className="inline-flex items-center gap-1.5" role="group" aria-label="Enchaînement des niveaux">
                  <button
                    type="button"
                    data-testid="mp-progression-sequential"
                    aria-pressed={progressionMode === 'sequential'}
                    onClick={() => onProgressionModeChange('sequential')}
                    className={`arcade-btn px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      progressionMode === 'sequential'
                        ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white hud-text-stroke-sm'
                        : 'bg-white hover:bg-[#e2e8f0] text-[#334155]'
                    }`}
                  >
                    <ListOrdered className="w-3.5 h-3.5" />
                    À la suite
                  </button>
                  <button
                    type="button"
                    data-testid="mp-progression-random"
                    aria-pressed={progressionMode === 'random'}
                    onClick={() => onProgressionModeChange('random')}
                    className={`arcade-btn px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      progressionMode === 'random'
                        ? 'bg-[#7c3aed] hover:bg-[#8b5cf6] text-white hud-text-stroke-sm'
                        : 'bg-white hover:bg-[#e2e8f0] text-[#334155]'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Aléatoire
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Host card */}
              <div className="rounded-xl bg-[#f3e8d2] border-2 border-[#2b2118]/25 p-3.5 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-display text-base font-bold flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-[#d97706]" />
                    Créer un salon
                  </div>
                  <p className="text-[11px] text-[#5c4835] mt-1">
                    Génère un code à partager et choisis le niveau pour tout le groupe.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isConnecting}
                  onClick={() => onHostRoom(playerName, selectedLevel)}
                  className="arcade-btn w-full py-2.5 rounded-lg bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-60 text-white font-display text-base font-bold hud-text-stroke-sm cursor-pointer"
                >
                  {isConnecting && snapshot.role === 'host'
                    ? 'Création...'
                    : 'Créer (Hôte)'}
                </button>
              </div>

              {/* Join card */}
              <div className="rounded-xl bg-[#f3e8d2] border-2 border-[#2b2118]/25 p-3.5 flex flex-col justify-between gap-3">
                <div>
                  <div className="font-display text-base font-bold">
                    Rejoindre un salon
                  </div>
                  <label
                    htmlFor="mp-join-code"
                    className="block text-[11px] text-[#5c4835] mt-1 mb-1.5"
                  >
                    Code à {ROOM_CODE_LENGTH} caractères de l’hôte :
                  </label>
                  <input
                    id="mp-join-code"
                    type="text"
                    maxLength={ROOM_CODE_LENGTH}
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                    placeholder="AB23CD"
                    className="w-full h-10 px-3 rounded-lg bg-white border-2 border-[#2b2118] font-mono text-base font-bold tracking-[0.2em] text-center uppercase focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  />
                </div>
                <button
                  type="button"
                  disabled={isConnecting || joinCode.length !== ROOM_CODE_LENGTH}
                  onClick={() => onJoinRoom(joinCode, playerName)}
                  className="arcade-btn w-full py-2.5 rounded-lg bg-[#0284c7] hover:bg-[#0ea5e9] disabled:opacity-50 text-white font-display text-base font-bold hud-text-stroke-sm cursor-pointer"
                >
                  {isConnecting && snapshot.role === 'guest'
                    ? 'Connexion...'
                    : 'Rejoindre'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CONNECTED STATE */}
        {isConnected && (
          <div className="space-y-4">
            {/* Room code display */}
            <div className="rounded-xl bg-[#f3e8d2] border-2 border-[#2b2118] p-4 text-center">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#5c4835]">
                Code du salon
              </div>
              <div
                data-testid="mp-room-code"
                className="font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.24em] text-[#2b2118] my-1.5 select-all"
              >
                {snapshot.roomCode}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => copyText(snapshot.roomCode, 'code')}
                  className="arcade-btn px-3 py-1.5 rounded-lg bg-white hover:bg-[#fef3c7] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16a34a]" />
                      Code copié !
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copier le code
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => copyText(inviteUrl, 'link')}
                  className="arcade-btn px-3 py-1.5 rounded-lg bg-[#dbeafe] hover:bg-[#bfdbfe] text-[#1e3a8a] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16a34a]" />
                      Lien copié !
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      Copier le lien
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Live roster */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5c4835]">
                  Joueurs connectés
                </span>
                <span className="font-mono-num text-xs font-bold text-[#0284c7]">
                  {snapshot.roster.length} / {MAX_PLAYERS}
                </span>
              </div>
              <div className="space-y-1.5">
                {snapshot.roster.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg bg-white border-2 border-[#2b2118]/20 px-3 py-2 flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border-2 border-[#2b2118] shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="font-bold truncate">
                        {p.finished ? '★ ' : ''}
                        {p.name}
                      </span>
                      {p.isHost && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#fef3c7] text-[#92400e] border border-[#f59e0b]/40 shrink-0">
                          Hôte
                        </span>
                      )}
                      {p.id === snapshot.localId && (
                        <span className="text-[10px] font-bold text-[#0284c7] shrink-0">
                          (toi)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono-num shrink-0">
                      <span className="font-bold text-[#15803d]">{p.progressPct}%</span>
                      <span className="text-[#b91c1c] font-bold">{p.deaths}☠</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Outfit color, Collisions mode & Difficulty live controls */}
            <div className="rounded-xl bg-[#f3e8d2] border-2 border-[#2b2118]/20 p-3 space-y-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <OutfitColorPicker value={outfitId} onChange={onOutfitChange} variant="onLight" />
                {isHost ? (
                  <button
                    type="button"
                    data-testid="mp-collisions-toggle"
                    aria-pressed={snapshot.collisionsEnabled}
                    onClick={() => onCollisionsChange(!snapshot.collisionsEnabled)}
                    className={`arcade-btn px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      snapshot.collisionsEnabled
                        ? 'bg-[#f97316] hover:bg-[#fb923c] text-white hud-text-stroke-sm'
                        : 'bg-white hover:bg-[#e2e8f0] text-[#334155]'
                    }`}
                  >
                    {snapshot.collisionsEnabled ? (
                      <>
                        <Shield className="w-3.5 h-3.5" />
                        Avec collisions
                      </>
                    ) : (
                      <>
                        <ShieldOff className="w-3.5 h-3.5" />
                        Sans collisions
                      </>
                    )}
                  </button>
                ) : (
                  <div
                    className={`px-2.5 py-1 rounded-lg border-2 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 ${
                      snapshot.collisionsEnabled
                        ? 'bg-[#ffedd5] border-[#ea580c] text-[#9a3412]'
                        : 'bg-white border-[#2b2118]/25 text-[#475569]'
                    }`}
                  >
                    {snapshot.collisionsEnabled ? (
                      <>
                        <Shield className="w-3.5 h-3.5" />
                        Collisions : ON
                      </>
                    ) : (
                      <>
                        <ShieldOff className="w-3.5 h-3.5" />
                        Sans collisions
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-[#2b2118]/15 flex justify-center">
                {isHost ? (
                  <DifficultySelector
                    value={snapshot.difficulty}
                    onChange={onDifficultyChange}
                    variant="onLight"
                  />
                ) : (
                  <div className="px-3 py-1 rounded-lg bg-white border-2 border-[#2b2118]/25 text-xs font-bold text-[#2b2118]">
                    Difficulté du salon :{' '}
                    <span className="text-[#b91c1c]">
                      {DIFFICULTY_CONFIGS[snapshot.difficulty].label}
                    </span>{' '}
                    ({DIFFICULTY_CONFIGS[snapshot.difficulty].shortDesc})
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-[#2b2118]/15 flex flex-col sm:flex-row items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#5c4835]">
                  Enchaînement (auto à la fin)
                </span>
                {isHost ? (
                  <div className="inline-flex items-center gap-1.5" role="group" aria-label="Enchaînement des niveaux">
                    <button
                      type="button"
                      data-testid="mp-progression-sequential"
                      aria-pressed={snapshot.progressionMode === 'sequential'}
                      onClick={() => onProgressionModeChange('sequential')}
                      className={`arcade-btn px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                        snapshot.progressionMode === 'sequential'
                          ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white hud-text-stroke-sm'
                          : 'bg-white hover:bg-[#e2e8f0] text-[#334155]'
                      }`}
                    >
                      <ListOrdered className="w-3.5 h-3.5" />
                      À la suite
                    </button>
                    <button
                      type="button"
                      data-testid="mp-progression-random"
                      aria-pressed={snapshot.progressionMode === 'random'}
                      onClick={() => onProgressionModeChange('random')}
                      className={`arcade-btn px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                        snapshot.progressionMode === 'random'
                          ? 'bg-[#7c3aed] hover:bg-[#8b5cf6] text-white hud-text-stroke-sm'
                          : 'bg-white hover:bg-[#e2e8f0] text-[#334155]'
                      }`}
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      Aléatoire
                    </button>
                  </div>
                ) : (
                  <div className="px-2.5 py-1 rounded-lg bg-white border-2 border-[#2b2118]/25 text-xs font-bold text-[#2b2118] inline-flex items-center gap-1.5">
                    {snapshot.progressionMode === 'random' ? (
                      <>
                        <Shuffle className="w-3.5 h-3.5 text-[#7c3aed]" />
                        Aléatoire
                      </>
                    ) : (
                      <>
                        <ListOrdered className="w-3.5 h-3.5 text-[#0284c7]" />
                        À la suite
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Host launch controls vs Guest waiting hint */}
            {isHost ? (
              <div className="space-y-2.5 pt-2 border-t-2 border-[#2b2118]/15">
                <div>
                  <label
                    htmlFor="mp-level-select"
                    className="block text-xs font-bold uppercase tracking-wider text-[#5c4835] mb-1"
                  >
                    Niveau à lancer pour tout le salon
                  </label>
                  <select
                    id="mp-level-select"
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(Number(e.target.value))}
                    className="w-full h-10 px-2.5 rounded-lg bg-white border-2 border-[#2b2118] text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  >
                    {LEVEL_METAS.map((m) => (
                      <option key={m.index} value={m.index}>
                        {m.index + 1}. {m.name} (
                        {m.micro
                          ? `Micro Machines · ${m.microLaps ?? 2} tours`
                          : m.doodle
                          ? `Doodle Jump ${Math.round((m.doodleHeight ?? 3600) / 100)}m`
                          : m.freefall
                          ? `Chute libre ${getEffectiveSpeed(m.fallSpeed ?? 0, snapshot.difficulty, 'fall')} px/s`
                          : m.underground
                          ? `Sous-sol ${getEffectiveSpeed(m.scrollSpeed ?? 0, snapshot.difficulty, 'scroll')} px/s`
                          : m.difficulty}
                        )
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => onStartRoom(selectedLevel)}
                  className="arcade-btn w-full py-3 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-white font-display text-xl font-bold inline-flex items-center justify-center gap-2 hud-text-stroke-sm cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-white" />
                  Lancer la partie
                </button>
                <p className="text-[11px] text-center text-[#5c4835]">
                  Dès qu’un joueur termine, le salon passe automatiquement au niveau suivant (
                  {snapshot.progressionMode === 'random' ? 'aléatoire' : 'à la suite'}).
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-[#fef9c3] border-2 border-[#eab308]/60 px-3 py-2.5 text-center text-xs font-bold text-[#713f12]">
                En attente que l’hôte lance la partie...
              </div>
            )}

            <button
              type="button"
              onClick={onLeaveRoom}
              className="arcade-btn w-full py-2 rounded-lg bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Quitter le salon
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
