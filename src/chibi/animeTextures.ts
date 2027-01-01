// Shared Anime 2D Seamless Texture Loader & 2.5D Architectural Drawing Primitives
// Strictly visual — zero changes to collision hitboxes, grid coords, or gameplay logic.

export type AnimeTextureKey =
  | 'citadel_stone'
  | 'citadel_grass'
  | 'graveyard_slate'
  | 'graveyard_earth'
  | 'farm_meadow'
  | 'smithy_basalt';

const TEXTURE_URLS: Record<AnimeTextureKey, string> = {
  citadel_stone: '/textures/citadel_stone.jpg',
  citadel_grass: '/textures/citadel_grass.jpg',
  graveyard_slate: '/textures/graveyard_slate.jpg',
  graveyard_earth: '/textures/graveyard_earth.jpg',
  farm_meadow: '/textures/farm_meadow.jpg',
  smithy_basalt: '/textures/smithy_basalt.jpg',
};

const tileCanvases = new Map<AnimeTextureKey, HTMLCanvasElement>();
const patternCache = new Map<string, CanvasPattern | null>();
let loadStarted = false;
let textureVersion = 0;

/**
 * Monotonically increases each time a texture finishes loading so offscreen map
 * backdrops (Citadel / Graveyard / Farm / Smithy) seamlessly re-bake once with
 * the hand-painted textures without any manual refresh.
 */
export function getAnimeTextureVersion(): number {
  if (!loadStarted) {
    preloadAnimeTextures();
  }
  return textureVersion;
}

export function preloadAnimeTextures(): void {
  if (loadStarted || typeof Image === 'undefined' || typeof document === 'undefined') {
    return;
  }
  loadStarted = true;

  (Object.keys(TEXTURE_URLS) as AnimeTextureKey[]).forEach((key) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Downscale to crisp 256×256 repeating tile for silky 60 FPS fill performance
      const size = 256;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      if (g) {
        g.drawImage(img, 0, 0, size, size);
      }
      tileCanvases.set(key, c);
      patternCache.clear();
      textureVersion += 1;
    };
    img.src = TEXTURE_URLS[key];
  });
}

export function getAnimeTileCanvas(key: AnimeTextureKey): HTMLCanvasElement | null {
  if (!loadStarted) {
    preloadAnimeTextures();
  }
  return tileCanvases.get(key) ?? null;
}

export function getAnimeTilePattern(
  ctx: CanvasRenderingContext2D,
  key: AnimeTextureKey,
  scale = 1
): CanvasPattern | null {
  const c = getAnimeTileCanvas(key);
  if (!c) return null;
  const cacheKey = `${key}_${scale.toFixed(2)}`;
  if (patternCache.has(cacheKey)) {
    return patternCache.get(cacheKey) ?? null;
  }
  const pat = ctx.createPattern(c, 'repeat');
  if (pat && typeof DOMMatrix !== 'undefined' && Math.abs(scale - 1) > 0.01) {
    try {
      pat.setTransform(new DOMMatrix().scale(scale, scale));
    } catch {
      // Safe fallback on older engines
    }
  }
  patternCache.set(cacheKey, pat);
  return pat;
}

