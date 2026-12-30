import { drawGraveProp2D } from './graveyardRenderer.ts';
import type {
  EditorBrush,
  EditorCategory,
  EditorMapJson,
  EditorMode,
  EditorPlacedItem,
  GameZone,
  GraveProp,
  WorldNpc,
} from './types.ts';

export const EDITOR_CELL_SIZE = 80;
export const CUSTOM_MAP_W = 2400; // 30 cols * 80
export const CUSTOM_MAP_H = 1840; // 23 rows * 80

export interface EditorVariantDef {
  key: string;
  label: string;
  shortLabel: string;
  color: string;
  radius: number;
}

export interface EditorCategoryDef {
  id: EditorCategory;
  label: string;
  accent: string;
  variants: EditorVariantDef[];
}

export const EDITOR_CATEGORIES: EditorCategoryDef[] = [
  {
    id: 'tree',
    label: 'Cây cối',
    accent: '#34d399',
    variants: [
      { key: 'green_tree', label: 'Cây xanh', shortLabel: 'Xanh', color: '#22c55e', radius: 24 },
      { key: 'dead_tree', label: 'Cây khô', shortLabel: 'Khô', color: '#94a3b8', radius: 22 },
      { key: 'bush', label: 'Bụi cây', shortLabel: 'Bụi', color: '#4ade80', radius: 14 },
    ],
  },
  {
    id: 'wall',
    label: 'Tường đá',
    accent: '#cbd5e1',
    variants: [
      { key: 'stone_wall', label: 'Tường đá', shortLabel: 'Tường', color: '#94a3b8', radius: 36 },
      { key: 'pillar', label: 'Bia / Cột', shortLabel: 'Cột', color: '#64748b', radius: 24 },
      { key: 'ore_rock', label: 'Đá quặng', shortLabel: 'Quặng', color: '#f59e0b', radius: 26 },
    ],
  },
  {
    id: 'npc',
    label: 'NPC',
    accent: '#fbbf24',
    variants: [
      { key: 'guide', label: 'Dân làng', shortLabel: 'Dân', color: '#38bdf8', radius: 16 },
      { key: 'farmer', label: 'Nông dân', shortLabel: 'Nông', color: '#4ade80', radius: 17 },
      { key: 'blacksmith', label: 'Thợ rèn', shortLabel: 'Rèn', color: '#fb923c', radius: 18 },
    ],
  },
  {
    id: 'monster',
    label: 'Quái vật',
    accent: '#fb7185',
    variants: [
      { key: 'skeleton', label: 'Ma Xương', shortLabel: 'Thường', color: '#e2e8f0', radius: 17 },
      { key: 'archer', label: 'Xương Cung', shortLabel: 'Cung', color: '#38bdf8', radius: 17 },
      { key: 'elite', label: 'Tinh Anh', shortLabel: 'Tinh Anh', color: '#60a5fa', radius: 23 },
      { key: 'sub_boss', label: 'Boss Vàng', shortLabel: 'Boss Vàng', color: '#facc15', radius: 42 },
      { key: 'boss_red', label: 'Boss Đỏ', shortLabel: 'Boss Đỏ', color: '#ef4444', radius: 48 },
    ],
  },
  {
    id: 'portal',
    label: 'Cổng dịch chuyển',
    accent: '#22d3ee',
    variants: [
      { key: 'portal', label: 'Cổng dịch chuyển', shortLabel: 'Cổng', color: '#22d3ee', radius: 28 },
    ],
  },
];

export const EDITOR_ZONE_OPTIONS: { zone: GameZone; label: string }[] = [
  { zone: 'citadel', label: 'Tòa Thành' },
  { zone: 'graveyard', label: 'Nghĩa Trang' },
  { zone: 'farm', label: 'Farm' },
  { zone: 'smithy', label: 'Thợ Rèn' },
  { zone: 'custom', label: 'Map Trống' },
];

export function getZoneDisplayName(zone: GameZone): string {
  return EDITOR_ZONE_OPTIONS.find((z) => z.zone === zone)?.label ?? 'Tòa Thành';
}

export function getCategoryDef(cat: EditorCategory): EditorCategoryDef {
  return EDITOR_CATEGORIES.find((c) => c.id === cat) ?? EDITOR_CATEGORIES[0];
}

