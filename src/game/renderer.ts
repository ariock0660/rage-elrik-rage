import { ActionFrames, drawPlaceholderCharacter, getTintedActionFrames } from './sprites';
import {
  Coin,
  DoodleHazard,
  DoodlePlatform,
  FallingBlock,
  MicroHazard,
  MicroPoint,
  MicroProp,
  MicroTableStyle,
  MovingPlatform,
  PLAYER_HITBOX_H,
  PLAYER_HITBOX_W,
  PLAYER_VISUAL_H,
  RemotePlayerState,
  Spike,
  SpikeBlock,
  SpritesheetConfig,
  TILE_SIZE,
  Tile,
  WORLD_HEIGHT,
  WorldState,
} from './types';

export interface RenderResources {
  valkyrie: ActionFrames | null;
  custom: ActionFrames | null;
  spriteConfig: SpritesheetConfig;
  localTintHex?: string | null;
  mpCollisions?: boolean;
  remotePlayers?: RemotePlayerState[];
}

function drawClouds(ctx: CanvasRenderingContext2D, camX: number, viewW: number, time: number): void {
  const parallax = camX * 0.25 + time * 8;
  const spacing = 340;
  const start = Math.floor((parallax - 200) / spacing);
  const end = Math.ceil((parallax + viewW + 200) / spacing);

  for (let i = start; i <= end; i++) {
    const cx = i * spacing - parallax;
    const cy = 84 + ((Math.abs(i * 73) % 3) * 52);
    const scale = 0.85 + ((Math.abs(i * 37) % 3) * 0.22);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Subtle crisp outline under cloud
    ctx.fillStyle = '#d7eaff';
    ctx.beginPath();
    ctx.roundRect(-52, 6, 104, 24, 12);
    ctx.fill();

    // Pure fluffy white puffs (solid unified fill without horizontal hairline)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-50, 0, 100, 25, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-22, -3, 18, 0, Math.PI * 2);
    ctx.arc(4, -13, 24, 0, Math.PI * 2);
    ctx.arc(28, -1, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawHills(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  hillLight = '#72c97a',
  hillDark = '#58ad62'
): void {
  // Distant soft hills with smooth curved shading (zero vertical seam)
  const farParallax = camX * 0.35;
  const farSpacing = 520;
  const fStart = Math.floor((farParallax - 300) / farSpacing);
  const fEnd = Math.ceil((farParallax + viewW + 300) / farSpacing);
  for (let i = fStart; i <= fEnd; i++) {
    const hx = i * farSpacing - farParallax;
    const hh = 155 + (Math.abs(i * 41) % 3) * 45;
    const grad = ctx.createLinearGradient(hx - 140, 580 - hh, hx + 140, 580);
    grad.addColorStop(0, hillLight);
    grad.addColorStop(1, hillDark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(hx - 210, 580);
    ctx.quadraticCurveTo(hx, 580 - hh * 1.45, hx + 210, 580);
    ctx.closePath();
    ctx.fill();
  }

  // Closer cheerful rounded bushes
  const nearParallax = camX * 0.6;
  const nearSpacing = 310;
  const nStart = Math.floor((nearParallax - 200) / nearSpacing);
  const nEnd = Math.ceil((nearParallax + viewW + 200) / nearSpacing);
  for (let i = nStart; i <= nEnd; i++) {
    const bx = i * nearSpacing - nearParallax;
    ctx.fillStyle = '#38a14c';
    ctx.beginPath();
    ctx.arc(bx - 26, 578, 26, Math.PI, 0);
    ctx.arc(bx + 2, 578, 34, Math.PI, 0);
    ctx.arc(bx + 30, 578, 24, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#56c763';
    ctx.beginPath();
    ctx.arc(bx - 24, 576, 18, Math.PI, 0);
    ctx.arc(bx, 574, 24, Math.PI, 0);
    ctx.arc(bx + 24, 576, 16, Math.PI, 0);
    ctx.fill();
  }
}

function drawUndergroundBg(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  accent: string,
  dark: string
): void {
  // Distant carved rock pillars with subtle atmospheric depth
  const farParallax = camX * 0.28;
  const farSpacing = 390;
  const fStart = Math.floor((farParallax - 200) / farSpacing);
  const fEnd = Math.ceil((farParallax + viewW + 200) / farSpacing);
  for (let i = fStart; i <= fEnd; i++) {
    const px = i * farSpacing - farParallax;
    const pw = 66 + (Math.abs(i * 29) % 3) * 26;
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.52;
    ctx.fillRect(px, 0, pw, WORLD_HEIGHT);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(px + pw - 10, 0, 10, WORLD_HEIGHT);
  }
  ctx.globalAlpha = 1;

  // Midground cavern rock arches / stalactites along ceiling
  const stalParallax = camX * 0.45;
  const stalSpacing = 120;
  const sStart = Math.floor((stalParallax - 160) / stalSpacing);
  const sEnd = Math.ceil((stalParallax + viewW + 160) / stalSpacing);
  ctx.fillStyle = '#0b1020';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(viewW + 20, 0);
  ctx.lineTo(viewW + 20, 34);
  for (let i = sEnd; i >= sStart; i--) {
    const sx = i * stalSpacing - stalParallax;
    const len = 36 + (Math.abs(i * 53) % 4) * 18;
    ctx.lineTo(sx + 56, 26);
    ctx.lineTo(sx + 28, len);
    ctx.lineTo(sx, 24);
  }
  ctx.lineTo(-20, 34);
  ctx.closePath();
  ctx.fill();

  // Subtle glowing cave ceiling rim
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, 28);
  ctx.lineTo(viewW + 20, 28);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Warm subterranean glowing mist rising from pits at the bottom
  const pitGlow = ctx.createLinearGradient(0, WORLD_HEIGHT - 140, 0, WORLD_HEIGHT);
  pitGlow.addColorStop(0, 'rgba(234, 88, 12, 0)');
  pitGlow.addColorStop(1, 'rgba(239, 68, 68, 0.34)');
  ctx.fillStyle = pitGlow;
  ctx.fillRect(0, WORLD_HEIGHT - 140, viewW, 140);

  // Floating glowing cavern spores / embers
  const moteParallax = camX * 0.18;
  const moteCount = 18;
  for (let i = 0; i < moteCount; i++) {
    const mx = (((i * 197 - moteParallax) % (viewW + 120)) + (viewW + 120)) % (viewW + 120) - 60;
    const my = (((i * 89 - time * (16 + (i % 4) * 6)) % WORLD_HEIGHT) + WORLD_HEIGHT) % WORLD_HEIGHT;
    const pulse = 0.35 + 0.45 * Math.sin(time * 2.4 + i);
    ctx.fillStyle = i % 2 === 0 ? accent : '#fde68a';
    ctx.globalAlpha = pulse * 0.55;
    ctx.beginPath();
    ctx.arc(mx, my, 2 + (i % 3) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawChaseWall(
  ctx: CanvasRenderingContext2D,
  chaseX: number,
  camX: number,
  time: number
): void {
  // Subtle approaching warning chevron glow on left edge before wall enters view
  if (chaseX <= camX + 6) {
    const pulse = 0.4 + 0.35 * Math.sin(time * 9);
    const warn = ctx.createLinearGradient(camX, 0, camX + 90, 0);
    warn.addColorStop(0, `rgba(239, 68, 68, ${pulse * 0.55})`);
    warn.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = warn;
    ctx.fillRect(camX, 0, 90, WORLD_HEIGHT);
    return;
  }

  const wallLeft = Math.min(camX - 40, chaseX - 240);
  const wallW = chaseX - wallLeft;

  // Menacing molten warning halo ahead of the wall
  const halo = ctx.createLinearGradient(chaseX, 0, chaseX + 86, 0);
  halo.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
  halo.addColorStop(0.5, 'rgba(239, 68, 68, 0.22)');
  halo.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(chaseX, 0, 86, WORLD_HEIGHT);

  // Dark obsidian / magma crusher body behind chaseX
  const body = ctx.createLinearGradient(wallLeft, 0, chaseX, 0);
  body.addColorStop(0, '#180507');
  body.addColorStop(0.75, '#7f1d1d');
  body.addColorStop(1, '#ea580c');
  ctx.fillStyle = body;
  ctx.fillRect(wallLeft, 0, wallW, WORLD_HEIGHT);

  // Animated jagged steel/magma teeth along the leading edge
  const toothH = 32;
  const scrollOffset = (time * 90) % toothH;
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(chaseX - 6, -toothH);
  for (let y = -toothH + scrollOffset; y < WORLD_HEIGHT + toothH; y += toothH) {
    ctx.lineTo(chaseX + 16, y + toothH * 0.5);
    ctx.lineTo(chaseX - 6, y + toothH);
  }
  ctx.lineTo(chaseX - 18, WORLD_HEIGHT + toothH);
  ctx.lineTo(chaseX - 18, -toothH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner bright white-gold lava seam for razor-sharp readability
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(chaseX - 5, 0);
  ctx.lineTo(chaseX - 5, WORLD_HEIGHT);
  ctx.stroke();
}

function drawCastle(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  underground = false
): void {
  ctx.save();
  ctx.translate(x, groundY);
  // Base wall
  ctx.fillStyle = underground ? '#334155' : '#c2410c';
  ctx.fillRect(-72, -110, 144, 110);
  ctx.strokeStyle = underground ? '#0f172a' : '#431407';
  ctx.lineWidth = 3;
  ctx.strokeRect(-72, -110, 144, 110);
  // Brick mortar lines
  ctx.strokeStyle = underground ? '#1e293b' : '#7c2d12';
  ctx.lineWidth = 2;
  for (let y = -88; y < 0; y += 22) {
    ctx.beginPath();
    ctx.moveTo(-72, y);
    ctx.lineTo(72, y);
    ctx.stroke();
  }
  // Battlements
  for (let bx = -72; bx < 72; bx += 28) {
    ctx.fillStyle = underground ? '#475569' : '#ea580c';
    ctx.fillRect(bx, -130, 20, 20);
    ctx.strokeStyle = underground ? '#0f172a' : '#431407';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, -130, 20, 20);
  }
  // Central tower
  ctx.fillStyle = underground ? '#475569' : '#d97706';
  ctx.fillRect(-38, -172, 76, 62);
  ctx.strokeStyle = underground ? '#0f172a' : '#431407';
  ctx.lineWidth = 3;
  ctx.strokeRect(-38, -172, 76, 62);
  // Tower roof
  ctx.fillStyle = underground ? '#991b1b' : '#1e3a8a';
  ctx.beginPath();
  ctx.moveTo(-46, -172);
  ctx.lineTo(0, -216);
  ctx.lineTo(46, -172);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Doorway (warm exit glow underground!)
  ctx.fillStyle = underground ? '#f59e0b' : '#29150b';
  ctx.beginPath();
  ctx.roundRect(-22, -56, 44, 56, [22, 22, 0, 0]);
  ctx.fill();
  ctx.restore();
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  t: Tile,
  time: number,
  underground = false,
  accentColor = '#22c55e'
): void {
  if (t.kind === 'invisible' && !t.revealed) return;
  if (t.crumbleState === 'gone') return;

  const bumpY = t.hitBump > 0 ? -Math.sin(t.hitBump * Math.PI) * 9 : 0;
  const shakeX =
    t.crumbleState === 'shaking' ? Math.sin(time * 95 + t.id) * 4.5 : 0;
  const x = t.x + shakeX;
  const y = t.y + bumpY;
  const { w, h } = t;

  if (t.kind === 'grass' || t.kind === 'crumble') {
    // Draw matching faux-dirt / faux-rock column under grass crumble tiles so traps blend in seamlessly!
    if (t.kind === 'crumble' && t.hasGrassTop) {
      for (let r = 1; r <= 2; r++) {
        const dy = y + r * h;
        ctx.fillStyle = underground ? '#1e293b' : '#92400e';
        ctx.fillRect(x, dy, w, h);
        ctx.fillStyle = underground ? '#0f172a' : '#78350f';
        ctx.fillRect(x + 6, dy + 8, 12, 9);
        ctx.fillRect(x + 28, dy + 24, 14, 11);
        ctx.fillStyle = underground ? '#334155' : '#b45309';
        ctx.fillRect(x + 26, dy + 6, 8, 6);
        ctx.fillRect(x + 8, dy + 30, 10, 8);
      }
    }

    // Soil / cavern rock body (identical until crumble starts!)
    ctx.fillStyle = underground ? '#334155' : '#b45309';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = underground ? '#1e293b' : '#92400e';
    ctx.fillRect(x + 4, y + 18, 10, 8);
    ctx.fillRect(x + 28, y + 26, 12, 10);
    ctx.fillRect(x + 12, y + 36, 9, 7);

    // Bright lush grass cap (surface) or glowing mineral stone lip (underground)
    ctx.fillStyle = underground ? accentColor : '#22c55e';
    ctx.fillRect(x, y, w, underground ? 10 : 13);
    ctx.fillStyle = underground ? '#e2e8f0' : '#4ade80';
    ctx.globalAlpha = underground ? 0.45 : 1;
    ctx.fillRect(x, y, w, underground ? 3 : 5);
    ctx.globalAlpha = 1;
    if (!underground) {
      ctx.fillStyle = '#16a34a';
      for (let gx = 0; gx < w; gx += 12) {
        ctx.beginPath();
        ctx.arc(x + gx + 6, y + 13, 6, 0, Math.PI);
        ctx.fill();
      }
    }

    // Cracks only appear once the crumbling block is actually triggered!
    if (t.kind === 'crumble' && t.crumbleState !== 'idle') {
      ctx.strokeStyle = underground ? '#f8fafc' : '#29150b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 6);
      ctx.lineTo(x + 22, y + 22);
      ctx.lineTo(x + 16, y + 38);
      ctx.moveTo(x + 34, y + 10);
      ctx.lineTo(x + 26, y + 28);
      ctx.stroke();
    }

    ctx.strokeStyle = underground ? '#020617' : '#431407';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else if (t.kind === 'dirt') {
    ctx.fillStyle = underground ? '#1e293b' : '#92400e';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = underground ? '#0f172a' : '#78350f';
    ctx.fillRect(x + 6, y + 8, 12, 9);
    ctx.fillRect(x + 28, y + 24, 14, 11);
    ctx.fillStyle = underground ? '#334155' : '#b45309';
    ctx.fillRect(x + 26, y + 6, 8, 6);
    ctx.fillRect(x + 8, y + 30, 10, 8);
  } else if (t.kind === 'brick') {
    ctx.fillStyle = underground ? '#1f2937' : '#c2410c';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = underground ? '#475569' : '#ea580c';
    ctx.fillRect(x + 2, y + 2, 21, 19);
    ctx.fillRect(x + 25, y + 2, 21, 19);
    ctx.fillRect(x + 2, y + 25, 10, 21);
    ctx.fillRect(x + 14, y + 25, 22, 21);
    ctx.fillRect(x + 38, y + 25, 8, 21);
    ctx.strokeStyle = underground ? '#090d16' : '#431407';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  } else if (t.kind === 'stone') {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 3, y + 3, w - 6, 6);
    ctx.fillRect(x + 3, y + 3, 6, h - 6);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 3, y + h - 8, w - 6, 5);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  } else if (t.kind === 'question') {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x + 3, y + 3, w - 6, h - 8);
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    // Corner rivets
    ctx.fillStyle = '#92400e';
    ctx.fillRect(x + 6, y + 6, 4, 4);
    ctx.fillRect(x + w - 10, y + 6, 4, 4);
    ctx.fillRect(x + 6, y + h - 10, 4, 4);
    ctx.fillRect(x + w - 10, y + h - 10, 4, 4);
    // Bold question mark
    ctx.fillStyle = '#78350f';
    ctx.font = 'bold 28px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x + w / 2, y + h / 2 + 1);
  } else if (t.kind === 'used' || t.kind === 'invisible') {
    ctx.fillStyle = t.kind === 'invisible' ? '#d97706' : '#a16207';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = t.kind === 'invisible' ? '#f59e0b' : '#b45309';
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.strokeStyle = '#29150b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (t.kind === 'invisible' && t.hasJokeFace) {
      // Mischievous smirk on revealed Kaizo block!
      ctx.fillStyle = '#29150b';
      ctx.fillRect(x + 13, y + 16, 6, 6);
      ctx.fillRect(x + 29, y + 16, 6, 6);
      ctx.beginPath();
      ctx.arc(x + 24, y + 29, 9, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

function drawSpike(ctx: CanvasRenderingContext2D, s: Spike): void {
  if (s.extendProgress <= 0.02) {
    // Almost invisible tiny silver glint hint on hidden floor spikes
    if (s.hidden && s.dir === 'up') {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(s.x + s.w / 2 - 2, s.origY + s.h - 2, 4, 2);
    }
    return;
  }

  const visH = s.h * s.extendProgress;
  const count = 3;
  const toothW = s.w / count;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const tx = s.x + i * toothW;
    ctx.beginPath();
    if (s.dir === 'up') {
      const baseY = s.origY + s.h;
      const tipY = baseY - visH;
      ctx.moveTo(tx, baseY);
      ctx.lineTo(tx + toothW / 2, tipY);
      ctx.lineTo(tx + toothW, baseY);
    } else {
      const baseY = s.origY;
      const tipY = baseY + visH;
      ctx.moveTo(tx, baseY);
      ctx.lineTo(tx + toothW / 2, tipY);
      ctx.lineTo(tx + toothW, baseY);
    }
    ctx.closePath();
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    // Shaded right edge
    ctx.beginPath();
    if (s.dir === 'up') {
      ctx.moveTo(tx + toothW / 2, s.origY + s.h - visH);
      ctx.lineTo(tx + toothW, s.origY + s.h);
      ctx.lineTo(tx + toothW / 2, s.origY + s.h);
    } else {
      ctx.moveTo(tx + toothW / 2, s.origY + visH);
      ctx.lineTo(tx + toothW, s.origY);
      ctx.lineTo(tx + toothW / 2, s.origY);
    }
    ctx.closePath();
    ctx.fillStyle = '#94a3b8';
    ctx.fill();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (s.dir === 'up') {
      ctx.moveTo(tx, s.origY + s.h);
      ctx.lineTo(tx + toothW / 2, s.origY + s.h - visH);
      ctx.lineTo(tx + toothW, s.origY + s.h);
    } else {
      ctx.moveTo(tx, s.origY);
      ctx.lineTo(tx + toothW / 2, s.origY + visH);
      ctx.lineTo(tx + toothW, s.origY);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFallingBlock(ctx: CanvasRenderingContext2D, fb: FallingBlock, time: number): void {
  const rumbleX = fb.state === 'rumbling' ? Math.sin(time * 90) * 5 : 0;
  const x = fb.x + rumbleX;
  const y = fb.y;

  // Heavy angry Thwomp-inspired stone block
  ctx.fillStyle = '#334155';
  ctx.fillRect(x, y, fb.w, fb.h);
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 4, y + 4, fb.w - 8, fb.h - 10);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1, y + 1, fb.w - 2, fb.h - 2);

  // Grumpy eyes
  ctx.fillStyle = fb.state === 'rumbling' ? '#ef4444' : '#f8fafc';
  ctx.fillRect(x + 9, y + 15, 10, 9);
  ctx.fillRect(x + fb.w - 19, y + 15, 10, 9);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 12, y + 18, 4, 5);
  ctx.fillRect(x + fb.w - 16, y + 18, 4, 5);

  // Angry eyebrows
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 7, y + 11);
  ctx.lineTo(x + 21, y + 16);
  ctx.moveTo(x + fb.w - 7, y + 11);
  ctx.lineTo(x + fb.w - 21, y + 16);
  ctx.stroke();

  // Spiked bottom teeth
  if (fb.spikedBottom) {
    const count = 3;
    const tw = fb.w / count;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * tw + 2, y + fb.h);
      ctx.lineTo(x + i * tw + tw / 2, y + fb.h + 12);
      ctx.lineTo(x + (i + 1) * tw - 2, y + fb.h);
      ctx.closePath();
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Brief warning exclamation when rumbling
  if (fb.state === 'rumbling') {
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 26px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + fb.w / 2, y - 8);
  }
}

function drawFreefallBg(
  ctx: CanvasRenderingContext2D,
  camY: number,
  worldViewW: number,
  worldViewH: number,
  shaftWidth: number,
  time: number,
  accent: string,
  dark: string
): void {
  const shaftLeft = (worldViewW - shaftWidth) / 2;
  const shaftRight = shaftLeft + shaftWidth;

  // Rushing background speed clouds / mist streaks outside & faintly inside shaft
  const cloudParallax = camY * 0.28;
  const cloudSpacing = 220;
  const cStart = Math.floor((cloudParallax - 160) / cloudSpacing);
  const cEnd = Math.ceil((cloudParallax + worldViewH + 160) / cloudSpacing);
  for (let i = cStart; i <= cEnd; i++) {
    const cy = i * cloudSpacing - cloudParallax;
    const isLeft = Math.abs(i) % 2 === 0;
    const cx = isLeft ? shaftLeft + 90 + ((Math.abs(i * 47) % 3) * 65) : shaftRight - 140 - ((Math.abs(i * 53) % 3) * 60);
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - 56, cy, 112, 24, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(cx - 34, cy - 12, 68, 20, 10);
    ctx.fill();
    ctx.restore();
  }

  // Crisp vertical wind-speed lines rushing upward inside the shaft
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 2;
  const streakCount = 16;
  for (let i = 0; i < streakCount; i++) {
    const sx = shaftLeft + 24 + ((i * 173) % (shaftWidth - 48));
    const period = worldViewH + 160;
    const sy = (((i * 97 - camY * (0.75 + (i % 3) * 0.18) - time * 140) % period) + period) % period - 80;
    const len = 34 + (i % 4) * 18;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy + len);
    ctx.stroke();
  }
  ctx.restore();

  // Solid left & right cliff borders framing the free-fall shaft cleanly
  const drawBorder = (bx: number, bw: number, isLeft: boolean) => {
    if (bw <= 0) return;
    ctx.fillStyle = dark;
    ctx.fillRect(bx, 0, bw, worldViewH);

    // Subtle stratified cliff bands scrolling up smoothly
    const bandH = 64;
    const offset = ((camY % bandH) + bandH) % bandH;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = -bandH - offset; y < worldViewH + bandH; y += bandH * 2) {
      ctx.fillRect(bx, y, bw, bandH * 0.5);
    }

    // Crisp hazard inner steel rim along the shaft boundary
    const rimX = isLeft ? bx + bw - 8 : bx;
    ctx.fillStyle = '#334155';
    ctx.fillRect(rimX, 0, 8, worldViewH);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(isLeft ? bx + bw - 3 : bx, 0, 3, worldViewH);
    ctx.globalAlpha = 1;
  };

  drawBorder(0, Math.max(0, shaftLeft), true);
  drawBorder(shaftRight, Math.max(0, worldViewW - shaftRight), false);
}

function drawSpikeBlock(
  ctx: CanvasRenderingContext2D,
  sb: SpikeBlock,
  shaftWidth: number,
  time: number
): void {
  const { x, y, w, h } = sb;

  // Motion rail hint for oscillating / sliding spike blocks
  if (sb.moveAmpX !== 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(sb.origX - sb.moveAmpX + w / 2, y + h / 2);
    ctx.lineTo(sb.origX + sb.moveAmpX + w / 2, y + h / 2);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle warning rail arrow for surprise troll-slide blocks
  if (sb.trollShiftX !== undefined && !sb.trollTriggered) {
    const dir = Math.sign(sb.trollShiftX);
    const arrowX = dir > 0 ? x + w + 18 : x - 18;
    const pulse = 0.45 + 0.4 * Math.sin(time * 9);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 20px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dir > 0 ? '▸' : '◂', arrowX, y + h / 2);
    ctx.restore();
  }

  const spikeLen = 11;
  const toothSpan = 16;

  // Crisp metallic spikes protruding from exposed edges (skip edges buried in shaft wall)
  const drawEdgeSpikes = (count: number, side: 'top' | 'bottom' | 'left' | 'right') => {
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      if (side === 'top') {
        const sx = x + 3 + (i * (w - 6)) / count;
        const sw = (w - 6) / count;
        ctx.moveTo(sx, y + 1);
        ctx.lineTo(sx + sw / 2, y - spikeLen);
        ctx.lineTo(sx + sw, y + 1);
      } else if (side === 'bottom') {
        const sx = x + 3 + (i * (w - 6)) / count;
        const sw = (w - 6) / count;
        ctx.moveTo(sx, y + h - 1);
        ctx.lineTo(sx + sw / 2, y + h + spikeLen);
        ctx.lineTo(sx + sw, y + h - 1);
      } else if (side === 'left') {
        const sy = y + 3 + (i * (h - 6)) / count;
        const sh = (h - 6) / count;
        ctx.moveTo(x + 1, sy);
        ctx.lineTo(x - spikeLen, sy + sh / 2);
        ctx.lineTo(x + 1, sy + sh);
      } else {
        const sy = y + 3 + (i * (h - 6)) / count;
        const sh = (h - 6) / count;
        ctx.moveTo(x + w - 1, sy);
        ctx.lineTo(x + w + spikeLen, sy + sh / 2);
        ctx.lineTo(x + w - 1, sy + sh);
      }
      ctx.closePath();
      ctx.fillStyle = '#f1f5f9';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  };

  const hCount = Math.max(2, Math.round(w / toothSpan));
  const vCount = Math.max(2, Math.round(h / toothSpan));
  drawEdgeSpikes(hCount, 'top');
  drawEdgeSpikes(hCount, 'bottom');
  if (x > 2) drawEdgeSpikes(vCount, 'left');
  if (x + w < shaftWidth - 2) drawEdgeSpikes(vCount, 'right');

  // Heavy dark crimson-iron core body
  const isDanger = sb.trollTriggered || sb.moveAmpX !== 0;
  ctx.fillStyle = isDanger ? '#7f1d1d' : '#1e293b';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();

  // Inner armored plate bevel
  ctx.fillStyle = isDanger ? '#b91c1c' : '#334155';
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 3);
  ctx.fill();

  // Bright top hazard stripe
  ctx.fillStyle = isDanger ? '#f97316' : '#ef4444';
  ctx.fillRect(x + 5, y + 5, w - 10, 5);

  // Subtle vertical steel plate seams across wide blocks for solid industrial weight
  if (w >= 96) {
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 2;
    for (let sx = x + 48; sx < x + w - 16; sx += 48) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 10);
      ctx.lineTo(sx, y + h - 5);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.stroke();

  // Corner iron rivets
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x + 7, y + 13, 3.5, 3.5);
  ctx.fillRect(x + w - 10.5, y + 13, 3.5, 3.5);
  ctx.fillRect(x + 7, y + h - 10.5, 3.5, 3.5);
  ctx.fillRect(x + w - 10.5, y + h - 10.5, 3.5, 3.5);

  // Bold menacing eyes + angled brows on spike blocks
  if (w >= 44 && h >= 40) {
    const cx = x + w / 2;
    const cy = y + h / 2 + 4;
    ctx.fillStyle = isDanger ? '#fef08a' : '#f8fafc';
    ctx.fillRect(cx - 13, cy - 5, 9, 8);
    ctx.fillRect(cx + 4, cy - 5, 9, 8);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 10, cy - 3, 4, 4.5);
    ctx.fillRect(cx + 6, cy - 3, 4, 4.5);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy - 9);
    ctx.lineTo(cx - 3, cy - 5);
    ctx.moveTo(cx + 15, cy - 9);
    ctx.lineTo(cx + 3, cy - 5);
    ctx.stroke();
  }
}

