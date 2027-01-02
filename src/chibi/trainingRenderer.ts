import { CITADEL_GATE_Y, GATE_HALF_H } from './citadelRenderer';
import { getAnimeTextureVersion, getAnimeTilePattern } from './animeTextures';
import type { GraveProp, MonsterSpawnDef, MonsterState } from './types';

export const TRAINING_W = 1400;
export const TRAINING_H = 960;

export const TRAINING_GATE_CITADEL_X = 24;
export const TRAINING_GATE_CITADEL_Y = CITADEL_GATE_Y; // 500
export const TRAINING_GATE_HALF_H = GATE_HALF_H; // 74

export const TRAINING_EXIT_GATE_X = TRAINING_W - 24;
export const TRAINING_EXIT_GATE_Y = 480;

export const TRAINING_BOOKSHELF_X = 1125;
export const TRAINING_BOOKSHELF_Y = 235;
export const TRAINING_BOOKSHELF_RADIUS = 38;
export const TRAINING_BOOKSHELF_INTERACT_RADIUS = 118;

export const TRAINING_PROPS: GraveProp[] = [
  { id: 801, kind: 'boulder', x: 160, y: 128, radius: 34, scale: 1.0, variant: 0 },
  { id: 802, kind: 'boulder', x: 1230, y: 128, radius: 34, scale: 1.0, variant: 1 },
  { id: 803, kind: 'boulder', x: 160, y: 830, radius: 34, scale: 1.0, variant: 1 },
  { id: 804, kind: 'boulder', x: 1230, y: 830, radius: 34, scale: 1.0, variant: 0 },
];

export const TRAINING_DUMMY_SPAWNS: MonsterSpawnDef[] = [
  {
    id: 9001,
    name: 'Người Rơm Mục Tiêu Đơn',
    tier: 'normal',
    kind: 'raider',
    x: 700,
    y: 255,
    maxHp: 50000,
    speed: 0,
    damage: 0,
    radius: 26,
    scale: 1.08,
    tint: '#facc15',
  },
  {
    id: 9002,
    name: 'Người Rơm Cụm A',
    tier: 'normal',
    kind: 'raider',
    x: 615,
    y: 495,
    maxHp: 50000,
    speed: 0,
    damage: 0,
    radius: 25,
    scale: 1.02,
    tint: '#f59e0b',
  },
  {
    id: 9003,
    name: 'Người Rơm Cụm B',
    tier: 'elite',
    kind: 'captain',
    x: 700,
    y: 455,
    maxHp: 80000,
    speed: 0,
    damage: 0,
    radius: 27,
    scale: 1.1,
    tint: '#38bdf8',
  },
  {
    id: 9004,
    name: 'Người Rơm Cụm C',
    tier: 'normal',
    kind: 'raider',
    x: 785,
    y: 495,
    maxHp: 50000,
    speed: 0,
    damage: 0,
    radius: 25,
    scale: 1.02,
    tint: '#f59e0b',
  },
  {
    id: 9005,
    name: 'Người Rơm Tầm Xa',
    tier: 'sub_boss',
    kind: 'captain',
    x: 390,
    y: 480,
    maxHp: 120000,
    speed: 0,
    damage: 0,
    radius: 29,
    scale: 1.18,
    tint: '#facc15',
  },
  {
    id: 9006,
    name: 'Người Rơm Đánh Trả',
    tier: 'elite',
    kind: 'captain',
    x: 1030,
    y: 480,
    maxHp: 100000,
    speed: 0,
    damage: 18,
    radius: 28,
    scale: 1.15,
    tint: '#fb7185',
    isSparringDummy: true,
  },
];

let cachedTrainingBackdrop: HTMLCanvasElement | null = null;
let cachedTrainingTexVer = -1;

