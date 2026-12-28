import { requestQueuedImage } from './assetLoader.ts';
import type { GraveProp, MonsterCorpse, MonsterState } from './types.ts';

import { GATE_HALF_H, GRAVEYARD_GATE_Y } from './citadelRenderer.ts';

export const BOSS_TOMB_X = 2420;
export const BOSS_TOMB_Y = 290;
export const BOSS_SPAWN_X = 2420;
export const BOSS_SPAWN_Y = 470;

export const GRAVE_PROPS: GraveProp[] = [
  // Central & West quadrant (clear lane to left Citadel Gate around y = 860)
  { id: 1, kind: 'dead_tree', x: 520, y: 310, radius: 28, scale: 1.25, variant: 0 },
  { id: 2, kind: 'tombstone', x: 840, y: 420, radius: 22, scale: 1.12, variant: 0, hasWisp: true, wispColor: '#22d3ee' },
  { id: 3, kind: 'tombstone', x: 1960, y: 410, radius: 22, scale: 1.14, variant: 1, hasWisp: true, wispColor: '#c084fc' },
  { id: 4, kind: 'dead_tree', x: 2040, y: 210, radius: 28, scale: 1.28, variant: 1 },
  { id: 5, kind: 'crypt', x: 580, y: 600, radius: 36, scale: 1.16, variant: 0, hasWisp: true, wispColor: '#22d3ee' },
  { id: 6, kind: 'tombstone', x: 830, y: 1290, radius: 22, scale: 1.12, variant: 2, hasWisp: true, wispColor: '#a855f7' },
  { id: 7, kind: 'dead_tree', x: 520, y: 1420, radius: 28, scale: 1.22, variant: 0 },
  { id: 8, kind: 'tombstone', x: 1980, y: 1300, radius: 22, scale: 1.14, variant: 0, hasWisp: true, wispColor: '#22d3ee' },
  { id: 9, kind: 'dead_tree', x: 2280, y: 1400, radius: 28, scale: 1.25, variant: 1 },
  { id: 10, kind: 'boulder', x: 1120, y: 330, radius: 22, scale: 1.0, variant: 0 },
  { id: 11, kind: 'boulder', x: 1680, y: 1390, radius: 22, scale: 1.0, variant: 1 },
  { id: 12, kind: 'crypt', x: 2220, y: 860, radius: 36, scale: 1.18, variant: 1, hasWisp: true, wispColor: '#c084fc' },
  // Outer expansion props across the 3× graveyard (top-right kept wide open for Grand Boss Tomb)
  { id: 13, kind: 'crypt', x: 580, y: 1120, radius: 36, scale: 1.12, variant: 0, hasWisp: true, wispColor: '#a855f7' },
  { id: 14, kind: 'tombstone', x: 280, y: 380, radius: 22, scale: 1.1, variant: 1, hasWisp: true, wispColor: '#22d3ee' },
  { id: 15, kind: 'tombstone', x: 280, y: 1340, radius: 22, scale: 1.1, variant: 0 },
  { id: 16, kind: 'dead_tree', x: 1400, y: 240, radius: 28, scale: 1.22, variant: 1 },
  { id: 17, kind: 'dead_tree', x: 1400, y: 1480, radius: 28, scale: 1.2, variant: 0 },
  { id: 18, kind: 'tombstone', x: 1680, y: 290, radius: 22, scale: 1.14, variant: 2, hasWisp: true, wispColor: '#c084fc' },
  { id: 19, kind: 'tombstone', x: 1120, y: 1410, radius: 22, scale: 1.12, variant: 1 },
  { id: 20, kind: 'boulder', x: 2490, y: 820, radius: 24, scale: 1.05, variant: 0 },
  { id: 21, kind: 'boulder', x: 2490, y: 1140, radius: 24, scale: 1.05, variant: 1 },
  { id: 22, kind: 'tombstone', x: 2660, y: 740, radius: 22, scale: 1.12, variant: 0, hasWisp: true, wispColor: '#ef4444' },
  { id: 23, kind: 'tombstone', x: 2560, y: 1440, radius: 22, scale: 1.12, variant: 2, hasWisp: true, wispColor: '#a855f7' },
  { id: 24, kind: 'dead_tree', x: 1940, y: 690, radius: 26, scale: 1.15, variant: 0 },
  { id: 25, kind: 'dead_tree', x: 1940, y: 1030, radius: 26, scale: 1.15, variant: 1 },
  { id: 26, kind: 'boulder', x: 960, y: 1060, radius: 22, scale: 0.96, variant: 0 },
  { id: 27, kind: 'boulder', x: 960, y: 660, radius: 22, scale: 0.96, variant: 1 },
];

