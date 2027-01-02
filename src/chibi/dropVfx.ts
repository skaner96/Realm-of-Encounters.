import { requestQueuedImage } from './assetLoader.ts';
import {
  getDynamicSprite,
  getDynamicVisualImageSrc,
  shouldRemoveBgForVisual,
} from './dynamicRenderer.ts';
import type { EquipmentItem, SkillRarity } from './types.ts';

export interface GroundRarityPalette {
  label: string;
  color: string;
  glow: string;
  border: string;
  bg: string;
  bookCover: string;
  bookCoverDark: string;
  pillar: string;
}

export const GROUND_RARITY_PALETTE: Record<SkillRarity, GroundRarityPalette> = {
  common: {
    label: 'Trắng',
    color: '#f8fafc',
    glow: 'rgba(248, 250, 252, 0.42)',
    border: 'rgba(226, 232, 240, 0.85)',
    bg: 'rgba(241, 245, 249, 0.24)',
    bookCover: '#cbd5e1',
    bookCoverDark: '#64748b',
    pillar: '#f8fafc',
  },
  rare: {
    label: 'Xanh',
    color: '#60a5fa',
    glow: 'rgba(59, 130, 246, 0.5)',
    border: 'rgba(96, 165, 250, 0.92)',
    bg: 'rgba(37, 99, 235, 0.28)',
    bookCover: '#2563eb',
    bookCoverDark: '#1e3a8a',
    pillar: '#60a5fa',
  },
  epic: {
    label: 'Vàng',
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.58)',
    border: 'rgba(253, 224, 71, 0.95)',
    bg: 'rgba(202, 138, 4, 0.30)',
    bookCover: '#d97706',
    bookCoverDark: '#92400e',
    pillar: '#facc15',
  },
  mythic: {
    label: 'Đỏ',
    color: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.65)',
    border: 'rgba(252, 165, 165, 0.96)',
    bg: 'rgba(185, 28, 28, 0.34)',
    bookCover: '#dc2626',
    bookCoverDark: '#7f1d1d',
    pillar: '#ef4444',
  },
};

export function getGroundRarityPalette(rarity: unknown): GroundRarityPalette {
  if (rarity === 'rare' || rarity === 'epic' || rarity === 'mythic' || rarity === 'common') {
    return GROUND_RARITY_PALETTE[rarity];
  }
  return GROUND_RARITY_PALETTE.common;
}

export function isGroundAncientBook(eq: EquipmentItem): boolean {
  const id = (eq.catalogItemId || eq.visualId || '').toLowerCase();
  const t = (eq.itemType || '').toLowerCase();
  return (
    Boolean(eq.isSkillBook) ||
    eq.icon === 'book' ||
    id.startsWith('mat_tich_') ||
    id.startsWith('catalog_mat_tich_') ||
    t === 'skill_book' ||
    t === 'book' ||
    t === 'scroll' ||
    t === 'material'
  );
}

export type DropStampKey = 'red' | 'gold' | 'blue' | 'white';

export const DRAGON_HEAD_SPRITE_URL =
  '/assets/aistudio/file_0000000054449211b37b619b50ac6f85_3a3df58e.png';

export const DRAGON_BODY_SEGMENT_URL =
  '/assets/aistudio/file_0000000085b89211afc7034238f9c484_54fd0c22.png';

export interface DropDragonStream {
  /** Base orbital angle around the map (radians). */
  edgeAngle: number;
  /** Orbit direction (+1 CCW, -1 CW). */
  curveDir: number;
  /** Wide map roaming ellipse radii in world px. */
  orbitRx: number;
  orbitRy: number;
  /** Lissajous frequency ratios for organic weaving flight across the map. */
  freqX: number;
  freqY: number;
  /** Angular roaming speed (rad/sec). */
  orbitSpeed: number;
  /** Spiral dive spin factor during final convergence. */
  curlFactor: number;
  /** Individual scale factor (head sprite & fireball body size). */
  scale: number;
  /** Subtle launch fade stagger (0..0.06). */
  delay: number;
  /** Fireball body length multiplier (in seconds of trail history). */
  tailSeconds: number;
  /** Solid ink-wash silhouette base tone (retained for vortex harmony). */
  inkColor: string;
  /** Main vibrant flame/dragon body color. */
  color: string;
  /** Inner flame highlight color. */
  secondaryColor: string;
  /** Stamp atlas key for zero-gradient halo drawing. */
  stampKey: DropStampKey;
  /** Pre-parsed rgba prefix for dynamic alpha without parsing hex per frame. */
  colorRgb: string;
  secondaryRgb: string;
  phaseOffset: number;
}

export interface DropConvergeEvent {
  id: number;
  orbId: number;
  targetX: number;
  targetY: number;
  elapsed: number;
  duration: number;
  /** Fraction of duration spent freely roaming around the map before diving to target. */
  roamFraction: number;
  dragonScale: number;
  cameraZoomOut: boolean;
  targetZoomFactor: number;
  flash: boolean;
  lightPillar: boolean;
  pillarColor: string;
  streams: DropDragonStream[];
  /** Optional anchor updated from player position during roaming phase. */
  anchorX?: number;
  anchorY?: number;
  /** Optional captured viewport span so dragons stay gloriously visible across the zoomed-out map. */
  viewSpanW?: number;
  viewSpanH?: number;
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '250,204,21';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '250,204,21';
  return `${r},${g},${b}`;
}

function pickStampKey(hex: string): DropStampKey {
  const low = hex.toLowerCase();
  if (low === '#38bdf8' || low === '#60a5fa' || low === '#22d3ee') return 'blue';
  if (low === '#facc15' || low === '#fbbf24' || low === '#fde047') return 'gold';
  if (low === '#f8fafc' || low === '#ffffff') return 'white';
  return 'red';
}

