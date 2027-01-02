import {
  CITADEL_TREE_PALETTE,
  drawAnimeBush25D,
  drawAnimeOreRock25D,
  drawAnimeStoneBlock25D,
  drawAnimeTree25D,
  getAnimeTilePattern,
} from './animeTextures.ts';
import {
  drawDynamicProp2D,
  drawDynamicTile2D,
  getDynamicVisualImageSrc,
  sanitizeDynamicImageSrc,
} from './dynamicRenderer.ts';
import { drawGraveProp2D } from './graveyardRenderer.ts';
import {
  CUSTOM_NPC_PARTS_STORAGE_KEY,
  NPCS_STORAGE_KEY,
  STARTER_NPCS,
  extractUsedCustomParts,
  sanitizeCustomPartsList,
  sanitizeNpcAppearance,
  type CustomNpcPart,
  type GameNpc,
  type NpcAppearance,
} from '../components/NpcAvatarSvg.tsx';
import { npcAppearanceToLegacyCustomAppearance } from './npcBridge.ts';
import type {
  CharacterGender,
  DynamicTileSpec,
  DynamicVisualSpec,
  EditorBrush,
  EditorCategory,
  EditorMapJson,
  EditorMode,
  EditorPlacedItem,
  GameZone,
  GraveProp,
  NpcAccessoryId,
  NpcBeardStyleId,
  NpcBodyBuildId,
  NpcCustomAppearance,
  NpcFaceStyleId,
  NpcHairStyleId,
  NpcHatStyleId,
  NpcHeldItemId,
  OutfitStyleId,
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
  { zone: 'training', label: 'Phòng Tập Luyện' },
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
  tileSize = EDITOR_CELL_SIZE,
  dynamicTiles?: DynamicTileSpec[],
  elapsed = 0
) {
  // Seamless hand-painted Anime meadow grass base (matching Citadel daylight tone)
  const grassPat = getAnimeTilePattern(ctx, 'citadel_grass', 0.9);
  ctx.fillStyle = grassPat ?? '#587842';
  ctx.fillRect(0, 0, worldW, worldH);

  // Subtle warm top-left sunlight gradient
  const sunWash = ctx.createLinearGradient(0, 0, worldW, worldH);
  sunWash.addColorStop(0, 'rgba(255, 245, 200, 0.16)');
  sunWash.addColorStop(0.6, 'rgba(255, 232, 175, 0.03)');
  sunWash.addColorStop(1, 'rgba(30, 34, 24, 0.2)');
  ctx.fillStyle = sunWash;
  ctx.fillRect(0, 0, worldW, worldH);

  // Custom JSON floor / ground tiles (imageBase64, spriteUrl, or procedural Anime patterns)
  if (dynamicTiles && dynamicTiles.length > 0) {
    const cs = Math.max(16, tileSize);
    for (const tile of dynamicTiles) {
      const tx = tile.c * cs;
      const ty = tile.r * cs;
      const tw = (tile.w ?? 1) * cs;
      const th = (tile.h ?? 1) * cs;
      if (tx + tw < viewLeft || tx > viewRight || ty + th < viewTop || ty > viewBottom) {
        continue;
      }
      drawDynamicTile2D(ctx, tile, cs, elapsed);
    }
  }

  // Soft translucent grid hint so custom map tiles remain cleanly aligned
  const tile = Math.max(16, tileSize);
  const startC = Math.max(0, Math.floor(viewLeft / tile));
  const endC = Math.min(Math.ceil(worldW / tile) - 1, Math.floor(viewRight / tile));
  const startR = Math.max(0, Math.floor(viewTop / tile));
  const endR = Math.min(Math.ceil(worldH / tile) - 1, Math.floor(viewBottom / tile));

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.075)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = startC; c <= endC + 1; c++) {
    const x = c * tile;
    ctx.moveTo(x, startR * tile);
    ctx.lineTo(x, (endR + 1) * tile);
  }
  for (let r = startR; r <= endR + 1; r++) {
    const y = r * tile;
    ctx.moveTo(startC * tile, y);
    ctx.lineTo((endC + 1) * tile, y);
  }
  ctx.stroke();
  ctx.restore();

  // Center textured stone compass pad scaled gracefully for small or large maps
  const cx = worldW * 0.5;
  const cy = worldH * 0.5;
  const padRadius = Math.min(118, Math.max(36, Math.min(worldW, worldH) * 0.18));
  const stonePat = getAnimeTilePattern(ctx, 'citadel_stone', 0.72);
  ctx.save();
  ctx.fillStyle = 'rgba(30, 24, 16, 0.28)';
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 6, padRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = stonePat ?? '#b7afa0';
  ctx.strokeStyle = '#4e4234';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, padRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 200, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, padRadius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer perimeter beveled stone border
  const bw = Math.min(18, Math.max(8, Math.round(tile * 0.22)));
  ctx.strokeStyle = '#4a3e30';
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
  const vis = item.visual;
  const hasImage = Boolean(getDynamicVisualImageSrc(vis));
  const hasCustomAttrs = Boolean(
    vis &&
      (vis.color ||
        vis.secondaryColor ||
        vis.glowColor ||
        vis.shape ||
        vis.style ||
        vis.pattern ||
        vis.size !== undefined ||
        vis.scale !== undefined ||
        (vis.accessories && vis.accessories.length > 0))
  );
  const knownBuiltInKeys = new Set([
    'stone_wall',
    'ore_rock',
    'pillar',
    'dead_tree',
    'bush',
    'green_tree',
  ]);
  const isUnknownRawId = Boolean(
    vis?.rawId &&
      !knownBuiltInKeys.has(normalizeMapSlug(vis.rawId)) &&
      !/^(?:wall|wall_stone|stone_wall|tuong|ore_rock|rock|da_quang|pillar|tombstone|grave|bia|cot|dead_tree|cay_kho|bush|bui_cay|tree|green_tree|cay)$/.test(
        normalizeMapSlug(vis.rawId)
      )
  );

  if (hasImage || hasCustomAttrs || isUnknownRawId) {
    drawDynamicProp2D(
      ctx,
      vis,
      vis?.rawId || item.name || item.k,
      x,
      y,
      elapsed,
      item.c * 31 + item.r * 17,
      item.t
    );
    return;
  }

  if (item.t === 'wall') {
    if (item.k === 'stone_wall') {
      drawAnimeStoneBlock25D(ctx, x - 38, y - 24, 76, 48, 26, {
        topColor: '#c9c1b0',
        topHighlight: '#ece5d6',
        frontColor: '#918778',
        frontDark: '#63594b',
        outline: '#3b3026',
        mossColor: '#6b9044',
        mossChance: 0.75,
        seed: item.c * 31 + item.r * 17,
        radius: 6,
      });
      return;
    }
    if (item.k === 'ore_rock') {
      ctx.save();
      ctx.translate(x, y);
      drawAnimeOreRock25D(ctx, 1.08, '#f59e0b', item.c * 19 + item.r * 13);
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
    drawAnimeBush25D(ctx, 1.1, CITADEL_TREE_PALETTE, item.c * 13 + item.r * 7, true);
    ctx.restore();
    return;
  }

  // Default: Lush layered Anime 2D tree with breeze sway
  ctx.save();
  ctx.translate(x, y);
  drawAnimeTree25D(ctx, 1.05, CITADEL_TREE_PALETTE, elapsed, item.c * 17 + item.r * 23);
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

  // Destination tag (clamp overly long names so neighboring portals stay readable)
  const rawLabel = targetLabel ?? getZoneDisplayName(targetZone);
  const fullLabel = `→ ${rawLabel}`;
  ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const maxTextW = 138;
  let label = fullLabel;
  if (ctx.measureText(label).width > maxTextW) {
    let trimmed = rawLabel;
    while (trimmed.length > 4 && ctx.measureText(`→ ${trimmed}…`).width > maxTextW) {
      trimmed = trimmed.slice(0, -1).trimEnd();
    }
    label = `→ ${trimmed}…`;
  }
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(10, 16, 24, 0.88)';
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.58)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -62, tw, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#cffafe';
  ctx.fillText(label, 0, -49.5);

  ctx.restore();
}