export interface TileDeco {
  col: number;
  row: number;
  shade: number;
  moss: boolean;
  crack: boolean;
}

// ==================== SKELETON SPRITE ASSETS ====================
interface SkelEntry {
  img: HTMLImageElement;
  ready: boolean;
}

function loadSkelSprite(src: string, priority: number): SkelEntry {
  const entry: SkelEntry = {
    img: {} as HTMLImageElement,
    ready: false,
  };
  if (typeof Image !== 'undefined') {
    entry.img = requestQueuedImage(src, priority, (ok) => {
      if (ok) entry.ready = true;
    });
  }
  return entry;
}

const SKEL_SPRITES: Record<MonsterState['tier'], SkelEntry> = {
  normal: loadSkelSprite('/sprites/skel_normal.png', 0),
  elite: loadSkelSprite('/sprites/skel_elite.png', 2),
  sub_boss: loadSkelSprite('/sprites/skel_subboss.png', 2),
  boss: loadSkelSprite('/sprites/skel_boss.png', 2),
};

// ==================== CACHED PAINTERLY GRAVEYARD BACKDROP ====================
let cachedBackdrop: HTMLCanvasElement | null = null;
let cachedW = 0;
let cachedH = 0;

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawFlagstone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rand: () => number
) {
  const jx = (rand() - 0.5) * 4;
  const jy = (rand() - 0.5) * 4;
  const shade = Math.round(52 + rand() * 22);
  const mossTint = rand() > 0.45 ? 10 : 4;

  ctx.save();
  ctx.translate(x + jx, y + jy);
  ctx.rotate((rand() - 0.5) * 0.08);

  // Stone base shadow
  ctx.fillStyle = '#0e1416';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 2, -h / 2 + 3, w, h, 7);
  ctx.fill();

  // Weathered mossy slab body
  const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  grad.addColorStop(0, `rgb(${shade + 8}, ${shade + 14 + mossTint}, ${shade + 10})`);
  grad.addColorStop(1, `rgb(${shade - 10}, ${shade - 4 + mossTint}, ${shade - 6})`);
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#141c1d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 6);
  ctx.fill();
  ctx.stroke();

  // Bevel highlight on top edge
  ctx.strokeStyle = 'rgba(182, 206, 198, 0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 5, -h / 2 + 2.5);
  ctx.lineTo(w / 2 - 5, -h / 2 + 2.5);
  ctx.stroke();

  // Crack or moss patch
  if (rand() > 0.52) {
    ctx.fillStyle = 'rgba(72, 108, 66, 0.45)';
    ctx.beginPath();
    ctx.ellipse((rand() - 0.5) * w * 0.45, (rand() - 0.5) * h * 0.45, 7 + rand() * 8, 4 + rand() * 5, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (rand() > 0.65) {
    ctx.strokeStyle = 'rgba(10, 14, 15, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.25, -h * 0.15);
    ctx.lineTo(0, h * 0.05);
    ctx.lineTo(w * 0.22, -h * 0.05);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPuddle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Muddy puddle rim
  ctx.fillStyle = 'rgba(18, 22, 19, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx + 6, ry + 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Moonlit rainwater reflection
  const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
  g.addColorStop(0, 'rgba(62, 92, 108, 0.68)');
  g.addColorStop(0.5, 'rgba(116, 156, 174, 0.55)');
  g.addColorStop(1, 'rgba(42, 66, 80, 0.64)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(165, 205, 222, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.15, -ry * 0.15, rx * 0.62, ry * 0.48, 0, Math.PI * 1.05, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

function drawThornyVines(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rand: () => number
) {
  const steps = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 36));
  ctx.save();
  ctx.strokeStyle = '#2d291f';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mx = x1 + (x2 - x1) * t + Math.sin(t * Math.PI * 5) * 9;
    const my = y1 + (y2 - y1) * t + Math.cos(t * Math.PI * 5) * 9;
    ctx.lineTo(mx, my);
  }
  ctx.stroke();

  // Mossy leaves & thorns along vine
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const lx = x1 + (x2 - x1) * t + (rand() - 0.5) * 14;
    const ly = y1 + (y2 - y1) * t + (rand() - 0.5) * 14;
    ctx.fillStyle = rand() > 0.35 ? '#485d3c' : '#6c4d32';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 5, 2.5, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOverhangingBorderTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  inwardAngle: number,
  len: number,
  rand: () => number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(inwardAngle);

  const drawBranch = (bx: number, by: number, ang: number, blen: number, bw: number, depth: number) => {
    if (depth <= 0 || blen < 12) return;
    const ex = bx + Math.cos(ang) * blen;
    const ey = by + Math.sin(ang) * blen;
    const cx = (bx + ex) * 0.5 + (rand() - 0.5) * blen * 0.35;
    const cy = (by + ey) * 0.5 + (rand() - 0.5) * blen * 0.35;

    ctx.strokeStyle = '#090b0d';
    ctx.lineWidth = bw + 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();

    ctx.strokeStyle = '#242529';
    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();

    drawBranch(ex, ey, ang - 0.38 - rand() * 0.25, blen * 0.68, bw * 0.65, depth - 1);
    drawBranch(ex, ey, ang + 0.36 + rand() * 0.25, blen * 0.65, bw * 0.62, depth - 1);
  };

  drawBranch(0, 0, 0, len, 13, 4);
  ctx.restore();
}

function getGraveyardBackdropCanvas(worldW: number, worldH: number, tiles: TileDeco[]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedBackdrop && cachedW === worldW && cachedH === worldH) {
    return cachedBackdrop;
  }

  const off = document.createElement('canvas');
  off.width = worldW;
  off.height = worldH;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  const rand = seededRand(9142026);

  // 1. Dark Damp Graveyard Earth Base
  const baseGrad = ctx.createRadialGradient(worldW * 0.5, worldH * 0.5, 80, worldW * 0.5, worldH * 0.5, worldW * 0.65);
  baseGrad.addColorStop(0, '#2a332a');
  baseGrad.addColorStop(0.55, '#202821');
  baseGrad.addColorStop(1, '#121817');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, worldW, worldH);

  // 2. Patchy Moss & Damp Mud Texture across Ground
  for (const t of tiles) {
    const cx = t.col * 64 + 32;
    const cy = t.row * 64 + 32;
    if (t.shade > 0.35) {
      ctx.fillStyle = t.shade > 0.65 ? 'rgba(48, 68, 46, 0.36)' : 'rgba(30, 26, 22, 0.38)';
      ctx.beginPath();
      ctx.ellipse(cx + (rand() - 0.5) * 20, cy + (rand() - 0.5) * 20, 28 + rand() * 18, 18 + rand() * 12, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Small grass blades
    if (rand() > 0.48) {
      ctx.strokeStyle = 'rgba(72, 102, 62, 0.5)';
      ctx.lineWidth = 1.6;
      const gx = cx + (rand() - 0.5) * 34;
      const gy = cy + (rand() - 0.5) * 34;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 4, gy - 9);
      ctx.moveTo(gx + 2, gy);
      ctx.lineTo(gx + 6, gy - 8);
      ctx.stroke();
    }
  }

  // 3. Rainwater Puddles scaled across the 3× graveyard
  const puddles: [number, number, number, number, number][] = [
    [760, 560, 62, 30, -0.18],
    [1860, 550, 64, 30, 0.22],
    [790, 1140, 56, 28, 0.14],
    [1890, 1120, 66, 30, -0.12],
    [1220, 220, 54, 24, 0.08],
    [1640, 1490, 62, 28, -0.15],
    [420, 740, 52, 24, 0.1],
    [2440, 780, 58, 28, -0.16],
    [2380, 1060, 50, 22, 0.19],
  ];
  for (const [px, py, rx, ry, rot] of puddles) {
    drawPuddle(ctx, px, py, rx, ry, rot);
  }

  // 4. Winding / Cross-Shaped Mossy Stone Flagstone Avenue
  // Vertical avenue stones
  for (let y = 44; y <= worldH - 44; y += 38) {
    const waveX = Math.sin(y * 0.011) * 18;
    for (let xOff = -88; xOff <= 88; xOff += 44) {
      if (Math.abs(xOff) > 65 && rand() > 0.65) continue;
      drawFlagstone(ctx, worldW * 0.5 + waveX + xOff, y, 39 + rand() * 8, 33 + rand() * 6, rand);
    }
  }
  // Horizontal avenue stones
  for (let x = 44; x <= worldW - 44; x += 42) {
    if (Math.abs(x - worldW * 0.5) < 92) continue;
    const waveY = Math.cos(x * 0.009) * 14;
    for (let yOff = -66; yOff <= 66; yOff += 38) {
      if (Math.abs(yOff) > 48 && rand() > 0.62) continue;
      drawFlagstone(ctx, x, worldH * 0.5 + waveY + yOff, 39 + rand() * 8, 33 + rand() * 6, rand);
    }
  }

  // 5. Open Dug Grave Mounds near Tombstones
  const dugGraves: [number, number, number][] = [
    [855, 480, 0.12],
    [1940, 465, -0.15],
    [840, 1345, -0.08],
    [1965, 1355, 0.18],
    [295, 440, 0.1],
    [2540, 340, -0.12],
  ];
  for (const [gx, gy, rot] of dugGraves) {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(rot);
    ctx.fillStyle = '#1b1613';
    ctx.strokeStyle = '#332922';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-24, -12, 48, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 6. Perimeter Wrought-Iron Spiked Fence (leaving an opening on the LEFT edge for the Citadel Gate)
  const gTop = GRAVEYARD_GATE_Y - GATE_HALF_H - 96;
  const gBot = GRAVEYARD_GATE_Y + GATE_HALF_H + 96;

  ctx.strokeStyle = '#0f1318';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(18, gTop);
  ctx.lineTo(18, 18);
  ctx.lineTo(worldW - 18, 18);
  ctx.lineTo(worldW - 18, worldH - 18);
  ctx.lineTo(18, worldH - 18);
  ctx.lineTo(18, gBot);
  ctx.stroke();

  ctx.strokeStyle = '#2d3743';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(32, gTop);
  ctx.lineTo(32, 32);
  ctx.lineTo(worldW - 32, 32);
  ctx.lineTo(worldW - 32, worldH - 32);
  ctx.lineTo(32, worldH - 32);
  ctx.lineTo(32, gBot);
  ctx.stroke();

  // Fence spikes & corner stone posts
  ctx.fillStyle = '#3e4a59';
  for (let x = 44; x <= worldW - 44; x += 36) {
    ctx.fillRect(x - 2, 22, 4, 18);
    ctx.fillRect(x - 2, worldH - 40, 4, 18);
  }
  for (let y = 44; y <= worldH - 44; y += 36) {
    if (y < gTop || y > gBot) {
      ctx.fillRect(22, y - 2, 18, 4);
    }
    ctx.fillRect(worldW - 40, y - 2, 18, 4);
  }

  // Thorny vines crawling along perimeter fences
  drawThornyVines(ctx, 40, 38, worldW - 40, 38, rand);
  drawThornyVines(ctx, 40, worldH - 38, worldW - 40, worldH - 38, rand);
  drawThornyVines(ctx, 38, 40, 38, gTop, rand);
  drawThornyVines(ctx, 38, gBot, 38, worldH - 40, rand);
  drawThornyVines(ctx, worldW - 38, 40, worldW - 38, worldH - 40, rand);

  // 7. Overarching Gnarled Dead Tree Branches Framing Map Edges & Corners (clear of Left Gate)
  const borderTrees: [number, number, number, number][] = [
    [25, 25, 0.72, 96],
    [440, 20, 1.45, 80],
    [worldW - 440, 20, 1.72, 80],
    [worldW - 25, 25, 2.42, 98],
    [25, worldH - 25, -0.72, 94],
    [460, worldH - 20, -1.42, 76],
    [worldW - 460, worldH - 20, -1.72, 78],
    [worldW - 25, worldH - 25, -2.42, 96],
    [20, 310, 0.1, 74],
    [20, worldH - 310, -0.1, 74],
    [worldW - 20, 420, Math.PI - 0.1, 76],
    [worldW - 20, worldH - 420, Math.PI + 0.1, 76],
  ];
  for (const [tx, ty, ang, blen] of borderTrees) {
    drawOverhangingBorderTree(ctx, tx, ty, ang, blen, rand);
  }

  cachedBackdrop = off;
  cachedW = worldW;
  cachedH = worldH;
  return off;
}

export function drawGraveyardFloor2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  tiles: TileDeco[],
  elapsed: number
) {
  const backdrop = getGraveyardBackdropCanvas(worldW, worldH, tiles);
  if (backdrop) {
    ctx.drawImage(backdrop, 0, 0);
  }

  // Animated Central Haunted Seal + Drifting Cemetery Ground Mist
  const cx = worldW / 2;
  const cy = worldH / 2;
  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 210);
  grad.addColorStop(0, 'rgba(34, 211, 238, 0.11)');
  grad.addColorStop(0.55, 'rgba(168, 85, 247, 0.08)');
  grad.addColorStop(1, 'rgba(15, 23, 28, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 210, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(elapsed * 0.05);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Subtle drifting mist clouds near edges
  ctx.save();
  for (let m = 0; m < 6; m++) {
    const mx = ((elapsed * 18 + m * 290) % (worldW + 260)) - 130;
    const my = m % 2 === 0 ? 110 + (m * 43) % 120 : worldH - 120 - (m * 37) % 110;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 165);
    mg.addColorStop(0, 'rgba(148, 178, 186, 0.09)');
    mg.addColorStop(1, 'rgba(148, 178, 186, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(mx, my, 165, 65, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGraveProp2D(ctx: CanvasRenderingContext2D, prop: GraveProp, elapsed: number) {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.scale(prop.scale, prop.scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(6, 9, 13, 0.6)';
  ctx.beginPath();
  ctx.ellipse(4, 10, prop.radius * 1.18, prop.radius * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  if (prop.kind === 'tombstone') {
    // Dirt mound & moss base
    ctx.fillStyle = '#26201c';
    ctx.beginPath();
    ctx.ellipse(0, 10, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thick 3D beveled gravestone slab
    ctx.fillStyle = '#38414a';
    ctx.strokeStyle = '#0e1318';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, 6);
    ctx.lineTo(-18, -32);
    if (prop.variant === 0) ctx.quadraticCurveTo(0, -49, 18, -32);
    else if (prop.variant === 1) {
      ctx.lineTo(0, -47);
      ctx.lineTo(18, -32);
    } else {
      ctx.lineTo(-11, -42);
      ctx.lineTo(11, -42);
      ctx.lineTo(18, -32);
    }
    ctx.lineTo(18, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front weathered stone face
    ctx.fillStyle = '#53606d';
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.lineTo(-14, -29);
    ctx.quadraticCurveTo(0, -43, 14, -29);
    ctx.lineTo(14, 4);
    ctx.closePath();
    ctx.fill();

    // Etched cross & cracks
    ctx.strokeStyle = '#1f2830';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(0, -10);
    ctx.moveTo(-7, -23);
    ctx.lineTo(7, -23);
    ctx.stroke();

    // Moss & thorny vine wrapping stone
    ctx.fillStyle = 'rgba(72, 112, 70, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-9, 2, 7.5, 3.8, 0.25, 0, Math.PI * 2);
    ctx.ellipse(10, -18, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'dead_tree') {
    // Gnarled twisted tree trunk & leafless branches (matching screenshot trees!)
    ctx.strokeStyle = '#090c0f';
    ctx.fillStyle = '#25262a';
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.moveTo(-15, 10);
    ctx.quadraticCurveTo(-8, -18, -6, -46);
    ctx.lineTo(6, -46);
    ctx.quadraticCurveTo(8, -18, 16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twisted branches with dark bark outline
    const branches =
      prop.variant === 0
        ? [
            [-5, -36, -32, -58, -46, -72],
            [3, -40, 26, -64, 42, -74],
            [-2, -44, -10, -72, -18, -86],
          ]
        : [
            [-4, -34, -30, -52, -40, -70],
            [4, -38, 32, -58, 44, -72],
            [0, -44, 12, -74, 4, -88],
          ];
    ctx.lineCap = 'round';
    for (const [x0, y0, cx1, cy1, x1, y1] of branches) {
      ctx.strokeStyle = '#0b0e12';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx1, cy1, x1, y1);
      ctx.stroke();

      ctx.strokeStyle = '#2a2d33';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx1, cy1, x1, y1);
      ctx.stroke();

      ctx.strokeStyle = '#0b0e12';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo((cx1 + x1) * 0.5, (cy1 + y1) * 0.5);
      ctx.lineTo(x1 + (x1 > 0 ? 12 : -12), y1 - 10);
      ctx.stroke();
    }
  } else if (prop.kind === 'crypt') {
    // Stone mausoleum crypt with mossy roof & steps
    ctx.fillStyle = '#3b444f';
    ctx.strokeStyle = '#0e1318';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-28, -36, 56, 44);
    ctx.strokeRect(-28, -36, 56, 44);

    // Side pillars
    ctx.fillStyle = '#53606e';
    ctx.fillRect(-26, -34, 8, 40);
    ctx.fillRect(18, -34, 8, 40);

    // Gabled pediment roof
    ctx.fillStyle = '#4c5763';
    ctx.beginPath();
    ctx.moveTo(-34, -36);
    ctx.lineTo(0, -60);
    ctx.lineTo(34, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark doorway
    ctx.fillStyle = '#070a0e';
    ctx.beginPath();
    ctx.moveTo(-10, 8);
    ctx.lineTo(-10, -14);
    ctx.arc(0, -14, 10, Math.PI, 0);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();

    // Moss patches on roof
    ctx.fillStyle = 'rgba(74, 114, 72, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-10, -43, 12, 4.5, -0.38, 0, Math.PI * 2);
    ctx.ellipse(12, -39, 8, 3.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#434d57';
    ctx.strokeStyle = '#0f1419';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-19, 6);
    ctx.lineTo(-15, -14);
    ctx.lineTo(2, -19);
    ctx.lineTo(18, -9);
    ctx.lineTo(20, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(72, 112, 70, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-4, -8, 8, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eerie cyan / purple soul wisp floating near graves
  if (prop.hasWisp) {
    const col = prop.wispColor || '#22d3ee';
    const wx = Math.sin(elapsed * 2.2 + prop.id) * 9;
    const wy = -28 - Math.abs(Math.cos(elapsed * 1.7 + prop.id)) * 12;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(wx, wy, 1, wx, wy, 22);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(wx, wy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export interface DrawSkeletonOpts {
  ctx: CanvasRenderingContext2D;
  tier: MonsterState['tier'];
  facing: 1 | -1;
  walkPhase: number;
  elapsed: number;
  aiState: MonsterState['aiState'];
  attackAnimTimer: number;
  hitFlash: number;
  frozen: boolean;
  boneAuraActive: boolean;
  isMinion?: boolean;
  scale?: number;
}

export function drawSkeleton2D(opts: DrawSkeletonOpts) {
  const {
    ctx,
    tier,
    facing,
    walkPhase,
    elapsed,
    aiState,
    attackAnimTimer,
    hitFlash,
    frozen,
    boneAuraActive,
    isMinion = false,
    scale = 1,
  } = opts;

  const isBoss = tier === 'boss';
  const isHealing = aiState === 'channel_heal';
  const isAttack = aiState === 'windup' || attackAnimTimer > 0;
  const spriteEntry = SKEL_SPRITES[tier];

  ctx.save();
  ctx.scale(scale * facing, scale);

  // Subtle hover for Boss Ghost Skeleton
  const hoverOffset = isBoss ? -12 + Math.sin(elapsed * 4.2) * 5 : 0;
  const strideTilt = isAttack ? 0.14 : isHealing ? -0.05 : Math.sin(walkPhase) * 0.04;
  ctx.translate(0, hoverOffset);

  // 1. Bone Aura (Boss Skill 2): Interwoven Emerald Green + Purple Aura
  if (boneAuraActive && !isMinion) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraG = ctx.createRadialGradient(0, -36, 6, 0, -36, 46);
    auraG.addColorStop(0, 'rgba(16, 185, 129, 0.36)');
    auraG.addColorStop(0.55, 'rgba(168, 85, 247, 0.38)');
    auraG.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraG;
    ctx.beginPath();
    ctx.arc(0, -36, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -36, 30, 38, elapsed * 2.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#c084fc';
    ctx.beginPath();
    ctx.ellipse(0, -36, 30, 38, -elapsed * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Sub-Boss Skill 1: Channel Heal light purple mist aura
  if (isHealing) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const healGrad = ctx.createRadialGradient(0, -36, 6, 0, -36, 52);
    healGrad.addColorStop(0, 'rgba(216, 180, 254, 0.68)');
    healGrad.addColorStop(0.55, 'rgba(168, 85, 247, 0.38)');
    healGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = healGrad;
    ctx.beginPath();
    ctx.arc(0, -36, 52, 0, Math.PI * 2);
    ctx.fill();

    for (let hi = 0; hi < 5; hi++) {
      const hp = (elapsed * 1.8 + hi * 0.2) % 1;
      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath();
      ctx.arc(Math.sin(elapsed * 5 + hi * 2) * 20, -10 - hp * 64, 3 * (1 - hp), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Draw the REAL Extracted Skeleton Artwork Sprite!
  if (tier === 'boss' && !isMinion) {
    // Vivid crimson aura radiating behind Boss Đỏ
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const redGlow = ctx.createRadialGradient(0, -44, 6, 0, -44, 62);
    redGlow.addColorStop(0, 'rgba(239, 68, 68, 0.52)');
    redGlow.addColorStop(0.55, 'rgba(185, 28, 28, 0.25)');
    redGlow.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = redGlow;
    ctx.beginPath();
    ctx.arc(0, -44, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (tier === 'sub_boss' && !isMinion) {
    // Radiant golden aura radiating behind Boss Vàng
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const goldGlow = ctx.createRadialGradient(0, -40, 6, 0, -40, 56);
    goldGlow.addColorStop(0, 'rgba(250, 204, 21, 0.5)');
    goldGlow.addColorStop(0.55, 'rgba(217, 119, 6, 0.24)');
    goldGlow.addColorStop(1, 'rgba(217, 119, 6, 0)');
    ctx.fillStyle = goldGlow;
    ctx.beginPath();
    ctx.arc(0, -40, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.rotate(strideTilt);
  if (hitFlash > 0) {
    ctx.filter = 'brightness(2.4)';
  } else if (frozen) {
    ctx.filter = 'hue-rotate(175deg) brightness(1.18) saturate(1.15)';
  } else if (isMinion) {
    ctx.filter = 'hue-rotate(115deg) saturate(1.4) brightness(1.08)';
  } else if (tier === 'boss') {
    // Shift purple boss sprite into bold crimson red matching "Boss Đỏ"
    ctx.filter = 'hue-rotate(76deg) saturate(2.1) brightness(1.08)';
  } else if (tier === 'sub_boss') {
    ctx.filter = 'saturate(1.38) brightness(1.12)';
  }

  const drawSize = isBoss ? 104 : 92;
  if (spriteEntry.ready) {
    ctx.drawImage(spriteEntry.img, -drawSize * 0.5, -drawSize + 4, drawSize, drawSize);
  } else {
    // Minimal fallback while image loads
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -48, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

export function drawBonePile2D(ctx: CanvasRenderingContext2D, c: MonsterCorpse, elapsed: number) {
  const fadeAlpha = c.life < 1.5 ? Math.max(0, c.life / 1.5) : 1;
  const fallEase = 1 - Math.pow(1 - c.fallProg, 2);

  ctx.save();
  ctx.globalAlpha = fadeAlpha * 0.94;
  ctx.translate(c.x, c.y + 4);
  ctx.scale(c.scale, c.scale);

  // Dark dust stain on ground
  ctx.fillStyle = 'rgba(10, 12, 16, 0.5)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 26 * (0.6 + 0.4 * fallEase), 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Necromancy target dashed emerald circle if eligible
  if (c.killedByPlayer && !c.summonTried) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(16, 185, 129, ${0.48 * fadeAlpha})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 1, 28, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Scattered white bone pile (cross-bones + ribs + fallen skull)
  const drawBone = (bx: number, by: number, rot: number, len: number) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-len / 2, -2.5, len, 5, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const dropShift = (1 - fallEase) * -14;
  drawBone(-6, dropShift, 0.45 * fallEase, 24);
  drawBone(5, 2 + dropShift, -0.55 * fallEase, 22);
  drawBone(0, -3 + dropShift, 0.12 * fallEase, 18);

  // Fallen white skull resting in pile
  ctx.save();
  ctx.translate(c.facing * 8, -2 + dropShift);
  ctx.rotate(c.facing * 0.65 * fallEase);
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-2.5, -1, 1.9, 0, Math.PI * 2);
  ctx.arc(3.2, -0.5, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (Math.sin(elapsed * 4 + c.id) > 0.3) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.beginPath();
    ctx.arc(Math.sin(elapsed * 2 + c.id) * 6, -8, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function fmtTombTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

/** Grand Boss Tomb (Ngôi Mộ Lớn) in top-right corner of Graveyard with live respawn timers */
export function drawBossTombLandmark(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  subBossAlive: boolean,
  subBossCountdown: number,
  bossAlive: boolean,
  bossCountdown: number
) {
  ctx.save();
  ctx.translate(BOSS_TOMB_X, BOSS_TOMB_Y);

  // Broad ominous ritual plaza floor circle
  const pulse = 0.78 + 0.22 * Math.sin(elapsed * 2.2);
  ctx.fillStyle = 'rgba(20, 14, 18, 0.68)';
  ctx.beginPath();
  ctx.ellipse(0, 145, 225, 118, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(250, 204, 21, ${0.42 * pulse})`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 145, 218, 112, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(239, 68, 68, ${0.48 * pulse})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.ellipse(0, 145, 152, 76, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Contact shadow under monument
  ctx.fillStyle = 'rgba(5, 7, 10, 0.65)';
  ctx.beginPath();
  ctx.ellipse(0, 42, 128, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stepped stone foundation
  ctx.fillStyle = '#292524';
  ctx.strokeStyle = '#0c0a09';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-114, 12, 228, 34, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3f3a36';
  ctx.beginPath();
  ctx.roundRect(-92, -6, 184, 24, 5);
  ctx.fill();
  ctx.stroke();

  // Towering gothic main tomb slab
  const slabGrad = ctx.createLinearGradient(0, -148, 0, 2);
  slabGrad.addColorStop(0, '#57534e');
  slabGrad.addColorStop(0.55, '#3b3735');
  slabGrad.addColorStop(1, '#262322');
  ctx.fillStyle = slabGrad;
  ctx.beginPath();
  ctx.moveTo(-66, 0);
  ctx.lineTo(-66, -108);
  ctx.lineTo(-34, -146);
  ctx.lineTo(0, -162);
  ctx.lineTo(34, -146);
  ctx.lineTo(66, -108);
  ctx.lineTo(66, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Engraved gold & crimson trim border
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-54, -8);
  ctx.lineTo(-54, -102);
  ctx.lineTo(0, -144);
  ctx.lineTo(54, -102);
  ctx.lineTo(54, -8);
  ctx.closePath();
  ctx.stroke();

  // Glowing skull emblem on the monument face
  ctx.fillStyle = bossAlive ? '#ef4444' : subBossAlive ? '#facc15' : '#94a3b8';
  ctx.beginPath();
  ctx.arc(0, -96, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(-5.5, -97, 3.6, 0, Math.PI * 2);
  ctx.arc(5.5, -97, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // 4 flanking glowing braziers
  const braziers: [number, number, string][] = [
    [-108, 12, '#facc15'],
    [108, 12, '#ef4444'],
    [-154, 152, '#facc15'],
    [154, 152, '#ef4444'],
  ];
  for (const [bx, by, col] of braziers) {
    ctx.fillStyle = '#292524';
    ctx.fillRect(bx - 10, by - 18, 20, 18);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flameR = 20 + Math.sin(elapsed * 8 + bx) * 4;
    const fg = ctx.createRadialGradient(bx, by - 22, 2, bx, by - 22, flameR);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.35, col);
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(bx, by - 22, flameR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Title plaque & LIVE Respawn Timers right on the Grand Boss Tomb
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-116, -242, 232, 68, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 13px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#f8f5ee';
  ctx.fillText('NGÔI MỘ LỚN', 0, -221);

  ctx.font = '700 12px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = '#facc15';
  ctx.fillText(
    subBossAlive ? 'Boss Vàng: ĐANG SỐNG' : `Boss Vàng: ${fmtTombTimer(subBossCountdown)}`,
    0,
    -200
  );

  ctx.fillStyle = '#f87171';
  ctx.fillText(
    bossAlive ? 'Boss Đỏ: ĐANG SỐNG' : `Boss Đỏ: ${fmtTombTimer(bossCountdown)}`,
    0,
    -182
  );

  ctx.restore();
}
