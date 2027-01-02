import type {
  CharacterAppearance,
  CharacterGender,
  EquipSlotKey,
  EquipmentItem,
  HeroPose,
  NpcAccessoryId,
  NpcBeardStyleId,
  NpcBodyBuildId,
  NpcFaceStyleId,
  NpcHairStyleId,
  NpcHatStyleId,
  NpcHeldItemId,
  OutfitStyleId,
  PlayerState,
  PlayerStatsBreakdown,
  SkillRarity,
} from './types.ts';
import {
  DEFAULT_APPEARANCE_FEMALE,
  DEFAULT_APPEARANCE_MALE,
} from './types.ts';
import { rollRarity } from './skills.ts';
import {
  BONE_TIER_META,
  computeItemTotalBonuses,
  isHeavyShieldItem,
  isSmallShieldItem,
  isSpellbookItem,
} from './forge.ts';

export const EQUIP_SLOT_LABELS: Record<EquipSlotKey, string> = {
  leftHand: 'Tay trái',
  rightHand: 'Tay phải',
  armor: 'Áo giáp',
  helmet: 'Mũ giáp',
  cape: 'Áo choàng',
  ring: 'Nhẫn',
};

export const ANGEL_SWORD_VISUAL_ID = 'angel_sword';
export const ANGEL_SWORD_NAME = 'Thánh Kiếm Thiên Thần';

export function createAngelSwordItem(): EquipmentItem {
  return {
    uid: 'eq_angel_sword_holy',
    slot: 'rightHand',
    handedness: '1h',
    weaponKind: 'long_sword',
    name: ANGEL_SWORD_NAME,
    rarity: 'mythic',
    statLabel: '+99999 ATK · Kiếm Khí Xuyên Map · Cánh Dịch Chuyển (1s)',
    icon: 'sword',
    visualId: ANGEL_SWORD_VISUAL_ID,
    primaryColor: '#fef08a',
    accentColor: '#38bdf8',
    bonusAtk: 99999,
  };
}

export const STARTER_TEST_BAG: EquipmentItem[] = [
  {
    uid: 'eq_start_weapon_crimson',
    slot: 'rightHand',
    handedness: '1h',
    weaponKind: 'short_sword',
    name: 'Hắc Kiếm Đỏ',
    rarity: 'epic',
    statLabel: '+24 ATK · +10 INT',
    icon: 'sword',
    visualId: 'crimson_blade',
    primaryColor: '#1e1b2e',
    accentColor: '#f43f5e',
    bonusAtk: 24,
    bonusInt: 10,
  },
  {
    uid: 'eq_start_weapon_frost',
    slot: 'rightHand',
    handedness: '1h',
    weaponKind: 'short_sword',
    name: 'Thanh Kiếm Băng Hàn',
    rarity: 'rare',
    statLabel: '+16 ATK · +18 INT',
    icon: 'sword',
    visualId: 'frost_blade',
    primaryColor: '#0f172a',
    accentColor: '#38bdf8',
    bonusAtk: 16,
    bonusInt: 18,
  },
  {
    uid: 'eq_start_armor_knight',
    slot: 'armor',
    name: 'Giáp Sắt Nghĩa Địa',
    rarity: 'rare',
    statLabel: '+280 HP · +45 DEF',
    icon: 'armor',
    visualId: 'iron_plate',
    primaryColor: '#475569',
    accentColor: '#94a3b8',
    bonusHp: 280,
    bonusDef: 45,
  },
  {
    uid: 'eq_start_armor_crimson',
    slot: 'armor',
    name: 'Chiến Giáp Huyết Ảnh',
    rarity: 'epic',
    statLabel: '+420 HP · +65 DEF · +12 ATK',
    icon: 'armor',
    visualId: 'crimson_plate',
    primaryColor: '#3b1021',
    accentColor: '#fb7185',
    bonusHp: 420,
    bonusDef: 65,
    bonusAtk: 12,
  },
  {
    uid: 'eq_start_helmet_iron',
    slot: 'helmet',
    name: 'Mũ Giáp Chiến Sĩ',
    rarity: 'rare',
    statLabel: '+180 HP · +35 DEF',
    icon: 'helmet',
    visualId: 'horned_iron',
    primaryColor: '#475569',
    accentColor: '#cbd5e1',
    bonusHp: 180,
    bonusDef: 35,
  },
  {
    uid: 'eq_start_helmet_hood',
    slot: 'helmet',
    name: 'Mũ Trùm Hắc Pháp',
    rarity: 'epic',
    statLabel: '+60 MP · +22 INT · +20 DEF',
    icon: 'helmet',
    visualId: 'shadow_hood',
    primaryColor: '#311042',
    accentColor: '#c084fc',
    bonusMp: 60,
    bonusInt: 22,
    bonusDef: 20,
  },
  {
    uid: 'eq_start_cape_blood',
    slot: 'cape',
    name: 'Áo Choàng Huyết',
    rarity: 'rare',
    statLabel: '+35 SPD · +10 ATK',
    icon: 'cape',
    visualId: 'crimson_cape',
    primaryColor: '#9f1239',
    accentColor: '#fb7185',
    bonusSpd: 35,
    bonusAtk: 10,
  },
  {
    uid: 'eq_start_ring_soul',
    slot: 'ring',
    name: 'Nhẫn Linh Hồn Tím',
    rarity: 'epic',
    statLabel: '+50 MP · +18 INT · +15 SPD',
    icon: 'ring',
    visualId: 'soul_ring',
    primaryColor: '#6b21a8',
    accentColor: '#e879f9',
    bonusMp: 50,
    bonusInt: 18,
    bonusSpd: 15,
  },
  {
    uid: 'eq_start_shield_small',
    slot: 'leftHand',
    handedness: '1h',
    weaponKind: 'small_shield',
    name: 'Khiên Nhỏ Trắng',
    rarity: 'common',
    statLabel: '+220 HP · +36 DEF',
    icon: 'shield',
    visualId: 'bone_shield',
    boneColors: ['white', 'white', 'white', 'white', 'white', 'white'],
    primaryColor: '#e2e8f0',
    accentColor: '#cbd5e1',
    bonusHp: 220,
    bonusDef: 36,
  },
  {
    uid: 'eq_start_book_blue',
    slot: 'leftHand',
    handedness: '1h',
    weaponKind: 'spellbook',
    bookTier: 'blue',
    inscribedSkills: [null, null],
    name: 'Sách Phép Xanh',
    rarity: 'rare',
    statLabel: '+115 MP · +33 INT',
    icon: 'book',
    visualId: 'bone_spellbook',
    boneColors: ['blue', 'blue', 'blue', 'blue', 'blue', 'blue'],
    primaryColor: '#60a5fa',
    accentColor: '#bfdbfe',
    bonusMp: 115,
    bonusInt: 33,
  },
];

interface EquipDropTemplate {
  slot: EquipSlotKey;
  handedness?: EquipmentItem['handedness'];
  weaponKind?: EquipmentItem['weaponKind'];
  name: string;
  icon: EquipmentItem['icon'];
  visualId: string;
  primaryColor: string;
  accentColor: string;
  baseHp?: number;
  baseMp?: number;
  baseAtk?: number;
  baseInt?: number;
  baseDef?: number;
  baseSpd?: number;
}

const EQUIP_DROP_POOL: EquipDropTemplate[] = [
  {
    slot: 'rightHand',
    handedness: '1h',
    weaponKind: 'short_sword',
    name: 'Kiếm Hài Cốt',
    icon: 'sword',
    visualId: 'bone_blade',
    primaryColor: '#cbd5e1',
    accentColor: '#a855f7',
    baseAtk: 18,
    baseInt: 8,
  },
  {
    slot: 'rightHand',
    handedness: '1h',
    weaponKind: 'short_sword',
    name: 'Huyết Nhận Tà Kiếm',
    icon: 'sword',
    visualId: 'crimson_blade',
    primaryColor: '#1f1224',
    accentColor: '#f43f5e',
    baseAtk: 24,
    baseInt: 12,
  },
  {
    slot: 'rightHand',
    handedness: '1h',
    weaponKind: 'staff',
    name: 'Trượng Kiếm Minh Hồn',
    icon: 'staff',
    visualId: 'bone_staff',
    primaryColor: '#1e1b4b',
    accentColor: '#c084fc',
    baseInt: 24,
    baseMp: 50,
  },
  {
    slot: 'leftHand',
    handedness: '1h',
    weaponKind: 'small_shield',
    name: 'Khiên Nhỏ Nghĩa Địa',
    icon: 'shield',
    visualId: 'bone_shield',
    primaryColor: '#64748b',
    accentColor: '#cbd5e1',
    baseHp: 220,
    baseDef: 38,
  },
  {
    slot: 'armor',
    name: 'Áo Giáp Xương Thép',
    icon: 'armor',
    visualId: 'iron_plate',
    primaryColor: '#3f4958',
    accentColor: '#cbd5e1',
    baseHp: 260,
    baseDef: 42,
  },
  {
    slot: 'armor',
    name: 'Chiến Giáp Ma Vương',
    icon: 'armor',
    visualId: 'crimson_plate',
    primaryColor: '#2e1027',
    accentColor: '#e879f9',
    baseHp: 380,
    baseDef: 58,
    baseInt: 10,
  },
  {
    slot: 'helmet',
    name: 'Mũ Sắt Phó Tướng',
    icon: 'helmet',
    visualId: 'horned_iron',
    primaryColor: '#475569',
    accentColor: '#f59e0b',
    baseHp: 170,
    baseDef: 36,
    baseAtk: 8,
  },
  {
    slot: 'helmet',
    name: 'Vương Miện Ma Hồn',
    icon: 'helmet',
    visualId: 'shadow_hood',
    primaryColor: '#2e1065',
    accentColor: '#e879f9',
    baseMp: 55,
    baseInt: 20,
    baseDef: 22,
  },
  {
    slot: 'cape',
    name: 'Áo Choàng Bóng Đêm',
    icon: 'cape',
    visualId: 'shadow_cape',
    primaryColor: '#1e1b4b',
    accentColor: '#818cf8',
    baseSpd: 32,
    baseInt: 12,
  },
  {
    slot: 'cape',
    name: 'Áo Choàng Huyết Nguyệt',
    icon: 'cape',
    visualId: 'crimson_cape',
    primaryColor: '#881337',
    accentColor: '#fb7185',
    baseSpd: 36,
    baseAtk: 14,
  },
  {
    slot: 'ring',
    name: 'Nhẫn Ma Lửa Tím',
    icon: 'ring',
    visualId: 'soul_ring',
    primaryColor: '#581c87',
    accentColor: '#e879f9',
    baseMp: 45,
    baseInt: 16,
    baseDef: 15,
  },
];

let equipUidCounter = 1;

export function generateRandomEquip(guaranteedMin?: SkillRarity): EquipmentItem {
  const tpl = EQUIP_DROP_POOL[Math.floor(Math.random() * EQUIP_DROP_POOL.length)];
  const rarity = rollRarity(guaranteedMin);
  const mult =
    rarity === 'mythic' ? 1.65 : rarity === 'epic' ? 1.38 : rarity === 'rare' ? 1.18 : 1.0;

  const scaleVal = (v?: number) => (v ? Math.round(v * mult) : undefined);
  const bonusHp = scaleVal(tpl.baseHp);
  const bonusMp = scaleVal(tpl.baseMp);
  const bonusAtk = scaleVal(tpl.baseAtk);
  const bonusInt = scaleVal(tpl.baseInt);
  const bonusDef = scaleVal(tpl.baseDef);
  const bonusSpd = scaleVal(tpl.baseSpd);

  const parts: string[] = [];
  if (bonusHp) parts.push(`+${bonusHp} HP`);
  if (bonusMp) parts.push(`+${bonusMp} MP`);
  if (bonusAtk) parts.push(`+${bonusAtk} ATK`);
  if (bonusInt) parts.push(`+${bonusInt} INT`);
  if (bonusDef) parts.push(`+${bonusDef} DEF`);
  if (bonusSpd) parts.push(`+${bonusSpd} SPD`);

  return {
    uid: `eq_drop_${Date.now().toString(36)}_${equipUidCounter++}`,
    slot: tpl.slot,
    handedness: tpl.handedness,
    weaponKind: tpl.weaponKind,
    name: tpl.name,
    rarity,
    statLabel: parts.join(' · '),
    icon: tpl.icon,
    visualId: tpl.visualId,
    primaryColor: tpl.primaryColor,
    accentColor: tpl.accentColor,
    bonusHp,
    bonusMp,
    bonusAtk,
    bonusInt,
    bonusDef,
    bonusSpd,
  };
}

export function computeEffectiveStats(
  p: PlayerState,
  equipped: Record<EquipSlotKey, EquipmentItem | null>
): PlayerStatsBreakdown {
  let maxHp = p.maxHp + p.allocatedStats.hp * 120;
  let maxMp = p.maxMp + p.allocatedStats.mp * 25;
  let atk = p.baseAtk + p.allocatedStats.atk * 6;
  let int = p.baseInt + p.allocatedStats.int * 6;
  let def = p.baseDef + p.allocatedStats.def * 18;
  let spd = p.baseSpd + p.allocatedStats.spd * 18;

  const list = Object.values(equipped);
  for (const item of list) {
    if (!item) continue;
    const bonus = computeItemTotalBonuses(item);
    maxHp += bonus.hp;
    maxMp += bonus.mp;
    atk += bonus.atk;
    int += bonus.int;
    def += bonus.def;
    spd += bonus.spd;
  }

  const heavyShield =
    isHeavyShieldItem(equipped.leftHand) || isHeavyShieldItem(equipped.rightHand);
  if (heavyShield) {
    atk = Math.max(1, Math.round(atk * 0.7));
    spd = Math.max(100, Math.round(spd * 0.75));
  }

  return {
    hp: Math.min(maxHp, Math.ceil(p.hp)),
    maxHp,
    mp: Math.min(maxMp, Math.ceil(p.mp)),
    maxMp,
    atk,
    int,
    def,
    spd: Math.max(100, spd),
  };
}

// ==================== UNIFIED ANIME CHIBI 2D V-LINE RIG (1:2.5) ====================
const INK_WARM = '#4a3228'; // Mực nâu đậm ấm cho da, tóc và trang phục vải
const INK_COOL = '#2f3848'; // Mực xám đậm cho giáp sắt, vũ khí và phụ kiện lạnh
const INK_HAIR_STROKE = '#3d2822'; // Mực nâu trầm cho viền tóc mềm mại

export function subscribeHeroSpritesLoaded(_cb: () => void): () => void {
  return () => {};
}