function getTrainingBackdrop(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const texVer = getAnimeTextureVersion();
  if (cachedTrainingBackdrop && cachedTrainingTexVer === texVer) {
    return cachedTrainingBackdrop;
  }

  const off = document.createElement('canvas');
  off.width = TRAINING_W;
  off.height = TRAINING_H;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  const grassPat = getAnimeTilePattern(ctx, 'citadel_grass');
  const stonePat = getAnimeTilePattern(ctx, 'citadel_stone');

  // 1. Courtyard stone outer rim
  ctx.fillStyle = grassPat ?? '#4a7031';
  ctx.fillRect(0, 0, TRAINING_W, TRAINING_H);

  // 2. Crisp sandstone courtyard apron
  ctx.fillStyle = stonePat ?? '#9c927f';
  ctx.beginPath();
  ctx.roundRect(44, 44, TRAINING_W - 88, TRAINING_H - 88, 18);
  ctx.fill();
  ctx.strokeStyle = '#3f3427';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 3. Warm wooden martial sparring deck inside the courtyard
  const deckX = 110;
  const deckY = 100;
  const deckW = TRAINING_W - 220;
  const deckH = TRAINING_H - 200;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(deckX, deckY, deckW, deckH, 16);
  ctx.fillStyle = '#5c3f28';
  ctx.fill();
  ctx.clip();

  // Subtle horizontal oak planks
  const plankH = 38;
  for (let py = deckY; py < deckY + deckH; py += plankH) {
    const alt = Math.floor((py - deckY) / plankH) % 2 === 0;
    ctx.fillStyle = alt ? '#66462d' : '#583b25';
    ctx.fillRect(deckX, py, deckW, plankH);
    ctx.strokeStyle = 'rgba(26, 15, 8, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(deckX, py);
    ctx.lineTo(deckX + deckW, py);
    ctx.stroke();
  }
  for (let px = deckX + 95; px < deckX + deckW; px += 190) {
    ctx.strokeStyle = 'rgba(26, 15, 8, 0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px, deckY);
    ctx.lineTo(px, deckY + deckH);
    ctx.stroke();
  }
  ctx.restore();

  // Timber deck edge border
  ctx.strokeStyle = '#2d1c10';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(deckX, deckY, deckW, deckH, 16);
  ctx.stroke();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(deckX + 6, deckY + 6, deckW - 12, deckH - 12, 12);
  ctx.stroke();

  // 4. Center Martial Ring & Range Yardage Markers
  const cx = TRAINING_W / 2;
  const cy = TRAINING_H / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.2)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 290, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Target post anchor rings under each dummy home position
  for (const d of TRAINING_DUMMY_SPAWNS) {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 18, 10, 0.36)';
    ctx.beginPath();
    ctx.arc(d.x, d.y + 4, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(d.x, d.y + 4, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle floor mat beneath Kệ Sách Võ Công (upper-right sparring deck near Người Rơm Đánh Trả)
  ctx.save();
  ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(TRAINING_BOOKSHELF_X - 54, TRAINING_BOOKSHELF_Y - 22, 108, 44, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 5. Cobblestone path leading east to Exit Gate back to Citadel
  ctx.save();
  ctx.fillStyle = stonePat ?? '#aba18e';
  ctx.strokeStyle = '#4e4234';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(TRAINING_W - 140, TRAINING_EXIT_GATE_Y - 62, 118, 124, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. Timber perimeter fence walls (with gap on East side for Exit Gate)
  const drawWallBar = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.save();
    ctx.strokeStyle = '#29170b';
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = '#734b2b';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };
  drawWallBar(24, 24, TRAINING_W - 24, 24);
  drawWallBar(24, TRAINING_H - 24, TRAINING_W - 24, TRAINING_H - 24);
  drawWallBar(24, 24, 24, TRAINING_H - 24);
  drawWallBar(TRAINING_W - 24, 24, TRAINING_W - 24, TRAINING_EXIT_GATE_Y - TRAINING_GATE_HALF_H);
  drawWallBar(
    TRAINING_W - 24,
    TRAINING_EXIT_GATE_Y + TRAINING_GATE_HALF_H,
    TRAINING_W - 24,
    TRAINING_H - 24
  );

  // Corner martial weapon banners (warm crimson-gold)
  const bannerPts: [number, number][] = [
    [220, 48],
    [700, 48],
    [1180, 48],
  ];
  for (const [bx, by] of bannerPts) {
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 16, by);
    ctx.lineTo(bx + 16, by);
    ctx.lineTo(bx + 16, by + 34);
    ctx.lineTo(bx, by + 44);
    ctx.lineTo(bx - 16, by + 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(bx, by + 18, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedTrainingBackdrop = off;
  cachedTrainingTexVer = texVer;
  return off;
}

export function drawTrainingFloor2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  elapsed: number
) {
  const backdrop = getTrainingBackdrop();
  if (backdrop) {
    ctx.drawImage(backdrop, 0, 0, worldW, worldH);
  }

  // Subtle glowing martial arena emblem at center
  const cx = worldW / 2;
  const cy = worldH / 2;
  const pulse = 0.8 + Math.sin(elapsed * 2.2) * 0.12;
  ctx.save();
  ctx.strokeStyle = `rgba(251, 191, 36, ${0.28 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawStrawDummy2D(
  ctx: CanvasRenderingContext2D,
  m: MonsterState,
  elapsed: number,
  drawScale = m.scale
) {
  const hitWobble =
    m.hitFlash > 0
      ? Math.sin(elapsed * 65 + m.id) * 0.16 * Math.min(1, m.hitFlash * 6)
      : (m.slowTimer > 0 ? Math.sin(elapsed * 1.4 + m.id) * 0.02 : Math.sin(elapsed * 2.2 + m.id) * 0.03);

  ctx.save();
  ctx.scale(drawScale, drawScale);

  // Wooden base stand
  ctx.fillStyle = '#5c3a21';
  ctx.strokeStyle = '#1f1209';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-16, -2, 32, 8, 3);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.rotate(hitWobble);

  // Center wooden stake
  ctx.fillStyle = '#784b2a';
  ctx.strokeStyle = '#241409';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-4.5, -58, 9, 58, 2);
  ctx.fill();
  ctx.stroke();

  // Horizontal wooden arm pole + straw arm tassels
  ctx.fillStyle = '#8b5a34';
  ctx.beginPath();
  ctx.roundRect(-29, -46, 58, 6.5, 3);
  ctx.fill();
  ctx.stroke();

  // Straw tufts at left & right arm ends
  for (const dir of [-1, 1] as const) {
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(dir * 26, -45);
    ctx.lineTo(dir * 36, -50);
    ctx.lineTo(dir * 34, -43);
    ctx.lineTo(dir * 37, -37);
    ctx.lineTo(dir * 26, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Straw torso bundle
  const bodyGrad = ctx.createLinearGradient(-16, -54, 16, -16);
  bodyGrad.addColorStop(0, '#fde047');
  bodyGrad.addColorStop(0.55, '#eab308');
  bodyGrad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = m.hitFlash > 0.04 ? '#fef9c3' : bodyGrad;
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-16, -54, 32, 38, 10);
  ctx.fill();
  ctx.stroke();

  // Rope belt cinched around waist
  ctx.fillStyle = '#92400e';
  ctx.fillRect(-16, -29, 32, 4.5);

  // Target bullseye on chest
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, -40, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, -40, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -40, 2.7, 0, Math.PI * 2);
  ctx.fill();

  // Burlap Sack Head
  ctx.fillStyle = m.hitFlash > 0.04 ? '#fef9c3' : '#f3d078';
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -68, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Painted stitched target face on sack head
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 1.8;
  // Cross-stitch eyes
  for (const ex of [-5, 5]) {
    ctx.beginPath();
    ctx.moveTo(ex - 2.4, -71);
    ctx.lineTo(ex + 2.4, -67);
    ctx.moveTo(ex + 2.4, -71);
    ctx.lineTo(ex - 2.4, -67);
    ctx.stroke();
  }
  // Mouth stitch
  ctx.beginPath();
  ctx.moveTo(-5, -61);
  ctx.lineTo(5, -61);
  ctx.stroke();

  // Conical straw farmer hat atop dummy head
  ctx.fillStyle = m.isSparringDummy ? '#fb7185' : '#facc15';
  ctx.strokeStyle = m.isSparringDummy ? '#881337' : '#713f12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -77);
  ctx.lineTo(0, -93);
  ctx.lineTo(22, -77);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (m.isSparringDummy) {
    // Crimson sparring headband + wooden sparring shield on left arm & practice sword on right
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(-14, -77, 28, 4.5);

    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-28, -40, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const swing = m.attackAnimTimer > 0 ? Math.sin((m.attackAnimTimer / 0.28) * Math.PI) * 0.9 : 0;
    ctx.save();
    ctx.translate(28, -42);
    ctx.rotate(-0.4 + swing);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-2.5, -24, 5, 24, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

export function drawBookshelf2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsed: number,
  isNear: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(10, 6, 3, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 44, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Interactive proximity aura ring when player is near
  if (isNear) {
    const pulse = 0.72 + Math.sin(elapsed * 4.5) * 0.25;
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.85 * pulse})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 6, 52, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Wooden bookshelf frame
  ctx.fillStyle = '#4c2b16';
  ctx.strokeStyle = isNear ? '#fbbf24' : '#1f1006';
  ctx.lineWidth = isNear ? 2.6 : 2.2;
  ctx.beginPath();
  ctx.roundRect(-38, -68, 76, 72, 6);
  ctx.fill();
  ctx.stroke();

  // Inner recessed shelves backdrop
  ctx.fillStyle = '#26140a';
  ctx.fillRect(-31, -60, 62, 56);

  // 3 Wooden shelves + colorful martial scrolls/tomes
  const shelfYs = [-42, -23, -4];
  const spineColors = ['#ef4444', '#f59e0b', '#10b981', '#38bdf8', '#a855f7', '#eab308', '#fb7185'];
  for (let row = 0; row < shelfYs.length; row++) {
    const sy = shelfYs[row];
    for (let col = 0; col < 5; col++) {
      const bx = -28 + col * 11.5;
      const bh = 12 + ((row + col) % 3) * 1.5;
      ctx.fillStyle = spineColors[(row * 5 + col) % spineColors.length];
      ctx.fillRect(bx, sy - bh, 8.5, bh);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(bx + 1, sy - bh + 2, 6.5, 2);
    }
    ctx.fillStyle = '#784421';
    ctx.fillRect(-32, sy, 64, 4);
  }

  // Carved martial pagoda eaves cap on top
  ctx.fillStyle = '#6b3b1c';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-45, -67);
  ctx.lineTo(-34, -77);
  ctx.lineTo(34, -77);
  ctx.lineTo(45, -67);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Floating golden emblem on roof center
  const orbGlow = 0.78 + Math.sin(elapsed * 3.4) * 0.2;
  ctx.fillStyle = `rgba(253, 224, 71, ${orbGlow})`;
  ctx.beginPath();
  ctx.arc(0, -72, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Overhead readable nameplate ("Kệ Sách Võ Công")
  const labelText = 'Kệ Sách Võ Công';
  ctx.font = '700 12px "Be Vietnam Pro", system-ui, sans-serif';
  const tw = ctx.measureText(labelText).width;
  ctx.fillStyle = isNear ? 'rgba(120, 53, 15, 0.92)' : 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = isNear ? '#fbbf24' : 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-tw / 2 - 9, -104, tw + 18, 20, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, 0, -94);

  ctx.restore();
}
