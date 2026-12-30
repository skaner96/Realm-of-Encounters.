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
    ctx.fillStyle = '#24170f';
    ctx.fillRect(startX, y1 - thickness / 2, len, thickness);
    for (let lx = startX; lx < startX + len; lx += 22) {
      const shade = 68 + ((lx * 7) % 18);
      ctx.fillStyle = `rgb(${shade + 22}, ${shade - 4}, ${shade - 26})`;
      ctx.strokeStyle = '#1b110b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(lx, y1 - thickness / 2 + 2, 20, thickness - 4, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 178, 0.14)';
      ctx.fillRect(lx + 3, y1 - thickness / 2 + 5, 5, thickness - 12);
    }
    // Iron strap beam across logs
    ctx.fillStyle = '#332b26';
    ctx.fillRect(startX, y1 - 3, len, 6);
  } else {
    const startY = Math.min(y1, y2);
    const len = Math.abs(y2 - y1);
    ctx.fillStyle = '#24170f';
    ctx.fillRect(x1 - thickness / 2, startY, thickness, len);
    for (let ly = startY; ly < startY + len; ly += 22) {
      const shade = 66 + ((ly * 5) % 16);
      ctx.fillStyle = `rgb(${shade + 22}, ${shade - 4}, ${shade - 26})`;
      ctx.strokeStyle = '#1b110b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x1 - thickness / 2 + 2, ly, thickness - 4, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 178, 0.14)';
      ctx.fillRect(x1 - thickness / 2 + 5, ly + 3, thickness - 12, 5);
    }
    ctx.fillStyle = '#332b26';
    ctx.fillRect(x1 - 3, startY, 6, len);
  }
  ctx.restore();
}

