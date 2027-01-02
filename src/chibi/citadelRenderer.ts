import {
  drawAnimeLongShadow,
  drawAnimeStaircase25D,
  drawAnimeStoneBlock25D,
  drawSoftBorderMossPuffs,
  getAnimeTextureVersion,
  getAnimeTilePattern,
} from './animeTextures.ts';
import {
  FARM_GATE_CITADEL_X,
  FARM_GATE_HALF_W,
} from './farmRenderer.ts';
import {
  drawSmithyGateArch2D,
  SMITHY_GATE_CITADEL_X,
  SMITHY_GATE_CITADEL_Y,
  SMITHY_GATE_HALF_W,
} from './smithyRenderer.ts';
import { requestQueuedImage } from './assetLoader.ts';
import type { GraveProp } from './types.ts';

// World dimensions: Graveyard expanded ~3x area (2800×1720 = 4.82M vs old 1600×1000 = 1.6M)
export const GRAVEYARD_W = 2800;
export const GRAVEYARD_H = 1720;
export const CITADEL_W = 1600;
export const CITADEL_H = 1000;

export const GATE_HALF_H = 74;
export const GRAVEYARD_GATE_Y = GRAVEYARD_H / 2; // 860
export const CITADEL_GATE_Y = CITADEL_H / 2; // 500

// Blacksmith Shop (Cửa Hàng Thợ Rèn) — top-right corner of Citadel, clear of Goddess Statue (760, 500)
export const BLACKSMITH_X = 1265;
export const BLACKSMITH_Y = 195;
export const BLACKSMITH_HALF_W = 122;
export const BLACKSMITH_HALF_H = 62;
export const BLACKSMITH_DOOR_X = 1265;
export const BLACKSMITH_DOOR_Y = 296;
export const BLACKSMITH_TRIGGER_RADIUS = 56;
export const BLACKSMITH_EXIT_RESET_RADIUS = 86;

export const GODDESS_STATUE_X = 760;
export const GODDESS_STATUE_Y = 500;
export const GODDESS_STATUE_RADIUS = 90;

// Rustic courtyard props inside the safe wooden Citadel
export const CITADEL_PROPS: GraveProp[] = [
  // Central Goddess Statue of Restoration (Bức tượng Nữ Thần Hồi Phục)
  { id: 501, kind: 'crypt', x: 760, y: 500, radius: 34, scale: 1.0, variant: 0 },
  // Wooden barrels & supply crates along perimeter (plenty of walking room)
  { id: 502, kind: 'boulder', x: 375, y: 210, radius: 26, scale: 1.0, variant: 0 },
  { id: 503, kind: 'boulder', x: 435, y: 195, radius: 22, scale: 0.92, variant: 1 },
  { id: 504, kind: 'tombstone', x: 380, y: 815, radius: 24, scale: 1.0, variant: 0 },
  { id: 505, kind: 'boulder', x: 1442, y: 238, radius: 24, scale: 0.95, variant: 1 },
  { id: 506, kind: 'boulder', x: 1190, y: 775, radius: 26, scale: 1.0, variant: 0 },
  { id: 507, kind: 'tombstone', x: 540, y: 215, radius: 24, scale: 1.0, variant: 1 },
  { id: 508, kind: 'tombstone', x: 540, y: 785, radius: 24, scale: 1.0, variant: 1 },
  { id: 509, kind: 'dead_tree', x: 960, y: 245, radius: 20, scale: 1.0, variant: 0 },
  { id: 510, kind: 'dead_tree', x: 960, y: 755, radius: 20, scale: 1.0, variant: 0 },
];

