import type {
  BoneMaterialType,
  BoneMaterials,
  EquipSlotKey,
  EquipmentItem,
  ForgeResources,
  GemType,
  SkillRarity,
} from './types.ts';

export interface GemDefinition {
  id: GemType;
  name: string;
  shortDesc: string;
  primaryColor: string;
  glowColor: string;
  facetColor: string;
  bonusHp?: number;
  bonusMp?: number;
  bonusAtk?: number;
  bonusInt?: number;
  bonusDef?: number;
  bonusSpd?: number;
  bonusCritPct?: number;
}

export const GEM_ORDER: GemType[] = [
  'ruby',
  'sapphire',
  'topaz',
  'amethyst',
  'emerald',
  'diamond',
];

export const GEM_DEFS: Record<GemType, GemDefinition> = {
  ruby: {
    id: 'ruby',
    name: 'Hồng Ngọc',
    shortDesc: '+30 ATK · +1.5% Chí mạng',
    primaryColor: '#dc2626',
    glowColor: 'rgba(239, 68, 68, 0.55)',
    facetColor: '#fca5a5',
    bonusAtk: 30,
    bonusCritPct: 1.5,
  },
  sapphire: {
    id: 'sapphire',
    name: 'Lam Ngọc',
    shortDesc: '+80 MP · +22 INT',
    primaryColor: '#2563eb',
    glowColor: 'rgba(59, 130, 246, 0.55)',
    facetColor: '#93c5fd',
    bonusMp: 80,
    bonusInt: 22,
  },
  topaz: {
    id: 'topaz',
    name: 'Hoàng Ngọc',
    shortDesc: '+15 ATK · +2.5% Chí mạng',
    primaryColor: '#d97706',
    glowColor: 'rgba(245, 158, 11, 0.55)',
    facetColor: '#fde68a',
    bonusAtk: 15,
    bonusCritPct: 2.5,
  },
  amethyst: {
    id: 'amethyst',
    name: 'Tử Ngọc',
    shortDesc: '+30 INT · +18 DEF',
    primaryColor: '#7c3aed',
    glowColor: 'rgba(139, 92, 246, 0.55)',
    facetColor: '#ddd6fe',
    bonusInt: 30,
    bonusDef: 18,
  },
  emerald: {
    id: 'emerald',
    name: 'Lục Bảo',
    shortDesc: '+260 HP · +40 DEF',
    primaryColor: '#059669',
    glowColor: 'rgba(16, 185, 129, 0.55)',
    facetColor: '#6ee7b7',
    bonusHp: 260,
    bonusDef: 40,
  },
  diamond: {
    id: 'diamond',
    name: 'Băng Tinh',
    shortDesc: '+24 SPD · +20 ATK · +1.0% Chí mạng',
    primaryColor: '#0284c7',
    glowColor: 'rgba(56, 189, 248, 0.6)',
    facetColor: '#e0f2fe',
    bonusSpd: 24,
    bonusAtk: 20,
    bonusCritPct: 1.0,
  },
};

export function createInitialForgeResources(): ForgeResources {
  return {
    gold: 1_250_000,
    enhanceStones: 120,
    ironIngots: 80,
    craftScrolls: 25,
    gems: {
      ruby: 12,
      sapphire: 12,
      topaz: 12,
      amethyst: 8,
      emerald: 8,
      diamond: 8,
    },
  };
}

export interface BoneTierMeta {
  id: BoneMaterialType;
  tier: 1 | 2 | 3 | 4;
  mult: number;
  shortName: string;
  label: string;
  tierDesc: string;
  color: string;
  edgeColor: string;
  darkColor: string;
  borderColor: string;
  bgColor: string;
  glowCss: string;
}

export const BONE_TIER_ORDER: BoneMaterialType[] = ['white', 'blue', 'gold', 'red'];

