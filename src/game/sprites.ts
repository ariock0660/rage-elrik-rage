import { PlayerAction, SpriteLayout, SpritesheetConfig } from './types';

export interface ProcessedFrame {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  // Tight opaque bounds inside canvas for jitter-free foot alignment
  trimX: number;
  trimY: number;
  trimW: number;
  trimH: number;
}

export interface ActionFrames {
  run: ProcessedFrame[];
  jump: ProcessedFrame[];
  doubleJump: ProcessedFrame[];
  turn: ProcessedFrame[];
}

export const VALKYRIE_URLS: Record<PlayerAction, string> = {
  run: './assets/aistudio/course_2360bc27.jpg',
  jump: './assets/aistudio/saut_52ebdcd9.jpg',
  doubleJump: './assets/aistudio/double_saut_ee539260.jpg',
  turn: './assets/aistudio/retourner_fa0acac2.jpg',
};

export const DEFAULT_SPRITESHEET_CONFIG: SpritesheetConfig = {
  mode: 'valkyrie',
  layout: '4x4',
  framePreset: 'auto',
  customFrameW: 64,
  customFrameH: 64,
  removeWhiteBg: true,
  customImageName: null,
};

/**
 * Flood-fills near-white outer background pixels from the image edges to alpha=0
 * while preserving interior white details (fur collar, eye whites, horn shine).
 */
function stripOuterWhiteBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const stack = new Int32Array(total);
  let sp = 0;

  const isBgLike = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const a = data[p + 3];
    if (a < 20) return true;
    // Near-white low-saturation JPEG background
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return min >= 224 && max - min <= 26;
  };

  const pushIfBg = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isBgLike(idx)) {
      visited[idx] = 1;
      stack[sp++] = idx;
    }
  };

  // Seed flood fill from all 4 border edges
  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (sp > 0) {
    const idx = stack[--sp];
    const p = idx * 4;
    data[p + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    pushIfBg(x - 1, y);
    pushIfBg(x + 1, y);
    pushIfBg(x, y - 1);
    pushIfBg(x, y + 1);
  }

  // Soft 1-pixel anti-halo pass for edge pixels bordering transparent background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (data[p + 3] === 0) continue;
      const min = Math.min(data[p], data[p + 1], data[p + 2]);
      const max = Math.max(data[p], data[p + 1], data[p + 2]);
      if (min >= 200 && max - min <= 32) {
        const adjTransparent =
          data[(idx - 1) * 4 + 3] === 0 ||
          data[(idx + 1) * 4 + 3] === 0 ||
          data[(idx - w) * 4 + 3] === 0 ||
          data[(idx + w) * 4 + 3] === 0;
        if (adjTransparent) {
          data[p + 3] = Math.min(data[p + 3], 60);
        }
      }
    }
  }

  // Keep the main character component and drop detached specks or neighbor-frame slivers touching cell edges
  const compVisited = new Uint8Array(total);
  const compQueue = new Int32Array(total);
  const components: { pixels: Int32Array; size: number; touchesLR: boolean }[] = [];
  let maxCompSize = 0;

  for (let i = 0; i < total; i++) {
    if (compVisited[i] || data[i * 4 + 3] < 40) continue;
    let head = 0;
    let tail = 0;
    let touchesLR = false;
    compVisited[i] = 1;
    compQueue[tail++] = i;
    while (head < tail) {
      const cur = compQueue[head++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      if (cx === 0 || cx === w - 1) touchesLR = true;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < w - 1 ? cur + 1 : -1,
        cy > 0 ? cur - w : -1,
        cy < h - 1 ? cur + w : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && !compVisited[n] && data[n * 4 + 3] >= 40) {
          compVisited[n] = 1;
          compQueue[tail++] = n;
        }
      }
    }
    if (tail > maxCompSize) maxCompSize = tail;
    components.push({ pixels: compQueue.slice(0, tail), size: tail, touchesLR });
  }

  for (const comp of components) {
    const isTiny = comp.size < Math.max(24, total * 0.008);
    const isNeighborSliver = comp.touchesLR && comp.size < maxCompSize;
    if (isTiny || isNeighborSliver) {
      for (let k = 0; k < comp.size; k++) {
        data[comp.pixels[k] * 4 + 3] = 0;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

function computeOpaqueBounds(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 36) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { trimX: 0, trimY: 0, trimW: w, trimH: h };
  }
  return {
    trimX: minX,
    trimY: minY,
    trimW: maxX - minX + 1,
    trimH: maxY - minY + 1,
  };
}

function sliceCell(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  targetMaxDim: number,
  removeWhiteBg: boolean
): ProcessedFrame {
  const scale = Math.min(1, targetMaxDim / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const c = document.createElement('canvas');
  c.width = dw;
  c.height = dh;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = dw > 64;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);

  if (removeWhiteBg) {
    stripOuterWhiteBackground(ctx, dw, dh);
  }

  const bounds = computeOpaqueBounds(ctx, dw, dh);
  return {
    canvas: c,
    w: dw,
    h: dh,
    ...bounds,
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Loads the 4 user-attached Viking girl spritesheets (8x2 grids of 16 frames each).
 * Picks balanced keyframes from each sheet for crisp, expressive 2D platforming.
 */
export async function loadValkyrieSprites(): Promise<ActionFrames> {
  const entries = await Promise.all(
    (Object.keys(VALKYRIE_URLS) as PlayerAction[]).map(async (action) => {
      const img = await loadImage(VALKYRIE_URLS[action]);
      const cols = 8;
      const rows = 2;
      const cw = img.naturalWidth / cols;
      const ch = img.naturalHeight / rows;

      // Pick crisp top-row sequence (8 smooth frames for run/jump/doubleJump/turn)
      const frames: ProcessedFrame[] = [];
      const row = 0;
      const maxDim = 180;
      for (let col = 0; col < cols; col++) {
        // For turn-around sheet, take frames 0..6 for quick snappy spin/skid
        frames.push(sliceCell(img, col * cw, row * ch, cw, ch, maxDim, true));
      }
      return [action, frames] as const;
    })
  );

  const map: Partial<ActionFrames> = {};
  for (const [action, frames] of entries) {
    map[action] = frames;
  }
  return map as ActionFrames;
}

export function getLayoutDims(layout: SpriteLayout): { cols: number; rows: number } {
  switch (layout) {
    case '16x1':
      return { cols: 16, rows: 1 };
    case '8x2':
      return { cols: 8, rows: 2 };
    case '4x4':
    default:
      return { cols: 4, rows: 4 };
  }
}

/**
 * Slices a single user-imported 16-frame spritesheet into the 4 required actions:
 * - Action 1 (0..3)  : Courir (Run)
 * - Action 2 (4..7)  : Sauter (Jump)
 * - Action 3 (8..11) : Double saut (Double Jump)
 * - Action 4 (12..15): Se retourner (Turn / Skid)
 */
export function sliceCustomSpritesheet(
  img: HTMLImageElement,
  config: SpritesheetConfig
): ActionFrames {
  const { cols, rows } = getLayoutDims(config.layout);
  let fw: number;
  let fh: number;

  if (config.framePreset === 'auto') {
    fw = img.naturalWidth / cols;
    fh = img.naturalHeight / rows;
  } else if (config.framePreset === 'custom') {
    fw = Math.max(8, config.customFrameW);
    fh = Math.max(8, config.customFrameH);
  } else {
    fw = Number(config.framePreset);
    fh = Number(config.framePreset);
  }

  const all: ProcessedFrame[] = [];
  for (let i = 0; i < 16; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const sx = col * fw;
    const sy = row * fh;
    const safeW = Math.max(1, Math.min(fw, img.naturalWidth - sx));
    const safeH = Math.max(1, Math.min(fh, img.naturalHeight - sy));
    all.push(sliceCell(img, sx, sy, safeW, safeH, 160, config.removeWhiteBg));
  }

  return {
    run: all.slice(0, 4),
    jump: all.slice(4, 8),
    doubleJump: all.slice(8, 12),
    turn: all.slice(12, 16),
  };
}

export async function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return loadImage(dataUrl);
}

/**
 * Draws the built-in readable retro pixel placeholder character for all 4 actions:
 * clearly differentiates Run, Jump, Double Jump (spin + cyan boost halo), and Turn/Skid.
 */
export function drawPlaceholderCharacter(
  ctx: CanvasRenderingContext2D,
  action: PlayerAction,
  frameIdx: number,
  height: number,
  idleTime?: number
): void {
  const s = height / 48; // Base design height 48 units, feet at y=0, centered at x=0
  const isIdle = typeof idleTime === 'number';
  ctx.save();
  ctx.scale(s, s);

  if (isIdle) {
    const breath = Math.sin(idleTime * 3.2);
    ctx.scale(1 - breath * 0.025, 1 + breath * 0.032);
  }

  const cycle = frameIdx % 4;
  // Double jump performs an unmistakable mid-air tuck spin
  if (action === 'doubleJump') {
    ctx.translate(0, -24);
    ctx.rotate((cycle / 4) * Math.PI * 2);
    ctx.translate(0, 24);
  }

  const bob = isIdle
    ? Math.sin(idleTime * 3.2) * 0.9
    : action === 'run'
    ? cycle % 2 === 0
      ? 0
      : -2.5
    : 0;
  const lean = isIdle ? Math.sin(idleTime * 1.6) * 0.025 : action === 'turn' ? -0.22 : action === 'run' ? 0.08 : 0;
  ctx.rotate(lean);

  const stride = isIdle
    ? 0
    : action === 'run'
    ? [-7, 0, 7, 0][cycle]
    : action === 'jump'
    ? [5, 7, 3, 2][cycle]
    : action === 'turn'
    ? [-6, -4, -2, -5][cycle]
    : 0;

  // Back leg
  ctx.fillStyle = '#3b2f2f';
  ctx.fillRect(-5 - stride * 0.7, -14 + bob, 6, 14);
  // Boots
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-5 - stride * 0.7, -5 + bob, 8, 5);

  // Front leg
  ctx.fillStyle = '#4b3b3b';
  ctx.fillRect(-1 + stride * 0.7, -14 + bob, 6, 14);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(-1 + stride * 0.7, -5 + bob, 8, 5);

  // Body tunic (warm viking grey/brown with crisp dark outline)
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-10, -29 + bob, 20, 17);
  ctx.fillStyle = action === 'doubleJump' ? '#0284c7' : action === 'turn' ? '#ea580c' : '#b45309';
  ctx.fillRect(-8, -27 + bob, 16, 13);
  // Belt
  ctx.fillStyle = '#451a03';
  ctx.fillRect(-8, -19 + bob, 16, 3);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-2, -19 + bob, 4, 3);

  // Scarf / Cape trailing behind
  ctx.fillStyle = action === 'turn' ? '#f97316' : '#dc2626';
  const scarfSwing = isIdle
    ? -11 - (Math.sin(idleTime * 2.8) > 0.2 ? 2 : 0)
    : action === 'turn'
    ? 12
    : -11 - (cycle % 2) * 3;
  ctx.fillRect(action === 'turn' ? 4 : scarfSwing, -28 + bob, 9, 5);

  // Head
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-11, -46 + bob, 22, 19);
  ctx.fillStyle = '#fde6c4';
  ctx.fillRect(-9, -44 + bob, 18, 15);

  // Blonde hair + fringe
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-10, -45 + bob, 20, 6);
  ctx.fillRect(-11, -42 + bob, 5, 11);

  // Eye (looking forward, blinks periodically while idle)
  const isBlinking = isIdle && idleTime % 3.2 > 3.04;
  ctx.fillStyle = '#111827';
  if (isBlinking) {
    ctx.fillRect(2, -35 + bob, 4, 1.5);
  } else if (action === 'turn') {
    // Surprised determined skid brow
    ctx.fillRect(-2, -37 + bob, 3, 4);
    ctx.fillRect(4, -37 + bob, 3, 4);
  } else {
    ctx.fillRect(2, -38 + bob, 3.5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2.5, -38 + bob, 1.5, 2);
  }

  // Little horned helmet
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-11, -48 + bob, 22, 5);
  ctx.fillStyle = '#f8fafc';
  // Left horn
  ctx.beginPath();
  ctx.moveTo(-10, -46 + bob);
  ctx.lineTo(-16, -53 + bob);
  ctx.lineTo(-7, -48 + bob);
  ctx.closePath();
  ctx.fill();
  // Right horn
  ctx.beginPath();
  ctx.moveTo(10, -46 + bob);
  ctx.lineTo(16, -53 + bob);
  ctx.lineTo(7, -48 + bob);
  ctx.closePath();
  ctx.fill();

  // Action accent badge effect
  if (action === 'doubleJump') {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -24, 24, 0, Math.PI * 2);
    ctx.stroke();
  } else if (action === 'turn') {
    // Skid dust puffs in front
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(12, -2, 4.5, 0, Math.PI * 2);
    ctx.arc(18, -5, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

const tintedFramesCache = new WeakMap<ActionFrames, Map<string, ActionFrames>>();

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length !== 6) return null;
  const n = Number.parseInt(clean, 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function recolorProcessedFrame(
  src: ProcessedFrame,
  targetRgb: [number, number, number]
): ProcessedFrame {
  const c = document.createElement('canvas');
  c.width = src.w;
  c.height = src.h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src.canvas, 0, 0);

  const img = ctx.getImageData(0, 0, src.w, src.h);
  const data = img.data;
  const [tr, tg, tb] = targetRgb;
  const topY = src.trimY;
  const hSpan = Math.max(1, src.trimH);

  for (let y = src.trimY; y < src.trimY + src.trimH; y++) {
    const relY = (y - topY) / hSpan;
    for (let x = src.trimX; x < src.trimX + src.trimW; x++) {
      const p = (y * src.w + x) * 4;
      const a = data[p + 3];
      if (a < 40) continue;

      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max - min;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Preserve crisp black outlines & bright white fur / sclera / horn shine
      if (lum < 44 || (lum > 208 && sat < 45)) continue;
      // Preserve warm pale peach face/hands
      if (r > 208 && g > 162 && b > 130 && r >= g && g >= b - 10) continue;
      // Preserve golden blonde hair
      if (r > 175 && g > 138 && r - b > 40) continue;
      // Preserve bright blue eyes on the upper head
      if (relY < 0.58 && b > r + 26 && b > g + 6) continue;

      // Recolor low-saturation slate/taupe tunic, sleeves, headband & pants
      const isNeutralArmor = sat <= 50 && lum >= 44 && lum <= 205;
      const isBodyGarment = relY >= 0.54 && lum >= 44 && lum <= 190 && r - b < 62;
      if (!isNeutralArmor && !isBodyGarment) continue;

      // Smooth luminance-preserving colorize so original shading stays rich
      const shade = Math.max(0.28, Math.min(1.42, lum / 128));
      const nr = Math.min(255, Math.round(tr * shade));
      const ng = Math.min(255, Math.round(tg * shade));
      const nb = Math.min(255, Math.round(tb * shade));
      const blend = 0.82;
      data[p] = Math.round(r * (1 - blend) + nr * blend);
      data[p + 1] = Math.round(g * (1 - blend) + ng * blend);
      data[p + 2] = Math.round(b * (1 - blend) + nb * blend);
    }
  }

  ctx.putImageData(img, 0, 0);
  return {
    canvas: c,
    w: src.w,
    h: src.h,
    trimX: src.trimX,
    trimY: src.trimY,
    trimW: src.trimW,
    trimH: src.trimH,
  };
}

/**
 * Returns a cached outfit-tinted clone of an ActionFrames spritesheet.
 * If tintHex is empty/null, returns the original untouched frames immediately.
 */
export function getTintedActionFrames(
  base: ActionFrames,
  tintHex?: string | null
): ActionFrames {
  if (!tintHex) return base;
  const key = tintHex.trim().toLowerCase();
  const rgb = parseHexRgb(key);
  if (!rgb) return base;

  let perColor = tintedFramesCache.get(base);
  if (!perColor) {
    perColor = new Map<string, ActionFrames>();
    tintedFramesCache.set(base, perColor);
  }
  const existing = perColor.get(key);
  if (existing) return existing;

  const tinted: ActionFrames = {
    run: base.run.map((f) => recolorProcessedFrame(f, rgb)),
    jump: base.jump.map((f) => recolorProcessedFrame(f, rgb)),
    doubleJump: base.doubleJump.map((f) => recolorProcessedFrame(f, rgb)),
    turn: base.turn.map((f) => recolorProcessedFrame(f, rgb)),
  };
  perColor.set(key, tinted);
  return tinted;
}