export function getVariantDef(cat: EditorCategory, key: string): EditorVariantDef {
  const def = getCategoryDef(cat);
  return def.variants.find((v) => v.key === key) ?? def.variants[0];
}

export function cellKey(c: number, r: number): string {
  return `${c},${r}`;
}

export function worldToCell(
  wx: number,
  wy: number,
  worldW: number,
  worldH: number,
  cellSize = EDITOR_CELL_SIZE
): { c: number; r: number } | null {
  const cols = Math.floor(worldW / cellSize);
  const rows = Math.floor(worldH / cellSize);
  const c = Math.floor(wx / cellSize);
  const r = Math.floor(wy / cellSize);
  if (c < 0 || r < 0 || c >= cols || r >= rows) return null;
  return { c, r };
}

export function cellToWorldCenter(
  c: number,
  r: number,
  cellSize = EDITOR_CELL_SIZE
): { x: number; y: number } {
  return {
    x: c * cellSize + cellSize * 0.5,
    y: r * cellSize + cellSize * 0.5,
  };
}

export function createCustomEditorNpc(
  id: number,
  variant: string,
  x: number,
  y: number
): WorldNpc {
  if (variant === 'farmer') {
    return {
      id,
      kind: 'resident',
      archetype: 'farmer',
      name: 'Nông Dân Tự Đặt',
      x,
      y,
      homeX: x,
      homeY: y,
      vx: 0,
      vy: 0,
      radius: 17,
      facing: 1,
      walkPhase: 0,
      primaryColor: '#4ade80',
      accentColor: '#fde047',
      scale: 1.0,
      attackCooldown: 0,
      attackAnimTimer: 0,
      attackAngle: 0,
      patrolTargetX: x,
      patrolTargetY: y,
      patrolWait: 99,
      patrolRadius: 0,
      speed: 0,
      dialogues: [
        'Mảnh đất này trông rất hợp để dựng trang trại đấy!',
        'Cứ đặt thêm cây xanh xung quanh cho mát mẻ nhé.',
      ],
      dialogueIndex: 0,
      dialogueShowTimer: 0,
      wasPlayerNear: false,
    };
  }
  if (variant === 'blacksmith') {
    return {
      id,
      kind: 'resident',
      archetype: 'miner',
      name: 'Thợ Rèn Tự Đặt',
      x,
      y,
      homeX: x,
      homeY: y,
      vx: 0,
      vy: 0,
      radius: 18,
      facing: -1,
      walkPhase: 0,
      primaryColor: '#fb923c',
      accentColor: '#cbd5e1',
      scale: 1.04,
      attackCooldown: 0,
      attackAnimTimer: 0,
      attackAngle: 0,
      patrolTargetX: x,
      patrolTargetY: y,
      patrolWait: 99,
      patrolRadius: 0,
      speed: 0,
      dialogues: [
        'Đá ở khu vực này cứng cáp lắm, làm tường thành thì hết ý!',
        'Nếu cần thử vũ khí, đặt thêm vài Ma Xương gần đây nhé.',
      ],
      dialogueIndex: 0,
      dialogueShowTimer: 0,
      wasPlayerNear: false,
    };
  }
  return {
    id,
    kind: 'resident',
    archetype: 'man',
    name: 'Dân Làng Tự Đặt',
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    radius: 16,
    facing: 1,
    walkPhase: 0,
    primaryColor: '#38bdf8',
    accentColor: '#e2e8f0',
    scale: 1.0,
    attackCooldown: 0,
    attackAnimTimer: 0,
    attackAngle: 0,
    patrolTargetX: x,
    patrolTargetY: y,
    patrolWait: 99,
    patrolRadius: 0,
    speed: 0,
    dialogues: [
      'Chào mừng bạn tới bản đồ tự thiết kế!',
      'Mọi công trình bạn dựng ở đây đều tương tác được ngay lập tức.',
    ],
    dialogueIndex: 0,
    dialogueShowTimer: 0,
    wasPlayerNear: false,
  };
}