function drawFreefallCheckpoint(
  ctx: CanvasRenderingContext2D,
  shaftWidth: number,
  y: number,
  active: boolean,
  labelText = 'CHECKPOINT'
): void {
  ctx.save();
  ctx.strokeStyle = active ? '#38bdf8' : 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(10, y);
  ctx.lineTo(shaftWidth - 10, y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = active ? '#0284c7' : 'rgba(15,23,42,0.78)';
  ctx.beginPath();
  ctx.roundRect(shaftWidth / 2 - 74, y - 14, 148, 28, 8);
  ctx.fill();
  ctx.strokeStyle = active ? '#bae6fd' : '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(active ? `${labelText} ✓` : labelText, shaftWidth / 2, y + 1);
  ctx.restore();
}

// ── World 4: Doodle Jump Notebook Graph-Paper Renderer ───────────────────────

function drawDoodleBackground(
  ctx: CanvasRenderingContext2D,
  camY: number,
  worldViewW: number,
  worldViewH: number,
  shaftWidth: number,
  paperMid: string,
  paperBot: string,
  gridColor: string,
  marginColor: string,
  accentColor: string
): void {
  const shaftLeft = (worldViewW - shaftWidth) / 2;
  const shaftRight = shaftLeft + shaftWidth;
  const isDarkPaper = paperMid.startsWith('#1') || paperMid.startsWith('#2') || paperMid.startsWith('#0');

  // Outer desk margin background framing the notebook column cleanly
  ctx.fillStyle = marginColor;
  ctx.fillRect(0, 0, worldViewW, worldViewH);

  // Subtle paper sheet shadow under the notebook column
  ctx.fillStyle = isDarkPaper ? 'rgba(0,0,0,0.45)' : 'rgba(43,33,24,0.16)';
  ctx.fillRect(shaftLeft + 7, 0, shaftWidth, worldViewH);

  // Main notebook graph paper gradient
  const paper = ctx.createLinearGradient(0, 0, 0, worldViewH);
  paper.addColorStop(0, paperMid);
  paper.addColorStop(1, paperBot);
  ctx.fillStyle = paper;
  ctx.fillRect(shaftLeft, 0, shaftWidth, worldViewH);

  // Crisp ruled square graph grid scrolling vertically with camera
  const cell = 28;
  const offsetY = ((camY % cell) + cell) % cell;
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = shaftLeft; x <= shaftRight; x += cell) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, worldViewH);
  }
  for (let y = -offsetY; y <= worldViewH + cell; y += cell) {
    ctx.moveTo(shaftLeft, y);
    ctx.lineTo(shaftRight, y);
  }
  ctx.stroke();

  // Classic faint vertical red notebook margin line
  ctx.strokeStyle = isDarkPaper ? 'rgba(248,113,113,0.28)' : 'rgba(239,68,68,0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(shaftLeft + 36, 0);
  ctx.lineTo(shaftLeft + 36, worldViewH);
  ctx.stroke();

  // Spiral notebook binder holes along left margin
  const holeSpacing = 62;
  const holeOffset = ((camY % holeSpacing) + holeSpacing) % holeSpacing;
  for (let y = -holeOffset; y < worldViewH + holeSpacing; y += holeSpacing) {
    ctx.fillStyle = marginColor;
    ctx.strokeStyle = isDarkPaper ? 'rgba(148,163,184,0.35)' : 'rgba(43,33,24,0.25)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(shaftLeft + 15, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Faint hand-drawn ink edge border framing the playable wrap-around shaft
  ctx.strokeStyle = isDarkPaper ? 'rgba(255,255,255,0.22)' : 'rgba(43,33,24,0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(shaftLeft, 0);
  ctx.lineTo(shaftLeft, worldViewH);
  ctx.moveTo(shaftRight, 0);
  ctx.lineTo(shaftRight, worldViewH);
  ctx.stroke();

  // Subtle decorative upward ink arrows along outer margins on wide viewports
  if (shaftLeft > 70) {
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.28;
    ctx.font = '700 22px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    const arrowSpacing = 170;
    const aOff = ((camY * 0.45) % arrowSpacing + arrowSpacing) % arrowSpacing;
    for (let y = -aOff; y < worldViewH + arrowSpacing; y += arrowSpacing) {
      ctx.fillText('↑', shaftLeft * 0.5, y);
      ctx.fillText('↑', shaftRight + (worldViewW - shaftRight) * 0.5, y + 60);
    }
    ctx.restore();
  }
}

