import {
  getAnimeTextureVersion,
  getAnimeTilePattern,
} from './animeTextures.ts';
import type { GraveProp } from './types.ts';

export const FARM_W = 4200;
export const FARM_H = 3400;

// Connection gate in bottom-left corner of Citadel (1600 x 1000)
export const FARM_GATE_CITADEL_X = 230;
export const FARM_GATE_CITADEL_Y = 976; // CITADEL_H - 24
export const FARM_GATE_HALF_W = 68;

// Entry / Return gate inside the top-left pass of the Farm map
export const FARM_EXIT_GATE_X = 480;
export const FARM_EXIT_GATE_Y = 44;

export const FARM_PIER_X = 2990;
export const FARM_PIER_Y = 1920;

export function getFarmRiverCenterX(y: number): number {
  if (y < 640) return 3520;
  const t = y - 640;
  return 3520 + Math.sin(t * 0.0021) * 115 - Math.min(130, t * 0.045);
}

export function getFarmRiverHalfWidth(y: number): number {
  if (y < 520) return 155; // Waterfall cliff chute
  if (y < 760) {
    // Plunge pool bulge
    const p = (y - 520) / 240;
    return 155 + Math.sin(p * Math.PI) * 135 + p * 75;
  }
  const t = Math.min(1, (y - 760) / (FARM_H - 760));
  return 230 + t * 115; // Widens into a long wide river (460px -> 690px wide)
}

export function isPointInFarmRiver(x: number, y: number, margin = 0): boolean {
  // Allow standing on the wooden fishing pier extending from the left riverbank
  if (x >= 2940 && x <= 3250 && Math.abs(y - FARM_PIER_Y) <= 34) {
    return false;
  }
  const cx = getFarmRiverCenterX(y);
  const hw = getFarmRiverHalfWidth(y) + margin;
  return Math.abs(x - cx) < hw;
}

export function resolveFarmTerrainCollision(ent: { x: number; y: number; radius: number }): void {
  // 1. Prevent walking up into the sheer rocky mountain cliffs at the very top (except the entrance road pass at x = 340..630)
  const inGateDoorway = ent.x >= 412 && ent.x <= 548;
  const inEntrancePass = ent.x >= 340 && ent.x <= 630;
  const minCliffY = inGateDoorway ? 14 : inEntrancePass ? 46 : 295 + Math.sin(ent.x * 0.004) * 32;
  if (ent.y < minCliffY + ent.radius) {
    ent.y = minCliffY + ent.radius;
  }

  // 2. Keep player/entities on the left/main shore & off the deep waterfall/river water
  // (Except wooden fishing pier at y ≈ 1920)
  const onPier = ent.x >= 2940 && ent.x <= 3250 && Math.abs(ent.y - FARM_PIER_Y) <= 32;
  if (!onPier) {
    const cx = getFarmRiverCenterX(ent.y);
    const hw = getFarmRiverHalfWidth(ent.y);
    const safeLeftEdge = cx - hw - ent.radius * 0.85;
    if (ent.x > safeLeftEdge) {
      ent.x = safeLeftEdge;
    }
  }
}

