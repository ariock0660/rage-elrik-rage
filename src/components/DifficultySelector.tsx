import React from 'react';
import { DIFFICULTY_CONFIGS, DIFFICULTY_ORDER } from '../game/level';
import { Difficulty } from '../game/types';

interface DifficultySelectorProps {
  value: Difficulty;
  onChange: (difficulty: Difficulty) => void;
  variant?: 'onDark' | 'onLight';
  showDescription?: boolean;
}

const ACTIVE_STYLE: Record<Difficulty, string> = {
  easy: 'bg-[#22c55e] text-white hud-text-stroke-sm border-[#2b2118] shadow-[inset_0_-2px_0_#15803d]',
  normal: 'bg-[#f59e0b] text-[#2b2118] border-[#2b2118] shadow-[inset_0_-2px_0_#b45309]',
  max: 'bg-[#ef4444] text-white hud-text-stroke-sm border-[#2b2118] shadow-[inset_0_-2px_0_#991b1b]',
};

export const DifficultySelector: React.FC<DifficultySelectorProps> = ({
  value,
  onChange,
  variant = 'onLight',
  showDescription = true,
}) => {
  const containerBg =
    variant === 'onDark'
      ? 'bg-[#2b2118]/75 border-[#2b2118] shadow-[0_3px_0_rgba(0,0,0,0.45)]'
      : 'bg-[#f3e8d2] border-[#2b2118]';

  const inactiveStyle =
    variant === 'onDark'
      ? 'text-white/90 hover:bg-white/15 border-transparent'
      : 'text-[#5c4835] hover:bg-[#e7d6b5] border-transparent';

  const descStyle =
    variant === 'onDark'
      ? 'text-white font-semibold hud-text-stroke-sm'
      : 'text-[#6b5642] font-semibold';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        role="group"
        aria-label="Difficulté"
        className={`inline-flex items-center gap-1 p-1 rounded-xl border-2 ${containerBg}`}
      >
        {DIFFICULTY_ORDER.map((diff) => {
          const cfg = DIFFICULTY_CONFIGS[diff];
          const active = value === diff;
          return (
            <button
              key={diff}
              type="button"
              data-difficulty={diff}
              aria-pressed={active}
              onClick={() => onChange(diff)}
              className={`px-3 py-1 rounded-lg border-2 font-display text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active ? ACTIVE_STYLE[diff] : inactiveStyle
              }`}
            >
              {cfg.label}
            </button>
          );
        })}
      </div>
      {showDescription && (
        <div className={`text-[11px] leading-tight ${descStyle}`}>
          Difficulté : {DIFFICULTY_CONFIGS[value].shortDesc}
        </div>
      )}
    </div>
  );
};