function drawDoodlePlatform(
  ctx: CanvasRenderingContext2D,
  dp: DoodlePlatform,
  time: number
): void {
  if (dp.vanished) return;
  const { x, y, w, h, kind } = dp;

  // Faint horizontal travel rail for moving blue platforms
  if (kind === 'moving' && dp.moveAmpX !== 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(2,132,199,0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(dp.origX - dp.moveAmpX + w / 2, y + h / 2);
    ctx.lineTo(dp.origX + dp.moveAmpX + w / 2, y + h / 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if (dp.broken) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(Math.min(0.65, dp.breakTimer * 2.4));
    ctx.globalAlpha = Math.max(0.15, 1 - dp.breakTimer * 1.4);
    ctx.translate(-(x + w / 2), -(y + h / 2));
  }

  // Offset comic ink shadow for tactile sketchbook pop
  if (kind !== 'vanish') {
    ctx.fillStyle = 'rgba(43,33,24,0.18)';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 3, w, h, 8);
    ctx.fill();
  }

  if (kind === 'normal' || kind === 'spring') {
    ctx.fillStyle = '#5ed138';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 3, w - 8, 5, 3);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'moving') {
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 3, w - 8, 5, 3);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'breakable') {
    ctx.fillStyle = '#a16207';
    ctx.strokeStyle = '#29150b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 7);
    ctx.fill();
    ctx.stroke();
    // Crisp jagged center crack signaling fragile cardboard!
    ctx.strokeStyle = '#29150b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.45, y + 2);
    ctx.lineTo(x + w * 0.54, y + h * 0.48);
    ctx.lineTo(x + w * 0.43, y + h * 0.72);
    ctx.lineTo(x + w * 0.52, y + h - 2);
    ctx.stroke();
  } else if (kind === 'vanish') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'trampoline') {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y - 2, w, h + 2, 9);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x + 10, y, w - 20, 6);
    ctx.stroke();
    // Cute upward chevron mark
    ctx.fillStyle = '#b91c1c';
    ctx.font = '700 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▲▲', x + w / 2, y + h * 0.55);
  } else if (kind === 'spike') {
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(x, y + 2, w, h - 2, 6);
    ctx.fill();
    ctx.stroke();
    // Sharp metallic ink spikes along top
    const count = Math.max(4, Math.floor(w / 14));
    const sw = (w - 8) / count;
    for (let i = 0; i < count; i++) {
      const sx = x + 4 + i * sw;
      ctx.beginPath();
      ctx.moveTo(sx, y + 3);
      ctx.lineTo(sx + sw / 2, y - 10);
      ctx.lineTo(sx + sw, y + 3);
      ctx.closePath();
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.stroke();
    }
  }

  // Coiled spring sitting atop spring pads!
  if (kind === 'spring') {
    const cx = x + w / 2;
    const stretch = dp.springAnim > 0 ? 1 + Math.sin(dp.springAnim * Math.PI) * 0.85 : 1;
    const springH = 14 * stretch;
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 10, y);
    ctx.lineTo(cx + 10, y - springH * 0.33);
    ctx.lineTo(cx - 10, y - springH * 0.66);
    ctx.lineTo(cx + 10, y - springH);
    ctx.stroke();
    // Red bounce cap
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(cx - 13, y - springH - 6, 26, 7, 3);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
  void time;
}