export function drawCoordGridOverlay2D(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  viewLeft: number,
  viewTop: number,
  viewRight: number,
  viewBottom: number,
  cellSize: number,
  playerTile: { c: number; r: number },
  zoom = 1
) {
  const cs = Math.max(16, cellSize);
  const maxCols = Math.ceil(worldW / cs);
  const maxRows = Math.ceil(worldH / cs);

  const startC = Math.max(0, Math.floor(viewLeft / cs));
  const endC = Math.min(maxCols, Math.ceil(viewRight / cs));
  const startR = Math.max(0, Math.floor(viewTop / cs));
  const endR = Math.min(maxRows, Math.ceil(viewBottom / cs));

  ctx.save();
  // Faint grid lines strictly inside the visible viewport
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.lineWidth = Math.max(0.8, 1 / Math.max(0.4, zoom));
  ctx.beginPath();
  for (let c = startC; c <= endC; c++) {
    const x = Math.min(worldW, c * cs);
    ctx.moveTo(x, Math.max(0, startR * cs));
    ctx.lineTo(x, Math.min(worldH, endR * cs));
  }
  for (let r = startR; r <= endR; r++) {
    const y = Math.min(worldH, r * cs);
    ctx.moveTo(Math.max(0, startC * cs), y);
    ctx.lineTo(Math.min(worldW, endC * cs), y);
  }
  ctx.stroke();

  // Faint (x, y) coordinates on each visible tile (skip when zoomed out too small to read)
  const screenCellPx = cs * Math.max(0.25, zoom);
  const drawLabels = screenCellPx >= 30;
  if (drawLabels) {
    const fontPx = Math.max(10, Math.min(13, Math.round(cs * 0.155)));
    ctx.font = `600 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxLabelC = Math.min(maxCols - 1, endC);
    const maxLabelR = Math.min(maxRows - 1, endR);
    for (let r = startR; r <= maxLabelR; r++) {
      const cy = r * cs + cs * 0.5;
      if (cy > worldH - 6) continue;
      for (let c = startC; c <= maxLabelC; c++) {
        const cx = c * cs + cs * 0.5;
        if (cx > worldW - 6) continue;
        const isPlayerCell = c === playerTile.c && r === playerTile.r;
        const label = `${c},${r}`;
        ctx.fillStyle = isPlayerCell
          ? 'rgba(103, 232, 249, 0.96)'
          : 'rgba(226, 232, 240, 0.38)';
        ctx.fillText(label, cx, cy);
      }
    }
  }

  // Highlight tile under the player's feet
  const px = playerTile.c * cs;
  const py = playerTile.r * cs;
  if (px < worldW && py < worldH && playerTile.c >= 0 && playerTile.r >= 0) {
    const pw = Math.min(cs, worldW - px);
    const ph = Math.min(cs, worldH - py);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
    ctx.fillRect(px + 1, py + 1, Math.max(0, pw - 2), Math.max(0, ph - 2));
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.8)';
    ctx.lineWidth = Math.max(1.8, 2.2 / Math.max(0.5, zoom));
    ctx.strokeRect(px + 1.5, py + 1.5, Math.max(0, pw - 3), Math.max(0, ph - 3));
  }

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
  spawn?: { c: number; r: number },
  extraNpcCustomParts?: CustomNpcPart[]
): string {
  const items: EditorPlacedItem[] = [];
  const usedPartsPool: CustomNpcPart[] = [...(extraNpcCustomParts ?? [])];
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
      if (it.t === 'npc') {
        if (it.npcId) compact.npcId = it.npcId;
        if (it.shopId) compact.shopId = it.shopId;
        if (Array.isArray(it.dialogues) && it.dialogues.length > 0) {
          compact.dialogues = it.dialogues;
        }
        if (it.npcAppearance) {
          compact.npcAppearance = it.npcAppearance;
        }
        if (it.svgAppearance) {
          compact.svgAppearance = it.svgAppearance;
        }
        if (Array.isArray(it.customParts) && it.customParts.length > 0) {
          compact.customParts = it.customParts;
          usedPartsPool.push(...it.customParts);
        }
      }
      if (it.visual) {
        compact.visual = it.visual;
      }
      items.push(compact);
    }
  }
  const cleanNpcCustomParts = sanitizeCustomPartsList(usedPartsPool);
  const payload: EditorMapJson = {
    v: 1,
    m: mode,
    z: zone,
    cs: cellSize,
    w: worldW,
    h: worldH,
    ...(spawn ? { spawn } : {}),
    ...(cleanNpcCustomParts.length > 0 ? { npcCustomParts: cleanNpcCustomParts } : {}),
    items,
  };
  return JSON.stringify(payload);
}

const VALID_ZONES = new Set<GameZone>(['graveyard', 'citadel', 'farm', 'smithy', 'training', 'custom']);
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
    slug === 'phong_tap' ||
    slug === 'phong_tap_luyen' ||
    slug === 'phongtap' ||
    slug === 'training'
  ) {
    return { zone: 'training', displayLabel: 'Phòng Tập Luyện' };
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

const NPC_COLOR_ALIASES: Record<string, string> = {
  den: '#1f1726',
  black: '#1f1726',
  den_tuyen: '#1f1726',
  trang: '#f8fafc',
  white: '#f8fafc',
  bac: '#cbd5e1',
  silver: '#cbd5e1',
  xam: '#64748b',
  gray: '#64748b',
  grey: '#64748b',
  do: '#dc2626',
  red: '#dc2626',
  huyet_sac: '#b91c1c',
  do_tham: '#e11d48',
  vang: '#eab308',
  yellow: '#eab308',
  gold: '#f59e0b',
  vang_kim: '#f59e0b',
  cam: '#ea580c',
  orange: '#ea580c',
  nau: '#78350f',
  brown: '#78350f',
  xanh: '#2563eb',
  blue: '#2563eb',
  xanh_duong: '#2563eb',
  lam: '#2563eb',
  xanh_la: '#16a34a',
  green: '#16a34a',
  luc: '#059669',
  xanh_ngoc: '#0d9488',
  cyan: '#06b6d4',
  tim: '#7c3aed',
  purple: '#7c3aed',
  hong: '#ec4899',
  pink: '#ec4899',
  da_sang: '#fcedea',
  da_ngam: '#d1a384',
  da_nau: '#b07d56',
};

function parseNpcColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 40) return undefined;
  if (/^(?:data:|blob:|javascript:)/i.test(trimmed)) return undefined;
  if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return trimmed;
  }
  if (/^(?:rgb|hsl)a?\([\d\s.,%+-]+\)$/i.test(trimmed)) {
    return trimmed;
  }
  const slug = normalizeMapSlug(trimmed);
  return NPC_COLOR_ALIASES[slug];
}

function parseNpcGender(raw: unknown): CharacterGender | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = normalizeMapSlug(raw);
  if (!s) return undefined;
  if (s === 'female' || s === 'nu' || s === 'woman' || s === 'girl' || s === 'f' || s === 'co' || s === 'chi' || s === 'ba') {
    return 'female';
  }
  if (s === 'male' || s === 'nam' || s === 'man' || s === 'boy' || s === 'm' || s === 'anh' || s === 'chu' || s === 'ong') {
    return 'male';
  }
  return undefined;
}

function parseNpcGenderAge(raw: unknown): {
  gender?: CharacterGender;
  impliedBuild?: NpcBodyBuildId;
  rawSlug?: string;
} {
  if (typeof raw !== 'string') return {};
  const s = normalizeMapSlug(raw);
  if (!s) return {};
  const isFemale =
    s.includes('female') ||
    s.includes('woman') ||
    s.includes('girl') ||
    /(?:^|_)(?:nu|co|chi|ba)(?:$|_)/.test(s);
  const isMale =
    !isFemale &&
    (s.includes('male') ||
      s.includes('man') ||
      s.includes('boy') ||
      s.includes('elder') ||
      s.includes('old') ||
      /(?:^|_)(?:nam|anh|chu|ong|lao|gia)(?:$|_)/.test(s));
  const isElder =
    s.includes('elder') ||
    s.includes('old') ||
    /(?:^|_)(?:lao|gia|cu_gia|ong_gia|ba_gia)(?:$|_)/.test(s);
  const isChild =
    s.includes('child') ||
    s.includes('kid') ||
    s.includes('boy') ||
    s.includes('girl') ||
    s.includes('tre_em') ||
    s.includes('tre_con');
  return {
    gender: isFemale ? 'female' : isMale ? 'male' : undefined,
    impliedBuild: isElder ? 'elder' : isChild ? 'child' : undefined,
    rawSlug: s,
  };
}

function parseNpcHairStyle(raw: unknown): { hairStyle?: NpcHairStyleId; bald?: boolean } {
  if (typeof raw !== 'string') return {};
  const s = normalizeMapSlug(raw);
  if (!s) return {};
  if (
    s.includes('side_balding') ||
    s.includes('balding') ||
    s.includes('receding') ||
    s.includes('hoi_dinh') ||
    s.includes('toc_hai_ben')
  ) {
    return { hairStyle: 'side_balding' };
  }
  if (s === 'bald' || s === 'troc' || s === 'hoi' || s === 'dau_troc' || s === 'none' || s === 'khong') {
    return { bald: true };
  }
  if (s.includes('ponytail') || s.includes('duoi_ngua') || s.includes('buoc')) return { hairStyle: 'ponytail' };
  if (s.includes('long') || s.includes('toc_dai') || s === 'dai') return { hairStyle: 'long' };
  if (s.includes('spiky') || s.includes('gai') || s.includes('nhon')) return { hairStyle: 'spiky' };
  if (s.includes('bun') || s.includes('bui') || s.includes('topknot')) return { hairStyle: 'bun' };
  if (s.includes('classic') || s.includes('short') || s.includes('co_dien') || s.includes('ngan') || s === 'default') {
    return { hairStyle: 'classic' };
  }
  return {};
}

function parseNpcBeardStyle(raw: unknown): NpcBeardStyleId | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = normalizeMapSlug(raw);
  if (!s) return undefined;
  if (s === 'none' || s === 'khong' || s === 'clean') return 'none';
  if (s.includes('long_elder') || s.includes('elder') || s.includes('rau_dai') || s.includes('long')) {
    return 'long_elder';
  }
  if (s.includes('mustache') || s.includes('moustache') || s.includes('ria')) return 'mustache';
  if (s.includes('goatee') || s.includes('chin') || s.includes('rau_de')) return 'goatee';
  if (s.includes('full') || s.includes('thick') || s.includes('beard') || s.includes('rau')) {
    return 'full';
  }
  return undefined;
}

function parseNpcHatStyle(raw: unknown): NpcHatStyleId | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = normalizeMapSlug(raw);
  if (!s) return undefined;
  if (s === 'none' || s === 'khong') return 'none';
  if (
    s.includes('merchant_cap') ||
    s.includes('merchant') ||
    s.includes('noble_cap') ||
    s.includes('scholar_cap') ||
    s.includes('mu_thuong_nhan') ||
    s.includes('mu_quan') ||
    s.includes('khan_dong')
  ) {
    return 'merchant_cap';
  }
  if (s.includes('conical') || s.includes('non_la') || s.includes('straw_hat') || s.includes('mu_la')) {
    return 'conical_hat';
  }
  if (s.includes('crown') || s.includes('vuong_mien')) return 'crown';
  if (s.includes('headband') || s.includes('bang_do')) return 'headband';
  if (s.includes('ribbon') || s.includes('bow') || /(?:^|_)(?:no|no_toc)(?:$|_)/.test(s)) return 'ribbon';
  if (s.includes('hat') || s.includes('cap') || /(?:^|_)(?:mu|non)(?:$|_)/.test(s)) return 'hat';
  return undefined;
}

function parseNpcHeldItem(raw: unknown): NpcHeldItemId | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = normalizeMapSlug(raw);
  if (!s) return undefined;
  if (s === 'none' || s === 'khong') return 'none';
  if (s.includes('lantern') || s.includes('den_long') || s.includes('lamp') || /(?:^|_)den(?:$|_)/.test(s)) {
    return 'lantern';
  }
  if (s.includes('staff') || s.includes('truong') || s.includes('gay_phep')) return 'staff';
  if (s.includes('cane') || s.includes('walking_stick') || /(?:^|_)gay(?:$|_)/.test(s)) return 'cane';
  if (s.includes('book') || s.includes('tome') || s.includes('sach')) return 'book';
  if (s.includes('scroll') || s.includes('cuon_thu') || s.includes('bi_kip')) return 'scroll';
  if (s.includes('hoe') || s.includes('cuoc')) return 'hoe';
  if (s.includes('hammer') || s.includes('bua')) return 'hammer';
  if (s.includes('sword') || s.includes('kiem')) return 'sword';
  return undefined;
}

function parseNpcFaceStyle(raw: unknown): NpcFaceStyleId | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = normalizeMapSlug(raw);
  if (!s) return undefined;
  if (
    s.includes('wrinkle') ||
    s.includes('aged') ||
    s.includes('elder') ||
    s.includes('nep_nhan') ||
    s.includes('nhan') ||
    /(?:^|_)(?:old|gia|lao)(?:$|_)/.test(s)
  ) {
    return 'wrinkles';
  }
  if (s.includes('calm') || s.includes('diem_tinh') || s.includes('hien') || s.includes('smile') || s.includes('cuoi') || s.includes('happy') || s.includes('vui') || s.includes('gentle') || s.includes('kind')) {
    return 'calm';
  }
  if (s.includes('sharp') || s.includes('sac_sao') || s.includes('cool') || s.includes('ngau') || s.includes('smirk') || s.includes('sly')) {
    return 'sharp';
  }
  if (s.includes('mystic') || s.includes('than_bi') || s.includes('bi_an') || s.includes('wise') || s.includes('thong_thai')) {
    return 'mystic';
  }
  if (s.includes('fierce') || s.includes('dung_manh') || s.includes('angry') || s.includes('gian') || s.includes('du') || s.includes('scar') || s.includes('seo') || s.includes('tough')) {
    return 'fierce';
  }
  if (s.includes('resolute') || s.includes('quyet_tam') || s.includes('serious') || s.includes('nghiem') || s.includes('normal') || s.includes('binh_thuong')) {
    return 'resolute';
  }
  return undefined;
}

function parseNpcOutfitStyle(raw: unknown): OutfitStyleId | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = normalizeMapSlug(raw);
  if (!s) return undefined;
  if (s.includes('noble') || s.includes('quy_toc') || s.includes('le_phuc') || s.includes('royal') || s.includes('merchant') || s.includes('thuong_nhan') || s.includes('vest') || s.includes('suit')) {
    return 'noble';
  }
  if (s.includes('ronin') || s.includes('vo_phuc') || s.includes('martial') || s.includes('samurai') || s.includes('vo_si') || s.includes('dai_that')) {
    return 'ronin';
  }
  if (s.includes('hunter') || s.includes('tho_san') || s.includes('leather') || s.includes('giap_da') || s.includes('blacksmith') || s.includes('tho_ren') || s.includes('ranger')) {
    return 'hunter';
  }
  if (s.includes('wanderer') || s.includes('lu_khach') || s.includes('traveler') || s.includes('vat_cheo') || s.includes('robe') || s.includes('ao_dai') || s.includes('farmer') || s.includes('nong_dan') || s.includes('scholar') || s.includes('hoc_gia')) {
    return 'wanderer';
  }
  if (s.includes('novice') || s.includes('tan_thu') || s.includes('tunic') || s.includes('casual') || s.includes('villager') || s.includes('dan_lang') || s.includes('ao_thun') || s.includes('shirt') || s.includes('plain')) {
    return 'novice';
  }
  return undefined;
}

function parseNpcBodyBuild(raw: unknown): NpcBodyBuildId | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = normalizeMapSlug(raw);
  if (!s) return undefined;
  if (s.includes('belly') || s.includes('potbelly') || s.includes('beo_bung') || s.includes('bung_bia') || s.includes('bung_bu') || s.includes('bung_to') || s.includes('bung_beo')) {
    return 'belly';
  }
  if (s.includes('chubby') || s.includes('plump') || s.includes('mum_mim') || s.includes('hoi_beo') || s.includes('hoi_map') || s.includes('round') || s.includes('tron')) {
    return 'chubby';
  }
  if (s.includes('fat') || s.includes('obese') || s.includes('heavy') || s.includes('map') || s.includes('beo') || s.includes('to_beo')) {
    return 'fat';
  }
  if (s.includes('slim') || s.includes('thin') || s.includes('skinny') || s.includes('slender') || s.includes('gay') || s.includes('manh') || s === 'om') {
    return 'slim';
  }
  if (s.includes('athletic') || s.includes('muscular') || s.includes('buff') || s.includes('vam_vo') || s.includes('co_bap') || s.includes('luc_luong') || s.includes('strong')) {
    return 'athletic';
  }
  if (/(?:^|_)(?:elder|old|gia|lao|cu_gia)(?:$|_)/.test(s)) {
    return 'elder';
  }
  if (s.includes('child') || s.includes('kid') || s.includes('tre_em') || s.includes('tre_con') || s === 'be' || s === 'nho') {
    return 'child';
  }
  if (s.includes('normal') || s.includes('medium') || s.includes('average') || s.includes('binh_thuong') || s.includes('can_doi') || s.includes('tieu_chuan')) {
    return 'normal';
  }
  return undefined;
}

function parseNpcAccessoryToken(raw: unknown): NpcAccessoryId | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = normalizeMapSlug(raw);
  if (!s || s === 'none' || s === 'khong') return undefined;
  if (s.includes('mustache') || s.includes('ria_mep') || /(?:^|_)ria(?:$|_)/.test(s)) return 'mustache';
  if (s.includes('beard') || s.includes('rau_quai') || s.includes('rau_cam') || /(?:^|_)rau(?:$|_)/.test(s)) return 'beard';
  if (s.includes('cape') || s.includes('cloak') || s.includes('ao_choang')) return 'cape';
  if (s.includes('conical') || s.includes('non_la') || s.includes('straw_hat') || s.includes('mu_la')) return 'conical_hat';
  if (s.includes('headband') || s.includes('bang_do')) return 'headband';
  if (s.includes('crown') || s.includes('vuong_mien')) return 'crown';
  if (s.includes('ribbon') || s.includes('bow') || /(?:^|_)(?:no|no_toc)(?:$|_)/.test(s)) return 'ribbon';
  if (s.includes('glass') || s.includes('spectacle') || /(?:^|_)(?:kinh|mat_kinh|kinh_ram)(?:$|_)/.test(s)) return 'glasses';
  if (s.includes('scarf') || s.includes('khan')) return 'scarf';
  if (s.includes('apron') || s.includes('tap_de')) return 'apron';
  if (s.includes('backpack') || s.includes('balo') || s.includes('tui_hanh_trang') || /(?:^|_)(?:bag|tui)(?:$|_)/.test(s)) return 'backpack';
  if (s.includes('staff') || s.includes('cane') || s.includes('truong') || /(?:^|_)gay(?:$|_)/.test(s)) return 'staff';
  if (/(?:^|_)(?:hat|mu|non|cap)(?:$|_)/.test(s) || s.includes('mu_') || s.includes('non_') || s.includes('_hat')) return 'hat';
  return undefined;
}

function parseNpcDialogues(rawObj: Record<string, unknown>): string[] | undefined {
  const candidates = [
    rawObj.dialogues,
    rawObj.dialogue,
    rawObj.cauThoai,
    rawObj.loiThoai,
    rawObj.speech,
    rawObj.text,
  ];
  for (const val of candidates) {
    if (Array.isArray(val)) {
      const lines = val
        .filter((v): v is string => typeof v === 'string')
        .map((s) => s.trim().slice(0, 240))
        .filter((s) => s.length > 0)
        .slice(0, 12);
      if (lines.length > 0) return lines;
    } else if (typeof val === 'string' && val.trim().length > 0) {
      const lines = val
        .split(/\r?\n|\|/)
        .map((s) => s.trim().slice(0, 240))
        .filter((s) => s.length > 0)
        .slice(0, 12);
      if (lines.length > 0) return lines;
    }
  }
  return undefined;
}

function parseNpcAppearance(rawObj: Record<string, unknown>): NpcCustomAppearance | undefined {
  const nestedCandidates = [
    rawObj.npcAppearance,
    rawObj.appearance,
    rawObj.customAppearance,
    rawObj.look,
    rawObj.style,
  ];
  const merged: Record<string, unknown> = { ...rawObj };
  for (const n of nestedCandidates) {
    if (n && typeof n === 'object' && !Array.isArray(n)) {
      Object.assign(merged, n as Record<string, unknown>);
    }
  }

  const out: NpcCustomAppearance = {};
  let hasAny = false;

  const genderAgeInfo = parseNpcGenderAge(
    merged.genderAge ?? merged.gender_age ?? merged.ageGroup ?? merged.age_group
  );
  if (genderAgeInfo.rawSlug) {
    out.genderAge = genderAgeInfo.rawSlug;
    hasAny = true;
  }

  const explicitGender = parseNpcGender(
    merged.gender ?? merged.sex ?? merged.gioiTinh ?? merged.gioi_tinh
  );
  const gender = explicitGender ?? genderAgeInfo.gender;
  if (gender) {
    out.gender = gender;
    hasAny = true;
  }

  const hairInfo = parseNpcHairStyle(
    merged.hairStyle ?? merged.hair_style ?? merged.hair ?? merged.kieuToc ?? merged.kieu_toc
  );
  if (hairInfo.bald) {
    out.bald = true;
    hasAny = true;
  } else if (hairInfo.hairStyle) {
    out.hairStyle = hairInfo.hairStyle;
    hasAny = true;
  }
  if (merged.bald === true) {
    out.bald = true;
    hasAny = true;
  }

  const hairColor = parseNpcColor(
    merged.hairColor ?? merged.hair_color ?? merged.mauToc ?? merged.mau_toc
  );
  if (hairColor) {
    out.hairColor = hairColor;
    hasAny = true;
  }

  const beardStyle = parseNpcBeardStyle(
    merged.beardStyle ?? merged.beard_style ?? merged.beard ?? merged.kieuRau ?? merged.rau
  );
  if (beardStyle) {
    out.beardStyle = beardStyle;
    hasAny = true;
  }

  const faceStyle = parseNpcFaceStyle(
    merged.faceStyle ??
      merged.face_style ??
      merged.face ??
      merged.expression ??
      merged.netMat ??
      merged.net_mat ??
      merged.bieuCam ??
      merged.bieu_cam
  );
  if (faceStyle) {
    out.faceStyle = faceStyle;
    hasAny = true;
  }

  const outfitStyle = parseNpcOutfitStyle(
    merged.outfitStyle ??
      merged.outfit_style ??
      merged.outfit ??
      merged.clothes ??
      merged.clothing ??
      merged.costume ??
      merged.trangPhuc ??
      merged.trang_phuc ??
      merged.kieuAo ??
      merged.kieu_ao
  );
  if (outfitStyle) {
    out.outfitStyle = outfitStyle;
    hasAny = true;
  }

  const outfitColor = parseNpcColor(
    merged.outfitColor ??
      merged.outfit_color ??
      merged.shirtColor ??
      merged.shirt_color ??
      merged.clothesColor ??
      merged.mauAo ??
      merged.mau_ao ??
      merged.mauTrangPhuc ??
      merged.mau_trang_phuc ??
      merged.color
  );
  if (outfitColor) {
    out.outfitColor = outfitColor;
    hasAny = true;
  }

  const accentColor = parseNpcColor(
    merged.outfitAccentColor ??
      merged.outfit_accent_color ??
      merged.accentColor ??
      merged.accent_color ??
      merged.secondaryColor ??
      merged.mauPhu ??
      merged.mau_phu ??
      merged.scarfColor ??
      merged.hatColor
  );
  if (accentColor) {
    out.accentColor = accentColor;
    hasAny = true;
  }

  const skinColor = parseNpcColor(
    merged.skinColor ?? merged.skin_color ?? merged.mauDa ?? merged.mau_da
  );
  if (skinColor) {
    out.skinColor = skinColor;
    hasAny = true;
  }

  const explicitBodyBuild = parseNpcBodyBuild(
    merged.bodyBuild ??
      merged.body_build ??
      merged.bodyShape ??
      merged.body_shape ??
      merged.bodyType ??
      merged.body_type ??
      merged.body ??
      merged.build ??
      merged.shape ??
      merged.dangNguoi ??
      merged.dang_nguoi ??
      merged.vocDang ??
      merged.voc_dang
  );
  const bodyBuild = explicitBodyBuild ?? genderAgeInfo.impliedBuild;
  if (bodyBuild) {
    out.bodyBuild = bodyBuild;
    hasAny = true;
  }

  const hatStyle = parseNpcHatStyle(
    merged.hatStyle ?? merged.hat_style ?? merged.hat ?? merged.headwear ?? merged.mu ?? merged.non
  );
  if (hatStyle) {
    out.hatStyle = hatStyle;
    hasAny = true;
  }

  const heldItem = parseNpcHeldItem(
    merged.heldItem ??
      merged.held_item ??
      merged.handItem ??
      merged.hand_item ??
      merged.itemInHand ??
      merged.vatCam
  );
  if (heldItem) {
    out.heldItem = heldItem;
    hasAny = true;
  }

  const accList: NpcAccessoryId[] = [];
  const rawAccSingle = merged.accessory ?? merged.phuKien ?? merged.phu_kien;
  if (typeof rawAccSingle === 'string') {
    for (const part of rawAccSingle.split(/[,;|]/)) {
      const parsed = parseNpcAccessoryToken(part);
      if (parsed && !accList.includes(parsed)) accList.push(parsed);
    }
  } else if (Array.isArray(rawAccSingle)) {
    for (const item of rawAccSingle) {
      const parsed = parseNpcAccessoryToken(item);
      if (parsed && !accList.includes(parsed)) accList.push(parsed);
    }
  }
  const rawAccArr = merged.accessories;
  if (Array.isArray(rawAccArr)) {
    for (const item of rawAccArr) {
      const parsed = parseNpcAccessoryToken(item);
      if (parsed && !accList.includes(parsed)) accList.push(parsed);
    }
  }
  if (accList.length > 0) {
    out.accessory = accList[0];
    if (accList.length > 1) {
      out.accessories = accList;
    }
    hasAny = true;
  }

  const rawHeightPct = merged.heightPercent ?? merged.height_percent ?? merged.chieuCao;
  if (typeof rawHeightPct === 'number' && Number.isFinite(rawHeightPct)) {
    const pct = Math.max(65, Math.min(150, Math.round(rawHeightPct)));
    out.heightPercent = pct;
    out.scale = Number((pct / 100).toFixed(2));
    hasAny = true;
  }

  if (typeof merged.scale === 'number' && Number.isFinite(merged.scale)) {
    out.scale = Math.max(0.65, Math.min(1.5, Number(merged.scale.toFixed(2))));
    hasAny = true;
  }

  const visual = parseDynamicVisual(rawObj);
  if (visual) {
    out.visual = visual;
    if (visual.imageBase64) out.imageBase64 = visual.imageBase64;
    if (visual.spriteUrl) out.spriteUrl = visual.spriteUrl;
    hasAny = true;
  }

  return hasAny ? out : undefined;
}

export function parseDynamicVisual(
  rawObj: Record<string, unknown>,
  rawId?: string
): DynamicVisualSpec | undefined {
  const nested = rawObj.visual ?? rawObj.sprite ?? rawObj.render ?? rawObj.appearance;
  const merged: Record<string, unknown> = { ...rawObj };
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    Object.assign(merged, nested as Record<string, unknown>);
  }

  const imageBase64 = sanitizeDynamicImageSrc(
    merged.imageBase64 ?? merged.base64 ?? merged.spriteBase64 ?? merged.imgBase64
  );
  const spriteUrl = sanitizeDynamicImageSrc(
    merged.spriteUrl ??
      merged.sprite_url ??
      merged.imageUrl ??
      merged.image_url ??
      merged.image ??
      merged.textureUrl ??
      merged.texture_url ??
      merged.texture ??
      merged.iconUrl ??
      merged.groundImage
  );

  const color = parseNpcColor(
    merged.color ?? merged.primaryColor ?? merged.primary_color ?? merged.mauChinh ?? merged.mau
  );
  const secondaryColor = parseNpcColor(
    merged.secondaryColor ??
      merged.secondary_color ??
      merged.accentColor ??
      merged.accent_color ??
      merged.mauPhu
  );
  const glowColor = parseNpcColor(
    merged.glowColor ?? merged.glow_color ?? merged.glow ?? merged.auraColor
  );

  const cleanStr = (v: unknown): string | undefined =>
    typeof v === 'string' && v.trim().length > 0 ? v.trim().slice(0, 64) : undefined;

  const shape = cleanStr(merged.shape ?? merged.hinhDang ?? merged.kind);
  const style = cleanStr(merged.style ?? merged.material ?? merged.phongCach);
  const pattern = cleanStr(merged.pattern ?? merged.hoaVan ?? merged.surface);

  const rawSize = merged.size ?? merged.scale ?? merged.kichThuoc;
  const numSize =
    typeof rawSize === 'number' && Number.isFinite(rawSize)
      ? Math.max(0.4, Math.min(3.5, rawSize))
      : undefined;

  const accRaw = merged.accessories ?? merged.phuKien ?? merged.decor;
  let accessories: string[] | undefined;
  if (Array.isArray(accRaw)) {
    const list = accRaw
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .map((s) => s.trim().slice(0, 48))
      .slice(0, 8);
    if (list.length > 0) accessories = list;
  } else if (typeof accRaw === 'string' && accRaw.trim().length > 0) {
    accessories = accRaw
      .split(/[,;|]/)
      .map((s) => s.trim().slice(0, 48))
      .filter(Boolean)
      .slice(0, 8);
  }

  const removeBg = typeof merged.removeBg === 'boolean' ? merged.removeBg : undefined;
  const cleanRawId = cleanStr(rawId ?? merged.id);

  const hasVisualData = Boolean(
    imageBase64 ||
      spriteUrl ||
      color ||
      secondaryColor ||
      glowColor ||
      shape ||
      style ||
      pattern ||
      numSize !== undefined ||
      accessories ||
      removeBg !== undefined
  );

  if (!hasVisualData && !cleanRawId) return undefined;

  const out: DynamicVisualSpec = {};
  if (imageBase64) out.imageBase64 = imageBase64;
  if (spriteUrl) out.spriteUrl = spriteUrl;
  if (removeBg !== undefined) out.removeBg = removeBg;
  if (color) out.color = color;
  if (secondaryColor) out.secondaryColor = secondaryColor;
  if (glowColor) out.glowColor = glowColor;
  if (shape) out.shape = shape;
  if (style) out.style = style;
  if (pattern) out.pattern = pattern;
  if (numSize !== undefined) out.size = numSize;
  if (accessories) out.accessories = accessories;
  if (cleanRawId) out.rawId = cleanRawId;
  return out;
}

function parseDynamicTiles(
  parsed: Record<string, unknown>,
  maxCols: number,
  maxRows: number
): DynamicTileSpec[] | undefined {
  const source = parsed.tiles ?? parsed.floor ?? parsed.terrain ?? parsed.groundTiles;
  if (!Array.isArray(source) || source.length === 0) return undefined;

  const tiles: DynamicTileSpec[] = [];

  // Matrix form: tiles: [[cell, cell, ...], ...]
  if (Array.isArray(source[0])) {
    for (let r = 0; r < Math.min(maxRows, source.length); r++) {
      const row = source[r];
      if (!Array.isArray(row)) continue;
      for (let c = 0; c < Math.min(maxCols, row.length); c++) {
        const entry = row[c];
        if (!entry) continue;
        if (typeof entry === 'string') {
          const k = entry.trim();
          if (!k || k === 'empty' || k === 'none') continue;
          tiles.push({ c, r, kind: k, visual: { pattern: k } });
        } else if (typeof entry === 'object' && !Array.isArray(entry)) {
          const o = entry as Record<string, unknown>;
          const kind = typeof o.kind === 'string' ? o.kind.trim() : typeof o.id === 'string' ? o.id.trim() : typeof o.type === 'string' ? o.type.trim() : undefined;
          const visual = parseDynamicVisual(o, kind);
          if (visual || kind) tiles.push({ c, r, kind, visual });
        }
      }
    }
    return tiles.length > 0 ? tiles : undefined;
  }

  // Sparse list form: [{ c/col, r/row, w?, h?, kind/id/type?, ...visual }]
  for (const rawEntry of source) {
    if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) continue;
    const o = rawEntry as Record<string, unknown>;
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
    const c = Math.max(0, Math.min(maxCols - 1, Math.floor(colRaw)));
    const r = Math.max(0, Math.min(maxRows - 1, Math.floor(rowRaw)));
    const w = typeof o.w === 'number' && Number.isFinite(o.w) && o.w >= 1 ? Math.min(maxCols - c, Math.round(o.w)) : undefined;
    const h = typeof o.h === 'number' && Number.isFinite(o.h) && o.h >= 1 ? Math.min(maxRows - r, Math.round(o.h)) : undefined;
    const kind =
      typeof o.kind === 'string' && o.kind.trim()
        ? o.kind.trim()
        : typeof o.id === 'string' && o.id.trim()
          ? o.id.trim()
          : typeof o.type === 'string' && o.type.trim()
            ? o.type.trim()
            : undefined;
    const visual = parseDynamicVisual(o, kind);
    tiles.push({
      c,
      r,
      ...(w ? { w } : {}),
      ...(h ? { h } : {}),
      ...(kind ? { kind } : {}),
      ...(visual ? { visual } : {}),
    });
  }

  return tiles.length > 0 ? tiles : undefined;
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
  if (id === 'npc' || id.startsWith('npc') || id === 'guide' || id === 'villager' || id === 'dan_lang') {
    if (id.includes('farmer') || id.includes('nong_dan')) return { t: 'npc', k: 'farmer' };
    if (id.includes('blacksmith') || id.includes('tho_ren')) return { t: 'npc', k: 'blacksmith' };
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

const SVG_NPC_APPEARANCE_KEYS = [
  'genderAge',
  'bodyShape',
  'heightPercent',
  'skinColor',
  'hairStyle',
  'hairColor',
  'beardStyle',
  'faceStyle',
  'faceShape',
  'browStyle',
  'mouthStyle',
  'eyeColor',
  'faceAccessory',
  'outfitStyle',
  'outfitColor',
  'outfitAccentColor',
  'hatStyle',
  'heldItem',
];

function readBrowserCustomNpcParts(): CustomNpcPart[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(CUSTOM_NPC_PARTS_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeCustomPartsList(JSON.parse(raw));
  } catch {
    return [];
  }
}

function readBrowserNpcCatalog(sharedParts: CustomNpcPart[]): GameNpc[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(NPCS_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out: GameNpc[] = [];
    for (const entry of arr) {
      if (!entry || typeof entry !== 'object') continue;
      const o = entry as Record<string, unknown>;
      const id = typeof o.id === 'string' ? o.id.trim() : '';
      const name = typeof o.name === 'string' ? o.name.trim() : '';
      if (!id || !name) continue;
      const itemParts = sanitizeCustomPartsList(o.customParts);
      const pool = sanitizeCustomPartsList([...sharedParts, ...itemParts]);
      const appearance = sanitizeNpcAppearance(o.appearance ?? o.npcAppearance, pool);
      out.push({
        id,
        name,
        dialogue: typeof o.dialogue === 'string' ? o.dialogue : '',
        ...(typeof o.shopId === 'string' && o.shopId.trim() ? { shopId: o.shopId.trim() } : {}),
        appearance,
        ...(itemParts.length > 0 ? { customParts: itemParts } : {}),
      });
    }
    return out;
  } catch {
    return [];
  }
}

function buildMapNpcCatalog(
  parsed: Record<string, unknown>,
  sharedParts: CustomNpcPart[]
): Map<string, GameNpc> {
  const map = new Map<string, GameNpc>();
  for (const starter of STARTER_NPCS) {
    map.set(starter.id, starter);
  }
  for (const localNpc of readBrowserNpcCatalog(sharedParts)) {
    map.set(localNpc.id, localNpc);
  }
  const rawList = Array.isArray(parsed.npcs)
    ? parsed.npcs
    : Array.isArray(parsed.npcCatalog)
      ? parsed.npcCatalog
      : null;
  if (rawList) {
    for (const entry of rawList) {
      if (!entry || typeof entry !== 'object') continue;
      const o = entry as Record<string, unknown>;
      const id = typeof o.id === 'string' ? o.id.trim() : '';
      if (!id) continue;
      const itemParts = sanitizeCustomPartsList(o.customParts ?? o.npcCustomParts);
      const pool = sanitizeCustomPartsList([...sharedParts, ...itemParts]);
      const rawApp = o.svgAppearance ?? o.appearance ?? o.npcAppearance;
      const appearance = sanitizeNpcAppearance(rawApp, pool);
      const used = extractUsedCustomParts(appearance, pool, itemParts);
      const mergedParts = sanitizeCustomPartsList([...used, ...itemParts]);
      map.set(id, {
        id,
        name:
          typeof o.name === 'string' && o.name.trim()
            ? o.name.trim()
            : typeof o.npcName === 'string' && o.npcName.trim()
              ? o.npcName.trim()
              : map.get(id)?.name ?? id,
        dialogue:
          typeof o.dialogue === 'string'
            ? o.dialogue
            : map.get(id)?.dialogue ?? '',
        ...(typeof o.shopId === 'string' && o.shopId.trim() ? { shopId: o.shopId.trim() } : {}),
        appearance,
        ...(mergedParts.length > 0 ? { customParts: mergedParts } : {}),
      });
    }
  }
  return map;
}

function pickSvgAppearanceCandidate(
  rawObj: Record<string, unknown>
): Record<string, unknown> | undefined {
  const candidates = [
    rawObj.svgAppearance,
    rawObj.npcAppearance,
    rawObj.appearance,
    rawObj.customAppearance,
  ];
  for (const c of candidates) {
    if (c && typeof c === 'object' && !Array.isArray(c)) {
      const rec = c as Record<string, unknown>;
      if (SVG_NPC_APPEARANCE_KEYS.some((k) => rec[k] !== undefined)) {
        return rec;
      }
    }
  }
  if (SVG_NPC_APPEARANCE_KEYS.some((k) => rawObj[k] !== undefined)) {
    return rawObj;
  }
  return undefined;
}

function enrichNpcItemData(
  rawObj: Record<string, unknown>,
  clean: EditorPlacedItem,
  sharedMapParts: CustomNpcPart[],
  npcCatalog: Map<string, GameNpc>
): CustomNpcPart[] {
  const rawNpcId =
    typeof rawObj.npcId === 'string' && rawObj.npcId.trim()
      ? rawObj.npcId.trim()
      : typeof rawObj.id === 'string' &&
          rawObj.id.trim() &&
          !['npc', 'guide', 'farmer', 'blacksmith', 'villager', 'dan_lang', 'nong_dan', 'tho_ren'].includes(
            normalizeMapSlug(rawObj.id)
          )
        ? rawObj.id.trim()
        : undefined;
  if (rawNpcId) clean.npcId = rawNpcId;

  const catalogNpc = rawNpcId ? npcCatalog.get(rawNpcId) : undefined;
  if (!clean.name && catalogNpc?.name) {
    clean.name = catalogNpc.name;
  }
  const shopId =
    typeof rawObj.shopId === 'string' && rawObj.shopId.trim()
      ? rawObj.shopId.trim()
      : catalogNpc?.shopId;
  if (shopId) clean.shopId = shopId;

  const dialogues = parseNpcDialogues(rawObj);
  if (dialogues) {
    clean.dialogues = dialogues;
  } else if (catalogNpc?.dialogue && catalogNpc.dialogue.trim()) {
    clean.dialogues = [catalogNpc.dialogue.trim()];
  }

  const itemParts = sanitizeCustomPartsList(rawObj.customParts ?? rawObj.npcCustomParts);
  const catalogParts = sanitizeCustomPartsList(catalogNpc?.customParts);
  const mergedPool = sanitizeCustomPartsList([...sharedMapParts, ...catalogParts, ...itemParts]);

  const svgCandidate = pickSvgAppearanceCandidate(rawObj);
  const legacyParsed = parseNpcAppearance(rawObj);

  if (svgCandidate || catalogNpc?.appearance) {
    const combinedRaw: Record<string, unknown> = {
      ...(catalogNpc?.appearance ?? {}),
      ...(svgCandidate ?? {}),
    };
    const svgAppearance: NpcAppearance = sanitizeNpcAppearance(combinedRaw, mergedPool);
    const usedParts = extractUsedCustomParts(svgAppearance, mergedPool, [
      ...catalogParts,
      ...itemParts,
    ]);
    const finalItemParts = sanitizeCustomPartsList([...usedParts, ...itemParts, ...catalogParts]);

    clean.svgAppearance = svgAppearance;
    if (finalItemParts.length > 0) {
      clean.customParts = finalItemParts;
    }

    const derivedLegacy = npcAppearanceToLegacyCustomAppearance(svgAppearance, finalItemParts);
    if (legacyParsed?.visual) derivedLegacy.visual = legacyParsed.visual;
    if (legacyParsed?.imageBase64) derivedLegacy.imageBase64 = legacyParsed.imageBase64;
    if (legacyParsed?.spriteUrl) derivedLegacy.spriteUrl = legacyParsed.spriteUrl;
    clean.npcAppearance = derivedLegacy;
    return finalItemParts;
  }

  if (legacyParsed) {
    clean.npcAppearance = legacyParsed;
  }
  const fallbackParts = sanitizeCustomPartsList([...itemParts, ...catalogParts]);
  if (fallbackParts.length > 0) {
    clean.customParts = fallbackParts;
  }
  return fallbackParts;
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

    const jsonCustomParts = sanitizeCustomPartsList(
      parsed.npcCustomParts ?? parsed.customParts ?? parsed.customNpcParts
    );
    const sharedMapParts = sanitizeCustomPartsList([
      ...readBrowserCustomNpcParts(),
      ...jsonCustomParts,
    ]);
    const npcCatalog = buildMapNpcCatalog(parsed, sharedMapParts);
    const collectedParts: CustomNpcPart[] = [...jsonCustomParts];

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
        const visual = parseDynamicVisual(o, rawId);
        const npcName =
          typeof o.npcName === 'string' && o.npcName.trim()
            ? o.npcName.trim()
            : typeof o.displayName === 'string' && o.displayName.trim()
              ? o.displayName.trim()
              : typeof o.name === 'string' && o.name.trim()
                ? o.name.trim()
                : undefined;
        const clean: EditorPlacedItem = {
          c,
          r,
          t: mapped.t,
          k: mapped.k,
          ...(npcName ? { name: npcName } : {}),
          ...(visual ? { visual } : {}),
        };
        if (mapped.t === 'monster') {
          const drops = parseDropsArray(o.drops);
          if (drops) clean.drops = drops;
        }
        if (mapped.t === 'npc') {
          const usedNpcParts = enrichNpcItemData(o, clean, sharedMapParts, npcCatalog);
          collectedParts.push(...usedNpcParts);
        }
        cleanItems.push(clean);
      }

      const tiles = parseDynamicTiles(parsed, cols, rows);
      const finalNpcCustomParts = sanitizeCustomPartsList(collectedParts);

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
          ...(tiles ? { tiles } : {}),
          ...(finalNpcCustomParts.length > 0 ? { npcCustomParts: finalNpcCustomParts } : {}),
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

      const visual = parseDynamicVisual(ri, typeof ri.k === 'string' ? ri.k : undefined);
      const clean: EditorPlacedItem = {
        c: ri.c,
        r: ri.r,
        t: cat,
        k: vDef.key,
        ...(typeof ri.npcName === 'string' && ri.npcName.trim()
          ? { name: ri.npcName.trim() }
          : typeof ri.displayName === 'string' && ri.displayName.trim()
            ? { name: ri.displayName.trim() }
            : typeof ri.name === 'string' && ri.name.trim()
              ? { name: ri.name.trim() }
              : {}),
        ...(visual ? { visual } : {}),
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
      if (cat === 'npc') {
        const usedNpcParts = enrichNpcItemData(ri, clean, sharedMapParts, npcCatalog);
        collectedParts.push(...usedNpcParts);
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
    const tiles = parseDynamicTiles(parsed, maxCols, maxRows);
    const finalNpcCustomParts = sanitizeCustomPartsList(collectedParts);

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
        ...(tiles ? { tiles } : {}),
        ...(finalNpcCustomParts.length > 0 ? { npcCustomParts: finalNpcCustomParts } : {}),
        items: cleanItems,
      },
    };
  } catch {
    return { ok: false, error: 'Không thể đọc file JSON. Vui lòng chọn file bản đồ hợp lệ.' };
  }
}
