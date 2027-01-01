import {
  drawAnimeLongShadow,
  drawSoftBorderMossPuffs,
  getAnimeTextureVersion,
  getAnimeTilePattern,
} from './animeTextures.ts';
import { requestQueuedImage } from './assetLoader.ts';
import type { GraveProp, MonsterCorpse, MonsterState } from './types.ts';

import { GATE_HALF_H, GRAVEYARD_GATE_Y } from './citadelRenderer.ts';

export const BOSS_TOMB_X = 2420;
export const BOSS_TOMB_Y = 290;
export const BOSS_SPAWN_X = 2420;
export const BOSS_SPAWN_Y = 470;
export const SUB_BOSS_MAZE_X = 2320;
export const SUB_BOSS_MAZE_Y = 1360;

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

// ==================== UNCONQUERED GRAVEYARD MAZE OBSTACLES ====================
// Forms winding corridors, narrow chokepoints, exploration dead-ends, a separate
// South-East Boss Vàng arena, and a North-East Grand Tomb Boss Đỏ arena.
function buildGraveMazeProps(): GraveProp[] {
  const list: GraveProp[] = [];
  let id = 1001;
  const pushWall = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    step: number,
    kind: GraveProp['kind'],
    radius: number,
    scale: number
  ) => {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const count = Math.max(1, Math.round(dist / step));
    for (let i = 0; i <= count; i++) {
      const t = count === 0 ? 0 : i / count;
      const x = Math.round(x1 + (x2 - x1) * t);
      const y = Math.round(y1 + (y2 - y1) * t);
      // Mix slight visual variety while keeping tight barrier collision
      const v = (id + i) % 3;
      const propKind =
        kind === 'fence'
          ? 'fence'
          : kind === 'tombstone' && i % 4 === 2
            ? 'dead_tree'
            : kind;
      list.push({
        id: id++,
        kind: propKind,
        x,
        y,
        radius: propKind === 'dead_tree' ? radius + 2 : radius,
        scale: propKind === 'dead_tree' ? scale * 1.05 : scale,
        variant: v,
        hasWisp: i % 5 === 0 && propKind !== 'fence',
        wispColor: i % 10 === 0 ? '#22d3ee' : '#a855f7',
      });
    }
  };

  // --- ZONE 1: West entry gate corridor (clear gate at x:0..290, y:740..980) ---
  // Forces player to wind north/south or squeeze east through a central arch
  pushWall(420, 140, 420, 690, 58, 'fence', 28, 1.15);
  pushWall(420, 1030, 420, 1520, 58, 'fence', 28, 1.15);
  // Dead-end tomb alcove at top-west & bottom-west (accessible around x=160..360)
  pushWall(150, 510, 320, 510, 56, 'tombstone', 26, 1.15);
  pushWall(150, 1210, 320, 1210, 56, 'tombstone', 26, 1.15);

  // --- ZONE 2: Winding early maze (x: 420..1040) ---
  // Corridor blocker right after central gate forcing a jog north or south
  pushWall(710, 620, 710, 1110, 58, 'crypt', 34, 1.05);
  // Upper-west dead end pocket
  pushWall(510, 260, 880, 260, 62, 'tombstone', 27, 1.14);
  pushWall(920, 130, 920, 460, 58, 'fence', 28, 1.15);
  // Lower-west winding chicane
  pushWall(520, 1390, 900, 1390, 62, 'boulder', 27, 1.12);
  pushWall(940, 1180, 940, 1600, 58, 'fence', 28, 1.15);
  // Middle narrow connectors
  pushWall(820, 620, 1120, 620, 60, 'fence', 28, 1.15);
  pushWall(820, 1110, 1100, 1110, 60, 'fence', 28, 1.15);

  // --- ZONE 3: Central Labyrinth (x: 1120..1860) ---
  // Vertical spine with narrow north, mid-lower, and south openings
  pushWall(1260, 140, 1260, 540, 60, 'tombstone', 28, 1.16);
  pushWall(1260, 720, 1260, 1260, 60, 'fence', 28, 1.15);
  // Dead-end crypt vault hanging from north
  pushWall(1360, 480, 1620, 480, 60, 'crypt', 34, 1.04);
  pushWall(1640, 160, 1640, 470, 58, 'fence', 28, 1.15);
  // Winding center S-curve walls
  pushWall(1480, 680, 1840, 680, 60, 'boulder', 28, 1.14);
  pushWall(1520, 980, 1520, 1420, 58, 'fence', 28, 1.15);
  pushWall(1260, 1450, 1520, 1450, 60, 'tombstone', 27, 1.16);
  // Dead-end bone garden alcove in south-center
  pushWall(1740, 1020, 1740, 1440, 60, 'tombstone', 28, 1.16);

  // --- ZONE 4: East Barrier separating Mid-Map, Boss Vàng (SE), and Boss Đỏ (NE) ---
  // Huge horizontal mausoleum wall splitting NE (Red Boss) from SE (Gold Boss)
  pushWall(1920, 840, 2500, 840, 58, 'fence', 29, 1.18);
  // West wall of North-East Red Boss Arena (leaves a wide approach from south-east at x=2520..2740, y=720..940)
  pushWall(1920, 140, 1920, 640, 58, 'fence', 29, 1.18);
  // West wall of South-East Gold Boss Arena (leaves entrance from mid-south at x=1920, y=940..1180)
  pushWall(1920, 1210, 1920, 1620, 58, 'crypt', 35, 1.06);
  // Short dead-end pillar cluster just outside Boss Vàng entrance
  pushWall(2100, 1040, 2320, 1040, 62, 'tombstone', 27, 1.14);

  // Accent gnarled dead trees inside corners for atmosphere
  const accents: [number, number, GraveProp['kind']][] = [
    [220, 220, 'dead_tree'],
    [220, 1520, 'dead_tree'],
    [600, 420, 'dead_tree'],
    [600, 1250, 'dead_tree'],
    [1080, 260, 'crypt'],
    [1080, 1520, 'dead_tree'],
    [1420, 1180, 'dead_tree'],
    [1820, 480, 'dead_tree'],
    [2580, 1560, 'dead_tree'],
  ];
  for (const [ax, ay, ak] of accents) {
    list.push({
      id: id++,
      kind: ak,
      x: ax,
      y: ay,
      radius: ak === 'crypt' ? 35 : 27,
      scale: 1.14,
      variant: id % 2,
      hasWisp: ak === 'crypt',
      wispColor: '#c084fc',
    });
  }

  return list;
}