export interface DrawLayeredHeroOpts {
  ctx: CanvasRenderingContext2D;
  equipped: Record<EquipSlotKey, EquipmentItem | null>;
  pose: HeroPose;
  walkPhase: number;
  elapsed: number;
  attackProg: number;
  activeAttackStep: 0 | 1 | 2;
  castTimer: number;
  castColor: string;
  hitFlash?: number;
  isClone?: boolean;
  gender?: CharacterGender;
  appearance?: CharacterAppearance;
  npcHairStyle?: NpcHairStyleId;
  npcFaceStyle?: NpcFaceStyleId;
  beardStyle?: NpcBeardStyleId;
  hatStyle?: NpcHatStyleId;
  heldItem?: NpcHeldItemId;
  bodyBuild?: NpcBodyBuildId;
  accessory?: NpcAccessoryId;
  accessories?: NpcAccessoryId[];
  bald?: boolean;
  skinColor?: string;
  accentColor?: string;
  isNpc?: boolean;
  strictCustomAppearance?: boolean;
}

interface BodyMetrics {
  shoulderHalfW: number;
  waistHalfW: number;
  midHalfW: number;
  bellyBulge: number;
  legSpacing: number;
  legWidthScale: number;
  armOffsetX: number;
  armWidthScale: number;
  bodyScaleX: number;
  bodyScaleY: number;
  headOffsetXExtra: number;
  headOffsetYExtra: number;
  headScale: number;
}

function getBodyMetrics(build?: NpcBodyBuildId): BodyMetrics {
  switch (build) {
    case 'slim':
      return {
        shoulderHalfW: 7.2,
        waistHalfW: 6.8,
        midHalfW: 7.4,
        bellyBulge: 0.2,
        legSpacing: 4.0,
        legWidthScale: 0.85,
        armOffsetX: 8.1,
        armWidthScale: 0.86,
        bodyScaleX: 0.94,
        bodyScaleY: 1.03,
        headOffsetXExtra: 0,
        headOffsetYExtra: -1.5,
        headScale: 0.98,
      };
    case 'athletic':
      return {
        shoulderHalfW: 12.2,
        waistHalfW: 9.2,
        midHalfW: 10.6,
        bellyBulge: 0.6,
        legSpacing: 5.8,
        legWidthScale: 1.12,
        armOffsetX: 13.0,
        armWidthScale: 1.18,
        bodyScaleX: 1.04,
        bodyScaleY: 1.03,
        headOffsetXExtra: 0,
        headOffsetYExtra: -1.5,
        headScale: 1.0,
      };
    case 'chubby':
      return {
        shoulderHalfW: 11.4,
        waistHalfW: 12.2,
        midHalfW: 14.0,
        bellyBulge: 4.0,
        legSpacing: 6.3,
        legWidthScale: 1.18,
        armOffsetX: 12.8,
        armWidthScale: 1.15,
        bodyScaleX: 1.06,
        bodyScaleY: 0.99,
        headOffsetXExtra: 0,
        headOffsetYExtra: 0,
        headScale: 1.0,
      };
    case 'belly':
      return {
        shoulderHalfW: 10.8,
        waistHalfW: 13.2,
        midHalfW: 16.4,
        bellyBulge: 8.4,
        legSpacing: 6.6,
        legWidthScale: 1.16,
        armOffsetX: 13.2,
        armWidthScale: 1.12,
        bodyScaleX: 1.05,
        bodyScaleY: 0.99,
        headOffsetXExtra: 0,
        headOffsetYExtra: 0.5,
        headScale: 1.0,
      };
    case 'fat':
      return {
        shoulderHalfW: 13.6,
        waistHalfW: 15.0,
        midHalfW: 18.0,
        bellyBulge: 9.6,
        legSpacing: 7.4,
        legWidthScale: 1.32,
        armOffsetX: 15.4,
        armWidthScale: 1.28,
        bodyScaleX: 1.12,
        bodyScaleY: 0.98,
        headOffsetXExtra: 0,
        headOffsetYExtra: 1,
        headScale: 1.0,
      };
    case 'elder':
      return {
        shoulderHalfW: 8.8,
        waistHalfW: 9.0,
        midHalfW: 9.8,
        bellyBulge: 1.6,
        legSpacing: 4.9,
        legWidthScale: 0.94,
        armOffsetX: 9.8,
        armWidthScale: 0.92,
        bodyScaleX: 0.98,
        bodyScaleY: 0.94,
        headOffsetXExtra: 2.2,
        headOffsetYExtra: 3.0,
        headScale: 1.0,
      };
    case 'child':
      return {
        shoulderHalfW: 8.2,
        waistHalfW: 8.2,
        midHalfW: 8.8,
        bellyBulge: 1.0,
        legSpacing: 4.3,
        legWidthScale: 0.88,
        armOffsetX: 8.8,
        armWidthScale: 0.88,
        bodyScaleX: 0.82,
        bodyScaleY: 0.8,
        headOffsetXExtra: 0,
        headOffsetYExtra: 2.0,
        headScale: 1.04,
      };
    default:
      return {
        shoulderHalfW: 9.2,
        waistHalfW: 9.1,
        midHalfW: 10.4,
        bellyBulge: 0,
        legSpacing: 5.1,
        legWidthScale: 0.98,
        armOffsetX: 9.9,
        armWidthScale: 0.98,
        bodyScaleX: 1.0,
        bodyScaleY: 1.0,
        headOffsetXExtra: 0,
        headOffsetYExtra: 0,
        headScale: 1.0,
      };
  }
}

function collectNpcAccessories(
  accessory?: NpcAccessoryId,
  accessories?: NpcAccessoryId[]
): Set<NpcAccessoryId> {
  const out = new Set<NpcAccessoryId>();
  if (accessory && accessory !== 'none') out.add(accessory);
  if (Array.isArray(accessories)) {
    for (const a of accessories) {
      if (a && a !== 'none') out.add(a);
    }
  }
  return out;
}

const HEAD_SPRITE_CACHE_MAX = 96;
const HEAD_SPRITE_SCALE = 2;
const HEAD_BACK_BOUNDS = { left: -34, top: -90, w: 68, h: 78 };
const HEAD_FRONT_BOUNDS = { left: -36, top: -116, w: 72, h: 106 };

const HAIR_BACK_CACHE = new Map<string, HTMLCanvasElement>();
const HEAD_FRONT_CACHE = new Map<string, HTMLCanvasElement>();

function lruCacheGet<T>(map: Map<string, T>, key: string): T | undefined {
  const val = map.get(key);
  if (val !== undefined) {
    map.delete(key);
    map.set(key, val);
  }
  return val;
}

function lruCacheSet<T>(map: Map<string, T>, key: string, val: T, maxSize: number) {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= maxSize) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, val);
}

function getCachedHairBackCanvas(
  headScale: number,
  hairColor: string,
  hairStyle: NpcHairStyleId | undefined,
  bald: boolean
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || bald || !hairStyle || hairStyle === 'side_balding') {
    return null;
  }
  const key = `${headScale.toFixed(2)}|${hairColor}|${hairStyle}`;
  const cached = lruCacheGet(HAIR_BACK_CACHE, key);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = Math.ceil(HEAD_BACK_BOUNDS.w * HEAD_SPRITE_SCALE);
  off.height = Math.ceil(HEAD_BACK_BOUNDS.h * HEAD_SPRITE_SCALE);
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.scale(HEAD_SPRITE_SCALE, HEAD_SPRITE_SCALE);
  octx.translate(-HEAD_BACK_BOUNDS.left, -HEAD_BACK_BOUNDS.top);
  drawAnimeChibiHairBack(octx, 0, 0, 0, headScale, hairColor, hairStyle, bald, 0, false);
  lruCacheSet(HAIR_BACK_CACHE, key, off, HEAD_SPRITE_CACHE_MAX);
  return off;
}

function getCachedHeadFrontCanvas(
  headScale: number,
  skinColor: string,
  hairColor: string,
  faceStyle: NpcFaceStyleId | undefined,
  hairStyle: NpcHairStyleId | undefined,
  bald: boolean,
  isFemale: boolean,
  helmet: EquipmentItem | null,
  accSet: Set<NpcAccessoryId>,
  accentColor: string | undefined,
  outfitColor: string | undefined,
  beardStyle: NpcBeardStyleId | undefined,
  hatStyle: NpcHatStyleId | undefined
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const hasAcc =
    accSet.size > 0 || (beardStyle && beardStyle !== 'none') || hatStyle === 'merchant_cap';
  const accKey = hasAcc ? Array.from(accSet).sort().join(',') : '';
  const helmKey = helmet ? `${helmet.visualId}:${helmet.primaryColor}:${helmet.accentColor}` : '';
  const key = `${headScale.toFixed(2)}|${skinColor}|${hairColor}|${faceStyle ?? ''}|${hairStyle ?? ''}|${bald ? 1 : 0}|${isFemale ? 1 : 0}|${helmKey}|${accKey}|${accentColor ?? ''}|${outfitColor ?? ''}|${beardStyle ?? ''}|${hatStyle ?? ''}`;

  const cached = lruCacheGet(HEAD_FRONT_CACHE, key);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = Math.ceil(HEAD_FRONT_BOUNDS.w * HEAD_SPRITE_SCALE);
  off.height = Math.ceil(HEAD_FRONT_BOUNDS.h * HEAD_SPRITE_SCALE);
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.scale(HEAD_SPRITE_SCALE, HEAD_SPRITE_SCALE);
  octx.translate(-HEAD_FRONT_BOUNDS.left, -HEAD_FRONT_BOUNDS.top);
  // Static head/face sprite (no blink/hair flutter) for maximum mobile FPS
  drawAnimeChibiHead(
    octx,
    0,
    0,
    0,
    headScale,
    skinColor,
    hairColor,
    faceStyle,
    hairStyle,
    bald,
    isFemale,
    0,
    false,
    Boolean(helmet)
  );
  if (helmet) {
    drawAnimeHelmetOverlay(octx, helmet, 0, 0, 0);
  }
  if (hasAcc) {
    drawNpcHeadAccessories(
      octx,
      accSet,
      0,
      0,
      0,
      headScale,
      hairColor,
      0,
      accentColor,
      outfitColor,
      beardStyle,
      hatStyle
    );
  }
  lruCacheSet(HEAD_FRONT_CACHE, key, off, HEAD_SPRITE_CACHE_MAX);
  return off;
}