export function createDropConvergeEvent(
  id: number,
  orbId: number,
  targetX: number,
  targetY: number,
  dragonColors: string[],
  flash: boolean,
  lightPillar: boolean,
  pillarColor: string,
  options?: {
    dragonCount?: number;
    dragonScale?: number;
    cameraZoomOut?: boolean;
    targetZoomFactor?: number;
    duration?: number;
  }
): DropConvergeEvent {
  const c0 = dragonColors[0] || '#ef4444';
  const c1 = dragonColors[1] || '#facc15';
  const c2 = dragonColors[2] || '';
  const count = Math.max(1, Math.min(12, Math.round(options?.dragonCount ?? 9)));
  const baseScale = Math.max(0.85, Math.min(1.75, options?.dragonScale ?? 1.25));
  const cameraZoomOut = options?.cameraZoomOut ?? true;
  const targetZoomFactor = Math.max(0.5, Math.min(0.95, options?.targetZoomFactor ?? 0.62));

  // Full 10-second free flight around the map before converging when 7+ dragons (or explicit duration)
  const duration =
    typeof options?.duration === 'number' && options.duration > 1.5
      ? options.duration
      : count >= 7
        ? 10.0
        : 4.6;
  const roamFraction = duration >= 7 ? 0.82 : 0.62;

  const baseAngle = Math.random() * Math.PI * 2;
  const streams: DropDragonStream[] = [];
  for (let i = 0; i < count; i++) {
    const pick = c2 ? i % 3 : i % 2;
    const color = pick === 0 ? c0 : pick === 1 ? c1 : c2;
    const stampKey = pickStampKey(color);
    const secondaryColor =
      stampKey === 'gold'
        ? '#fef9c3'
        : stampKey === 'blue'
          ? '#e0f2fe'
          : stampKey === 'white'
            ? '#fef08a'
            : '#fde68a';
    const inkColor =
      stampKey === 'blue'
        ? '#0f172a'
        : stampKey === 'gold'
          ? '#1c140e'
          : '#160b0b';

    // Distribute 9 dragons into 3 graceful layered flight rings well inside panoramic zoom-out view
    const ring = i % 3;
    const depthScale = 0.88 + ring * 0.1 + (Math.random() - 0.5) * 0.05;
    const rxBase = ring === 0 ? 340 : ring === 1 ? 470 : 590;
    const ryBase = ring === 0 ? 210 : ring === 1 ? 285 : 355;

    streams.push({
      edgeAngle: baseAngle + (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22,
      curveDir: i % 2 === 0 ? 1 : -1,
      orbitRx: rxBase + (Math.random() - 0.5) * 65,
      orbitRy: ryBase + (Math.random() - 0.5) * 48,
      freqX: ring === 0 ? 1.0 : ring === 1 ? 1.28 : 0.86,
      freqY: ring === 0 ? 1.28 : ring === 1 ? 0.92 : 1.38,
      orbitSpeed: (0.72 + ring * 0.14 + Math.random() * 0.1) * (i % 2 === 0 ? 1 : -1),
      curlFactor: (i % 2 === 0 ? 1 : -1) * (1.05 + Math.random() * 0.45),
      scale: baseScale * depthScale,
      delay: (i % 3) * 0.015,
      tailSeconds: 0.96 + ring * 0.1 + Math.random() * 0.14,
      inkColor,
      color,
      secondaryColor,
      stampKey,
      colorRgb: hexToRgbTuple(color),
      secondaryRgb: hexToRgbTuple(secondaryColor),
      phaseOffset: i * 1.618 + Math.random() * 0.8,
    });
  }

  return {
    id,
    orbId,
    targetX,
    targetY,
    elapsed: 0,
    duration,
    roamFraction,
    dragonScale: baseScale,
    cameraZoomOut,
    targetZoomFactor,
    flash,
    lightPillar,
    pillarColor,
    streams,
  };
}

export function drawGroundFloorAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  palette: GroundRarityPalette,
  elapsed: number,
  phaseOffset: number
) {
  const pulse = 0.88 + 0.12 * Math.sin(elapsed * 3.4 + phaseOffset);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(6, 9, 14, 0.58)';
  ctx.beginPath();
  ctx.ellipse(x, y + 5, 19, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft radiant floor aura
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y + 4);
  ctx.scale(1, 0.45);
  const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 32 * pulse);
  grad.addColorStop(0, palette.glow);
  grad.addColorStop(0.55, palette.bg);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp inner rarity ring
  ctx.save();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.72 + 0.24 * pulse;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 18 * (0.96 + 0.04 * pulse), 8.2 * (0.96 + 0.04 * pulse), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Outer expanding ripple ring for epic/mythic/rare clarity
  const rippleT = (elapsed * 0.85 + phaseOffset * 0.37) % 1;
  ctx.strokeStyle = palette.color;
  ctx.globalAlpha = (1 - rippleT) * 0.48;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 14 + rippleT * 18, 6.2 + rippleT * 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawGroundAncientBook(
  ctx: CanvasRenderingContext2D,
  palette: GroundRarityPalette,
  elapsed: number,
  phaseOffset: number
) {
  ctx.save();
  ctx.rotate(-0.14);

  // Soft outer glow halo behind the manual
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.2 + phaseOffset);
  const bgGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, 22 * pulse);
  bgGlow.addColorStop(0, palette.glow);
  bgGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bgGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bottom cream page thickness block
  ctx.fillStyle = '#f3e5c3';
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-10.5, -10.5, 22.5, 24.5, 2.2);
  ctx.fill();
  ctx.stroke();

  // Page edge horizontal lines
  ctx.strokeStyle = 'rgba(120, 88, 42, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-8, 12.2);
  ctx.lineTo(10.5, 12.2);
  ctx.moveTo(10.3, -8.5);
  ctx.lineTo(10.3, 11.2);
  ctx.stroke();

  // Front cover graded by rarity color
  const coverGrad = ctx.createLinearGradient(-12, -13, 10, 12);
  coverGrad.addColorStop(0, palette.bookCover);
  coverGrad.addColorStop(1, palette.bookCoverDark);
  ctx.fillStyle = coverGrad;
  ctx.strokeStyle = '#1a120b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-12, -13, 21.5, 24.5, 2.4);
  ctx.fill();
  ctx.stroke();

  // Ornate gold border frame
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.roundRect(-9.2, -10.4, 16.3, 19.3, 1.4);
  ctx.stroke();

  // Gold corner brackets
  ctx.fillStyle = '#facc15';
  const corners = [
    [-9.2, -10.4],
    [5.3, -10.4],
    [-9.2, 7.1],
    [5.3, 7.1],
  ] as const;
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx, cy, 1.8, 1.8);
  }

  // Traditional stitched spine binding on the left
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-7.2, -12.6);
  ctx.lineTo(-7.2, 11.1);
  ctx.stroke();
  for (const sy of [-7, -2, 3, 8]) {
    ctx.beginPath();
    ctx.moveTo(-11.8, sy);
    ctx.lineTo(-7.2, sy);
    ctx.stroke();
  }

  // Glowing ancient title strip & seal glyph in the center
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.roundRect(-3.6, -7.4, 8.2, 13.4, 1.1);
  ctx.fill();
  ctx.stroke();

  // Stylized ancient martial glyph strokes inside the golden strip
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Top horizontal bar & central spine
  ctx.moveTo(-1.6, -4.6);
  ctx.lineTo(2.6, -4.6);
  ctx.moveTo(0.5, -5.8);
  ctx.lineTo(0.5, 3.8);
  // Middle diamond seal
  ctx.moveTo(-1.8, -1.6);
  ctx.lineTo(2.8, -1.6);
  ctx.moveTo(-1.3, 1.0);
  ctx.lineTo(2.3, 1.0);
  ctx.moveTo(-1.6, -1.6);
  ctx.lineTo(-1.6, 1.4);
  ctx.moveTo(2.6, -1.6);
  ctx.lineTo(2.6, 1.4);
  // Bottom footing stroke
  ctx.moveTo(-2.1, 3.8);
  ctx.lineTo(3.1, 3.8);
  ctx.stroke();

  ctx.restore();
}