export const FARM_PROPS: GraveProp[] = [
  // Mountain pine / boulder accents along the upper ridge (well clear of the pass & terraces)
  { id: 701, kind: 'boulder', x: 210, y: 315, radius: 34, scale: 1.25, variant: 0 },
  { id: 702, kind: 'dead_tree', x: 760, y: 345, radius: 22, scale: 1.18, variant: 0 },
  { id: 703, kind: 'boulder', x: 1180, y: 325, radius: 36, scale: 1.3, variant: 1 },
  { id: 704, kind: 'dead_tree', x: 1620, y: 340, radius: 22, scale: 1.15, variant: 1 },
  { id: 705, kind: 'boulder', x: 2180, y: 335, radius: 38, scale: 1.35, variant: 0 },
  { id: 706, kind: 'dead_tree', x: 2680, y: 350, radius: 22, scale: 1.2, variant: 0 },
  // Shade trees along the far left & bottom pasture perimeter (leaving central meadow vast & open)
  { id: 707, kind: 'dead_tree', x: 220, y: 1560, radius: 24, scale: 1.25, variant: 1 },
  { id: 708, kind: 'dead_tree', x: 240, y: 2460, radius: 26, scale: 1.35, variant: 0 },
  { id: 709, kind: 'dead_tree', x: 540, y: 3080, radius: 26, scale: 1.3, variant: 1 },
  { id: 710, kind: 'dead_tree', x: 1560, y: 3160, radius: 26, scale: 1.35, variant: 0 },
  { id: 711, kind: 'dead_tree', x: 2480, y: 3060, radius: 26, scale: 1.3, variant: 1 },
  { id: 712, kind: 'boulder', x: 2890, y: 740, radius: 30, scale: 1.15, variant: 0 },
];