export const BONE_TIER_META: Record<BoneMaterialType, BoneTierMeta> = {
  white: {
    id: 'white',
    tier: 1,
    mult: 1.0,
    shortName: 'Trắng',
    label: 'Xương Trắng',
    tierDesc: 'Bậc 1 · Cơ bản (1.0×)',
    color: '#f1f5f9',
    edgeColor: '#ffffff',
    darkColor: '#64748b',
    borderColor: 'rgba(226, 232, 240, 0.5)',
    bgColor: 'rgba(241, 245, 249, 0.1)',
    glowCss: '0 0 10px rgba(241, 245, 249, 0.22)',
  },
  blue: {
    id: 'blue',
    tier: 2,
    mult: 1.65,
    shortName: 'Xanh',
    label: 'Xương Xanh',
    tierDesc: 'Bậc 2 · Khá (1.65×)',
    color: '#60a5fa',
    edgeColor: '#bfdbfe',
    darkColor: '#1d4ed8',
    borderColor: 'rgba(96, 165, 250, 0.58)',
    bgColor: 'rgba(59, 130, 246, 0.14)',
    glowCss: '0 0 12px rgba(96, 165, 250, 0.32)',
  },
  gold: {
    id: 'gold',
    tier: 3,
    mult: 2.45,
    shortName: 'Vàng',
    label: 'Xương Vàng',
    tierDesc: 'Bậc 3 · Mạnh (2.45×)',
    color: '#facc15',
    edgeColor: '#fef08a',
    darkColor: '#b45309',
    borderColor: 'rgba(250, 204, 21, 0.65)',
    bgColor: 'rgba(234, 179, 8, 0.15)',
    glowCss: '0 0 14px rgba(250, 204, 21, 0.38)',
  },
  red: {
    id: 'red',
    tier: 4,
    mult: 3.5,
    shortName: 'Đỏ',
    label: 'Xương Đỏ',
    tierDesc: 'Bậc 4 · Cực mạnh (3.5×)',
    color: '#ef4444',
    edgeColor: '#fecaca',
    darkColor: '#7f1d1d',
    borderColor: 'rgba(239, 68, 68, 0.88)',
    bgColor: 'rgba(239, 68, 68, 0.2)',
    glowCss: '0 0 18px rgba(239, 68, 68, 0.62)',
  },
};

export const BONE_TIER_RANK: Record<BoneMaterialType, number> = {
  white: 1,
  blue: 2,
  gold: 3,
  red: 4,
};

export const RARITY_TO_BONE_TIER: Record<SkillRarity, BoneMaterialType> = {
  common: 'white',
  rare: 'blue',
  epic: 'gold',
  mythic: 'red',
};

export function canInscribeSkillInBook(
  bookTier: BoneMaterialType,
  skillRarity: SkillRarity
): boolean {
  return BONE_TIER_RANK[RARITY_TO_BONE_TIER[skillRarity]] <= BONE_TIER_RANK[bookTier];
}

export function getBookAllowedRarityLabel(bookTier: BoneMaterialType): string {
  switch (bookTier) {
    case 'white':
      return 'Chỉ kỹ năng Trắng (Thường)';
    case 'blue':
      return 'Kỹ năng Xanh & Trắng';
    case 'gold':
      return 'Kỹ năng Vàng, Xanh & Trắng';
    case 'red':
      return 'Mọi phẩm chất (Đỏ, Vàng, Xanh, Trắng)';
  }
}

export function isTwoHandedItem(item: EquipmentItem | null | undefined): boolean {
  return item?.handedness === '2h';
}

export function isHeavyShieldItem(item: EquipmentItem | null | undefined): boolean {
  return item?.weaponKind === 'heavy_shield' || item?.visualId === 'bone_heavy_shield';
}

export function isSmallShieldItem(item: EquipmentItem | null | undefined): boolean {
  return item?.weaponKind === 'small_shield' || item?.visualId === 'bone_shield';
}

export function isSpellbookItem(item: EquipmentItem | null | undefined): boolean {
  return item?.weaponKind === 'spellbook' || item?.visualId === 'bone_spellbook';
}