export function drawGroundPotion(
  ctx: CanvasRenderingContext2D,
  primaryColor: string,
  accentColor: string
) {
  ctx.save();
  // Cork stopper
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-2.8, -13.5, 5.6, 3.6, 1);
  ctx.fill();
  ctx.stroke();

  // Neck
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-3.6, -10.2, 7.2, 4.2, 1);
  ctx.fill();
  ctx.stroke();

  // Round glass flask
  ctx.fillStyle = primaryColor;
  ctx.beginPath();
  ctx.arc(0, 1.5, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Liquid highlight shine
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(-3, -1.5, 2.4, 4.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGroundCustomSprite(
  ctx: CanvasRenderingContext2D,
  src: string,
  palette: GroundRarityPalette,
  elapsed: number,
  phaseOffset: number,
  maxBox = 40,
  removeBg = true
): boolean {
  const dyn = getDynamicSprite(src, removeBg);
  if (!dyn || dyn.width <= 0 || dyn.height <= 0) {
    return false;
  }
  const pulse = 0.88 + 0.12 * Math.sin(elapsed * 4.5 + phaseOffset);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, maxBox * 0.62 * pulse);
  glow.addColorStop(0, '#fef9c3');
  glow.addColorStop(0.45, palette.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, maxBox * 0.62 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const scale = Math.min(maxBox / dyn.width, maxBox / dyn.height);
  const drawW = dyn.width * scale;
  const drawH = dyn.height * scale;

  ctx.save();
  ctx.drawImage(dyn.canvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  ctx.restore();
  return true;
}

export function drawGroundWeaponOrGear(
  ctx: CanvasRenderingContext2D,
  eq: EquipmentItem,
  palette: GroundRarityPalette,
  elapsed: number,
  phaseOffset: number
) {
  const customSrc =
    eq.groundImage ??
    eq.image ??
    getDynamicVisualImageSrc(eq.visual);
  if (
    customSrc &&
    drawGroundCustomSprite(
      ctx,
      customSrc,
      palette,
      elapsed,
      phaseOffset,
      40,
      shouldRemoveBgForVisual(eq.visual)
    )
  ) {
    return;
  }
  if (isGroundAncientBook(eq)) {
    drawGroundAncientBook(ctx, palette, elapsed, phaseOffset);
    return;
  }
  if (eq.isConsumable) {
    drawGroundPotion(ctx, eq.primaryColor || '#ef4444', '#fecaca');
    return;
  }

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const bladePrimary = eq.accentColor || '#f8fafc';
  const hiltPrimary = eq.primaryColor || palette.color;

  switch (eq.icon) {
    case 'sword':
    case 'long_sword':
    case 'great_sword': {
      const len = eq.icon === 'great_sword' ? 21 : eq.icon === 'long_sword' ? 19 : 16.5;
      const bw = eq.icon === 'great_sword' ? 5.2 : 3.6;
      ctx.rotate(-0.68);
      ctx.fillStyle = bladePrimary;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(bw, -len + 6);
      ctx.lineTo(bw * 0.85, 5);
      ctx.lineTo(-bw * 0.85, 5);
      ctx.lineTo(-bw, -len + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -len + 2.5);
      ctx.lineTo(0, 3.5);
      ctx.stroke();
      // Crossguard
      ctx.fillStyle = hiltPrimary;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-9, 4, 18, 3.8, 1.5);
      ctx.fill();
      ctx.stroke();
      // Hilt & pommel
      ctx.fillStyle = '#334155';
      ctx.fillRect(-1.8, 7.8, 3.6, 6);
      ctx.fillStyle = palette.color;
      ctx.beginPath();
      ctx.arc(0, 14.8, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'staff': {
      ctx.rotate(-0.55);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -8);
      ctx.stroke();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -8);
      ctx.stroke();
      // Crescent cradle
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -11, 5.5, 0.2 * Math.PI, 0.8 * Math.PI, true);
      ctx.stroke();
      // Glowing crystal orb
      ctx.fillStyle = palette.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -11.5, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(-1.4, -12.8, 1.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'spear': {
      ctx.rotate(-0.62);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.lineTo(0, -7);
      ctx.stroke();
      ctx.fillStyle = bladePrimary;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.lineTo(4.2, -9);
      ctx.lineTo(0, -6.5);
      ctx.lineTo(-4.2, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'axe': {
      ctx.rotate(-0.58);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -12);
      ctx.stroke();
      ctx.fillStyle = bladePrimary;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-2, -10);
      ctx.quadraticCurveTo(11, -13, 11, -3);
      ctx.quadraticCurveTo(9, 4, -2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'bow': {
      ctx.rotate(-0.4);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-4, 0, 12, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-1.5, -11.5);
      ctx.lineTo(-1.5, 11.5);
      ctx.stroke();
      break;
    }
    case 'helmet': {
      ctx.fillStyle = eq.accentColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.lineTo(-14, -13);
      ctx.lineTo(-6, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9, -4);
      ctx.lineTo(14, -13);
      ctx.lineTo(6, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eq.primaryColor;
      ctx.beginPath();
      ctx.arc(0, -2, 10, Math.PI, 0);
      ctx.lineTo(10, 7);
      ctx.lineTo(4, 10);
      ctx.lineTo(0, 6);
      ctx.lineTo(-4, 10);
      ctx.lineTo(-10, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.color;
      ctx.fillRect(-6, -1, 12, 3.2);
      break;
    }
    case 'armor': {
      ctx.fillStyle = eq.primaryColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5.5, -11);
      ctx.lineTo(5.5, -11);
      ctx.lineTo(12.5, -6);
      ctx.lineTo(11, 2);
      ctx.lineTo(7.5, 0.5);
      ctx.lineTo(8, 11);
      ctx.lineTo(-8, 11);
      ctx.lineTo(-7.5, 0.5);
      ctx.lineTo(-11, 2);
      ctx.lineTo(-12.5, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, -10.5, 3.6, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-5.5, -4);
      ctx.lineTo(0, 2);
      ctx.lineTo(5.5, -4);
      ctx.stroke();
      ctx.fillStyle = palette.color;
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(2.8, 0.2);
      ctx.lineTo(0, 4.4);
      ctx.lineTo(-2.8, 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'shield':
    case 'heavy_shield': {
      const s = eq.icon === 'heavy_shield' ? 1.15 : 1;
      ctx.scale(s, s);
      ctx.fillStyle = eq.primaryColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(10, -7);
      ctx.lineTo(8.5, 3);
      ctx.lineTo(0, 11.5);
      ctx.lineTo(-8.5, 3);
      ctx.lineTo(-10, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -7.8);
      ctx.lineTo(6.8, -5);
      ctx.lineTo(5.6, 1.8);
      ctx.lineTo(0, 8);
      ctx.lineTo(-5.6, 1.8);
      ctx.lineTo(-6.8, -5);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'cape': {
      ctx.fillStyle = eq.primaryColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, -11);
      ctx.lineTo(6, -11);
      ctx.quadraticCurveTo(10, -2, 12.5, 11);
      ctx.lineTo(4, 9);
      ctx.lineTo(0, 12);
      ctx.lineTo(-4, 9);
      ctx.lineTo(-12.5, 11);
      ctx.quadraticCurveTo(-10, -2, -6, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eq.accentColor;
      ctx.beginPath();
      ctx.roundRect(-6.5, -11.5, 13, 3.5, 1.5);
      ctx.fill();
      break;
    }
    case 'ring': {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 3.5, 8.2, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 3.5, 10.2, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = palette.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(5.6, -5.4);
      ctx.lineTo(3.5, -1.5);
      ctx.lineTo(-3.5, -1.5);
      ctx.lineTo(-5.6, -5.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(0, -9.2);
      ctx.lineTo(2.4, -5.8);
      ctx.lineTo(-1.2, -5.8);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function drawGroundLootLightPillar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  elapsed: number,
  phaseOffset: number,
  burstAmount = 0
) {
  const pulse = 0.88 + 0.12 * Math.sin(elapsed * 3.4 + phaseOffset);
  const burst = Math.max(0, Math.min(1, burstAmount));
  const height = 1400; // extends full viewport height even when zoomed out
  const topY = y - height;
  const beamW = (52 + burst * 96) * pulse;
  const coreW = (10 + burst * 26) * pulse;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Wide radiant outer beam spanning the entire screen height
  const outer = ctx.createLinearGradient(x - beamW, y, x + beamW, y);
  outer.addColorStop(0, 'rgba(0,0,0,0)');
  outer.addColorStop(0.28, hexToRgba(color, (0.16 + burst * 0.22) * pulse));
  outer.addColorStop(0.5, hexToRgba(color, (0.42 + burst * 0.42) * pulse));
  outer.addColorStop(0.72, hexToRgba(color, (0.16 + burst * 0.22) * pulse));
  outer.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = outer;
  ctx.fillRect(x - beamW, topY, beamW * 2, height + 24);

  // Hot golden-white inner sky pillar
  const core = ctx.createLinearGradient(x - coreW, y, x + coreW, y);
  core.addColorStop(0, 'rgba(255,255,255,0)');
  core.addColorStop(0.32, hexToRgba('#fef08a', (0.34 + burst * 0.45) * pulse));
  core.addColorStop(0.5, `rgba(255,255,255,${Math.min(1, (0.72 + burst * 0.28) * pulse)})`);
  core.addColorStop(0.68, hexToRgba('#fef08a', (0.34 + burst * 0.45) * pulse));
  core.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = core;
  ctx.fillRect(x - coreW, topY, coreW * 2, height + 24);

  // Base spotlight pool
  ctx.save();
  ctx.translate(x, y + 4);
  ctx.scale(1, 0.44);
  const poolR = (68 + burst * 125) * pulse;
  const baseGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, poolR);
  baseGlow.addColorStop(0, `rgba(255,255,255,${0.72 + burst * 0.28})`);
  baseGlow.addColorStop(0.36, hexToRgba(color, 0.46 + burst * 0.34));
  baseGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = baseGlow;
  ctx.beginPath();
  ctx.arc(0, 0, poolR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rising golden sparks inside the sky pillar
  const sparkCount = burst > 0.15 ? 8 : 5;
  for (let i = 0; i < sparkCount; i++) {
    const t = (elapsed * (0.68 + burst * 0.5) + phaseOffset + i / sparkCount) % 1;
    const mx = x + Math.sin(t * Math.PI * 4 + i * 2.1) * (16 + burst * 34);
    const my = y - t * (340 + burst * 280);
    const alpha = Math.sin(t * Math.PI) * (0.78 + burst * 0.2);
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(253,224,71,${alpha})`;
    ctx.beginPath();
    ctx.arc(mx, my, 2.5 + burst * 1.6 - t * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ============================================================================
// Uploaded Fire Dragon Head Sprite Cache (screen-blended, zero black background)
// ============================================================================

let dragonHeadImgLoading = false;
let cachedDragonHeadCanvas: HTMLCanvasElement | null = null;
let dragonHeadLoadPromise: Promise<HTMLCanvasElement | null> | null = null;

/**
 * Loads the uploaded fire dragon head PNG once and downscales it into a crisp
 * 384×256 offscreen canvas with pure-black pixels clamped to 0 for spotless
 * additive/'screen' compositing across 9 simultaneous giant dragons at 60 FPS.
 */
export function preloadDragonHeadSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedDragonHeadCanvas) return Promise.resolve(cachedDragonHeadCanvas);
  if (dragonHeadLoadPromise) return dragonHeadLoadPromise;
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  dragonHeadImgLoading = true;
  dragonHeadLoadPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetW = 384;
      const targetH = Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * targetW) || 256;
      const c = document.createElement('canvas');
      c.width = targetW;
      c.height = targetH;
      const g = c.getContext('2d', { willReadFrequently: true });
      if (g) {
        g.drawImage(img, 0, 0, targetW, targetH);
        try {
          const data = g.getImageData(0, 0, targetW, targetH);
          const px = data.data;
          // Suppress faint near-black JPEG/PNG noise so screen/lighter blending leaves zero box edge
          for (let i = 0; i < px.length; i += 4) {
            const maxC = Math.max(px[i], px[i + 1], px[i + 2]);
            if (maxC <= 14) {
              px[i] = 0;
              px[i + 1] = 0;
              px[i + 2] = 0;
              px[i + 3] = 0;
            } else if (maxC < 44) {
              const t = (maxC - 14) / 30;
              px[i] = Math.round(px[i] * t);
              px[i + 1] = Math.round(px[i + 1] * t);
              px[i + 2] = Math.round(px[i + 2] * t);
              px[i + 3] = Math.round(px[i + 3] * t);
            }
          }
          g.putImageData(data, 0, 0);
        } catch {
          // Safe fallback if canvas tainting occurs
        }
      }
      cachedDragonHeadCanvas = c;
      dragonHeadImgLoading = false;
      resolve(c);
    };
    img.onerror = () => {
      dragonHeadImgLoading = false;
      resolve(null);
    };
    img.src = DRAGON_HEAD_SPRITE_URL;
  });
  return dragonHeadLoadPromise;
}

function getDragonHeadSprite(): HTMLCanvasElement | null {
  if (!cachedDragonHeadCanvas && !dragonHeadImgLoading) {
    void preloadDragonHeadSprite();
  }
  return cachedDragonHeadCanvas;
}

// ============================================================================
// Uploaded Fire Dragon Body Segment Sprite Cache (auto black-bg strip + crop)
// ============================================================================

let dragonBodyImgLoading = false;
let cachedDragonBodyCanvas: HTMLCanvasElement | null = null;
let dragonBodyLoadPromise: Promise<HTMLCanvasElement | null> | null = null;

/**
 * Loads the uploaded fiery dragon scale segment PNG once, strips pure black background
 * noise, trims empty margins around the glowing flames, and caches a crisp 192px offscreen
 * sprite for smooth 'screen' compositing across 9 dragons × 20 segments at 60 FPS.
 */
export function preloadDragonBodySprite(): Promise<HTMLCanvasElement | null> {
  if (cachedDragonBodyCanvas) return Promise.resolve(cachedDragonBodyCanvas);
  if (dragonBodyLoadPromise) return dragonBodyLoadPromise;
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  dragonBodyImgLoading = true;
  dragonBodyLoadPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const workW = 256;
      const workH =
        Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * workW) || 240;
      const tmp = document.createElement('canvas');
      tmp.width = workW;
      tmp.height = workH;
      const tg = tmp.getContext('2d', { willReadFrequently: true });

      let minX = 0;
      let minY = 0;
      let maxX = workW - 1;
      let maxY = workH - 1;

      if (tg) {
        tg.drawImage(img, 0, 0, workW, workH);
        try {
          const data = tg.getImageData(0, 0, workW, workH);
          const px = data.data;
          let bx0 = workW;
          let by0 = workH;
          let bx1 = 0;
          let by1 = 0;
          for (let y = 0; y < workH; y++) {
            const rowOff = y * workW * 4;
            for (let x = 0; x < workW; x++) {
              const i = rowOff + x * 4;
              const maxC = Math.max(px[i], px[i + 1], px[i + 2]);
              if (maxC <= 14) {
                px[i] = 0;
                px[i + 1] = 0;
                px[i + 2] = 0;
                px[i + 3] = 0;
              } else if (maxC < 44) {
                const t = (maxC - 14) / 30;
                px[i] = Math.round(px[i] * t);
                px[i + 1] = Math.round(px[i + 1] * t);
                px[i + 2] = Math.round(px[i + 2] * t);
                px[i + 3] = Math.round(px[i + 3] * t);
              }
              if (px[i + 3] > 20) {
                if (x < bx0) bx0 = x;
                if (x > bx1) bx1 = x;
                if (y < by0) by0 = y;
                if (y > by1) by1 = y;
              }
            }
          }
          tg.putImageData(data, 0, 0);
          if (bx1 > bx0 && by1 > by0) {
            const padX = Math.round((bx1 - bx0) * 0.03);
            const padY = Math.round((by1 - by0) * 0.03);
            minX = Math.max(0, bx0 - padX);
            minY = Math.max(0, by0 - padY);
            maxX = Math.min(workW - 1, bx1 + padX);
            maxY = Math.min(workH - 1, by1 + padY);
          }
        } catch {
          // Safe fallback if canvas tainting occurs
        }
      }

      const cropW = Math.max(1, maxX - minX + 1);
      const cropH = Math.max(1, maxY - minY + 1);
      const maxOut = 192;
      const outScale = Math.min(1, maxOut / Math.max(cropW, cropH));
      const outW = Math.max(1, Math.round(cropW * outScale));
      const outH = Math.max(1, Math.round(cropH * outScale));

      const out = document.createElement('canvas');
      out.width = outW;
      out.height = outH;
      const og = out.getContext('2d');
      if (og) {
        og.drawImage(tmp, minX, minY, cropW, cropH, 0, 0, outW, outH);
      }

      cachedDragonBodyCanvas = out;
      dragonBodyImgLoading = false;
      resolve(out);
    };
    img.onerror = () => {
      dragonBodyImgLoading = false;
      resolve(null);
    };
    img.src = DRAGON_BODY_SEGMENT_URL;
  });
  return dragonBodyLoadPromise;
}

function getDragonBodySprite(): HTMLCanvasElement | null {
  if (!cachedDragonBodyCanvas && !dragonBodyImgLoading) {
    void preloadDragonBodySprite();
  }
  return cachedDragonBodyCanvas;
}

// ============================================================================
// Offscreen Fireball & Glowing Smoke Stamp Atlas (zero GC churn per frame)
// ============================================================================

interface DropVfxStampAtlas {
  red: HTMLCanvasElement;
  gold: HTMLCanvasElement;
  blue: HTMLCanvasElement;
  white: HTMLCanvasElement;
  fireOrb: HTMLCanvasElement;
  fireCore: HTMLCanvasElement;
  fireSmoke: HTMLCanvasElement;
  inkPuff: HTMLCanvasElement;
  goldFleck: HTMLCanvasElement;
}

let cachedStampAtlas: DropVfxStampAtlas | null = null;

function createRadialStamp(
  size: number,
  stops: [number, string][]
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (g) {
    const half = size * 0.5;
    const grad = g.createRadialGradient(half, half, 0, half, half, half);
    for (const [pos, col] of stops) {
      grad.addColorStop(pos, col);
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

function createGoldFleckStamp(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(12, 12, 0, 12, 12, 11);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.45, 'rgba(253,224,71,0.88)');
    grad.addColorStop(1, 'rgba(245,158,11,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(12, 1);
    g.lineTo(18, 12);
    g.lineTo(12, 23);
    g.lineTo(6, 12);
    g.closePath();
    g.fill();
  }
  return c;
}

function getDropVfxStamps(): DropVfxStampAtlas | null {
  if (cachedStampAtlas) return cachedStampAtlas;
  if (typeof document === 'undefined') return null;
  cachedStampAtlas = {
    red: createRadialStamp(64, [
      [0, 'rgba(255, 240, 195, 0.92)'],
      [0.32, 'rgba(239, 68, 68, 0.62)'],
      [0.68, 'rgba(185, 28, 28, 0.22)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]),
    gold: createRadialStamp(64, [
      [0, 'rgba(255, 255, 235, 0.95)'],
      [0.3, 'rgba(250, 204, 21, 0.68)'],
      [0.68, 'rgba(217, 119, 6, 0.22)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]),
    blue: createRadialStamp(64, [
      [0, 'rgba(240, 249, 255, 0.94)'],
      [0.32, 'rgba(56, 189, 248, 0.64)'],
      [0.68, 'rgba(2, 132, 199, 0.22)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]),
    white: createRadialStamp(64, [
      [0, 'rgba(255, 255, 255, 0.95)'],
      [0.38, 'rgba(226, 232, 240, 0.55)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]),
    // Golden-orange luminous fireball sphere (matches uploaded dragon head flame palette)
    fireOrb: createRadialStamp(96, [
      [0, 'rgba(255, 252, 224, 0.96)'],
      [0.24, 'rgba(253, 212, 92, 0.92)'],
      [0.52, 'rgba(249, 115, 22, 0.72)'],
      [0.78, 'rgba(194, 45, 16, 0.28)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]),
    // Hot cream-gold core fireball
    fireCore: createRadialStamp(64, [
      [0, 'rgba(255, 255, 245, 0.98)'],
      [0.36, 'rgba(254, 240, 138, 0.85)'],
      [0.72, 'rgba(245, 158, 11, 0.26)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]),
    // Glowing fiery smoke wisp trailing off the dragon's mane and body
    fireSmoke: createRadialStamp(96, [
      [0, 'rgba(251, 146, 60, 0.44)'],
      [0.38, 'rgba(220, 68, 28, 0.34)'],
      [0.7, 'rgba(120, 28, 14, 0.16)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]),
    inkPuff: createRadialStamp(64, [
      [0, 'rgba(20, 10, 8, 0.48)'],
      [0.52, 'rgba(32, 16, 12, 0.24)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]),
    goldFleck: createGoldFleckStamp(),
  };
  return cachedStampAtlas;
}

const MAX_TRAIL_NODES = 34;
const bufX = new Float32Array(MAX_TRAIL_NODES + 1);
const bufY = new Float32Array(MAX_TRAIL_NODES + 1);

const DRAGON_BODY_SEGMENTS = 20;
const BODY_SAMPLE_NODES = 64;
const bodySampleX = new Float32Array(BODY_SAMPLE_NODES + 1);
const bodySampleY = new Float32Array(BODY_SAMPLE_NODES + 1);
const bodySampleArc = new Float32Array(BODY_SAMPLE_NODES + 1);
const segX = new Float32Array(DRAGON_BODY_SEGMENTS);
const segY = new Float32Array(DRAGON_BODY_SEGMENTS);
const segAngle = new Float32Array(DRAGON_BODY_SEGMENTS);
const segSize = new Float32Array(DRAGON_BODY_SEGMENTS);

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Evaluates a dragon's exact world position at time `t` (in seconds):
 *  - During [0, roamEnd]: sweeping organic Lissajous + orbital flight across the whole map.
 *  - During [roamEnd, duration]: smooth accelerating spiral dive converging directly onto (targetX, targetY).
 */
function sampleDragonWorldPos(
  ev: DropConvergeEvent,
  s: DropDragonStream,
  t: number,
  centerX: number,
  centerY: number,
  spanScaleX: number,
  spanScaleY: number
): { x: number; y: number } {
  const roamEnd = ev.duration * ev.roamFraction;
  const clampedT = Math.max(-2.0, Math.min(ev.duration, t));

  // Analytical roaming trajectory around the map center
  const theta = s.edgeAngle + clampedT * s.orbitSpeed;
  const rx = s.orbitRx * spanScaleX;
  const ry = s.orbitRy * spanScaleY;
  // Subtle breathing wave in radius so dragons crisscross between outer edges and inner arena
  const radialWave = 0.84 + 0.28 * Math.sin(clampedT * 0.92 + s.phaseOffset);
  const roamX =
    centerX +
    Math.cos(theta * s.freqX) * rx * radialWave +
    Math.sin(theta * 1.9 + s.phaseOffset) * 110 * spanScaleX;
  const roamY =
    centerY +
    Math.sin(theta * s.freqY) * ry * radialWave +
    Math.cos(theta * 1.7 - s.phaseOffset) * 78 * spanScaleY;

  if (clampedT <= roamEnd) {
    return { x: roamX, y: roamY };
  }

  // Smooth spiral convergence dive straight into the dropped Martial Manual
  const diveSpan = Math.max(0.25, ev.duration - roamEnd);
  const d = Math.max(0, Math.min(1, (clampedT - roamEnd) / diveSpan));
  const pull = Math.pow(d, 1.85);
  const dx = roamX - ev.targetX;
  const dy = roamY - ev.targetY;
  const swirlAngle = s.curlFactor * Math.PI * 1.15 * Math.pow(d, 1.25) * (1 - d * 0.28);
  const cs = Math.cos(swirlAngle);
  const sn = Math.sin(swirlAngle);
  const rotDx = dx * cs - dy * sn;
  const rotDy = dx * sn + dy * cs;
  const scaleLeft = 1 - pull;

  return {
    x: ev.targetX + rotDx * scaleLeft,
    y: ev.targetY + rotDy * scaleLeft,
  };
}

function drawInkVortexCircle(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  progress: number,
  diveProgress: number,
  pillarColor: string,
  elapsed: number,
  scaleBoost: number,
  stamps: DropVfxStampAtlas | null
) {
  ctx.save();
  ctx.translate(tx, ty + 4);
  ctx.scale(1, 0.48);

  const energy = 0.28 + 0.72 * Math.max(progress * 0.45, diveProgress);

  // Soft warm shadow base
  ctx.fillStyle = `rgba(12, 7, 8, ${(0.35 + energy * 0.28).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, (125 + diveProgress * 85) * scaleBoost, 0, Math.PI * 2);
  ctx.fill();

  // Radiant golden fire pool growing as the 9 dragons converge
  if (stamps) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.24 + energy * 0.56;
    const poolSize = (180 + diveProgress * 195) * scaleBoost;
    ctx.drawImage(stamps.fireOrb, -poolSize * 0.5, -poolSize * 0.5, poolSize, poolSize);
    ctx.restore();
  }

  // Outer rotating glowing ring
  const outerR = (135 - diveProgress * 46 + Math.sin(elapsed * 2.5) * 6) * scaleBoost;
  ctx.save();
  ctx.rotate(elapsed * (0.9 + diveProgress * 2.6));
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a0 = i * (Math.PI * 0.5) + 0.12;
    ctx.strokeStyle = pillarColor;
    ctx.globalAlpha = 0.36 + energy * 0.52;
    ctx.lineWidth = 4.2 + diveProgress * 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, a0, a0 + 1.12);
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.globalAlpha = 0.32 + energy * 0.55;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, outerR + 12, a0 + 0.2, a0 + 0.96);
    ctx.stroke();
  }
  ctx.restore();

  // Counter-rotating inner golden seal
  const innerR = (78 - diveProgress * 28) * scaleBoost;
  ctx.save();
  ctx.rotate(-elapsed * (1.8 + diveProgress * 3.2));
  ctx.strokeStyle = '#fde68a';
  ctx.globalAlpha = 0.45 + energy * 0.48;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawFireDragonHeadSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement | null,
  _s: DropDragonStream,
  headX: number,
  headY: number,
  headAngle: number,
  headScale: number,
  fadeAlpha: number,
  additiveAtten: number,
  stamps: DropVfxStampAtlas | null
) {
  // Position warm glow softly behind the NECK (not over the eyes) so the head scales stay vivid
  if (stamps) {
    const neckX = headX - Math.cos(headAngle) * (28 * headScale);
    const neckY = headY - Math.sin(headAngle) * (28 * headScale);
    const auraSize = 104 * headScale;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fadeAlpha * 0.28 * additiveAtten;
    ctx.drawImage(stamps.fireSmoke, neckX - auraSize * 0.5, neckY - auraSize * 0.5, auraSize, auraSize);
    ctx.restore();
  }

  if (sprite) {
    // Draw uploaded fire dragon head PNG using 'screen' blend mode (100% black transparent, crisp detail)
    const spriteW = 168 * headScale;
    const spriteH = spriteW * (sprite.height / Math.max(1, sprite.width));

    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(headAngle);

    // Primary screen pass preserves rich golden-white scales, amber antlers & fiery crimson eyes
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(1, fadeAlpha * 0.96);
    // Align neck base / flame mane (~0.62w, 0.50h) directly onto spine front so body merges seamlessly
    ctx.drawImage(sprite, -spriteW * 0.62, -spriteH * 0.5, spriteW, spriteH);

    // Very subtle warm glint to keep heads incandescent without washing out scale detail
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fadeAlpha * 0.1 * additiveAtten;
    ctx.drawImage(sprite, -spriteW * 0.62, -spriteH * 0.5, spriteW, spriteH);

    ctx.restore();
    return;
  }

  // Lightweight fallback while the sprite image finishes loading on first millisecond
  if (stamps) {
    const fs = 88 * headScale;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fadeAlpha * 0.9;
    ctx.drawImage(stamps.fireCore, headX - fs * 0.5, headY - fs * 0.5, fs, fs);
    ctx.restore();
  }
}

/**
 * Shared zero-allocation renderer for the original multi-segment undulating fire dragon
 * (uploaded dragon head sprite + scaled fire dragon body chain / glowing fireball fallback).
 * Reused across drop-converge cinematics, VfxEffectPool (Giáng Long / Kháng Long Hữu Hối),
 * and Keyword VFX projectiles/areas so mobile FPS stays silky smooth.
 */
export function drawSegmentedFireDragon2D(
  ctx: CanvasRenderingContext2D,
  headX: number,
  headY: number,
  headAngle: number,
  scale: number,
  elapsed: number,
  fadeAlpha = 1,
  phaseOffset = 0,
  segmentCount = 16,
  lengthScale = 1,
  additiveAtten = 1
) {
  if (fadeAlpha <= 0.02) return;
  const clampedFade = Math.max(0, Math.min(1, fadeAlpha));
  const count = Math.max(6, Math.min(DRAGON_BODY_SEGMENTS, segmentCount));

  const stamps = getDropVfxStamps();
  const headSprite = getDragonHeadSprite();
  const bodySprite = getDragonBodySprite();

  const headSpriteW = 168 * scale;
  const headSpriteH = headSprite
    ? headSpriteW * (headSprite.height / Math.max(1, headSprite.width))
    : 108 * scale;

  const cos = Math.cos(headAngle);
  const sin = Math.sin(headAngle);
  const nx = -sin;
  const ny = cos;

  // Populate undulating serpentine segment positions behind the head (zero allocations)
  const firstSegSize = headSpriteH * 0.8;
  let backDist = 28 * scale;
  for (let idx = 0; idx < count; idx++) {
    const t = idx / Math.max(1, count - 1);
    const curSize = firstSegSize * (1 - 0.8 * Math.pow(t, 0.9));
    segSize[idx] = curSize;
    if (idx > 0) {
      const avgSize = (segSize[idx - 1] + curSize) * 0.5;
      backDist += avgSize * 0.5 * lengthScale;
    }
    const waveAmp = (10 + t * 24) * scale;
    const sway = Math.sin(elapsed * 14 - t * 6.4 + phaseOffset) * waveAmp;
    segX[idx] = headX - cos * backDist + nx * sway;
    segY[idx] = headY - sin * backDist + ny * sway;

    if (idx === 0) {
      segAngle[0] = headAngle;
    } else {
      const dtx = segX[idx - 1] - segX[idx];
      const dty = segY[idx - 1] - segY[idx];
      segAngle[idx] = dtx * dtx + dty * dty > 0.01 ? Math.atan2(dty, dtx) : segAngle[idx - 1];
    }
  }

  // Layer 1: Dark-warm smoke undertone beneath the body so fire pops richly against any floor
  if (stamps) {
    ctx.save();
    ctx.globalAlpha = clampedFade * 0.3;
    for (let idx = count - 1; idx >= 0; idx -= 2) {
      const t = idx / Math.max(1, count - 1);
      const size = segSize[idx] * (1.24 - t * 0.25);
      ctx.drawImage(stamps.inkPuff, segX[idx] - size * 0.5, segY[idx] - size * 0.5, size, size);
    }
    ctx.restore();
  }

  // Layer 2: Soft billowing fiery smoke wake + fallback fireball spine OR subtle under-glow
  if (stamps) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let idx = count - 1; idx >= 1; idx -= 2) {
      const frac = idx / Math.max(1, count - 1);
      const flicker = 0.92 + 0.14 * Math.sin(elapsed * 12 + idx * 1.4 + phaseOffset);
      const smokeSize = segSize[idx] * 1.48 * flicker;
      ctx.globalAlpha =
        clampedFade * (1 - frac * 0.72) * (bodySprite ? 0.12 : 0.4) * additiveAtten;
      ctx.drawImage(
        stamps.fireSmoke,
        segX[idx] - smokeSize * 0.5,
        segY[idx] - smokeSize * 0.5,
        smokeSize,
        smokeSize
      );
    }

    if (!bodySprite) {
      // Exact glowing fireball-orb + white-hot core spine fallback while body sprite loads
      for (let idx = count - 1; idx >= 0; idx--) {
        const frac = idx / Math.max(1, count - 1);
        const pulse = 0.95 + 0.09 * Math.sin(elapsed * 15 - idx * 0.7 + phaseOffset);
        const orbSize = (94 * Math.pow(1 - frac, 0.88) + 10) * scale * pulse;
        ctx.globalAlpha = clampedFade * (1 - frac * 0.68) * 0.52 * additiveAtten;
        ctx.drawImage(
          stamps.fireOrb,
          segX[idx] - orbSize * 0.5,
          segY[idx] - orbSize * 0.5,
          orbSize,
          orbSize
        );
        if (idx % 2 === 0 && frac < 0.75) {
          const coreSize = orbSize * 0.52;
          ctx.globalAlpha = clampedFade * (1 - frac * 0.86) * 0.42 * additiveAtten;
          ctx.drawImage(
            stamps.fireCore,
            segX[idx] - coreSize * 0.5,
            segY[idx] - coreSize * 0.5,
            coreSize,
            coreSize
          );
        }
      }
    } else {
      for (let idx = count - 1; idx >= 0; idx -= 2) {
        const frac = idx / Math.max(1, count - 1);
        const underSize = segSize[idx] * 1.16;
        ctx.globalAlpha = clampedFade * (1 - frac * 0.65) * 0.09 * additiveAtten;
        ctx.drawImage(
          stamps.fireOrb,
          segX[idx] - underSize * 0.5,
          segY[idx] - underSize * 0.5,
          underSize,
          underSize
        );
      }
    }

    ctx.restore();
  }

  // Layer 2c: Scaled fire dragon body segments (tail -> neck)
  if (bodySprite) {
    const aspectH = bodySprite.height / Math.max(1, bodySprite.width);
    ctx.save();
    for (let idx = count - 1; idx >= 0; idx--) {
      const frac = idx / Math.max(1, count - 1);
      const breathe = 0.96 + 0.05 * Math.sin(elapsed * 13 - idx * 0.65 + phaseOffset);
      const drawW = segSize[idx] * breathe;
      const drawH = drawW * aspectH;
      const waveRot = segAngle[idx] + Math.sin(elapsed * 9.5 - idx * 0.55 + phaseOffset) * 0.08;

      ctx.save();
      ctx.translate(segX[idx], segY[idx]);
      ctx.rotate(waveRot);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(1, clampedFade * (0.86 - frac * 0.1));
      ctx.drawImage(bodySprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    }
    ctx.restore();
  }

  // Layer 2d: Golden ember flecks peeling off along the fiery wake
  if (stamps) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let idx = 2; idx < count; idx += 3) {
      const frac = idx / Math.max(1, count - 1);
      const jitter = Math.sin(elapsed * 9 + idx * 2.3 + phaseOffset) * (24 * scale);
      const fx = segX[idx] + jitter;
      const fy = segY[idx] + Math.cos(elapsed * 7.5 + idx * 1.9 + phaseOffset) * (18 * scale);
      const fs = (15 + (idx % 3) * 4) * scale * (1 - frac * 0.55);
      ctx.globalAlpha = clampedFade * 0.72 * additiveAtten;
      ctx.drawImage(stamps.goldFleck, fx - fs * 0.5, fy - fs * 0.5, fs, fs);
    }
    ctx.restore();
  }

  // Layer 3: Uploaded Fire Dragon Head Sprite (neck-aligned so body merges seamlessly)
  drawFireDragonHeadSprite(
    ctx,
    headSprite,
    null as unknown as DropDragonStream,
    headX,
    headY,
    headAngle,
    scale,
    clampedFade,
    additiveAtten,
    stamps
  );
}

export function drawDropConvergeDragons(
  ctx: CanvasRenderingContext2D,
  effects: DropConvergeEvent[],
  viewLeft: number,
  viewTop: number,
  viewRight: number,
  viewBottom: number,
  elapsed = 0,
  anchorX?: number,
  anchorY?: number
) {
  if (effects.length === 0) return;

  const vw = Math.max(480, viewRight - viewLeft);
  const vh = Math.max(320, viewBottom - viewTop);
  const stamps = getDropVfxStamps();
  const headSprite = getDragonHeadSprite();
  const bodySprite = getDragonBodySprite();

  // Adaptive trail density based on active dragon count to stay silky at 9+ giant dragons
  let totalDragons = 0;
  for (const ev of effects) {
    totalDragons += ev.streams.length;
  }
  const trailNodes =
    totalDragons >= 10 ? 18 : totalDragons >= 7 ? 22 : totalDragons >= 4 ? 26 : 30;
  // Balanced glow attenuation so 9 giant golden-orange dragons never clip to solid white
  const additiveAtten = Math.max(0.46, 1.0 - Math.max(0, totalDragons - 3) * 0.056);

  for (const ev of effects) {
    // Capture panoramic viewport span once so roaming orbit matches screen size comfortably
    if (!ev.viewSpanW || !ev.viewSpanH) {
      ev.viewSpanW = Math.max(1150, vw);
      ev.viewSpanH = Math.max(680, vh);
    }
    const spanScaleX = Math.max(0.75, Math.min(1.38, ev.viewSpanW / 1450));
    const spanScaleY = Math.max(0.75, Math.min(1.38, ev.viewSpanH / 860));

    // Smoothly track the anchor (player position) while roaming, blending into targetX/Y on dive
    const roamEnd = ev.duration * ev.roamFraction;
    const globalProgress = Math.max(0, Math.min(1, ev.elapsed / Math.max(0.01, ev.duration)));
    const diveProgress =
      ev.elapsed <= roamEnd
        ? 0
        : smoothstep((ev.elapsed - roamEnd) / Math.max(0.25, ev.duration - roamEnd));

    const goalAnchorX = anchorX !== undefined ? anchorX * 0.72 + ev.targetX * 0.28 : ev.targetX;
    const goalAnchorY = anchorY !== undefined ? anchorY * 0.72 + ev.targetY * 0.28 : ev.targetY;
    if (ev.anchorX === undefined || ev.anchorY === undefined) {
      ev.anchorX = goalAnchorX;
      ev.anchorY = goalAnchorY;
    } else {
      ev.anchorX += (goalAnchorX - ev.anchorX) * 0.08;
      ev.anchorY += (goalAnchorY - ev.anchorY) * 0.08;
    }
    const centerX = ev.anchorX * (1 - diveProgress) + ev.targetX * diveProgress;
    const centerY = ev.anchorY * (1 - diveProgress) + ev.targetY * diveProgress;

    // Layer 0: Glowing ritual fire circle around the dropped Martial Manual
    drawInkVortexCircle(
      ctx,
      ev.targetX,
      ev.targetY,
      globalProgress,
      diveProgress,
      ev.pillarColor,
      elapsed,
      ev.streams.length >= 7 ? 1.24 : 1.0,
      stamps
    );

    // Draw each of the giant fire dragons
    for (let i = 0; i < ev.streams.length; i++) {
      const s = ev.streams[i];
      const localElapsed = ev.elapsed - s.delay * ev.duration;
      if (localElapsed < 0) continue;

      // Soft entrance & final impact absorption fade
      const fadeIn = Math.min(1, localElapsed / 0.55);
      const fadeOut =
        globalProgress > 0.94 ? Math.max(0.18, (1 - globalProgress) / 0.06) : 1;
      const fadeAlpha = fadeIn * fadeOut;

      // Compute head position and sinuous trailing fireball spine
      const stepDt = s.tailSeconds / trailNodes;
      for (let k = 0; k <= trailNodes; k++) {
        const pt = sampleDragonWorldPos(
          ev,
          s,
          ev.elapsed - k * stepDt,
          centerX,
          centerY,
          spanScaleX,
          spanScaleY
        );
        // Subtle organic sinusoidal slither that widens gradually toward the tail
        if (k > 0) {
          const frac = k / trailNodes;
          const slither =
            Math.sin(elapsed * 8.5 - k * 0.55 + s.phaseOffset) *
            (18 * s.scale * Math.sin(frac * Math.PI));
          const prevX = bufX[k - 1];
          const prevY = bufY[k - 1];
          const tx = pt.x - prevX;
          const ty = pt.y - prevY;
          const len = Math.hypot(tx, ty) || 1;
          bufX[k] = pt.x + (-ty / len) * slither;
          bufY[k] = pt.y + (tx / len) * slither;
        } else {
          bufX[0] = pt.x;
          bufY[0] = pt.y;
        }
      }

      // Compute exact forward flight tangent so the dragon head image faces where it flies
      const ahead = sampleDragonWorldPos(
        ev,
        s,
        Math.min(ev.duration, ev.elapsed + 0.03),
        centerX,
        centerY,
        spanScaleX,
        spanScaleY
      );
      const hdx = ahead.x - bufX[0];
      const hdy = ahead.y - bufY[0];
      const headAngle =
        hdx * hdx + hdy * hdy > 0.01
          ? Math.atan2(hdy, hdx)
          : Math.atan2(bufY[0] - bufY[1], bufX[0] - bufX[1]);

      // Sample dense undulating spine for arc-length placement of 20 scaled fire dragon segments
      const headSpriteH = headSprite
        ? 168 * s.scale * (headSprite.height / Math.max(1, headSprite.width))
        : 112 * s.scale;
      const bodyTailSeconds = Math.max(s.tailSeconds * 2.15, 2.05);
      const bodySampleDt = bodyTailSeconds / BODY_SAMPLE_NODES;
      bodySampleArc[0] = 0;
      for (let k = 0; k <= BODY_SAMPLE_NODES; k++) {
        const pt = sampleDragonWorldPos(
          ev,
          s,
          ev.elapsed - k * bodySampleDt,
          centerX,
          centerY,
          spanScaleX,
          spanScaleY
        );
        if (k > 0) {
          const frac = k / BODY_SAMPLE_NODES;
          // Smooth undulating serpentine wave fading gracefully at neck & tail tip
          const slither =
            Math.sin(elapsed * 8.2 - frac * 11.5 + s.phaseOffset) *
            (20 * s.scale * Math.sin(frac * Math.PI));
          const prevX = bodySampleX[k - 1];
          const prevY = bodySampleY[k - 1];
          const tx = pt.x - prevX;
          const ty = pt.y - prevY;
          const segLen = Math.hypot(tx, ty) || 1;
          bodySampleX[k] = pt.x + (-ty / segLen) * slither;
          bodySampleY[k] = pt.y + (tx / segLen) * slither;
          const dx = bodySampleX[k] - prevX;
          const dy = bodySampleY[k] - prevY;
          bodySampleArc[k] = bodySampleArc[k - 1] + Math.hypot(dx, dy);
        } else {
          bodySampleX[0] = pt.x;
          bodySampleY[0] = pt.y;
        }
      }

      // Compute positions & sizes of the 20 tightly overlapping segments (first ≈ 80% of head size, tapering smoothly to pointed tail)
      const firstSegSize = headSpriteH * 0.8;
      const maxAvailArc = bodySampleArc[BODY_SAMPLE_NODES];
      let targetArc = 28 * s.scale; // First segment tucks cleanly behind the golden dragon head neck
      let cursor = 0;
      for (let idx = 0; idx < DRAGON_BODY_SEGMENTS; idx++) {
        const t = idx / (DRAGON_BODY_SEGMENTS - 1);
        const curSize = firstSegSize * (1 - 0.8 * Math.pow(t, 0.9));
        segSize[idx] = curSize;
        if (idx > 0) {
          const avgSize = (segSize[idx - 1] + curSize) * 0.5;
          targetArc += avgSize * 0.5;
        }

        if (targetArc <= maxAvailArc) {
          while (cursor < BODY_SAMPLE_NODES - 1 && bodySampleArc[cursor + 1] < targetArc) {
            cursor++;
          }
          const a0 = bodySampleArc[cursor];
          const a1 = bodySampleArc[cursor + 1];
          const f = a1 > a0 ? (targetArc - a0) / (a1 - a0) : 0;
          segX[idx] = bodySampleX[cursor] + (bodySampleX[cursor + 1] - bodySampleX[cursor]) * f;
          segY[idx] = bodySampleY[cursor] + (bodySampleY[cursor + 1] - bodySampleY[cursor]) * f;
        } else {
          // Extrapolate smoothly past end of sampled curve if a turn shrinks available length
          const extra = targetArc - maxAvailArc;
          const tailDx = bodySampleX[BODY_SAMPLE_NODES] - bodySampleX[BODY_SAMPLE_NODES - 1];
          const tailDy = bodySampleY[BODY_SAMPLE_NODES] - bodySampleY[BODY_SAMPLE_NODES - 1];
          const tLen = Math.hypot(tailDx, tailDy) || 1;
          segX[idx] = bodySampleX[BODY_SAMPLE_NODES] + (tailDx / tLen) * extra;
          segY[idx] = bodySampleY[BODY_SAMPLE_NODES] + (tailDy / tLen) * extra;
        }

        if (idx === 0) {
          segAngle[0] = headAngle;
        } else {
          const dtx = segX[idx - 1] - segX[idx];
          const dty = segY[idx - 1] - segY[idx];
          segAngle[idx] = dtx * dtx + dty * dty > 0.01 ? Math.atan2(dty, dtx) : segAngle[idx - 1];
        }
      }

      // Layer 1: Dark-warm smoke undertone beneath the body so fire pops richly against any floor
      if (stamps) {
        ctx.save();
        ctx.globalAlpha = fadeAlpha * 0.34;
        for (let idx = DRAGON_BODY_SEGMENTS - 1; idx >= 0; idx -= 2) {
          const t = idx / (DRAGON_BODY_SEGMENTS - 1);
          const size = segSize[idx] * (1.28 - t * 0.25);
          ctx.drawImage(stamps.inkPuff, segX[idx] - size * 0.5, segY[idx] - size * 0.5, size, size);
        }
        ctx.restore();
      }

      // Layer 2: Soft billowing fiery smoke wake + 20-segment scaled fire dragon body (or glowing fallback)
      if (stamps) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 2a. Soft billowing glowing fiery smoke trail tapering naturally to the tail tip
        for (let idx = DRAGON_BODY_SEGMENTS - 1; idx >= 1; idx -= 2) {
          const frac = idx / (DRAGON_BODY_SEGMENTS - 1);
          const flicker = 0.92 + 0.14 * Math.sin(elapsed * 12 + idx * 1.4 + s.phaseOffset);
          const smokeSize = segSize[idx] * 1.52 * flicker;
          ctx.globalAlpha = fadeAlpha * (1 - frac * 0.72) * (bodySprite ? 0.12 : 0.42) * additiveAtten;
          ctx.drawImage(
            stamps.fireSmoke,
            segX[idx] - smokeSize * 0.5,
            segY[idx] - smokeSize * 0.5,
            smokeSize,
            smokeSize
          );
        }

        if (!bodySprite) {
          // Temporary fallback glow trail while body sprite finishes loading on first millisecond
          for (let k = trailNodes; k >= 0; k--) {
            const frac = k / trailNodes;
            const pulse = 0.95 + 0.09 * Math.sin(elapsed * 15 - k * 0.7 + s.phaseOffset);
            const orbSize = (94 * Math.pow(1 - frac, 0.88) + 10) * s.scale * pulse;
            const orbAlpha = fadeAlpha * (1 - frac * 0.68) * 0.52 * additiveAtten;
            ctx.globalAlpha = orbAlpha;
            ctx.drawImage(
              stamps.fireOrb,
              bufX[k] - orbSize * 0.5,
              bufY[k] - orbSize * 0.5,
              orbSize,
              orbSize
            );
            if (k % 2 === 0 && frac < 0.72) {
              const coreSize = orbSize * 0.52;
              ctx.globalAlpha = fadeAlpha * (1 - frac * 0.88) * 0.4 * additiveAtten;
              ctx.drawImage(
                stamps.fireCore,
                bufX[k] - coreSize * 0.5,
                bufY[k] - coreSize * 0.5,
                coreSize,
                coreSize
              );
            }
          }
        } else {
          // Subtle warm under-glow beneath scaled segments so the dragon spine glows continuously
          for (let idx = DRAGON_BODY_SEGMENTS - 1; idx >= 0; idx -= 2) {
            const frac = idx / (DRAGON_BODY_SEGMENTS - 1);
            const underSize = segSize[idx] * 1.18;
            ctx.globalAlpha = fadeAlpha * (1 - frac * 0.65) * 0.08 * additiveAtten;
            ctx.drawImage(
              stamps.fireOrb,
              segX[idx] - underSize * 0.5,
              segY[idx] - underSize * 0.5,
              underSize,
              underSize
            );
          }
        }

        ctx.restore();
      }

      // Layer 2c: 20-segment undulating scaled fire dragon body chain (tail -> neck, 'screen' blend)
      if (bodySprite) {
        const aspectH = bodySprite.height / Math.max(1, bodySprite.width);
        ctx.save();
        for (let idx = DRAGON_BODY_SEGMENTS - 1; idx >= 0; idx--) {
          const frac = idx / (DRAGON_BODY_SEGMENTS - 1);
          const breathe = 0.96 + 0.05 * Math.sin(elapsed * 13 - idx * 0.65 + s.phaseOffset);
          const drawW = segSize[idx] * breathe;
          const drawH = drawW * aspectH;
          const waveRot =
            segAngle[idx] + Math.sin(elapsed * 9.5 - idx * 0.55 + s.phaseOffset) * 0.08;

          ctx.save();
          ctx.translate(segX[idx], segY[idx]);
          ctx.rotate(waveRot);

          // Normal blending (0.75-0.85 opacity) so each fiery scale layer stays crisp with zero white glare
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = Math.min(1, fadeAlpha * (0.85 - frac * 0.1));
          ctx.drawImage(bodySprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);

          ctx.restore();
        }
        ctx.restore();
      }

      // Layer 2d: Drifting golden ember sparks peeling off along the fiery wake
      if (stamps) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let idx = 2; idx < DRAGON_BODY_SEGMENTS; idx += 3) {
          const frac = idx / (DRAGON_BODY_SEGMENTS - 1);
          const jitter = Math.sin(elapsed * 9 + idx * 2.3 + s.phaseOffset) * (28 * s.scale);
          const fx = segX[idx] + jitter;
          const fy = segY[idx] + Math.cos(elapsed * 7.5 + idx * 1.9 + s.phaseOffset) * (20 * s.scale);
          const fs = (15 + (idx % 3) * 4) * s.scale * (1 - frac * 0.55);
          ctx.globalAlpha = fadeAlpha * 0.72 * additiveAtten;
          ctx.drawImage(stamps.goldFleck, fx - fs * 0.5, fy - fs * 0.5, fs, fs);
        }
        ctx.restore();
      }

      // Layer 3: Uploaded Fire Dragon Head Sprite (screen blend, auto transparent black, rotated to flight)
      drawFireDragonHeadSprite(
        ctx,
        headSprite,
        s,
        bufX[0],
        bufY[0],
        headAngle,
        s.scale,
        fadeAlpha,
        additiveAtten,
        stamps
      );
    }

    // Converging fiery shockwave ring right as all 9 dragons strike the dropped item
    if (globalProgress > 0.86) {
      const impT = (globalProgress - 0.86) / 0.14;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6 * (1 - impT * 0.45);
      ctx.globalAlpha = impT * 0.88;
      ctx.beginPath();
      ctx.ellipse(ev.targetX, ev.targetY + 4, 34 + impT * 145, 16 + impT * 68, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function drawDropCinematicVignette(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  intensity: number
) {
  if (intensity <= 0.01) return;
  const grad = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.5,
    Math.min(viewW, viewH) * 0.28,
    viewW * 0.5,
    viewH * 0.5,
    Math.max(viewW, viewH) * 0.74
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.68, `rgba(14, 9, 12, ${(intensity * 0.28).toFixed(3)})`);
  grad.addColorStop(1, `rgba(8, 5, 8, ${(intensity * 0.62).toFixed(3)})`);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.restore();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) {
    return `rgba(250, 204, 21, ${alpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