function drawDoodleHazard(
  ctx: CanvasRenderingContext2D,
  dh: DoodleHazard,
  time: number
): void {
  const pulse = 1 + Math.sin(time * 6 + dh.id) * 0.06;
  ctx.save();
  ctx.translate(dh.x, dh.y);
  ctx.scale(pulse, pulse);

  // Subtle dashed motion hint
  if (dh.moveAmpX !== 0) {
    ctx.save();
    ctx.scale(1 / pulse, 1 / pulse);
    ctx.strokeStyle = 'rgba(220,38,38,0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(dh.origX - dh.x - dh.moveAmpX, 0);
    ctx.lineTo(dh.origX - dh.x + dh.moveAmpX, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Hand-drawn spiky doodle mine star
  const spikes = 8;
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i * Math.PI) / spikes + time * 0.8;
    const rad = i % 2 === 0 ? dh.r + 7 : dh.r - 2;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Googly cartoon eyes
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-6, -2, 5, 0, Math.PI * 2);
  ctx.arc(6, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-5, -1, 2.2, 0, Math.PI * 2);
  ctx.arc(5, -1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDoodleCheckpoint(
  ctx: CanvasRenderingContext2D,
  shaftWidth: number,
  y: number,
  active: boolean,
  labelText: string,
  isDarkPaper: boolean
): void {
  ctx.save();
  ctx.strokeStyle = active ? '#0284c7' : isDarkPaper ? 'rgba(255,255,255,0.45)' : 'rgba(43,33,24,0.4)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(42, y - 3);
  ctx.lineTo(shaftWidth - 10, y - 3);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = active ? '#0284c7' : '#fff9eb';
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(shaftWidth - 156, y - 28, 144, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = active ? '#ffffff' : '#1f2937';
  ctx.font = '700 11px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(active ? `${labelText} ✓` : labelText, shaftWidth - 84, y - 16.5);
  ctx.restore();
}

function drawMovingPlatform(ctx: CanvasRenderingContext2D, p: MovingPlatform): void {
  // Subtle dashed rail hint after dodge
  if (p.dodged) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(p.origX + p.w / 2, p.origY + p.h / 2);
    ctx.lineTo(p.targetX + p.w / 2, p.targetY + p.h / 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, p.h, 6);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.roundRect(p.x + 3, p.y + 3, p.w - 6, 8, 4);
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, p.h, 6);
  ctx.stroke();

  // Bolts
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.arc(p.x + 12, p.y + p.h / 2, 3, 0, Math.PI * 2);
  ctx.arc(p.x + p.w - 12, p.y + p.h / 2, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoin(ctx: CanvasRenderingContext2D, c: Coin, time: number): void {
  if (c.collected) return;
  const bob = Math.sin(time * 4.5 + c.bobOffset) * 5;
  const spin = Math.abs(Math.cos(time * 3.8 + c.bobOffset)) * 0.7 + 0.3;

  ctx.save();
  ctx.translate(c.x, c.y + bob);

  if (c.kind === 'mercy') {
    // Gleaming emerald star coin ("-1 Mort")
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d1fae5';
    ctx.font = 'bold 14px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.label ?? '-1', 0, 1);
  } else {
    ctx.scale(spin, 1);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-3, -6, 6, 12);
  }

  ctx.restore();
}

function drawSignpost(ctx: CanvasRenderingContext2D, x: number, groundY: number, text: string): void {
  ctx.save();
  ctx.translate(x, groundY);
  // Post
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-4, -46, 8, 46);
  ctx.strokeStyle = '#29150b';
  ctx.lineWidth = 2;
  ctx.strokeRect(-4, -46, 8, 46);

  // Wooden board
  ctx.font = 'bold 13px Fredoka, sans-serif';
  const tw = Math.max(76, ctx.measureText(text).width + 20);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -68, tw, 26, 4);
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#451a03';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, -54.5);
  ctx.restore();
}

function drawCheckpoint(ctx: CanvasRenderingContext2D, x: number, groundY: number, active: boolean, time: number): void {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#334155';
  ctx.fillRect(-3, -84, 6, 84);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-3, -84, 6, 84);

  const wave = Math.sin(time * 5) * 3;
  ctx.beginPath();
  ctx.moveTo(3, -80);
  ctx.lineTo(38, -68 + wave);
  ctx.lineTo(3, -52);
  ctx.closePath();
  ctx.fillStyle = active ? '#0ea5e9' : '#e2e8f0';
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -86, 5, 0, Math.PI * 2);
  ctx.fillStyle = active ? '#38bdf8' : '#cbd5e1';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGoalFlag(ctx: CanvasRenderingContext2D, x: number, groundY: number, poleH: number, wavePhase: number): void {
  ctx.save();
  ctx.translate(x, groundY);

  // Pedestal base
  ctx.fillStyle = '#475569';
  ctx.fillRect(-16, -24, 32, 24);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-16, -24, 32, 24);

  // Pole
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-4, -poleH, 8, poleH - 24);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-4, -poleH, 8, poleH - 24);

  // Waving crimson goal banner
  const wave = Math.sin(wavePhase) * 6;
  ctx.beginPath();
  ctx.moveTo(4, -poleH + 10);
  ctx.quadraticCurveTo(36, -poleH + 6 + wave, 68, -poleH + 28 + wave * 0.5);
  ctx.quadraticCurveTo(36, -poleH + 54 - wave * 0.4, 4, -poleH + 56);
  ctx.closePath();
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.strokeStyle = '#450a0a';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Golden star emblem on flag
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 28, -poleH + 33 + wave * 0.25);

  // Finial ball
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, -poleH - 4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  resources: RenderResources
): void {
  const p = world.player;
  const footX = p.x + p.w / 2;
  const footY = p.y + p.h;

  // Pick active sprite set
  const { spriteConfig, valkyrie, custom, localTintHex } = resources;
  let activeFrames: ActionFrames | null = null;
  if (spriteConfig.mode === 'custom' && custom) {
    activeFrames = custom;
  } else if (spriteConfig.mode === 'valkyrie' && valkyrie) {
    activeFrames = getTintedActionFrames(valkyrie, localTintHex);
  }

  const isIdle =
    !p.dead && p.grounded && p.action !== 'turn' && Math.abs(p.vx) < 12;

  // Pick frame index cleanly from distance traveled (run), idle breathing, or turn progress
  let frameIdx = 0;
  let drawAction = p.action;
  const speedRatio = Math.min(1, Math.abs(p.vx) / 280);

  if (isIdle) {
    if (spriteConfig.mode === 'valkyrie' && activeFrames) {
      // Calm grounded standing pose facing right with a cute periodic slight glance
      drawAction = 'turn';
      const glancePhase = p.idleTime % 3.6;
      frameIdx = glancePhase > 2.6 && glancePhase < 3.2 ? 6 : 7;
    } else {
      frameIdx = 0;
    }
  } else if (p.action === 'run') {
    frameIdx = Math.floor((p.runDist / 26) * (0.8 + speedRatio * 0.2));
  } else if (p.action === 'jump') {
    frameIdx = p.vy < -160 ? 2 : p.vy < 120 ? 4 : 6;
  } else if (p.action === 'doubleJump') {
    frameIdx = Math.floor(p.animTime * 14);
  } else if (p.action === 'turn' && activeFrames) {
    // Sweep cleanly across all turnaround frames from start to finish on every demi-tour
    const prog = Math.max(
      0,
      Math.min(0.999, 1 - p.skidTimer / Math.max(0.01, p.skidMaxDuration))
    );
    frameIdx = Math.floor(prog * activeFrames.turn.length);
  } else if (p.action === 'turn') {
    frameIdx = Math.floor(p.animTime * 16);
  }

  // Subtle idle breathing wave when standing still on the ground
  const breath = isIdle ? Math.sin(p.idleTime * 3.1) : 0;
  const breathScaleX = isIdle ? 1 - breath * 0.022 : 1;
  const breathScaleY = isIdle ? 1 + breath * 0.032 : 1;

  ctx.save();
  ctx.translate(footX, footY);

  // Soft ground shadow beneath player (pulses subtly with idle breath)
  if (p.grounded && !p.dead) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 18 - breath * 1.2, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (p.dead) {
    ctx.translate(0, -PLAYER_VISUAL_H * 0.45);
    ctx.rotate(p.deathRot);
    ctx.translate(0, PLAYER_VISUAL_H * 0.45);
  }

  // Subtle air-brake wind arc beneath player during free-fall braking
  if (world.level.freefall && p.action === 'doubleJump' && !p.dead) {
    ctx.save();
    ctx.strokeStyle = 'rgba(224,242,254,0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -PLAYER_VISUAL_H - 6, 26, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle golden flicker during brief post-shield invulnerability
  if (p.invulnTimer > 0 && !p.dead && Math.floor(p.invulnTimer * 18) % 2 === 0) {
    ctx.globalAlpha = 0.52;
  }

  // Faint sky-blue speed aura ring when Boost Plume perk is active
  if (world.speedBoostActive && !p.dead) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56,189,248,0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -PLAYER_VISUAL_H * 0.45, 29, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.restore();
  }

  // Horizontal flip according to facing direction (`ctx.scale(-1, 1)`)
  ctx.scale(p.facing * p.squashX * breathScaleX, p.squashY * breathScaleY);

  if (activeFrames) {
    const list = activeFrames[drawAction];
    const frame = list[((frameIdx % list.length) + list.length) % list.length];
    const targetH = PLAYER_VISUAL_H + 6;
    const scale = targetH / Math.max(1, frame.trimH);
    const dw = frame.trimW * scale;
    const dh = frame.trimH * scale;
    ctx.drawImage(
      frame.canvas,
      frame.trimX,
      frame.trimY,
      frame.trimW,
      frame.trimH,
      -dw / 2,
      -dh,
      dw,
      dh
    );
  } else {
    drawPlaceholderCharacter(
      ctx,
      p.action,
      frameIdx,
      PLAYER_VISUAL_H,
      isIdle ? p.idleTime : undefined
    );
  }

  ctx.restore();

  // Gleaming Golden Shield bubble drawn cleanly over the player when active
  if (world.shieldCharges > 0 && !p.dead) {
    const pulse = Math.sin(p.aliveTime * 5.2) * 1.8;
    const cx = footX;
    const cy = footY - PLAYER_VISUAL_H * 0.48;
    const r = 34 + pulse;
    ctx.save();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular shine arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();

    // Extra shield charge pips stacked neatly at top of bubble when > 1
    if (world.shieldCharges > 1) {
      const pipGap = 9;
      const startX = cx - ((world.shieldCharges - 1) * pipGap) / 2;
      for (let i = 0; i < world.shieldCharges; i++) {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#2b2118';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(startX + i * pipGap, cy - r - 6, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawRemotePlayer(
  ctx: CanvasRenderingContext2D,
  rp: RemotePlayerState,
  resources: RenderResources
): void {
  const footX = rp.x + PLAYER_HITBOX_W / 2;
  const footY = rp.y + PLAYER_HITBOX_H;

  const { spriteConfig, valkyrie, custom, mpCollisions } = resources;
  let activeFrames: ActionFrames | null = null;
  if (spriteConfig.mode === 'custom' && custom) {
    activeFrames = custom;
  } else if (spriteConfig.mode === 'valkyrie' && valkyrie) {
    const tint = rp.tintHex !== undefined ? rp.tintHex : rp.color;
    activeFrames = getTintedActionFrames(valkyrie, tint);
  }

  const isIdle = !rp.dead && rp.grounded && rp.action !== 'turn' && Math.abs(rp.vx) < 12;
  let frameIdx = 0;
  let drawAction = rp.action;
  const speedRatio = Math.min(1, Math.abs(rp.vx) / 280);

  if (isIdle) {
    if (spriteConfig.mode === 'valkyrie' && activeFrames) {
      drawAction = 'turn';
      const glancePhase = rp.idleTime % 3.6;
      frameIdx = glancePhase > 2.6 && glancePhase < 3.2 ? 6 : 7;
    } else {
      frameIdx = 0;
    }
  } else if (rp.action === 'run') {
    frameIdx = Math.floor((rp.runDist / 26) * (0.8 + speedRatio * 0.2));
  } else if (rp.action === 'jump') {
    frameIdx = rp.vy < -160 ? 2 : rp.vy < 120 ? 4 : 6;
  } else if (rp.action === 'doubleJump') {
    frameIdx = Math.floor(rp.animTime * 14);
  } else if (rp.action === 'turn' && activeFrames) {
    const prog = Math.max(
      0,
      Math.min(0.999, 1 - rp.skidTimer / Math.max(0.01, rp.skidMaxDuration))
    );
    frameIdx = Math.floor(prog * activeFrames.turn.length);
  } else if (rp.action === 'turn') {
    frameIdx = Math.floor(rp.animTime * 16);
  }

  ctx.save();
  ctx.translate(footX, footY);

  // Colored ground ring so remote friends are distinct from local player
  if (rp.grounded && !rp.dead) {
    ctx.strokeStyle = rp.color;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 1, 18, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.globalAlpha = rp.dead ? 0.45 : mpCollisions ? 0.94 : 0.78;
  if (rp.dead) {
    ctx.translate(0, -PLAYER_VISUAL_H * 0.45);
    ctx.rotate(rp.deathRot);
    ctx.translate(0, PLAYER_VISUAL_H * 0.45);
  }
  ctx.scale(rp.facing, 1);

  if (activeFrames) {
    const list = activeFrames[drawAction];
    const frame = list[((frameIdx % list.length) + list.length) % list.length];
    const targetH = PLAYER_VISUAL_H + 6;
    const sc = targetH / Math.max(1, frame.trimH);
    const dw = frame.trimW * sc;
    const dh = frame.trimH * sc;
    ctx.drawImage(
      frame.canvas,
      frame.trimX,
      frame.trimY,
      frame.trimW,
      frame.trimH,
      -dw / 2,
      -dh,
      dw,
      dh
    );
  } else {
    drawPlaceholderCharacter(
      ctx,
      rp.action,
      frameIdx,
      PLAYER_VISUAL_H,
      isIdle ? rp.idleTime : undefined
    );
  }
  ctx.restore();

  // Floating player name badge above head
  const label = rp.finished ? `★ ${rp.name}` : rp.name;
  ctx.font = '700 12px Fredoka, sans-serif';
  const tw = Math.max(40, ctx.measureText(label).width + 12);
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = 'rgba(24,24,34,0.82)';
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -PLAYER_VISUAL_H - 26, tw, 18, 6);
  ctx.fill();
  ctx.strokeStyle = rp.color;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = rp.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, -PLAYER_VISUAL_H - 17);

  ctx.restore();
}

// ── World 5: Micro Machines '96 Top-Down Tabletop Renderer ─────────────────

function drawMicroTableBackground(
  ctx: CanvasRenderingContext2D,
  style: MicroTableStyle,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): void {
  const sx = Math.floor(camX / 120) * 120;
  const sy = Math.floor(camY / 120) * 120;
  const ex = camX + viewW + 120;
  const ey = camY + viewH + 120;

  if (style === 'wood') {
    ctx.fillStyle = '#b47438';
    ctx.fillRect(camX, camY, viewW, viewH);
    const plankH = 88;
    const first = Math.floor(camY / plankH);
    for (let r = first; r * plankH < ey; r++) {
      ctx.fillStyle = r % 2 === 0 ? '#b9783a' : '#aa6d33';
      ctx.fillRect(camX, r * plankH, viewW, plankH);
      ctx.strokeStyle = 'rgba(69,26,3,0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(camX, r * plankH);
      ctx.lineTo(camX + viewW, r * plankH);
      ctx.stroke();
      // Subtle wood grain waves
      ctx.strokeStyle = 'rgba(120,53,15,0.16)';
      ctx.lineWidth = 1.5;
      for (let g = 1; g <= 3; g++) {
        const gy = r * plankH + (plankH / 4) * g;
        ctx.beginPath();
        ctx.moveTo(camX, gy);
        ctx.lineTo(camX + viewW, gy + Math.sin(r + g) * 4);
        ctx.stroke();
      }
    }
  } else if (style === 'picnic') {
    ctx.fillStyle = '#fff5f5';
    ctx.fillRect(camX, camY, viewW, viewH);
    const sq = 64;
    const x0 = Math.floor(camX / sq) * sq;
    const y0 = Math.floor(camY / sq) * sq;
    for (let y = y0; y < ey; y += sq) {
      for (let x = x0; x < ex; x += sq) {
        const rx = Math.round(x / sq) % 2 === 0;
        const ry = Math.round(y / sq) % 2 === 0;
        if (rx && ry) {
          ctx.fillStyle = 'rgba(220,38,38,0.68)';
          ctx.fillRect(x, y, sq, sq);
        } else if (rx || ry) {
          ctx.fillStyle = 'rgba(239,68,68,0.28)';
          ctx.fillRect(x, y, sq, sq);
        }
      }
    }
  } else if (style === 'felt') {
    ctx.fillStyle = '#066d4a';
    ctx.fillRect(camX, camY, viewW, viewH);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = sy; y < ey; y += 28) {
      for (let x = sx + ((Math.round(y / 28) % 2) * 14); x < ex; x += 28) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  } else if (style === 'workbench') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(camX, camY, viewW, viewH);
    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = Math.floor(camX / step) * step; x < ex; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, camY);
      ctx.lineTo(x, camY + viewH);
      ctx.stroke();
    }
    for (let y = Math.floor(camY / step) * step; y < ey; y += step) {
      ctx.beginPath();
      ctx.moveTo(camX, y);
      ctx.lineTo(camX + viewW, y);
      ctx.stroke();
    }
  } else if (style === 'notebook') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(camX, camY, viewW, viewH);
    ctx.strokeStyle = 'rgba(59,130,246,0.22)';
    ctx.lineWidth = 1.5;
    const step = 38;
    for (let y = Math.floor(camY / step) * step; y < ey; y += step) {
      ctx.beginPath();
      ctx.moveTo(camX, y);
      ctx.lineTo(camX + viewW, y);
      ctx.stroke();
    }
    for (let x = Math.floor(camX / step) * step; x < ex; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, camY);
      ctx.lineTo(x, camY + viewH);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(239,68,68,0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(320, camY);
    ctx.lineTo(320, camY + viewH);
    ctx.stroke();
  } else if (style === 'diner') {
    const sq = 72;
    const x0 = Math.floor(camX / sq) * sq;
    const y0 = Math.floor(camY / sq) * sq;
    for (let y = y0; y < ey; y += sq) {
      for (let x = x0; x < ex; x += sq) {
        const dark = (Math.round(x / sq) + Math.round(y / sq)) % 2 === 0;
        ctx.fillStyle = dark ? '#0e7490' : '#ecfeff';
        ctx.fillRect(x, y, sq, sq);
      }
    }
  } else if (style === 'garden') {
    ctx.fillStyle = '#2d8f47';
    ctx.fillRect(camX, camY, viewW, viewH);
    const step = 56;
    ctx.fillStyle = '#38a156';
    for (let y = Math.floor(camY / step) * step; y < ey; y += step) {
      ctx.fillRect(camX, y, viewW, step / 2);
    }
  } else if (style === 'cork') {
    ctx.fillStyle = '#b47a3f';
    ctx.fillRect(camX, camY, viewW, viewH);
    const step = 42;
    for (let y = Math.floor(camY / step) * step; y < ey; y += step) {
      for (let x = Math.floor(camX / step) * step; x < ex; x += step) {
        const h = Math.abs(Math.sin(x * 0.13 + y * 0.37));
        ctx.fillStyle = h > 0.5 ? 'rgba(120,53,15,0.22)' : 'rgba(254,240,138,0.16)';
        ctx.fillRect(x + (h * 18), y + ((1 - h) * 18), 5, 5);
      }
    }
  } else if (style === 'garage') {
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(camX, camY, viewW, viewH);
    const step = 96;
    ctx.strokeStyle = 'rgba(24,24,27,0.45)';
    ctx.lineWidth = 3;
    for (let x = Math.floor(camX / step) * step; x < ex; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, camY);
      ctx.lineTo(x, camY + viewH);
      ctx.stroke();
    }
    for (let y = Math.floor(camY / step) * step; y < ey; y += step) {
      ctx.beginPath();
      ctx.moveTo(camX, y);
      ctx.lineTo(camX + viewW, y);
      ctx.stroke();
    }
  } else {
    // velvet
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(camX, camY, viewW, viewH);
    ctx.strokeStyle = 'rgba(216,180,254,0.12)';
    ctx.lineWidth = 2;
    const step = 80;
    for (let y = Math.floor(camY / step) * step; y < ey; y += step) {
      for (let x = Math.floor(camX / step) * step; x < ex; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + step / 2, y);
        ctx.lineTo(x + step, y + step / 2);
        ctx.lineTo(x + step / 2, y + step);
        ctx.lineTo(x, y + step / 2);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }
}