export const GRAVE_MAZE_PROPS: GraveProp[] = buildGraveMazeProps();

// ==================== FOG OF WAR (2-LAYER WALL-BLOCKED) ====================
export const FOG_CELL_SIZE = 70;
export const FOG_COLS = Math.ceil(2800 / FOG_CELL_SIZE); // 40
export const FOG_ROWS = Math.ceil(1720 / FOG_CELL_SIZE); // 25
export const FOG_TOTAL_CELLS = FOG_COLS * FOG_ROWS; // 1000
export const FOG_VISION_RADIUS = 300;
const FOG_RAY_COUNT = 72; // 5° angular resolution for crisp, fast wall shadows

interface SightBlocker {
  x: number;
  y: number;
  r: number;
  rSq: number;
}

function getOpaqueBlockerRadius(prop: GraveProp): number {
  const s = prop.scale || 1;
  switch (prop.kind) {
    case 'fence':
      return prop.radius * s + 6; // seal adjacent iron wall segments tightly
    case 'crypt':
      return prop.radius * s + 3;
    case 'tombstone':
      return prop.radius * s + 5;
    case 'boulder':
      return prop.radius * s + 3;
    case 'dead_tree':
      return prop.radius * 0.48 * s; // trunk blocks narrowly
    default:
      return prop.radius * s;
  }
}

function rayCircleHitDist(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  maxDist: number,
  cx: number,
  cy: number,
  rSq: number
): number {
  const fx = cx - ox;
  const fy = cy - oy;
  const proj = fx * dx + fy * dy;
  if (proj <= 0 || proj - maxDist > Math.sqrt(rSq)) return maxDist;
  const perpSq = fx * fx + fy * fy - proj * proj;
  if (perpSq >= rSq) return maxDist;
  const thc = Math.sqrt(rSq - perpSq);
  const t0 = proj - thc;
  if (t0 >= 0 && t0 < maxDist) return t0;
  return maxDist;
}

function collectLocalBlockers(
  ox: number,
  oy: number,
  maxRange: number,
  props: GraveProp[]
): SightBlocker[] {
  const out: SightBlocker[] = [];
  const lim = maxRange + 75;
  const limSq = lim * lim;
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    const dx = p.x - ox;
    const dy = p.y - oy;
    if (dx * dx + dy * dy > limSq) continue;
    const r = getOpaqueBlockerRadius(p);
    // Do not let a wall the player is literally overlapping blind them completely
    if (dx * dx + dy * dy <= (r * 0.55) * (r * 0.55)) continue;
    out.push({ x: p.x, y: p.y, r, rSq: r * r });
  }
  return out;
}

export class GraveyardFogOfWar {
  private worldW: number;
  private worldH: number;
  private cols: number;
  private rows: number;
  private cellSize: number;
  private revealed: Uint8Array;
  private exploredCanvas: HTMLCanvasElement | null = null;
  private exploredCtx: CanvasRenderingContext2D | null = null;
  private overlayCanvas: HTMLCanvasElement | null = null;
  private overlayCtx: CanvasRenderingContext2D | null = null;
  private needsFullRebuild = true;

  // Cached wall-blocked visibility polygon in world coords
  private visPolyX = new Float32Array(FOG_RAY_COUNT);
  private visPolyY = new Float32Array(FOG_RAY_COUNT);
  private visRayDist = new Float32Array(FOG_RAY_COUNT);
  private lastVisX = -99999;
  private lastVisY = -99999;
  private lastVisR = -1;
  private lastVisPropCount = -1;
  private localBlockers: SightBlocker[] = [];

  constructor(worldW = 2800, worldH = 1720, cellSize = FOG_CELL_SIZE) {
    this.worldW = worldW;
    this.worldH = worldH;
    this.cellSize = cellSize;
    this.cols = Math.ceil(worldW / cellSize);
    this.rows = Math.ceil(worldH / cellSize);
    this.revealed = new Uint8Array(this.cols * this.rows);
    this.initCanvases();
  }

  private initCanvases() {
    if (typeof document === 'undefined') return;
    const scale = 0.25;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(this.worldW * scale));
    c.height = Math.max(1, Math.round(this.worldH * scale));
    this.exploredCanvas = c;
    this.exploredCtx = c.getContext('2d');
    this.needsFullRebuild = true;

