import type { GraveProp } from './types.ts';

export const SMITHY_W = 1800;
export const SMITHY_H = 1500;

// Top-left connection portal inside Citadel (1600 x 1000)
export const SMITHY_GATE_CITADEL_X = 210;
export const SMITHY_GATE_CITADEL_Y = 24;
export const SMITHY_GATE_HALF_W = 68;

// Bottom entrance/return gate inside Thợ Rèn cave
export const SMITHY_EXIT_GATE_X = 900;
export const SMITHY_EXIT_GATE_Y = SMITHY_H - 44; // 1456

// Top placeholder mine portal ("Hang động thợ mỏ") inside Thợ Rèn cave
export const MINE_PORTAL_X = 900;
export const MINE_PORTAL_Y = 86;

export interface SmithyLightSource {
  x: number;
  y: number;
  radius: number;
  kind: 'torch' | 'lantern' | 'brazier';
}

export const SMITHY_LIGHTS: SmithyLightSource[] = [
  // Bottom entrance lantern posts
  { x: 790, y: 1380, radius: 220, kind: 'lantern' },
  { x: 1010, y: 1380, radius: 220, kind: 'lantern' },
  // Lower cavern path torches
  { x: 690, y: 1180, radius: 230, kind: 'torch' },
  { x: 1110, y: 1160, radius: 230, kind: 'torch' },
  // West mining alcove
  { x: 370, y: 950, radius: 240, kind: 'lantern' },
  { x: 460, y: 610, radius: 235, kind: 'torch' },
  // Central cavern forge & anvil braziers
  { x: 760, y: 840, radius: 260, kind: 'brazier' },
  { x: 1040, y: 780, radius: 245, kind: 'torch' },
  // East mining alcove
  { x: 1410, y: 920, radius: 240, kind: 'lantern' },
  { x: 1350, y: 580, radius: 235, kind: 'torch' },
  // Upper gallery leading to Hang động thợ mỏ
  { x: 690, y: 420, radius: 230, kind: 'torch' },
  { x: 1110, y: 420, radius: 230, kind: 'torch' },
  // Timber-reinforced mine mouth lanterns
  { x: 796, y: 176, radius: 250, kind: 'lantern' },
  { x: 1004, y: 176, radius: 250, kind: 'lantern' },
];

export const SMITHY_PROPS: GraveProp[] = [
  // Ore boulders & mining crates along cavern walls (leaving wide center rail & paths clear)
  { id: 751, kind: 'boulder', x: 320, y: 1060, radius: 34, scale: 1.25, variant: 0 },
  { id: 752, kind: 'boulder', x: 310, y: 680, radius: 32, scale: 1.2, variant: 1 },
  { id: 753, kind: 'boulder', x: 1490, y: 1040, radius: 34, scale: 1.25, variant: 0 },
  { id: 754, kind: 'boulder', x: 1480, y: 660, radius: 32, scale: 1.2, variant: 1 },
  { id: 755, kind: 'boulder', x: 520, y: 310, radius: 30, scale: 1.15, variant: 0 },
  { id: 756, kind: 'boulder', x: 1290, y: 310, radius: 30, scale: 1.15, variant: 1 },
  { id: 757, kind: 'tombstone', x: 620, y: 1260, radius: 24, scale: 1.0, variant: 0 },
  { id: 758, kind: 'tombstone', x: 1185, y: 1260, radius: 24, scale: 1.0, variant: 1 },
];

export function resolveSmithyTerrainCollision(ent: { x: number; y: number; radius: number }): void {
  const inBottomGate = Math.abs(ent.x - SMITHY_EXIT_GATE_X) <= SMITHY_GATE_HALF_W;
  const inNorthMouth = Math.abs(ent.x - MINE_PORTAL_X) <= 84;

  // Cave organic wall contour narrows near top & bottom exits, wider in central alcoves
  const ny = Math.max(0, Math.min(1, ent.y / SMITHY_H));
  const belly = Math.sin(ny * Math.PI); // 0 at ends, 1 in middle
  const halfSpan = 260 + belly * 520;
  const minX = SMITHY_W * 0.5 - halfSpan;
  const maxX = SMITHY_W * 0.5 + halfSpan;

  if (ent.x < minX + ent.radius) ent.x = minX + ent.radius;
  if (ent.x > maxX - ent.radius) ent.x = maxX - ent.radius;

  const minY = inNorthMouth ? 112 : 138;
  const maxY = inBottomGate ? SMITHY_H - 12 : SMITHY_H - 72;
  if (ent.y < minY + ent.radius) ent.y = minY + ent.radius;
  if (ent.y > maxY - ent.radius) ent.y = maxY - ent.radius;
}