function traceClosedTrack(ctx: CanvasRenderingContext2D, track: MicroPoint[]): void {
  if (track.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(track[0].x, track[0].y);
  for (let i = 1; i < track.length; i++) {
    ctx.lineTo(track[i].x, track[i].y);
  }
  ctx.closePath();
}

function drawMicroGateStrip(
  ctx: CanvasRenderingContext2D,
  track: MicroPoint[],
  segIdx: number,
  roadHalfW: number,
  isStart: boolean,
  activated: boolean
): void {
  const n = track.length;
  if (n < 2) return;
  const p = track[segIdx % n];
  const next = track[(segIdx + 1) % n];
  const angle = Math.atan2(next.y - p.y, next.x - p.x);

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);
  if (isStart) {
    const sq = 14;
    const rows = Math.ceil((roadHalfW * 2) / sq);
    for (let r = 0; r < rows; r++) {
      const y = -roadHalfW + r * sq;
      const h = Math.min(sq, roadHalfW - y);
      ctx.fillStyle = r % 2 === 0 ? '#111827' : '#f8fafc';
      ctx.fillRect(-sq, y, sq, h);
      ctx.fillStyle = r % 2 === 1 ? '#111827' : '#f8fafc';
      ctx.fillRect(0, y, sq, h);
    }
    // Side start posts
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2.5;
    for (const py of [-roadHalfW - 10, roadHalfW + 10]) {
      ctx.beginPath();
      ctx.arc(0, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = activated ? 'rgba(52,211,153,0.45)' : 'rgba(56,189,248,0.34)';
    ctx.fillRect(-6, -roadHalfW, 12, roadHalfW * 2);
    ctx.strokeStyle = activated ? '#34d399' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(-6, -roadHalfW, 12, roadHalfW * 2);
    // Corner gate cones
    ctx.fillStyle = activated ? '#10b981' : '#0ea5e9';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (const py of [-roadHalfW - 8, roadHalfW + 8]) {
      ctx.beginPath();
      ctx.arc(0, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawMicroProp(ctx: CanvasRenderingContext2D, prop: MicroProp): void {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.rotate(prop.angle);
  ctx.scale(prop.scale, prop.scale);

  // Soft tabletop drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  if (prop.kind === 'pencil' || prop.kind === 'crayon' || prop.kind === 'ruler') {
    ctx.roundRect(-56, -7, 124, 24, 6);
  } else if (prop.kind === 'eraser' || prop.kind === 'domino') {
    ctx.roundRect(-24, -14, 58, 38, 6);
  } else {
    ctx.arc(6, 7, 28, 0, Math.PI * 2);
  }
  ctx.fill();

  switch (prop.kind) {
    case 'pencil':
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-56, -9, 96, 18);
      ctx.strokeRect(-56, -9, 96, 18);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(40, -9);
      ctx.lineTo(62, 0);
      ctx.lineTo(40, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.moveTo(54, -3.5);
      ctx.lineTo(62, 0);
      ctx.lineTo(54, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(-68, -9, 12, 18);
      ctx.strokeRect(-68, -9, 12, 18);
      break;
    case 'crayon':
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-50, -10, 88, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(-30, -10, 8, 20);
      ctx.fillRect(14, -10, 8, 20);
      ctx.fillStyle = prop.color;
      ctx.beginPath();
      ctx.moveTo(38, -8);
      ctx.lineTo(56, 0);
      ctx.lineTo(38, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'ruler':
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-64, -14, 128, 28);
      ctx.strokeRect(-64, -14, 128, 28);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.6;
      for (let x = -54; x <= 54; x += 12) {
        const h = x % 24 === 0 ? 11 : 6;
        ctx.beginPath();
        ctx.moveTo(x, -14);
        ctx.lineTo(x, -14 + h);
        ctx.stroke();
      }
      break;
    case 'eraser':
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-28, -16, 56, 32, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, -16, 24, 32);
      ctx.strokeRect(4, -16, 24, 32);
      break;
    case 'mug':
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3e2723';
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = prop.color;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(27, 0, 9, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      break;
    case 'plate':
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = prop.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(148,163,184,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'domino':
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-28, -14, 56, 28, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(0, 13);
      ctx.stroke();
      ctx.fillStyle = '#1f2937';
      for (const [dx, dy] of [[-18, -6], [-10, 6], [14, 0], [10, -7], [18, 7]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'die':
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-18, -18, 36, 36, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1f2937';
      for (const [dx, dy] of [[-8, -8], [8, -8], [0, 0], [-8, 8], [8, 8]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'nut':
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * 20;
        const py = Math.sin(a) * 20;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'pot':
      ctx.fillStyle = '#c2410c';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4ade80';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 10, Math.sin(a) * 10, 12, 6, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'chip':
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'trophy':
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-5, -5, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'paperclip':
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-22, -9, 44, 18, 9);
      ctx.stroke();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-14, -5, 28, 10, 5);
      ctx.stroke();
      break;
    default:
      // coaster
      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

function drawMicroHazard(ctx: CanvasRenderingContext2D, h: MicroHazard, time: number): void {
  ctx.save();
  ctx.translate(h.x, h.y);

  if (h.kind === 'boost') {
    ctx.rotate(h.angle);
    ctx.fillStyle = 'rgba(14,165,233,0.92)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-26, -18, 52, 36, 7);
    ctx.fill();
    ctx.stroke();
    const pulse = (time * 6) % 1;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = -1; i <= 1; i++) {
      const ox = i * 14 + pulse * 6 - 3;
      ctx.beginPath();
      ctx.moveTo(ox - 5, -9);
      ctx.lineTo(ox + 5, 0);
      ctx.lineTo(ox - 5, 9);
      ctx.stroke();
    }
  } else if (h.kind === 'oil') {
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.beginPath();
    ctx.ellipse(0, 0, h.r, h.r * 0.78, h.angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(168,85,247,0.28)';
    ctx.beginPath();
    ctx.ellipse(-5, -4, h.r * 0.45, h.r * 0.25, h.angle + 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(56,189,248,0.25)';
    ctx.beginPath();
    ctx.ellipse(6, 5, h.r * 0.28, h.r * 0.16, h.angle, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.kind === 'glue') {
    ctx.fillStyle = 'rgba(250,204,21,0.72)';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, h.r, h.r * 0.85, h.angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-6, -5, h.r * 0.3, h.r * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.kind === 'tack') {
    // Dangerous thumbtack spike trap
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(3, 4, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, h.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Moving billiard / steel hazard ball
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(4, 5, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4, -4, h.r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-3, -3, h.r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMicroCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  bodyColor: string,
  opts: {
    shieldCharges?: number;
    boostActive?: boolean;
    invuln?: boolean;
    label?: string;
    time: number;
  }
): void {
  ctx.save();
  ctx.translate(x, y);

  if (opts.invuln && Math.floor(opts.time * 20) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  ctx.save();
  ctx.rotate(angle);

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(-14, -7, 30, 18, 5);
  ctx.fill();

  // Boost flame trail
  if (opts.boostActive) {
    const fl = 12 + Math.sin(opts.time * 48) * 5;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-14 - fl, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-14, -2.5);
    ctx.lineTo(-14 - fl * 0.65, 0);
    ctx.lineTo(-14, 2.5);
    ctx.closePath();
    ctx.fill();
  }

  // 4 black rubber wheels
  ctx.fillStyle = '#111827';
  ctx.fillRect(-11, -10.5, 8, 4);
  ctx.fillRect(-11, 6.5, 8, 4);
  ctx.fillRect(5, -10.5, 8, 4);
  ctx.fillRect(5, 6.5, 8, 4);

  // Sleek miniature toy chassis
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-15, -8.5, 30, 17, 5);
  ctx.fill();
  ctx.stroke();

  // Racing stripe
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-13, -2, 26, 4);

  // Cockpit visor
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(-5, -5.5, 11, 11, 3.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(186,230,253,0.75)';
  ctx.fillRect(1, -4, 3.5, 8);

  // Rear spoiler
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-16, -9.5, 3.5, 19);

  // Bright twin headlights
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(13.5, -6, 2.5, 3.5);
  ctx.fillRect(13.5, 2.5, 2.5, 3.5);

  ctx.restore();

  // Golden Shield bubble around car
  if (opts.shieldCharges && opts.shieldCharges > 0) {
    const r = 24 + Math.sin(opts.time * 7) * 2;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(253,224,71,0.12)';
    ctx.fill();
    for (let i = 0; i < opts.shieldCharges; i++) {
      const a = opts.time * 2.5 + (i * Math.PI * 2) / opts.shieldCharges;
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Name badge above rival toy cars
  if (opts.label) {
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    const textW = ctx.measureText(opts.label).width;
    const pillW = Math.max(44, textW + 14);
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, -34, pillW, 18, 9);
    ctx.fill();
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = bodyColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.label, 0, -25);
  }

  ctx.restore();
}

function drawMicroMinimap(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  remotePlayers: RemotePlayerState[] | undefined,
  localColor: string,
  viewW: number,
  viewH: number
): void {
  const { level } = world;
  const track = level.microTrack;
  if (track.length < 2) return;

  const mapW = 168;
  const mapH = 124;
  const mx = viewW - mapW - 18;
  const my = viewH - mapH - 18;
  const pad = 14;
  const scale = Math.min((mapW - pad * 2) / level.width, (mapH - pad * 2) / level.height);
  const ox = mx + (mapW - level.width * scale) / 2;
  const oy = my + (mapH - level.height * scale) / 2;

  ctx.save();
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(mx, my, mapW, mapH, 12);
  ctx.fill();
  ctx.stroke();

  // Circuit outline
  ctx.beginPath();
  ctx.moveTo(ox + track[0].x * scale, oy + track[0].y * scale);
  for (let i = 1; i < track.length; i++) {
    ctx.lineTo(ox + track[i].x * scale, oy + track[i].y * scale);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(203,213,225,0.75)';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Start dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + track[0].x * scale, oy + track[0].y * scale, 4, 0, Math.PI * 2);
  ctx.fill();

  // Checkpoint dots
  const cps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
  for (const cp of cps) {
    ctx.fillStyle = cp.activated ? '#34d399' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(ox + cp.x * scale, oy + cp.y * scale, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Remote rival dots
  if (remotePlayers) {
    for (const rp of remotePlayers) {
      if (rp.levelIndex !== level.index || rp.dead) continue;
      ctx.fillStyle = rp.color;
      ctx.beginPath();
      ctx.arc(ox + rp.x * scale, oy + rp.y * scale, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Local player car dot
  ctx.fillStyle = localColor;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(ox + world.player.x * scale, oy + world.player.y * scale, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  resources: RenderResources,
  viewW: number,
  viewH: number,
  time: number
): void {
  const { level } = world;

  // World 5 Micro Machines '96 top-down tabletop racing renderer!
  if (level.micro) {
    const scale = Math.min(viewW / 1280, viewH / WORLD_HEIGHT);
    const worldViewW = viewW / scale;
    const worldViewH = viewH / scale;
    const shakeAmt = world.shakeTrauma * world.shakeTrauma * 12;
    const shakeX = (Math.random() * 2 - 1) * shakeAmt;
    const shakeY = (Math.random() * 2 - 1) * shakeAmt;
    const camX = world.cameraX + shakeX;
    const camY = world.cameraY + shakeY;
    const localColor = resources.localTintHex || '#ef4444';

    ctx.save();
    ctx.scale(scale, scale);

    // Tabletop surface
    ctx.save();
    ctx.translate(-camX, -camY);
    drawMicroTableBackground(ctx, level.microTableStyle, camX, camY, worldViewW, worldViewH);

    // Circuit shadow
    const roadW = level.microRoadHalfW * 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(8, 10);
    traceClosedTrack(ctx, level.microTrack);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = roadW + 26;
    ctx.stroke();
    ctx.restore();

    // Red/white alternating rumble curbs
    traceClosedTrack(ctx, level.microTrack);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = roadW + 22;
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([28, 28]);
    traceClosedTrack(ctx, level.microTrack);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = roadW + 20;
    ctx.stroke();
    ctx.restore();

    // Asphalt roadbed
    traceClosedTrack(ctx, level.microTrack);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = roadW;
    ctx.stroke();

    // Subtle inner shoulder sheen
    traceClosedTrack(ctx, level.microTrack);
    ctx.strokeStyle = '#3f4b5e';
    ctx.lineWidth = roadW - 14;
    ctx.stroke();

    // Dashed centerline
    ctx.save();
    ctx.setLineDash([22, 24]);
    traceClosedTrack(ctx, level.microTrack);
    ctx.strokeStyle = 'rgba(253,224,71,0.58)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Drift skid marks
    ctx.lineCap = 'round';
    for (const sk of world.microSkids) {
      ctx.strokeStyle = `rgba(15,23,42,${Math.max(0, sk.life / sk.maxLife) * 0.48})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sk.x1, sk.y1);
      ctx.lineTo(sk.x2, sk.y2);
      ctx.stroke();
    }

    // Start/finish checkered line + checkpoint gates
    drawMicroGateStrip(ctx, level.microTrack, 0, level.microRoadHalfW, true, false);
    const cps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
    for (let i = 0; i < level.microCheckpointSegs.length; i++) {
      const seg = level.microCheckpointSegs[i];
      drawMicroGateStrip(
        ctx,
        level.microTrack,
        seg,
        level.microRoadHalfW,
        false,
        Boolean(cps[i]?.activated)
      );
    }

    // Giant tabletop props outside track
    for (const prop of level.microProps) {
      drawMicroProp(ctx, prop);
    }

    // Track hazards & boost pads
    for (const h of level.microHazards) {
      drawMicroHazard(ctx, h, time);
    }

    // Coins
    for (const c of level.coins) {
      drawCoin(ctx, c, time);
    }

    // Remote multiplayer toy cars
    if (resources.remotePlayers && resources.remotePlayers.length > 0) {
      for (const rp of resources.remotePlayers) {
        if (rp.levelIndex !== level.index || rp.dead) continue;
        drawMicroCar(ctx, rp.x, rp.y, rp.carAngle ?? 0, rp.color, {
          label: rp.name,
          time,
        });
      }
    }

    // Local player miniature car
    if (!world.player.dead) {
      drawMicroCar(ctx, world.player.x, world.player.y, world.carAngle, localColor, {
        shieldCharges: world.shieldCharges,
        boostActive: world.speedBoostActive || world.carBoostTimer > 0,
        invuln: world.player.invulnTimer > 0,
        time,
      });
    }

    // Pooled burst particles (circle, ring, square)
    for (let i = 0; i < world.particles.length; i++) {
      const pt = world.particles[i];
      if (!pt.active) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.shape === 'circle') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.6 + alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.8 - alpha * 0.8), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        const sz = pt.size * (0.5 + alpha * 0.5);
        ctx.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
      }
      ctx.restore();
    }

    // Floating sarcastic quips & race popups
    for (const ft of world.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(24,24,34,0.92)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // Crisp corner minimap
    drawMicroMinimap(ctx, world, resources.remotePlayers, localColor, worldViewW, worldViewH);

    ctx.restore();
    return;
  }

  // World 4 Doodle Jump vertical ascending graph-paper notebook renderer!
  if (level.doodle) {
    const scale = Math.min(viewH / WORLD_HEIGHT, viewW / (level.shaftWidth + 16));
    const worldViewW = viewW / scale;
    const worldViewH = viewH / scale;
    const shaftLeft = (worldViewW - level.shaftWidth) / 2;
    const theme = level.theme;
    const isDarkPaper =
      theme.skyMid.startsWith('#1') ||
      theme.skyMid.startsWith('#2') ||
      theme.skyMid.startsWith('#0');

    ctx.save();
    ctx.scale(scale, scale);

    drawDoodleBackground(
      ctx,
      world.cameraY,
      worldViewW,
      worldViewH,
      level.shaftWidth,
      theme.skyMid,
      theme.skyBot,
      theme.hillLight,
      theme.hillDark,
      theme.skyTop
    );

    const shakeAmt = world.shakeTrauma * world.shakeTrauma * 12;
    const shakeX = (Math.random() * 2 - 1) * shakeAmt;
    const shakeY = (Math.random() * 2 - 1) * shakeAmt;

    ctx.save();
    ctx.translate(Math.round(shaftLeft + shakeX), -Math.round(world.cameraY + shakeY));

    const minVisY = world.cameraY - 160;
    const maxVisY = world.cameraY + worldViewH + 160;

    // Checkered finish strip atop the summit terrace
    if (level.goal.y > minVisY - 200 && level.goal.y < maxVisY + 120) {
      const sq = 16;
      const cols = Math.ceil(level.shaftWidth / sq);
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = c % 2 === 0 ? '#1f2937' : '#ffffff';
        ctx.fillRect(c * sq, level.goal.y - sq, sq, sq);
        ctx.fillStyle = c % 2 === 1 ? '#1f2937' : '#ffffff';
        ctx.fillRect(c * sq, level.goal.y - sq * 2, sq, sq);
      }
      drawGoalFlag(ctx, level.goal.x, level.goal.y, level.goal.poleHeight, level.goal.wavePhase);
    }

    // All ordered checkpoint banners (1 easy / 2 normal / 3 max)
    const dCps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
    for (let i = 0; i < dCps.length; i++) {
      const cp = dCps[i];
      if (cp.y > minVisY && cp.y < maxVisY) {
        const label = dCps.length > 1 ? `CHECKPOINT ${i + 1}/${dCps.length}` : 'CHECKPOINT';
        drawDoodleCheckpoint(ctx, level.shaftWidth, cp.y, cp.activated, label, isDarkPaper);
      }
    }

    // Hand-drawn chalk X death markers
    ctx.save();
    ctx.strokeStyle = isDarkPaper ? 'rgba(255,255,255,0.65)' : 'rgba(220,38,38,0.65)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dm of world.deathMarkers) {
      if (dm.y < minVisY || dm.y > maxVisY) continue;
      ctx.beginPath();
      ctx.moveTo(dm.x - 6, dm.y - 6);
      ctx.lineTo(dm.x + 6, dm.y + 6);
      ctx.moveTo(dm.x + 6, dm.y - 6);
      ctx.lineTo(dm.x - 6, dm.y + 6);
      ctx.stroke();
    }
    ctx.restore();

    // Signposts
    for (const sign of level.signs) {
      if (sign.y > minVisY && sign.y < maxVisY) {
        drawSignpost(ctx, sign.x, sign.y, sign.text);
      }
    }

    // Doodle platforms
    for (const dp of level.doodlePlatforms) {
      if (dp.y + 40 < minVisY || dp.y - 40 > maxVisY) continue;
      drawDoodlePlatform(ctx, dp, time);
    }

    // Coins & -1 mercy stars
    for (const c of level.coins) {
      if (c.y + c.r < minVisY || c.y - c.r > maxVisY) continue;
      drawCoin(ctx, c, time);
    }

    // Hovering spiked doodle mine hazards
    for (const dh of level.doodleHazards) {
      if (dh.y + 40 < minVisY || dh.y - 40 > maxVisY) continue;
      drawDoodleHazard(ctx, dh, time);
    }

    // Remote P2P friends climbing in the same notebook tower
    const remotes = resources.remotePlayers;
    if (remotes && remotes.length > 0) {
      for (const rp of remotes) {
        if (rp.levelIndex !== level.index) continue;
        if (rp.y + 80 < minVisY || rp.y - 80 > maxVisY) continue;
        drawRemotePlayer(ctx, rp, resources);
      }
    }

    // Clip wrapping ghost draws cleanly to the notebook column
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, minVisY, level.shaftWidth, maxVisY - minVisY);
    ctx.clip();
    drawPlayer(ctx, world, resources);
    // Ghost duplicate near left/right edge for silky smooth wrap-around!
    if (world.player.x < 32) {
      ctx.save();
      ctx.translate(level.shaftWidth, 0);
      drawPlayer(ctx, world, resources);
      ctx.restore();
    } else if (world.player.x + world.player.w > level.shaftWidth - 32) {
      ctx.save();
      ctx.translate(-level.shaftWidth, 0);
      drawPlayer(ctx, world, resources);
      ctx.restore();
    }
    ctx.restore();

    // Pooled burst particles
    for (let i = 0; i < world.particles.length; i++) {
      const pt = world.particles[i];
      if (!pt.active) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.shape === 'circle') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.6 + alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        const sz = pt.size * (0.5 + alpha * 0.5);
        ctx.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
      }
      ctx.restore();
    }

    // Floating sarcastic quips & popups
    for (const ft of world.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(24,24,34,0.92)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // Off-screen vertical edge markers for P2P friends in Doodle tower
    if (remotes && remotes.length > 0) {
      let topIdx = 0;
      let botIdx = 0;
      for (const rp of remotes) {
        if (rp.levelIndex !== level.index) continue;
        const sy = rp.y - world.cameraY;
        if (sy < 0) {
          const ex = shaftLeft + level.shaftWidth / 2;
          const ey = 74 + topIdx * 24;
          topIdx++;
          const text = `▲ ${rp.name} ${rp.progressPct}%`;
          ctx.save();
          ctx.font = '700 12px Fredoka, sans-serif';
          const w = ctx.measureText(text).width + 14;
          ctx.fillStyle = 'rgba(24,24,34,0.82)';
          ctx.beginPath();
          ctx.roundRect(ex - w / 2, ey, w, 20, 6);
          ctx.fill();
          ctx.strokeStyle = rp.color;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = rp.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, ex, ey + 10);
          ctx.restore();
        } else if (sy > worldViewH) {
          const ex = shaftLeft + level.shaftWidth / 2;
          const ey = worldViewH - 36 - botIdx * 24;
          botIdx++;
          const text = `▼ ${rp.name} ${rp.progressPct}%`;
          ctx.save();
          ctx.font = '700 12px Fredoka, sans-serif';
          const w = ctx.measureText(text).width + 14;
          ctx.fillStyle = 'rgba(24,24,34,0.82)';
          ctx.beginPath();
          ctx.roundRect(ex - w / 2, ey, w, 20, 6);
          ctx.fill();
          ctx.strokeStyle = rp.color;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = rp.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, ex, ey + 10);
          ctx.restore();
        }
      }
    }

    ctx.restore();
    return;
  }

  // World 3 vertical free-fall renderer (auto-fits shaft width on narrow mobile viewports!)
  if (level.freefall) {
    const scale = Math.min(viewH / WORLD_HEIGHT, viewW / (level.shaftWidth + 16));
    const worldViewW = viewW / scale;
    const worldViewH = viewH / scale;
    const shaftLeft = (worldViewW - level.shaftWidth) / 2;

    ctx.save();
    const theme = level.theme;
    const sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.62, theme.skyMid);
    sky.addColorStop(1, theme.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.scale(scale, scale);

    drawFreefallBg(
      ctx,
      world.cameraY,
      worldViewW,
      worldViewH,
      level.shaftWidth,
      time,
      theme.hillLight,
      theme.hillDark
    );

    const shakeAmt = world.shakeTrauma * world.shakeTrauma * 12;
    const shakeX = (Math.random() * 2 - 1) * shakeAmt;
    const shakeY = (Math.random() * 2 - 1) * shakeAmt;

    ctx.save();
    ctx.translate(Math.round(shaftLeft + shakeX), -Math.round(world.cameraY + shakeY));

    const minVisY = world.cameraY - 140;
    const maxVisY = world.cameraY + worldViewH + 140;

    // All free-fall checkpoint banners (1 easy / 2 normal / 3 max)
    const ffCps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
    for (let i = 0; i < ffCps.length; i++) {
      const cp = ffCps[i];
      if (cp.y > minVisY && cp.y < maxVisY) {
        const label = ffCps.length > 1 ? `CHECKPOINT ${i + 1}/${ffCps.length}` : 'CHECKPOINT';
        drawFreefallCheckpoint(ctx, level.shaftWidth, cp.y, cp.activated, label);
      }
    }

    // Chalk X death markers
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const dm of world.deathMarkers) {
      if (dm.y < minVisY || dm.y > maxVisY) continue;
      ctx.beginPath();
      ctx.moveTo(dm.x - 6, dm.y - 6);
      ctx.lineTo(dm.x + 6, dm.y + 6);
      ctx.moveTo(dm.x + 6, dm.y - 6);
      ctx.lineTo(dm.x - 6, dm.y + 6);
      ctx.stroke();
    }
    ctx.restore();

    // Signposts
    for (const sign of level.signs) {
      if (sign.y > minVisY && sign.y < maxVisY) {
        drawSignpost(ctx, sign.x, sign.y, sign.text);
      }
    }

    // Cushioned landing floor tiles at bottom of shaft
    for (const t of level.tiles) {
      if (t.y + t.h < minVisY || t.y > maxVisY) continue;
      drawTile(ctx, t, time, false, theme.hillLight);
    }

    // Arrival victory flag at bottom
    if (level.goal.y > minVisY - 220 && level.goal.y < maxVisY + 220) {
      drawGoalFlag(ctx, level.goal.x, level.goal.y, level.goal.poleHeight, level.goal.wavePhase);
    }

    // Coins & -1 mercy stars
    for (const c of level.coins) {
      if (c.y + c.r < minVisY || c.y - c.r > maxVisY) continue;
      drawCoin(ctx, c, time);
    }

    // Deadly 4-sided Spike Blocks
    for (const sb of level.spikeBlocks) {
      if (sb.y + sb.h < minVisY || sb.y > maxVisY) continue;
      drawSpikeBlock(ctx, sb, level.shaftWidth, time);
    }

    // Remote P2P friends on the same free-fall level
    const remotes = resources.remotePlayers;
    if (remotes && remotes.length > 0) {
      for (const rp of remotes) {
        if (rp.levelIndex !== level.index) continue;
        if (rp.y + 80 < minVisY || rp.y - 80 > maxVisY) continue;
        drawRemotePlayer(ctx, rp, resources);
      }
    }

    // Local player
    drawPlayer(ctx, world, resources);

    // Pooled wind & burst particles
    for (let i = 0; i < world.particles.length; i++) {
      const pt = world.particles[i];
      if (!pt.active) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.shape === 'circle') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.6 + alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        const sz = pt.size * (0.5 + alpha * 0.5);
        ctx.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
      }
      ctx.restore();
    }

    // Floating sarcastic quips & popups
    for (const ft of world.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(24,24,34,0.92)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // Off-screen vertical edge markers for P2P friends in free-fall
    if (remotes && remotes.length > 0) {
      let topIdx = 0;
      let botIdx = 0;
      for (const rp of remotes) {
        if (rp.levelIndex !== level.index) continue;
        const sy = rp.y - world.cameraY;
        if (sy < 0) {
          const ex = shaftLeft + level.shaftWidth / 2;
          const ey = 74 + topIdx * 24;
          topIdx++;
          const text = `▲ ${rp.name} ${rp.progressPct}%`;
          ctx.save();
          ctx.font = '700 12px Fredoka, sans-serif';
          const w = ctx.measureText(text).width + 14;
          ctx.fillStyle = 'rgba(24,24,34,0.82)';
          ctx.beginPath();
          ctx.roundRect(ex - w / 2, ey, w, 20, 6);
          ctx.fill();
          ctx.strokeStyle = rp.color;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = rp.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, ex, ey + 10);
          ctx.restore();
        } else if (sy > worldViewH) {
          const ex = shaftLeft + level.shaftWidth / 2;
          const ey = worldViewH - 36 - botIdx * 24;
          botIdx++;
          const text = `▼ ${rp.name} ${rp.progressPct}%`;
          ctx.save();
          ctx.font = '700 12px Fredoka, sans-serif';
          const w = ctx.measureText(text).width + 14;
          ctx.fillStyle = 'rgba(24,24,34,0.82)';
          ctx.beginPath();
          ctx.roundRect(ex - w / 2, ey, w, 20, 6);
          ctx.fill();
          ctx.strokeStyle = rp.color;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = rp.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, ex, ey + 10);
          ctx.restore();
        }
      }
    }

    ctx.restore();
    return;
  }

  // Compute scale to show full vertical world cleanly while filling viewport
  const scale = viewH / WORLD_HEIGHT;
  const worldViewW = viewW / scale;

  ctx.save();

  // Dynamic sky gradient matched to the active level's mood palette
  const theme = level.theme;
  const sky = ctx.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(0.62, theme.skyMid);
  sky.addColorStop(1, theme.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.scale(scale, scale);

  // Parallax background (bright sky/hills on surface, cavern rock/stalactites underground)
  const isUnderground = level.underground;
  if (isUnderground) {
    drawUndergroundBg(ctx, world.cameraX, worldViewW, time, theme.hillLight, theme.hillDark);
  } else {
    drawClouds(ctx, world.cameraX, worldViewW, time);
    drawHills(ctx, world.cameraX, worldViewW, theme.hillLight, theme.hillDark);
  }

  // Camera shake (trauma squared for punchy feel)
  const shakeAmt = world.shakeTrauma * world.shakeTrauma * 12;
  const shakeX = (Math.random() * 2 - 1) * shakeAmt;
  const shakeY = (Math.random() * 2 - 1) * shakeAmt;

  ctx.save();
  ctx.translate(-Math.round(world.cameraX + shakeX), Math.round(shakeY));

  const minVisX = world.cameraX - 120;
  const maxVisX = world.cameraX + worldViewW + 120;

  // Background castle at the end
  drawCastle(ctx, level.goal.x + TILE_SIZE * 3.1, level.goal.y, isUnderground);

  // Signposts
  for (const sign of level.signs) {
    if (sign.x > minVisX && sign.x < maxVisX) {
      drawSignpost(ctx, sign.x, sign.y, sign.text);
    }
  }

  // Chalk X marks where player died earlier (die-and-retry learning aid)
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const dm of world.deathMarkers) {
    if (dm.x < minVisX || dm.x > maxVisX) continue;
    ctx.beginPath();
    ctx.moveTo(dm.x - 6, dm.y - 6);
    ctx.lineTo(dm.x + 6, dm.y + 6);
    ctx.moveTo(dm.x + 6, dm.y - 6);
    ctx.lineTo(dm.x - 6, dm.y + 6);
    ctx.stroke();
  }
  ctx.restore();

  // Spikes (drawn behind ground lip so hidden spikes emerge cleanly!)
  for (const s of level.spikes) {
    if (s.x + s.w < minVisX || s.x > maxVisX) continue;
    drawSpike(ctx, s);
  }

  // Tiles
  for (const t of level.tiles) {
    if (t.x + t.w < minVisX || t.x > maxVisX) continue;
    drawTile(ctx, t, time, isUnderground, theme.hillLight);
  }

  // Moving platforms
  for (const plat of level.platforms) {
    if (plat.x + plat.w < minVisX || plat.x > maxVisX) continue;
    drawMovingPlatform(ctx, plat);
  }

  // Falling spiked blocks
  for (const fb of level.fallingBlocks) {
    if (fb.x + fb.w < minVisX || fb.x > maxVisX) continue;
    drawFallingBlock(ctx, fb, time);
  }

  // Checkpoints (1 easy / 2 normal / 3 max) & Goal Flag
  const horizCps = level.checkpoints.length > 0 ? level.checkpoints : [level.checkpoint];
  for (const cp of horizCps) {
    if (cp.x > minVisX && cp.x < maxVisX) {
      drawCheckpoint(ctx, cp.x, cp.y, cp.activated, time);
    }
  }
  if (level.goal.x > minVisX - 80 && level.goal.x < maxVisX + 80) {
    drawGoalFlag(ctx, level.goal.x, level.goal.y, level.goal.poleHeight, level.goal.wavePhase);
  }

  // Coins
  for (const c of level.coins) {
    if (c.x + c.r < minVisX || c.x - c.r > maxVisX) continue;
    drawCoin(ctx, c, time);
  }

  // Remote P2P friends on the same level (drawn behind local player)
  const remotes = resources.remotePlayers;
  if (remotes && remotes.length > 0) {
    for (const rp of remotes) {
      if (rp.levelIndex !== level.index) continue;
      if (rp.x + 80 < minVisX || rp.x - 80 > maxVisX) continue;
      drawRemotePlayer(ctx, rp, resources);
    }
  }

  // Player character
  drawPlayer(ctx, world, resources);

  // Pooled particles
  for (let i = 0; i < world.particles.length; i++) {
    const pt = world.particles[i];
    if (!pt.active) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.shape === 'ring') {
      const expand = (1 - alpha) * 28 + pt.size * 0.5;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3 * alpha;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, expand, expand * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shape === 'circle') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.6 + alpha * 0.4), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      const sz = pt.size * (0.5 + alpha * 0.5);
      ctx.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
    }
    ctx.restore();
  }

  // Floating sarcastic quips & popups
  for (const ft of world.floatingTexts) {
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 18px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(24,24,34,0.92)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // Deadly scrolling chase wall drawn on top so its teeth always dominate foreground
  if (level.scrollSpeed > 0) {
    drawChaseWall(ctx, world.chaseX, world.cameraX, time);
  }

  ctx.restore();

  // Compact off-screen directional edge markers for P2P friends
  if (remotes && remotes.length > 0) {
    let leftIdx = 0;
    let rightIdx = 0;
    for (const rp of remotes) {
      if (rp.levelIndex !== level.index) continue;
      const sx = rp.x - world.cameraX;
      if (sx < 0) {
        const ey = 128 + leftIdx * 26;
        leftIdx++;
        const text = `◄ ${rp.name} ${rp.progressPct}%`;
        ctx.save();
        ctx.font = '700 12px Fredoka, sans-serif';
        const w = ctx.measureText(text).width + 14;
        ctx.fillStyle = 'rgba(24,24,34,0.82)';
        ctx.beginPath();
        ctx.roundRect(10, ey, w, 20, 6);
        ctx.fill();
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = rp.color;
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 17, ey + 10);
        ctx.restore();
      } else if (sx > worldViewW) {
        const ey = 128 + rightIdx * 26;
        rightIdx++;
        const text = `${rp.name} ${rp.progressPct}% ►`;
        ctx.save();
        ctx.font = '700 12px Fredoka, sans-serif';
        const w = ctx.measureText(text).width + 14;
        ctx.fillStyle = 'rgba(24,24,34,0.82)';
        ctx.beginPath();
        ctx.roundRect(worldViewW - w - 10, ey, w, 20, 6);
        ctx.fill();
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = rp.color;
        ctx.textBaseline = 'middle';
        ctx.fillText(text, worldViewW - w - 3, ey + 10);
        ctx.restore();
      }
    }
  }

  ctx.restore();
}
