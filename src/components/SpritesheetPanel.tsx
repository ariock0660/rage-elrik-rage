import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Sparkles, Upload, X } from 'lucide-react';
import { ActionFrames, drawPlaceholderCharacter } from '../game/sprites';
import {
  FrameSizePreset,
  PlayerAction,
  SpriteLayout,
  SpriteSourceMode,
  SpritesheetConfig,
} from '../game/types';

interface SpritesheetPanelProps {
  open: boolean;
  onClose: () => void;
  config: SpritesheetConfig;
  onConfigChange: (next: Partial<SpritesheetConfig>) => void;
  onImportFile: (file: File) => void;
  valkyrieFrames: ActionFrames | null;
  customFrames: ActionFrames | null;
  importError: string | null;
}

const PREVIEW_ACTIONS: { key: PlayerAction; label: string; range: string }[] = [
  { key: 'run', label: 'Courir', range: '0–3' },
  { key: 'jump', label: 'Sauter', range: '4–7' },
  { key: 'doubleJump', label: 'Double saut', range: '8–11' },
  { key: 'turn', label: 'Retourner', range: '12–15' },
];

export const SpritesheetPanel: React.FC<SpritesheetPanelProps> = ({
  open,
  onClose,
  config,
  onConfigChange,
  onImportFile,
  valkyrieFrames,
  customFrames,
  importError,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  if (!open) return null;

  const activeFrames =
    config.mode === 'custom'
      ? customFrames
      : config.mode === 'valkyrie'
      ? valkyrieFrames
      : null;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImportFile(file);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end p-4 sm:p-6 pointer-events-auto bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Configuration de la spritesheet"
      onClick={onClose}
    >
      <div
        className="pixel-panel rounded-xl w-full max-w-md max-h-[92vh] overflow-y-auto p-5 text-[#2b2118]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#2b2118]/15">
          <div>
            <h2 className="font-display text-xl font-bold leading-tight">Spritesheet 16 frames</h2>
            <p className="text-xs text-[#6b5642]">
              4 actions × 4 frames : importer ou ajuster en direct
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panneau spritesheet"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#f3e8d2] hover:bg-[#e7d6b5] border-2 border-[#2b2118] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source mode selector */}
        <div className="mb-4">
          <div className="text-xs font-bold mb-1.5 text-[#5c4835]">Personnage actif</div>
          <div className="grid grid-cols-3 gap-1.5 bg-[#efe3cb] p-1 rounded-lg border-2 border-[#2b2118]/20">
            {(
              [
                { id: 'valkyrie', label: 'Valkyrie' },
                { id: 'custom', label: 'Image perso' },
                { id: 'placeholder', label: 'Placeholder' },
              ] as { id: SpriteSourceMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onConfigChange({ mode: opt.id })}
                className={`py-1.5 px-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  config.mode === opt.id
                    ? 'bg-[#2b2118] text-[#fff9eb]'
                    : 'text-[#5c4835] hover:bg-[#e5d4b3]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Drag & drop import zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`mb-4 rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
            dragging
              ? 'border-[#ea580c] bg-[#ffedd5]'
              : 'border-[#8b735b] bg-[#f7eedb]'
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportFile(f);
              e.target.value = '';
            }}
          />
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-[#fef3c7] border-2 border-[#2b2118] flex items-center justify-center">
              <ImagePlus className="w-5 h-5 text-[#92400e]" />
            </div>
            <div className="text-sm font-bold">
              Déposez votre spritesheet ici
            </div>
            <p className="text-xs text-[#6b5642]">
              PNG, JPG ou WebP · 16 frames (4 actions)
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="arcade-btn mt-1 px-4 py-1.5 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] text-[#2b2118] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Choisir un fichier
            </button>
            {config.customImageName && (
              <div className="text-xs text-[#15803d] font-semibold mt-0.5 truncate max-w-full">
                Chargée : {config.customImageName}
              </div>
            )}
            {importError && (
              <div className="text-xs text-[#b91c1c] font-semibold mt-0.5">
                {importError}
              </div>
            )}
          </div>
        </div>

        {/* Layout & Frame size settings */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <label className="block">
            <span className="text-xs font-bold text-[#5c4835] block mb-1">
              Disposition (grille)
            </span>
            <select
              value={config.layout}
              onChange={(e) => onConfigChange({ layout: e.target.value as SpriteLayout })}
              className="w-full rounded-lg border-2 border-[#2b2118] bg-white px-2.5 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
            >
              <option value="4x4">Grille 4 × 4</option>
              <option value="16x1">Ligne 16 × 1</option>
              <option value="8x2">Grille 8 × 2</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-bold text-[#5c4835] block mb-1">
              Taille d’une frame
            </span>
            <select
              value={config.framePreset}
              onChange={(e) =>
                onConfigChange({ framePreset: e.target.value as FrameSizePreset })
              }
              className="w-full rounded-lg border-2 border-[#2b2118] bg-white px-2.5 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
            >
              <option value="auto">Automatique</option>
              <option value="32">32 × 32 px</option>
              <option value="64">64 × 64 px</option>
              <option value="96">96 × 96 px</option>
              <option value="128">128 × 128 px</option>
              <option value="custom">Personnalisée</option>
            </select>
          </label>
        </div>

        {config.framePreset === 'custom' && (
          <div className="grid grid-cols-2 gap-3 mb-4">
            <label className="block">
              <span className="text-xs font-bold text-[#5c4835] block mb-1">Largeur (px)</span>
              <input
                type="number"
                min={8}
                max={1024}
                value={config.customFrameW}
                onChange={(e) =>
                  onConfigChange({ customFrameW: Math.max(8, Number(e.target.value) || 32) })
                }
                className="w-full rounded-lg border-2 border-[#2b2118] bg-white px-2.5 py-1.5 text-sm font-mono-num font-bold"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[#5c4835] block mb-1">Hauteur (px)</span>
              <input
                type="number"
                min={8}
                max={1024}
                value={config.customFrameH}
                onChange={(e) =>
                  onConfigChange({ customFrameH: Math.max(8, Number(e.target.value) || 32) })
                }
                className="w-full rounded-lg border-2 border-[#2b2118] bg-white px-2.5 py-1.5 text-sm font-mono-num font-bold"
              />
            </label>
          </div>
        )}

        {/* White background auto-strip toggle */}
        <label className="flex items-center gap-2.5 mb-4 p-2.5 rounded-lg bg-[#f3e8d2] border border-[#2b2118]/15 cursor-pointer">
          <input
            type="checkbox"
            checked={config.removeWhiteBg}
            onChange={(e) => onConfigChange({ removeWhiteBg: e.target.checked })}
            className="w-4 h-4 accent-[#ea580c] rounded cursor-pointer"
          />
          <span className="text-xs font-semibold text-[#2b2118] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#ea580c]" />
            Détourer automatiquement le fond blanc
          </span>
        </label>

        {/* Live animated preview of all 4 actions */}
        <div>
          <div className="text-xs font-bold text-[#5c4835] mb-2">
            Aperçu animé en direct (4 actions)
          </div>
          <div className="grid grid-cols-4 gap-2">
            {PREVIEW_ACTIONS.map((item) => (
              <ActionPreviewTile
                key={item.key}
                action={item.key}
                label={item.label}
                range={item.range}
                frames={activeFrames}
                usePlaceholder={config.mode === 'placeholder' || !activeFrames}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const ActionPreviewTile: React.FC<{
  action: PlayerAction;
  label: string;
  range: string;
  frames: ActionFrames | null;
  usePlaceholder: boolean;
}> = ({ action, label, range, frames, usePlaceholder }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const start = performance.now();

    const drawFrame = () => {
      const elapsed = Math.max(0, (performance.now() - start) / 1000);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle sky checkerboard
      ctx.fillStyle = '#cbe6ff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b4daff';
      for (let y = 0; y < h; y += 10) {
        for (let x = (y / 10) % 2 === 0 ? 0 : 10; x < w; x += 20) {
          ctx.fillRect(x, y, 10, 10);
        }
      }

      ctx.save();
      ctx.translate(w / 2, h - 8);
      if (usePlaceholder || !frames) {
        const idx = Math.floor(elapsed * 6) % 4;
        drawPlaceholderCharacter(ctx, action, idx, 48);
      } else {
        const list = frames[action];
        if (list && list.length > 0) {
          const idx = ((Math.floor(elapsed * 7) % list.length) + list.length) % list.length;
          const fr = list[idx];
          if (fr) {
            const targetH = 54;
            const sc = targetH / Math.max(1, fr.trimH);
            const dw = fr.trimW * sc;
            const dh = fr.trimH * sc;
            ctx.drawImage(
              fr.canvas,
              fr.trimX,
              fr.trimY,
              fr.trimW,
              fr.trimH,
              -dw / 2,
              -dh,
              dw,
              dh
            );
          }
        }
      }
      ctx.restore();
    };

    drawFrame();
    const id = window.setInterval(drawFrame, 125);
    return () => window.clearInterval(id);
  }, [action, frames, usePlaceholder]);

  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={canvasRef}
        width={76}
        height={72}
        className="w-full rounded-lg border-2 border-[#2b2118] bg-[#cbe6ff]"
      />
      <div className="text-[11px] font-bold mt-1 leading-tight text-center">{label}</div>
      <div className="text-[10px] font-mono-num text-[#6b5642]">{range}</div>
    </div>
  );
};