export interface BoneCraftRecipe {
  id:
    | 'bone_sword'
    | 'bone_long_sword'
    | 'bone_great_sword'
    | 'bone_greataxe'
    | 'bone_spear'
    | 'bone_bow'
    | 'bone_staff'
    | 'bone_shield'
    | 'bone_heavy_shield'
    | 'bone_spellbook';
  baseName: string;
  shapeLabel: string;
  desc: string;
  indices: number[];
  previewIndices5x5: number[];
  patternCoords: [number, number][];
  slot: EquipSlotKey;
  handedness: '1h' | '2h';
  weaponKind: NonNullable<EquipmentItem['weaponKind']>;
  icon: EquipmentItem['icon'];
  visualId: string;
  baseHp?: number;
  baseMp?: number;
  baseAtk?: number;
  baseInt?: number;
  baseDef?: number;
  baseSpd?: number;
}

export const BONE_CRAFT_RECIPES: BoneCraftRecipe[] = [
  {
    id: 'bone_sword',
    baseName: 'Kiếm Ngắn',
    shapeLabel: '3 Xương xếp dọc (1 tay)',
    desc: 'Vũ khí 1 tay linh hoạt, kết hợp được Khiên hoặc Sách phép.',
    indices: [1, 4, 7],
    previewIndices5x5: [7, 12, 17],
    patternCoords: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
    slot: 'rightHand',
    handedness: '1h',
    weaponKind: 'short_sword',
    icon: 'sword',
    visualId: 'bone_sword',
    baseAtk: 16,
    baseSpd: 12,
  },
  {
    id: 'bone_long_sword',
    baseName: 'Kiếm Dài',
    shapeLabel: 'Chữ T ngược 6 Xương (2 tay)',
    desc: 'Vũ khí cận chiến 2 tay, tầm chém rộng và sát thương ATK cao.',
    indices: [1, 4, 6, 7, 8],
    previewIndices5x5: [2, 7, 12, 16, 17, 18],
    patternCoords: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 0],
      [3, 1],
      [3, 2],
    ],
    slot: 'rightHand',
    handedness: '2h',
    weaponKind: 'long_sword',
    icon: 'long_sword',
    visualId: 'bone_long_sword',
    baseAtk: 34,
    baseSpd: -4,
  },
  {
    id: 'bone_great_sword',
    baseName: 'Trường Kiếm',
    shapeLabel: 'Hình thanh kiếm 5 hàng 7 Xương (2 tay)',
    desc: 'Vũ khí 2 tay hạng nặng, tầm quét rất rộng và ATK cực lớn.',
    indices: [1, 4, 6, 7, 8],
    previewIndices5x5: [2, 7, 12, 16, 17, 18, 22],
    patternCoords: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 0],
      [3, 1],
      [3, 2],
      [4, 1],
    ],
    slot: 'rightHand',
    handedness: '2h',
    weaponKind: 'great_sword',
    icon: 'great_sword',
    visualId: 'bone_great_sword',
    baseAtk: 46,
    baseSpd: -12,
  },
  {
    id: 'bone_greataxe',
    baseName: 'Đại Đao Xương',
    shapeLabel: 'Hình chữ T 5 Xương (2 tay)',
    desc: 'Cận chiến 2 tay lực bổ mạnh, giảm nhẹ tốc độ di chuyển.',
    indices: [0, 1, 2, 4, 7],
    previewIndices5x5: [6, 7, 8, 12, 17],
    patternCoords: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 1],
      [2, 1],
    ],
    slot: 'rightHand',
    handedness: '2h',
    weaponKind: 'greataxe',
    icon: 'axe',
    visualId: 'bone_greataxe',
    baseAtk: 38,
    baseSpd: -10,
  },
  {
    id: 'bone_spear',
    baseName: 'Thương Xương',
    shapeLabel: '5 Xương xếp dọc thẳng (2 tay)',
    desc: 'Vũ khí 2 tay tầm chọc xa về phía trước, xuyên mục tiêu.',
    indices: [1, 4, 7],
    previewIndices5x5: [2, 7, 12, 17, 22],
    patternCoords: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ],
    slot: 'rightHand',
    handedness: '2h',
    weaponKind: 'spear',
    icon: 'spear',
    visualId: 'bone_spear',
    baseAtk: 32,
    baseSpd: 6,
  },
  {
    id: 'bone_bow',
    baseName: 'Cung Xương',
    shapeLabel: 'Hình cánh cung 5 Xương (2 tay)',
    desc: 'Vũ khí tầm xa 2 tay, bắn tên chuẩn xác từ khoảng cách xa.',
    indices: [2, 4, 6, 8],
    previewIndices5x5: [3, 7, 11, 17, 23],
    patternCoords: [
      [0, 2],
      [1, 1],
      [2, 0],
      [3, 1],
      [4, 2],
    ],
    slot: 'rightHand',
    handedness: '2h',
    weaponKind: 'bow',
    icon: 'bow',
    visualId: 'bone_bow',
    baseAtk: 28,
    baseSpd: 14,
  },
  {
    id: 'bone_staff',
    baseName: 'Trượng Phép',
    shapeLabel: 'Hình chữ Y 4 Xương (1 tay)',
    desc: 'Vũ khí 1 tay, biến đòn đánh thường thành cầu phép theo INT.',
    indices: [0, 2, 4, 7],
    previewIndices5x5: [6, 8, 12, 17],
    patternCoords: [
      [0, 0],
      [0, 2],
      [1, 1],
      [2, 1],
    ],
    slot: 'rightHand',
    handedness: '1h',
    weaponKind: 'staff',
    icon: 'staff',
    visualId: 'bone_staff',
    baseInt: 24,
    baseMp: 55,
  },
  {
    id: 'bone_shield',
    baseName: 'Khiên Nhỏ',
    shapeLabel: '2 cột dọc cách 1 ô 6 Xương (1 tay)',
    desc: 'Mang ở tay phụ, tăng DEF & HP mà không làm chậm nhân vật.',
    indices: [0, 3, 6, 2, 5, 8],
    previewIndices5x5: [6, 11, 16, 8, 13, 18],
    patternCoords: [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 2],
      [1, 2],
      [2, 2],
    ],
    slot: 'leftHand',
    handedness: '1h',
    weaponKind: 'small_shield',
    icon: 'shield',
    visualId: 'bone_shield',
    baseDef: 36,
    baseHp: 220,
  },
  {
    id: 'bone_heavy_shield',
    baseName: 'Khiên To',
    shapeLabel: 'Khối vuông đặc 3×3 9 Xương (1 tay)',
    desc: 'Che chắn trước mặt, DEF cực cao. Phạt -25% SPD, -25% TĐ, -30% ATK (INT giữ nguyên).',
    indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    previewIndices5x5: [6, 7, 8, 11, 12, 13, 16, 17, 18],
    patternCoords: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
    slot: 'leftHand',
    handedness: '1h',
    weaponKind: 'heavy_shield',
    icon: 'heavy_shield',
    visualId: 'bone_heavy_shield',
    baseDef: 98,
    baseHp: 520,
  },
  {
    id: 'bone_spellbook',
    baseName: 'Sách Phép',
    shapeLabel: 'Khối chữ nhật 3×2 6 Xương (1 tay)',
    desc: 'Tay phụ khảm tối đa 2 kỹ năng (mở phím 4 & 5) theo phẩm chất Xương.',
    indices: [0, 1, 3, 4, 6, 7],
    previewIndices5x5: [6, 7, 11, 12, 16, 17],
    patternCoords: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
      [2, 0],
      [2, 1],
    ],
    slot: 'leftHand',
    handedness: '1h',
    weaponKind: 'spellbook',
    icon: 'book',
    visualId: 'bone_spellbook',
    baseInt: 20,
    baseMp: 70,
  },
];

