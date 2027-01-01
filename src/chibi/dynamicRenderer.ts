import type { DynamicTileSpec, DynamicVisualSpec } from './types.ts';
import {
  drawAnimeBush25D,
  drawAnimeLongShadow,
  drawAnimeOreRock25D,
  drawAnimeStoneBlock25D,
  drawAnimeTree25D,
  hash2d,
  type Tree25DPalette,
} from './animeTextures.ts';

export interface ProcessedDynamicSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dataUrl: string;
  failed: boolean;
}

const MAX_CACHE_ENTRIES = 256;
const spriteCache = new Map<string, ProcessedDynamicSprite>();
const spritePending = new Set<string>();
const spriteListeners = new Set<() => void>();
let dynamicAssetVersion = 0;

export function getDynamicAssetVersion(): number {
  return dynamicAssetVersion;
}

export function onDynamicAssetLoaded(cb: () => void): () => void {
  spriteListeners.add(cb);
  return () => {
    spriteListeners.delete(cb);
  };
}

function bumpDynamicAssetVersion() {
  dynamicAssetVersion++;
  for (const cb of spriteListeners) {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  }
}

export function sanitizeDynamicImageSrc(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 8_000_000) return undefined;

  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed.replace(/\s+/g, '');
  }
  if (/^\/(?!\/)/.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function makeCacheKey(src: string, removeBg: boolean): string {
  const sig = src.length > 160 ? `${src.slice(0, 64)}_${src.length}_${src.slice(-24)}` : src;
  return `${removeBg ? 'bg1' : 'bg0'}:${sig}`;
}

function isNearBlack(r: number, g: number, b: number): boolean {
  return r <= 34 && g <= 34 && b <= 34;
}

function isNearWhite(r: number, g: number, b: number): boolean {
  return r >= 224 && g >= 224 && b >= 224;
}

function colorDistSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

/**
 * Edge-connected flood-fill removal for solid near-black or near-white backgrounds.
 * Preserves existing PNG transparency and protects interior whites/blacks (eyes, robes, ink outlines).
 */
function processImageToCanvas(
  img: HTMLImageElement,
  removeBg: boolean
): ProcessedDynamicSprite | null {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (nw <= 0 || nh <= 0) return null;

  // Cap processing dimensions so huge base64 images don't stall rendering
  const maxDim = 512;
  const scale = Math.min(1, maxDim / Math.max(nw, nh));
  const w = Math.max(1, Math.round(nw * scale));
  const h = Math.max(1, Math.round(nh * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch {
    // Tainted cross-origin canvas — fall back directly without pixel manipulation
    return {
      canvas: work,
      width: w,
      height: h,
      dataUrl: img.src,
      failed: false,
    };
  }

  const data = imageData.data;

  if (removeBg) {
    // Sample perimeter pixels to detect whether borders are already transparent or solid black/white
    let transparentCount = 0;
    let blackCount = 0;
    let whiteCount = 0;
    let sampleCount = 0;
    const step = Math.max(1, Math.floor(Math.min(w, h) / 48));

    let blackR = 0;
    let blackG = 0;
    let blackB = 0;
    let whiteR = 0;
    let whiteG = 0;
    let whiteB = 0;

    const inspectPixel = (x: number, y: number) => {
      const idx = (y * w + x) * 4;
      const a = data[idx + 3];
      sampleCount++;
      if (a < 28) {
        transparentCount++;
        return;
      }
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (isNearBlack(r, g, b)) {
        blackCount++;
        blackR += r;
        blackG += g;
        blackB += b;
      } else if (isNearWhite(r, g, b)) {
        whiteCount++;
        whiteR += r;
        whiteG += g;
        whiteB += b;
      }
    };

    for (let x = 0; x < w; x += step) {
      inspectPixel(x, 0);
      inspectPixel(x, h - 1);
    }
    for (let y = 0; y < h; y += step) {
      inspectPixel(0, y);
      inspectPixel(w - 1, y);
    }

    const alphaRatio = sampleCount > 0 ? transparentCount / sampleCount : 1;
    const blackRatio = sampleCount > 0 ? blackCount / sampleCount : 0;
    const whiteRatio = sampleCount > 0 ? whiteCount / sampleCount : 0;

    // Only flood-fill when the border isn't already transparent
    if (alphaRatio < 0.35 && (blackRatio >= 0.45 || whiteRatio >= 0.45)) {
      const removeMode: 'black' | 'white' = blackRatio >= whiteRatio ? 'black' : 'white';
      const refR =
        removeMode === 'black'
          ? blackR / Math.max(1, blackCount)
          : whiteR / Math.max(1, whiteCount);
      const refG =
        removeMode === 'black'
          ? blackG / Math.max(1, blackCount)
          : whiteG / Math.max(1, whiteCount);
      const refB =
        removeMode === 'black'
          ? blackB / Math.max(1, blackCount)
          : whiteB / Math.max(1, whiteCount);

      const hardThreshSq = removeMode === 'black' ? 42 * 42 : 34 * 34;
      const softThreshSq = removeMode === 'black' ? 68 * 68 : 56 * 56;

      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const isBgMatch = (idx: number): boolean => {
        const a = data[idx + 3];
        if (a < 18) return true;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const distSq = colorDistSq(r, g, b, refR, refG, refB);
        if (distSq > hardThreshSq) return false;
        if (removeMode === 'white') {
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          return maxC - minC <= 26;
        }
        return true;
      };

      const pushIfBg = (x: number, y: number) => {
        const p = y * w + x;
        if (visited[p]) return;
        const idx = p * 4;
        if (isBgMatch(idx)) {
          visited[p] = 1;
          queue[tail++] = p;
        }
      };

      for (let x = 0; x < w; x++) {
        pushIfBg(x, 0);
        pushIfBg(x, h - 1);
      }
      for (let y = 1; y < h - 1; y++) {
        pushIfBg(0, y);
        pushIfBg(w - 1, y);
      }

      while (head < tail) {
        const p = queue[head++];
        const x = p % w;
        const y = (p - x) / w;
        data[p * 4 + 3] = 0;
        if (x > 0) pushIfBg(x - 1, y);
        if (x < w - 1) pushIfBg(x + 1, y);
        if (y > 0) pushIfBg(x, y - 1);
        if (y < h - 1) pushIfBg(x, y + 1);
      }

      // Soft anti-aliased feather on pixels adjacent to removed background
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          if (visited[p]) continue;
          const idx = p * 4;
          if (data[idx + 3] === 0) continue;
          const touchesBg =
            visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w];
          if (!touchesBg) continue;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const distSq = colorDistSq(r, g, b, refR, refG, refB);
          if (distSq < softThreshSq) {
            const t = Math.max(
              0,
              Math.min(1, (Math.sqrt(distSq) - Math.sqrt(hardThreshSq) * 0.45) / (Math.sqrt(softThreshSq) * 0.7))
            );
            data[idx + 3] = Math.round(data[idx + 3] * t);
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);
    }
  }

  // Auto-trim transparent padding around subject so sprites anchor cleanly
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 14) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  let outCanvas = work;
  let outW = w;
  let outH = h;
  if (maxX >= minX && maxY >= minY) {
    const pad = 2;
    const tx = Math.max(0, minX - pad);
    const ty = Math.max(0, minY - pad);
    const tw = Math.min(w - tx, maxX - minX + 1 + pad * 2);
    const th = Math.min(h - ty, maxY - minY + 1 + pad * 2);
    if (tw > 0 && th > 0 && (tw < w - 4 || th < h - 4)) {
      const trimmed = document.createElement('canvas');
      trimmed.width = tw;
      trimmed.height = th;
      const tctx = trimmed.getContext('2d');
      if (tctx) {
        tctx.drawImage(work, tx, ty, tw, th, 0, 0, tw, th);
        outCanvas = trimmed;
        outW = tw;
        outH = th;
      }
    }
  }

  let dataUrl = img.src;
  try {
    dataUrl = outCanvas.toDataURL('image/png');
  } catch {
    dataUrl = img.src;
  }

  return {
    canvas: outCanvas,
    width: outW,
    height: outH,
    dataUrl,
    failed: false,
  };
}

function evictCacheIfFull() {
  if (spriteCache.size <= MAX_CACHE_ENTRIES) return;
  const firstKey = spriteCache.keys().next().value;
  if (firstKey !== undefined) {
    spriteCache.delete(firstKey);
  }
}

export function getDynamicSprite(
  rawSrc: string | undefined,
  removeBg = true
): ProcessedDynamicSprite | null {
  const src = sanitizeDynamicImageSrc(rawSrc);
  if (!src || typeof Image === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  const key = makeCacheKey(src, removeBg);
  const existing = spriteCache.get(key);
  if (existing) {
    return existing.failed ? null : existing;
  }
  if (spritePending.has(key)) {
    return null;
  }

  spritePending.add(key);
  const img = new Image();
  if (/^https?:\/\//i.test(src)) {
    img.crossOrigin = 'anonymous';
  }
  img.decoding = 'async';

  img.onload = () => {
    spritePending.delete(key);
    const processed = processImageToCanvas(img, removeBg);
    evictCacheIfFull();
    if (processed) {
      spriteCache.set(key, processed);
    } else {
      spriteCache.set(key, {
        canvas: document.createElement('canvas'),
        width: 0,
        height: 0,
        dataUrl: '',
        failed: true,
      });
    }
    bumpDynamicAssetVersion();
  };

  img.onerror = () => {
    spritePending.delete(key);
    evictCacheIfFull();
    spriteCache.set(key, {
      canvas: document.createElement('canvas'),
      width: 0,
      height: 0,
      dataUrl: '',
      failed: true,
    });
  };

  img.src = src;
  return null;
}

export function getDynamicVisualImageSrc(visual?: DynamicVisualSpec | null): string | undefined {
  if (!visual) return undefined;
  return sanitizeDynamicImageSrc(visual.imageBase64 ?? visual.spriteUrl);
}

export function shouldRemoveBgForVisual(visual?: DynamicVisualSpec | null): boolean {
  if (!visual) return true;
  if (visual.removeBg === false) return false;
  return true;
}

export function preloadDynamicVisual(visual?: DynamicVisualSpec | null, defaultRemoveBg = true) {
  const src = getDynamicVisualImageSrc(visual);
  if (!src) return;
  const removeBg = visual?.removeBg === false ? false : defaultRemoveBg;
  getDynamicSprite(src, removeBg);
}

export function drawDynamicSprite2D(
  ctx: CanvasRenderingContext2D,
  rawSrc: string | undefined,
  cx: number,
  anchorY: number,
  maxW: number,
  maxH: number,
  opts?: {
    removeBg?: boolean;
    anchor?: 'bottom' | 'center';
    facing?: 1 | -1;
    shadow?: boolean;
    alpha?: number;
    glowColor?: string;
  }
): boolean {
  const sprite = getDynamicSprite(rawSrc, opts?.removeBg ?? true);
  if (!sprite || sprite.width <= 0 || sprite.height <= 0) return false;

  const fit = Math.min(maxW / sprite.width, maxH / sprite.height);
  const drawW = sprite.width * fit;
  const drawH = sprite.height * fit;
  const anchor = opts?.anchor ?? 'bottom';

  ctx.save();
  if (opts?.shadow) {
    drawAnimeLongShadow(ctx, cx, anchorY + 2, Math.max(12, drawW * 0.44), Math.max(6, drawW * 0.19));
  }
  if (opts?.glowColor) {
    const g = ctx.createRadialGradient(
      cx,
      anchor === 'bottom' ? anchorY - drawH * 0.48 : anchorY,
      2,
      cx,
      anchor === 'bottom' ? anchorY - drawH * 0.48 : anchorY,
      Math.max(drawW, drawH) * 0.65
    );
    g.addColorStop(0, opts.glowColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(
      cx,
      anchor === 'bottom' ? anchorY - drawH * 0.48 : anchorY,
      Math.max(drawW, drawH) * 0.65,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.translate(cx, anchorY);
  if (opts?.facing === -1) ctx.scale(-1, 1);
  if (typeof opts?.alpha === 'number') ctx.globalAlpha = opts.alpha;
  const drawY = anchor === 'bottom' ? -drawH : -drawH * 0.5;
  ctx.drawImage(sprite.canvas, -drawW * 0.5, drawY, drawW, drawH);
  ctx.restore();
  return true;
}

// =============================================================================
// Color Helpers for Cel-Shaded Procedural Anime 2D Art
// =============================================================================

function parseHexToRgb(color: string): [number, number, number] {
  const clean = color.trim();
  if (/^#([0-9a-f]{3})$/i.test(clean)) {
    const h = clean.slice(1);
    return [
      parseInt(h[0] + h[0], 16),
      parseInt(h[1] + h[1], 16),
      parseInt(h[2] + h[2], 16),
    ];
  }
  if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(clean)) {
    return [
      parseInt(clean.slice(1, 3), 16),
      parseInt(clean.slice(3, 5), 16),
      parseInt(clean.slice(5, 7), 16),
    ];
  }
  const rgbMatch = clean.match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (rgbMatch) {
    return [
      Math.min(255, parseInt(rgbMatch[1], 10)),
      Math.min(255, parseInt(rgbMatch[2], 10)),
      Math.min(255, parseInt(rgbMatch[3], 10)),
    ];
  }
  return [130, 145, 165];
}

export function shadeColor(hex: string, factor: number): string {
  const [r, g, b] = parseHexToRgb(hex);
  const mix = (c: number) =>
    factor >= 0
      ? Math.round(c + (255 - c) * Math.min(1, factor))
      : Math.round(c * Math.max(0, 1 + factor));
  const toHex = (c: number) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0');
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const ANIME_PALETTE_CYCLE = [
  ['#4e9a62', '#82c86a'],
  ['#5b84b1', '#95c0ea'],
  ['#c97b54', '#f4be82'],
  ['#8b6bae', '#d2a6ef'],
  ['#c2596d', '#f5a1b2'],
  ['#4b9995', '#8be0d8'],
  ['#b69249', '#f1d47e'],
];

function resolveColors(
  visual: DynamicVisualSpec | undefined,
  seedKey: string,
  defaultPrimary?: string,
  defaultSecondary?: string
): { base: string; dark: string; light: string; secondary: string; glow: string; outline: string } {
  const idx = hashString(seedKey) % ANIME_PALETTE_CYCLE.length;
  const fallback = ANIME_PALETTE_CYCLE[idx];
  const base = visual?.color ?? defaultPrimary ?? fallback[0];
  const secondary = visual?.secondaryColor ?? defaultSecondary ?? shadeColor(base, 0.28);
  const glow = visual?.glowColor ?? shadeColor(secondary, 0.35);
  return {
    base,
    dark: shadeColor(base, -0.34),
    light: shadeColor(base, 0.28),
    secondary,
    glow,
    outline: shadeColor(base, -0.68),
  };
}

function inferPropShape(visual: DynamicVisualSpec | undefined, idKey: string, category?: string): string {
  const explicit = (visual?.shape ?? '').toLowerCase().trim();
  if (explicit) return explicit;
  const hay = `${idKey} ${visual?.style ?? ''} ${visual?.pattern ?? ''} ${category ?? ''}`.toLowerCase();

  if (/sakura|blossom|hoa_dao|anh_dao|cherry/.test(hay)) return 'sakura';
  if (/pine|thong|fir|spruce|evergreen/.test(hay)) return 'pine';
  if (/palm|dua|coconut/.test(hay)) return 'palm';
  if (/bush|hedge|bui/.test(hay)) return 'bush';
  if (/flower|floral|hoa|tulip|rose|lotus/.test(hay)) return 'flower';
  if (/tree|cay|oak|maple|forest/.test(hay)) return 'tree';
  if (/crystal|gem|quartz|tinh_the|pha_le|shard/.test(hay)) return 'crystal';
  if (/ore|quang|gold_rock|mineral/.test(hay)) return 'ore_rock';
  if (/rock|stone|boulder|da\b/.test(hay)) return 'rock';
  if (/house|hut|cabin|shop|building|nha|quan|inn|home|stall/.test(hay)) return 'house';
  if (/tower|thap|spire|turret/.test(hay)) return 'tower';
  if (/fountain|well|gieng|dai_phun/.test(hay)) return 'fountain';
  if (/altar|shrine|mieu|ban_tho|pedestal/.test(hay)) return 'altar';
  if (/statue|monument|tuong/.test(hay)) return 'statue';
  if (/lamp|lantern|torch|den|duoc/.test(hay)) return 'lamp';
  if (/chest|ruong|treasure|coffer/.test(hay)) return 'chest';
  if (/barrel|pot|jar|vase|thung_ruou|lu\b|binh/.test(hay)) return 'barrel';
  if (/crate|box|thung|cargo/.test(hay)) return 'crate';
  if (/banner|flag|co\b|pennant/.test(hay)) return 'banner';
  if (/tent|camp|leu/.test(hay)) return 'tent';
  if (/fence|hang_rao|rail/.test(hay)) return 'fence';
  if (/bridge|cau\b/.test(hay)) return 'bridge';
  if (/sign|bien|board|bang/.test(hay)) return 'sign';
  if (/table|desk|bench|ban\b|ghe/.test(hay)) return 'table';
  if (/arch|gate|cong|portal/.test(hay)) return 'arch';
  if (/pillar|column|cot|obelisk|totem|bia/.test(hay)) return 'pillar';
  if (/wall|tuong|block|brick/.test(hay)) return 'wall';
  if (category === 'tree') return 'tree';
  if (category === 'wall') return 'wall';
  return 'altar';
}

// =============================================================================
// 1) Dynamic Ground Tile Renderer (2D Map & 1st-Person Color Sampling)
// =============================================================================

export function drawDynamicTile2D(
  ctx: CanvasRenderingContext2D,
  tile: DynamicTileSpec,
  cs: number,
  elapsed = 0
) {
  const x = tile.c * cs;
  const y = tile.r * cs;
  const w = (tile.w ?? 1) * cs;
  const h = (tile.h ?? 1) * cs;
  const vis = tile.visual;
  const seed = tile.c * 37 + tile.r * 19;

  // Tier 1: Embedded image/URL texture for tile (tiled cleanly without background removal)
  const imgSrc = getDynamicVisualImageSrc(vis);
  if (imgSrc) {
    const sprite = getDynamicSprite(imgSrc, vis?.removeBg === true);
    if (sprite && sprite.width > 0 && sprite.height > 0) {
      ctx.save();
      ctx.drawImage(sprite.canvas, x, y, w, h);
      ctx.restore();
      return;
    }
  }

  // Tier 2: Procedural Anime 2D Tile
  const key = `${tile.kind ?? ''} ${vis?.style ?? ''} ${vis?.pattern ?? ''} ${vis?.shape ?? ''}`.toLowerCase();
  const cols = resolveColors(
    vis,
    tile.kind ?? `tile_${tile.c}_${tile.r}`,
    /water|river|lake|pond|sea|nuoc/.test(key)
      ? '#2d7fb8'
      : /lava|magma|dung_nham/.test(key)
        ? '#cf3e1c'
        : /sand|desert|cat/.test(key)
          ? '#d9b574'
          : /wood|plank|go/.test(key)
            ? '#8c5e3a'
            : /snow|ice|tuyet|bang/.test(key)
              ? '#c9e1f0'
              : /grass|meadow|co/.test(key)
                ? '#5f8b45'
                : /carpet|royal|tham/.test(key)
                  ? '#8f2638'
                  : /dirt|earth|dat/.test(key)
                    ? '#7f5e42'
                    : '#8f8a82',
    vis?.secondaryColor
  );

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Base gradient fill
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, cols.light);
  bg.addColorStop(0.55, cols.base);
  bg.addColorStop(1, cols.dark);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  const pattern = (vis?.pattern ?? vis?.style ?? tile.kind ?? 'stone').toLowerCase();

  if (/water|ripple|river|sea|nuoc/.test(pattern)) {
    const wave = Math.sin(elapsed * 2.2 + seed * 0.4) * 3;
    ctx.strokeStyle = 'rgba(220, 246, 255, 0.42)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = y + ((i + 0.5) * h) / 3;
      ctx.beginPath();
      ctx.moveTo(x + 4, wy + wave * (i % 2 === 0 ? 1 : -0.7));
      ctx.quadraticCurveTo(x + w * 0.5, wy - 4 - wave, x + w - 4, wy + wave * 0.6);
      ctx.stroke();
    }
  } else if (/lava|magma|dung_nham/.test(pattern)) {
    const pulse = 0.65 + 0.25 * Math.sin(elapsed * 2.6 + seed);
    ctx.strokeStyle = `rgba(255, 224, 112, ${pulse})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.1, y + h * 0.2);
    ctx.bezierCurveTo(x + w * 0.4, y + h * 0.6, x + w * 0.6, y + h * 0.15, x + w * 0.9, y + h * 0.8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(42, 16, 12, 0.58)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.28, y + h * 0.72, w * 0.14, h * 0.09, 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.74, y + h * 0.28, w * 0.12, h * 0.08, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (/wood|plank|go/.test(pattern)) {
    const planks = Math.max(2, Math.round(h / 18));
    const ph = h / planks;
    ctx.strokeStyle = shadeColor(cols.dark, -0.25);
    ctx.lineWidth = 1.6;
    for (let i = 0; i < planks; i++) {
      const py = y + i * ph;
      ctx.fillStyle = i % 2 === 0 ? cols.base : shadeColor(cols.base, 0.06);
      ctx.fillRect(x, py, w, ph);
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
      const joint = x + ((hash2d(seed, i + 3) * 0.7 + 0.15) * w);
      ctx.beginPath();
      ctx.moveTo(joint, py);
      ctx.lineTo(joint, py + ph);
      ctx.stroke();
      // Nail dots
      ctx.fillStyle = shadeColor(cols.dark, -0.45);
      ctx.fillRect(joint - 4, py + ph * 0.3, 2, 2);
      ctx.fillRect(joint + 2, py + ph * 0.7, 2, 2);
    }
  } else if (/checker|checkered|co_vua/.test(pattern)) {
    ctx.fillStyle = cols.secondary;
    ctx.fillRect(x, y, w * 0.5, h * 0.5);
    ctx.fillRect(x + w * 0.5, y + h * 0.5, w * 0.5, h * 0.5);
    ctx.strokeStyle = 'rgba(20, 24, 32, 0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else if (/rune|magic|co_ngu/.test(pattern)) {
    ctx.strokeStyle = cols.glow;
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.75 + 0.2 * Math.sin(elapsed * 2.4 + seed);
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.5, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + h * 0.18);
    ctx.lineTo(x + w * 0.78, y + h * 0.68);
    ctx.lineTo(x + w * 0.22, y + h * 0.68);
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (/grass|meadow|floral|flower|co/.test(pattern)) {
    ctx.fillStyle = shadeColor(cols.light, 0.12);
    for (let i = 0; i < 6; i++) {
      const gx = x + hash2d(seed, i * 2) * w;
      const gy = y + hash2d(seed, i * 2 + 1) * h;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 3.2, 1.8, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (/floral|flower/.test(pattern) || hash2d(seed, 99) > 0.78) {
      const fx = x + hash2d(seed, 55) * (w - 10) + 5;
      const fy = y + hash2d(seed, 56) * (h - 10) + 5;
      ctx.fillStyle = vis?.secondaryColor ?? '#fde68a';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (/brick|cobble|stone|cracked|moss|gach|da/.test(pattern)) {
    ctx.strokeStyle = 'rgba(28, 24, 20, 0.32)';
    ctx.lineWidth = 1.4;
    const midY = y + h * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, midY);
    ctx.lineTo(x + w, midY);
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.5, midY);
    ctx.moveTo(x + w * 0.25, midY);
    ctx.lineTo(x + w * 0.25, y + h);
    ctx.moveTo(x + w * 0.75, midY);
    ctx.lineTo(x + w * 0.75, y + h);
    ctx.stroke();

    // Subtle specular bevel
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.24)';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 2);
    ctx.lineTo(x + w - 2, y + 2);
    ctx.moveTo(x + 2, midY + 2);
    ctx.lineTo(x + w - 2, midY + 2);
    ctx.stroke();

    if (/moss/.test(pattern) || hash2d(seed, 17) > 0.65) {
      ctx.fillStyle = 'rgba(94, 146, 62, 0.48)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, midY, 8, 3.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (/carpet|royal|tham/.test(pattern)) {
    ctx.strokeStyle = vis?.secondaryColor ?? '#eab308';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  } else if (/stripe/.test(pattern)) {
    ctx.fillStyle = cols.secondary;
    ctx.globalAlpha = 0.26;
    ctx.fillRect(x, y + h * 0.25, w, h * 0.22);
    ctx.fillRect(x, y + h * 0.72, w, h * 0.18);
    ctx.globalAlpha = 1;
  } else {
    // Soft stone/sand pebble stipple so solid fallback still feels hand-painted
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.3, y + h * 0.28, w * 0.14, h * 0.08, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.72, y + h * 0.74, w * 0.12, h * 0.07, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hairline rim keeps adjacent tiles readable in Anime 2.5D style
  ctx.strokeStyle = 'rgba(20, 20, 26, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}

// =============================================================================
// 2) Dynamic Prop / Scenery / Obstacle Renderer (Anime 2.5D Cel-Shaded)
// =============================================================================

export function drawDynamicProp2D(
  ctx: CanvasRenderingContext2D,
  visual: DynamicVisualSpec | undefined,
  idKey: string,
  x: number,
  y: number,
  elapsed: number,
  seed: number,
  category?: string
): boolean {
  const sizeScale = Math.max(0.45, Math.min(3.2, visual?.size ?? visual?.scale ?? 1));

  // Tier 1: Embedded image/URL sprite
  const imgSrc = getDynamicVisualImageSrc(visual);
  if (imgSrc) {
    const drawn = drawDynamicSprite2D(
      ctx,
      imgSrc,
      x,
      y + 12,
      88 * sizeScale,
      104 * sizeScale,
      {
        removeBg: shouldRemoveBgForVisual(visual),
        anchor: 'bottom',
        shadow: true,
        glowColor: visual?.glowColor,
      }
    );
    if (drawn) return true;
  }

  // Tier 2: Attribute-driven Anime 2.5D procedural assembly
  const shape = inferPropShape(visual, idKey, category);
  const cols = resolveColors(visual, idKey);

  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (shape) {
    case 'tree':
    case 'sakura': {
      const palette: Tree25DPalette =
        shape === 'sakura'
          ? {
              trunkBase: '#5b3c32',
              trunkHighlight: '#85594a',
              trunkOutline: '#351b26',
              shadowLeaf: shadeColor(visual?.color ?? '#c25982', -0.28),
              midLeaf: visual?.color ?? '#ee8fb5',
              sunLeaf: visual?.secondaryColor ?? '#ffd1e3',
              leafHighlight: '#fff0f6',
              blossom: '#fff5f8',
            }
          : {
              trunkBase: '#6d4a2f',
              trunkHighlight: '#966843',
              trunkOutline: cols.outline,
              shadowLeaf: cols.dark,
              midLeaf: cols.base,
              sunLeaf: cols.light,
              leafHighlight: shadeColor(cols.light, 0.25),
              blossom: visual?.secondaryColor,
            };
      drawAnimeTree25D(ctx, 1.05 * sizeScale, palette, elapsed, seed);
      break;
    }
    case 'pine': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 10 * s, 28 * s, 11 * s);
      // Trunk
      ctx.fillStyle = '#5c3c24';
      ctx.strokeStyle = '#26170d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-6 * s, -16 * s, 12 * s, 28 * s, 3 * s);
      ctx.fill();
      ctx.stroke();
      const sway = Math.sin(elapsed * 1.4 + seed) * 2 * s;
      const tiers = [
        { y: -18 * s, w: 34 * s, h: 30 * s, c: cols.dark },
        { y: -38 * s, w: 28 * s, h: 28 * s, c: cols.base },
        { y: -56 * s, w: 20 * s, h: 24 * s, c: cols.light },
      ];
      tiers.forEach((t, idx) => {
        ctx.fillStyle = t.c;
        ctx.strokeStyle = cols.outline;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sway * (idx + 1) * 0.4, t.y - t.h);
        ctx.lineTo(t.w, t.y);
        ctx.quadraticCurveTo(0, t.y + 6 * s, -t.w, t.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      break;
    }
    case 'palm': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 10 * s, 26 * s, 10 * s);
      ctx.strokeStyle = '#2c1d10';
      ctx.lineWidth = 13 * s;
      ctx.beginPath();
      ctx.moveTo(0, 10 * s);
      ctx.quadraticCurveTo(-8 * s, -22 * s, 4 * s, -54 * s);
      ctx.stroke();
      ctx.strokeStyle = '#9c6e44';
      ctx.lineWidth = 8.5 * s;
      ctx.stroke();
      const topX = 4 * s;
      const topY = -54 * s;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + Math.sin(elapsed * 1.6 + seed) * 0.08;
        ctx.save();
        ctx.translate(topX, topY);
        ctx.rotate(ang);
        ctx.fillStyle = i % 2 === 0 ? cols.base : cols.light;
        ctx.strokeStyle = cols.outline;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(18 * s, -10 * s, 32 * s, 4 * s);
        ctx.quadraticCurveTo(14 * s, 2 * s, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'bush': {
      const palette: Tree25DPalette = {
        trunkBase: '#5b3c28',
        trunkHighlight: '#7a5236',
        trunkOutline: cols.outline,
        shadowLeaf: cols.dark,
        midLeaf: cols.base,
        sunLeaf: cols.light,
        leafHighlight: cols.secondary,
        blossom: visual?.secondaryColor,
      };
      drawAnimeBush25D(ctx, 1.08 * sizeScale, palette, seed, true);
      break;
    }
    case 'flower': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 6 * s, 14 * s, 6 * s);
      for (let i = 0; i < 3; i++) {
        const ox = (i - 1) * 11 * s;
        const oy = (i === 1 ? -4 : 3) * s;
        ctx.strokeStyle = '#2d5a2e';
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.moveTo(ox, oy + 6 * s);
        ctx.lineTo(ox, oy - 8 * s);
        ctx.stroke();
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.fillStyle = i % 2 === 0 ? cols.base : cols.secondary;
          ctx.strokeStyle = cols.outline;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(ox + Math.cos(a) * 5 * s, oy - 10 * s + Math.sin(a) * 4 * s, 4 * s, 2.8 * s, a, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(ox, oy - 10 * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'ore_rock': {
      drawAnimeOreRock25D(ctx, 1.06 * sizeScale, visual?.secondaryColor ?? visual?.color ?? '#f59e0b', seed);
      break;
    }
    case 'rock': {
      drawAnimeLongShadow(ctx, 0, 8 * sizeScale, 28 * sizeScale, 11 * sizeScale);
      const s = sizeScale;
      ctx.fillStyle = cols.dark;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-26 * s, 8 * s);
      ctx.lineTo(-22 * s, -12 * s);
      ctx.lineTo(-4 * s, -22 * s);
      ctx.lineTo(18 * s, -15 * s);
      ctx.lineTo(26 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cols.light;
      ctx.beginPath();
      ctx.moveTo(-18 * s, -8 * s);
      ctx.lineTo(-4 * s, -19 * s);
      ctx.lineTo(12 * s, -12 * s);
      ctx.lineTo(4 * s, -2 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'crystal': {
      const s = sizeScale;
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 3.2 + seed);
      drawAnimeLongShadow(ctx, 0, 8 * s, 24 * s, 10 * s);
      const glow = ctx.createRadialGradient(0, -24 * s, 2, 0, -24 * s, 44 * s * pulse);
      glow.addColorStop(0, cols.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -24 * s, 44 * s * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const shards = [
        { ox: -12 * s, h: 34 * s, w: 9 * s, tilt: -0.25 },
        { ox: 12 * s, h: 30 * s, w: 8 * s, tilt: 0.28 },
        { ox: 0, h: 52 * s, w: 12 * s, tilt: 0.04 },
      ];
      for (const sh of shards) {
        ctx.save();
        ctx.translate(sh.ox, 6 * s);
        ctx.rotate(sh.tilt);
        const cg = ctx.createLinearGradient(-sh.w, -sh.h, sh.w, 0);
        cg.addColorStop(0, '#f8fafc');
        cg.addColorStop(0.32, cols.light);
        cg.addColorStop(0.7, cols.base);
        cg.addColorStop(1, cols.dark);
        ctx.fillStyle = cg;
        ctx.strokeStyle = cols.outline;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(0, -sh.h);
        ctx.lineTo(sh.w, -sh.h * 0.45);
        ctx.lineTo(sh.w * 0.72, 0);
        ctx.lineTo(-sh.w * 0.72, 0);
        ctx.lineTo(-sh.w, -sh.h * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'house':
    case 'tent': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 2 * s, 14 * s, 44 * s, 16 * s);
      // Walls
      ctx.fillStyle = shadeColor(cols.secondary, 0.22);
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-30 * s, -22 * s, 60 * s, 36 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
      // Door
      ctx.fillStyle = '#5c3c24';
      ctx.beginPath();
      ctx.roundRect(-9 * s, -4 * s, 18 * s, 18 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
      // Window glow
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-23 * s, -12 * s, 9 * s, 9 * s);
      ctx.strokeRect(-23 * s, -12 * s, 9 * s, 9 * s);
      ctx.fillRect(14 * s, -12 * s, 9 * s, 9 * s);
      ctx.strokeRect(14 * s, -12 * s, 9 * s, 9 * s);
      // Roof
      const rg = ctx.createLinearGradient(0, -56 * s, 0, -18 * s);
      rg.addColorStop(0, cols.light);
      rg.addColorStop(0.6, cols.base);
      rg.addColorStop(1, cols.dark);
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-38 * s, -18 * s);
      ctx.lineTo(0, -54 * s);
      ctx.lineTo(38 * s, -18 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'tower': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 4 * s, 12 * s, 30 * s, 13 * s);
      ctx.fillStyle = cols.secondary;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-20 * s, -46 * s, 40 * s, 58 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
      // Roof cone
      ctx.fillStyle = cols.base;
      ctx.beginPath();
      ctx.moveTo(-26 * s, -44 * s);
      ctx.lineTo(0, -82 * s);
      ctx.lineTo(26 * s, -44 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Window slit
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.roundRect(-5 * s, -32 * s, 10 * s, 14 * s, 5 * s);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'lamp': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 8 * s, 14 * s, 6 * s);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.fillRect(-3.5 * s, -48 * s, 7 * s, 56 * s);
      ctx.strokeRect(-3.5 * s, -48 * s, 7 * s, 56 * s);
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.5 + seed);
      const lg = ctx.createRadialGradient(0, -52 * s, 2, 0, -52 * s, 36 * s * pulse);
      lg.addColorStop(0, '#fef9c3');
      lg.addColorStop(0.4, cols.glow);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, -52 * s, 36 * s * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#1f2937';
      ctx.beginPath();
      ctx.roundRect(-9 * s, -61 * s, 18 * s, 18 * s, 5 * s);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'chest': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 10 * s, 24 * s, 9 * s);
      ctx.fillStyle = cols.base;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-20 * s, -16 * s, 40 * s, 26 * s, 5 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cols.light;
      ctx.beginPath();
      ctx.roundRect(-21 * s, -22 * s, 42 * s, 10 * s, 5 * s);
      ctx.fill();
      ctx.stroke();
      // Gold band + clasp
      ctx.fillStyle = visual?.secondaryColor ?? '#facc15';
      ctx.fillRect(-13 * s, -22 * s, 4 * s, 32 * s);
      ctx.fillRect(9 * s, -22 * s, 4 * s, 32 * s);
      ctx.beginPath();
      ctx.roundRect(-4.5 * s, -14 * s, 9 * s, 10 * s, 2 * s);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'barrel': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 9 * s, 18 * s, 8 * s);
      ctx.fillStyle = cols.base;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-14 * s, -24 * s, 28 * s, 34 * s, 10 * s);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = cols.secondary;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(-13 * s, -13 * s);
      ctx.lineTo(13 * s, -13 * s);
      ctx.moveTo(-13 * s, 1 * s);
      ctx.lineTo(13 * s, 1 * s);
      ctx.stroke();
      ctx.fillStyle = cols.light;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -23 * s, 12 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'crate': {
      drawAnimeStoneBlock25D(ctx, -20 * sizeScale, -16 * sizeScale, 40 * sizeScale, 26 * sizeScale, 20 * sizeScale, {
        topColor: cols.light,
        topHighlight: shadeColor(cols.light, 0.25),
        frontColor: cols.base,
        frontDark: cols.dark,
        outline: cols.outline,
        seed,
        radius: 3,
      });
      break;
    }
    case 'fountain': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 12 * s, 34 * s, 14 * s);
      ctx.fillStyle = cols.base;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 2 * s, 30 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = visual?.secondaryColor ?? '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(0, -1 * s, 23 * s, 10.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cols.light;
      ctx.beginPath();
      ctx.roundRect(-7 * s, -26 * s, 14 * s, 26 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
      const sp = 2 + Math.sin(elapsed * 5 + seed) * 2;
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -26 * s);
      ctx.quadraticCurveTo(-14 * s, -34 * s - sp, -16 * s, -2 * s);
      ctx.moveTo(0, -26 * s);
      ctx.quadraticCurveTo(14 * s, -34 * s - sp, 16 * s, -2 * s);
      ctx.stroke();
      break;
    }
    case 'statue': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 10 * s, 24 * s, 10 * s);
      // Pedestal
      ctx.fillStyle = cols.dark;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.roundRect(-18 * s, -12 * s, 36 * s, 22 * s, 4 * s);
      ctx.fill();
      ctx.stroke();
      // Stylized chibi statue figure
      ctx.fillStyle = cols.light;
      ctx.beginPath();
      ctx.roundRect(-12 * s, -38 * s, 24 * s, 28 * s, 8 * s);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -50 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'banner': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 8 * s, 14 * s, 6 * s);
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.fillRect(-3 * s, -62 * s, 6 * s, 70 * s);
      ctx.strokeRect(-3 * s, -62 * s, 6 * s, 70 * s);
      const wave = Math.sin(elapsed * 3.2 + seed) * 3 * s;
      ctx.fillStyle = cols.base;
      ctx.strokeStyle = cols.outline;
      ctx.beginPath();
      ctx.moveTo(3 * s, -58 * s);
      ctx.lineTo(32 * s, -52 * s + wave);
      ctx.lineTo(24 * s, -41 * s + wave * 0.7);
      ctx.lineTo(32 * s, -30 * s + wave);
      ctx.lineTo(3 * s, -34 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'fence': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 8 * s, 34 * s, 9 * s);
      ctx.fillStyle = cols.base;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2;
      ctx.fillRect(-34 * s, -16 * s, 68 * s, 6 * s);
      ctx.strokeRect(-34 * s, -16 * s, 68 * s, 6 * s);
      ctx.fillRect(-34 * s, -4 * s, 68 * s, 6 * s);
      ctx.strokeRect(-34 * s, -4 * s, 68 * s, 6 * s);
      for (const px of [-24, 0, 24]) {
        ctx.fillStyle = cols.light;
        ctx.beginPath();
        ctx.roundRect((px - 5) * s, -26 * s, 10 * s, 36 * s, 3 * s);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'pillar': {
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 10 * s, 20 * s, 9 * s);
      const pg = ctx.createLinearGradient(-14 * s, 0, 14 * s, 0);
      pg.addColorStop(0, cols.dark);
      pg.addColorStop(0.42, cols.light);
      pg.addColorStop(1, cols.dark);
      ctx.fillStyle = pg;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.roundRect(-13 * s, -48 * s, 26 * s, 56 * s, 5 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cols.secondary;
      ctx.beginPath();
      ctx.roundRect(-17 * s, -54 * s, 34 * s, 10 * s, 3 * s);
      ctx.roundRect(-17 * s, 2 * s, 34 * s, 9 * s, 3 * s);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'wall': {
      drawAnimeStoneBlock25D(
        ctx,
        -38 * sizeScale,
        -24 * sizeScale,
        76 * sizeScale,
        48 * sizeScale,
        26 * sizeScale,
        {
          topColor: cols.light,
          topHighlight: shadeColor(cols.light, 0.25),
          frontColor: cols.base,
          frontDark: cols.dark,
          outline: cols.outline,
          mossColor: '#6b9044',
          mossChance: visual?.style === 'moss' || visual?.pattern === 'mossy' ? 0.95 : 0.4,
          seed,
          radius: 6,
        }
      );
      break;
    }
    default: {
      // 'altar' / ornate monument fallback for any unknown prop ID — always Anime 2.5D, never plain box
      const s = sizeScale;
      drawAnimeLongShadow(ctx, 0, 10 * s, 28 * s, 11 * s);
      ctx.fillStyle = cols.dark;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-22 * s, -8 * s, 44 * s, 18 * s, 5 * s);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cols.base;
      ctx.beginPath();
      ctx.roundRect(-16 * s, -30 * s, 32 * s, 24 * s, 6 * s);
      ctx.fill();
      ctx.stroke();

      // Floating glowing emblem matching secondary/glow color
      const hover = Math.sin(elapsed * 3.0 + seed) * 3 * s;
      ctx.fillStyle = cols.secondary;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -52 * s + hover);
      ctx.lineTo(10 * s, -41 * s + hover);
      ctx.lineTo(0, -30 * s + hover);
      ctx.lineTo(-10 * s, -41 * s + hover);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  // Optional accessories (halo, gem, lantern, moss, snow)
  const accs = visual?.accessories ?? [];
  for (const a of accs) {
    const low = a.toLowerCase();
    if (/halo|aura/.test(low)) {
      ctx.strokeStyle = cols.glow;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -58 * sizeScale, 16 * sizeScale, 5 * sizeScale, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (/gem|orb|crystal/.test(low)) {
      ctx.fillStyle = cols.secondary;
      ctx.strokeStyle = cols.outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -28 * sizeScale, 5.5 * sizeScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (/snow/.test(low)) {
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.ellipse(0, -40 * sizeScale, 18 * sizeScale, 6 * sizeScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  return true;
}

// =============================================================================
// 3) Dynamic Monster Renderer (Sprite Override or Procedural Anime Chibi)
// =============================================================================

export function drawDynamicMonster2D(
  ctx: CanvasRenderingContext2D,
  visual: DynamicVisualSpec | undefined,
  name: string,
  x: number,
  y: number,
  facing: 1 | -1,
  scale: number,
  elapsed: number,
  walkPhase: number,
  hitFlash: number
): boolean {
  const s = scale * Math.max(0.55, Math.min(2.6, visual?.size ?? visual?.scale ?? 1));
  const imgSrc = getDynamicVisualImageSrc(visual);
  if (imgSrc) {
    const drawn = drawDynamicSprite2D(ctx, imgSrc, x, y + 6, 78 * s, 88 * s, {
      removeBg: shouldRemoveBgForVisual(visual),
      anchor: 'bottom',
      facing,
      shadow: true,
      glowColor: hitFlash > 0 ? '#ffffff' : visual?.glowColor,
    });
    if (drawn) return true;
  }

  // Only take over procedurally if JSON explicitly provided custom visual metadata
  if (!visual || (!visual.color && !visual.shape && !visual.style && !visual.pattern)) {
    return false;
  }

  const cols = resolveColors(visual, name);
  const shape = (visual.shape ?? visual.style ?? 'slime').toLowerCase();
  const bob = Math.abs(Math.sin(walkPhase * 1.4 + elapsed * 3)) * 5 * s;

  ctx.save();
  ctx.translate(x, y);
  drawAnimeLongShadow(ctx, 0, 6, 22 * s, 9 * s);
  ctx.translate(0, -bob);
  ctx.scale(facing, 1);

  if (/slime|blob|jelly/.test(shape)) {
    const squash = 1 + Math.sin(elapsed * 4.5) * 0.06;
    ctx.scale(squash, 1 / squash);
    const sg = ctx.createRadialGradient(-6 * s, -22 * s, 3, 0, -14 * s, 26 * s);
    sg.addColorStop(0, shadeColor(cols.light, 0.35));
    sg.addColorStop(0.55, cols.base);
    sg.addColorStop(1, cols.dark);
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : sg;
    ctx.strokeStyle = cols.outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-22 * s, 2 * s);
    ctx.bezierCurveTo(-24 * s, -30 * s, 24 * s, -30 * s, 22 * s, 2 * s);
    ctx.quadraticCurveTo(0, 7 * s, -22 * s, 2 * s);
    ctx.fill();
    ctx.stroke();
    // Anime eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-7 * s, -12 * s, 3.2 * s, 4.4 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(7 * s, -12 * s, 3.2 * s, 4.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8 * s, -14 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.arc(6 * s, -14 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (/ghost|spirit|wisp|phantom/.test(shape)) {
    const gg = ctx.createLinearGradient(0, -48 * s, 0, 4 * s);
    gg.addColorStop(0, cols.light);
    gg.addColorStop(1, cols.base);
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : gg;
    ctx.strokeStyle = cols.outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18 * s, 2 * s);
    ctx.lineTo(-18 * s, -26 * s);
    ctx.arc(0, -26 * s, 18 * s, Math.PI, 0);
    ctx.lineTo(18 * s, 2 * s);
    ctx.quadraticCurveTo(10 * s, -6 * s, 5 * s, 3 * s);
    ctx.quadraticCurveTo(0, -5 * s, -5 * s, 3 * s);
    ctx.quadraticCurveTo(-12 * s, -6 * s, -18 * s, 2 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cols.glow;
    ctx.beginPath();
    ctx.ellipse(-6 * s, -24 * s, 3.5 * s, 4.2 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(6 * s, -24 * s, 3.5 * s, 4.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stylized Chibi Golem / Elemental / Beast body
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : cols.dark;
    ctx.strokeStyle = cols.outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-18 * s, -36 * s, 36 * s, 38 * s, 12 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : cols.base;
    ctx.beginPath();
    ctx.arc(0, -34 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing eyes
    ctx.fillStyle = cols.glow;
    ctx.beginPath();
    ctx.ellipse(-5 * s, -34 * s, 3 * s, 2.2 * s, -0.2, 0, Math.PI * 2);
    ctx.ellipse(5 * s, -34 * s, 3 * s, 2.2 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Horns / crown accessories
    const accs = visual.accessories ?? [];
    if (accs.some((a) => /horn|crown/.test(a.toLowerCase())) || /dragon|demon|boss/.test(shape)) {
      ctx.fillStyle = cols.secondary;
      ctx.beginPath();
      ctx.moveTo(-10 * s, -46 * s);
      ctx.lineTo(-15 * s, -60 * s);
      ctx.lineTo(-3 * s, -49 * s);
      ctx.moveTo(10 * s, -46 * s);
      ctx.lineTo(15 * s, -60 * s);
      ctx.lineTo(3 * s, -49 * s);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
  return true;
}