export function drawBlankMapFloor2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  viewLeft: number,
  viewTop: number,
  viewRight: number,
  viewBottom: number,
  tileSize = EDITOR_CELL_SIZE
) {
  ctx.fillStyle = '#202b25';
  ctx.fillRect(0, 0, worldW, worldH);

  const tile = Math.max(16, tileSize);
  const startC = Math.max(0, Math.floor(viewLeft / tile));
  const endC = Math.min(Math.ceil(worldW / tile) - 1, Math.floor(viewRight / tile));
  const startR = Math.max(0, Math.floor(viewTop / tile));
  const endR = Math.min(Math.ceil(worldH / tile) - 1, Math.floor(viewBottom / tile));

  for (let r = startR; r <= endR; r++) {
    for (let c = startC; c <= endC; c++) {
      const x = c * tile;
      const y = r * tile;
      const checker = (c + r) % 2 === 0;
      ctx.fillStyle = checker ? '#24312a' : '#212c26';
      ctx.fillRect(x, y, tile, tile);

      // Subtle deterministic grass speckle
      const seed = Math.sin(c * 19.31 + r * 57.17) * 43758.5453;
      const n = seed - Math.floor(seed);
      if (n > 0.72) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.08)';
        ctx.beginPath();
        ctx.ellipse(
          x + tile * 0.3 + (n * tile * 0.35) % (tile * 0.4),
          y + tile * 0.34 + (n * tile * 0.5) % (tile * 0.35),
          Math.max(5, tile * 0.14),
          Math.max(3, tile * 0.075),
          0.2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
  }

  // Center compass courtyard pad scaled gracefully for small or large maps
  const cx = worldW * 0.5;
  const cy = worldH * 0.5;
  const padRadius = Math.min(118, Math.max(36, Math.min(worldW, worldH) * 0.18));
  ctx.save();
  ctx.fillStyle = '#2f3840';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, padRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, padRadius * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer perimeter stone border
  const bw = Math.min(16, Math.max(8, Math.round(tile * 0.2)));
  ctx.strokeStyle = '#3f4b57';
  ctx.lineWidth = bw;
  ctx.strokeRect(bw * 0.5, bw * 0.5, worldW - bw, worldH - bw);
}

export function drawCustomWallOrTree2D(
  ctx: CanvasRenderingContext2D,
  item: EditorPlacedItem,
  x: number,
  y: number,
  elapsed: number
) {
  if (item.t === 'wall') {
    if (item.k === 'stone_wall') {
      ctx.save();
      ctx.translate(x, y);
      // Ground shadow
      ctx.fillStyle = 'rgba(4, 7, 12, 0.55)';
      ctx.beginPath();
      ctx.roundRect(-36, -24, 76, 68, 8);
      ctx.fill();

      // Thick stone wall block
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-38, -42, 76, 76, 7);
      ctx.fill();
      ctx.stroke();

      // Top parapet lighter bevel
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(-34, -38, 68, 42, 5);
      ctx.fill();

      // Stone brick mortar lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-34, -18);
      ctx.lineTo(34, -18);
      ctx.moveTo(0, -38);
      ctx.lineTo(0, -18);
      ctx.moveTo(-16, -18);
      ctx.lineTo(-16, 4);
      ctx.moveTo(16, -18);
      ctx.lineTo(16, 4);
      ctx.stroke();

      // Moss patch
      ctx.fillStyle = 'rgba(74, 124, 76, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-20, 22, 10, 4.5, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    if (item.k === 'ore_rock') {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(4, 7, 12, 0.5)';
      ctx.beginPath();
      ctx.ellipse(3, 12, 30, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#3f3b3a';
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-26, 8);
      ctx.lineTo(-22, -20);
      ctx.lineTo(-4, -32);
      ctx.lineTo(22, -22);
      ctx.lineTo(28, 6);
      ctx.lineTo(8, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing amber ore veins
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-10, -16);
      ctx.lineTo(-2, -22);
      ctx.lineTo(4, -10);
      ctx.lineTo(-6, -6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.lineTo(18, -12);
      ctx.lineTo(16, 0);
      ctx.lineTo(8, 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    // 'pillar' fallback uses built-in gravestone/pillar renderer
    const prop: GraveProp = {
      id: item.c * 1000 + item.r + 70000,
      kind: 'tombstone',
      x,
      y,
      radius: 24,
      scale: 1.05,
      variant: (item.c + item.r) % 3,
    };
    drawGraveProp2D(ctx, prop, elapsed, 0);
    return;
  }

  // Trees & bushes
  if (item.k === 'dead_tree') {
    const prop: GraveProp = {
      id: item.c * 1000 + item.r + 80000,
      kind: 'dead_tree',
      x,
      y,
      radius: 22,
      scale: 1.05,
      variant: (item.c + item.r) % 2,
    };
    drawGraveProp2D(ctx, prop, elapsed, 0);
    return;
  }

  if (item.k === 'bush') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(4, 7, 12, 0.42)';
    ctx.beginPath();
    ctx.ellipse(2, 8, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-10, -4, 14, 0, Math.PI * 2);
    ctx.arc(10, -3, 13, 0, Math.PI * 2);
    ctx.arc(0, -12, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(-6, -12, 9, 0, Math.PI * 2);
    ctx.arc(7, -9, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Default: Lush green tree
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(4, 7, 12, 0.48)';
  ctx.beginPath();
  ctx.ellipse(3, 11, 30, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#5c4033';
  ctx.strokeStyle = '#1f140e';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-9, -24, 18, 34, 4);
  ctx.fill();
  ctx.stroke();

  // Layered canopy
  ctx.fillStyle = '#166534';
  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-14, -34, 22, 0, Math.PI * 2);
  ctx.arc(15, -34, 21, 0, Math.PI * 2);
  ctx.arc(0, -52, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(-8, -48, 16, 0, Math.PI * 2);
  ctx.arc(11, -40, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCustomPortal2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetZone: GameZone,
  elapsed: number,
  targetLabel?: string
) {
  ctx.save();
  ctx.translate(x, y);

  const pulse = 1 + Math.sin(elapsed * 4.2) * 0.08;
  // Ground aura
  const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 38 * pulse);
  grad.addColorStop(0, 'rgba(34, 211, 238, 0.72)');
  grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.28)');
  grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 38 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Rotating arcane ring
  ctx.save();
  ctx.rotate(elapsed * 1.4);
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Stone portal arch pillars
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#090d14';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-28, -32, 11, 38, 3);
  ctx.roundRect(17, -32, 11, 38, 3);
  ctx.roundRect(-30, -39, 60, 11, 4);
  ctx.fill();
  ctx.stroke();

  // Glowing portal core oval
  ctx.fillStyle = 'rgba(34, 211, 238, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, -10, 15, 21, 0, 0, Math.PI * 2);
  ctx.fill();

  // Destination tag
  const label = `→ ${targetLabel ?? getZoneDisplayName(targetZone)}`;
  ctx.font = '700 11px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(10, 16, 24, 0.86)';
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -62, tw, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#cffafe';
  ctx.fillText(label, 0, -49);

  ctx.restore();
}

export function drawEditorGridOverlay2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  viewLeft: number,
  viewTop: number,
  viewRight: number,
  viewBottom: number,
  placedMap: Map<string, EditorPlacedItem> | undefined,
  hoverCell: { c: number; r: number } | null,
  brush: EditorBrush,
  cellSize = EDITOR_CELL_SIZE
) {
  const cs = Math.max(16, cellSize);
  const maxCols = Math.floor(worldW / cs);
  const maxRows = Math.floor(worldH / cs);

  const startC = Math.max(0, Math.floor(viewLeft / cs));
  const endC = Math.min(maxCols, Math.ceil(viewRight / cs));
  const startR = Math.max(0, Math.floor(viewTop / cs));
  const endR = Math.min(maxRows, Math.ceil(viewBottom / cs));

  ctx.save();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = startC; c <= endC; c++) {
    const x = c * cs;
    ctx.moveTo(x, startR * cs);
    ctx.lineTo(x, endR * cs);
  }
  for (let r = startR; r <= endR; r++) {
    const y = r * cs;
    ctx.moveTo(startC * cs, y);
    ctx.lineTo(endC * cs, y);
  }
  ctx.stroke();

  // Mark cells containing custom placed objects with subtle corner ticks
  if (placedMap && placedMap.size > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.6;
    for (const item of placedMap.values()) {
      if (item.c < startC - 1 || item.c > endC + 1 || item.r < startR - 1 || item.r > endR + 1) {
        continue;
      }
      const x = item.c * cs + 3;
      const y = item.r * cs + 3;
      const s = cs - 6;
      ctx.strokeRect(x, y, s, s);
    }
  }

  // Hover / active paint cell highlight
  if (hoverCell) {
    const hx = hoverCell.c * cs;
    const hy = hoverCell.r * cs;
    const isErase = brush.tool === 'erase';
    ctx.fillStyle = isErase ? 'rgba(244, 63, 94, 0.22)' : 'rgba(52, 211, 153, 0.2)';
    ctx.strokeStyle = isErase ? '#fb7185' : '#34d399';
    ctx.lineWidth = 2.4;
    ctx.fillRect(hx + 2, hy + 2, cs - 4, cs - 4);
    ctx.strokeRect(hx + 2, hy + 2, cs - 4, cs - 4);
    if (isErase) {
      const pad = Math.max(8, cs * 0.22);
      ctx.beginPath();
      ctx.moveTo(hx + pad, hy + pad);
      ctx.lineTo(hx + cs - pad, hy + cs - pad);
      ctx.moveTo(hx + cs - pad, hy + pad);
      ctx.lineTo(hx + pad, hy + cs - pad);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function serializeEditorMapJson(
  zone: GameZone,
  mode: EditorMode,
  worldW: number,
  worldH: number,
  placedMap: Map<string, EditorPlacedItem> | undefined,
  cellSize = EDITOR_CELL_SIZE,
  spawn?: { c: number; r: number }
): string {
  const items: EditorPlacedItem[] = [];
  if (placedMap) {
    for (const it of placedMap.values()) {
      const compact: EditorPlacedItem = { c: it.c, r: it.r, t: it.t, k: it.k };
      if (it.name) compact.name = it.name;
      if (it.t === 'portal') {
        if (it.to) compact.to = it.to;
        if (it.targetMapRaw) compact.targetMapRaw = it.targetMapRaw;
        if (typeof it.targetX === 'number') compact.targetX = it.targetX;
        if (typeof it.targetY === 'number') compact.targetY = it.targetY;
      }
      if (it.t === 'monster' && Array.isArray(it.drops) && it.drops.length > 0) {
        compact.drops = it.drops;
      }
      items.push(compact);
    }
  }
  const payload: EditorMapJson = {
    v: 1,
    m: mode,
    z: zone,
    cs: cellSize,
    w: worldW,
    h: worldH,
    ...(spawn ? { spawn } : {}),
    items,
  };
  return JSON.stringify(payload);
}

const VALID_ZONES = new Set<GameZone>(['graveyard', 'citadel', 'farm', 'smithy', 'custom']);
const VALID_CATS = new Set<EditorCategory>(['tree', 'wall', 'npc', 'monster', 'portal']);

function normalizeMapSlug(raw: string): string {
  return raw
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.json$/i, '')
    .replace(/[\s-]+/g, '_')
    .trim();
}

export function resolvePortalTargetZone(rawTarget?: string): {
  zone: GameZone | null;
  customFile?: string;
  displayLabel: string;
} {
  const trimmed = (rawTarget ?? '').trim();
  if (!trimmed) {
    return { zone: 'citadel', displayLabel: 'Tòa Thành' };
  }
  const slug = normalizeMapSlug(trimmed);
  if (slug === 'toa_thanh' || slug === 'toathanh' || slug === 'citadel' || slug === 'thanh') {
    return { zone: 'citadel', displayLabel: 'Tòa Thành' };
  }
  if (
    slug === 'nghia_trang' ||
    slug === 'nghiatrang' ||
    slug === 'graveyard' ||
    slug === 'nghia_dia'
  ) {
    return { zone: 'graveyard', displayLabel: 'Nghĩa Trang' };
  }
  if (slug === 'nong_trai' || slug === 'nongtrai' || slug === 'farm') {
    return { zone: 'farm', displayLabel: 'Farm' };
  }
  if (slug === 'tho_ren' || slug === 'thoren' || slug === 'smithy' || slug === 'lo_ren') {
    return { zone: 'smithy', displayLabel: 'Thợ Rèn' };
  }
  if (slug === 'custom' || slug === 'map_trong') {
    return { zone: 'custom', displayLabel: 'Map Trống' };
  }

  const file = trimmed.toLowerCase().endsWith('.json') ? trimmed : `${trimmed}.json`;
  return { zone: null, customFile: file, displayLabel: trimmed.replace(/\.json$/i, '') };
}

function parseDropsArray(rawDrops: unknown): { itemId: string; chance: number }[] | undefined {
  if (!Array.isArray(rawDrops)) return undefined;
  const valid = rawDrops
    .filter(
      (d): d is { itemId: string; chance: number } =>
        Boolean(
          d &&
            typeof d === 'object' &&
            typeof (d as { itemId?: unknown }).itemId === 'string' &&
            (d as { itemId: string }).itemId.trim().length > 0 &&
            typeof (d as { chance?: unknown }).chance === 'number' &&
            Number.isFinite((d as { chance: number }).chance) &&
            (d as { chance: number }).chance > 0
        )
    )
    .map((d) => ({ itemId: d.itemId.trim(), chance: d.chance }));
  return valid.length > 0 ? valid : undefined;
}

function mapMakerObjectToCategoryAndVariant(
  rawId: string,
  rawObj: Record<string, unknown>
): { t: EditorCategory; k: string } {
  const id = normalizeMapSlug(rawId);

  if (id === 'boss_red' || id === 'boss_do' || id === 'red_boss') {
    return { t: 'monster', k: 'boss_red' };
  }
  if (id === 'sub_boss' || id === 'boss_gold' || id === 'boss_vang' || id === 'boss') {
    return { t: 'monster', k: 'sub_boss' };
  }
  if (id === 'elite' || id === 'tinh_anh' || id === 'skeleton_elite') {
    return { t: 'monster', k: 'elite' };
  }
  if (id === 'archer' || id === 'xuong_cung' || id === 'skeleton_archer') {
    return { t: 'monster', k: 'archer' };
  }
  if (
    id === 'skeleton' ||
    id === 'ma_xuong' ||
    id === 'monster' ||
    id === 'enemy' ||
    id === 'quai' ||
    id.startsWith('monster_') ||
    id.startsWith('boss_') ||
    id.startsWith('skeleton_')
  ) {
    return { t: 'monster', k: 'skeleton' };
  }

  if (id === 'dead_tree' || id === 'cay_kho') {
    return { t: 'tree', k: 'dead_tree' };
  }
  if (id === 'bush' || id === 'bui_cay') {
    return { t: 'tree', k: 'bush' };
  }
  if (id === 'tree' || id === 'green_tree' || id === 'cay' || id.startsWith('tree_')) {
    return { t: 'tree', k: 'green_tree' };
  }

  if (id === 'ore_rock' || id === 'rock' || id === 'da_quang') {
    return { t: 'wall', k: 'ore_rock' };
  }
  if (id === 'pillar' || id === 'tombstone' || id === 'grave' || id === 'bia' || id === 'cot') {
    return { t: 'wall', k: 'pillar' };
  }
  if (
    id === 'wall' ||
    id === 'wall_stone' ||
    id === 'stone_wall' ||
    id === 'tuong' ||
    id.startsWith('wall_')
  ) {
    return { t: 'wall', k: 'stone_wall' };
  }

  if (id === 'farmer' || id === 'nong_dan') {
    return { t: 'npc', k: 'farmer' };
  }
  if (id === 'blacksmith' || id === 'tho_ren') {
    return { t: 'npc', k: 'blacksmith' };
  }
  if (id === 'npc' || id === 'guide' || id === 'villager' || id === 'dan_lang' || id.startsWith('npc_')) {
    return { t: 'npc', k: 'guide' };
  }

  if (Array.isArray(rawObj.drops) && rawObj.drops.length > 0) {
    return { t: 'monster', k: 'skeleton' };
  }
  if (typeof rawObj.npcName === 'string' && rawObj.npcName.trim().length > 0) {
    return { t: 'npc', k: 'guide' };
  }
  return { t: 'wall', k: 'pillar' };
}

export function parseEditorMapJson(rawText: string): {
  ok: true;
  data: EditorMapJson;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'File JSON không đúng định dạng bản đồ.' };
    }

    // Format 1: Map Maker schema ({ name?, cols, rows, tileSize?, objects: [...] })
    if (Array.isArray(parsed.objects)) {
      const tileSize =
        typeof parsed.tileSize === 'number' && Number.isFinite(parsed.tileSize) && parsed.tileSize >= 16
          ? Math.round(parsed.tileSize)
          : 48;

      let maxFoundCol = 0;
      let maxFoundRow = 0;
      for (const rawObj of parsed.objects) {
        if (!rawObj || typeof rawObj !== 'object') continue;
        const o = rawObj as Record<string, unknown>;
        const c = typeof o.col === 'number' ? o.col : typeof o.c === 'number' ? o.c : 0;
        const r = typeof o.row === 'number' ? o.row : typeof o.r === 'number' ? o.r : 0;
        if (Number.isFinite(c)) maxFoundCol = Math.max(maxFoundCol, Math.floor(c));
        if (Number.isFinite(r)) maxFoundRow = Math.max(maxFoundRow, Math.floor(r));
      }

      const cols =
        typeof parsed.cols === 'number' && Number.isFinite(parsed.cols) && parsed.cols >= 1
          ? Math.round(parsed.cols)
          : Math.max(10, maxFoundCol + 1);
      const rows =
        typeof parsed.rows === 'number' && Number.isFinite(parsed.rows) && parsed.rows >= 1
          ? Math.round(parsed.rows)
          : Math.max(10, maxFoundRow + 1);

      const w = cols * tileSize;
      const h = rows * tileSize;

      const cleanItems: EditorPlacedItem[] = [];
      const seen = new Set<string>();
      let spawn: { c: number; r: number } | undefined;

      for (const rawObj of parsed.objects) {
        if (!rawObj || typeof rawObj !== 'object') continue;
        const o = rawObj as Record<string, unknown>;
        const colRaw = typeof o.col === 'number' ? o.col : o.c;
        const rowRaw = typeof o.row === 'number' ? o.row : o.r;
        if (
          typeof colRaw !== 'number' ||
          typeof rowRaw !== 'number' ||
          !Number.isFinite(colRaw) ||
          !Number.isFinite(rowRaw)
        ) {
          continue;
        }
        const c = Math.max(0, Math.min(cols - 1, Math.floor(colRaw)));
        const r = Math.max(0, Math.min(rows - 1, Math.floor(rowRaw)));
        const rawId = typeof o.id === 'string' ? o.id.trim() : '';
        const slugId = normalizeMapSlug(rawId);

        if (slugId === 'player_spawn' || slugId === 'spawn') {
          spawn = { c, r };
          continue;
        }

        const key = cellKey(c, r);
        if (seen.has(key)) continue;
        seen.add(key);

        if (slugId === 'portal' || slugId.startsWith('portal_')) {
          const targetMapRaw =
            typeof o.targetMap === 'string'
              ? o.targetMap.trim()
              : typeof o.to === 'string'
                ? o.to.trim()
                : 'toa_thanh';
          const resolved = resolvePortalTargetZone(targetMapRaw);
          const cleanPortal: EditorPlacedItem = {
            c,
            r,
            t: 'portal',
            k: 'portal',
            to: resolved.zone ?? 'citadel',
            targetMapRaw: targetMapRaw || undefined,
            targetX: typeof o.targetX === 'number' && Number.isFinite(o.targetX) ? o.targetX : undefined,
            targetY: typeof o.targetY === 'number' && Number.isFinite(o.targetY) ? o.targetY : undefined,
          };
          cleanItems.push(cleanPortal);
          continue;
        }

        const mapped = mapMakerObjectToCategoryAndVariant(rawId, o);
        const npcName = typeof o.npcName === 'string' && o.npcName.trim() ? o.npcName.trim() : undefined;
        const clean: EditorPlacedItem = {
          c,
          r,
          t: mapped.t,
          k: mapped.k,
          ...(npcName ? { name: npcName } : {}),
        };
        if (mapped.t === 'monster') {
          const drops = parseDropsArray(o.drops);
          if (drops) clean.drops = drops;
        }
        cleanItems.push(clean);
      }

      return {
        ok: true,
        data: {
          v: 1,
          m: 'blank',
          z: 'custom',
          cs: tileSize,
          w,
          h,
          name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : undefined,
          ...(spawn ? { spawn } : {}),
          items: cleanItems,
        },
      };
    }

    // Format 2: Legacy / Built-in EditorMapJson ({ v, m, z, cs, w, h, items: [...] })
    if (!Array.isArray(parsed.items)) {
      return { ok: false, error: 'File JSON không đúng định dạng bản đồ.' };
    }
    const mode: EditorMode = parsed.m === 'blank' ? 'blank' : 'overlay';
    const rawZone = parsed.z as GameZone | undefined;
    const zone: GameZone =
      mode === 'blank'
        ? 'custom'
        : rawZone && VALID_ZONES.has(rawZone)
          ? rawZone
          : 'citadel';
    const cs = typeof parsed.cs === 'number' && parsed.cs >= 16 ? Math.round(parsed.cs) : EDITOR_CELL_SIZE;
    const w = typeof parsed.w === 'number' && parsed.w >= cs * 2 ? Math.round(parsed.w) : CUSTOM_MAP_W;
    const h = typeof parsed.h === 'number' && parsed.h >= cs * 2 ? Math.round(parsed.h) : CUSTOM_MAP_H;
    const maxCols = Math.max(1, Math.floor(w / cs));
    const maxRows = Math.max(1, Math.floor(h / cs));

    const cleanItems: EditorPlacedItem[] = [];
    const seen = new Set<string>();
    for (const rawItem of parsed.items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const ri = rawItem as Record<string, unknown>;
      if (
        typeof ri.c !== 'number' ||
        typeof ri.r !== 'number' ||
        !Number.isInteger(ri.c) ||
        !Number.isInteger(ri.r)
      ) {
        continue;
      }
      if (ri.c < 0 || ri.r < 0 || ri.c >= maxCols || ri.r >= maxRows) {
        continue;
      }
      if (typeof ri.t !== 'string' || !VALID_CATS.has(ri.t as EditorCategory)) continue;
      const cat = ri.t as EditorCategory;
      const vDef = getVariantDef(cat, typeof ri.k === 'string' ? ri.k : '');
      const key = cellKey(ri.c, ri.r);
      if (seen.has(key)) continue;
      seen.add(key);

      const clean: EditorPlacedItem = {
        c: ri.c,
        r: ri.r,
        t: cat,
        k: vDef.key,
        ...(typeof ri.name === 'string' && ri.name.trim() ? { name: ri.name.trim() } : {}),
      };
      if (cat === 'portal') {
        const rawTo = typeof ri.to === 'string' ? (ri.to as GameZone) : undefined;
        clean.to = rawTo && VALID_ZONES.has(rawTo) ? rawTo : 'citadel';
        if (typeof ri.targetMapRaw === 'string' && ri.targetMapRaw.trim()) {
          clean.targetMapRaw = ri.targetMapRaw.trim();
        }
        if (typeof ri.targetX === 'number' && Number.isFinite(ri.targetX)) clean.targetX = ri.targetX;
        if (typeof ri.targetY === 'number' && Number.isFinite(ri.targetY)) clean.targetY = ri.targetY;
      }
      if (cat === 'monster') {
        const drops = parseDropsArray(ri.drops);
        if (drops) clean.drops = drops;
      }
      cleanItems.push(clean);
    }

    const rawSpawn = parsed.spawn as { c?: unknown; r?: unknown } | undefined;
    const spawn =
      rawSpawn &&
      typeof rawSpawn.c === 'number' &&
      typeof rawSpawn.r === 'number' &&
      Number.isFinite(rawSpawn.c) &&
      Number.isFinite(rawSpawn.r)
        ? { c: Math.floor(rawSpawn.c), r: Math.floor(rawSpawn.r) }
        : undefined;

    return {
      ok: true,
      data: {
        v: 1,
        m: mode,
        z: zone,
        cs,
        w,
        h,
        name: typeof parsed.name === 'string' ? parsed.name.trim() : undefined,
        ...(spawn ? { spawn } : {}),
        items: cleanItems,
      },
    };
  } catch {
    return { ok: false, error: 'Không thể đọc file JSON. Vui lòng chọn file bản đồ hợp lệ.' };
  }
}