export interface BoneCraftPreview {
  recipe: BoneCraftRecipe;
  name: string;
  rarity: SkillRarity;
  dominantBone: BoneMaterialType;
  allSameColor: boolean;
  redGlow: boolean;
  avgTier: number;
  avgMult: number;
  boneColors: BoneMaterialType[];
  primaryColor: string;
  accentColor: string;
  consumedCounts: BoneMaterials;
  bonusHp?: number;
  bonusMp?: number;
  bonusAtk?: number;
  bonusInt?: number;
  bonusDef?: number;
  bonusSpd?: number;
  statLabel: string;
}

function formatSignedStat(val: number, label: string): string {
  return `${val > 0 ? `+${val}` : val} ${label}`;
}

export function matchBoneCraftingGrid(
  grid: (BoneMaterialType | null)[]
): BoneCraftPreview | null {
  const size = grid.length === 25 ? 5 : grid.length === 9 ? 3 : 0;
  if (size === 0) return null;

  const filled: { r: number; c: number; bone: BoneMaterialType }[] = [];
  for (let i = 0; i < grid.length; i++) {
    const bone = grid[i];
    if (bone !== null) {
      filled.push({ r: Math.floor(i / size), c: i % size, bone });
    }
  }
  if (filled.length === 0) return null;

  let minR = size;
  let minC = size;
  for (const f of filled) {
    if (f.r < minR) minR = f.r;
    if (f.c < minC) minC = f.c;
  }

  const normalizedMap = new Map<string, BoneMaterialType>();
  for (const f of filled) {
    normalizedMap.set(`${f.r - minR},${f.c - minC}`, f.bone);
  }

  for (const recipe of BONE_CRAFT_RECIPES) {
    if (filled.length !== recipe.patternCoords.length) continue;

    const boneColors: BoneMaterialType[] = [];
    let matches = true;
    for (const [dr, dc] of recipe.patternCoords) {
      const b = normalizedMap.get(`${dr},${dc}`);
      if (!b) {
        matches = false;
        break;
      }
      boneColors.push(b);
    }
    if (!matches) continue;

    const count = boneColors.length;
    const consumedCounts: BoneMaterials = { white: 0, blue: 0, gold: 0, red: 0 };
    let sumMult = 0;
    let sumTier = 0;

    for (const b of boneColors) {
      consumedCounts[b] += 1;
      sumMult += BONE_TIER_META[b].mult;
      sumTier += BONE_TIER_META[b].tier;
    }

    const avgMult = sumMult / count;
    const avgTier = sumTier / count;
    const first = boneColors[0];
    const allSameColor = boneColors.every((b) => b === first);
    const redGlow = (allSameColor && first === 'red') || avgTier >= 3.45;

    const dominantBone: BoneMaterialType = redGlow
      ? 'red'
      : avgTier >= 2.45
      ? 'gold'
      : avgTier >= 1.55
      ? 'blue'
      : 'white';

    const rarity: SkillRarity = redGlow
      ? 'mythic'
      : avgTier >= 2.45
      ? 'epic'
      : avgTier >= 1.55
      ? 'rare'
      : 'common';

    const name = allSameColor
      ? `${recipe.baseName} ${BONE_TIER_META[first].shortName}`
      : `${recipe.baseName} Đa Sắc`;

    const bonusHp = recipe.baseHp ? Math.round(recipe.baseHp * avgMult) : undefined;
    const bonusMp = recipe.baseMp ? Math.round(recipe.baseMp * avgMult) : undefined;
    const bonusAtk = recipe.baseAtk ? Math.round(recipe.baseAtk * avgMult) : undefined;
    const bonusInt = recipe.baseInt ? Math.round(recipe.baseInt * avgMult) : undefined;
    const bonusDef = recipe.baseDef ? Math.round(recipe.baseDef * avgMult) : undefined;
    const bonusSpd = recipe.baseSpd
      ? recipe.baseSpd > 0
        ? Math.round(recipe.baseSpd * avgMult)
        : -Math.round(Math.abs(recipe.baseSpd) + (avgTier - 1) * 2)
      : undefined;

    const parts: string[] = [];
    if (bonusHp) parts.push(formatSignedStat(bonusHp, 'HP'));
    if (bonusMp) parts.push(formatSignedStat(bonusMp, 'MP'));
    if (bonusAtk) parts.push(formatSignedStat(bonusAtk, 'ATK'));
    if (bonusInt) parts.push(formatSignedStat(bonusInt, 'INT'));
    if (bonusDef) parts.push(formatSignedStat(bonusDef, 'DEF'));
    if (bonusSpd) parts.push(formatSignedStat(bonusSpd, 'SPD'));

    return {
      recipe,
      name,
      rarity,
      dominantBone,
      allSameColor,
      redGlow,
      avgTier,
      avgMult,
      boneColors,
      primaryColor: BONE_TIER_META[first].color,
      accentColor: BONE_TIER_META[dominantBone].color,
      consumedCounts,
      bonusHp,
      bonusMp,
      bonusAtk,
      bonusInt,
      bonusDef,
      bonusSpd,
      statLabel: parts.join(' · ') || 'Cơ bản',
    };
  }

  return null;
}