let cachedSmithyBackdrop: HTMLCanvasElement | null = null;
let cachedLightCanvas: HTMLCanvasElement | null = null;

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getSmithyBackdrop(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedSmithyBackdrop) return cachedSmithyBackdrop;

  const off = document.createElement('canvas');
  off.width = SMITHY_W;
  off.height = SMITHY_H;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  const rand = seededRand(44881);

  // 1. Deep dark outer cave bedrock
  ctx.fillStyle = '#09080c';
  ctx.fillRect(0, 0, SMITHY_W, SMITHY_H);

  // 2. Carved cavern chamber floor
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(SMITHY_EXIT_GATE_X - 110, SMITHY_H);
  ctx.lineTo(620, 1410);
  ctx.quadraticCurveTo(220, 1220, 185, 860);
  ctx.quadraticCurveTo(175, 480, 460, 220);
  ctx.lineTo(780, 125);
  ctx.lineTo(MINE_PORTAL_X - 96, 60);
  ctx.lineTo(MINE_PORTAL_X + 96, 60);
  ctx.lineTo(1020, 125);
  ctx.lineTo(1340, 220);
  ctx.quadraticCurveTo(1625, 480, 1615, 860);
  ctx.quadraticCurveTo(1580, 1220, 1180, 1410);
  ctx.lineTo(SMITHY_EXIT_GATE_X + 110, SMITHY_H);
  ctx.closePath();

  const floorGrad = ctx.createRadialGradient(900, 780, 90, 900, 760, 820);
  floorGrad.addColorStop(0, '#322824');
  floorGrad.addColorStop(0.55, '#221c1a');
  floorGrad.addColorStop(1, '#120f12');
  ctx.fillStyle = floorGrad;
  ctx.fill();
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#1b1619';
  ctx.stroke();
  ctx.clip();

  // Subtle cavern stone grain & slate patches
  for (let i = 0; i < 420; i++) {
    const px = 140 + rand() * (SMITHY_W - 280);
    const py = 70 + rand() * (SMITHY_H - 140);
    const rx = 14 + rand() * 44;
    const ry = rx * (0.55 + rand() * 0.35);
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(68, 56, 50, 0.20)' : 'rgba(12, 10, 14, 0.26)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central compacted walkway + wooden minecart rail ties from south entrance to north mine mouth
  const pathGrad = ctx.createLinearGradient(0, SMITHY_H, 0, 80);
  pathGrad.addColorStop(0, '#3e3129');
  pathGrad.addColorStop(0.5, '#352a24');
  pathGrad.addColorStop(1, '#2b221e');
  ctx.fillStyle = pathGrad;
  ctx.fillRect(834, 90, 132, SMITHY_H - 90);

  // Side gravel work trails to left and right mining alcoves
  ctx.strokeStyle = 'rgba(72, 57, 46, 0.72)';
  ctx.lineWidth = 66;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(860, 860);
  ctx.quadraticCurveTo(600, 910, 390, 940);
  ctx.moveTo(940, 820);
  ctx.quadraticCurveTo(1180, 860, 1400, 900);
  ctx.moveTo(860, 560);
  ctx.quadraticCurveTo(650, 590, 470, 610);
  ctx.moveTo(940, 540);
  ctx.quadraticCurveTo(1140, 560, 1340, 580);
  ctx.stroke();

  // Wooden railway sleepers (tà vẹt)
  ctx.fillStyle = '#4a3220';
  ctx.strokeStyle = '#1b110b';
  ctx.lineWidth = 1.4;
  for (let ry = 136; ry <= SMITHY_H - 60; ry += 28) {
    ctx.fillRect(866, ry - 4, 68, 8);
    ctx.strokeRect(866, ry - 4, 68, 8);
  }
  // Twin iron rails
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(878, 120);
  ctx.lineTo(878, SMITHY_H - 46);
  ctx.moveTo(922, 120);
  ctx.lineTo(922, SMITHY_H - 46);
  ctx.stroke();

  // Central stone smithy floor pad
  ctx.fillStyle = '#332b29';
  ctx.strokeStyle = '#1a1514';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(900, 820, 185, 118, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // 3. Jagged natural rock formations along cave perimeter + glinting ore veins
  const rockAnchors: { x: number; y: number; r: number; oreColor?: string }[] = [
    { x: 240, y: 980, r: 62, oreColor: '#f59e0b' },
    { x: 220, y: 780, r: 58, oreColor: '#38bdf8' },
    { x: 290, y: 510, r: 66, oreColor: '#d97706' },
    { x: 470, y: 260, r: 64, oreColor: '#94a3b8' },
    { x: 680, y: 145, r: 54, oreColor: '#facc15' },
    { x: 1120, y: 145, r: 54, oreColor: '#facc15' },
    { x: 1330, y: 260, r: 64, oreColor: '#38bdf8' },
    { x: 1510, y: 510, r: 66, oreColor: '#d97706' },
    { x: 1575, y: 780, r: 58, oreColor: '#94a3b8' },
    { x: 1555, y: 980, r: 62, oreColor: '#f59e0b' },
    { x: 540, y: 1360, r: 64 },
    { x: 1260, y: 1360, r: 64 },
  ];

  for (const rk of rockAnchors) {
    ctx.save();
    ctx.translate(rk.x, rk.y);
    ctx.fillStyle = '#252026';
    ctx.strokeStyle = '#0f0c11';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-rk.r, 10);
    ctx.lineTo(-rk.r * 0.65, -rk.r * 0.72);
    ctx.lineTo(0, -rk.r * 0.92);
    ctx.lineTo(rk.r * 0.75, -rk.r * 0.58);
    ctx.lineTo(rk.r, 15);
    ctx.lineTo(rk.r * 0.4, rk.r * 0.52);
    ctx.lineTo(-rk.r * 0.5, rk.r * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (rk.oreColor) {
      ctx.fillStyle = rk.oreColor;
      ctx.beginPath();
      ctx.arc(-rk.r * 0.22, -rk.r * 0.18, 6.5, 0, Math.PI * 2);
      ctx.arc(rk.r * 0.28, -rk.r * 0.08, 5, 0, Math.PI * 2);
      ctx.arc(0, rk.r * 0.14, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Static minecart parked near the west rail spur & anvil near center
  ctx.save();
  ctx.translate(765, 812);
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-22, -12, 44, 24, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-15, -7, 30, 12);
  ctx.restore();

  cachedSmithyBackdrop = off;
  return off;
}

export function drawSmithyGateArch2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  variant: 'citadel_entry' | 'cave_exit' | 'mine_next',
  openAmt: number,
  elapsed: number
) {
  ctx.save();
  ctx.translate(x, y);

  if (variant === 'mine_next') {
    // Timber-reinforced rough stone arch ("Hang động thợ mỏ")
    // Deep black cavern void inside arch
    ctx.fillStyle = '#050407';
    ctx.beginPath();
    ctx.arc(0, 6, 62, Math.PI, 0);
    ctx.lineTo(62, 34);
    ctx.lineTo(-62, 34);
    ctx.closePath();
    ctx.fill();

    // Jagged cave rock surround
    ctx.fillStyle = '#2d262b';
    ctx.strokeStyle = '#0f0c11';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-88, 36);
    ctx.lineTo(-92, -32);
    ctx.lineTo(-54, -76);
    ctx.lineTo(0, -88);
    ctx.lineTo(54, -76);
    ctx.lineTo(92, -32);
    ctx.lineTo(88, 36);
    ctx.lineTo(62, 36);
    ctx.lineTo(62, 4);
    ctx.arc(0, 4, 62, 0, Math.PI, true);
    ctx.lineTo(-62, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy timber pillars, crossbeam & diagonal struts bracing the tunnel
    ctx.fillStyle = '#6b4226';
    ctx.strokeStyle = '#23140b';
    ctx.lineWidth = 2.2;
    // Left & right massive timber posts
    ctx.fillRect(-72, -56, 18, 92);
    ctx.strokeRect(-72, -56, 18, 92);
    ctx.fillRect(54, -56, 18, 92);
    ctx.strokeRect(54, -56, 18, 92);
    // Heavy overhead timber header beam
    ctx.fillStyle = '#7c4d2b';
    ctx.fillRect(-82, -68, 164, 18);
    ctx.strokeRect(-82, -68, 164, 18);
    // Diagonal timber braces
    ctx.fillStyle = '#5c381f';
    ctx.beginPath();
    ctx.moveTo(-54, -50);
    ctx.lineTo(-26, -50);
    ctx.lineTo(-54, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(54, -50);
    ctx.lineTo(26, -50);
    ctx.lineTo(54, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wooden signboard reading "Hang động thợ mỏ"
    ctx.fillStyle = '#3f2614';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-86, -104, 172, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 13px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -90);
    ctx.restore();
    return;
  }

  // Citadel entry portal or Cave bottom exit portal
  const pulse = 0.78 + 0.22 * Math.sin(elapsed * 3.2);
  const glow = ctx.createRadialGradient(0, 6, 8, 0, 6, 74);
  glow.addColorStop(0, `rgba(251, 191, 36, ${(0.28 + openAmt * 0.24) * pulse})`);
  glow.addColorStop(0.6, 'rgba(234, 88, 12, 0.14)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 6, 74, 0, Math.PI * 2);
  ctx.fill();

  // Stone cave arch
  ctx.fillStyle = variant === 'citadel_entry' ? '#1c1917' : '#0b090e';
  ctx.beginPath();
  ctx.arc(0, 12, 48, Math.PI, 0);
  ctx.lineTo(48, 28);
  ctx.lineTo(-48, 28);
  ctx.closePath();
  ctx.fill();

  // Carved stone pillar frame
  ctx.fillStyle = '#57534e';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2.4;
  ctx.fillRect(-66, -34, 18, 64);
  ctx.strokeRect(-66, -34, 18, 64);
  ctx.fillRect(48, -34, 18, 64);
  ctx.strokeRect(48, -34, 18, 64);
  ctx.fillStyle = '#44403c';
  ctx.beginPath();
  ctx.roundRect(-72, -46, 144, 18, 5);
  ctx.fill();
  ctx.stroke();

  // Portal shimmer swirl inside arch
  ctx.strokeStyle = `rgba(251, 191, 36, ${0.5 + openAmt * 0.45})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 6, 30, 16, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Wooden signboard
  ctx.fillStyle = 'rgba(28, 18, 12, 0.94)';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-62, -76, 124, 24, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 12px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, -64);

  ctx.restore();
}

export function drawSmithyFloor2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  elapsed: number,
  gateOpen: number
) {
  const backdrop = getSmithyBackdrop();
  if (backdrop) {
    ctx.drawImage(backdrop, 0, 0, worldW, worldH);
  }

  // Animated torches, lanterns & forge braziers
  for (let i = 0; i < SMITHY_LIGHTS.length; i++) {
    const l = SMITHY_LIGHTS[i];
    const flicker =
      0.86 +
      0.08 * Math.sin(elapsed * 9.5 + i * 2.1) +
      0.06 * Math.cos(elapsed * 14.2 + i * 1.7);

    // Warm ground pool
    const grad = ctx.createRadialGradient(l.x, l.y, 6, l.x, l.y, l.radius * flicker);
    grad.addColorStop(0, l.kind === 'brazier' ? 'rgba(251, 146, 60, 0.36)' : 'rgba(251, 191, 36, 0.28)');
    grad.addColorStop(0.45, 'rgba(234, 88, 12, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.radius * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Fixture post & flame
    ctx.save();
    ctx.translate(l.x, l.y);
    if (l.kind === 'brazier') {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(0, -2, 8 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, -4, 4.2 * flicker, 0, Math.PI * 2);
      ctx.fill();
    } else if (l.kind === 'lantern') {
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(-3, -24, 6, 26);
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#1c120c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-6, -34, 12, 13, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#4b311e';
      ctx.fillRect(-2.5, -22, 5, 24);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(0, -25, 5.5 * flicker, 8 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, -24, 3 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Bottom return gate & North mine placeholder gate
  drawSmithyGateArch2D(
    ctx,
    SMITHY_EXIT_GATE_X,
    SMITHY_EXIT_GATE_Y,
    'Về Tòa Thành',
    'cave_exit',
    gateOpen,
    elapsed
  );
  drawSmithyGateArch2D(
    ctx,
    MINE_PORTAL_X,
    MINE_PORTAL_Y,
    'Hang động thợ mỏ',
    'mine_next',
    0,
    elapsed
  );
}

export function drawSmithyLighting2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  playerX: number,
  playerY: number,
  elapsed: number
) {
  if (typeof document === 'undefined') return;
  const SCALE = 0.25;
  const lw = Math.round(worldW * SCALE);
  const lh = Math.round(worldH * SCALE);
  if (!cachedLightCanvas || cachedLightCanvas.width !== lw || cachedLightCanvas.height !== lh) {
    cachedLightCanvas = document.createElement('canvas');
    cachedLightCanvas.width = lw;
    cachedLightCanvas.height = lh;
  }
  const lctx = cachedLightCanvas.getContext('2d');
  if (!lctx) return;

  lctx.save();
  lctx.clearRect(0, 0, lw, lh);
  // Natural cave shadow veil (keeps dark corners deep & moody while letting lanterns pierce through)
  lctx.fillStyle = 'rgba(6, 5, 10, 0.72)';
  lctx.fillRect(0, 0, lw, lh);

  lctx.globalCompositeOperation = 'destination-out';
  // Cut warm soft holes at every torch & lantern
  for (let i = 0; i < SMITHY_LIGHTS.length; i++) {
    const l = SMITHY_LIGHTS[i];
    const flicker = 0.92 + 0.08 * Math.sin(elapsed * 8.4 + i * 1.9);
    const lx = l.x * SCALE;
    const ly = l.y * SCALE;
    const lr = l.radius * 1.15 * flicker * SCALE;
    const cut = lctx.createRadialGradient(lx, ly, lr * 0.14, lx, ly, lr);
    cut.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
    cut.addColorStop(0.55, 'rgba(0, 0, 0, 0.58)');
    cut.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lctx.fillStyle = cut;
    lctx.beginPath();
    lctx.arc(lx, ly, lr, 0, Math.PI * 2);
    lctx.fill();
  }

  // Personal miner lantern aura around player so the character is always readable
  const px = playerX * SCALE;
  const py = playerY * SCALE;
  const pr = 195 * SCALE;
  const pCut = lctx.createRadialGradient(px, py, pr * 0.18, px, py, pr);
  pCut.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
  pCut.addColorStop(0.6, 'rgba(0, 0, 0, 0.48)');
  pCut.addColorStop(1, 'rgba(0, 0, 0, 0)');
  lctx.fillStyle = pCut;
  lctx.beginPath();
  lctx.arc(px, py, pr, 0, Math.PI * 2);
  lctx.fill();
  lctx.restore();

  ctx.save();
  ctx.drawImage(cachedLightCanvas, 0, 0, worldW, worldH);
  ctx.restore();
}

export function drawSmithyBats2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  elapsed: number
) {
  ctx.save();
  // 4 periodic bat flocks fluttering across upper cave passages
  const flockCount = 4;
  for (let f = 0; f < flockCount; f++) {
    const cycle = (elapsed * 0.085 + f * 0.27) % 1.45;
    if (cycle > 1) continue; // quiet gap between flocks
    const baseY = 210 + f * 245 + Math.sin(elapsed * 1.3 + f * 2) * 38;
    const dir = f % 2 === 0 ? 1 : -1;
    const startX = dir > 0 ? 220 : worldW - 220;
    const travel = (worldW - 440) * cycle * dir;

    for (let b = 0; b < 3; b++) {
      const bx = startX + travel - dir * b * 28 + Math.sin(elapsed * 4 + b) * 10;
      const by = baseY + (b - 1) * 18 + Math.cos(elapsed * 5 + b * 2) * 8;
      if (bx < 150 || bx > worldW - 150 || by < 90 || by > worldH - 120) continue;

      const flap = Math.sin(elapsed * 22 + b * 1.6 + f) * 6;
      ctx.save();
      ctx.translate(bx, by);
      // Soft shadow underneath on cave floor
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, 44, 6, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bat silhouette wings + tiny body
      ctx.fillStyle = '#1e1b2e';
      ctx.strokeStyle = '#09080f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-7, -7 - flap, -13, -1 + flap * 0.5);
      ctx.quadraticCurveTo(-6, 3, 0, 4);
      ctx.quadraticCurveTo(6, 3, 13, -1 + flap * 0.5);
      ctx.quadraticCurveTo(7, -7 - flap, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(-2, -1, 1.4, 1.4);
      ctx.fillRect(0.8, -1, 1.4, 1.4);
      ctx.restore();
    }
  }
  ctx.restore();
}
