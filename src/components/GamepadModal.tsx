import React, { useEffect, useState } from 'react';
import { Gamepad2, RotateCcw, Vibrate, X } from 'lucide-react';
import {
  DEFAULT_GAMEPAD_BINDINGS,
  GamepadBindings,
  GamepadInputSnapshot,
} from '../game/gamepad';

interface GamepadModalProps {
  open: boolean;
  onClose: () => void;
  livePad: GamepadInputSnapshot;
  bindings: GamepadBindings;
  onBindingsChange: (next: GamepadBindings) => void;
  onTestRumble: () => void;
}

type RemapAction = keyof GamepadBindings;

const REMAP_ROWS: { key: RemapAction; label: string; hint: string }[] = [
  { key: 'leftBtn', label: 'Gauche (D-Pad)', hint: 'Bouton 14' },
  { key: 'rightBtn', label: 'Droite (D-Pad)', hint: 'Bouton 15' },
  { key: 'jump', label: 'Sauter / Double saut', hint: 'A / Croix (0)' },
  { key: 'respawn', label: 'Respawn instantané', hint: 'B / Rond (1)' },
  { key: 'pause', label: 'Pause / Démarrer', hint: 'Start (9)' },
];

export const GamepadModal: React.FC<GamepadModalProps> = ({
  open,
  onClose,
  livePad,
  bindings,
  onBindingsChange,
  onTestRumble,
}) => {
  const [listening, setListening] = useState<RemapAction | null>(null);

  useEffect(() => {
    if (!listening || !open) return;
    if (livePad.activeButtons.length > 0) {
      const btn = livePad.activeButtons[0];
      onBindingsChange({
        ...bindings,
        [listening]: [btn],
      });
      setListening(null);
    }
  }, [listening, livePad.activeButtons, bindings, onBindingsChange, open]);

  useEffect(() => {
    if (!open) setListening(null);
  }, [open]);

  if (!open) return null;

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Configuration et test de la manette"
      onClick={onClose}
    >
      <div
        className="pixel-panel rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto p-5 text-[#2b2118]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#2b2118]/15">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-[#ea580c]" />
            <div>
              <h2 className="font-display text-xl font-bold leading-tight">Manette</h2>
              <p className="text-xs text-[#6b5642]">
                API Gamepad native · deadzone 0.22 · dual-rumble
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la configuration manette"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#f3e8d2] hover:bg-[#e7d6b5] border-2 border-[#2b2118] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Secure context / iframe diagnostic */}
        {!livePad.secureContext && (
          <div className="rounded-xl p-3 mb-3 bg-[#fee2e2] border-2 border-[#b91c1c] text-xs text-[#7f1d1d] font-semibold">
            L’API Gamepad exige une connexion <strong>HTTPS</strong> (ou <strong>localhost</strong>).
          </div>
        )}

        {livePad.policyBlocked ? (
          <div className="rounded-xl p-3 mb-4 bg-[#fee2e2] border-2 border-[#b91c1c] text-xs text-[#7f1d1d] font-semibold">
            L’accès à la manette est bloqué par cet aperçu intégré (iframe). Ouvre l’application dans son propre onglet HTTPS pour activer ta manette.
          </div>
        ) : livePad.connected ? (
          <div className="rounded-xl p-3 mb-4 bg-[#dcfce7] border-2 border-[#16a34a] text-xs text-[#14532d]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">
                Manette connectée (#{livePad.activeIndex})
              </span>
              {livePad.padCount > 1 && (
                <span className="text-[10px] font-semibold">
                  {livePad.padCount} périphériques
                </span>
              )}
            </div>
            <div className="truncate mt-0.5">{livePad.name}</div>
            <div className="mt-2 flex flex-wrap gap-3 font-mono-num text-[11px]">
              <span>Stick X : {livePad.axisX.toFixed(2)}</span>
              <span>
                Boutons :{' '}
                {livePad.activeButtons.length > 0 ? livePad.activeButtons.join(', ') : 'aucun'}
              </span>
            </div>
            {livePad.hasVibration && (
              <button
                type="button"
                onClick={onTestRumble}
                className="arcade-btn mt-2.5 px-3 py-1 rounded-md bg-white hover:bg-[#fde047] text-[#14532d] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Vibrate className="w-3.5 h-3.5" />
                Tester la vibration
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-xl p-3 mb-4 bg-[#fef3c7] border-2 border-[#d97706] text-xs text-[#78350f] font-semibold space-y-1">
            <div>
              Aucune manette active. Branche-la puis <strong>appuie sur un bouton</strong> avec cet onglet au premier plan.
            </div>
            {isInIframe && (
              <div className="font-normal text-[11px]">
                Astuce : dans l’aperçu intégré, clique d’abord dans le jeu (ou ouvre l’URL du jeu dans un nouvel onglet HTTPS).
              </div>
            )}
          </div>
        )}

        {/* Button remapping */}
        <div className="space-y-2 mb-4">
          {REMAP_ROWS.map((row) => {
            const isListening = listening === row.key;
            return (
              <div
                key={row.key}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#f7eedb] border border-[#2b2118]/15 px-3 py-2"
              >
                <div>
                  <div className="text-xs font-bold">{row.label}</div>
                  <div className="text-[10px] text-[#6b5642]">
                    Défaut : {row.hint} · Actuel : {bindings[row.key].join(' / ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setListening(isListening ? null : row.key)}
                  className={`arcade-btn px-3 py-1 rounded-md text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                    isListening
                      ? 'bg-[#ef4444] text-white'
                      : 'bg-white hover:bg-[#fde047] text-[#2b2118]'
                  }`}
                >
                  {isListening ? 'Appuie...' : 'Changer'}
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            onBindingsChange({ ...DEFAULT_GAMEPAD_BINDINGS });
            setListening(null);
          }}
          className="arcade-btn w-full py-2 rounded-lg bg-[#f3e8d2] hover:bg-[#e7d6b5] text-[#2b2118] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Réinitialiser les boutons par défaut
        </button>
      </div>
    </div>
  );
};