export const MAX_ENHANCE_LEVEL = 15;

export function getEnhanceCost(level: number): { gold: number; stones: number } {
  const next = Math.max(1, level + 1);
  return {
    gold: 10_000 + next * 5_000,
    stones: 2 + Math.floor(next * 0.9),
  };
}

export function getEnhanceSuccessRate(level: number): number {
  if (level < 3) return 100;
  if (level < 5) return 90;
  if (level < 7) return 80;
  if (level < 9) return 70;
  if (level < 11) return 60;
  return 45;
}

export function getItemSocketSlots(item: EquipmentItem): (GemType | null)[] {
  const raw = item.socketedGems ?? [null, null, null];
  return [raw[0] ?? null, raw[1] ?? null, raw[2] ?? null];
}

export function getItemEnhancedStatMultiplier(level: number): number {
  return 1 + Math.max(0, level) * 0.1;
}

export function computeItemTotalBonuses(
  item: EquipmentItem,
  overrideEnhanceLevel?: number
): {
  hp: number;
  mp: number;
  atk: number;
  int: number;
  def: number;
  spd: number;
  critPct: number;
  atkSpdPct: number;
} {
  const lvl = overrideEnhanceLevel ?? item.enhanceLevel ?? 0;
  const mult = getItemEnhancedStatMultiplier(lvl);

  let hp = item.bonusHp ? Math.round(item.bonusHp * mult) : 0;
  let mp = item.bonusMp ? Math.round(item.bonusMp * mult) : 0;
  let atk = item.bonusAtk ? Math.round(item.bonusAtk * mult) : 0;
  let int = item.bonusInt ? Math.round(item.bonusInt * mult) : 0;
  let def = item.bonusDef ? Math.round(item.bonusDef * mult) : 0;
  let spd = item.bonusSpd
    ? item.bonusSpd > 0
      ? Math.round(item.bonusSpd * mult)
      : item.bonusSpd
    : 0;

  let critPct = lvl * 0.5;
  let atkSpdPct = Math.floor(lvl / 2) * 1.5;

  const sockets = getItemSocketSlots(item);
  for (const gemId of sockets) {
    if (!gemId) continue;
    const g = GEM_DEFS[gemId];
    if (!g) continue;
    if (g.bonusHp) hp += g.bonusHp;
    if (g.bonusMp) mp += g.bonusMp;
    if (g.bonusAtk) atk += g.bonusAtk;
    if (g.bonusInt) int += g.bonusInt;
    if (g.bonusDef) def += g.bonusDef;
    if (g.bonusSpd) spd += g.bonusSpd;
    if (g.bonusCritPct) critPct += g.bonusCritPct;
  }

  return { hp, mp, atk, int, def, spd, critPct, atkSpdPct };
}

export function formatItemStatLabel(item: EquipmentItem): string {
  const b = computeItemTotalBonuses(item);
  const parts: string[] = [];
  if (b.hp) parts.push(formatSignedStat(b.hp, 'HP'));
  if (b.mp) parts.push(formatSignedStat(b.mp, 'MP'));
  if (b.atk) parts.push(formatSignedStat(b.atk, 'ATK'));
  if (b.int) parts.push(formatSignedStat(b.int, 'INT'));
  if (b.def) parts.push(formatSignedStat(b.def, 'DEF'));
  if (b.spd) parts.push(formatSignedStat(b.spd, 'SPD'));
  return parts.join(' · ') || 'Cơ bản';
}

export function formatGold(n: number): string {
  return n.toLocaleString('en-US');
}
