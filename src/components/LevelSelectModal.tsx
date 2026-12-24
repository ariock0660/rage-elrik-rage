import React from 'react';
import { Check, Flame, X } from 'lucide-react';
import { LEVEL_METAS, LevelMeta } from '../game/level';

interface LevelSelectModalProps {
  open: boolean;
  onClose: () => void;
  currentLevel: number;
  completedLevels: number[];
  bestTimes: Record<number, number>;
  onSelectLevel: (index: number) => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  open,
  onClose,
  currentLevel,
  completedLevels,
  bestTimes,
  onSelectLevel,
}) => {
  if (!open) return null;

  const surfaceLevels = LEVEL_METAS.filter((m) => !m.underground);
  const undergroundLevels = LEVEL_METAS.filter((m) => m.underground);

  const renderGrid = (levels: LevelMeta[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
      {levels.map((meta) => {
        const done = completedLevels.includes(meta.index);
        const active = meta.index === currentLevel;
        const best = bestTimes[meta.index];
        return (
          <button
            key={meta.index}
            type="button"
            onClick={() => onSelectLevel(meta.index)}
            className={`arcade-btn rounded-xl p-2.5 text-left flex flex-col justify-between min-h-[108px] cursor-pointer ${
              active
                ? 'bg-[#fde047] hover:bg-[#facc15]'
                : done
                ? 'bg-[#dcfce7] hover:bg-[#bbf7d0]'
                : meta.underground
                ? 'bg-[#f1f5f9] hover:bg-[#e2e8f0]'
                : 'bg-white hover:bg-[#fef3c7]'
            }`}
          >
            <div className="flex items-center justify-between w-full gap-1">
              <span
                className="w-6 h-6 rounded-md border-2 border-[#2b2118] flex items-center justify-center font-display text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: meta.theme.skyTop }}
              >
                {meta.index + 1}
              </span>
              {done ? (
                <span className="w-5 h-5 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              ) : meta.underground ? (
                <Flame className="w-4 h-4 text-[#ea580c] shrink-0" aria-hidden="true" />
              ) : null}
            </div>

            <div className="mt-2">
              <div className="font-display text-xs font-bold leading-snug line-clamp-2">
                {meta.name}
              </div>
              <div className="text-[10px] font-semibold text-[#5c4835] mt-0.5">
                {meta.difficulty}
              </div>
              {best !== undefined ? (
                <div className="text-[10px] font-mono-num font-bold text-[#15803d] mt-0.5">
                  {best.toFixed(1)}s
                </div>
              ) : meta.scrollSpeed ? (
                <div className="text-[10px] font-mono-num font-semibold text-[#c2410c] mt-0.5">
                  {meta.scrollSpeed} px/s
                </div>
              ) : null}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Choisir un niveau"
      onClick={onClose}
    >
      <div
        className="pixel-panel rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 text-[#2b2118]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#2b2118]/15">
          <div>
            <h2 className="font-display text-2xl font-bold leading-tight">
              Les 20 niveaux
            </h2>
            <p className="text-xs text-[#6b5642]">
              {completedLevels.length} / {LEVEL_METAS.length} terminé
              {completedLevels.length > 1 ? 's' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la sélection de niveaux"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#f3e8d2] hover:bg-[#e7d6b5] border-2 border-[#2b2118] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-5">
          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#6b5642] mb-2">
              Surface (1–10)
            </h3>
            {renderGrid(surfaceLevels)}
          </div>

          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#c2410c] mb-2 inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Sous-sol · Auto-scroll (11–20)
            </h3>
            {renderGrid(undergroundLevels)}
          </div>
        </div>
      </div>
    </div>
  );
};