    const ov = document.createElement('canvas');
    ov.width = 640;
    ov.height = 360;
    this.overlayCanvas = ov;
    this.overlayCtx = ov.getContext('2d');
  }

  public reset() {
    this.revealed.fill(0);
    this.needsFullRebuild = true;
    this.lastVisX = -99999;
    this.lastVisY = -99999;
  }

  public revealAll() {
    this.revealed.fill(1);
    this.needsFullRebuild = true;
  }

  public invalidateVision() {
    this.lastVisX = -99999;
    this.lastVisY = -99999;
  }

  private punchExploredCell(c: number, r: number) {
    if (!this.exploredCanvas || !this.exploredCtx) return;
    const fctx = this.exploredCtx;
    const sx = this.exploredCanvas.width / this.worldW;
    const sy = this.exploredCanvas.height / this.worldH;
    const cx = (c * this.cellSize + this.cellSize * 0.5) * sx;
    const cy = (r * this.cellSize + this.cellSize * 0.5) * sy;
    const holeR = this.cellSize * 1.16 * sx;
    fctx.globalCompositeOperation = 'destination-out';
    const grad = fctx.createRadialGradient(cx, cy, holeR * 0.35, cx, cy, holeR);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.68, 'rgba(0,0,0,0.94)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = grad;
    fctx.beginPath();
    fctx.arc(cx, cy, holeR, 0, Math.PI * 2);
    fctx.fill();
    fctx.globalCompositeOperation = 'source-over';
  }

  private rebuildExploredCanvas() {
    if (!this.exploredCanvas || !this.exploredCtx) return;
    const fctx = this.exploredCtx;
    const cw = this.exploredCanvas.width;
    const ch = this.exploredCanvas.height;
    fctx.globalCompositeOperation = 'source-over';
    fctx.clearRect(0, 0, cw, ch);
    // Layer 1: completely black unexplored shroud
    fctx.fillStyle = 'rgba(4, 6, 11, 0.99)';
    fctx.fillRect(0, 0, cw, ch);

    fctx.globalCompositeOperation = 'destination-out';
    const sx = cw / this.worldW;
    const sy = ch / this.worldH;
    const holeR = this.cellSize * 1.16 * sx;
    for (let r = 0; r < this.rows; r++) {
      const cy = (r * this.cellSize + this.cellSize * 0.5) * sy;
      for (let c = 0; c < this.cols; c++) {
        if (this.revealed[r * this.cols + c] !== 1) continue;
        const cx = (c * this.cellSize + this.cellSize * 0.5) * sx;
        const grad = fctx.createRadialGradient(cx, cy, holeR * 0.35, cx, cy, holeR);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(0.68, 'rgba(0,0,0,0.94)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        fctx.fillStyle = grad;
        fctx.beginPath();
        fctx.arc(cx, cy, holeR, 0, Math.PI * 2);
        fctx.fill();
      }
    }
    fctx.globalCompositeOperation = 'source-over';
    this.needsFullRebuild = false;
  }

  public revealCircle(wx: number, wy: number, radius = FOG_VISION_RADIUS): boolean {
    const rCells = Math.ceil(radius / this.cellSize) + 1;
    const cc = Math.floor(wx / this.cellSize);
    const rr = Math.floor(wy / this.cellSize);
    const rSq = radius * radius;
    let changed = false;

    const minR = Math.max(0, rr - rCells);
    const maxR = Math.min(this.rows - 1, rr + rCells);
    const minC = Math.max(0, cc - rCells);
    const maxC = Math.min(this.cols - 1, cc + rCells);

    if (this.needsFullRebuild) {
      for (let r = minR; r <= maxR; r++) {
        const cy = r * this.cellSize + this.cellSize * 0.5;
        for (let c = minC; c <= maxC; c++) {
          const idx = r * this.cols + c;
          if (this.revealed[idx] === 1) continue;
          const cx = c * this.cellSize + this.cellSize * 0.5;
          const dx = cx - wx;
          const dy = cy - wy;
          if (dx * dx + dy * dy <= rSq) {
            this.revealed[idx] = 1;
            changed = true;
          }
        }
      }
      return changed;
    }

    for (let r = minR; r <= maxR; r++) {
      const cy = r * this.cellSize + this.cellSize * 0.5;
      for (let c = minC; c <= maxC; c++) {
        const idx = r * this.cols + c;
        if (this.revealed[idx] === 1) continue;
        const cx = c * this.cellSize + this.cellSize * 0.5;
        const dx = cx - wx;
        const dy = cy - wy;
        if (dx * dx + dy * dy <= rSq) {
          this.revealed[idx] = 1;
          this.punchExploredCell(c, r);
          changed = true;
        }
      }
    }
    return changed;
  }

  public updateVisibility(
    playerX: number,
    playerY: number,
    visionRadius = FOG_VISION_RADIUS,
    props: GraveProp[] = []
  ) {
    const movedSq =
      (playerX - this.lastVisX) * (playerX - this.lastVisX) +
      (playerY - this.lastVisY) * (playerY - this.lastVisY);
    if (
      movedSq < 4 &&
      this.lastVisR === visionRadius &&
      this.lastVisPropCount === props.length
    ) {
      return;
    }
    this.lastVisX = playerX;
    this.lastVisY = playerY;
    this.lastVisR = visionRadius;
    this.lastVisPropCount = props.length;

    const blockers = collectLocalBlockers(playerX, playerY, visionRadius, props);
    this.localBlockers = blockers;

    for (let i = 0; i < FOG_RAY_COUNT; i++) {
      const ang = (i / FOG_RAY_COUNT) * Math.PI * 2;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      let best = visionRadius;
      for (let b = 0; b < blockers.length; b++) {
        const blk = blockers[b];
        const hit = rayCircleHitDist(playerX, playerY, dx, dy, best, blk.x, blk.y, blk.rSq);
        if (hit < best) best = hit;
      }
      // Slight wall-face bleed so the facing edge of a stone barrier stays clearly readable
      const drawDist = Math.min(visionRadius, best < visionRadius - 1 ? best + 32 : best);
      this.visRayDist[i] = drawDist;
      this.visPolyX[i] = playerX + dx * drawDist;
      this.visPolyY[i] = playerY + dy * drawDist;
    }

    // Permanently reveal explored tiles along visible rays (never past thick walls)
    if (this.needsFullRebuild) {
      this.rebuildExploredCanvas();
    }
    const rCells = Math.ceil(visionRadius / this.cellSize) + 1;
    const cc = Math.floor(playerX / this.cellSize);
    const rr = Math.floor(playerY / this.cellSize);
    const minR = Math.max(0, rr - rCells);
    const maxR = Math.min(this.rows - 1, rr + rCells);
    const minC = Math.max(0, cc - rCells);
    const maxC = Math.min(this.cols - 1, cc + rCells);
    const twoPi = Math.PI * 2;

    for (let r = minR; r <= maxR; r++) {
      const cy = r * this.cellSize + this.cellSize * 0.5;
      for (let c = minC; c <= maxC; c++) {
        const idx = r * this.cols + c;
        if (this.revealed[idx] === 1) continue;
        const cx = c * this.cellSize + this.cellSize * 0.5;
        const dx = cx - playerX;
        const dy = cy - playerY;
        const dist = Math.hypot(dx, dy);
        if (dist > visionRadius * 0.98) continue;
        let ang = Math.atan2(dy, dx);
        if (ang < 0) ang += twoPi;
        const rayIdx = Math.round((ang / twoPi) * FOG_RAY_COUNT) % FOG_RAY_COUNT;
        if (dist <= this.visRayDist[rayIdx] + 22) {
          this.revealed[idx] = 1;
          this.punchExploredCell(c, r);
        }
      }
    }
  }

  public hasLineOfSight(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    maxDist = FOG_VISION_RADIUS,
    props?: GraveProp[],
    targetSlack = 24
  ): boolean {
    const vx = bx - ax;
    const vy = by - ay;
    const dist = Math.hypot(vx, vy);
    if (dist > maxDist) return false;
    if (dist < 16) return true;
    const dx = vx / dist;
    const dy = vy / dist;
    const blockers = props
      ? collectLocalBlockers(ax, ay, dist + 20, props)
      : this.localBlockers;
    const limit = Math.max(0, dist - targetSlack);
    for (let i = 0; i < blockers.length; i++) {
      const blk = blockers[i];
      const hit = rayCircleHitDist(ax, ay, dx, dy, limit, blk.x, blk.y, blk.rSq);
      if (hit < limit - 0.5) return false;
    }
    return true;
  }

  public isPointRevealed(wx: number, wy: number): boolean {
    const c = Math.max(0, Math.min(this.cols - 1, Math.floor(wx / this.cellSize)));
    const r = Math.max(0, Math.min(this.rows - 1, Math.floor(wy / this.cellSize)));
    return this.revealed[r * this.cols + c] === 1;
  }

  public isPointVisible(
    wx: number,
    wy: number,
    playerX: number,
    playerY: number,
    visionRadius = FOG_VISION_RADIUS,
    extraSlack = 22
  ): boolean {
    const dx = wx - playerX;
    const dy = wy - playerY;
    const dist = Math.hypot(dx, dy);
    if (dist > visionRadius + extraSlack) return false;
    if (dist < 22) return true;
    let ang = Math.atan2(dy, dx);
    if (ang < 0) ang += Math.PI * 2;
    const rayIdx = Math.round((ang / (Math.PI * 2)) * FOG_RAY_COUNT) % FOG_RAY_COUNT;
    return dist <= this.visRayDist[rayIdx] + extraSlack;
  }

  public getRevealedRatio(): number {
    let count = 0;
    for (let i = 0; i < this.revealed.length; i++) {
      if (this.revealed[i] === 1) count++;
    }
    return count / Math.max(1, this.revealed.length);
  }

  public serializeHex(): string {
    const total = this.revealed.length;
    const hexChars: string[] = [];
    for (let i = 0; i < total; i += 4) {
      let nibble = 0;
      if (this.revealed[i]) nibble |= 8;
      if (i + 1 < total && this.revealed[i + 1]) nibble |= 4;
      if (i + 2 < total && this.revealed[i + 2]) nibble |= 2;
      if (i + 3 < total && this.revealed[i + 3]) nibble |= 1;
      hexChars.push(nibble.toString(16));
    }
    return hexChars.join('');
  }

  public loadHex(hex: string | undefined | null) {
    this.revealed.fill(0);
    if (!hex || typeof hex !== 'string') {
      this.needsFullRebuild = true;
      this.invalidateVision();
      return;
    }
    const clean = hex.trim();
    const total = this.revealed.length;
    for (let hi = 0; hi < clean.length; hi++) {
      const val = parseInt(clean[hi], 16);
      if (Number.isNaN(val)) continue;
      const base = hi * 4;
      if (base < total && (val & 8)) this.revealed[base] = 1;
      if (base + 1 < total && (val & 4)) this.revealed[base + 1] = 1;
      if (base + 2 < total && (val & 2)) this.revealed[base + 2] = 1;
      if (base + 3 < total && (val & 1)) this.revealed[base + 3] = 1;
    }
    this.needsFullRebuild = true;
    this.invalidateVision();
  }

  public render(
    ctx: CanvasRenderingContext2D,
    playerX: number,
    playerY: number,
    visionRadius = FOG_VISION_RADIUS,
    alpha = 1,
    props: GraveProp[] = [],
    viewLeft = 0,
    viewTop = 0,
    viewW = this.worldW,
    viewH = this.worldH
  ) {
    if (alpha <= 0.01) return;
    if (!this.exploredCanvas || !this.exploredCtx || !this.overlayCanvas || !this.overlayCtx) {
      this.initCanvases();
    }
    if (!this.exploredCanvas || !this.exploredCtx || !this.overlayCanvas || !this.overlayCtx) return;

    this.updateVisibility(playerX, playerY, visionRadius, props);
    if (this.needsFullRebuild) {
      this.rebuildExploredCanvas();
    }

    // Half-resolution screen-space fog buffer for soft edges & minimal fill-rate cost
    const bufScale = 0.45;
    const bw = Math.max(64, Math.min(960, Math.round(viewW * bufScale)));
    const bh = Math.max(64, Math.min(540, Math.round(viewH * bufScale)));
    if (this.overlayCanvas.width !== bw || this.overlayCanvas.height !== bh) {
      this.overlayCanvas.width = bw;
      this.overlayCanvas.height = bh;
    }

    const octx = this.overlayCtx;
    const sx = bw / viewW;
    const sy = bh / viewH;

    // Layer 2: Dimmed dark shroud for explored areas outside live sight
    octx.globalCompositeOperation = 'source-over';
    octx.clearRect(0, 0, bw, bh);
    octx.fillStyle = 'rgba(6, 10, 16, 0.72)';
    octx.fillRect(0, 0, bw, bh);

    // Punch wall-blocked live visibility polygon with soft feathered outer rim
    const px = (playerX - viewLeft) * sx;
    const py = (playerY - viewTop) * sy;
    const pr = visionRadius * sx;

    octx.save();
    octx.beginPath();
    for (let i = 0; i < FOG_RAY_COUNT; i++) {
      const vx = (this.visPolyX[i] - viewLeft) * sx;
      const vy = (this.visPolyY[i] - viewTop) * sy;
      if (i === 0) octx.moveTo(vx, vy);
      else octx.lineTo(vx, vy);
    }
    octx.closePath();
    octx.clip();

    octx.globalCompositeOperation = 'destination-out';
    const holeGrad = octx.createRadialGradient(px, py, pr * 0.48, px, py, pr);
    holeGrad.addColorStop(0, 'rgba(0,0,0,1)');
    holeGrad.addColorStop(0.68, 'rgba(0,0,0,0.96)');
    holeGrad.addColorStop(0.88, 'rgba(0,0,0,0.52)');
    holeGrad.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = holeGrad;
    octx.fillRect(0, 0, bw, bh);
    octx.restore();

    // Layer 1: Pitch-black unexplored mask cropped strictly to camera rect
    octx.globalCompositeOperation = 'source-over';
    const exScaleX = this.exploredCanvas.width / this.worldW;
    const exScaleY = this.exploredCanvas.height / this.worldH;
    const srcX = Math.max(0, viewLeft) * exScaleX;
    const srcY = Math.max(0, viewTop) * exScaleY;
    const clampedRight = Math.min(this.worldW, viewLeft + viewW);
    const clampedBottom = Math.min(this.worldH, viewTop + viewH);
    const srcW = Math.max(1, (clampedRight - Math.max(0, viewLeft)) * exScaleX);
    const srcH = Math.max(1, (clampedBottom - Math.max(0, viewTop)) * exScaleY);
    const dstX = (Math.max(0, viewLeft) - viewLeft) * sx;
    const dstY = (Math.max(0, viewTop) - viewTop) * sy;
    const dstW = (clampedRight - Math.max(0, viewLeft)) * sx;
    const dstH = (clampedBottom - Math.max(0, viewTop)) * sy;
    octx.drawImage(this.exploredCanvas, srcX, srcY, srcW, srcH, dstX, dstY, dstW, dstH);

    // Fill outside world bounds strictly black
    octx.fillStyle = 'rgba(4, 6, 11, 0.99)';
    if (viewLeft < 0) octx.fillRect(0, 0, -viewLeft * sx + 1, bh);
    if (viewTop < 0) octx.fillRect(0, 0, bw, -viewTop * sy + 1);
    if (viewLeft + viewW > this.worldW) {
      octx.fillRect((this.worldW - viewLeft) * sx - 1, 0, bw, bh);
    }
    if (viewTop + viewH > this.worldH) {
      octx.fillRect(0, (this.worldH - viewTop) * sy - 1, bw, bh);
    }

    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
    ctx.drawImage(this.overlayCanvas, viewLeft, viewTop, viewW, viewH);

    // Subtle soft lantern warmth inside player's live sight circle
    const rim = ctx.createRadialGradient(
      playerX,
      playerY,
      visionRadius * 0.25,
      playerX,
      playerY,
      visionRadius
    );
    rim.addColorStop(0, 'rgba(186, 230, 253, 0.045)');
    rim.addColorStop(0.72, 'rgba(34, 211, 238, 0.025)');
    rim.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(playerX, playerY, visionRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  public renderMinimap(
    mctx: CanvasRenderingContext2D,
    size: number,
    playerX: number,
    playerY: number,
    visionRadius: number,
    props: GraveProp[],
    visibleEnemies: { x: number; y: number; tier: MonsterState['tier'] }[]
  ) {
    if (!this.exploredCanvas) this.initCanvases();
    if (this.needsFullRebuild) this.rebuildExploredCanvas();

    mctx.clearRect(0, 0, size, size);
    // Pure black background (Layer 1 unexplored)
    mctx.fillStyle = '#05070c';
    mctx.fillRect(0, 0, size, size);

    // Fit full graveyard rectangle cleanly centered inside the square radar
    const pad = 4;
    const avail = size - pad * 2;
    const scale = Math.min(avail / this.worldW, avail / this.worldH);
    const mapW = this.worldW * scale;
    const mapH = this.worldH * scale;
    const ox = (size - mapW) * 0.5;
    const oy = (size - mapH) * 0.5;

    // 1. Base explored terrain ground (visible dimly in Layer 2)
    mctx.fillStyle = '#1f2c33';
    mctx.fillRect(ox, oy, mapW, mapH);

    // 2. Subtle border showing maze perimeter
    mctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    mctx.lineWidth = 1;
    mctx.strokeRect(ox, oy, mapW, mapH);

    // 3. Explored maze obstacles & walls (clearly readable in both Layer 2 and live vision)
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (!this.isPointRevealed(p.x, p.y)) continue;
      const px = ox + p.x * scale;
      const py = oy + p.y * scale;
      const pr = Math.max(1.7, p.radius * scale * 1.15);
      if (p.kind === 'fence') mctx.fillStyle = '#94a3b8';
      else if (p.kind === 'crypt') mctx.fillStyle = '#cbd5e1';
      else if (p.kind === 'tombstone') mctx.fillStyle = '#a3b3c4';
      else if (p.kind === 'boulder') mctx.fillStyle = '#7c8b99';
      else mctx.fillStyle = '#52616e';
      mctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }

    // 4. Exit gate landmark on West side (always revealed once player enters)
    const gx = ox + 28 * scale;
    const gy = oy + 860 * scale;
    mctx.fillStyle = '#f59e0b';
    mctx.fillRect(gx - 2, gy - 6, 4, 12);

    // 5. Layer 2 dimmed shroud outside live wall-blocked sight polygon
    mctx.save();
    mctx.beginPath();
    mctx.rect(ox, oy, mapW, mapH);
    for (let i = 0; i < FOG_RAY_COUNT; i++) {
      const vx = ox + this.visPolyX[i] * scale;
      const vy = oy + this.visPolyY[i] * scale;
      if (i === 0) mctx.moveTo(vx, vy);
      else mctx.lineTo(vx, vy);
    }
    mctx.closePath();
    mctx.fillStyle = 'rgba(5, 8, 14, 0.56)';
    mctx.fill('evenodd');
    mctx.restore();

    // 6. Soft circular sight hint around player inside visible polygon
    const mx = ox + playerX * scale;
    const my = oy + playerY * scale;
    mctx.save();
    mctx.beginPath();
    for (let i = 0; i < FOG_RAY_COUNT; i++) {
      const vx = ox + this.visPolyX[i] * scale;
      const vy = oy + this.visPolyY[i] * scale;
      if (i === 0) mctx.moveTo(vx, vy);
      else mctx.lineTo(vx, vy);
    }
    mctx.closePath();
    mctx.clip();
    const lg = mctx.createRadialGradient(mx, my, 1, mx, my, visionRadius * scale);
    lg.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
    lg.addColorStop(1, 'rgba(56, 189, 248, 0.03)');
    mctx.fillStyle = lg;
    mctx.fillRect(ox, oy, mapW, mapH);
    mctx.restore();

    // 7. Monsters ONLY if currently inside live wall-blocked vision (hidden in both black & dimmed fog!)
    for (let i = 0; i < visibleEnemies.length; i++) {
      const e = visibleEnemies[i];
      const ex = ox + e.x * scale;
      const ey = oy + e.y * scale;
      mctx.fillStyle =
        e.tier === 'boss'
          ? '#ef4444'
          : e.tier === 'sub_boss'
            ? '#facc15'
            : e.tier === 'elite'
              ? '#c084fc'
              : '#fb7185';
      const er = e.tier === 'boss' ? 3.2 : e.tier === 'sub_boss' ? 2.6 : 1.9;
      mctx.beginPath();
      mctx.arc(ex, ey, er, 0, Math.PI * 2);
      mctx.fill();
    }

    // 8. Layer 1 pitch-black mask covering unexplored regions identically to main screen
    if (this.exploredCanvas) {
      mctx.drawImage(this.exploredCanvas, ox, oy, mapW, mapH);
    }

    // 9. Prominent glowing player dot
    mctx.save();
    mctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
    mctx.beginPath();
    mctx.arc(mx, my, 6.2, 0, Math.PI * 2);
    mctx.fill();
    mctx.fillStyle = '#ffffff';
    mctx.strokeStyle = '#0284c7';
    mctx.lineWidth = 1.6;
    mctx.beginPath();
    mctx.arc(mx, my, 3.2, 0, Math.PI * 2);
    mctx.fill();
    mctx.stroke();
    mctx.restore();
  }
}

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
let cachedGraveyardTexVer = -1;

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
  const texVer = getAnimeTextureVersion();
  if (
    cachedBackdrop &&
    cachedW === worldW &&
    cachedH === worldH &&
    cachedGraveyardTexVer === texVer
  ) {
    return cachedBackdrop;
  }

  const off = document.createElement('canvas');
  off.width = worldW;
  off.height = worldH;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  const rand = seededRand(9142026);

  // 1. Hand-painted moonlit Graveyard Earth base texture (cool blue-violet mood)
  const earthPat = getAnimeTilePattern(ctx, 'graveyard_earth', 0.92);
  if (earthPat) {
    ctx.fillStyle = earthPat;
    ctx.fillRect(0, 0, worldW, worldH);
  } else {
    const baseGrad = ctx.createRadialGradient(worldW * 0.5, worldH * 0.5, 80, worldW * 0.5, worldH * 0.5, worldW * 0.65);
    baseGrad.addColorStop(0, '#2a3342');
    baseGrad.addColorStop(0.55, '#1d2432');
    baseGrad.addColorStop(1, '#101420');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, worldW, worldH);
  }

  // Mystic blue-violet moonlight atmospheric tint
  const moonWash = ctx.createRadialGradient(worldW * 0.5, worldH * 0.48, 120, worldW * 0.5, worldH * 0.5, worldW * 0.68);
  moonWash.addColorStop(0, 'rgba(139, 155, 224, 0.14)');
  moonWash.addColorStop(0.55, 'rgba(88, 92, 168, 0.12)');
  moonWash.addColorStop(1, 'rgba(18, 22, 42, 0.36)');
  ctx.fillStyle = moonWash;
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

  // 4. Seamless Anime slate-stone avenues with feathered moss borders
  const slatePat = getAnimeTilePattern(ctx, 'graveyard_slate', 0.76);
  ctx.save();
  // Vertical main avenue slab band
  ctx.fillStyle = slatePat ?? '#3a4254';
  ctx.strokeStyle = 'rgba(22, 26, 40, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(worldW * 0.5 - 98, 24, 196, worldH - 48, 20);
  ctx.fill();
  ctx.stroke();

  // Horizontal main avenue slab band
  ctx.beginPath();
  ctx.roundRect(24, worldH * 0.5 - 74, worldW - 48, 148, 20);
  ctx.fill();
  ctx.stroke();

  // Subtle cool moonlit bevel glaze across slate roads
  ctx.fillStyle = 'rgba(148, 168, 232, 0.08)';
  ctx.fillRect(worldW * 0.5 - 96, 26, 192, worldH - 52);
  ctx.fillRect(26, worldH * 0.5 - 72, worldW - 52, 144);
  ctx.restore();

  drawSoftBorderMossPuffs(ctx, worldW * 0.5 - 98, 48, worldW * 0.5 - 98, worldH - 48, 'rgba(66, 94, 88, 0.45)', 52, 41);
  drawSoftBorderMossPuffs(ctx, worldW * 0.5 + 98, 48, worldW * 0.5 + 98, worldH - 48, 'rgba(62, 84, 96, 0.45)', 52, 42);
  drawSoftBorderMossPuffs(ctx, 48, worldH * 0.5 - 74, worldW - 48, worldH * 0.5 - 74, 'rgba(66, 94, 88, 0.45)', 52, 43);
  drawSoftBorderMossPuffs(ctx, 48, worldH * 0.5 + 74, worldW - 48, worldH * 0.5 + 74, 'rgba(62, 84, 96, 0.45)', 52, 44);

  // Accent weathered flagstones layered softly along avenue spine for hand-painted rhythm
  for (let y = 72; y <= worldH - 72; y += 92) {
    const waveX = Math.sin(y * 0.011) * 18;
    drawFlagstone(ctx, worldW * 0.5 + waveX - 42, y, 42 + rand() * 8, 34 + rand() * 6, rand);
    drawFlagstone(ctx, worldW * 0.5 + waveX + 42, y + 26, 40 + rand() * 8, 32 + rand() * 6, rand);
  }
  for (let x = 72; x <= worldW - 72; x += 96) {
    if (Math.abs(x - worldW * 0.5) < 116) continue;
    const waveY = Math.cos(x * 0.009) * 14;
    drawFlagstone(ctx, x, worldH * 0.5 + waveY - 26, 42 + rand() * 8, 32 + rand() * 6, rand);
    drawFlagstone(ctx, x + 32, worldH * 0.5 + waveY + 28, 38 + rand() * 8, 30 + rand() * 6, rand);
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
  cachedGraveyardTexVer = texVer;
  return off;
}