let cachedCitadelBackdrop: HTMLCanvasElement | null = null;
let cachedCitadelTexVer = -1;

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawWoodenLogWall(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number
) {
  const isHoriz = Math.abs(x2 - x1) > Math.abs(y2 - y1);
  ctx.save();
  if (isHoriz) {
    const startX = Math.min(x1, x2);
    const len = Math.abs(x2 - x1);
    const yTop = y1 - thickness / 2;
    drawAnimeStoneBlock25D(ctx, startX, yTop, len, thickness * 0.72, 16, {
      topColor: '#c9c1b0',
      topHighlight: '#ece5d6',
      frontColor: '#918778',
      frontDark: '#63594b',
      outline: '#3b3026',
      mortar: 'rgba(60, 48, 36, 0.38)',
      mossColor: '#6b9044',
      mossChance: 0.65,
      seed: Math.round(startX + y1),
      shadowColor: 'rgba(34, 24, 14, 0.32)',
      shadowDx: 0,
      shadowDy: 10,
      warmRim: 'rgba(255, 248, 220, 0.5)',
    });
    // Timber battlement handrail trim running across sunlit stone wall
    ctx.fillStyle = '#8b5e3c';
    ctx.strokeStyle = '#3c2516';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(startX + 4, y1 - 8, Math.max(4, len - 8), 7, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 232, 190, 0.35)';
    ctx.fillRect(startX + 6, y1 - 7, Math.max(2, len - 12), 2);
  } else {
    const startY = Math.min(y1, y2);
    const len = Math.abs(y2 - y1);
    drawAnimeStoneBlock25D(ctx, x1 - thickness / 2, startY, thickness, len, 14, {
      topColor: '#c6beae',
      topHighlight: '#e8e0cf',
      frontColor: '#8d8374',
      frontDark: '#5e5548',
      outline: '#3b3026',
      mortar: 'rgba(60, 48, 36, 0.38)',
      mossColor: '#6b9044',
      mossChance: 0.6,
      seed: Math.round(x1 + startY),
      shadowColor: 'rgba(34, 24, 14, 0.30)',
      shadowDx: 9,
      shadowDy: 6,
      warmRim: 'rgba(255, 248, 220, 0.45)',
    });
    ctx.fillStyle = '#8b5e3c';
    ctx.strokeStyle = '#3c2516';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x1 - 4, startY + 4, 8, Math.max(4, len - 8), 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function getCitadelBackdrop(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const texVer = getAnimeTextureVersion();
  if (cachedCitadelBackdrop && cachedCitadelTexVer === texVer) {
    return cachedCitadelBackdrop;
  }

  const off = document.createElement('canvas');
  off.width = CITADEL_W;
  off.height = CITADEL_H;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  const rand = seededRand(88123);

  // 1. Warm sunlit Anime meadow grass base across Citadel grounds
  const grassPat = getAnimeTilePattern(ctx, 'citadel_grass', 0.88);
  if (grassPat) {
    ctx.fillStyle = grassPat;
    ctx.fillRect(0, 0, CITADEL_W, CITADEL_H);
  } else {
    const bg = ctx.createRadialGradient(
      CITADEL_W * 0.48,
      CITADEL_H * 0.5,
      120,
      CITADEL_W * 0.5,
      CITADEL_H * 0.5,
      CITADEL_W * 0.68
    );
    bg.addColorStop(0, '#7c9f52');
    bg.addColorStop(0.6, '#658842');
    bg.addColorStop(1, '#4c6d32');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CITADEL_W, CITADEL_H);
  }

  // Warm sunlight golden wash from top-left for cohesive daylight mood
  const sunWash = ctx.createLinearGradient(0, 0, CITADEL_W, CITADEL_H);
  sunWash.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
  sunWash.addColorStop(0.55, 'rgba(255, 232, 175, 0.05)');
  sunWash.addColorStop(1, 'rgba(56, 44, 32, 0.16)');
  ctx.fillStyle = sunWash;
  ctx.fillRect(0, 0, CITADEL_W, CITADEL_H);

  // Subtle sunlit wildflower tufts & clover clusters scattered in grass
  for (let i = 0; i < 190; i++) {
    const px = 64 + rand() * (CITADEL_W - 128);
    const py = 64 + rand() * (CITADEL_H - 128);
    if (rand() > 0.72) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.75)' : 'rgba(255, 250, 240, 0.72)';
      ctx.beginPath();
      ctx.arc(px, py, 2.2 + rand() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(134, 184, 78, 0.18)' : 'rgba(52, 82, 34, 0.16)';
      ctx.beginPath();
      ctx.ellipse(px, py, 10 + rand() * 18, 6 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Central sunlit stone courtyard plaza (using seamless anime cobblestone pattern)
  const cx = 760;
  const cy = CITADEL_H / 2;
  const plazaX = cx - 260;
  const plazaY = cy - 220;
  const plazaW = 520;
  const plazaH = 440;
  const stonePat = getAnimeTilePattern(ctx, 'citadel_stone', 0.72);

  ctx.save();
  // Soft outer grass/moss transition border
  ctx.fillStyle = 'rgba(72, 102, 46, 0.36)';
  ctx.beginPath();
  ctx.roundRect(plazaX - 16, plazaY - 14, plazaW + 32, plazaH + 30, 36);
  ctx.fill();

  // Subtle 2.5D plaza elevation shadow on south/east side
  ctx.fillStyle = 'rgba(34, 26, 18, 0.28)';
  ctx.beginPath();
  ctx.roundRect(plazaX + 6, plazaY + 8, plazaW, plazaH, 28);
  ctx.fill();

  // Plaza stone base fill
  ctx.beginPath();
  ctx.roundRect(plazaX, plazaY, plazaW, plazaH, 28);
  ctx.fillStyle = stonePat ?? '#b7afa0';
  ctx.fill();

  // Warm daylight bevel glaze on plaza
  const plazaGlaze = ctx.createLinearGradient(plazaX, plazaY, plazaX + plazaW, plazaY + plazaH);
  plazaGlaze.addColorStop(0, 'rgba(255, 248, 224, 0.18)');
  plazaGlaze.addColorStop(0.5, 'rgba(235, 220, 195, 0.04)');
  plazaGlaze.addColorStop(1, 'rgba(64, 52, 38, 0.14)');
  ctx.fillStyle = plazaGlaze;
  ctx.fill();

  // Hand-inked carved stone curb border
  ctx.strokeStyle = '#4e4234';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 222, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(plazaX + 6, plazaY + 6, plazaW - 12, plazaH - 12, 24);
  ctx.stroke();

  // Decorative sunlit sandstone compass medallion around the Goddess Statue
  ctx.fillStyle = 'rgba(244, 232, 200, 0.32)';
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 134, 62, 0.48)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 200, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Soft moss tufts softening plaza-to-grass edges
  drawSoftBorderMossPuffs(ctx, plazaX + 18, plazaY, plazaX + plazaW - 18, plazaY, 'rgba(92, 134, 56, 0.62)', 38, 11);
  drawSoftBorderMossPuffs(ctx, plazaX + 18, plazaY + plazaH, plazaX + plazaW - 18, plazaY + plazaH, 'rgba(72, 112, 46, 0.64)', 38, 12);
  drawSoftBorderMossPuffs(ctx, plazaX, plazaY + 20, plazaX, plazaY + plazaH - 20, 'rgba(84, 126, 52, 0.6)', 38, 13);
  drawSoftBorderMossPuffs(ctx, plazaX + plazaW, plazaY + 20, plazaX + plazaW, plazaY + plazaH - 20, 'rgba(76, 116, 48, 0.6)', 38, 14);

  // 3. Textured cobblestone & warm cedar walkway leading from center to right exit gate
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx + 256, cy - 68, CITADEL_W - 44 - (cx + 256), 136, 8);
  ctx.fillStyle = stonePat ?? '#b2a896';
  ctx.fill();
  ctx.strokeStyle = '#4e4234';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  drawSoftBorderMossPuffs(ctx, cx + 260, cy - 68, CITADEL_W - 50, cy - 68, 'rgba(84, 126, 52, 0.58)', 36, 21);
  drawSoftBorderMossPuffs(ctx, cx + 260, cy + 68, CITADEL_W - 50, cy + 68, 'rgba(68, 108, 44, 0.62)', 36, 22);
  // Subtle sunlit stone steps at east plaza exit
  drawAnimeStaircase25D(ctx, cx + 252, cy - 58, 32, 116, 3, {
    topColor: '#d9d0be',
    riserColor: '#9c907c',
    outline: '#4a3e30',
    horizontal: true,
  });

  // Side stone walkways north & south from plaza
  for (const [sy, sh] of [
    [168, cy - 220 - 168],
    [cy + 220, CITADEL_H - 168 - (cy + 220)],
  ] as const) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 56, sy, 112, sh, 8);
    ctx.fillStyle = stonePat ?? '#afa695';
    ctx.fill();
    ctx.strokeStyle = '#4e4234';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }
  drawAnimeStaircase25D(ctx, cx - 54, cy - 228, 108, 28, 3, {
    topColor: '#d9d0be',
    riserColor: '#9c907c',
    outline: '#4a3e30',
  });
  drawAnimeStaircase25D(ctx, cx - 54, cy + 200, 108, 28, 3, {
    topColor: '#d9d0be',
    riserColor: '#9c907c',
    outline: '#4a3e30',
  });

  // West stone porch path near left Citadel wall
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(56, cy - 54, cx - 260 - 56, 108, 8);
  ctx.fillStyle = stonePat ?? '#b2a896';
  ctx.fill();
  ctx.strokeStyle = '#4e4234';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
  drawSoftBorderMossPuffs(ctx, 64, cy - 54, cx - 264, cy - 54, 'rgba(84, 126, 52, 0.56)', 36, 25);
  drawSoftBorderMossPuffs(ctx, 64, cy + 54, cx - 264, cy + 54, 'rgba(72, 110, 44, 0.6)', 36, 26);

  // Flagstone path branching north to Blacksmith Shop
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(BLACKSMITH_DOOR_X - 48, BLACKSMITH_DOOR_Y + 12, 96, cy - 68 - (BLACKSMITH_DOOR_Y + 12), 10);
  ctx.fillStyle = stonePat ?? '#aaa190';
  ctx.fill();
  ctx.strokeStyle = '#4e4234';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // Warm stone apron underneath Blacksmith Shop footprint
  ctx.save();
  ctx.fillStyle = 'rgba(34, 24, 16, 0.28)';
  ctx.beginPath();
  ctx.roundRect(BLACKSMITH_X - 144, BLACKSMITH_Y - 64, 296, 178, 14);
  ctx.fill();
  ctx.fillStyle = stonePat ?? '#8c8375';
  ctx.strokeStyle = '#42362a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(BLACKSMITH_X - 148, BLACKSMITH_Y - 72, 296, 178, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Warm earthen farm path branching bottom-left toward the Farm Gate
  ctx.save();
  ctx.strokeStyle = 'rgba(84, 118, 48, 0.45)';
  ctx.lineWidth = 92;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 240, cy + 165);
  ctx.quadraticCurveTo(330, 740, FARM_GATE_CITADEL_X, CITADEL_H - 36);
  ctx.stroke();
  ctx.strokeStyle = '#b48d5e';
  ctx.lineWidth = 72;
  ctx.stroke();
  ctx.strokeStyle = '#cfae7e';
  ctx.lineWidth = 44;
  ctx.stroke();
  ctx.restore();

  // Cobblestone forge path branching top-left toward the Thợ Rèn portal
  ctx.save();
  ctx.strokeStyle = '#5c5043';
  ctx.lineWidth = 74;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 235, cy - 160);
  ctx.quadraticCurveTo(320, 225, SMITHY_GATE_CITADEL_X, 42);
  ctx.stroke();
  ctx.strokeStyle = stonePat ?? '#9c9282';
  ctx.lineWidth = 60;
  ctx.stroke();
  ctx.restore();

  // 4. Perimeter 2.5D Anime stone fortress walls (keeping all exit openings exact)
  const wt = 34;
  drawWoodenLogWall(ctx, 22, 24, SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W, 24, wt);
  drawWoodenLogWall(
    ctx,
    SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W,
    24,
    CITADEL_W - 22,
    24,
    wt
  );
  drawWoodenLogWall(ctx, 22, CITADEL_H - 24, FARM_GATE_CITADEL_X - FARM_GATE_HALF_W, CITADEL_H - 24, wt);
  drawWoodenLogWall(
    ctx,
    FARM_GATE_CITADEL_X + FARM_GATE_HALF_W,
    CITADEL_H - 24,
    CITADEL_W - 22,
    CITADEL_H - 24,
    wt
  );
  drawWoodenLogWall(ctx, 24, 24, 24, CITADEL_GATE_Y - GATE_HALF_H, wt);
  drawWoodenLogWall(ctx, 24, CITADEL_GATE_Y + GATE_HALF_H, 24, CITADEL_H - 24, wt);
  drawWoodenLogWall(ctx, CITADEL_W - 24, 24, CITADEL_W - 24, CITADEL_GATE_Y - GATE_HALF_H, wt);
  drawWoodenLogWall(
    ctx,
    CITADEL_W - 24,
    CITADEL_GATE_Y + GATE_HALF_H,
    CITADEL_W - 24,
    CITADEL_H - 24,
    wt
  );

  // Corner 2.5D stone watchtowers
  const corners: [number, number][] = [
    [64, 64],
    [CITADEL_W - 64, 64],
    [64, CITADEL_H - 64],
    [CITADEL_W - 64, CITADEL_H - 64],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [tx, ty] = corners[i];
    drawAnimeStoneBlock25D(ctx, tx - 38, ty - 38, 76, 70, 20, {
      topColor: '#d0c8b6',
      topHighlight: '#f2ebdb',
      frontColor: '#918778',
      frontDark: '#63594b',
      outline: '#3a2e22',
      mossColor: '#6f9246',
      mossChance: 0.7,
      seed: 300 + i,
      radius: 8,
      showCrest: true,
    });
  }

  // Sunlit crimson-gold royal banners draped along the north stone wall
  const banners = [400, 760, 1120];
  for (const bx of banners) {
    ctx.fillStyle = 'rgba(28, 20, 14, 0.28)';
    ctx.beginPath();
    ctx.roundRect(bx - 13, 46, 32, 46, 4);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx - 16, 42);
    ctx.lineTo(bx + 16, 42);
    ctx.lineTo(bx + 16, 78);
    ctx.lineTo(bx, 88);
    ctx.lineTo(bx - 16, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(bx, 60, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedCitadelBackdrop = off;
  cachedCitadelTexVer = texVer;
  return off;
}

export function drawCitadelFloor2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  elapsed: number
) {
  const backdrop = getCitadelBackdrop();
  if (backdrop) {
    ctx.drawImage(backdrop, 0, 0, worldW, worldH);
  }

  // Radiant Sun-Emerald Healing Aura of the Goddess Statue at (cx = 760, cy = 500)
  const cx = 760;
  const cy = CITADEL_H / 2;
  const auraPulse = Math.sin(elapsed * 2.5) * 5;
  const auraR = 135 + auraPulse;

  // 1. Warm ambient golden sunlight + gentle emerald green glow
  const wideGlow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 240);
  wideGlow.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
  wideGlow.addColorStop(0.42, 'rgba(52, 211, 153, 0.14)');
  wideGlow.addColorStop(0.85, 'rgba(16, 185, 129, 0.05)');
  wideGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = wideGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();

  // 2. Core Healing Aura Zone (Radius ~135px)
  const coreAura = ctx.createRadialGradient(cx, cy, 12, cx, cy, auraR);
  coreAura.addColorStop(0, 'rgba(254, 240, 138, 0.38)');
  coreAura.addColorStop(0.32, 'rgba(250, 204, 21, 0.24)');
  coreAura.addColorStop(0.68, 'rgba(52, 211, 153, 0.22)');
  coreAura.addColorStop(0.92, 'rgba(16, 185, 129, 0.12)');
  coreAura.addColorStop(1, 'rgba(5, 150, 105, 0)');
  ctx.fillStyle = coreAura;
  ctx.beginPath();
  ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
  ctx.fill();

  // 3. Ornate sacred floor blessing rings
  ctx.save();
  // Outer dashed boundary ring indicating the 135px healing zone
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([9, 7]);
  ctx.lineDashOffset = -elapsed * 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 135, 0, Math.PI * 2);
  ctx.stroke();

  // Middle golden halo ring
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.stroke();

  // Inner blessing ring
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke();

  // Sacred rune points & rays around middle ring
  const numPetals = 8;
  const rotAngle = elapsed * 0.16;
  for (let p = 0; p < numPetals; p++) {
    const ang = rotAngle + (p / numPetals) * Math.PI * 2;
    const px = cx + Math.cos(ang) * 96;
    const py = cy + Math.sin(ang) * 96;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.65)';
    ctx.beginPath();
    ctx.arc(px, py, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(cx + Math.cos(ang) * 112, cy + Math.sin(ang) * 112);
    ctx.stroke();
  }

  // 4. Ambient floating green cross symbols (+) & golden sparkles rising across the aura floor
  const floatCount = 10;
  for (let i = 0; i < floatCount; i++) {
    const cycle = (elapsed * 0.32 + i * (1 / floatCount)) % 1;
    const seedAngle = i * 2.39996; // Golden ratio angle
    const rDist = 24 + ((i * 39) % 96);
    const floatX = cx + Math.cos(seedAngle) * rDist + Math.sin(elapsed * 2.2 + i) * 6;
    const floatY = cy + Math.sin(seedAngle) * (rDist * 0.72) - cycle * 62;
    const alpha = Math.sin(cycle * Math.PI) * 0.88;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (i % 2 === 0) {
      // Floating green cross symbol (+)
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(floatX - 4.5, floatY);
      ctx.lineTo(floatX + 4.5, floatY);
      ctx.moveTo(floatX, floatY - 4.5);
      ctx.lineTo(floatX, floatY + 4.5);
      ctx.stroke();
    } else {
      // Golden diamond sparkle
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(floatX, floatY - 4.5);
      ctx.lineTo(floatX + 2.8, floatY);
      ctx.lineTo(floatX, floatY + 4.5);
      ctx.lineTo(floatX - 2.8, floatY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  // Soft golden courtyard fireflies drifting calmly
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const fx = ((elapsed * 10 + i * 127) % (worldW - 160)) + 80;
    const fy = 120 + ((i * 79 + Math.sin(elapsed * 1.1 + i) * 32) % (worldH - 240));
    ctx.fillStyle = 'rgba(253, 224, 71, 0.42)';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.8 + (i % 2) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Top-left Thợ Rèn stone cave portal arch inside Citadel
  drawSmithyGateArch2D(
    ctx,
    SMITHY_GATE_CITADEL_X,
    SMITHY_GATE_CITADEL_Y + 14,
    'Thợ Rèn',
    'citadel_entry',
    0.55,
    elapsed
  );

  // Blacksmith entrance rug & warm glowing floor aura
  const forgePulse = 0.85 + Math.sin(elapsed * 3.4) * 0.15;
  const forgeGlow = ctx.createRadialGradient(
    BLACKSMITH_DOOR_X,
    BLACKSMITH_DOOR_Y - 12,
    12,
    BLACKSMITH_DOOR_X,
    BLACKSMITH_DOOR_Y - 6,
    128 * forgePulse
  );
  forgeGlow.addColorStop(0, 'rgba(245, 158, 11, 0.30)');
  forgeGlow.addColorStop(0.5, 'rgba(234, 88, 12, 0.14)');
  forgeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = forgeGlow;
  ctx.beginPath();
  ctx.arc(BLACKSMITH_DOOR_X, BLACKSMITH_DOOR_Y - 8, 128 * forgePulse, 0, Math.PI * 2);
  ctx.fill();

  // Woven crimson-gold trigger rug in front of the Blacksmith Shop
  ctx.save();
  ctx.translate(BLACKSMITH_DOOR_X, BLACKSMITH_DOOR_Y);
  // Subtle pulsing outer boundary indicating auto-open zone
  ctx.strokeStyle = `rgba(251, 191, 36, ${0.42 + Math.sin(elapsed * 3.2) * 0.22})`;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -elapsed * 14;
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 36, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rug body
  ctx.fillStyle = '#5c1a16';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-48, -22, 96, 44, 6);
  ctx.fill();
  ctx.stroke();

  // Inner gold rug border
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-41, -15, 82, 30);

  // Small anvil diamond emblem on rug
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BƯỚC VÀO', 0, 1);
  ctx.restore();
}