function getCitadelBackdrop(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedCitadelBackdrop) return cachedCitadelBackdrop;

  const off = document.createElement('canvas');
  off.width = CITADEL_W;
  off.height = CITADEL_H;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  const rand = seededRand(88123);

  // 1. Warm compacted courtyard earth base
  const bg = ctx.createRadialGradient(
    CITADEL_W * 0.48,
    CITADEL_H * 0.5,
    120,
    CITADEL_W * 0.5,
    CITADEL_H * 0.5,
    CITADEL_W * 0.65
  );
  bg.addColorStop(0, '#5a4332');
  bg.addColorStop(0.55, '#413024');
  bg.addColorStop(1, '#261b14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CITADEL_W, CITADEL_H);

  // Subtle dirt speckles & warm mossy courtyard patches
  for (let i = 0; i < 420; i++) {
    const px = rand() * CITADEL_W;
    const py = rand() * CITADEL_H;
    const r = 10 + rand() * 34;
    ctx.fillStyle =
      rand() > 0.5
        ? 'rgba(116, 86, 62, 0.12)'
        : 'rgba(30, 20, 14, 0.16)';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.65, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Central warm stone courtyard plaza
  const cx = 760;
  const cy = CITADEL_H / 2;
  ctx.save();
  ctx.fillStyle = '#5c554c';
  ctx.strokeStyle = '#2d261f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - 260, cy - 220, 520, 440, 28);
  ctx.fill();
  ctx.stroke();

  // Warm cut flagstones inside plaza
  for (let py = cy - 196; py <= cy + 196; py += 44) {
    for (let px = cx - 236; px <= cx + 236; px += 52) {
      const shade = 86 + Math.round((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade + 2}, ${shade - 8})`;
      ctx.strokeStyle = '#332c24';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(px - 23, py - 19, 46, 38, 5);
      ctx.fill();
      ctx.stroke();
    }
  }
  // Decorative inner ring around brazier
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3. Rustic wooden plank walkway leading from center to right exit gate
  for (let x = cx + 260; x <= CITADEL_W - 44; x += 28) {
    const shade = 82 + Math.round((rand() - 0.5) * 14);
    ctx.fillStyle = `rgb(${shade + 28}, ${shade}, ${shade - 26})`;
    ctx.strokeStyle = '#24170e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, cy - 68, 25, 136, 3);
    ctx.fill();
    ctx.stroke();
    // Plank nail dots
    ctx.fillStyle = '#2b221c';
    ctx.beginPath();
    ctx.arc(x + 12, cy - 56, 2, 0, Math.PI * 2);
    ctx.arc(x + 12, cy + 56, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Side plank walkways to upper/lower courtyard areas
  for (let y = 175; y <= CITADEL_H - 175; y += 26) {
    if (y > cy - 220 && y < cy + 220) continue;
    const shade = 78 + Math.round((rand() - 0.5) * 14);
    ctx.fillStyle = `rgb(${shade + 24}, ${shade - 2}, ${shade - 24})`;
    ctx.strokeStyle = '#24170e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(cx - 56, y, 112, 23, 3);
    ctx.fill();
    ctx.stroke();
  }

  // West porch floorboards near left wall
  for (let x = 86; x < cx - 260; x += 28) {
    const shade = 74 + Math.round((rand() - 0.5) * 12);
    ctx.fillStyle = `rgb(${shade + 22}, ${shade - 4}, ${shade - 26})`;
    ctx.strokeStyle = '#24170e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, cy - 54, 25, 108, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Flagstone path branching north from main walkway up to the Blacksmith Shop
  for (let py = BLACKSMITH_DOOR_Y + 28; py <= cy - 72; py += 36) {
    for (let ox = -34; ox <= 34; ox += 34) {
      const shade = 80 + Math.round((rand() - 0.5) * 16);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade + 2}, ${shade - 6})`;
      ctx.strokeStyle = '#2b221a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(BLACKSMITH_DOOR_X + ox - 15, py - 15, 30, 28, 5);
      ctx.fill();
      ctx.stroke();
    }
  }
  // Stone apron underneath Blacksmith Shop footprint
  ctx.fillStyle = '#474039';
  ctx.strokeStyle = '#231d17';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(BLACKSMITH_X - 148, BLACKSMITH_Y - 72, 296, 178, 12);
  ctx.fill();
  ctx.stroke();

  // Rustic earthen farm path branching bottom-left toward the Farm Gate
  ctx.save();
  ctx.strokeStyle = '#6f5136';
  ctx.lineWidth = 76;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 240, cy + 165);
  ctx.quadraticCurveTo(330, 740, FARM_GATE_CITADEL_X, CITADEL_H - 36);
  ctx.stroke();
  ctx.strokeStyle = '#8b6847';
  ctx.lineWidth = 48;
  ctx.stroke();
  ctx.restore();

  // Stone forge path branching top-left toward the Thợ Rèn portal
  ctx.save();
  ctx.strokeStyle = '#4f463e';
  ctx.lineWidth = 72;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 235, cy - 160);
  ctx.quadraticCurveTo(320, 225, SMITHY_GATE_CITADEL_X, 42);
  ctx.stroke();
  ctx.strokeStyle = '#685c51';
  ctx.lineWidth = 44;
  ctx.stroke();
  ctx.restore();

  // 4. Perimeter rustic wooden palisade log walls (with exit gates on RIGHT edge, BOTTOM-LEFT Farm gate, and TOP-LEFT Thợ Rèn portal)
  const wt = 34;
  // Top wall split around top-left Thợ Rèn portal opening
  drawWoodenLogWall(ctx, 22, 24, SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W, 24, wt);
  drawWoodenLogWall(
    ctx,
    SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W,
    24,
    CITADEL_W - 22,
    24,
    wt
  );
  // Bottom wall split around bottom-left Farm Gate opening
  drawWoodenLogWall(ctx, 22, CITADEL_H - 24, FARM_GATE_CITADEL_X - FARM_GATE_HALF_W, CITADEL_H - 24, wt);
  drawWoodenLogWall(
    ctx,
    FARM_GATE_CITADEL_X + FARM_GATE_HALF_W,
    CITADEL_H - 24,
    CITADEL_W - 22,
    CITADEL_H - 24,
    wt
  );
  drawWoodenLogWall(ctx, 24, 24, 24, CITADEL_H - 24, wt);
  // Right wall split around gate opening
  drawWoodenLogWall(ctx, CITADEL_W - 24, 24, CITADEL_W - 24, CITADEL_GATE_Y - GATE_HALF_H, wt);
  drawWoodenLogWall(
    ctx,
    CITADEL_W - 24,
    CITADEL_GATE_Y + GATE_HALF_H,
    CITADEL_W - 24,
    CITADEL_H - 24,
    wt
  );

  // Corner wooden watch platforms
  const corners: [number, number][] = [
    [64, 64],
    [CITADEL_W - 64, 64],
    [64, CITADEL_H - 64],
    [CITADEL_W - 64, CITADEL_H - 64],
  ];
  for (const [tx, ty] of corners) {
    ctx.fillStyle = '#5f402a';
    ctx.strokeStyle = '#1b110b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(tx - 38, ty - 38, 76, 76, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 220, 170, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(tx - 29, ty - 29, 58, 58);
  }

  // Rustic warm banner rugs along the north wall
  const banners = [400, 760, 1120];
  for (const bx of banners) {
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(bx - 16, 44, 32, 42, 4);
    ctx.fill();
    ctx.stroke();
  }

  cachedCitadelBackdrop = off;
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

  // Soft contact shadow
  ctx.fillStyle = 'rgba(15, 10, 6, 0.52)';
  ctx.beginPath();
  ctx.ellipse(3, 12, prop.radius * 1.25, prop.radius * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  if (prop.kind === 'crypt') {
    // Majestic Goddess Statue of Restoration (Bức tượng Nữ Thần Hồi Phục)
    // 1. Multi-tiered marble pedestal
    // Bottom plinth step
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 10, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(0, 7, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Middle pedestal tier with gold trim
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-24, -14, 48, 22, 5);
    ctx.fill();
    ctx.stroke();

    // Gold filigree band on pedestal
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-24, -6, 48, 3.5);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-24, -5, 48, 1.2);

    // Relief carved life leaf on pedestal front
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(0, -3, 3, 0, Math.PI * 2);
    ctx.fill();

    // Top pedestal slab
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -14, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 2. Sculpted wings (outstretched majestically in white alabaster)
    const wingFlap = Math.sin(elapsed * 1.4) * 1.5;
    ctx.save();
    // Left Wing
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.bezierCurveTo(-26, -42, -44, -58 + wingFlap, -42, -74 + wingFlap);
    ctx.bezierCurveTo(-38, -66, -30, -56, -22, -50);
    ctx.bezierCurveTo(-32, -44, -28, -36, -14, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Left feather lines
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-36, -66 + wingFlap);
    ctx.lineTo(-24, -48);
    ctx.moveTo(-28, -52);
    ctx.lineTo(-18, -38);
    ctx.stroke();

    // Right Wing
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(10, -34);
    ctx.bezierCurveTo(26, -42, 44, -58 + wingFlap, 42, -74 + wingFlap);
    ctx.bezierCurveTo(38, -66, 30, -56, 22, -50);
    ctx.bezierCurveTo(32, -44, 28, -36, 14, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right feather lines
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(36, -66 + wingFlap);
    ctx.lineTo(24, -48);
    ctx.moveTo(28, -52);
    ctx.lineTo(18, -38);
    ctx.stroke();
    ctx.restore();

    // 3. Flowing Alabaster Robes & Body
    // Lower draped skirt
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(-10, -42);
    ctx.lineTo(10, -42);
    ctx.lineTo(14, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front draped cloth folds
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-7, -40);
    ctx.lineTo(-11, -14);
    ctx.lineTo(0, -13);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(7, -40);
    ctx.lineTo(11, -14);
    ctx.lineTo(0, -13);
    ctx.closePath();
    ctx.fill();

    // Robe fold shadow lines
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, -38);
    ctx.lineTo(-5, -14);
    ctx.moveTo(4, -38);
    ctx.lineTo(5, -14);
    ctx.stroke();

    // Gold waist sash
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-9, -43, 18, 3.2);

    // Torso & graceful chest
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-8, -55, 16, 14, 4);
    ctx.fill();
    ctx.stroke();

    // 4. Serene Head, Crown & Golden Halo
    // Serene head
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -62, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wavy marble hair locks
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(-6, -60, 3, 7, 0.2, 0, Math.PI * 2);
    ctx.ellipse(6, -60, 3, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Golden tiara / crown
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-5, -67);
    ctx.lineTo(-2, -71);
    ctx.lineTo(0, -68);
    ctx.lineTo(2, -71);
    ctx.lineTo(5, -67);
    ctx.closePath();
    ctx.fill();

    // Golden Radiant Halo hovering behind head
    const haloGlow = ctx.createRadialGradient(0, -65, 4, 0, -65, 20);
    haloGlow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    haloGlow.addColorStop(0.5, 'rgba(250, 204, 21, 0.45)');
    haloGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = haloGlow;
    ctx.beginPath();
    ctx.arc(0, -65, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -66, 11, 0, Math.PI * 2);
    ctx.stroke();

    // 5. Outstretched hands holding the Sacred Chalice of Living Water
    // Outstretched marble arms
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -50);
    ctx.lineTo(-4, -46);
    ctx.lineTo(0, -45);
    ctx.lineTo(4, -46);
    ctx.lineTo(8, -50);
    ctx.stroke();

    // Sacred Golden Chalice
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.4;
    // Chalice stem & base
    ctx.fillRect(-2, -44, 4, 6);
    ctx.fillRect(-4, -38, 8, 2);
    // Chalice cup
    ctx.beginPath();
    ctx.moveTo(-5.5, -44);
    ctx.quadraticCurveTo(0, -40, 5.5, -44);
    ctx.lineTo(5, -49);
    ctx.lineTo(-5, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing holy celestial nectar inside chalice
    const nectarGlow = ctx.createRadialGradient(0, -48, 1, 0, -48, 14);
    nectarGlow.addColorStop(0, 'rgba(110, 231, 183, 0.95)');
    nectarGlow.addColorStop(0.5, 'rgba(52, 211, 153, 0.65)');
    nectarGlow.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = nectarGlow;
    ctx.beginPath();
    ctx.arc(0, -48, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.ellipse(0, -49, 4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Floating green crosses (+) and sparkles rising from chalice and statue
    for (let s = 0; s < 5; s++) {
      const cycle = (elapsed * 0.45 + s * 0.2) % 1;
      const sx = Math.sin(elapsed * 2 + s * 1.5) * (10 + s * 4);
      const sy = -46 - cycle * 38;
      const alpha = Math.sin(cycle * Math.PI) * 0.9;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (s % 2 === 0) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sx - 3.5, sy);
        ctx.lineTo(sx + 3.5, sy);
        ctx.moveTo(sx, sy - 3.5);
        ctx.lineTo(sx, sy + 3.5);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Nameplate / Sacred Title Label
    ctx.save();
    ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Label backing plate
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-58, -98, 116, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Title text with soft glowing shine
    ctx.fillStyle = '#fef08a';
    ctx.fillText('NỮ THẦN HỒI PHỤC', 0, -88);
    ctx.restore();
  } else if (prop.kind === 'boulder') {
    // Wooden supply barrel
    ctx.fillStyle = '#7c4d2e';
    ctx.strokeStyle = '#1f130c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-17, -22, 34, 34, 10);
    ctx.fill();
    ctx.stroke();

    // Iron barrel hoops
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(16, -12);
    ctx.moveTo(-16, 2);
    ctx.lineTo(16, 2);
    ctx.stroke();

    // Barrel top rim
    ctx.fillStyle = '#9a643d';
    ctx.strokeStyle = '#24170f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -21, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop.kind === 'tombstone') {
    // Rustic wooden crate
    ctx.fillStyle = '#805232';
    ctx.strokeStyle = '#1f130c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-20, -22, 40, 34, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#4e301c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -18);
    ctx.lineTo(18, 8);
    ctx.moveTo(18, -18);
    ctx.lineTo(-18, 8);
    ctx.stroke();
  } else {
    // Wooden lantern post
    ctx.fillStyle = '#4a3222';
    ctx.strokeStyle = '#1c120c';
    ctx.lineWidth = 2;
    ctx.fillRect(-5, -52, 10, 62);
    ctx.strokeRect(-5, -52, 10, 62);

    ctx.fillRect(-5, -50, 18, 6);
    const glow = ctx.createRadialGradient(11, -38, 2, 11, -38, 44);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(11, -38, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#1f130c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(6, -44, 10, 13, 3);
    ctx.fill();
    ctx.stroke();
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