export function drawGraveyardFloor2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  tiles: TileDeco[],
  elapsed: number,
  viewLeft?: number,
  viewTop?: number,
  viewRight?: number,
  viewBottom?: number
) {
  const backdrop = getGraveyardBackdropCanvas(worldW, worldH, tiles);
  if (backdrop) {
    if (
      viewLeft !== undefined &&
      viewTop !== undefined &&
      viewRight !== undefined &&
      viewBottom !== undefined
    ) {
      const sx = Math.max(0, Math.floor(viewLeft));
      const sy = Math.max(0, Math.floor(viewTop));
      const sw = Math.min(worldW, Math.ceil(viewRight)) - sx;
      const sh = Math.min(worldH, Math.ceil(viewBottom)) - sy;
      if (sw > 0 && sh > 0) {
        ctx.drawImage(backdrop, sx, sy, sw, sh, sx, sy, sw, sh);
      }
    } else {
      ctx.drawImage(backdrop, 0, 0);
    }
  }

  const culled =
    viewLeft !== undefined &&
    viewTop !== undefined &&
    viewRight !== undefined &&
    viewBottom !== undefined;

  // Animated Central Haunted Seal (only render if inside camera)
  const cx = worldW / 2;
  const cy = worldH / 2;
  if (
    !culled ||
    (cx + 220 >= viewLeft && cx - 220 <= viewRight && cy + 220 >= viewTop && cy - 220 <= viewBottom)
  ) {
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
  }

  // Subtle drifting mist clouds near edges (culled to camera)
  ctx.save();
  for (let m = 0; m < 4; m++) {
    const mx = ((elapsed * 16 + m * 680) % (worldW + 300)) - 150;
    const my = m % 2 === 0 ? 115 + (m * 43) % 120 : worldH - 125 - (m * 37) % 110;
    if (
      culled &&
      (mx + 180 < viewLeft || mx - 180 > viewRight || my + 80 < viewTop || my - 80 > viewBottom)
    ) {
      continue;
    }
    ctx.fillStyle = 'rgba(148, 178, 186, 0.055)';
    ctx.beginPath();
    ctx.ellipse(mx, my, 165, 58, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGraveProp2D(
  ctx: CanvasRenderingContext2D,
  prop: GraveProp,
  elapsed: number,
  dismantleProgress = 0
) {
  if (dismantleProgress >= 1) return;
  ctx.save();
  const shake =
    dismantleProgress > 0 && dismantleProgress < 0.95
      ? Math.sin(elapsed * 42 + prop.id) * 3.5 * (1 - dismantleProgress * 0.4)
      : 0;
  const shrink = 1 - dismantleProgress * 0.65;
  ctx.translate(prop.x + shake, prop.y + dismantleProgress * 12);
  ctx.scale(prop.scale * shrink, prop.scale * Math.max(0.15, 1 - dismantleProgress * 0.85));
  if (dismantleProgress > 0) {
    ctx.globalAlpha = Math.max(0, 1 - dismantleProgress * 1.15);
  }

  // Ground contact shadow (deep & solid to anchor thick walls clearly off the earth)
  ctx.fillStyle = 'rgba(3, 5, 10, 0.72)';
  ctx.beginPath();
  ctx.ellipse(4, 12, prop.radius * 1.24, prop.radius * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (prop.kind === 'tombstone') {
    // Raised stone plinth separating gravestone cleanly from soil
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#070a0f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-24, 1, 48, 13, 3);
    ctx.fill();
    ctx.stroke();

    // Thick beveled gravestone slab (high-contrast stone vs dark ground)
    ctx.fillStyle = '#4f5d6c';
    ctx.strokeStyle = '#070a0f';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-21, 5);
    ctx.lineTo(-21, -34);
    if (prop.variant === 0) ctx.quadraticCurveTo(0, -54, 21, -34);
    else if (prop.variant === 1) {
      ctx.lineTo(0, -52);
      ctx.lineTo(21, -34);
    } else {
      ctx.lineTo(-13, -46);
      ctx.lineTo(13, -46);
      ctx.lineTo(21, -34);
    }
    ctx.lineTo(21, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp moonlit top rim highlight for unmistakable wall edge
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -33);
    if (prop.variant === 0) ctx.quadraticCurveTo(0, -51, 18, -33);
    else if (prop.variant === 1) {
      ctx.lineTo(0, -49);
      ctx.lineTo(18, -33);
    } else {
      ctx.lineTo(-12, -43);
      ctx.lineTo(12, -43);
      ctx.lineTo(18, -33);
    }
    ctx.stroke();

    // Front chiseled stone face
    ctx.fillStyle = '#6c7c8d';
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-15, -30);
    ctx.quadraticCurveTo(0, -45, 15, -30);
    ctx.lineTo(15, 2);
    ctx.closePath();
    ctx.fill();

    // Etched dark cross
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, -10);
    ctx.moveTo(-8, -24);
    ctx.lineTo(8, -24);
    ctx.stroke();

    // Moss edge
    ctx.fillStyle = 'rgba(74, 124, 76, 0.8)';
    ctx.beginPath();
    ctx.ellipse(-11, 2, 8, 3.8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(12, -19, 5.2, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'dead_tree') {
    // Gnarled twisted tree trunk & leafless branches with bold dark silhouette
    ctx.strokeStyle = '#070a0f';
    ctx.fillStyle = '#332f2e';
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.quadraticCurveTo(-9, -18, -7, -46);
    ctx.lineTo(7, -46);
    ctx.quadraticCurveTo(9, -18, 17, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Moonlit bark edge
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -44);
    ctx.quadraticCurveTo(-7, -18, -13, 8);
    ctx.stroke();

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
      ctx.strokeStyle = '#070a0f';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx1, cy1, x1, y1);
      ctx.stroke();

      ctx.strokeStyle = '#3e3a38';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx1, cy1, x1, y1);
      ctx.stroke();

      ctx.strokeStyle = '#070a0f';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo((cx1 + x1) * 0.5, (cy1 + y1) * 0.5);
      ctx.lineTo(x1 + (x1 > 0 ? 12 : -12), y1 - 10);
      ctx.stroke();
    }
  } else if (prop.kind === 'crypt') {
    // Heavy stone mausoleum wall block with crisp architectural depth
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#06090e';
    ctx.lineWidth = 3.4;
    ctx.fillRect(-31, -38, 62, 48);
    ctx.strokeRect(-31, -38, 62, 48);

    // Side highlight pilasters
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-29, -36, 9, 44);
    ctx.fillRect(20, -36, 9, 44);

    // Horizontal stone masonry seams
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-30, -22);
    ctx.lineTo(30, -22);
    ctx.moveTo(-30, -8);
    ctx.lineTo(30, -8);
    ctx.stroke();

    // Thick gabled pediment roof with bright moonlit cap
    ctx.fillStyle = '#5a697b';
    ctx.strokeStyle = '#06090e';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-37, -37);
    ctx.lineTo(0, -64);
    ctx.lineTo(37, -37);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-34, -39);
    ctx.lineTo(0, -61);
    ctx.lineTo(34, -39);
    ctx.stroke();

    // Deep dark archway
    ctx.fillStyle = '#05070b';
    ctx.beginPath();
    ctx.moveTo(-11, 10);
    ctx.lineTo(-11, -15);
    ctx.arc(0, -15, 11, Math.PI, 0);
    ctx.lineTo(11, 10);
    ctx.closePath();
    ctx.fill();

    // Moss accents
    ctx.fillStyle = 'rgba(74, 124, 76, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-11, -45, 13, 4.8, -0.38, 0, Math.PI * 2);
    ctx.ellipse(13, -40, 8.5, 3.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'fence') {
    // Solid thick stone-and-iron maze barrier wall (clearly separates lanes & blocks light!)
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#06090e';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-29, -20, 58, 32, 4);
    ctx.fill();
    ctx.stroke();

    // Brighter beveled stone wall top coping for instant maze clarity
    ctx.fillStyle = '#738294';
    ctx.fillRect(-26, -18, 52, 7);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-26, -18);
    ctx.lineTo(26, -18);
    ctx.stroke();

    // Brick seams on lower wall block
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-28, -5);
    ctx.lineTo(28, -5);
    ctx.moveTo(-10, -11);
    ctx.lineTo(-10, 10);
    ctx.moveTo(10, -11);
    ctx.lineTo(10, 10);
    ctx.stroke();

    // Heavy horizontal iron rail above stone wall
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#06090e';
    ctx.lineWidth = 2;
    ctx.fillRect(-29, -39, 58, 6);
    ctx.strokeRect(-29, -39, 58, 6);

    // Thick wrought-iron spikes
    for (const px of [-21, -10.5, 0, 10.5, 21]) {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#06090e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px - 3.2, -19);
      ctx.lineTo(px - 3.2, -43);
      ctx.lineTo(px, -53);
      ctx.lineTo(px + 3.2, -43);
      ctx.lineTo(px + 3.2, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Center fortified stone pillar cap
    ctx.fillStyle = '#5c6b7c';
    ctx.strokeStyle = '#06090e';
    ctx.lineWidth = 2.8;
    ctx.fillRect(-9, -42, 18, 52);
    ctx.strokeRect(-9, -42, 18, 52);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(-11, -48, 22, 8, 2);
    ctx.fill();
    ctx.stroke();

    // Moss patches on wall base
    ctx.fillStyle = 'rgba(74, 124, 76, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-16, 8, 8, 3.6, 0.15, 0, Math.PI * 2);
    ctx.ellipse(17, -14, 5.5, 2.8, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Chunky high-contrast faceted boulder
    ctx.fillStyle = '#556372';
    ctx.strokeStyle = '#06090e';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-23, 8);
    ctx.lineTo(-19, -17);
    ctx.lineTo(2, -24);
    ctx.lineTo(22, -12);
    ctx.lineTo(24, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upper moonlit stone facet
    ctx.fillStyle = '#7b8c9d';
    ctx.beginPath();
    ctx.moveTo(-16, -15);
    ctx.lineTo(2, -21);
    ctx.lineTo(19, -11);
    ctx.lineTo(5, -4);
    ctx.closePath();
    ctx.fill();

    // Crisp rim highlight
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-17, -15);
    ctx.lineTo(2, -21);
    ctx.lineTo(19, -11);
    ctx.stroke();

    ctx.fillStyle = 'rgba(74, 124, 76, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-6, -4, 9, 4.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lightweight soul wisp near graves (avoids expensive per-prop radial gradient creation)
  if (prop.hasWisp) {
    const col = prop.wispColor || '#22d3ee';
    const wx = Math.sin(elapsed * 2.2 + prop.id) * 9;
    const wy = -28 - Math.abs(Math.cos(elapsed * 1.7 + prop.id)) * 12;
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(wx, wy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(wx, wy, 3.2, 0, Math.PI * 2);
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
  ctx.scale(scale, scale);
  // Unified directional moonlight contact shadow anchoring every skeleton cleanly to the ground
  drawAnimeLongShadow(
    ctx,
    0,
    2,
    isBoss ? 30 : 21,
    isBoss ? 12 : 8.5,
    facing * 6,
    5,
    'rgba(10, 12, 26, 0.54)'
  );
  // Subtle cool blue-violet moonlit rim aura uniting PNG sprites with Graveyard palette
  if (!isMinion && tier !== 'boss' && tier !== 'sub_boss') {
    const rimColor = tier === 'elite' ? 'rgba(139, 92, 246, 0.22)' : 'rgba(129, 140, 248, 0.16)';
    ctx.fillStyle = rimColor;
    ctx.beginPath();
    ctx.ellipse(0, -34, 24, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.scale(facing, 1);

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
  bossCountdown: number,
  unconqueredMode?: { subBossDefeated: boolean; bossDefeated: boolean }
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
  if (unconqueredMode) {
    ctx.fillStyle = '#facc15';
    ctx.fillText(
      unconqueredMode.subBossDefeated ? 'Boss Vàng: ĐÃ HẠ' : 'Boss Vàng: Phía Đông Nam',
      0,
      -200
    );
    ctx.fillStyle = '#f87171';
    ctx.fillText(
      unconqueredMode.bossDefeated
        ? 'Boss Đỏ: ĐÃ HẠ'
        : unconqueredMode.subBossDefeated
          ? 'Boss Đỏ: ĐANG CHỜ TẠI ĐÂY'
          : 'Boss Đỏ: Hạ Boss Vàng trước',
      0,
      -182
    );
  } else {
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
  }

  ctx.restore();
}