export function drawCitadelProp2D(
  ctx: CanvasRenderingContext2D,
  prop: GraveProp,
  elapsed: number
) {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.scale(prop.scale, prop.scale);

  // Directional sunlit contact shadow
  drawAnimeLongShadow(
    ctx,
    0,
    8,
    prop.radius * 1.18,
    prop.radius * 0.56,
    8,
    6,
    'rgba(32, 24, 14, 0.34)'
  );

  if (prop.kind === 'crypt') {
    // Anime 2D Goddess Statue of Restoration (Bức tượng Nữ Thần Hồi Phục)
    const ink = '#3b4252';
    const statueImg = requestQueuedImage('/assets/aistudio/1000013585_6e8925aa.png', 3);

    // 1. Ground contact shadow directly on plaza floor
    ctx.fillStyle = 'rgba(15, 10, 5, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 36, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Floor blessing magic circle / rune ring on ground plaza
    ctx.save();
    ctx.translate(0, 0);
    ctx.scale(1, 0.38);
    ctx.rotate(elapsed * 0.75);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Scaled up 1.42x majestic statue & halo group (grounded at y = 0)
    ctx.save();
    ctx.translate(0, 0);
    ctx.scale(1.42, 1.42);

    // Radiant divine halo behind head
    const haloPulse = 0.88 + 0.16 * Math.sin(elapsed * 2.2);
    const haloGlow = ctx.createRadialGradient(0, -62, 6, 0, -62, 44 * haloPulse);
    haloGlow.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
    haloGlow.addColorStop(0.48, 'rgba(250, 204, 21, 0.58)');
    haloGlow.addColorStop(0.82, 'rgba(56, 189, 248, 0.32)');
    haloGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = haloGlow;
    ctx.beginPath();
    ctx.arc(0, -62, 44 * haloPulse, 0, Math.PI * 2);
    ctx.fill();

    if (statueImg && statueImg.complete && statueImg.naturalWidth > 0) {
      // Render user's attached artwork as Goddess Statue skin standing directly on ground
      ctx.drawImage(statueImg, -46, -118, 92, 120);
    } else {
      // Fallback procedural silhouette while image loads
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-18, -100, 36, 100, 14);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 4. Enhanced Divine Blessing Effects (Orbiting lotuses, swirling mist ribbons, sparkling particles) scaled to match
    for (let l = 0; l < 4; l++) {
      const angle = elapsed * 1.0 + l * ((Math.PI * 2) / 4);
      const orbitX = Math.cos(angle) * (52 + Math.sin(elapsed * 1.4 + l) * 7);
      const orbitY = -68 + Math.sin(angle * 2.2) * 24;
      const lotusScale = 0.8 + 0.22 * Math.sin(elapsed * 2.8 + l);

      ctx.save();
      ctx.translate(orbitX, orbitY);
      ctx.scale(lotusScale, lotusScale);
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.2;
      for (let p = 0; p < 5; p++) {
        const pa = p * ((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(Math.cos(pa) * 4.5, Math.sin(pa) * 4.5, 5.5, 2.8, pa, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Swirling golden blessing mist & sparkling particles
    for (let s = 0; s < 12; s++) {
      const cycle = (elapsed * 0.5 + s * 0.083) % 1;
      const sx = Math.sin(elapsed * 2.4 + s * 1.2) * (28 + s * 3.5);
      const sy = -10 - cycle * 125;
      const alpha = Math.sin(cycle * Math.PI) * 0.95;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (s % 3 === 0) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(sx - 4.5, sy);
        ctx.lineTo(sx + 4.5, sy);
        ctx.moveTo(sx, sy - 4.5);
        ctx.lineTo(sx, sy + 4.5);
        ctx.stroke();
      } else if (s % 3 === 1) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 4, 1.8, s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // Nameplate completely removed per requirement.
  } else if (prop.kind === 'boulder') {
    // Cel-shaded Anime oak supply barrel with wood grain & iron hoops
    const barrelGrad = ctx.createLinearGradient(-17, -22, 17, 12);
    barrelGrad.addColorStop(0, '#b97e4c');
    barrelGrad.addColorStop(0.55, '#8c5832');
    barrelGrad.addColorStop(1, '#58341c');
    ctx.fillStyle = barrelGrad;
    ctx.strokeStyle = '#331d0e';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-17, -22, 34, 34, 10);
    ctx.fill();
    ctx.stroke();

    // Vertical stave grain lines
    ctx.strokeStyle = 'rgba(46, 26, 12, 0.42)';
    ctx.lineWidth = 1.1;
    for (const sx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(sx, -18);
      ctx.lineTo(sx, 10);
      ctx.stroke();
    }

    // Iron barrel hoops
    ctx.strokeStyle = '#3f4b5b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(16, -12);
    ctx.moveTo(-16, 2);
    ctx.lineTo(16, 2);
    ctx.stroke();

    // Sunlit barrel lid
    ctx.fillStyle = '#cc9562';
    ctx.strokeStyle = '#331d0e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -21, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 205, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-2, -22, 10, 4, 0, Math.PI, Math.PI * 1.85);
    ctx.stroke();
  } else if (prop.kind === 'tombstone') {
    // 2.5D Anime wooden supply crate with sunlit lid & diagonal braces
    const crateGrad = ctx.createLinearGradient(-20, -24, 20, 12);
    crateGrad.addColorStop(0, '#c28b57');
    crateGrad.addColorStop(0.55, '#8e5d34');
    crateGrad.addColorStop(1, '#5e3a1e');
    ctx.fillStyle = crateGrad;
    ctx.strokeStyle = '#331e0f';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-20, -22, 40, 34, 4);
    ctx.fill();
    ctx.stroke();

    // Sunlit top bevel lid
    ctx.fillStyle = '#d39f6b';
    ctx.beginPath();
    ctx.roundRect(-20, -26, 40, 10, 3);
    ctx.fill();
    ctx.stroke();

    // Diagonal cross planks
    ctx.strokeStyle = '#5a381d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-16, -14);
    ctx.lineTo(16, 9);
    ctx.moveTo(16, -14);
    ctx.lineTo(-16, 9);
    ctx.stroke();

    // Brass corner rivets
    ctx.fillStyle = '#d4a359';
    for (const [rx, ry] of [
      [-15, -13],
      [15, -13],
      [-15, 7],
      [15, 7],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Ornate Anime courtyard lamp post with warm daylight halo
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 8, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5a3b24';
    ctx.strokeStyle = '#29190e';
    ctx.lineWidth = 2;
    ctx.fillRect(-4.5, -52, 9, 60);
    ctx.strokeRect(-4.5, -52, 9, 60);

    // Curved wrought-iron scroll bracket
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(10, -54, 14, -44);
    ctx.stroke();

    const glow = ctx.createRadialGradient(13, -38, 2, 13, -38, 42);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(13, -38, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(7.5, -44, 11, 13, 3);
    ctx.fill();
    ctx.stroke();
    // Little peaked lantern cap
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(5.5, -43);
    ctx.lineTo(13, -49);
    ctx.lineTo(20.5, -43);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws the rustic wooden Citadel Gate with timber palisade wings,
 * warm lanterns, and two hinged double doors that smoothly swing open.
 */
export function drawWoodenCitadelGate(
  ctx: CanvasRenderingContext2D,
  edgeX: number,
  gateY: number,
  side: 'left' | 'right',
  openProg: number,
  elapsed: number,
  label: string
) {
  const clamped = Math.max(0, Math.min(1, openProg));
  const dirIn = side === 'left' ? -1 : 1; // direction doors swing inward

  ctx.save();

  // Threshold cobblestone/wooden landing
  ctx.fillStyle = 'rgba(46, 36, 26, 0.86)';
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(
    side === 'left' ? edgeX - 18 : edgeX - 64,
    gateY - GATE_HALF_H - 8,
    82,
    GATE_HALF_H * 2 + 16,
    8
  );
  ctx.fill();
  ctx.stroke();

  // Warm inviting light spilling out as doors open
  if (clamped > 0.04) {
    const spill = ctx.createLinearGradient(
      edgeX,
      gateY,
      edgeX - dirIn * (95 + clamped * 55),
      gateY
    );
    spill.addColorStop(
      0,
      side === 'left'
        ? `rgba(251, 191, 36, ${0.42 * clamped})`
        : `rgba(56, 189, 248, ${0.28 * clamped})`
    );
    spill.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spill;
    ctx.fillRect(
      side === 'left' ? edgeX : edgeX - 150,
      gateY - GATE_HALF_H,
      150,
      GATE_HALF_H * 2
    );
  }

  // Timber palisade wings framing both sides of the gate
  const wingLen = 96;
  drawWoodenLogWall(ctx, edgeX, gateY - GATE_HALF_H - wingLen, edgeX, gateY - GATE_HALF_H - 12, 30);
  drawWoodenLogWall(ctx, edgeX, gateY + GATE_HALF_H + 12, edgeX, gateY + GATE_HALF_H + wingLen, 30);

  // Two hinged wooden double doors
  const doorLen = GATE_HALF_H - 4;
  const swingAngle = clamped * 1.18; // ~68 degrees inward

  const drawDoorLeaf = (hingeY: number, sign: 1 | -1) => {
    ctx.save();
    ctx.translate(edgeX, hingeY);
    // sign = 1 for top leaf (extends downward), -1 for bottom leaf (extends upward)
    ctx.rotate(dirIn * sign * swingAngle);

    // Door wooden slab
    ctx.fillStyle = '#6f4628';
    ctx.strokeStyle = '#1b110b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-8, sign === 1 ? 0 : -doorLen, 16, doorLen, 3);
    ctx.fill();
    ctx.stroke();

    // Vertical plank grooves
    ctx.strokeStyle = '#3c2414';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, sign === 1 ? 4 : -doorLen + 4);
    ctx.lineTo(0, sign === 1 ? doorLen - 4 : -4);
    ctx.stroke();

    // Iron cross-straps
    ctx.fillStyle = '#334155';
    const strap1 = sign === 1 ? 14 : -doorLen + 14;
    const strap2 = sign === 1 ? doorLen - 18 : -18;
    ctx.fillRect(-9, strap1, 18, 5);
    ctx.fillRect(-9, strap2, 18, 5);

    // Iron ring handle near meeting edge
    const handleY = sign === 1 ? doorLen - 11 : -doorLen + 11;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-dirIn * 6, handleY, 4.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  };

  drawDoorLeaf(gateY - GATE_HALF_H + 4, 1);
  drawDoorLeaf(gateY + GATE_HALF_H - 4, -1);

  // Heavy wooden gatehouse pillars + warm lanterns
  const pillarYs = [gateY - GATE_HALF_H - 8, gateY + GATE_HALF_H + 8];
  const lanternPulse = 0.85 + Math.sin(elapsed * 5.2) * 0.15;
  for (const py of pillarYs) {
    ctx.fillStyle = '#52341f';
    ctx.strokeStyle = '#180f0a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(edgeX - 18, py - 16, 36, 32, 6);
    ctx.fill();
    ctx.stroke();

    // Iron cap rivets
    ctx.fillStyle = '#64748b';
    ctx.fillRect(edgeX - 13, py - 11, 26, 4);

    // Hanging lantern glow
    const lx = edgeX - dirIn * 14;
    const g = ctx.createRadialGradient(lx, py, 2, lx, py, 34 * lanternPulse);
    g.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    g.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, py, 34 * lanternPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#1f130c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(lx, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Subtle floating wooden signboard label when doors open or nearby
  const labelX = side === 'left' ? edgeX + 46 : edgeX - 46;
  ctx.font = '600 12px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = 'rgba(12, 16, 22, 0.9)';
  ctx.strokeText(label, labelX, gateY - GATE_HALF_H - 36);
  ctx.fillStyle = side === 'left' ? '#fde68a' : '#bae6fd';
  ctx.fillText(label, labelX, gateY - GATE_HALF_H - 36);

  ctx.restore();
}

/**
 * Draws the rustic open-front Blacksmith Shop (Cửa Hàng Thợ Rèn)
 * in the top-right corner of the Citadel courtyard.
 */
export function drawBlacksmithShop2D(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  nearHighlight: boolean
) {
  ctx.save();
  ctx.translate(BLACKSMITH_X, BLACKSMITH_Y);

  // Soft building ground shadow
  ctx.fillStyle = 'rgba(12, 8, 5, 0.56)';
  ctx.beginPath();
  ctx.ellipse(6, 52, 146, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm ambient firelight spill from inside the open forge
  const flicker = 0.88 + Math.sin(elapsed * 9.5) * 0.08 + Math.cos(elapsed * 14.2) * 0.04;
  const spill = ctx.createRadialGradient(-30, 12, 10, -18, 22, 155 * flicker);
  spill.addColorStop(0, nearHighlight ? 'rgba(251, 191, 36, 0.42)' : 'rgba(249, 115, 22, 0.30)');
  spill.addColorStop(0.5, 'rgba(234, 88, 12, 0.14)');
  spill.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.arc(-18, 22, 155 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // 1. Stone back wall & open timber workshop base
  ctx.fillStyle = '#332924';
  ctx.strokeStyle = '#18110d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-124, -68, 248, 114, 6);
  ctx.fill();
  ctx.stroke();

  // Stone wall mortar blocks
  ctx.strokeStyle = 'rgba(18, 12, 8, 0.6)';
  ctx.lineWidth = 1.4;
  for (let row = -50; row < 28; row += 18) {
    ctx.beginPath();
    ctx.moveTo(-122, row);
    ctx.lineTo(122, row);
    ctx.stroke();
  }

  // Timber floor deck inside shop
  ctx.fillStyle = '#4e3524';
  ctx.fillRect(-118, 14, 236, 46);
  for (let px = -114; px < 114; px += 22) {
    ctx.strokeStyle = '#291a11';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(px, 14, 22, 46);
  }

  // 2. Blazing Stone Furnace Hearth (Left side inside shop)
  ctx.fillStyle = '#524942';
  ctx.strokeStyle = '#1a1512';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-108, -28, 76, 62, 6);
  ctx.fill();
  ctx.stroke();

  // Hearth arch interior
  ctx.fillStyle = '#1d0d08';
  ctx.beginPath();
  ctx.arc(-70, 16, 23, Math.PI, 0);
  ctx.lineTo(-47, 34);
  ctx.lineTo(-93, 34);
  ctx.closePath();
  ctx.fill();

  // Animated crackling fire tongues
  const f1 = Math.sin(elapsed * 10.5) * 4;
  const f2 = Math.cos(elapsed * 13.1) * 3;
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.moveTo(-88, 34);
  ctx.quadraticCurveTo(-78 + f1, -4, -70 + f2, -8);
  ctx.quadraticCurveTo(-58 - f1, 0, -52, 34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-80, 34);
  ctx.quadraticCurveTo(-73 - f2, 8, -70 + f1 * 0.5, 4);
  ctx.quadraticCurveTo(-64 + f2, 10, -60, 34);
  ctx.closePath();
  ctx.fill();

  // 3. Quenching Water Barrel (Middle-left)
  ctx.fillStyle = '#5b3922';
  ctx.strokeStyle = '#1c120c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-24, 20, 26, 28, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0ea5e9';
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(-11, 22, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // 4. Mini Animated Blacksmith behind the Iron Anvil (Center)
  const strikeCycle = (elapsed * 0.85) % 1;
  const hammerSwing =
    strikeCycle < 0.55
      ? -0.9 + (strikeCycle / 0.55) * 0.25
      : strikeCycle < 0.7
      ? -0.65 + ((strikeCycle - 0.55) / 0.15) * 1.45
      : 0.8 - ((strikeCycle - 0.7) / 0.3) * 1.7;

  // Blacksmith silhouette body
  ctx.fillStyle = '#2d221c';
  ctx.strokeStyle = '#140e0b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(12, -2, 26, 32, 7);
  ctx.fill();
  ctx.stroke();
  // Leather apron
  ctx.fillStyle = '#6d3e20';
  ctx.fillRect(16, 8, 18, 20);
  // Head & bearded face
  ctx.fillStyle = '#b47f5a';
  ctx.beginPath();
  ctx.arc(25, -10, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#271e1a';
  ctx.beginPath();
  ctx.arc(25, -6, 9, 0.2, Math.PI - 0.2);
  ctx.fill();
  // Swinging hammer arm
  ctx.save();
  ctx.translate(32, 4);
  ctx.rotate(hammerSwing);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(-2, -24, 4, 24);
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-8, -29, 16, 9);
  ctx.strokeRect(-8, -29, 16, 9);
  ctx.restore();

  // Heavy Iron Anvil in front of Blacksmith
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, 30);
  ctx.lineTo(42, 30);
  ctx.lineTo(48, 34);
  ctx.lineTo(36, 38);
  ctx.lineTo(38, 48);
  ctx.lineTo(14, 48);
  ctx.lineTo(16, 38);
  ctx.lineTo(8, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing hot blade resting on anvil
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(10, 29);
  ctx.lineTo(38, 29);
  ctx.stroke();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(14, 29);
  ctx.lineTo(34, 29);
  ctx.stroke();

  // Spark burst right at impact frame
  if (strikeCycle > 0.66 && strikeCycle < 0.82) {
    for (let s = 0; s < 5; s++) {
      const ang = -Math.PI * 0.85 + s * 0.42;
      const dist = 6 + ((strikeCycle - 0.66) / 0.16) * 18;
      ctx.fillStyle = s % 2 === 0 ? '#fef08a' : '#f97316';
      ctx.beginPath();
      ctx.arc(24 + Math.cos(ang) * dist, 27 + Math.sin(ang) * dist, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Weapon Rack displaying Swords & Shield (Right side inside shop)
  ctx.fillStyle = '#5c3c24';
  ctx.strokeStyle = '#1c120c';
  ctx.lineWidth = 2;
  ctx.fillRect(62, 12, 48, 36);
  ctx.strokeRect(62, 12, 48, 36);
  // Two mounted steel blades
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(74, 16);
  ctx.lineTo(74, 42);
  ctx.moveTo(86, 16);
  ctx.lineTo(86, 42);
  ctx.stroke();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(70, 22);
  ctx.lineTo(78, 22);
  ctx.moveTo(82, 22);
  ctx.lineTo(90, 22);
  ctx.stroke();
  // Round iron shield on rack
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(100, 30, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 6. Front Timber Support Posts
  ctx.fillStyle = '#4b311e';
  ctx.strokeStyle = '#1b110b';
  ctx.lineWidth = 2.2;
  ctx.fillRect(-124, -18, 12, 76);
  ctx.strokeRect(-124, -18, 12, 76);
  ctx.fillRect(112, -18, 12, 76);
  ctx.strokeRect(112, -18, 12, 76);

  // 7. Sloped Shingled Wooden Roof overhanging the shop
  ctx.fillStyle = '#2d1c15';
  ctx.strokeStyle = '#140c08';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-142, -14);
  ctx.lineTo(-128, -76);
  ctx.lineTo(128, -76);
  ctx.lineTo(142, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shingle roof horizontal ridges
  ctx.strokeStyle = 'rgba(138, 102, 66, 0.35)';
  ctx.lineWidth = 1.8;
  for (let ry = -62; ry <= -24; ry += 12) {
    ctx.beginPath();
    ctx.moveTo(-132, ry);
    ctx.lineTo(132, ry);
    ctx.stroke();
  }
  // Bronze ridge cap beam
  ctx.fillStyle = '#7c582d';
  ctx.fillRect(-128, -79, 256, 6);

  // Stone Chimney on left roof side emitting gentle smoke wisps
  ctx.fillStyle = '#57534e';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2.2;
  ctx.fillRect(-94, -104, 34, 36);
  ctx.strokeRect(-94, -104, 34, 36);
  ctx.fillStyle = '#44403c';
  ctx.fillRect(-98, -108, 42, 7);
  ctx.strokeRect(-98, -108, 42, 7);

  for (let i = 0; i < 4; i++) {
    const sc = (elapsed * 0.35 + i * 0.25) % 1;
    const sx = -77 + Math.sin(elapsed * 1.4 + i * 2) * (6 + sc * 12);
    const sy = -114 - sc * 42;
    ctx.fillStyle = `rgba(214, 211, 209, ${(1 - sc) * 0.36})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 6 + sc * 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hanging glowing lantern on right front post
  const lGlow = ctx.createRadialGradient(118, 8, 2, 118, 8, 34);
  lGlow.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
  lGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = lGlow;
  ctx.beginPath();
  ctx.arc(118, 8, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.strokeStyle = '#1c120c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(113, 2, 10, 12, 3);
  ctx.fill();
  ctx.stroke();

  // Floating embers rising gently in front of the forge
  for (let e = 0; e < 6; e++) {
    const ec = (elapsed * 0.55 + e * 0.17) % 1;
    const ex = -68 + ((e * 31) % 110) + Math.sin(elapsed * 3.1 + e) * 8;
    const ey = 26 - ec * 72;
    ctx.fillStyle = `rgba(251, 191, 36, ${Math.sin(ec * Math.PI) * 0.9})`;
    ctx.beginPath();
    ctx.arc(ex, ey, 1.8 + (e % 2) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Ornate Bronze Shop Signboard above entrance
  ctx.fillStyle = nearHighlight ? 'rgba(69, 26, 3, 0.94)' : 'rgba(20, 14, 10, 0.9)';
  ctx.strokeStyle = nearHighlight ? '#fbbf24' : '#b4823e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-68, -50, 136, 26, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 13px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LÒ RÈN THỢ RÈN', 0, -37);

  ctx.restore();
}