let cachedFarmBackdrop: HTMLCanvasElement | null = null;
let cachedFarmTexVer = -1;

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getFarmBackdrop(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const texVer = getAnimeTextureVersion();
  if (cachedFarmBackdrop && cachedFarmTexVer === texVer) return cachedFarmBackdrop;

  // Render at 0.5x resolution (2100x1700) so mobile devices handle the giant map smoothly
  const SCALE = 0.5;
  const off = document.createElement('canvas');
  off.width = Math.round(FARM_W * SCALE);
  off.height = Math.round(FARM_H * SCALE);
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  ctx.scale(SCALE, SCALE);
  const rand = seededRand(90210);

  // 1. Hand-painted seamless Anime meadow texture + sunlit vertical atmospheric gradient
  const meadowPat = getAnimeTilePattern(ctx, 'farm_meadow', 1.15);
  if (meadowPat) {
    ctx.fillStyle = meadowPat;
    ctx.fillRect(0, 0, FARM_W, FARM_H);
  }
  const baseGrad = ctx.createLinearGradient(0, 0, 0, FARM_H);
  if (meadowPat) {
    baseGrad.addColorStop(0, 'rgba(71, 85, 105, 0.85)');
    baseGrad.addColorStop(0.11, 'rgba(88, 105, 90, 0.45)');
    baseGrad.addColorStop(0.24, 'rgba(255, 245, 200, 0.14)');
    baseGrad.addColorStop(0.64, 'rgba(134, 239, 172, 0.06)');
    baseGrad.addColorStop(1, 'rgba(22, 101, 52, 0.18)');
  } else {
    baseGrad.addColorStop(0, '#475569');
    baseGrad.addColorStop(0.11, '#58695a');
    baseGrad.addColorStop(0.24, '#5a8247');
    baseGrad.addColorStop(0.42, '#628e46');
    baseGrad.addColorStop(0.64, '#528c3e');
    baseGrad.addColorStop(1, '#3f7b33');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, FARM_W, FARM_H);

  // 2. TOP MOUNTAIN RANGE (y = 0 .. 410): layered alpine peaks, cliffs & stone ridges
  const mountainGrad = ctx.createLinearGradient(0, 0, 0, 420);
  mountainGrad.addColorStop(0, '#334155');
  mountainGrad.addColorStop(0.55, '#475569');
  mountainGrad.addColorStop(1, 'rgba(71, 85, 105, 0)');
  ctx.fillStyle = mountainGrad;
  ctx.fillRect(0, 0, FARM_W, 420);

  // Layered jagged mountain ridge silhouettes across top border
  const peaks: [number, number, number, string][] = [
    [160, 0, 420, '#3b4859'],
    [760, 0, 520, '#445264'],
    [1360, 0, 580, '#394657'],
    [1980, 0, 620, '#475569'],
    [2620, 0, 580, '#3e4c5e'],
    [3250, 0, 680, '#334155'],
    [3920, 0, 540, '#2d3a4b'],
  ];
  for (const [px, py, w, col] of peaks) {
    ctx.fillStyle = col;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px - w * 0.55, py);
    ctx.lineTo(px - w * 0.16, py + 245);
    ctx.lineTo(px + w * 0.04, py + 295);
    ctx.lineTo(px + w * 0.55, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit ridge facet
    ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
    ctx.beginPath();
    ctx.moveTo(px - w * 0.55, py);
    ctx.lineTo(px - w * 0.16, py + 245);
    ctx.lineTo(px - w * 0.04, py);
    ctx.closePath();
    ctx.fill();
  }

  // Soft cliff ledge line separating high peaks from gentle slope
  ctx.fillStyle = '#57534e';
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 315);
  for (let x = 0; x <= FARM_W; x += 120) {
    const notch = x >= 330 && x <= 630 ? -245 : Math.sin(x * 0.004) * 32;
    ctx.lineTo(x, 305 + notch);
  }
  ctx.lineTo(FARM_W, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
  ctx.fill();
  ctx.stroke();

  // Mountain Pass dirt road descending cleanly from the Farm Entrance Gate (480, 44) -> Farming Basin
  ctx.save();
  ctx.strokeStyle = '#9c7853';
  ctx.lineWidth = 136;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(FARM_EXIT_GATE_X, 20);
  ctx.bezierCurveTo(475, 420, 620, 740, 610, 1220);
  ctx.lineTo(610, 2060);
  ctx.stroke();

  ctx.strokeStyle = '#b68f66';
  ctx.lineWidth = 98;
  ctx.stroke();

  // Subtle wagon wheel tracks & gravel dots along road
  ctx.strokeStyle = 'rgba(104, 72, 43, 0.34)';
  ctx.lineWidth = 8;
  ctx.setLineDash([28, 18]);
  ctx.beginPath();
  ctx.moveTo(FARM_EXIT_GATE_X - 18, 40);
  ctx.bezierCurveTo(457, 420, 602, 740, 592, 1220);
  ctx.lineTo(592, 2060);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3. TERRACED FIELDS (Ruộng bậc thang: y = 450 .. 1150, x = 760 .. 3100)
  const terraceTiers = 6;
  const terraceStartY = 470;
  const terraceStepY = 112;
  for (let t = 0; t < terraceTiers; t++) {
    const ty = terraceStartY + t * terraceStepY;
    const xLeft = 740 - t * 18;
    const xRight = 3040 + (t % 2) * 30;

    // Gentle earthen retaining terrace lip / slope shadow
    ctx.fillStyle = t % 2 === 0 ? '#5c7f3b' : '#6a8e42';
    ctx.strokeStyle = '#4a3a26';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(xLeft, ty);
    ctx.bezierCurveTo(
      xLeft + (xRight - xLeft) * 0.32,
      ty + 26 + Math.sin(t) * 14,
      xLeft + (xRight - xLeft) * 0.68,
      ty - 18 + Math.cos(t) * 14,
      xRight,
      ty + 10
    );
    ctx.lineTo(xRight, ty + terraceStepY + 12);
    ctx.bezierCurveTo(
      xLeft + (xRight - xLeft) * 0.68,
      ty + terraceStepY - 12,
      xLeft + (xRight - xLeft) * 0.32,
      ty + terraceStepY + 26,
      xLeft,
      ty + terraceStepY
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft terraced paddy water / sunlit contour strip inside each tier
    ctx.fillStyle =
      t < 2
        ? 'rgba(134, 239, 172, 0.14)'
        : t < 4
          ? 'rgba(163, 230, 53, 0.14)'
          : 'rgba(250, 204, 21, 0.12)';
    ctx.beginPath();
    ctx.moveTo(xLeft + 24, ty + 14);
    ctx.bezierCurveTo(
      xLeft + (xRight - xLeft) * 0.32,
      ty + 38 + Math.sin(t) * 14,
      xLeft + (xRight - xLeft) * 0.68,
      ty - 6 + Math.cos(t) * 14,
      xRight - 24,
      ty + 22
    );
    ctx.lineTo(xRight - 24, ty + terraceStepY - 14);
    ctx.bezierCurveTo(
      xLeft + (xRight - xLeft) * 0.68,
      ty + terraceStepY - 34,
      xLeft + (xRight - xLeft) * 0.32,
      ty + terraceStepY + 4,
      xLeft + 24,
      ty + terraceStepY - 16
    );
    ctx.closePath();
    ctx.fill();

    // Terraced stone/earth embankment ridge line
    ctx.strokeStyle = '#785a3a';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(xLeft, ty + terraceStepY);
    ctx.bezierCurveTo(
      xLeft + (xRight - xLeft) * 0.32,
      ty + terraceStepY + 26,
      xLeft + (xRight - xLeft) * 0.68,
      ty + terraceStepY - 12,
      xRight,
      ty + terraceStepY + 12
    );
    ctx.stroke();
  }

  // 4. FLAT SUNKEN LOWLAND FARMING BASIN (y = 1210 .. 2050): pre-planned farming plots
  // Lowland recessed border framing
  ctx.fillStyle = '#4e7538';
  ctx.strokeStyle = '#3f5d2d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(700, 1210, 2240, 810, 32);
  ctx.fill();
  ctx.stroke();

  // Inner compacted farm courtyard dirt paths around plots
  ctx.fillStyle = '#8b6a48';
  ctx.beginPath();
  ctx.roundRect(736, 1244, 2168, 742, 22);
  ctx.fill();

  // 8 Spacious Planned Farming Plots (4 columns x 2 rows) ready for future cultivation
  const cols = 4;
  const rows = 2;
  const plotW = 460;
  const plotH = 300;
  const gapX = 62;
  const gapY = 66;
  const gridStartX = 786;
  const gridStartY = 1284;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = gridStartX + c * (plotW + gapX);
      const py = gridStartY + r * (plotH + gapY);

      // Low rustic timber border frame
      ctx.fillStyle = '#6c4829';
      ctx.strokeStyle = '#2d1c0f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(px - 10, py - 10, plotW + 20, plotH + 20, 12);
      ctx.fill();
      ctx.stroke();

      // Rich tilled loam soil bed
      ctx.fillStyle = '#533521';
      ctx.beginPath();
      ctx.roundRect(px, py, plotW, plotH, 8);
      ctx.fill();

      // Neatly tilled horizontal soil furrows inside each plot
      for (let fy = py + 24; fy < py + plotH - 18; fy += 32) {
        ctx.fillStyle = '#634129';
        ctx.beginPath();
        ctx.roundRect(px + 18, fy, plotW - 36, 16, 6);
        ctx.fill();
        ctx.fillStyle = 'rgba(30, 16, 8, 0.35)';
        ctx.fillRect(px + 20, fy + 13, plotW - 40, 4);
      }

      // Corner wooden stakes
      ctx.fillStyle = '#8b5e34';
      ctx.strokeStyle = '#24160b';
      ctx.lineWidth = 2.4;
      for (const [sx, sy] of [
        [px - 6, py - 6],
        [px + plotW + 6, py - 6],
        [px - 6, py + plotH + 6],
        [px + plotW + 6, py + plotH + 6],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  // Narrow irrigation canal running cleanly beside the plots from upper terrace down toward pasture/river
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#3f2e1d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(708, 1265, 22, 695, 8);
  ctx.fill();
  ctx.stroke();

  // 5. VAST LUSH GREEN GRASSLAND PASTURE (y = 2050 .. 3400) for future livestock
  if (meadowPat) {
    ctx.fillStyle = meadowPat;
    ctx.fillRect(0, 2050, FARM_W, FARM_H - 2050);
  }
  const pastureGrad = ctx.createLinearGradient(0, 2050, 0, FARM_H);
  if (meadowPat) {
    pastureGrad.addColorStop(0, 'rgba(255, 248, 210, 0.14)');
    pastureGrad.addColorStop(0.5, 'rgba(76, 140, 58, 0.10)');
    pastureGrad.addColorStop(1, 'rgba(32, 74, 28, 0.28)');
  } else {
    pastureGrad.addColorStop(0, '#559641');
    pastureGrad.addColorStop(0.5, '#4c8c3a');
    pastureGrad.addColorStop(1, '#3d792f');
  }
  ctx.fillStyle = pastureGrad;
  ctx.fillRect(0, 2050, FARM_W, FARM_H - 2050);

  // Soft sunlit clover & meadow patches across the pasture
  for (let i = 0; i < 420; i++) {
    const gx = rand() * 3150;
    const gy = 2080 + rand() * (FARM_H - 2120);
    const rx = 38 + rand() * 110;
    const ry = 22 + rand() * 64;
    ctx.fillStyle =
      rand() > 0.45 ? 'rgba(134, 239, 172, 0.10)' : 'rgba(22, 101, 52, 0.11)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle dirt trail leading from Farm Basin down into the open Grassland Pasture
  ctx.strokeStyle = '#9c7853';
  ctx.lineWidth = 96;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(610, 2050);
  ctx.bezierCurveTo(640, 2420, 1180, 2650, 1720, 2720);
  ctx.stroke();
  ctx.strokeStyle = '#b48d65';
  ctx.lineWidth = 64;
  ctx.stroke();

  // Scattered wildflower dots & crisp grass tufts in the meadow
  const flowerColors = ['#fef08a', '#f9a8d4', '#f8fafc', '#fde047'];
  for (let i = 0; i < 520; i++) {
    const fx = 60 + rand() * 3000;
    const fy = 2080 + rand() * (FARM_H - 2140);
    if (rand() > 0.38) {
      ctx.strokeStyle = 'rgba(22, 101, 52, 0.45)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx - 5, fy - 11);
      ctx.moveTo(fx + 4, fy);
      ctx.lineTo(fx + 8, fy - 12);
      ctx.stroke();
    } else {
      ctx.fillStyle = flowerColors[i % flowerColors.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rustic wooden pasture fence posts outlining outer corners of the bottom meadow (leaving center completely open)
  ctx.strokeStyle = '#6d4728';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(140, 2140);
  ctx.lineTo(140, 3260);
  ctx.lineTo(2940, 3260);
  ctx.stroke();
  for (let py = 2140; py <= 3260; py += 160) {
    ctx.fillStyle = '#5a391e';
    ctx.strokeStyle = '#231409';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(140, py, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (let px = 140; px <= 2940; px += 180) {
    ctx.fillStyle = '#5a391e';
    ctx.strokeStyle = '#231409';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, 3260, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 6. SIDE WATERFALL & LONG WIDE RIVERBED (Right Side: y = 80 .. 3400)
  // Sandy & pebbly riverbank outer strip
  ctx.fillStyle = '#c8aa78';
  ctx.strokeStyle = '#786240';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let y = 500; y <= FARM_H; y += 30) {
    const cx = getFarmRiverCenterX(y);
    const hw = getFarmRiverHalfWidth(y) + 48;
    if (y === 500) ctx.moveTo(cx - hw, y);
    else ctx.lineTo(cx - hw, y);
  }
  for (let y = FARM_H; y >= 500; y -= 30) {
    const cx = getFarmRiverCenterX(y);
    const hw = getFarmRiverHalfWidth(y) + 48;
    ctx.lineTo(cx + hw, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Deep cool river water bed
  const waterGrad = ctx.createLinearGradient(3000, 0, 4100, 0);
  waterGrad.addColorStop(0, '#38bdf8');
  waterGrad.addColorStop(0.25, '#0284c7');
  waterGrad.addColorStop(0.65, '#0369a1');
  waterGrad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  for (let y = 110; y <= FARM_H; y += 28) {
    const cx = getFarmRiverCenterX(y);
    const hw = getFarmRiverHalfWidth(y);
    if (y === 110) ctx.moveTo(cx - hw, y);
    else ctx.lineTo(cx - hw, y);
  }
  for (let y = FARM_H; y >= 110; y -= 28) {
    const cx = getFarmRiverCenterX(y);
    const hw = getFarmRiverHalfWidth(y);
    ctx.lineTo(cx + hw, y);
  }
  ctx.closePath();
  ctx.fill();

  // Rocky cliff boulders flanking the waterfall gorge (y = 80..620)
  const gorgeBoulders: [number, number, number][] = [
    [3325, 190, 66],
    [3305, 340, 74],
    [3315, 495, 78],
    [3720, 210, 70],
    [3735, 370, 82],
    [3720, 520, 76],
  ];
  for (const [bx, by, br] of gorgeBoulders) {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
    ctx.beginPath();
    ctx.arc(bx - br * 0.25, by - br * 0.25, br * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle shoreline reeds & river rocks along banks
  for (let y = 780; y < FARM_H - 60; y += 95) {
    const cx = getFarmRiverCenterX(y);
    const hw = getFarmRiverHalfWidth(y);
    const lx = cx - hw - 18;
    const rx = cx + hw + 18;
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(lx, y, 10 + (y % 7), 0, Math.PI * 2);
    ctx.arc(rx, y + 32, 11 + (y % 5), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  cachedFarmBackdrop = off;
  cachedFarmTexVer = texVer;
  return off;
}

export function drawFarmFloor2D(
  ctx: CanvasRenderingContext2D,
  viewLeft: number,
  viewTop: number,
  viewRight: number,
  viewBottom: number,
  elapsed: number
) {
  const backdrop = getFarmBackdrop();
  if (backdrop) {
    ctx.drawImage(backdrop, 0, 0, FARM_W, FARM_H);
  }

  // 1. Animated Waterfall Cascade (top mountain peak y=110 -> plunge pool y=650)
  if (viewRight >= 3150 && viewTop <= 840) {
    const wfCenterX = 3520;
    const wfW = 290;
    ctx.save();
    // Cascading water base sheet
    const wfGrad = ctx.createLinearGradient(0, 110, 0, 650);
    wfGrad.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
    wfGrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.88)');
    wfGrad.addColorStop(1, 'rgba(224, 242, 254, 0.92)');
    ctx.fillStyle = wfGrad;
    ctx.beginPath();
    ctx.roundRect(wfCenterX - wfW * 0.5, 110, wfW, 540, 26);
    ctx.fill();

    // Animated falling white water streaks
    ctx.beginPath();
    ctx.roundRect(wfCenterX - wfW * 0.5, 110, wfW, 540, 26);
    ctx.clip();
    for (let s = 0; s < 16; s++) {
      const sx = wfCenterX - wfW * 0.44 + (s / 15) * wfW * 0.88;
      const offset = ((elapsed * (260 + (s % 4) * 45) + s * 67) % 620) - 80;
      const sy = 110 + offset;
      ctx.strokeStyle = s % 2 === 0 ? 'rgba(255, 255, 255, 0.82)' : 'rgba(186, 230, 253, 0.65)';
      ctx.lineWidth = 5 + (s % 3) * 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.sin(elapsed * 2 + s) * 4, sy + 72);
      ctx.stroke();
    }
    ctx.restore();

    // Plunge pool boiling white foam & rising mist clouds
    ctx.save();
    for (let f = 0; f < 9; f++) {
      const pulse = (elapsed * 0.85 + f * 0.14) % 1;
      const fx = wfCenterX + Math.sin(f * 1.9 + elapsed * 1.2) * 145;
      const fy = 625 + Math.cos(f * 2.4) * 28;
      const r = 34 + pulse * 58;
      ctx.fillStyle = `rgba(240, 249, 255, ${(1 - pulse) * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(fx, fy, r, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Animated River Current Ripples & Subtle Fish Shadows along visible river span
  if (viewRight >= 2950) {
    const startY = Math.max(720, Math.floor(viewTop / 80) * 80);
    const endY = Math.min(FARM_H - 40, Math.ceil(viewBottom / 80) * 80);
    ctx.save();
    for (let ry = startY; ry <= endY; ry += 85) {
      const cx = getFarmRiverCenterX(ry);
      const hw = getFarmRiverHalfWidth(ry);
      const flowOff = ((elapsed * 42 + ry * 0.35) % 90) - 45;

      // Flowing water highlights
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.36)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const waveX = cx + Math.sin(ry * 0.03 + elapsed) * (hw * 0.38);
      ctx.beginPath();
      ctx.moveTo(waveX - 18, ry + flowOff);
      ctx.quadraticCurveTo(waveX, ry + flowOff + 24, waveX + 14, ry + flowOff + 48);
      ctx.stroke();

      // Occasional subtle dark fish silhouette swimming gently in river
      if (((Math.round(ry / 85)) % 4) === 0) {
        const fishX = cx + Math.sin(elapsed * 0.7 + ry) * (hw * 0.45);
        const fishY = ry + Math.cos(elapsed * 0.5 + ry) * 26;
        ctx.fillStyle = 'rgba(12, 74, 110, 0.55)';
        ctx.beginPath();
        ctx.ellipse(fishX, fishY, 12, 5, Math.sin(elapsed * 0.7 + ry) * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 3. Wooden Fishing Pier extending onto the river bank (at y = 1920)
  if (viewRight >= 2920 && viewTop <= 2020 && viewBottom >= 1820) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.fillRect(2955, FARM_PIER_Y - 22, 290, 56);
    for (let px = 2955; px < 3235; px += 22) {
      ctx.fillStyle = px % 44 === 0 ? '#855836' : '#734a2b';
      ctx.strokeStyle = '#2d1c0f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(px, FARM_PIER_Y - 28, 19, 56, 3);
      ctx.fill();
      ctx.stroke();
    }
    // Pier mooring posts
    for (const [mx, my] of [
      [3232, FARM_PIER_Y - 28],
      [3232, FARM_PIER_Y + 28],
      [3090, FARM_PIER_Y - 28],
      [3090, FARM_PIER_Y + 28],
    ]) {
      ctx.fillStyle = '#5a381e';
      ctx.strokeStyle = '#1c1007';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Zone labels painted softly in world space for easy orientation
  ctx.save();
  ctx.font = '700 18px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(12, 18, 14, 0.72)';

  const labels: [number, number, string, string][] = [
    [1880, 560, 'Ruộng Bậc Thang', '#dcfce7'],
    [1820, 1228, 'Khu Vực Trồng Trọt', '#fef08a'],
    [1560, 2660, 'Đồng Cỏ Chăn Nuôi', '#bbf7d0'],
    [3420, 745, 'Thác Nước & Sông Câu Cá', '#bae6fd'],
  ];
  for (const [lx, ly, txt, col] of labels) {
    if (lx < viewLeft - 240 || lx > viewRight + 240 || ly < viewTop - 80 || ly > viewBottom + 80) continue;
    ctx.strokeText(txt, lx, ly);
    ctx.fillStyle = col;
    ctx.fillText(txt, lx, ly);
  }
  ctx.restore();
}

/**
 * Draws a rustic wooden farm gate oriented horizontally (players walk through vertically),
 * with timber posts, crossed-slat double doors, and a wooden signboard reading "Farm" above.
 */
export function drawRusticFarmGate2D(
  ctx: CanvasRenderingContext2D,
  gateX: number,
  gateY: number,
  openProg: number,
  elapsed: number,
  signText = 'Farm',
  swingDir: 1 | -1 = -1
) {
  const clamped = Math.max(0, Math.min(1, openProg));
  const halfW = 66;
  const doorLen = halfW - 6;
  const swingAngle = clamped * 1.15;

  ctx.save();

  // Warm dirt farm path threshold underneath the gate
  ctx.fillStyle = '#7b5c3e';
  ctx.strokeStyle = '#3b2919';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(gateX - halfW - 14, gateY - 26, (halfW + 14) * 2, 52, 10);
  ctx.fill();
  ctx.stroke();

  // Inviting sunlit green glow when gate swings open
  if (clamped > 0.04) {
    const spill = ctx.createRadialGradient(gateX, gateY, 8, gateX, gateY, 95);
    spill.addColorStop(0, `rgba(134, 239, 172, ${0.38 * clamped})`);
    spill.addColorStop(1, 'rgba(134, 239, 172, 0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.arc(gateX, gateY, 95, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two hinged rustic wooden farm gate leaves (split rail + diagonal X brace)
  const drawGateLeaf = (hingeX: number, sign: 1 | -1) => {
    ctx.save();
    ctx.translate(hingeX, gateY);
    // sign = 1 left post extending right; sign = -1 right post extending left
    ctx.rotate(swingDir * sign * swingAngle);

    const x0 = sign === 1 ? 0 : -doorLen;
    const x1 = sign === 1 ? doorLen : 0;

    // Top & bottom horizontal rails
    ctx.fillStyle = '#8b5e34';
    ctx.strokeStyle = '#2d1c0f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x0, -14, doorLen, 7, 2);
    ctx.roundRect(x0, 7, doorLen, 7, 2);
    ctx.fill();
    ctx.stroke();

    // Diagonal rustic brace
    ctx.strokeStyle = '#6d4726';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0 + 3, -10);
    ctx.lineTo(x1 - 3, 10);
    ctx.stroke();

    // Vertical wooden slats
    ctx.fillStyle = '#9c6b3d';
    ctx.strokeStyle = '#2d1c0f';
    ctx.lineWidth = 1.6;
    const slats = 4;
    for (let s = 0; s < slats; s++) {
      const sx = x0 + 5 + s * ((doorLen - 12) / (slats - 1));
      ctx.beginPath();
      ctx.roundRect(sx - 3, -17, 6, 34, 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  };

  drawGateLeaf(gateX - halfW + 4, 1);
  drawGateLeaf(gateX + halfW - 4, -1);

  // Heavy rough-hewn wooden pillars on left & right of the farm gate
  for (const px of [gateX - halfW - 4, gateX + halfW + 4]) {
    ctx.fillStyle = '#5c3b20';
    ctx.strokeStyle = '#1f1209';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(px - 10, gateY - 46, 20, 62, 5);
    ctx.fill();
    ctx.stroke();

    // Post cap & wood rings
    ctx.fillStyle = '#805330';
    ctx.beginPath();
    ctx.ellipse(px, gateY - 46, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Overhead rustic wooden arch beam connecting the two gate posts
  ctx.fillStyle = '#694426';
  ctx.strokeStyle = '#1f1209';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(gateX - halfW - 14, gateY - 56, (halfW + 14) * 2, 13, 4);
  ctx.fill();
  ctx.stroke();

  // Hanging wooden signboard reading "Farm" above the gate
  const sway = Math.sin(elapsed * 2.1) * 0.025;
  ctx.save();
  ctx.translate(gateX, gateY - 50);
  ctx.rotate(sway);

  // Iron hanging chains/hooks
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-26, -4);
  ctx.lineTo(-26, 6);
  ctx.moveTo(26, -4);
  ctx.lineTo(26, 6);
  ctx.stroke();

  // Carved wooden plaque
  ctx.fillStyle = '#9a683b';
  ctx.strokeStyle = '#26170b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-42, 4, 84, 28, 5);
  ctx.fill();
  ctx.stroke();

  // Inner wood grain trim
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-37, 8, 74, 20);

  ctx.font = '800 14px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1f1209';
  ctx.strokeText(signText, 0, 18.5);
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(signText, 0, 18.5);
  ctx.restore();

  ctx.restore();
}
