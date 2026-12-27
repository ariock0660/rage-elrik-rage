import React from 'react';
import { Check } from 'lucide-react';
import { OUTFIT_COLORS, OutfitColorOption } from '../game/types';

interface OutfitColorPickerProps {
  value: string; // OutfitColorOption.id
  onChange: (option: OutfitColorOption) => void;
  variant?: 'onLight' | 'onDark';
  showLabel?: boolean;
}

export const OutfitColorPicker: React.FC<OutfitColorPickerProps> = ({
  value,
  onChange,
  variant = 'onLight',
  showLabel = true,
}) => {
  const activeOption =
    OUTFIT_COLORS.find((c) => c.id === value) ?? OUTFIT_COLORS[0];

  const labelClass =
    variant === 'onDark'
      ? 'text-white font-semibold hud-text-stroke-sm'
      : 'text-[#5c4835] font-bold';

  return (
    <div className="flex flex-col items-center gap-1.5">
      {showLabel && (
        <div className={`text-[11px] leading-tight ${labelClass}`}>
          Tenue : {activeOption.label}
        </div>
      )}
      <div
        role="group"
        aria-label="Couleur de tenue"
        className={`inline-flex flex-wrap items-center justify-center gap-1.5 ${
          variant === 'onDark'
            ? 'px-2 py-1.5 rounded-xl bg-[#2b2118]/70 border-2 border-[#2b2118]'
            : ''
        }`}
      >
        {OUTFIT_COLORS.map((opt) => {
          const active = opt.id === activeOption.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-outfit-color={opt.id}
              aria-label={`Tenue ${opt.label}`}
              aria-pressed={active}
              title={opt.label}
              onClick={() => onChange(opt)}
              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform ${
                active
                  ? 'border-[#2b2118] ring-2 ring-white scale-110 shadow-[0_2px_0_#2b2118]'
                  : 'border-[#2b2118]/70 hover:scale-105'
              }`}
              style={{
                background:
                  opt.tintHex === null
                    ? 'linear-gradient(135deg, #e2e8f0 0%, #94a3b8 55%, #475569 100%)'
                    : opt.hex,
              }}
            >
              {active && (
                <Check
                  className="w-3.5 h-3.5 stroke-[3]"
                  style={{
                    color: opt.id === 'amber' || opt.id === 'classic' ? '#2b2118' : '#ffffff',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