function drawAnimeChibiHairBack(
  ctx: CanvasRenderingContext2D,
  headOffsetX: number,
  headOffsetY: number,
  headTilt: number,
  headScale: number,
  hairColor: string,
  hairStyle: NpcHairStyleId | undefined,
  bald: boolean,
  elapsed: number,
  isRunning: boolean
) {
  if (bald || !hairStyle || hairStyle === 'side_balding') return;

  const outline = INK_HAIR_STROKE;
  const sway = Math.sin(elapsed * (isRunning ? 9 : 2.6)) * (isRunning ? 4.0 : 1.5);
  const trailX = isRunning ? -6.5 : -0.8;

  ctx.save();
  ctx.translate(headOffsetX, headOffsetY);
  ctx.rotate(headTilt);
  ctx.scale(headScale, headScale);
  ctx.fillStyle = hairColor || '#1f1726';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (hairStyle === 'long') {
    // Tóc sau bồng bềnh tách lớp rõ ràng, uốn nhẹ theo nhịp chuyển động
    ctx.beginPath();
    ctx.moveTo(-19.5, -75);
    ctx.bezierCurveTo(-26 + trailX * 0.5, -56, -26 + sway * 0.7 + trailX, -36, -21 + sway, -22);
    ctx.lineTo(-14.5 + sway * 0.7, -29);
    ctx.lineTo(-9.5 + sway * 0.6, -20);
    ctx.lineTo(-3 + sway * 0.35, -28);
    ctx.lineTo(3.5 + sway * 0.3, -20);
    ctx.lineTo(9.5 + sway * 0.4, -29);
    ctx.lineTo(15.5 + sway * 0.5, -22);
    ctx.bezierCurveTo(24 + sway * 0.3, -38, 24, -58, 19.5, -75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lớp bóng đổ cel-shading bên trong đuôi tóc sau
    ctx.fillStyle = 'rgba(18, 12, 24, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-15, -56);
    ctx.quadraticCurveTo(0, -48, 15, -56);
    ctx.lineTo(13 + sway * 0.4, -26);
    ctx.lineTo(0 + sway * 0.3, -24);
    ctx.lineTo(-13 + sway * 0.6, -26);
    ctx.closePath();
    ctx.fill();

    // Sợi sáng nhấn lớp tóc sau
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-15.5, -54);
    ctx.quadraticCurveTo(-19.5 + sway * 0.4, -40, -16 + sway * 0.6, -28);
    ctx.stroke();
  } else if (hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.moveTo(-11.5, -81);
    ctx.bezierCurveTo(-27 + trailX * 0.8, -69, -29 + sway + trailX, -48, -22 + sway * 1.15 + trailX, -31);
    ctx.lineTo(-16.5 + sway * 0.8 + trailX * 0.5, -39);
    ctx.lineTo(-12 + sway * 0.7, -34);
    ctx.bezierCurveTo(-10, -52, -10, -64, -6, -75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-17 + trailX * 0.4, -65);
    ctx.quadraticCurveTo(-22 + sway * 0.6 + trailX * 0.5, -51, -18 + sway * 0.8 + trailX * 0.5, -39);
    ctx.stroke();
  } else if (hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-15, -73);
    ctx.lineTo(-25.5 + trailX * 0.6, -64);
    ctx.lineTo(-18, -57);
    ctx.lineTo(-24 + sway * 0.3, -46);
    ctx.lineTo(-12.5, -50);
    ctx.lineTo(0, -45.5);
    ctx.lineTo(12.5, -50);
    ctx.lineTo(24, -46);
    ctx.lineTo(18, -57);
    ctx.lineTo(25.5, -64);
    ctx.lineTo(15, -73);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'bun') {
    // Lọn tóc gáy mềm nhẹ sau tai cho kiểu tóc búi
    ctx.beginPath();
    ctx.moveTo(-16.5, -69);
    ctx.quadraticCurveTo(-19.5, -57, -14.5, -52);
    ctx.lineTo(-7, -54);
    ctx.lineTo(0, -49.5);
    ctx.lineTo(7, -54);
    ctx.lineTo(14.5, -52);
    ctx.quadraticCurveTo(19.5, -57, 16.5, -69);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'classic') {
    ctx.beginPath();
    ctx.moveTo(-17.5, -69);
    ctx.lineTo(-20.5 + trailX * 0.3, -53.5);
    ctx.lineTo(-11.5, -55);
    ctx.lineTo(0, -48.5);
    ctx.lineTo(11.5, -55);
    ctx.lineTo(20.5, -53.5);
    ctx.lineTo(17.5, -69);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawAnimeChibiHead(
  ctx: CanvasRenderingContext2D,
  headOffsetX: number,
  headOffsetY: number,
  headTilt: number,
  headScale: number,
  skinColor: string,
  hairColor: string,
  faceStyle: NpcFaceStyleId | undefined,
  hairStyle: NpcHairStyleId | undefined,
  bald: boolean,
  isFemale: boolean,
  elapsed: number,
  isRunning: boolean,
  hideCrownHair = false
) {
  const outline = INK_WARM;
  const hairOutline = INK_HAIR_STROKE;
  const lashInk = '#34221d';
  const flutter = Math.sin(elapsed * (isRunning ? 9 : 2.6)) * (isRunning ? 2.2 : 0.85);
  const hairCol = hairColor || '#1f1726';
  const isElderFace = faceStyle === 'wrinkles';
  const hasHair = !bald && Boolean(hairStyle) && !hideCrownHair;
  const lowerHair = hairCol.toLowerCase();
  const isLightHair =
    lowerHair === '#f8fafc' ||
    lowerHair === '#e5e7eb' ||
    lowerHair === '#e2e8f0' ||
    lowerHair === '#ffffff' ||
    lowerHair === '#fef3c7';

  // Tỷ lệ Anime Chibi 1:2.5: Đầu rộng cân đối (40x40), má bầu bĩnh tự nhiên & cằm V-line mềm mại
  const templeX = isFemale ? 18.6 : 19.0;
  const cheekBulgeX = isFemale ? 19.8 : 20.1;
  const jawCornerX = isFemale ? 13.6 : 14.2;
  const jawCornerY = -57.2;
  const chinY = isFemale ? -51.0 : -51.3;

  ctx.save();
  ctx.translate(headOffsetX, headOffsetY);
  ctx.rotate(headTilt);
  ctx.scale(headScale, headScale);

  // 1. Tai Anime Chibi mềm mại hai bên má
  for (const side of [-1, 1]) {
    ctx.fillStyle = skinColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.25;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(side * (templeX - 1.2), -69.5);
    ctx.quadraticCurveTo(side * (templeX + 4.8), -69.0, side * (templeX + 4.1), -63.0);
    ctx.quadraticCurveTo(side * (templeX + 2.8), -58.8, side * (jawCornerX + 2.6), -59.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 68, 48, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(side * (templeX + 0.4), -66.6);
    ctx.quadraticCurveTo(side * (templeX + 2.6), -64.4, side * (templeX + 1.0), -61.5);
    ctx.stroke();
  }

  // 2. Khuôn mặt Anime Chibi: má bầu bĩnh tự nhiên ôm về cằm V-line mềm
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.35;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-templeX, -74.5);
  ctx.bezierCurveTo(-templeX - 0.5, -87.5, -10.5, -91.0, 0, -91.2);
  ctx.bezierCurveTo(10.5, -91.0, templeX + 0.5, -87.5, templeX, -74.5);
  ctx.bezierCurveTo(cheekBulgeX + 0.4, -67.2, cheekBulgeX - 0.4, -61.4, jawCornerX, jawCornerY);
  ctx.quadraticCurveTo(7.4, -52.2, 0, chinY);
  ctx.quadraticCurveTo(-7.4, -52.2, -jawCornerX, jawCornerY);
  ctx.bezierCurveTo(-(cheekBulgeX - 0.4), -61.4, -(cheekBulgeX + 0.4), -67.2, -templeX, -74.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3. Cel-shading nhẹ trên khuôn mặt (bóng hàm mềm & bóng tóc mái đổ xuống trán)
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(148, 78, 56, 0.11)';
  ctx.beginPath();
  ctx.moveTo(-jawCornerX - 1.5, jawCornerY - 1.0);
  ctx.quadraticCurveTo(-7.0, -53.8, 0, chinY - 2.3);
  ctx.quadraticCurveTo(7.0, -53.8, jawCornerX + 1.5, jawCornerY - 1.0);
  ctx.lineTo(jawCornerX + 3, chinY + 4);
  ctx.lineTo(-jawCornerX - 3, chinY + 4);
  ctx.closePath();
  ctx.fill();

  if (hasHair && hairStyle !== 'side_balding') {
    ctx.fillStyle = 'rgba(92, 46, 56, 0.11)';
    ctx.beginPath();
    ctx.moveTo(-templeX - 1, -76);
    ctx.lineTo(-11, -70);
    ctx.lineTo(-3.5, -73);
    ctx.lineTo(3.5, -69.5);
    ctx.lineTo(11, -72.5);
    ctx.lineTo(templeX + 1, -76);
    ctx.lineTo(templeX + 1, -94);
    ctx.lineTo(-templeX - 1, -94);
    ctx.closePath();
    ctx.fill();
  }

  if (bald || hairStyle === 'side_balding') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(-9.5, -82.5);
    ctx.quadraticCurveTo(-4, -86.5, 2, -83.8);
    ctx.quadraticCurveTo(-3.5, -81.8, -8, -79.8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 4. Chi tiết ngũ quan Anime Chibi (Tôn trọng tuyệt đối JSON nếu faceStyle === undefined)
  if (faceStyle) {
    // Má hồng nhẹ nhàng tạo cảm giác bầu bĩnh tự nhiên
    ctx.fillStyle = isElderFace ? 'rgba(217, 119, 6, 0.13)' : 'rgba(244, 114, 182, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-11.4, -59.0, 3.8, 2.0, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(11.4, -59.0, 3.8, 2.0, -0.15, 0, Math.PI * 2);
    ctx.fill();

    if (!isElderFace) {
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12.3, -58.3);
      ctx.lineTo(-11.5, -59.6);
      ctx.moveTo(-10.3, -58.3);
      ctx.lineTo(-9.5, -59.6);
      ctx.moveTo(10.3, -58.3);
      ctx.lineTo(11.1, -59.6);
      ctx.moveTo(12.3, -58.3);
      ctx.lineTo(13.1, -59.6);
      ctx.stroke();
    }

    if (isElderFace) {
      ctx.strokeStyle = 'rgba(104, 66, 42, 0.42)';
      ctx.lineWidth = 0.95;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.5, -77.5);
      ctx.quadraticCurveTo(0, -79.0, 6.5, -77.5);
      ctx.moveTo(-4.5, -74.8);
      ctx.quadraticCurveTo(0, -75.8, 4.5, -74.8);
      ctx.moveTo(-14.2, -65.2);
      ctx.lineTo(-16.6, -66.4);
      ctx.moveTo(-14.2, -63.6);
      ctx.lineTo(-16.6, -63.2);
      ctx.moveTo(14.2, -65.2);
      ctx.lineTo(16.6, -66.4);
      ctx.moveTo(14.2, -63.6);
      ctx.lineTo(16.6, -63.2);
      ctx.moveTo(-9.2, -59.4);
      ctx.quadraticCurveTo(-10.6, -57.2, -9.6, -55.4);
      ctx.moveTo(9.2, -59.4);
      ctx.quadraticCurveTo(10.6, -57.2, 9.6, -55.4);
      ctx.stroke();
    }

    // Lông mày mảnh mềm mại theo biểu cảm
    ctx.strokeStyle = isLightHair ? '#78716c' : hairOutline;
    ctx.lineWidth = isElderFace ? 2.1 : 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (faceStyle === 'fierce') {
      ctx.moveTo(-12.8, -72.8);
      ctx.lineTo(-4.2, -69.6);
      ctx.moveTo(12.8, -72.8);
      ctx.lineTo(4.2, -69.6);
    } else if (faceStyle === 'sharp') {
      ctx.moveTo(-12.6, -72.2);
      ctx.lineTo(-4.4, -70.0);
      ctx.moveTo(12.6, -72.2);
      ctx.lineTo(4.4, -70.0);
    } else if (isElderFace) {
      ctx.moveTo(-13.2, -71.2);
      ctx.quadraticCurveTo(-8.6, -73.8, -4.0, -70.8);
      ctx.moveTo(13.2, -71.2);
      ctx.quadraticCurveTo(8.6, -73.8, 4.0, -70.8);
    } else {
      ctx.moveTo(-12.2, -71.6);
      ctx.quadraticCurveTo(-8.0, -73.4, -4.2, -71.4);
      ctx.moveTo(12.2, -71.6);
      ctx.quadraticCurveTo(8.0, -73.4, 4.2, -71.4);
    }
    ctx.stroke();

    // Đôi mắt Anime Chibi lớn có chiều sâu: tròng chuyển sắc, tròng đen, bóng mí & đa điểm phản chiếu
    const irisTop =
      faceStyle === 'calm'
        ? '#0c4a6e'
        : faceStyle === 'sharp'
          ? '#78350f'
          : faceStyle === 'mystic'
            ? '#581c87'
            : faceStyle === 'fierce'
              ? '#064e3b'
              : isElderFace
                ? '#451a03'
                : '#1e293b';
    const irisMid =
      faceStyle === 'calm'
        ? '#0284c7'
        : faceStyle === 'sharp'
          ? '#d97706'
          : faceStyle === 'mystic'
            ? '#9333ea'
            : faceStyle === 'fierce'
              ? '#059669'
              : isElderFace
                ? '#78350f'
                : '#334155';
    const irisBot =
      faceStyle === 'calm'
        ? '#7dd3fc'
        : faceStyle === 'sharp'
          ? '#fcd34d'
          : faceStyle === 'mystic'
            ? '#e879f9'
            : faceStyle === 'fierce'
              ? '#34d399'
              : isElderFace
                ? '#b45309'
                : '#64748b';

    const eyeH = faceStyle === 'sharp' || faceStyle === 'fierce' ? 4.6 : isElderFace ? 4.0 : 5.3;
    for (const side of [-1, 1]) {
      const ex = side * 8.1;
      const ey = -64.5;

      // Mí mắt kép (nếp mí trên mảnh)
      ctx.strokeStyle = 'rgba(104, 62, 46, 0.36)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(ex - side * 3.2, ey - eyeH - 1.1);
      ctx.quadraticCurveTo(ex, ey - eyeH - 2.3, ex + side * 4.2, ey - eyeH * 0.65 - 0.9);
      ctx.stroke();

      // Tròng trắng bầu tự nhiên
      ctx.fillStyle = '#fffdfb';
      ctx.strokeStyle = 'rgba(74, 50, 40, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(ex - side * 4.1, ey + 0.5);
      ctx.bezierCurveTo(ex - side * 3.4, ey - eyeH - 0.4, ex + side * 2.2, ey - eyeH - 0.5, ex + side * 4.8, ey - 0.3);
      ctx.bezierCurveTo(ex + side * 4.2, ey + eyeH * 0.85, ex - side * 2.6, ey + eyeH * 0.9, ex - side * 4.1, ey + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.clip();

      // Bóng râm nhẹ phía trên tròng trắng dưới hàng mi
      ctx.fillStyle = 'rgba(100, 116, 139, 0.16)';
      ctx.fillRect(ex - 6, ey - eyeH - 1, 12, eyeH * 0.52);

      // Tròng mắt lớn tròn đầy có chiều sâu
      const irisX = ex - side * 0.25;
      const irisGrad = ctx.createLinearGradient(irisX, ey - eyeH * 0.88, irisX, ey + eyeH * 0.92);
      irisGrad.addColorStop(0, irisTop);
      irisGrad.addColorStop(0.55, irisMid);
      irisGrad.addColorStop(1, irisBot);
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(irisX, ey + 0.2, 3.2, eyeH * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Viền độ sâu trên tròng mắt
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(irisX, ey - eyeH * 0.45, 3.2, eyeH * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tròng đen (con ngươi) đậm rõ
      ctx.fillStyle = '#121324';
      ctx.beginPath();
      ctx.ellipse(irisX, ey + 0.15, 1.5, 2.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vầng sáng phản chiếu đáy tròng mắt
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(irisX, ey + 0.5, 2.25, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();

      // Điểm sáng phản chiếu chính (góc trên)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(irisX - 1.15, ey - 1.65, 1.25, 1.05, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // Điểm sáng phản chiếu phụ lấp lánh (góc dưới)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(irisX + 1.15, ey + 1.45, 0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Hàng mi trên cong mềm, viền nâu sẫm thanh thoát
      ctx.strokeStyle = lashInk;
      ctx.lineWidth = isFemale ? 2.15 : 1.75;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * 4.2, ey + 0.4);
      ctx.bezierCurveTo(
        ex - side * 2.8,
        ey - eyeH - 0.6,
        ex + side * 2.2,
        ey - eyeH - 0.7,
        ex + side * (isFemale ? 5.6 : 4.9),
        ey - 0.8
      );
      ctx.stroke();

      // Đuôi mi dưới mảnh tạo chiều sâu ánh nhìn
      ctx.strokeStyle = 'rgba(74, 50, 40, 0.48)';
      ctx.lineWidth = isFemale ? 1.0 : 0.8;
      ctx.beginPath();
      ctx.moveTo(ex + side * 3.8, ey + 1.8);
      ctx.quadraticCurveTo(ex + side * 1.4, ey + eyeH * 0.82, ex - side * 1.6, ey + eyeH * 0.78);
      ctx.stroke();
    }

    if (faceStyle === 'mystic') {
      ctx.fillStyle = '#d946ef';
      ctx.beginPath();
      ctx.moveTo(0, -76.5);
      ctx.lineTo(2.2, -73.6);
      ctx.lineTo(0, -70.6);
      ctx.lineTo(-2.2, -73.6);
      ctx.closePath();
      ctx.fill();
    } else if (faceStyle === 'fierce') {
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(9.4, -59.0);
      ctx.lineTo(13.6, -55.4);
      ctx.stroke();
    }

    // Sống mũi Chibi thanh tú
    ctx.strokeStyle = 'rgba(130, 68, 48, 0.5)';
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.3, -59.4);
    ctx.lineTo(-0.7, -57.8);
    ctx.stroke();

    // Miệng nhỏ xinh cân đối trên cằm V-line
    ctx.strokeStyle = '#6d4031';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (faceStyle === 'fierce') {
      ctx.moveTo(-3.4, -54.6);
      ctx.lineTo(1.1, -55.1);
      ctx.lineTo(3.8, -56.0);
    } else if (faceStyle === 'sharp' || faceStyle === 'resolute') {
      ctx.moveTo(-3.0, -54.9);
      ctx.quadraticCurveTo(0, -54.0, 3.2, -55.0);
    } else {
      ctx.moveTo(-3.4, -55.2);
      ctx.quadraticCurveTo(0, -52.6, 3.4, -55.2);
    }
    ctx.stroke();
  }

  // 5. Tóc phồng tách lớp mái - mai - đỉnh đầu (Tôn trọng tuyệt đối JSON nếu bald hoặc undefined)
  if (hasHair && hairStyle) {
    ctx.fillStyle = hairCol;
    ctx.strokeStyle = hairOutline;
    ctx.lineWidth = 1.25;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (hairStyle === 'side_balding') {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * (templeX - 0.5), -77.5);
        ctx.lineTo(side * (templeX + 5.6), -72.5);
        ctx.lineTo(side * (templeX + 4.4), -64.0);
        ctx.lineTo(side * (templeX + 6.0), -59.2);
        ctx.lineTo(side * (jawCornerX + 2.4), -57.2);
        ctx.lineTo(side * (templeX - 1.2), -66.0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (hairStyle === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(-templeX - 1.2, -70);
      ctx.lineTo(-24.8, -81.5);
      ctx.lineTo(-17.5, -84.5);
      ctx.lineTo(-14.5, -99.0);
      ctx.lineTo(-5.5, -91.5);
      ctx.lineTo(2.0, -101.2);
      ctx.lineTo(9.2, -91.0);
      ctx.lineTo(17.5, -98.5);
      ctx.lineTo(17.0, -84.5);
      ctx.lineTo(24.8, -81.0);
      ctx.lineTo(templeX + 1.2, -70);
      ctx.lineTo(15.2, -60.5);
      ctx.lineTo(12.6, -71.5);
      ctx.lineTo(8.5, -68.0);
      ctx.lineTo(5.0, -76.5);
      ctx.lineTo(0.2, -67.8);
      ctx.lineTo(-4.8, -76.8);
      ctx.lineTo(-8.5, -68.5);
      ctx.lineTo(-12.6, -72.2);
      ctx.lineTo(-15.2, -60.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.moveTo(-templeX - 1.2, -68);
      ctx.bezierCurveTo(-22.5, -91, -11.5, -96.5, 0, -96.8);
      ctx.bezierCurveTo(11.5, -96.5, 22.5, -91, templeX + 1.2, -68);
      ctx.lineTo(15.0, -57.5);
      ctx.lineTo(12.6, -71.5);
      ctx.lineTo(7.4, -69.5);
      ctx.lineTo(4.0, -76.8);
      ctx.lineTo(-0.5, -68.5);
      ctx.lineTo(-4.8, -76.8);
      ctx.lineTo(-7.8, -70.0);
      ctx.lineTo(-12.6, -72.0);
      ctx.lineTo(-15.0, -57.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isFemale ? '#e11d48' : '#3b82f6';
      ctx.beginPath();
      ctx.moveTo(-15.0, -83.5);
      ctx.lineTo(-22.8, -90.2);
      ctx.lineTo(-20.4, -80.8);
      ctx.lineTo(-15.0, -83.5);
      ctx.lineTo(-10.5, -91.8);
      ctx.lineTo(-6.8, -84.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.moveTo(-16.0, -82);
      ctx.bezierCurveTo(-28.5, -73, -27.5 + flutter, -58, -22.5 + flutter, -49.5);
      ctx.lineTo(-18.5 + flutter * 0.7, -58.5);
      ctx.lineTo(-14.0, -72.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'long') {
      ctx.beginPath();
      ctx.moveTo(-templeX - 1.5, -72.5);
      ctx.bezierCurveTo(-23.0, -91.5, -11.5, -97.0, 0, -97.2);
      ctx.bezierCurveTo(11.5, -97.0, 23.0, -91.5, templeX + 1.5, -72.5);
      ctx.bezierCurveTo(22.4, -60.5, 20.5, -49.5, 16.0, -42.5);
      ctx.lineTo(13.8, -53.5);
      ctx.lineTo(12.6, -71.5);
      ctx.lineTo(7.6, -69.0);
      ctx.lineTo(4.0, -76.5);
      ctx.lineTo(-0.2, -68.2);
      ctx.lineTo(-4.4, -76.5);
      ctx.lineTo(-7.8, -69.5);
      ctx.lineTo(-12.6, -72.0);
      ctx.lineTo(-13.8, -53.5);
      ctx.lineTo(-16.0, -42.5);
      ctx.bezierCurveTo(-20.5, -49.5, -22.4, -60.5, -templeX - 1.5, -72.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'bun') {
      ctx.beginPath();
      ctx.moveTo(-8.4, -91.5);
      ctx.bezierCurveTo(-10.0, -100.5, -4.8, -104.0, 0, -104.5);
      ctx.bezierCurveTo(4.8, -104.0, 10.0, -100.5, 8.4, -91.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(-14.5, -97.0);
      ctx.lineTo(14.5, -93.8);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-15.0, -99.8);
      ctx.lineTo(-12.6, -97.0);
      ctx.lineTo(-15.0, -94.2);
      ctx.lineTo(-17.4, -97.0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = hairCol;
      ctx.strokeStyle = hairOutline;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-templeX - 1.2, -69);
      ctx.bezierCurveTo(-22.2, -90.5, -11.0, -96.2, 0, -96.5);
      ctx.bezierCurveTo(11.0, -96.2, 22.2, -90.5, templeX + 1.2, -69);
      ctx.lineTo(14.5, -59.5);
      ctx.lineTo(12.2, -72.0);
      ctx.lineTo(6.4, -70.2);
      ctx.lineTo(0, -76.8);
      ctx.lineTo(-6.4, -70.2);
      ctx.lineTo(-12.2, -72.0);
      ctx.lineTo(-14.5, -59.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-templeX - 1.3, -69);
      ctx.bezierCurveTo(-22.4, -91.0, -11.2, -96.6, 0, -96.8);
      ctx.bezierCurveTo(11.2, -96.6, 22.4, -91.0, templeX + 1.3, -69);
      ctx.lineTo(14.8, -58.5);
      ctx.lineTo(12.4, -72.0);
      ctx.lineTo(7.2, -69.0);
      ctx.lineTo(3.4, -76.5);
      ctx.lineTo(-0.4, -68.4);
      ctx.lineTo(-4.8, -76.5);
      ctx.lineTo(-8.2, -69.5);
      ctx.lineTo(-12.4, -72.0);
      ctx.lineTo(-14.8, -58.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Nếp tách lọn tóc mái mảnh & vầng sáng bóng tóc Anime (cel sheen)
    if (hairStyle !== 'side_balding') {
      ctx.strokeStyle = isLightHair ? 'rgba(100, 116, 139, 0.35)' : 'rgba(15, 10, 22, 0.28)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-6.8, -81.5);
      ctx.quadraticCurveTo(-7.8, -75.5, -7.8, -70.5);
      ctx.moveTo(0.2, -82.5);
      ctx.quadraticCurveTo(0.2, -75.5, -0.2, -69.5);
      ctx.moveTo(7.0, -81.5);
      ctx.quadraticCurveTo(7.8, -75.5, 7.6, -70.2);
      ctx.stroke();

      ctx.strokeStyle = isLightHair ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.36)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-11.0, -84.2);
      ctx.quadraticCurveTo(-4.2, -87.4, 2.2, -84.8);
      ctx.moveTo(6.2, -84.0);
      ctx.quadraticCurveTo(9.8, -85.2, 12.2, -83.2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawNoviceOrCustomOutfit(
  ctx: CanvasRenderingContext2D,
  breathe: number,
  stride: number,
  isFemale: boolean,
  outline: string,
  skinColor: string,
  skinShadow: string,
  appearance?: CharacterAppearance,
  metrics?: BodyMetrics,
  accentColor?: string,
  armor?: EquipmentItem | null
) {
  const app = appearance ?? (isFemale ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE);
  const outfitStyle = app.outfitStyle || 'novice';
  const mainColor = app.outfitColor || (isFemale ? '#fce7f3' : '#ffffff');
  const m = metrics ?? getBodyMetrics();
  const shadeColor =
    outfitStyle === 'noble'
      ? '#0f172a'
      : outfitStyle === 'ronin'
      ? '#1e293b'
      : outfitStyle === 'hunter'
      ? '#451a03'
      : '#94a3b8';

  // 1. Legs & Footwear: Independent alternating steps with hip rotation & knee shortening
  const leftCycle = stride;
  const rightCycle = -stride;

  const drawSingleLeg = (
    hipX: number,
    hipY: number,
    cycle: number,
    isLeft: boolean,
    isBack: boolean
  ) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    if (cycle !== 0) {
      const rot = cycle * 0.32;
      const liftY = Math.max(0, cycle) * -4.2;
      const scaleY = 1 - Math.max(0, cycle) * 0.12;
      ctx.rotate(rot);
      ctx.translate(0, liftY);
      ctx.scale(m.legWidthScale, scaleY);
    } else {
      ctx.scale(m.legWidthScale, 1);
    }

    ctx.fillStyle = isBack ? skinShadow : skinColor;
    ctx.strokeStyle = armor ? INK_COOL : outline;
    ctx.lineWidth = 1.25;
    ctx.lineJoin = 'round';

    if (armor) {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(-3.4, 0, 6.8, 14, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(0.8, 1, 2.4, 12);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-2.8, 1, 5.6, 3.5);
      ctx.strokeRect(-2.8, 1, 5.6, 3.5);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-3.8, 9, 8.4, 5.2, 2.2);
      ctx.fill();
      ctx.stroke();
    } else if (outfitStyle === 'hunter' || outfitStyle === 'noble') {
      ctx.fillStyle = outfitStyle === 'noble' ? '#1e1b24' : '#451a03';
      ctx.beginPath();
      ctx.roundRect(-3.4, 0, 6.8, 14, 2.5);
      ctx.fill();
      ctx.stroke();
      // Nếp gấp cổ ủng da
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-2.6, 7.2);
      ctx.quadraticCurveTo(0, 8.2, 2.6, 7.0);
      ctx.stroke();
      ctx.strokeStyle = accentColor || '#f59e0b';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-2.8, 3, 5.6, 2.5);
    } else if (outfitStyle === 'wanderer' || outfitStyle === 'ronin') {
      ctx.beginPath();
      ctx.roundRect(-2.8, 1, 5.6, 10, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.0;
      for (let yb = 3; yb <= 9; yb += 3) {
        ctx.beginPath();
        ctx.moveTo(-2.6, yb);
        ctx.lineTo(2.6, yb + 1);
        ctx.stroke();
      }
      ctx.fillStyle = '#27232b';
      ctx.beginPath();
      ctx.roundRect(-3.6, 9, 8.2, 5, 2.2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(-2.8, 1, 5.6, 10, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#27232b';
      ctx.beginPath();
      ctx.roundRect(-3.6, 8.8, 8.2, 5.2, 2.2);
      ctx.fill();
      ctx.stroke();
    }

    // Ống quần / gấu quần với bóng đổ cel-shading & nếp gấp vải
    ctx.fillStyle = armor
      ? isBack
        ? '#1e293b'
        : armor.primaryColor || '#334155'
      : isBack
      ? shadeColor
      : mainColor;
    ctx.strokeStyle = armor ? INK_COOL : outline;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-4.8, -6.5);
    ctx.lineTo(4.8, -6.5);
    ctx.lineTo(5.6, 3.2);
    ctx.lineTo(-5.4, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isBack) {
      ctx.fillStyle = 'rgba(20, 24, 38, 0.14)';
      ctx.fillRect(1.2, -6, 3.6, 8.8);
      ctx.strokeStyle = 'rgba(30, 27, 46, 0.24)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-1.2, -4.5);
      ctx.quadraticCurveTo(-0.4, -0.5, -1.6, 2.2);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Draw rear swinging leg first, then forward stepping leg for natural depth
  if (leftCycle <= rightCycle) {
    drawSingleLeg(-m.legSpacing, -14, leftCycle, true, true);
    drawSingleLeg(m.legSpacing, -14, rightCycle, false, false);
  } else {
    drawSingleLeg(m.legSpacing, -14, rightCycle, false, true);
    drawSingleLeg(-m.legSpacing, -14, leftCycle, true, false);
  }

  // 2. Đai lưng / Váy xếp ly / Giáp hông có cel-shading & nếp gấp
  const wHW = m.waistHalfW;
  const bellyDrop = m.bellyBulge > 3 ? 2.4 : 0;
  if (armor) {
    ctx.fillStyle = armor.primaryColor || '#475569';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-wHW * 0.9, -24.5 + bellyDrop + breathe);
    ctx.lineTo(-wHW * 0.8, -13 + breathe);
    ctx.lineTo(wHW * 0.8, -13 + breathe);
    ctx.lineTo(wHW * 0.9, -24.5 + bellyDrop + breathe);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.fillRect(wHW * 0.28, -24 + bellyDrop + breathe, wHW * 0.52, 10.5);
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-wHW * 0.3, -24 + bellyDrop + breathe);
    ctx.lineTo(-wHW * 0.3, -13 + breathe);
    ctx.moveTo(wHW * 0.3, -24 + bellyDrop + breathe);
    ctx.lineTo(wHW * 0.3, -13 + breathe);
    ctx.stroke();
  } else if (isFemale && outfitStyle === 'novice') {
    ctx.fillStyle = mainColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-wHW * 0.96, -26 + breathe);
    ctx.lineTo(wHW * 0.96, -26 + breathe);
    ctx.lineTo(wHW * 1.4, -14 + breathe);
    ctx.quadraticCurveTo(0, -11 + bellyDrop + breathe, -wHW * 1.4, -14 + breathe);
    ctx.closePath();
    ctx.fill();
    // Cel shadow dưới thắt lưng & bên phải váy
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(30, 27, 46, 0.14)';
    ctx.fillRect(-wHW * 1.5, -26 + breathe, wHW * 3, 3.8);
    ctx.fillRect(wHW * 0.45, -26 + breathe, wHW * 1.1, 16);
    ctx.restore();
    ctx.stroke();
    // Nếp xếp ly váy mảnh tự nhiên
    ctx.strokeStyle = accentColor || '#f472b6';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-wHW * 0.54, -24 + breathe);
    ctx.lineTo(-wHW * 0.76, -13.8 + breathe);
    ctx.moveTo(0, -24 + breathe);
    ctx.lineTo(0, -13.2 + bellyDrop + breathe);
    ctx.moveTo(wHW * 0.54, -24 + breathe);
    ctx.lineTo(wHW * 0.76, -13.8 + breathe);
    ctx.stroke();
  } else if (outfitStyle === 'wanderer' || outfitStyle === 'ronin') {
    ctx.fillStyle = accentColor || (outfitStyle === 'ronin' ? '#0f172a' : '#78350f');
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-(wHW + 0.4), -27 + breathe, (wHW + 0.4) * 2, 9 + bellyDrop * 0.5, 3 + bellyDrop * 0.4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-wHW * 0.6, -24.5 + breathe);
    ctx.quadraticCurveTo(0, -23.2 + breathe, wHW * 0.6, -24.5 + breathe);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, -23 + breathe + bellyDrop * 0.4, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -20 + breathe + bellyDrop * 0.4);
    ctx.lineTo(-3, -11 + breathe);
    ctx.moveTo(0, -20 + breathe + bellyDrop * 0.4);
    ctx.lineTo(2, -9 + breathe);
    ctx.stroke();
  } else {
    ctx.fillStyle = accentColor || mainColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-(wHW - 0.2), -26 + breathe, (wHW - 0.2) * 2, 8 + bellyDrop * 0.4, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(20, 24, 38, 0.14)';
    ctx.fillRect(-(wHW - 0.5), -21 + breathe, (wHW - 0.5) * 2, 2.5);
  }
}

function drawCustomTorso(
  ctx: CanvasRenderingContext2D,
  breathe: number,
  outline: string,
  skinShadow: string,
  isFemale: boolean,
  appearance?: CharacterAppearance,
  metrics?: BodyMetrics,
  accentColor?: string,
  armor?: EquipmentItem | null
) {
  const app = appearance ?? (isFemale ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE);
  const outfitStyle = app.outfitStyle || 'novice';
  const mainColor = app.outfitColor || (isFemale ? '#fce7f3' : '#ffffff');
  const m = metrics ?? getBodyMetrics();

  ctx.save();
  ctx.translate(0, breathe);

  // Cổ + bóng râm dưới cằm
  ctx.fillStyle = skinShadow;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.15;
  const neckHW = m.bellyBulge >= 7 ? 4.0 : 3.0;
  ctx.fillRect(-neckHW, -60, neckHW * 2, 9);
  ctx.strokeRect(-neckHW, -60, neckHW * 2, 9);
  ctx.fillStyle = 'rgba(120, 62, 42, 0.22)';
  ctx.fillRect(-neckHW + 0.5, -59.5, neckHW * 2 - 1, 3.2);

  // Thân áo / Áo khoác với viền mảnh & cel-shading + nếp gấp vải
  ctx.fillStyle = mainColor;
  ctx.strokeStyle = armor ? INK_COOL : outline;
  ctx.lineWidth = 1.3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (m.bellyBulge > 2.5) {
    const sW = m.shoulderHalfW;
    const midW = m.midHalfW;
    const wW = m.waistHalfW;
    const bottomDrop = m.bellyBulge >= 7 ? 2.8 : 1.2;
    ctx.moveTo(-sW, -52);
    ctx.quadraticCurveTo(0, -55, sW, -52);
    ctx.bezierCurveTo(sW + m.bellyBulge * 0.5, -45, midW + m.bellyBulge * 0.35, -34, wW, -24 + bottomDrop * 0.3);
    ctx.quadraticCurveTo(0, -21 + bottomDrop * 1.4, -wW, -24 + bottomDrop * 0.3);
    ctx.bezierCurveTo(-(midW + m.bellyBulge * 0.35), -34, -(sW + m.bellyBulge * 0.5), -45, -sW, -52);
    ctx.closePath();
  } else {
    ctx.moveTo(-m.shoulderHalfW, -52);
    ctx.quadraticCurveTo(0, -54.5, m.shoulderHalfW, -52);
    ctx.lineTo(m.midHalfW, -36);
    ctx.lineTo(m.waistHalfW, -24.5);
    ctx.quadraticCurveTo(0, -23, -m.waistHalfW, -24.5);
    ctx.lineTo(-m.midHalfW, -36);
    ctx.closePath();
  }
  ctx.fill();

  // Cel-shading 2 tông & nếp gấp trang phục bên trong viền thân áo
  if (!armor) {
    ctx.save();
    ctx.clip();
    // Mảng bóng cel bên phải và gấu áo
    ctx.fillStyle = 'rgba(20, 24, 38, 0.13)';
    ctx.beginPath();
    ctx.moveTo(m.shoulderHalfW * 0.35, -55);
    ctx.lineTo(m.shoulderHalfW + 14, -55);
    ctx.lineTo(m.waistHalfW + 14, -18);
    ctx.lineTo(-m.waistHalfW - 14, -18);
    ctx.lineTo(-m.waistHalfW - 14, -27.5);
    ctx.quadraticCurveTo(0, -26.2, m.waistHalfW * 0.45, -28.5);
    ctx.quadraticCurveTo(m.midHalfW * 0.55, -39, m.shoulderHalfW * 0.35, -55);
    ctx.closePath();
    ctx.fill();

    // Viền sáng cel phía vai trái
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath();
    ctx.ellipse(-m.shoulderHalfW * 0.45, -49.5, m.shoulderHalfW * 0.42, 3.2, -0.18, 0, Math.PI * 2);
    ctx.fill();

    // Các nếp gấp vải tinh tế từ nách & eo
    ctx.strokeStyle = 'rgba(35, 30, 48, 0.22)';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-m.shoulderHalfW * 0.72, -45.5);
    ctx.quadraticCurveTo(-m.midHalfW * 0.35, -41.5, -1.5, -37.5);
    ctx.moveTo(m.shoulderHalfW * 0.7, -44.5);
    ctx.quadraticCurveTo(m.midHalfW * 0.32, -40.5, 2.0, -37.0);
    ctx.moveTo(-m.waistHalfW * 0.46, -26.0);
    ctx.quadraticCurveTo(-m.waistHalfW * 0.32, -31.0, -m.waistHalfW * 0.18, -33.5);
    ctx.moveTo(m.waistHalfW * 0.44, -26.0);
    ctx.quadraticCurveTo(m.waistHalfW * 0.3, -30.5, m.waistHalfW * 0.15, -33.0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.stroke();

  // Đường nhấn bụng cho vóc dáng tròn trịa / mập
  if (m.bellyBulge >= 5.5) {
    ctx.save();
    ctx.strokeStyle = 'rgba(58, 38, 32, 0.2)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(0, -34, m.midHalfW * 0.62, 0.38, Math.PI - 0.38);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(-2.5, -37, m.midHalfW * 0.34, 4.6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (armor) {
    const steelBase = armor.primaryColor || '#475569';
    const steelHigh = '#94a3b8';
    const acc = accentColor || armor.accentColor || '#ef4444';

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(0, -52, 5.2, 0, Math.PI);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = steelBase;
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-m.shoulderHalfW * 0.9, -51);
    ctx.quadraticCurveTo(0, -53, m.shoulderHalfW * 0.9, -51);
    ctx.lineTo(m.midHalfW * 0.95, -35);
    ctx.lineTo(m.waistHalfW * 0.9, -25);
    ctx.lineTo(-m.waistHalfW * 0.9, -25);
    ctx.lineTo(-m.midHalfW * 0.95, -35);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(0, -54, m.shoulderHalfW + 4, 32);
    ctx.restore();
    ctx.stroke();

    ctx.strokeStyle = steelHigh;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(0, -26);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-m.shoulderHalfW * 0.6, -49);
    ctx.lineTo(-1.5, -34);
    ctx.moveTo(m.shoulderHalfW * 0.6, -49);
    ctx.lineTo(1.5, -34);
    ctx.stroke();

    ctx.strokeStyle = acc;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-m.shoulderHalfW * 0.85, -50);
    ctx.lineTo(m.waistHalfW * 0.8, -25);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-m.waistHalfW * 0.95, -27, m.waistHalfW * 1.9, 5.2, 1.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-2.5, -27.5, 5, 6);
    ctx.strokeRect(-2.5, -27.5, 5, 6);

    const drawPauldron = (px: number, flip: number) => {
      ctx.save();
      ctx.translate(px, -50);
      ctx.scale(flip, 1);
      ctx.fillStyle = steelBase;
      ctx.strokeStyle = INK_COOL;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-2, -3);
      ctx.quadraticCurveTo(6, -6, 10, 0);
      ctx.lineTo(8, 7);
      ctx.quadraticCurveTo(3, 9, -2, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = acc;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(4, 2, 3.5, -0.6, Math.PI * 0.6);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(3.5, 2, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawPauldron(-m.shoulderHalfW * 0.88, -1);
    drawPauldron(m.shoulderHalfW * 0.88, 1);
  } else if (outfitStyle === 'wanderer') {
    ctx.strokeStyle = accentColor || '#78350f';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-m.shoulderHalfW * 0.84, -52);
    ctx.lineTo(2, -34);
    ctx.moveTo(m.shoulderHalfW * 0.84, -52);
    ctx.lineTo(-4, -36);
    ctx.stroke();
  } else if (outfitStyle === 'noble') {
    ctx.strokeStyle = accentColor || '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -50);
    ctx.lineTo(0, -25);
    ctx.stroke();
    ctx.fillStyle = accentColor || '#f59e0b';
    for (let by = -46; by <= -28; by += 6) {
      ctx.beginPath();
      ctx.arc(0, by, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (outfitStyle === 'hunter') {
    ctx.strokeStyle = accentColor || '#451a03';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-m.shoulderHalfW * 0.92, -50);
    ctx.lineTo(m.waistHalfW * 0.85, -26);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-1.5, -39, 3.5, 3.5);
  } else if (outfitStyle === 'ronin') {
    ctx.fillStyle = skinShadow;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-4, -52);
    ctx.lineTo(0, -42);
    ctx.lineTo(4, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -52, 4.4, 0.12, Math.PI - 0.12);
    ctx.stroke();
    if (isFemale) {
      ctx.fillStyle = accentColor || '#e11d48';
      ctx.beginPath();
      ctx.moveTo(0, -47);
      ctx.lineTo(-4.5, -49.5);
      ctx.lineTo(-3.8, -44.5);
      ctx.closePath();
      ctx.moveTo(0, -47);
      ctx.lineTo(4.5, -49.5);
      ctx.lineTo(3.8, -44.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawNpcBackAccessories(
  ctx: CanvasRenderingContext2D,
  accessories: Set<NpcAccessoryId>,
  metrics: BodyMetrics,
  breathe: number,
  elapsed: number,
  isRunning: boolean,
  outfitColor: string,
  accentColor?: string
) {
  if (accessories.has('cape')) {
    const virtualCape: EquipmentItem = {
      uid: '__npc_cape',
      slot: 'cape',
      name: '',
      rarity: 'common',
      statLabel: '',
      icon: 'cape',
      visualId: 'npc_cape',
      primaryColor: accentColor || outfitColor || '#7f1d1d',
      accentColor: '#fbbf24',
    };
    drawAnimeCape(ctx, virtualCape, elapsed, isRunning, breathe);
  }
  if (accessories.has('backpack')) {
    ctx.save();
    ctx.translate(-metrics.shoulderHalfW - 4, -46 + breathe);
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a16207';
    ctx.fillRect(-5, 4, 10, 5);
    ctx.strokeRect(-5, 4, 10, 5);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-1.5, 9.5, 3, 3);
    ctx.restore();
  }
}

function drawNpcTorsoAccessories(
  ctx: CanvasRenderingContext2D,
  accessories: Set<NpcAccessoryId>,
  metrics: BodyMetrics,
  breathe: number,
  elapsed: number,
  accentColor?: string
) {
  if (accessories.has('apron')) {
    ctx.save();
    ctx.translate(0, breathe);
    const aw = Math.max(8, metrics.waistHalfW * 0.78);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-aw, -42, aw * 2, 25, 3.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(146, 64, 14, 0.1)';
    ctx.fillRect(aw * 0.25, -41.5, aw * 0.7, 24);
    ctx.stroke();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.05;
    ctx.strokeRect(-aw * 0.55, -28, aw * 1.1, 7);
    ctx.restore();
  }

  if (accessories.has('scarf')) {
    const flutter = Math.sin(elapsed * 4.2) * 2.5;
    ctx.save();
    ctx.translate(0, breathe);
    ctx.fillStyle = accentColor || '#e11d48';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-(metrics.shoulderHalfW * 0.72), -54, metrics.shoulderHalfW * 1.44, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -49);
    ctx.lineTo(11 + flutter * 0.4, -36);
    ctx.lineTo(6 + flutter * 0.3, -34);
    ctx.lineTo(0, -47);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30, 27, 46, 0.22)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-metrics.shoulderHalfW * 0.42, -51);
    ctx.quadraticCurveTo(0, -49.5, metrics.shoulderHalfW * 0.42, -51);
    ctx.stroke();
    ctx.restore();
  }
}

function drawNpcHeadAccessories(
  ctx: CanvasRenderingContext2D,
  accessories: Set<NpcAccessoryId>,
  headOffsetX: number,
  headOffsetY: number,
  headTilt: number,
  headScale: number,
  hairColor: string,
  elapsed: number,
  accentColor?: string,
  outfitColor?: string,
  beardStyle?: NpcBeardStyleId,
  hatStyle?: NpcHatStyleId
) {
  ctx.save();
  ctx.translate(headOffsetX, headOffsetY);
  ctx.rotate(headTilt);
  ctx.scale(headScale, headScale);

  // Kính tròn căn đúng tâm hai mắt Anime mới (±8.1, -64.5)
  if (accessories.has('glasses')) {
    ctx.save();
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.35;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.beginPath();
    ctx.arc(-8.1, -64.5, 4.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.1, -64.5, 4.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3.2, -64.5);
    ctx.lineTo(3.2, -64.5);
    ctx.stroke();
    ctx.restore();
  }

  // Râu dài / Râu quai nón / Râu dê / Ria mép căn theo cằm V-line (-51..-57)
  const effectiveBeard: NpcBeardStyleId | undefined =
    beardStyle && beardStyle !== 'none'
      ? beardStyle
      : accessories.has('beard')
        ? 'full'
        : accessories.has('mustache')
          ? 'mustache'
          : undefined;

  if (effectiveBeard === 'long_elder') {
    const sway = Math.sin(elapsed * 2.2) * 1.4;
    ctx.save();
    ctx.fillStyle = hairColor || '#e5e7eb';
    ctx.strokeStyle = INK_HAIR_STROKE;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12.5, -57.5);
    ctx.quadraticCurveTo(-15, -38, -6 + sway * 0.5, -20);
    ctx.quadraticCurveTo(0 + sway, -14, 6 + sway * 0.5, -20);
    ctx.quadraticCurveTo(15, -38, 12.5, -57.5);
    ctx.quadraticCurveTo(6, -53.2, 0, -54.0);
    ctx.quadraticCurveTo(-6, -53.2, -12.5, -57.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.42)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-6, -49);
    ctx.quadraticCurveTo(-7, -35, -3 + sway * 0.4, -24);
    ctx.moveTo(0, -50);
    ctx.quadraticCurveTo(0, -34, 0 + sway * 0.5, -20);
    ctx.moveTo(6, -49);
    ctx.quadraticCurveTo(7, -35, 3 + sway * 0.4, -24);
    ctx.stroke();
    ctx.fillStyle = hairColor || '#e5e7eb';
    ctx.strokeStyle = INK_HAIR_STROKE;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(0, -57.2);
    ctx.quadraticCurveTo(-5.8, -59.8, -11.5, -54.5);
    ctx.quadraticCurveTo(-5.8, -53.2, 0, -55.2);
    ctx.quadraticCurveTo(5.8, -53.2, 11.5, -54.5);
    ctx.quadraticCurveTo(5.8, -59.8, 0, -57.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (effectiveBeard === 'full') {
    ctx.save();
    ctx.fillStyle = hairColor || '#cbd5e1';
    ctx.strokeStyle = INK_HAIR_STROKE;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-11, -58.2);
    ctx.quadraticCurveTo(-12, -43.5, 0, -38.5);
    ctx.quadraticCurveTo(12, -43.5, 11, -58.2);
    ctx.quadraticCurveTo(5, -53.5, 0, -54.8);
    ctx.quadraticCurveTo(-5, -53.5, -11, -58.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (effectiveBeard === 'goatee') {
    ctx.save();
    ctx.fillStyle = hairColor || '#cbd5e1';
    ctx.strokeStyle = INK_HAIR_STROKE;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4.8, -54.5);
    ctx.quadraticCurveTo(0, -43.5, 4.8, -54.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (effectiveBeard === 'mustache') {
    ctx.save();
    ctx.fillStyle = hairColor || '#334155';
    ctx.strokeStyle = INK_HAIR_STROKE;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(0, -58.2);
    ctx.quadraticCurveTo(-5, -60.5, -10.2, -56.2);
    ctx.quadraticCurveTo(-5.5, -54.8, 0, -56.8);
    ctx.quadraticCurveTo(5.5, -54.8, 10.2, -56.2);
    ctx.quadraticCurveTo(5, -60.5, 0, -58.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (accessories.has('headband')) {
    const sway = Math.sin(elapsed * 4.5) * 3;
    ctx.save();
    ctx.fillStyle = accentColor || '#dc2626';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.roundRect(-19.5, -80.5, 39, 4.8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, -78.5);
    ctx.lineTo(-27 + sway * 0.4, -72.5);
    ctx.lineTo(-24 + sway * 0.6, -68.5);
    ctx.lineTo(-17, -76.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (accessories.has('ribbon')) {
    ctx.save();
    ctx.fillStyle = accentColor || '#f43f5e';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(0, -90.5);
    ctx.lineTo(-10, -97.5);
    ctx.lineTo(-8, -86.5);
    ctx.closePath();
    ctx.moveTo(0, -90.5);
    ctx.lineTo(10, -97.5);
    ctx.lineTo(8, -86.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -93.5);
    ctx.lineTo(2.8, -90.5);
    ctx.lineTo(0, -87.5);
    ctx.lineTo(-2.8, -90.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (accessories.has('crown')) {
    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-13, -88.5);
    ctx.lineTo(-14, -101);
    ctx.lineTo(-6, -94.5);
    ctx.lineTo(0, -105);
    ctx.lineTo(6, -94.5);
    ctx.lineTo(14, -101);
    ctx.lineTo(13, -88.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(0, -95.5);
    ctx.lineTo(2.4, -92.8);
    ctx.lineTo(0, -90.1);
    ctx.lineTo(-2.4, -92.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (accessories.has('hat')) {
    ctx.save();
    ctx.fillStyle = accentColor || '#78350f';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, -84, 24.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14.5, -85);
    ctx.quadraticCurveTo(-13.5, -103, 0, -103);
    ctx.quadraticCurveTo(13.5, -103, 14.5, -85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-14, -89, 28, 3.5);
    ctx.restore();
  }

  if (accessories.has('conical_hat')) {
    ctx.save();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-12.5, -80);
    ctx.quadraticCurveTo(0, -54, 12.5, -80);
    ctx.stroke();
    const coneGrad = ctx.createLinearGradient(0, -106, 0, -80);
    coneGrad.addColorStop(0, '#fef3c7');
    coneGrad.addColorStop(0.55, '#fde68a');
    coneGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = coneGrad;
    ctx.strokeStyle = '#5c3416';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-29, -81);
    ctx.lineTo(0, -106);
    ctx.lineTo(29, -81);
    ctx.quadraticCurveTo(0, -75, -29, -81);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.32)';
    ctx.lineWidth = 0.9;
    for (const dx of [-14, -6, 6, 14]) {
      ctx.beginPath();
      ctx.moveTo(0, -106);
      ctx.lineTo(dx, -79);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (hatStyle === 'merchant_cap') {
    const capBody = outfitColor || '#1e40af';
    const capTrim = accentColor || '#d97706';
    ctx.save();
    ctx.fillStyle = capBody;
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-19.0, -80);
    ctx.bezierCurveTo(-22.5, -98, -10, -105.5, 0, -104.5);
    ctx.bezierCurveTo(10, -105.5, 22.5, -98, 19.0, -80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = capTrim;
    ctx.beginPath();
    ctx.moveTo(0, -108.8);
    ctx.lineTo(3.4, -105.2);
    ctx.lineTo(0, -101.8);
    ctx.lineTo(-3.4, -105.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = capTrim;
    ctx.beginPath();
    ctx.roundRect(-20.2, -85, 40.4, 7.0, 3.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -78.5, 19.8, 3.5, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(0, -84.8);
    ctx.lineTo(3.5, -81.4);
    ctx.lineTo(0, -78.0);
    ctx.lineTo(-3.5, -81.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawNpcStaffInHand(ctx: CanvasRenderingContext2D, accentColor?: string) {
  ctx.save();
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 2.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, -28);
  ctx.stroke();
  ctx.fillStyle = accentColor || '#38bdf8';
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, -30, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawNpcHeldItemInHand(
  ctx: CanvasRenderingContext2D,
  heldItem: NpcHeldItemId,
  elapsed: number,
  accentColor?: string
) {
  if (heldItem === 'staff') {
    drawNpcStaffInHand(ctx, accentColor);
    return;
  }
  if (heldItem === 'lantern') {
    const swing = Math.sin(elapsed * 3.1) * 0.14;
    ctx.save();
    ctx.rotate(-0.32 + swing);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.lineTo(13, -7);
    ctx.stroke();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(12, -6.5);
    ctx.lineTo(12, -1);
    ctx.stroke();
    const glow = ctx.createRadialGradient(12, 7.5, 2, 12, 7.5, 20);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.30)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(12, 7.5, 20, 0, Math.PI * 2);
    ctx.fill();
    const bodyGrad = ctx.createLinearGradient(5, 0, 19, 15);
    bodyGrad.addColorStop(0, '#fef08a');
    bodyGrad.addColorStop(0.6, '#f59e0b');
    bodyGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(6.5, 0.5, 11, 13.5, 4.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.fillRect(8.5, -1, 7, 2.2);
    ctx.fillRect(8.5, 13.2, 7, 2.2);
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(12, 7.2, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(12, 15.4);
    ctx.lineTo(12, 21);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (heldItem === 'cane') {
    ctx.save();
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(0, -14);
    ctx.arc(-3.5, -14, 3.5, 0, Math.PI, true);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (heldItem === 'book') {
    ctx.save();
    ctx.fillStyle = accentColor || '#7f1d1d';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-5, -8, 11, 15, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-1.5, -4, 4.5, 7);
    ctx.restore();
    return;
  }
  if (heldItem === 'scroll') {
    ctx.save();
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.roundRect(-4, -10, 8, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-4, -2, 8, 3);
    ctx.restore();
    return;
  }
  if (heldItem === 'hammer') {
    ctx.save();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.25;
    ctx.fillRect(-6, -20, 12, 8);
    ctx.strokeRect(-6, -20, 12, 8);
    ctx.restore();
    return;
  }
  if (heldItem === 'hoe') {
    ctx.save();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(10, -14);
    ctx.lineTo(8, -10);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
}

function drawAnimeCape(
  ctx: CanvasRenderingContext2D,
  cape: EquipmentItem,
  elapsed: number,
  isRunning: boolean,
  breathe: number
) {
  const sway = Math.sin(elapsed * 5.2) * 3.8 + (isRunning ? -9 : 0);
  ctx.save();
  ctx.fillStyle = cape.primaryColor;
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.35;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -50 + breathe);
  ctx.quadraticCurveTo(-24 + sway, -30, -34 + sway * 1.4, -7);
  ctx.lineTo(-22 + sway * 0.9, -11);
  ctx.lineTo(-14 + sway * 0.6, -4);
  ctx.lineTo(14 - sway * 0.3, -6);
  ctx.lineTo(24 - sway * 0.4, -12);
  ctx.quadraticCurveTo(18, -32, 7, -50 + breathe);
  ctx.closePath();
  ctx.fill();

  // Nếp rủ cel-shading trên áo choàng
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.moveTo(-3, -50 + breathe);
  ctx.quadraticCurveTo(-11 + sway * 0.5, -28, -14 + sway * 0.6, -3);
  ctx.lineTo(-4 + sway * 0.4, -4);
  ctx.quadraticCurveTo(0, -28, 3, -50 + breathe);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.stroke();

  ctx.strokeStyle = cape.accentColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-30 + sway * 1.3, -10);
  ctx.lineTo(-14 + sway * 0.6, -5);
  ctx.lineTo(14 - sway * 0.3, -7);
  ctx.stroke();
  ctx.restore();
}

function drawAnimeHelmetOverlay(
  ctx: CanvasRenderingContext2D,
  helmet: EquipmentItem,
  headX: number,
  headY: number,
  headTilt: number
) {
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headTilt);

  if (helmet.visualId === 'shadow_hood') {
    ctx.fillStyle = helmet.primaryColor;
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(0, -73.5, 23.2, Math.PI * 0.96, Math.PI * 2.04);
    ctx.quadraticCurveTo(15, -78.5, 0, -80.5);
    ctx.quadraticCurveTo(-15, -78.5, -23.2, -72.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = helmet.accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -86.5);
    ctx.lineTo(4.0, -79.5);
    ctx.lineTo(0, -73.5);
    ctx.lineTo(-4.0, -79.5);
    ctx.closePath();
    ctx.fill();
  } else if (
    helmet.visualId === 'guard_helmet' ||
    helmet.visualId === 'iron_helmet' ||
    helmet.visualId === 'soldier_helmet'
  ) {
    const ironBase = helmet.primaryColor || '#64748b';
    const ironHighlight = '#cbd5e1';
    const plumeCol = helmet.accentColor || '#ef4444';

    ctx.fillStyle = plumeCol;
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -90.5);
    ctx.quadraticCurveTo(-15, -100, -12, -109);
    ctx.quadraticCurveTo(-2, -104, 3, -93);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.moveTo(-1, -92);
    ctx.quadraticCurveTo(-9, -101, -7, -106.5);
    ctx.quadraticCurveTo(-2, -103, 1, -95);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-3.5, -93, 7, 5, 1.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ironBase;
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(0, -74.5, 21.6, Math.PI * 0.98, Math.PI * 2.02);
    ctx.lineTo(19, -72.5);
    ctx.quadraticCurveTo(0, -70.5, -19, -72.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ironHighlight;
    ctx.beginPath();
    ctx.ellipse(-5, -83.5, 9, 3.3, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-20, -74.5, 40, 5.2, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    for (const rx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.arc(rx, -71.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = ironBase;
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-19, -72.5);
    ctx.lineTo(-21, -61.5);
    ctx.lineTo(-15, -63.5);
    ctx.lineTo(-15, -70.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(19, -72.5);
    ctx.lineTo(21, -61.5);
    ctx.lineTo(14, -63);
    ctx.lineTo(14, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Horned Iron Crown/Helm perched cleanly atop the fluffy hair
    ctx.fillStyle = helmet.primaryColor;
    ctx.strokeStyle = INK_COOL;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(0, -72.5, 21.5, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(16, -74.5);
    ctx.lineTo(0, -78.5);
    ctx.lineTo(-16, -74.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved warrior horns
    ctx.fillStyle = helmet.accentColor;
    ctx.beginPath();
    ctx.moveTo(-16, -76.5);
    ctx.quadraticCurveTo(-28, -84.5, -24, -96.5);
    ctx.quadraticCurveTo(-18, -87.5, -12, -81.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, -76.5);
    ctx.quadraticCurveTo(28, -84.5, 24, -96.5);
    ctx.quadraticCurveTo(18, -87.5, 12, -81.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function bonePartColor(
  weapon: EquipmentItem | null | undefined,
  idx: number,
  fallback: string,
  isClone: boolean
): string {
  if (isClone) return '#6366f1';
  const bone = weapon?.boneColors?.[idx];
  return bone ? BONE_TIER_META[bone].color : fallback;
}

export function drawWeaponInHand(
  ctx: CanvasRenderingContext2D,
  weapon: EquipmentItem | null,
  isClone: boolean,
  elapsed = 0
) {
  const outline = INK_COOL;

  if (weapon?.redGlow && !isClone) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ef4444';
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, -48);
    ctx.stroke();
    ctx.restore();
  }

  // 0. Thánh Kiếm Thiên Thần — 2x broad metallic gold greatsword with glowing blue energy core & shimmering aura
  if (weapon?.visualId === ANGEL_SWORD_VISUAL_ID) {
    const t = elapsed > 0 ? elapsed : performance.now() * 0.001;
    const pulse = 0.8 + 0.2 * Math.sin(t * 5.2);

    if (!isClone) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Soft outer halo hugging the 2x blade
      const auraGrad = ctx.createRadialGradient(0, -66, 6, 0, -66, 78);
      auraGrad.addColorStop(0, `rgba(224, 242, 254, ${0.42 * pulse})`);
      auraGrad.addColorStop(0.35, `rgba(253, 224, 71, ${0.34 * pulse})`);
      auraGrad.addColorStop(0.7, `rgba(56, 189, 248, ${0.22 * pulse})`);
      auraGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(0, -66, 30, 80, 0, 0, Math.PI * 2);
      ctx.fill();

      // Golden-cyan rim glow along blade silhouette
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.52 * pulse})`;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -124);
      ctx.stroke();

      ctx.strokeStyle = `rgba(56, 189, 248, ${0.55 * pulse})`;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(0, -120);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(0, 4);

    // 2x Broad Radiant Metallic Gold Greatsword Blade (~138px reach)
    const bladeGrad = ctx.createLinearGradient(-11, -12, 11, -110);
    if (isClone) {
      bladeGrad.addColorStop(0, '#c7d2fe');
      bladeGrad.addColorStop(0.5, '#818cf8');
      bladeGrad.addColorStop(1, '#4f46e5');
    } else {
      bladeGrad.addColorStop(0, '#fffbeb');
      bladeGrad.addColorStop(0.28, '#fde047');
      bladeGrad.addColorStop(0.68, '#f59e0b');
      bladeGrad.addColorStop(1, '#d97706');
    }

    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = isClone ? '#312e81' : '#451a03';
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-10.5, -13);
    ctx.lineTo(-9.2, -104);
    ctx.lineTo(0, -132);
    ctx.lineTo(9.2, -104);
    ctx.lineTo(10.5, -13);
    ctx.closePath();
    ctx.fill();

    // Right-half metallic bevel shading for sculpted greatsword volume
    if (!isClone) {
      const bevelGrad = ctx.createLinearGradient(0, -13, 10.5, -110);
      bevelGrad.addColorStop(0, 'rgba(245, 158, 11, 0.55)');
      bevelGrad.addColorStop(1, 'rgba(146, 64, 14, 0.65)');
      ctx.fillStyle = bevelGrad;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(0, -131);
      ctx.lineTo(9.1, -104);
      ctx.lineTo(10.4, -13);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp outer rim stroke
    ctx.beginPath();
    ctx.moveTo(-10.5, -13);
    ctx.lineTo(-9.2, -104);
    ctx.lineTo(0, -132);
    ctx.lineTo(9.2, -104);
    ctx.lineTo(10.5, -13);
    ctx.closePath();
    ctx.stroke();

    // Glowing Blue Energy Core down the fuller
    if (!isClone) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.72 * pulse})`;
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, -110);
      ctx.stroke();
      ctx.restore();
    }

    const coreGrad = ctx.createLinearGradient(0, -18, 0, -114);
    if (isClone) {
      coreGrad.addColorStop(0, '#818cf8');
      coreGrad.addColorStop(1, '#e0e7ff');
    } else {
      coreGrad.addColorStop(0, '#0284c7');
      coreGrad.addColorStop(0.55, '#38bdf8');
      coreGrad.addColorStop(1, '#e0f2fe');
    }
    ctx.strokeStyle = coreGrad;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -112);
    ctx.stroke();

    // White plasma center vein
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -118);
    ctx.stroke();

    // Subtle twinkling sparkles around blade edges on dark backgrounds
    if (!isClone) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const sparkWave = 0.5 + 0.5 * Math.sin(t * 5.6 + i * 1.7);
        const sx = (i % 2 === 0 ? -1 : 1) * (12 + (i % 2) * 2.5);
        const sy = -36 - i * 24;
        const sr = 2.6 + sparkWave * 2.4;
        ctx.globalAlpha = 0.35 + sparkWave * 0.55;
        ctx.strokeStyle = i % 2 === 0 ? '#fef08a' : '#bae6fd';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx - sr, sy);
        ctx.lineTo(sx + sr, sy);
        ctx.moveTo(sx, sy - sr);
        ctx.lineTo(sx, sy + sr);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ornate Metallic Gold Winged Crossguard
    const guardGrad = ctx.createLinearGradient(-22, -20, 22, -6);
    if (isClone) {
      guardGrad.addColorStop(0, '#6366f1');
      guardGrad.addColorStop(1, '#312e81');
    } else {
      guardGrad.addColorStop(0, '#fde047');
      guardGrad.addColorStop(0.5, '#f59e0b');
      guardGrad.addColorStop(1, '#b45309');
    }
    ctx.fillStyle = guardGrad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(-22, -23);
    ctx.lineTo(-17.5, -10.5);
    ctx.lineTo(-9.5, -5.5);
    ctx.lineTo(0, -4.5);
    ctx.lineTo(9.5, -5.5);
    ctx.lineTo(17.5, -10.5);
    ctx.lineTo(22, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cyan wing tips & hilt energy gem
    if (!isClone) {
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(-18.5, -18.5, 2.5, 0, Math.PI * 2);
      ctx.arc(18.5, -18.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = isClone ? '#c7d2fe' : '#38bdf8';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(4.6, -12);
    ctx.lineTo(0, -5);
    ctx.lineTo(-4.6, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Grip & glowing gold-cyan diamond pommel
    ctx.fillStyle = isClone ? '#4f46e5' : '#78350f';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-3.4, -4.5, 6.8, 15);
    ctx.strokeRect(-3.4, -4.5, 6.8, 15);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.2, 0.5);
    ctx.lineTo(3.2, 0.5);
    ctx.moveTo(-3.2, 5.5);
    ctx.lineTo(3.2, 5.5);
    ctx.stroke();

    ctx.fillStyle = isClone ? '#818cf8' : '#fde047';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 19);
    ctx.lineTo(5.2, 13);
    ctx.lineTo(0, 8);
    ctx.lineTo(-5.2, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isClone) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 13.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // 1. Multi-color 3-segment Bone Sword (Kiếm Xương)
  if (weapon?.visualId === 'bone_sword' && weapon.boneColors && weapon.boneColors.length >= 3) {
    const cTip = bonePartColor(weapon, 0, '#f1f5f9', isClone);
    const cMid = bonePartColor(weapon, 1, '#60a5fa', isClone);
    const cBase = bonePartColor(weapon, 2, '#ef4444', isClone);

    ctx.lineWidth = 1.3;
    ctx.strokeStyle = outline;

    // Lower blade segment [2]
    ctx.fillStyle = cBase;
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(-3.7, -18);
    ctx.lineTo(3.7, -18);
    ctx.lineTo(4, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Middle blade segment [1]
    ctx.fillStyle = cMid;
    ctx.beginPath();
    ctx.moveTo(-3.7, -18);
    ctx.lineTo(-3.3, -33);
    ctx.lineTo(3.3, -33);
    ctx.lineTo(3.7, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tip segment [0]
    ctx.fillStyle = cTip;
    ctx.beginPath();
    ctx.moveTo(-3.3, -33);
    ctx.lineTo(-2.3, -43);
    ctx.lineTo(0, -52);
    ctx.lineTo(2.6, -42);
    ctx.lineTo(3.3, -33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center ridge highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, -47);
    ctx.stroke();

    // Crossguard & Grip in [2] color
    ctx.fillStyle = cBase;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-8.5, -7, 17, 4.6, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#271e24';
    ctx.fillRect(-2.4, -2.4, 4.8, 8);
    return;
  }

  // 2. Multi-color 5-segment T-shape Bone Greataxe (Đại Đao Xương)
  if (weapon?.visualId === 'bone_greataxe' && weapon.boneColors && weapon.boneColors.length >= 5) {
    const cLeft = bonePartColor(weapon, 0, '#f1f5f9', isClone);
    const cTop = bonePartColor(weapon, 1, '#facc15', isClone);
    const cRight = bonePartColor(weapon, 2, '#f1f5f9', isClone);
    const cUpperShaft = bonePartColor(weapon, 3, '#cbd5e1', isClone);
    const cLowerShaft = bonePartColor(weapon, 4, '#94a3b8', isClone);

    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.55;

    // Lower shaft [4]
    ctx.fillStyle = cLowerShaft;
    ctx.beginPath();
    ctx.roundRect(-2.7, -20, 5.4, 26, 2);
    ctx.fill();
    ctx.stroke();

    // Upper shaft [3]
    ctx.fillStyle = cUpperShaft;
    ctx.beginPath();
    ctx.roundRect(-2.8, -42, 5.6, 22.5, 2);
    ctx.fill();
    ctx.stroke();

    // Left heavy axe crescent [0]
    ctx.fillStyle = cLeft;
    ctx.beginPath();
    ctx.moveTo(-4, -52);
    ctx.quadraticCurveTo(-17, -48, -16, -33);
    ctx.quadraticCurveTo(-9, -32, -4, -37);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right heavy axe crescent [2]
    ctx.fillStyle = cRight;
    ctx.beginPath();
    ctx.moveTo(4, -52);
    ctx.quadraticCurveTo(17, -48, 16, -33);
    ctx.quadraticCurveTo(9, -32, 4, -37);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top center bridge [1]
    ctx.fillStyle = cTop;
    ctx.beginPath();
    ctx.roundRect(-5.5, -53, 11, 15, 2.5);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // 3. Multi-color 4-segment Y-shape Bone Staff (Trượng Hài Cốt)
  if (weapon?.visualId === 'bone_staff' && weapon.boneColors && weapon.boneColors.length >= 4) {
    const cLeft = bonePartColor(weapon, 0, '#60a5fa', isClone);
    const cRight = bonePartColor(weapon, 1, '#60a5fa', isClone);
    const cUpper = bonePartColor(weapon, 2, '#cbd5e1', isClone);
    const cLower = bonePartColor(weapon, 3, '#94a3b8', isClone);

    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;

    // Lower shaft [3]
    ctx.fillStyle = cLower;
    ctx.beginPath();
    ctx.roundRect(-2.4, -20, 4.8, 26, 2);
    ctx.fill();
    ctx.stroke();

    // Upper shaft [2]
    ctx.fillStyle = cUpper;
    ctx.beginPath();
    ctx.roundRect(-2.6, -40, 5.2, 20.5, 2);
    ctx.fill();
    ctx.stroke();

    // Left horn [0]
    ctx.fillStyle = cLeft;
    ctx.beginPath();
    ctx.moveTo(-2.5, -36);
    ctx.quadraticCurveTo(-11, -43, -10.5, -54);
    ctx.quadraticCurveTo(-6, -50, -0.5, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right horn [1]
    ctx.fillStyle = cRight;
    ctx.beginPath();
    ctx.moveTo(2.5, -36);
    ctx.quadraticCurveTo(11, -43, 10.5, -54);
    ctx.quadraticCurveTo(6, -50, 0.5, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floating arcane orb between Y-horns
    if (!isClone) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = weapon.accentColor;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, -49, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  // 4. Long Sword (Kiếm Dài — 2H)
  if (weapon?.visualId === 'bone_long_sword') {
    const cTip = bonePartColor(weapon, 0, '#f1f5f9', isClone);
    const cMid = bonePartColor(weapon, 1, weapon.primaryColor, isClone);
    const cBase = bonePartColor(weapon, 2, weapon.accentColor, isClone);
    const cGuard = bonePartColor(weapon, 3, weapon.accentColor, isClone);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.65;

    ctx.fillStyle = cBase;
    ctx.beginPath();
    ctx.roundRect(-4.6, -24, 9.2, 18, 1.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cMid;
    ctx.beginPath();
    ctx.roundRect(-4.2, -44, 8.4, 21, 1.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cTip;
    ctx.beginPath();
    ctx.moveTo(-4.2, -44);
    ctx.lineTo(-2.5, -58);
    ctx.lineTo(0, -68);
    ctx.lineTo(2.5, -58);
    ctx.lineTo(4.2, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -62);
    ctx.stroke();

    ctx.fillStyle = cGuard;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-12, -8, 24, 5, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#271e24';
    ctx.fillRect(-2.6, -3, 5.2, 11);
    return;
  }

  // 5. Great Sword (Trường Kiếm — 2H heavy)
  if (weapon?.visualId === 'bone_great_sword') {
    const cTip = bonePartColor(weapon, 0, '#f1f5f9', isClone);
    const cMid = bonePartColor(weapon, 1, weapon.primaryColor, isClone);
    const cBase = bonePartColor(weapon, 2, weapon.accentColor, isClone);
    const cGuard = bonePartColor(weapon, 3, weapon.accentColor, isClone);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;

    ctx.fillStyle = cBase;
    ctx.beginPath();
    ctx.roundRect(-6.8, -28, 13.6, 22, 1.8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cMid;
    ctx.beginPath();
    ctx.roundRect(-6.2, -52, 12.4, 25, 1.6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cTip;
    ctx.beginPath();
    ctx.moveTo(-6.2, -52);
    ctx.lineTo(-3.4, -68);
    ctx.lineTo(0, -78);
    ctx.lineTo(3.4, -68);
    ctx.lineTo(6.2, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -70);
    ctx.stroke();

    ctx.fillStyle = cGuard;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-15, -9, 30, 6, 2.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#271e24';
    ctx.fillRect(-3.2, -3, 6.4, 13);
    ctx.fillStyle = cGuard;
    ctx.beginPath();
    ctx.arc(0, 11.5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // 6. Spear (Thương — 2H long reach)
  if (weapon?.visualId === 'bone_spear') {
    const cHead = bonePartColor(weapon, 0, '#f1f5f9', isClone);
    const cCollar = bonePartColor(weapon, 1, weapon.accentColor, isClone);
    const cShaft = bonePartColor(weapon, 2, weapon.primaryColor, isClone);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;

    ctx.fillStyle = cShaft;
    ctx.beginPath();
    ctx.roundRect(-2.4, -56, 4.8, 72, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cCollar;
    ctx.beginPath();
    ctx.roundRect(-5.2, -58, 10.4, 5.2, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cHead;
    ctx.beginPath();
    ctx.moveTo(-6, -58);
    ctx.lineTo(-2.5, -74);
    ctx.lineTo(0, -84);
    ctx.lineTo(2.5, -74);
    ctx.lineTo(6, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // 7. Bow (Cung — 2H ranged)
  if (weapon?.visualId === 'bone_bow') {
    const cTop = bonePartColor(weapon, 0, weapon.accentColor, isClone);
    const cGrip = bonePartColor(weapon, 2, weapon.primaryColor, isClone);
    ctx.save();
    ctx.translate(4, -6);
    // Bowstring
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2, -26);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-2, 26);
    ctx.stroke();

    // Curved bone bow limbs
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -26);
    ctx.quadraticCurveTo(18, 0, -2, 26);
    ctx.stroke();

    ctx.strokeStyle = cTop;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-2, -26);
    ctx.quadraticCurveTo(18, 0, -2, 26);
    ctx.stroke();

    // Grip wrap
    ctx.fillStyle = cGrip;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(5.2, -5.5, 5.2, 11, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Default Sword Rendering
  const bladeLen = weapon ? 46 : 33;
  const bladeW = weapon ? 7.2 : 5.2;
  const bladeMain = isClone ? '#4338ca' : weapon ? weapon.primaryColor : '#94a3b8';
  const bladeEdge = isClone ? '#a5b4fc' : weapon ? weapon.accentColor : '#f1f5f9';
  const hiltCol = isClone ? '#818cf8' : weapon ? weapon.accentColor : '#64748b';

  if (weapon) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = bladeEdge;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = bladeW + 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, -bladeLen);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = bladeMain;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-bladeW * 0.5, -4);
  ctx.lineTo(-bladeW * 0.38, -bladeLen + 7);
  ctx.lineTo(0, -bladeLen - 5);
  ctx.lineTo(bladeW * 0.48, -bladeLen + 8);
  ctx.lineTo(bladeW * 0.5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = bladeEdge;
  ctx.lineWidth = weapon ? 1.8 : 1.1;
  ctx.beginPath();
  ctx.moveTo(bladeW * 0.34, -6);
  ctx.lineTo(bladeW * 0.34, -bladeLen + 8);
  ctx.lineTo(0, -bladeLen - 3);
  ctx.stroke();

  // Crossguard
  ctx.fillStyle = hiltCol;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-8, -6, 16, 4.4, 2);
  ctx.fill();
  ctx.stroke();

  // Grip
  ctx.fillStyle = '#271e24';
  ctx.fillRect(-2.4, -1.6, 4.8, 7.5);
}

function drawShieldOnLeftArm(
  ctx: CanvasRenderingContext2D,
  shield: EquipmentItem,
  isClone: boolean
) {
  // Centered snugly over the forearm/hand (local forearm spans y=3..16 centered at x=0)
  ctx.save();
  ctx.translate(0, 11.5);
  ctx.rotate(0.04);

  if (shield.redGlow && !isClone) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const outline = INK_COOL;
  const l0 = bonePartColor(shield, 0, shield.primaryColor, isClone);
  const l1 = bonePartColor(shield, 1, shield.primaryColor, isClone);
  const l2 = bonePartColor(shield, 2, shield.primaryColor, isClone);
  const r0 = bonePartColor(shield, 3, shield.accentColor, isClone);
  const r1 = bonePartColor(shield, 4, shield.accentColor, isClone);
  const r2 = bonePartColor(shield, 5, shield.accentColor, isClone);

  ctx.fillStyle = '#334155';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-1.8, -10.5, 3.6, 21, 1.5);
  ctx.fill();
  ctx.stroke();

  const leftCols = [l0, l1, l2];
  const rightCols = [r0, r1, r2];
  for (let row = 0; row < 3; row++) {
    const ry = -9.5 + row * 6.2;
    const taper = row === 2 ? 1.5 : 0;

    ctx.fillStyle = leftCols[row];
    ctx.beginPath();
    ctx.roundRect(-8.2 + taper, ry, 6.5 - taper, 5.4, 1.4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = rightCols[row];
    ctx.beginPath();
    ctx.roundRect(1.7, ry, 6.5 - taper, 5.4, 1.4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawHeavyShieldInFront(
  ctx: CanvasRenderingContext2D,
  shield: EquipmentItem,
  isClone: boolean,
  breathe: number
) {
  ctx.save();
  ctx.translate(10, -34 + breathe * 0.6);

  if (shield.redGlow && !isClone) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const outline = INK_COOL;
  const rimCol = bonePartColor(shield, 0, shield.primaryColor, isClone);
  const plateCol = bonePartColor(shield, 4, shield.accentColor, isClone);
  const crossCol = bonePartColor(shield, 1, shield.primaryColor, isClone);
  const bossCol = bonePartColor(shield, 6, shield.accentColor, isClone);

  ctx.fillStyle = rimCol;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.roundRect(-14.5, -28, 29, 54, 4.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = plateCol;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-10.5, -23, 21, 44, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = crossCol;
  ctx.fillRect(-2.6, -28, 5.2, 54);
  ctx.strokeRect(-2.6, -28, 5.2, 54);
  ctx.fillRect(-14.5, -4, 29, 5.2);
  ctx.strokeRect(-14.5, -4, 29, 5.2);

  ctx.fillStyle = bossCol;
  ctx.beginPath();
  ctx.arc(0, -1.4, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-11.5, -24);
  ctx.lineTo(-11.5, 22);
  ctx.stroke();

  ctx.restore();
}

function drawSpellbookInHand(
  ctx: CanvasRenderingContext2D,
  book: EquipmentItem,
  isClone: boolean,
  elapsed: number
) {
  ctx.save();
  ctx.translate(0, 14 + Math.sin(elapsed * 4) * 1.4);
  ctx.rotate(-0.14);

  const cover = bonePartColor(book, 0, book.primaryColor, isClone);
  const trim = bonePartColor(book, 1, book.accentColor, isClone);

  if (!isClone) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = book.accentColor;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = cover;
  ctx.strokeStyle = INK_COOL;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-7, -9, 14, 18, 2);
  ctx.fill();
  ctx.stroke();

  // Spine
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-7, -9, 3.6, 18);

  // Rune emblem
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(1.5, -4);
  ctx.lineTo(4.2, 0);
  ctx.lineTo(1.5, 4);
  ctx.lineTo(-1.2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawLayeredHero(opts: DrawLayeredHeroOpts) {
  const {
    ctx,
    equipped,
    pose,
    walkPhase,
    elapsed,
    attackProg,
    activeAttackStep,
    castTimer,
    castColor,
    hitFlash = 0,
    isClone = false,
    gender = 'male',
    appearance,
    npcHairStyle,
    npcFaceStyle,
    beardStyle,
    hatStyle,
    heldItem,
    bodyBuild,
    accessory,
    accessories,
    bald = false,
    skinColor: customSkinColor,
    accentColor,
    isNpc = false,
    strictCustomAppearance = false,
  } = opts;
  const isFemale = gender === 'female';
  const app: CharacterAppearance =
    appearance ?? (isFemale ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE);
  const metrics = getBodyMetrics(bodyBuild);
  const accSet = collectNpcAccessories(accessory, accessories);
  if (hatStyle && hatStyle !== 'none' && hatStyle !== 'merchant_cap') {
    accSet.add(hatStyle);
  }
  const effectiveHairStyle: any = strictCustomAppearance
    ? npcHairStyle
    : (npcHairStyle ?? app.hairStyle);
  const effectiveFaceStyle: any = strictCustomAppearance
    ? npcFaceStyle
    : (npcFaceStyle ?? app.faceStyle);

  const armor = equipped.armor;
  const helmet = equipped.helmet;
  const rightHand = equipped.rightHand;
  const leftHand = equipped.leftHand;
  const isHandShieldOrBook = (it: EquipmentItem | null) =>
    isSmallShieldItem(it) || isHeavyShieldItem(it) || isSpellbookItem(it);
  const weapon =
    rightHand && !isHandShieldOrBook(rightHand)
      ? rightHand
      : leftHand && !isHandShieldOrBook(leftHand)
        ? leftHand
        : null;
  const offHandShield =
    isSmallShieldItem(leftHand) ? leftHand : isSmallShieldItem(rightHand) ? rightHand : null;
  const heavyShield =
    isHeavyShieldItem(leftHand) ? leftHand : isHeavyShieldItem(rightHand) ? rightHand : null;
  const spellbook =
    isSpellbookItem(leftHand) ? leftHand : isSpellbookItem(rightHand) ? rightHand : null;
  const cape = equipped.cape;
  const ring = equipped.ring;

  const isRunning = pose === 'run';
  const isWindup = pose === 'windup';
  const isStrike = pose === 'strike';
  const isCast = pose === 'cast' || castTimer > 0;
  const stride = isRunning ? Math.sin(walkPhase) : 0;
  const breathe = Math.sin(elapsed * 3.2) * 0.9;
  const torsoBob = isRunning ? Math.abs(Math.sin(walkPhase)) * 2.2 : 0;
  const effectiveBreathe = breathe + torsoBob;

  ctx.save();

  // Avoid slow ctx.filter readbacks on mobile browsers; use lightweight alpha/overlay instead
  if (isClone) {
    ctx.globalAlpha = 0.78;
  }

  // =========================================================================
  // UNIFIED ANIME CHIBI 2D V-LINE RIG (Tỷ lệ 1:2.5 · Viền mảnh nâu/xám đậm)
  // =========================================================================
  const outline = INK_WARM;
  const armOutline = armor ? INK_COOL : INK_WARM;
  const skinColor = customSkinColor || '#fcedea';
  const skinShadow = customSkinColor ? 'rgba(0,0,0,0.22)' : '#e6c2b5';
  const shirtFill = '#ffffff';

  const headTilt = isWindup ? -0.06 : isStrike ? 0.08 : isRunning ? 0.04 : 0;
  const headOffsetX = metrics.headOffsetXExtra;
  const headOffsetY = effectiveBreathe * 1.15 + metrics.headOffsetYExtra;

  if (metrics.bodyScaleX !== 1 || metrics.bodyScaleY !== 1) {
    ctx.scale(metrics.bodyScaleX, metrics.bodyScaleY);
  }

  // 1. Áo choàng / Phụ kiện lưng
  if (cape) {
    drawAnimeCape(ctx, cape, elapsed, isRunning, effectiveBreathe);
  }
  if (accSet.size > 0) {
    drawNpcBackAccessories(
      ctx,
      accSet,
      metrics,
      effectiveBreathe,
      elapsed,
      isRunning,
      app.outfitColor || shirtFill,
      accentColor
    );
  }

  // 1b. Tóc sau tách lớp Anime Chibi 2D (cached offscreen static sprite)
  const cachedHairBack = getCachedHairBackCanvas(
    metrics.headScale,
    app.hairColor || '#1f1726',
    effectiveHairStyle,
    bald
  );
  if (cachedHairBack) {
    ctx.save();
    ctx.translate(headOffsetX, headOffsetY);
    ctx.rotate(headTilt);
    ctx.drawImage(
      cachedHairBack,
      HEAD_BACK_BOUNDS.left,
      HEAD_BACK_BOUNDS.top,
      HEAD_BACK_BOUNDS.w,
      HEAD_BACK_BOUNDS.h
    );
    ctx.restore();
  } else if (!bald && effectiveHairStyle && effectiveHairStyle !== 'side_balding') {
    drawAnimeChibiHairBack(
      ctx,
      headOffsetX,
      headOffsetY,
      headTilt,
      metrics.headScale,
      app.hairColor || '#1f1726',
      effectiveHairStyle,
      bald,
      0,
      false
    );
  }

  // 2. Chân, Giày & Trang phục dưới
  drawNoviceOrCustomOutfit(
    ctx,
    breathe,
    stride,
    isFemale,
    outline,
    skinColor,
    skinShadow,
    app,
    metrics,
    accentColor,
    armor
  );

  // 3. Tay trái
  ctx.save();
  const leftArmRot = isCast ? -1.45 : isStrike ? -0.75 : stride * 0.45;
  ctx.translate(-metrics.armOffsetX, -49 + effectiveBreathe);
  ctx.rotate(leftArmRot);
  ctx.scale(metrics.armWidthScale, 1);
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = armOutline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-2.6, 3, 5.2, 13, 2.4);
  ctx.fill();
  ctx.stroke();

  if (armor) {
    ctx.fillStyle = armor.primaryColor || '#64748b';
    ctx.beginPath();
    ctx.roundRect(-2.9, 3.5, 5.8, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-1.5, 4.5, 3, 2);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 9.5, 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = armor ? (armor.primaryColor || '#475569') : (app.outfitColor || shirtFill);
  ctx.beginPath();
  ctx.roundRect(-3.6, -1.5, 7.2, 7.5, 2.8);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 24, 38, 0.14)';
  ctx.fillRect(-3.2, 3.2, 6.4, 2.2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(35, 30, 48, 0.24)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-2.2, 2.0);
  ctx.quadraticCurveTo(0, 3.0, 2.2, 1.8);
  ctx.stroke();

  if (ring) {
    ctx.fillStyle = ring.accentColor;
    ctx.beginPath();
    ctx.arc(0, 14.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    if (isCast) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = castColor || ring.accentColor;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(0, 14.5, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (offHandShield) {
    drawShieldOnLeftArm(ctx, offHandShield, isClone);
  }
  if (spellbook) {
    drawSpellbookInHand(ctx, spellbook, isClone, elapsed);
  }
  ctx.restore();

  // 4. Thân áo & Giáp ngực cel-shading
  drawCustomTorso(ctx, effectiveBreathe, outline, skinShadow, isFemale, app, metrics, accentColor, armor);

  if (accSet.size > 0) {
    drawNpcTorsoAccessories(ctx, accSet, metrics, effectiveBreathe, elapsed, accentColor);
  }

  // 5. Tay phải + Vũ khí / Vật phẩm cầm tay
  ctx.save();
  ctx.translate(metrics.armOffsetX - 0.1, -49 + effectiveBreathe);
  let armAngle = -0.35 - stride * 0.4;
  if (isWindup) {
    armAngle = -1.7;
  } else if (isStrike) {
    const dir = activeAttackStep === 1 ? -1 : 1;
    armAngle = (-0.75 + attackProg * 2.45) * dir;
  } else if (isCast) {
    armAngle = -1.35;
  }
  ctx.rotate(armAngle);
  ctx.scale(metrics.armWidthScale, 1);

  ctx.fillStyle = skinColor;
  ctx.strokeStyle = armOutline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-2.6, 3, 5.2, 13, 2.4);
  ctx.fill();
  ctx.stroke();

  if (armor) {
    ctx.fillStyle = armor.primaryColor || '#64748b';
    ctx.beginPath();
    ctx.roundRect(-2.9, 3.5, 5.8, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-1.5, 4.5, 3, 2);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 9.5, 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = armor ? (armor.primaryColor || '#475569') : (app.outfitColor || shirtFill);
  ctx.beginPath();
  ctx.roundRect(-3.6, -1.5, 7.2, 7.5, 2.8);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 24, 38, 0.14)';
  ctx.fillRect(-3.2, 3.2, 6.4, 2.2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(35, 30, 48, 0.24)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-2.2, 2.0);
  ctx.quadraticCurveTo(0, 3.0, 2.2, 1.8);
  ctx.stroke();

  if (weapon) {
    ctx.translate(0, 14);
    ctx.rotate(0.52);
    drawWeaponInHand(ctx, weapon, isClone);
  } else if (isNpc && heldItem && heldItem !== 'none' && heldItem !== 'sword') {
    ctx.translate(0, 13);
    ctx.rotate(0.32);
    drawNpcHeldItemInHand(ctx, heldItem, elapsed, accentColor);
  } else if (isNpc && heldItem === 'sword') {
    ctx.translate(0, 14);
    ctx.rotate(0.52);
    drawWeaponInHand(ctx, null, isClone);
  } else if (isNpc && accSet.has('staff')) {
    ctx.translate(0, 13);
    ctx.rotate(0.32);
    drawNpcStaffInHand(ctx, accentColor);
  } else if (!isNpc && (isRunning || isWindup || isStrike || isCast)) {
    ctx.translate(0, 14);
    ctx.rotate(0.52);
    drawWeaponInHand(ctx, weapon, isClone);
  }
  ctx.restore();

  // 6. Đầu, Mặt, Tóc trước, Mũ giáp & Phụ kiện đầu (cached offscreen static sprite)
  const cachedHeadFront = getCachedHeadFrontCanvas(
    metrics.headScale,
    skinColor,
    app.hairColor || '#1f1726',
    effectiveFaceStyle,
    effectiveHairStyle,
    bald,
    isFemale,
    helmet,
    accSet,
    accentColor,
    app.outfitColor,
    beardStyle,
    hatStyle
  );
  if (cachedHeadFront) {
    ctx.save();
    ctx.translate(headOffsetX, headOffsetY);
    ctx.rotate(headTilt);
    ctx.drawImage(
      cachedHeadFront,
      HEAD_FRONT_BOUNDS.left,
      HEAD_FRONT_BOUNDS.top,
      HEAD_FRONT_BOUNDS.w,
      HEAD_FRONT_BOUNDS.h
    );
    ctx.restore();
  } else {
    drawAnimeChibiHead(
      ctx,
      headOffsetX,
      headOffsetY,
      headTilt,
      metrics.headScale,
      skinColor,
      app.hairColor || '#1f1726',
      effectiveFaceStyle,
      effectiveHairStyle,
      bald,
      isFemale,
      0,
      false,
      Boolean(helmet)
    );
    if (helmet) {
      drawAnimeHelmetOverlay(ctx, helmet, headOffsetX, headOffsetY, headTilt);
    }
    if (
      accSet.size > 0 ||
      (beardStyle && beardStyle !== 'none') ||
      hatStyle === 'merchant_cap'
    ) {
      drawNpcHeadAccessories(
        ctx,
        accSet,
        headOffsetX,
        headOffsetY,
        headTilt,
        metrics.headScale,
        app.hairColor || '#1f1726',
        0,
        accentColor,
        app.outfitColor,
        beardStyle,
        hatStyle
      );
    }
  }

  if (heavyShield) {
    drawHeavyShieldInFront(ctx, heavyShield, isClone, effectiveBreathe);
  }

  // Lightweight hit-flash & clone tint without expensive ctx.filter readbacks
  if (hitFlash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, hitFlash * 2.2)})`;
    ctx.beginPath();
    ctx.ellipse(0, -48 + effectiveBreathe * 0.5, 22, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (isClone) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(99, 102, 241, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, -48 + effectiveBreathe * 0.5, 22, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawHeroPortraitCanvas(
  canvas: HTMLCanvasElement,
  equipped: Record<EquipSlotKey, EquipmentItem | null>,
  elapsed = 0,
  gender: CharacterGender = 'male',
  appearance?: CharacterAppearance,
  framing: 'full' | 'bust' = 'full'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, gender === 'female' ? '#362738' : '#26323e');
  bg.addColorStop(0.65, '#151d26');
  bg.addColorStop(1, '#0d1218');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (framing === 'bust') {
    // Khung cận cảnh nửa thân trên cho ảnh chân dung HUD sắc nét rõ mặt, mắt & tóc
    const scale = w / 64;
    ctx.translate(w * 0.5, h * 1.6);
    ctx.scale(scale, scale);
  } else {
    const scale = w / 108;
    ctx.translate(w * 0.5, h * 0.94);
    ctx.scale(scale, scale);
  }
  drawLayeredHero({
    ctx,
    equipped,
    pose: 'idle',
    walkPhase: 0,
    elapsed,
    attackProg: 0,
    activeAttackStep: 0,
    castTimer: 0,
    castColor: '#fb7185',
    gender,
    appearance,
  });
  ctx.restore();
}