/** Deterministic pseudo-random in [0, 1) */
export function hash2d(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Cast directional 45° ground shadow matching each zone's unified sun/moon angle.
 */
export function drawAnimeLongShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  stretchX = 10,
  stretchY = 5,
  color = 'rgba(32, 24, 18, 0.34)'
): void {
  ctx.save();
  ctx.translate(x + stretchX, y + stretchY);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface StoneBlock25DOpts {
  topColor?: string;
  topHighlight?: string;
  frontColor?: string;
  frontDark?: string;
  outline?: string;
  mortar?: string;
  mossColor?: string;
  mossChance?: number;
  seed?: number;
  radius?: number;
  shadowColor?: string;
  shadowDx?: number;
  shadowDy?: number;
  warmRim?: string;
  showCrest?: boolean;
}

/**
 * Draws a hand-inked 2.5D Anime stone block / parapet wall viewed from ~45° overhead,
 * complete with directional long shadow, masonry courses, bevel highlight, cracks & moss.
 */
export function drawAnimeStoneBlock25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  depth: number,
  opts: StoneBlock25DOpts = {}
): void {
  const {
    topColor = '#c5bfb0',
    topHighlight = '#e6dfd0',
    frontColor = '#8f8778',
    frontDark = '#625a4e',
    outline = '#3a3026',
    mortar = 'rgba(54, 44, 34, 0.42)',
    mossColor = '#6f8f47',
    mossChance = 0.55,
    seed = 1,
    radius = 5,
    shadowColor = 'rgba(28, 20, 14, 0.34)',
    shadowDx = 8,
    shadowDy = 9,
    warmRim = 'rgba(255, 246, 214, 0.42)',
    showCrest = false,
  } = opts;

  ctx.save();

  // 1. Directional cast shadow on the ground
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.roundRect(x + shadowDx, y + shadowDy, w, h + depth * 0.35, radius);
  ctx.fill();

  const topY = y - depth * 0.45;
  const frontY = topY + h;

  // 2. Front vertical masonry face (height = depth)
  const frontGrad = ctx.createLinearGradient(x, frontY - 2, x, frontY + depth);
  frontGrad.addColorStop(0, frontColor);
  frontGrad.addColorStop(1, frontDark);
  ctx.fillStyle = frontGrad;
  ctx.beginPath();
  ctx.roundRect(x, frontY - 3, w, depth + 3, [0, 0, radius, radius]);
  ctx.fill();

  // Staggered stone brick lines on front face
  ctx.strokeStyle = mortar;
  ctx.lineWidth = 1.4;
  const courses = Math.max(2, Math.round(depth / 12));
  for (let row = 1; row < courses; row++) {
    const ry = frontY + (depth * row) / courses;
    ctx.beginPath();
    ctx.moveTo(x + 2, ry);
    ctx.lineTo(x + w - 2, ry);
    ctx.stroke();

    const offset = row % 2 === 0 ? 12 : 24;
    for (let bx = x + offset; bx < x + w - 8; bx += 26) {
      ctx.beginPath();
      ctx.moveTo(bx, ry - depth / courses);
      ctx.lineTo(bx, ry);
      ctx.stroke();
    }
  }

  // Soft bottom contact AO strip where wall meets floor
  const aoGrad = ctx.createLinearGradient(x, frontY + depth - 10, x, frontY + depth);
  aoGrad.addColorStop(0, 'rgba(0,0,0,0)');
  aoGrad.addColorStop(1, 'rgba(18, 12, 8, 0.36)');
  ctx.fillStyle = aoGrad;
  ctx.fillRect(x + 1, frontY + depth - 10, w - 2, 10);

  // 3. Top sunlit slab (45° perspective)
  const topGrad = ctx.createLinearGradient(x, topY, x + w, topY + h);
  topGrad.addColorStop(0, topHighlight);
  topGrad.addColorStop(0.55, topColor);
  topGrad.addColorStop(1, frontColor);
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.roundRect(x, topY, w, h, radius);
  ctx.fill();

  // Subtle top masonry seams & hairline cracks
  ctx.strokeStyle = mortar;
  ctx.lineWidth = 1.25;
  const colStep = Math.max(26, w / Math.max(1, Math.round(w / 32)));
  for (let bx = x + colStep; bx < x + w - 8; bx += colStep) {
    ctx.beginPath();
    ctx.moveTo(bx, topY + 2);
    ctx.lineTo(bx + (hash2d(seed, bx) - 0.5) * 4, topY + h - 2);
    ctx.stroke();
  }
  if (hash2d(seed, 9.1) > 0.3) {
    const cx = x + w * (0.25 + hash2d(seed, 2.3) * 0.5);
    const cy = topY + h * (0.25 + hash2d(seed, 4.7) * 0.45);
    ctx.strokeStyle = 'rgba(42, 34, 26, 0.36)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 3);
    ctx.lineTo(cx, cy + 1);
    ctx.lineTo(cx + 6, cy - 1);
    ctx.lineTo(cx + 9, cy + 4);
    ctx.stroke();
  }

  // Sunlit top-left bevel highlight
  ctx.strokeStyle = warmRim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 3, topY + h - 4);
  ctx.lineTo(x + 3, topY + 3);
  ctx.lineTo(x + w - 4, topY + 3);
  ctx.stroke();

  // Crisp front lip bevel separating top and front faces
  ctx.strokeStyle = warmRim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 2, frontY - 1);
  ctx.lineTo(x + w - 2, frontY - 1);
  ctx.stroke();

  // Organic moss tufts clinging to stone corner / base
  if (hash2d(seed, 17.3) < mossChance) {
    const mx = x + 6 + hash2d(seed, 22.1) * Math.max(8, w - 18);
    const my = frontY + depth - 3;
    ctx.fillStyle = mossColor;
    ctx.beginPath();
    ctx.ellipse(mx, my, 9, 3.8, -0.1, 0, Math.PI * 2);
    ctx.ellipse(mx + 7, my - 1, 5.5, 2.8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (hash2d(seed, 31.7) < mossChance * 0.7) {
    const tx = x + 8 + hash2d(seed, 11.4) * Math.max(6, w - 18);
    ctx.fillStyle = mossColor;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(tx, topY + h - 5, 6.5, 2.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Optional carved emblem on parapet center
  if (showCrest && w >= 48) {
    ctx.strokeStyle = warmRim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, frontY + depth * 0.48, 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hand-inked outer contour (soft warm sepia/indigo instead of harsh black)
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(x, topY, w, h + depth, radius);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws multi-tread 2.5D Anime stone stairs with sunlit lip highlights and edge moss.
 */
export function drawAnimeStaircase25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  steps = 4,
  opts: {
    topColor?: string;
    riserColor?: string;
    highlight?: string;
    outline?: string;
    horizontal?: boolean;
  } = {}
): void {
  const {
    topColor = '#cfc7b6',
    riserColor = '#847a69',
    highlight = 'rgba(255, 248, 224, 0.55)',
    outline = '#3a3026',
    horizontal = false,
  } = opts;

  ctx.save();
  const n = Math.max(2, steps);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    if (horizontal) {
      const sw = w / n;
      const sx = x + i * sw;
      ctx.fillStyle = topColor;
      ctx.fillRect(sx, y, sw, h);
      ctx.fillStyle = riserColor;
      ctx.fillRect(sx + sw - 4, y, 4, h);
      ctx.fillStyle = highlight;
      ctx.fillRect(sx + 1, y + 1, 2, h - 2);
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(sx, y, sw, h);
    } else {
      const sh = h / n;
      const sy = y + i * sh;
      ctx.fillStyle = i % 2 === 0 ? topColor : riserColor;
      const grad = ctx.createLinearGradient(x, sy, x, sy + sh);
      grad.addColorStop(0, topColor);
      grad.addColorStop(0.68, topColor);
      grad.addColorStop(0.7, riserColor);
      grad.addColorStop(1, riserColor);
      ctx.fillStyle = grad;
      ctx.fillRect(x, sy, w, sh);
      ctx.fillStyle = highlight;
      ctx.fillRect(x + 2, sy + 1, w - 4, 2);
      ctx.fillStyle = `rgba(0,0,0,${0.05 + t * 0.08})`;
      ctx.fillRect(x, sy + sh - 3, w, 3);
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(x, sy, w, sh);
    }
  }
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

export interface Tree25DPalette {
  trunkBase: string;
  trunkHighlight: string;
  trunkOutline: string;
  shadowLeaf: string;
  midLeaf: string;
  sunLeaf: string;
  leafHighlight: string;
  blossom?: string;
}

export const CITADEL_TREE_PALETTE: Tree25DPalette = {
  trunkBase: '#6b4a33',
  trunkHighlight: '#8f6647',
  trunkOutline: '#382315',
  shadowLeaf: '#2f5a2c',
  midLeaf: '#4c8439',
  sunLeaf: '#78b04c',
  leafHighlight: '#b9db74',
  blossom: '#fef08a',
};

export const FARM_TREE_PALETTE: Tree25DPalette = {
  trunkBase: '#724d34',
  trunkHighlight: '#9e704c',
  trunkOutline: '#3b2416',
  shadowLeaf: '#28612f',
  midLeaf: '#499842',
  sunLeaf: '#82c952',
  leafHighlight: '#d1f084',
  blossom: '#fde68a',
};

/**
 * Draws a lush multi-layered hand-painted Anime 2D tree viewed from 45° overhead:
 * cast ground shadow, textured flared roots/bark trunk, 4 layered foliage clusters,
 * sunlit crown highlights, and subtle breeze sway.
 */
export function drawAnimeTree25D(
  ctx: CanvasRenderingContext2D,
  scale = 1,
  palette: Tree25DPalette = CITADEL_TREE_PALETTE,
  elapsed = 0,
  seed = 1
): void {
  const sway = Math.sin(elapsed * 1.45 + seed * 1.7) * 2.2;
  const h1 = hash2d(seed, 3.1);

  ctx.save();
  ctx.scale(scale, scale);

  // 1. Directional dappled canopy ground shadow (45° top-left sun)
  ctx.fillStyle = 'rgba(26, 30, 18, 0.32)';
  ctx.beginPath();
  ctx.ellipse(14, 14, 34, 15, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 24, 14, 0.2)';
  ctx.beginPath();
  ctx.ellipse(2, 9, 16, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Flared roots & textured bark trunk
  ctx.fillStyle = palette.trunkBase;
  ctx.strokeStyle = palette.trunkOutline;
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 10);
  ctx.quadraticCurveTo(-7, 2, -6.5, -24);
  ctx.lineTo(6.5, -24);
  ctx.quadraticCurveTo(7, 2, 12, 10);
  ctx.quadraticCurveTo(5, 7, 1.5, 11);
  ctx.quadraticCurveTo(-4, 7, -11, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bark highlight side (sunlit left) & vertical grain lines
  ctx.fillStyle = palette.trunkHighlight;
  ctx.beginPath();
  ctx.moveTo(-6, 7);
  ctx.quadraticCurveTo(-4, -8, -4.5, -22);
  ctx.lineTo(-0.5, -22);
  ctx.quadraticCurveTo(-1, -6, -1.5, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 26, 14, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(2.5, -18);
  ctx.quadraticCurveTo(3.5, -6, 4.5, 5);
  ctx.stroke();

  // 3. Layered Anime Foliage Canopy (with gentle wind sway)
  ctx.translate(sway, 0);

  // Under-shadow foliage ring
  const blobs = [
    [-21, -34, 19],
    [20, -33, 18.5],
    [-12, -23, 16],
    [13, -24, 15.5],
    [0, -49, 23],
    [-14, -44, 17],
    [15, -43, 16.5],
  ] as const;

  ctx.fillStyle = palette.shadowLeaf;
  ctx.strokeStyle = '#1e351c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (const [bx, by, br] of blobs) {
    ctx.moveTo(bx + br, by);
    ctx.arc(bx, by, br, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Re-fill interior cleanly to merge outlines into crisp anime silhouette
  ctx.fillStyle = palette.shadowLeaf;
  for (const [bx, by, br] of blobs) {
    ctx.beginPath();
    ctx.arc(bx, by, br - 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mid-tone leafy masses
  const midBlobs = [
    [-18, -37, 15],
    [17, -36, 14.5],
    [-8, -28, 13],
    [10, -29, 12],
    [0, -52, 19.5],
    [-11, -46, 14],
    [11, -45, 13],
  ] as const;
  ctx.fillStyle = palette.midLeaf;
  for (const [bx, by, br] of midBlobs) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit crown clusters (top-left light direction)
  const sunBlobs = [
    [-14, -47, 11.5],
    [-2, -56, 13.5],
    [9, -49, 9.5],
    [-17, -38, 8.5],
  ] as const;
  ctx.fillStyle = palette.sunLeaf;
  for (const [bx, by, br] of sunBlobs) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp Ghibli-style rim highlight arcs on topmost leaves
  ctx.fillStyle = palette.leafHighlight;
  ctx.beginPath();
  ctx.ellipse(-6, -61, 8.5, 4.2, -0.32, 0, Math.PI * 2);
  ctx.ellipse(-16, -49, 5.5, 2.8, -0.4, 0, Math.PI * 2);
  ctx.ellipse(5, -53, 4.6, 2.3, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Tiny sunlit blossom / dew specks for handcrafted life
  if (palette.blossom && h1 > 0.25) {
    ctx.fillStyle = palette.blossom;
    for (let i = 0; i < 5; i++) {
      const a = hash2d(seed, i * 4.2) * Math.PI * 2;
      const dist = 6 + hash2d(seed, i * 7.9) * 18;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * dist - 2, -41 + Math.sin(a) * dist * 0.65, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws a soft multi-layered Anime bush with dappled highlights & optional wildflowers.
 */
export function drawAnimeBush25D(
  ctx: CanvasRenderingContext2D,
  scale = 1,
  palette: Tree25DPalette = CITADEL_TREE_PALETTE,
  seed = 1,
  flowers = true
): void {
  ctx.save();
  ctx.scale(scale, scale);

  // Soft cast shadow
  ctx.fillStyle = 'rgba(24, 28, 16, 0.3)';
  ctx.beginPath();
  ctx.ellipse(5, 8, 22, 9.5, 0.1, 0, Math.PI * 2);
  ctx.fill();

  const lobes = [
    [-11, -3, 12.5],
    [11, -2, 12],
    [0, -10, 14],
  ] as const;

  ctx.fillStyle = palette.shadowLeaf;
  ctx.strokeStyle = '#1e351c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const [lx, ly, lr] of lobes) {
    ctx.moveTo(lx + lr, ly);
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.shadowLeaf;
  for (const [lx, ly, lr] of lobes) {
    ctx.beginPath();
    ctx.arc(lx, ly, lr - 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = palette.midLeaf;
  ctx.beginPath();
  ctx.arc(-9, -6, 9.5, 0, Math.PI * 2);
  ctx.arc(9, -5, 8.8, 0, Math.PI * 2);
  ctx.arc(-1, -12, 10.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.sunLeaf;
  ctx.beginPath();
  ctx.arc(-4, -14, 6.2, 0, Math.PI * 2);
  ctx.arc(6, -10, 4.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.leafHighlight;
  ctx.beginPath();
  ctx.ellipse(-5, -17, 4.2, 2.0, -0.35, 0, Math.PI * 2);
  ctx.fill();

  if (flowers && hash2d(seed, 5.5) > 0.35) {
    const fCol = hash2d(seed, 8.8) > 0.5 ? '#fde047' : '#fef2f2';
    ctx.fillStyle = fCol;
    for (const [fx, fy] of [
      [-10, -8],
      [3, -12],
      [11, -3],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws a faceted volcanic basalt ore boulder with glowing amber veins and directional shading.
 */
export function drawAnimeOreRock25D(
  ctx: CanvasRenderingContext2D,
  scale = 1,
  glowColor = '#f59e0b',
  seed = 1
): void {
  ctx.save();
  ctx.scale(scale, scale);

  // Cast shadow
  ctx.fillStyle = 'rgba(12, 10, 12, 0.45)';
  ctx.beginPath();
  ctx.ellipse(7, 11, 28, 12.5, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Main rocky silhouette
  ctx.fillStyle = '#3f3a40';
  ctx.strokeStyle = '#18141a';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-25, 8);
  ctx.lineTo(-22, -14);
  ctx.lineTo(-7, -30);
  ctx.lineTo(14, -26);
  ctx.lineTo(26, -6);
  ctx.lineTo(24, 10);
  ctx.lineTo(5, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lit top-left facet
  ctx.fillStyle = '#625a63';
  ctx.beginPath();
  ctx.moveTo(-22, -14);
  ctx.lineTo(-7, -30);
  ctx.lineTo(8, -14);
  ctx.lineTo(-8, -2);
  ctx.closePath();
  ctx.fill();

  // Darker right-lower facet
  ctx.fillStyle = '#2a252c';
  ctx.beginPath();
  ctx.moveTo(8, -14);
  ctx.lineTo(14, -26);
  ctx.lineTo(26, -6);
  ctx.lineTo(24, 10);
  ctx.lineTo(5, 16);
  ctx.lineTo(-2, 0);
  ctx.closePath();
  ctx.fill();

  // Glowing mineral veins with soft halo
  ctx.save();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 6;
  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.moveTo(-11, -15);
  ctx.lineTo(-3, -21);
  ctx.lineTo(2, -10);
  ctx.lineTo(-7, -6);
  ctx.closePath();
  ctx.fill();
  if (hash2d(seed, 4.2) > 0.25) {
    ctx.beginPath();
    ctx.moveTo(8, -7);
    ctx.lineTo(17, -11);
    ctx.lineTo(15, 1);
    ctx.lineTo(7, 3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Specular rim stroke along upper left ridge
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-20, -13);
  ctx.lineTo(-7, -28);
  ctx.lineTo(12, -24);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a soft feathered stone-to-grass border transition using rounded overlapping puffs
 * so stone walkways blend naturally into surrounding turf without hard rectangular edges.
 */
export function drawSoftBorderMossPuffs(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  spacing = 34,
  seed = 1
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 10) return;
  const nx = -dy / len;
  const ny = dx / len;
  const count = Math.floor(len / spacing);
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i <= count; i++) {
    const t = i / Math.max(1, count);
    const n = hash2d(seed, i * 3.7);
    if (n < 0.25) continue;
    const px = x1 + dx * t + nx * (n - 0.5) * 6;
    const py = y1 + dy * t + ny * (n - 0.5) * 6;
    const r = 4.5 + n * 6.5;
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.58, Math.atan2(dy, dx), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
