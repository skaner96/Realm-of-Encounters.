import type {
  CharacterAppearance,
  CharacterGender,
  EquipSlotKey,
  EquipmentItem,
  FaceStyleId,
  HairStyleId,
  HeroPose,
  NpcAccessoryId,
  NpcBodyBuildId,
  OutfitStyleId,
  PlayerState,
  PlayerStatsBreakdown,
  SkillRarity,
} from './types.ts';
import {
  DEFAULT_APPEARANCE_FEMALE,
  DEFAULT_APPEARANCE_MALE,
} from './types.ts';
import { requestQueuedImage } from './assetLoader.ts';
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

// ==================== ORIGINAL ANIME-CHIBI HERO SPRITE ASSETS ====================
interface SpriteEntry {
  img: HTMLImageElement;
  ready: boolean;
}

const spriteListeners = new Set<() => void>();

function loadHeroAsset(src: string, priority: number): SpriteEntry {
  const entry: SpriteEntry = {
    img: {} as HTMLImageElement,
    ready: false,
  };
  if (typeof Image !== 'undefined') {
    entry.img = requestQueuedImage(src, priority, (ok) => {
      if (ok) {
        entry.ready = true;
        spriteListeners.forEach((fn) => fn());
      }
    });
  }
  return entry;
}

const HERO_FULL_POSES: Record<HeroPose, SpriteEntry> = {
  idle: loadHeroAsset('/sprites/test_hero.png', 0),
  run: loadHeroAsset('/sprites/hero_run.png', 1),
  windup: loadHeroAsset('/sprites/hero_windup.png', 1),
  strike: loadHeroAsset('/sprites/hero_strike.png', 1),
  cast: loadHeroAsset('/sprites/hero_cast.png', 1),
};

const HERO_HEAD_IDLE = loadHeroAsset('/sprites/hero_head_idle.png', 0);
const HERO_HEAD_RUN = loadHeroAsset('/sprites/hero_head_run.png', 1);

export function subscribeHeroSpritesLoaded(cb: () => void): () => void {
  spriteListeners.add(cb);
  return () => {
    spriteListeners.delete(cb);
  };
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
  bodyBuild?: NpcBodyBuildId;
  accessory?: NpcAccessoryId;
  accessories?: NpcAccessoryId[];
  bald?: boolean;
  skinColor?: string;
  accentColor?: string;
  isNpc?: boolean;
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
        shoulderHalfW: 7.4,
        waistHalfW: 6.9,
        midHalfW: 7.6,
        bellyBulge: 0.2,
        legSpacing: 4.1,
        legWidthScale: 0.84,
        armOffsetX: 8.3,
        armWidthScale: 0.86,
        bodyScaleX: 0.94,
        bodyScaleY: 1.04,
        headOffsetXExtra: 0,
        headOffsetYExtra: -2,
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
        shoulderHalfW: 8.4,
        waistHalfW: 8.4,
        midHalfW: 9.2,
        bellyBulge: 1.0,
        legSpacing: 4.4,
        legWidthScale: 0.9,
        armOffsetX: 9.1,
        armWidthScale: 0.9,
        bodyScaleX: 0.8,
        bodyScaleY: 0.78,
        headOffsetXExtra: 0,
        headOffsetYExtra: 2.5,
        headScale: 1.0,
      };
    default:
      return {
        shoulderHalfW: 9.5,
        waistHalfW: 9.4,
        midHalfW: 10.8,
        bellyBulge: 0,
        legSpacing: 5.3,
        legWidthScale: 1.0,
        armOffsetX: 10.3,
        armWidthScale: 1.0,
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

function drawHeroHairBack(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  isRunning: boolean,
  breathe: number,
  headOffsetX = 0,
  appearance?: CharacterAppearance,
  isFemale = false
) {
  const app = appearance ?? (isFemale ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE);
  const hairColor = app.hairColor || '#1f1726';
  const outline = '#0f0b14';
  const sway = Math.sin(elapsed * (isRunning ? 9 : 2.6)) * (isRunning ? 5.5 : 2.4);
  const trailX = isRunning ? -10 : -2;

  ctx.save();
  ctx.translate(headOffsetX, breathe);
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;

  if (app.hairStyle === 'ponytail') {
    // Flowing anime ponytail trailing back
    ctx.beginPath();
    ctx.moveTo(-10, -78);
    ctx.quadraticCurveTo(-24 + trailX, -62, -21 + sway + trailX, -30);
    ctx.quadraticCurveTo(-15 + sway + trailX, -20, -7 + sway * 0.6, -26);
    ctx.quadraticCurveTo(-10, -48, -6, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Opposite side lock
    ctx.beginPath();
    ctx.moveTo(9, -76);
    ctx.quadraticCurveTo(19, -58, 16 + sway * 0.45, -36);
    ctx.quadraticCurveTo(11, -30, 8, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sheen highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-13, -72);
    ctx.quadraticCurveTo(-20 + trailX * 0.6, -56, -16 + sway * 0.7 + trailX * 0.6, -36);
    ctx.stroke();
  } else if (app.hairStyle === 'long') {
    // Long cascading locks falling past shoulders
    ctx.beginPath();
    ctx.moveTo(-12, -76);
    ctx.quadraticCurveTo(-28 + trailX, -50, -24 + sway * 1.2 + trailX, -16);
    ctx.quadraticCurveTo(-16 + sway, -10, -10 + sway * 0.5, -20);
    ctx.quadraticCurveTo(-14, -46, -8, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -76);
    ctx.quadraticCurveTo(24, -50, 20 + sway * 0.9, -16);
    ctx.quadraticCurveTo(14 + sway * 0.5, -10, 8, -20);
    ctx.quadraticCurveTo(12, -46, 6, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, -70);
    ctx.quadraticCurveTo(-22, -48, -18 + sway, -24);
    ctx.stroke();
  } else if (app.hairStyle === 'spiky') {
    // Wild jagged anime spikes flaring outward
    ctx.beginPath();
    ctx.moveTo(-10, -74);
    ctx.lineTo(-24 + trailX, -66);
    ctx.lineTo(-18 + trailX * 0.6, -56);
    ctx.lineTo(-26 + trailX * 0.8 + sway * 0.4, -44);
    ctx.lineTo(-16, -42);
    ctx.lineTo(-20 + sway * 0.5, -30);
    ctx.lineTo(-9, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -74);
    ctx.lineTo(24, -64);
    ctx.lineTo(18, -54);
    ctx.lineTo(26 + sway * 0.3, -42);
    ctx.lineTo(15, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (app.hairStyle === 'bun') {
    // High warrior topknot / bun with hairpin
    ctx.beginPath();
    ctx.arc(0, -96 + sway * 0.2, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hairpin
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-16, -98);
    ctx.lineTo(16, -93);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(-16, -98, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic short: neat nape silhouette
    ctx.beginPath();
    ctx.moveTo(-10, -72);
    ctx.quadraticCurveTo(-18 + trailX * 0.4, -58, -14, -48);
    ctx.lineTo(-8, -49);
    ctx.quadraticCurveTo(-10, -60, -6, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(9, -72);
    ctx.quadraticCurveTo(16, -58, 13, -48);
    ctx.lineTo(7, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawHeroHairFront(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  isRunning: boolean,
  breathe: number,
  headOffsetX = 0,
  headTilt = 0,
  appearance?: CharacterAppearance,
  isFemale = false
) {
  const app = appearance ?? (isFemale ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE);
  const hairColor = app.hairColor || '#1f1726';
  const outline = '#0f0b14';
  const flutter = Math.sin(elapsed * (isRunning ? 10 : 3.2)) * (isRunning ? 4.2 : 1.8);

  ctx.save();
  ctx.translate(headOffsetX, breathe);
  ctx.rotate(headTilt);

  // Ponytail ribbon (if ponytail)
  if (app.hairStyle === 'ponytail') {
    ctx.fillStyle = isFemale ? '#e11d48' : '#3b82f6';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    // Loops
    ctx.beginPath();
    ctx.moveTo(-11, -83);
    ctx.quadraticCurveTo(-23, -92, -21, -78);
    ctx.quadraticCurveTo(-17, -75, -11, -83);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-11, -83);
    ctx.quadraticCurveTo(-4, -95, 2, -85);
    ctx.quadraticCurveTo(-3, -79, -11, -83);
    ctx.fill();
    ctx.stroke();

    // Tails
    ctx.beginPath();
    ctx.moveTo(-12, -81);
    ctx.quadraticCurveTo(-24, -71, -28 + flutter, -58);
    ctx.lineTo(-22 + flutter, -61);
    ctx.quadraticCurveTo(-17, -70, -10, -80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Front bangs / locks tinted with chosen hairColor
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;

  if (hairColor.toLowerCase() !== '#1f1726') {
    ctx.save();
    ctx.globalAlpha = 0.58;
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-18, -74);
    ctx.quadraticCurveTo(-18, -94, 0, -94);
    ctx.quadraticCurveTo(18, -94, 18, -74);
    ctx.quadraticCurveTo(9, -80, 0, -73);
    ctx.quadraticCurveTo(-9, -80, -18, -74);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (app.hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-14, -84);
    ctx.lineTo(-10, -73);
    ctx.lineTo(-5, -81);
    ctx.lineTo(0, -71);
    ctx.lineTo(5, -80);
    ctx.lineTo(11, -72);
    ctx.lineTo(15, -83);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (app.hairStyle === 'long' || isFemale) {
    // Face-framing side bangs
    ctx.beginPath();
    ctx.moveTo(-18, -82);
    ctx.quadraticCurveTo(-23, -68, -21, -54);
    ctx.quadraticCurveTo(-17, -59, -15, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, -82);
    ctx.quadraticCurveTo(21, -68, 19, -54);
    ctx.quadraticCurveTo(15, -59, 13, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (app.hairStyle === 'bun') {
    // Samurai sideburns
    ctx.beginPath();
    ctx.moveTo(-16, -78);
    ctx.lineTo(-18, -60);
    ctx.lineTo(-14, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, -78);
    ctx.lineTo(18, -60);
    ctx.lineTo(14, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic neat bangs tips
    ctx.beginPath();
    ctx.moveTo(-14, -82);
    ctx.quadraticCurveTo(-11, -74, -8, -72);
    ctx.quadraticCurveTo(-7, -78, -5, -82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(14, -82);
    ctx.quadraticCurveTo(11, -74, 8, -72);
    ctx.quadraticCurveTo(7, -78, 5, -82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Subtle hair highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -84, 8, -0.6, 0.4);
  ctx.stroke();

  ctx.restore();
}

function drawHeroFaceAccent(
  ctx: CanvasRenderingContext2D,
  breathe: number,
  headOffsetX = 0,
  headTilt = 0,
  faceStyle: FaceStyleId = 'resolute'
) {
  ctx.save();
  ctx.translate(headOffsetX, breathe);
  ctx.rotate(headTilt);

  const eyeColor =
    faceStyle === 'calm'
      ? '#38bdf8'
      : faceStyle === 'sharp'
      ? '#f59e0b'
      : faceStyle === 'mystic'
      ? '#c084fc'
      : faceStyle === 'fierce'
      ? '#10b981'
      : '#ef4444'; // resolute / crimson default

  // Eye iris vibrant glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = eyeColor;
  ctx.globalAlpha = 0.55;

  // Left eye iris
  ctx.beginPath();
  ctx.ellipse(-14.5, -63.5, 4.2, 5.2, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Right eye iris
  ctx.beginPath();
  ctx.ellipse(14.5, -63.5, 4.2, 5.2, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Mystic rune mark or sharp glint
  if (faceStyle === 'mystic') {
    ctx.fillStyle = '#e879f9';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(0, -70, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (faceStyle === 'fierce') {
    // Battle scar mark on cheek
    ctx.restore();
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(11, -58);
    ctx.lineTo(17, -54);
    ctx.stroke();
    ctx.save();
  }
  ctx.restore();

  // Sharp pupil glint
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-16, -65, 1.3, 0, Math.PI * 2);
  ctx.arc(13, -65, 1.3, 0, Math.PI * 2);
  ctx.fill();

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
  accentColor?: string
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

  // 1. Legs & Footwear
  const leftLegX = -m.legSpacing - stride * 7.5;
  const rightLegX = m.legSpacing + stride * 7.5;
  const leftLegY = -14 - Math.max(0, stride) * 3.5;
  const rightLegY = -14 - Math.max(0, -stride) * 3.5;

  const drawLeg = (lx: number, ly: number, isBack: boolean) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.scale(m.legWidthScale, 1);
    ctx.fillStyle = isBack ? skinShadow : skinColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;

    if (outfitStyle === 'hunter' || outfitStyle === 'noble') {
      // High leather boots
      ctx.fillStyle = outfitStyle === 'noble' ? '#1e1b24' : '#451a03';
      ctx.beginPath();
      ctx.roundRect(-3.4, 0, 6.8, 14, 2.5);
      ctx.fill();
      ctx.stroke();
      // Buckle
      ctx.strokeStyle = accentColor || '#f59e0b';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-2.8, 3, 5.6, 2.5);
    } else if (outfitStyle === 'wanderer' || outfitStyle === 'ronin') {
      // Shin wraps / martial gaiters
      ctx.beginPath();
      ctx.roundRect(-2.8, 1, 5.6, 10, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.1;
      for (let yb = 3; yb <= 9; yb += 3) {
        ctx.beginPath();
        ctx.moveTo(-2.6, yb);
        ctx.lineTo(2.6, yb + 1);
        ctx.stroke();
      }
      // Martial sandal
      ctx.fillStyle = '#27232b';
      ctx.beginPath();
      ctx.roundRect(-3.6, 9, 8.2, 5, 2.2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Novice bare calf & athletic shoe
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

    // Trousers/shorts cuff
    ctx.fillStyle = isBack ? shadeColor : mainColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-4.8, -6.5);
    ctx.lineTo(4.8, -6.5);
    ctx.lineTo(5.6, 3.2);
    ctx.lineTo(-5.4, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawLeg(leftLegX, leftLegY, true);
  drawLeg(rightLegX, rightLegY, false);

  // 2. Waistband / Skirt / Sash
  const wHW = m.waistHalfW;
  const bellyDrop = m.bellyBulge > 3 ? 2.4 : 0;
  if (isFemale && outfitStyle === 'novice') {
    ctx.fillStyle = mainColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-wHW * 0.96, -26 + breathe);
    ctx.lineTo(wHW * 0.96, -26 + breathe);
    ctx.lineTo(wHW * 1.4, -14 + breathe);
    ctx.quadraticCurveTo(0, -11 + bellyDrop + breathe, -wHW * 1.4, -14 + breathe);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pleat lines
    ctx.strokeStyle = accentColor || '#f472b6';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-wHW * 0.52, -24 + breathe);
    ctx.lineTo(-wHW * 0.72, -14 + breathe);
    ctx.moveTo(0, -24 + breathe);
    ctx.lineTo(0, -13.5 + bellyDrop + breathe);
    ctx.moveTo(wHW * 0.52, -24 + breathe);
    ctx.lineTo(wHW * 0.72, -14 + breathe);
    ctx.stroke();
  } else if (outfitStyle === 'wanderer' || outfitStyle === 'ronin') {
    // Wide Obi sash belt
    ctx.fillStyle = accentColor || (outfitStyle === 'ronin' ? '#0f172a' : '#78350f');
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-(wHW + 0.4), -27 + breathe, (wHW + 0.4) * 2, 9 + bellyDrop * 0.5, 3 + bellyDrop * 0.4);
    ctx.fill();
    ctx.stroke();
    // Sash knot & hanging cord
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, -23 + breathe + bellyDrop * 0.4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -20 + breathe + bellyDrop * 0.4);
    ctx.lineTo(-3, -11 + breathe);
    ctx.moveTo(0, -20 + breathe + bellyDrop * 0.4);
    ctx.lineTo(2, -9 + breathe);
    ctx.stroke();
  } else {
    // Waistband
    ctx.fillStyle = accentColor || mainColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-(wHW - 0.2), -26 + breathe, (wHW - 0.2) * 2, 8 + bellyDrop * 0.4, 3);
    ctx.fill();
    ctx.stroke();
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
  accentColor?: string
) {
  const app = appearance ?? (isFemale ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE);
  const outfitStyle = app.outfitStyle || 'novice';
  const mainColor = app.outfitColor || (isFemale ? '#fce7f3' : '#ffffff');
  const m = metrics ?? getBodyMetrics();

  ctx.save();
  ctx.translate(0, breathe);

  // Neck
  ctx.fillStyle = skinShadow;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  const neckHW = m.bellyBulge >= 7 ? 4.2 : 3.2;
  ctx.fillRect(-neckHW, -59, neckHW * 2, 8);
  ctx.strokeRect(-neckHW, -59, neckHW * 2, 8);

  // Main Tunic / Coat Body (supports slim / athletic / chubby / belly / fat silhouettes)
  ctx.fillStyle = mainColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (m.bellyBulge > 2.5) {
    // Rounded potbelly / chubby / fat torso curve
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
  ctx.stroke();

  // Subtle belly contour highlight & bottom crease for pronounced belly / fat builds
  if (m.bellyBulge >= 5.5) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -34, m.midHalfW * 0.62, 0.38, Math.PI - 0.38);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.ellipse(-2.5, -37, m.midHalfW * 0.34, 4.6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (outfitStyle === 'wanderer') {
    // Cross-lapel martial collar
    ctx.strokeStyle = accentColor || '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-m.shoulderHalfW * 0.84, -52);
    ctx.lineTo(2, -34);
    ctx.moveTo(m.shoulderHalfW * 0.84, -52);
    ctx.lineTo(-4, -36);
    ctx.stroke();
  } else if (outfitStyle === 'noble') {
    // Golden button trim
    ctx.strokeStyle = accentColor || '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -50);
    ctx.lineTo(0, -25);
    ctx.stroke();
    ctx.fillStyle = accentColor || '#f59e0b';
    for (let by = -46; by <= -28; by += 6) {
      ctx.beginPath();
      ctx.arc(0, by, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (outfitStyle === 'hunter') {
    // Cross leather chest strap & buckle
    ctx.strokeStyle = accentColor || '#451a03';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-m.shoulderHalfW * 0.92, -50);
    ctx.lineTo(m.waistHalfW * 0.85, -26);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-1.5, -39, 3.5, 3.5);
  } else if (outfitStyle === 'ronin') {
    // V-neck open collar
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.moveTo(-4, -52);
    ctx.lineTo(0, -42);
    ctx.lineTo(4, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Crew neck collar
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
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
    ctx.strokeStyle = '#1b1418';
    ctx.lineWidth = 1.6;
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
    ctx.strokeStyle = '#1b1418';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-aw, -42, aw * 2, 25, 3.5);
    ctx.fill();
    ctx.stroke();
    // Apron pocket
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-aw * 0.55, -28, aw * 1.1, 7);
    ctx.restore();
  }

  if (accessories.has('scarf')) {
    const flutter = Math.sin(elapsed * 4.2) * 2.5;
    ctx.save();
    ctx.translate(0, breathe);
    ctx.fillStyle = accentColor || '#e11d48';
    ctx.strokeStyle = '#1b1418';
    ctx.lineWidth = 1.5;
    // Neck wrap
    ctx.beginPath();
    ctx.roundRect(-(metrics.shoulderHalfW * 0.72), -54, metrics.shoulderHalfW * 1.44, 7, 3);
    ctx.fill();
    ctx.stroke();
    // Trailing tail
    ctx.beginPath();
    ctx.moveTo(3, -49);
    ctx.lineTo(11 + flutter * 0.4, -36);
    ctx.lineTo(6 + flutter * 0.3, -34);
    ctx.lineTo(0, -47);
    ctx.closePath();
    ctx.fill();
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
  accentColor?: string
) {
  ctx.save();
  ctx.translate(headOffsetX, headOffsetY);
  ctx.rotate(headTilt);
  ctx.scale(headScale, headScale);

  // Glasses
  if (accessories.has('glasses')) {
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.7;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.beginPath();
    ctx.arc(-11.5, -63.5, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11.5, -63.5, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Bridge
    ctx.beginPath();
    ctx.moveTo(-6, -63.5);
    ctx.lineTo(6, -63.5);
    ctx.stroke();
    ctx.restore();
  }

  // Mustache
  if (accessories.has('mustache')) {
    ctx.save();
    ctx.fillStyle = hairColor || '#334155';
    ctx.strokeStyle = '#0f0b14';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -56.5);
    ctx.quadraticCurveTo(-5, -59, -10.5, -54.5);
    ctx.quadraticCurveTo(-5.5, -53, 0, -55);
    ctx.quadraticCurveTo(5.5, -53, 10.5, -54.5);
    ctx.quadraticCurveTo(5, -59, 0, -56.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Beard
  if (accessories.has('beard')) {
    ctx.save();
    ctx.fillStyle = hairColor || '#cbd5e1';
    ctx.strokeStyle = '#0f0b14';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, -56);
    ctx.quadraticCurveTo(-12, -41, 0, -35);
    ctx.quadraticCurveTo(12, -41, 11, -56);
    ctx.quadraticCurveTo(5, -51, 0, -52.5);
    ctx.quadraticCurveTo(-5, -51, -11, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Headband
  if (accessories.has('headband')) {
    const sway = Math.sin(elapsed * 4.5) * 3;
    ctx.save();
    ctx.fillStyle = accentColor || '#dc2626';
    ctx.strokeStyle = '#1b1418';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-18.5, -81, 37, 5, 2);
    ctx.fill();
    ctx.stroke();
    // Side knot tails
    ctx.beginPath();
    ctx.moveTo(-17, -79);
    ctx.lineTo(-27 + sway * 0.4, -73);
    ctx.lineTo(-24 + sway * 0.6, -69);
    ctx.lineTo(-16, -77);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Ribbon
  if (accessories.has('ribbon')) {
    ctx.save();
    ctx.fillStyle = accentColor || '#f43f5e';
    ctx.strokeStyle = '#1b1418';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -90);
    ctx.lineTo(-10, -97);
    ctx.lineTo(-8, -86);
    ctx.closePath();
    ctx.moveTo(0, -90);
    ctx.lineTo(10, -97);
    ctx.lineTo(8, -86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -90, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Crown
  if (accessories.has('crown')) {
    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-13, -88);
    ctx.lineTo(-14, -101);
    ctx.lineTo(-6, -94);
    ctx.lineTo(0, -105);
    ctx.lineTo(6, -94);
    ctx.lineTo(14, -101);
    ctx.lineTo(13, -88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(0, -92.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Traveler / villager hat
  if (accessories.has('hat')) {
    ctx.save();
    ctx.fillStyle = accentColor || '#78350f';
    ctx.strokeStyle = '#1b1418';
    ctx.lineWidth = 1.6;
    // Brim
    ctx.beginPath();
    ctx.ellipse(0, -84, 24, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dome
    ctx.beginPath();
    ctx.moveTo(-14, -85);
    ctx.quadraticCurveTo(-13, -103, 0, -103);
    ctx.quadraticCurveTo(13, -103, 14, -85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hat band
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-13.5, -89, 27, 3.6);
    ctx.restore();
  }

  // Vietnamese conical hat (Nón lá)
  if (accessories.has('conical_hat')) {
    ctx.save();
    // Chin strap
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12, -80);
    ctx.quadraticCurveTo(0, -52, 12, -80);
    ctx.stroke();
    // Woven cone
    const coneGrad = ctx.createLinearGradient(0, -106, 0, -80);
    coneGrad.addColorStop(0, '#fef3c7');
    coneGrad.addColorStop(0.55, '#fde68a');
    coneGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = coneGrad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-29, -81);
    ctx.lineTo(0, -106);
    ctx.lineTo(29, -81);
    ctx.quadraticCurveTo(0, -75, -29, -81);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bamboo ribs
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
    ctx.lineWidth = 1.0;
    for (const dx of [-14, -6, 6, 14]) {
      ctx.beginPath();
      ctx.moveTo(0, -106);
      ctx.lineTo(dx, -79);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawNpcStaffInHand(ctx: CanvasRenderingContext2D, accentColor?: string) {
  ctx.save();
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, -28);
  ctx.stroke();
  ctx.fillStyle = accentColor || '#38bdf8';
  ctx.strokeStyle = '#1b1418';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -30, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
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
  ctx.strokeStyle = '#1b1418';
  ctx.lineWidth = 1.9;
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
  ctx.stroke();

  ctx.strokeStyle = cape.accentColor;
  ctx.lineWidth = 1.6;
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
    // Sleek dark mystic hood crown framing the top of the anime hair without covering eyes!
    ctx.fillStyle = helmet.primaryColor;
    ctx.strokeStyle = '#1b1418';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -71, 23, Math.PI * 0.96, Math.PI * 2.04);
    ctx.quadraticCurveTo(15, -77, 0, -79);
    ctx.quadraticCurveTo(-15, -77, -23, -71);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing arcane gem crest on forehead/brow
    ctx.fillStyle = helmet.accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -86);
    ctx.lineTo(4.2, -79);
    ctx.lineTo(0, -73);
    ctx.lineTo(-4.2, -79);
    ctx.closePath();
    ctx.fill();
  } else {
    // Horned Iron Crown/Helm perched cleanly atop the fluffy hair
    ctx.fillStyle = helmet.primaryColor;
    ctx.strokeStyle = '#1b1418';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -71, 21.5, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(16, -73);
    ctx.lineTo(0, -77);
    ctx.lineTo(-16, -73);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved warrior horns
    ctx.fillStyle = helmet.accentColor;
    ctx.beginPath();
    ctx.moveTo(-16, -75);
    ctx.quadraticCurveTo(-28, -83, -24, -95);
    ctx.quadraticCurveTo(-18, -86, -12, -80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, -75);
    ctx.quadraticCurveTo(28, -83, 24, -95);
    ctx.quadraticCurveTo(18, -86, 12, -80);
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

function drawWeaponInHand(
  ctx: CanvasRenderingContext2D,
  weapon: EquipmentItem | null,
  isClone: boolean
) {
  const outline = '#1b1418';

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

  // 0. Thánh Kiếm Thiên Thần — radiant holy winged greatsword with constant divine glow
  if (weapon?.visualId === ANGEL_SWORD_VISUAL_ID) {
    if (!isClone) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.78 + 0.22 * Math.sin(performance.now() * 0.008);
      const auraGrad = ctx.createRadialGradient(0, -32, 4, 0, -32, 40);
      auraGrad.addColorStop(0, `rgba(255, 255, 255, ${0.82 * pulse})`);
      auraGrad.addColorStop(0.45, `rgba(254, 240, 138, ${0.52 * pulse})`);
      auraGrad.addColorStop(0.8, `rgba(56, 189, 248, ${0.32 * pulse})`);
      auraGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(0, -32, 26, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.75 * pulse})`;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -68);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    // Translate hand grip origin so blade points upright along the hand axis
    ctx.translate(0, 4);

    const bladeColor = isClone ? '#818cf8' : '#fef9c3';
    const coreColor = isClone ? '#c7d2fe' : '#38bdf8';
    const goldColor = isClone ? '#6366f1' : '#f59e0b';

    // Golden-ivory long radiant blade
    ctx.fillStyle = bladeColor;
    ctx.strokeStyle = isClone ? '#312e81' : '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4.8, -6);
    ctx.lineTo(-4.2, -54);
    ctx.lineTo(0, -72);
    ctx.lineTo(4.2, -54);
    ctx.lineTo(4.8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cyan-white divine fuller core
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -60);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -65);
    ctx.stroke();

    // Ornate angelic wing crossguard
    ctx.fillStyle = goldColor;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-14, -13);
    ctx.lineTo(-11, -6);
    ctx.lineTo(-6, -3);
    ctx.lineTo(0, -2.5);
    ctx.lineTo(6, -3);
    ctx.lineTo(11, -6);
    ctx.lineTo(14, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White feather accent tips on guard
    if (!isClone) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-11.5, -10.5, 2.2, 0, Math.PI * 2);
      ctx.arc(11.5, -10.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center heavenly gem on guard
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(0, -11.5);
    ctx.lineTo(3, -7);
    ctx.lineTo(0, -2.5);
    ctx.lineTo(-3, -7);
    ctx.closePath();
    ctx.fill();

    // Grip & glowing diamond pommel
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-2.4, -2.5, 4.8, 11);
    ctx.strokeRect(-2.4, -2.5, 4.8, 11);

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.lineTo(3.4, 9);
    ctx.lineTo(0, 5.5);
    ctx.lineTo(-3.4, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 1. Multi-color 3-segment Bone Sword (Kiếm Xương)
  if (weapon?.visualId === 'bone_sword' && weapon.boneColors && weapon.boneColors.length >= 3) {
    const cTip = bonePartColor(weapon, 0, '#f1f5f9', isClone);
    const cMid = bonePartColor(weapon, 1, '#60a5fa', isClone);
    const cBase = bonePartColor(weapon, 2, '#ef4444', isClone);

    ctx.lineWidth = 1.65;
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
    ctx.lineWidth = 1.8;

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
  ctx.lineWidth = 1.7;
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

  const outline = '#1b1418';
  const l0 = bonePartColor(shield, 0, shield.primaryColor, isClone);
  const l1 = bonePartColor(shield, 1, shield.primaryColor, isClone);
  const l2 = bonePartColor(shield, 2, shield.primaryColor, isClone);
  const r0 = bonePartColor(shield, 3, shield.accentColor, isClone);
  const r1 = bonePartColor(shield, 4, shield.accentColor, isClone);
  const r2 = bonePartColor(shield, 5, shield.accentColor, isClone);

  ctx.fillStyle = '#334155';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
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
  // Large Napoleonic-infantry tower shield held firmly RIGHT in front of hero's body/face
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

  const outline = '#1b1418';
  const rimCol = bonePartColor(shield, 0, shield.primaryColor, isClone);
  const plateCol = bonePartColor(shield, 4, shield.accentColor, isClone);
  const crossCol = bonePartColor(shield, 1, shield.primaryColor, isClone);
  const bossCol = bonePartColor(shield, 6, shield.accentColor, isClone);

  // Outer heavy frame
  ctx.fillStyle = rimCol;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.roundRect(-14.5, -28, 29, 54, 4.5);
  ctx.fill();
  ctx.stroke();

  // Inner recessed armor panel
  ctx.fillStyle = plateCol;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-10.5, -23, 21, 44, 2.5);
  ctx.fill();
  ctx.stroke();

  // Reinforced crossbars
  ctx.fillStyle = crossCol;
  ctx.fillRect(-2.6, -28, 5.2, 54);
  ctx.strokeRect(-2.6, -28, 5.2, 54);
  ctx.fillRect(-14.5, -4, 29, 5.2);
  ctx.strokeRect(-14.5, -4, 29, 5.2);

  // Central iron boss
  ctx.fillStyle = bossCol;
  ctx.beginPath();
  ctx.arc(0, -1.4, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Metallic glint on edge
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.3;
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
  ctx.strokeStyle = '#1b1418';
  ctx.lineWidth = 1.5;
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
    bodyBuild,
    accessory,
    accessories,
    bald = false,
    skinColor: customSkinColor,
    accentColor,
    isNpc = false,
  } = opts;
  const isFemale = gender === 'female';
  const app: CharacterAppearance =
    appearance ?? (isFemale ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE);
  const metrics = getBodyMetrics(bodyBuild);
  const accSet = collectNpcAccessories(accessory, accessories);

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

  ctx.save();

  if (isClone) {
    ctx.filter = 'hue-rotate(195deg) saturate(1.25) brightness(0.95)';
  } else if (hitFlash > 0) {
    ctx.filter = 'brightness(2.3)';
  }

  // =========================================================================
  // EQUIPPED FULL ARMOR MODE: Use the REAL original anime-chibi full sprite!
  // =========================================================================
  if (armor) {
    const fullEntry = HERO_FULL_POSES[pose].ready
      ? HERO_FULL_POSES[pose]
      : HERO_FULL_POSES.idle;

    if (cape && !isClone) {
      drawAnimeCape(ctx, cape, elapsed, isRunning, breathe);
    }

    drawHeroHairBack(ctx, elapsed, isRunning, breathe, pose === 'run' ? 2 : 0, app, isFemale);

    if (fullEntry.ready) {
      ctx.save();
      if (!isClone && armor.visualId === 'iron_plate') {
        ctx.filter = 'saturate(0.45) contrast(1.06) brightness(1.08)';
      } else if (!isClone && isFemale) {
        ctx.filter = 'saturate(1.06) brightness(1.04)';
      }
      ctx.drawImage(fullEntry.img, -48, -96, 96, 96);
      ctx.restore();
    }

    // Facial eye accent / glint
    drawHeroFaceAccent(
      ctx,
      breathe + (pose === 'windup' || pose === 'strike' ? 4 : 0),
      pose === 'run' ? 5 : pose === 'windup' ? 9 : pose === 'strike' ? 8 : 0,
      0,
      app.faceStyle
    );

    if (!helmet) {
      const hx = pose === 'run' ? 5 : pose === 'windup' ? 9 : pose === 'strike' ? 8 : 0;
      const hy = pose === 'windup' ? 4 : pose === 'strike' ? 4 : 0;
      drawHeroHairFront(ctx, elapsed, isRunning, breathe + hy, hx, 0, app, isFemale);
    }

    // Crafted weapon or weapon elemental aura
    if (weapon && !isClone) {
      ctx.save();
      const wx = isStrike ? 22 : isWindup ? -12 : 17;
      const wy = isWindup ? -54 : -34;
      const wRot = isStrike ? 1.05 : isWindup ? -1.35 : 0.42;
      ctx.translate(wx, wy);
      ctx.rotate(wRot);
      drawWeaponInHand(ctx, weapon, isClone);
      ctx.restore();
    }

    // Off-hand small shield snugly on left arm
    if (offHandShield && !isClone) {
      ctx.save();
      ctx.translate(-14, -40 + breathe);
      drawShieldOnLeftArm(ctx, offHandShield, isClone);
      ctx.restore();
    }

    // Off-hand spellbook
    if (spellbook && !isClone) {
      ctx.save();
      ctx.translate(-16, -42 + breathe);
      drawSpellbookInHand(ctx, spellbook, isClone, elapsed);
      ctx.restore();
    }

    if (helmet) {
      const hx = pose === 'run' ? 6 : pose === 'windup' ? 12 : pose === 'strike' ? 10 : 0;
      const hy = pose === 'windup' ? 5 : pose === 'strike' ? 5 : 0;
      drawAnimeHelmetOverlay(ctx, helmet, hx, hy, 0);
    }

    if (ring && (isCast || !isClone)) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = isCast ? castColor || ring.accentColor : ring.accentColor;
      ctx.globalAlpha = isCast ? 0.68 : 0.35;
      ctx.beginPath();
      ctx.arc(-16, -34, isCast ? 9 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Heavy shield stands prominently in front of the hero
    if (heavyShield) {
      drawHeavyShieldInFront(ctx, heavyShield, isClone, breathe);
    }

    ctx.restore();
    return;
  }

  // =========================================================================
  // NOVICE & CUSTOM OUTFIT MODE (Also powers Map Maker custom NPCs!)
  // =========================================================================
  const outline = '#1b1418';
  const skinColor = customSkinColor || '#fcedea';
  const skinShadow = customSkinColor ? 'rgba(0,0,0,0.22)' : '#e6c2b5';
  const shirtFill = '#ffffff';

  if (metrics.bodyScaleX !== 1 || metrics.bodyScaleY !== 1) {
    ctx.scale(metrics.bodyScaleX, metrics.bodyScaleY);
  }

  // 1. Optional Equipped Cape or NPC Back Accessories behind body
  if (cape) {
    drawAnimeCape(ctx, cape, elapsed, isRunning, breathe);
  }
  if (accSet.size > 0) {
    drawNpcBackAccessories(
      ctx,
      accSet,
      metrics,
      breathe,
      elapsed,
      isRunning,
      app.outfitColor || shirtFill,
      accentColor
    );
  }

  // Flowing back hair (skipped when bald)
  const hairShift = isRunning && HERO_HEAD_RUN.ready ? -6 : -1;
  if (!bald) {
    drawHeroHairBack(ctx, elapsed, isRunning, breathe * 1.1, hairShift + metrics.headOffsetXExtra, app, isFemale);
  }

  // 2. Legs, Footwear & Lower Garment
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
    accentColor
  );

  // 3. Left Arm (Back/Off-hand)
  ctx.save();
  const leftArmRot = isCast ? -1.45 : isStrike ? -0.75 : stride * 0.45;
  ctx.translate(-metrics.armOffsetX, -49 + breathe);
  ctx.rotate(leftArmRot);
  ctx.scale(metrics.armWidthScale, 1);
  // Bare forearm
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-2.6, 3, 5.2, 13, 2.4);
  ctx.fill();
  ctx.stroke();
  // Sleeve (tinted by outfit color)
  ctx.fillStyle = app.outfitColor || shirtFill;
  ctx.beginPath();
  ctx.roundRect(-3.6, -1.5, 7.2, 7.5, 2.8);
  ctx.fill();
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

  // 4. Custom / Novice Torso Body
  drawCustomTorso(ctx, breathe, outline, skinShadow, isFemale, app, metrics, accentColor);

  // 4b. NPC Torso Accessories (apron, scarf)
  if (accSet.size > 0) {
    drawNpcTorsoAccessories(ctx, accSet, metrics, breathe, elapsed, accentColor);
  }

  // 5. Right Arm + Sword (Steel Novice Sword or Equipped Weapon, skipped for idle NPC unless staff/weapon)
  ctx.save();
  ctx.translate(metrics.armOffsetX - 0.1, -49 + breathe);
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

  // Bare forearm
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-2.6, 3, 5.2, 13, 2.4);
  ctx.fill();
  ctx.stroke();

  // Sleeve (tinted by outfit color)
  ctx.fillStyle = app.outfitColor || shirtFill;
  ctx.beginPath();
  ctx.roundRect(-3.6, -1.5, 7.2, 7.5, 2.8);
  ctx.fill();
  ctx.stroke();

  // Weapon / NPC Staff in right hand
  if (weapon) {
    ctx.translate(0, 14);
    ctx.rotate(0.52);
    drawWeaponInHand(ctx, weapon, isClone);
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

  // 6. REAL ORIGINAL ANIME-CHIBI HEAD SPRITE
  const headTilt = isWindup ? -0.06 : isStrike ? 0.08 : isRunning ? 0.04 : 0;
  const headEntry = isRunning && HERO_HEAD_RUN.ready ? HERO_HEAD_RUN : HERO_HEAD_IDLE;
  const headOffsetX = (isRunning && HERO_HEAD_RUN.ready ? -7.5 : -1.5) + metrics.headOffsetXExtra;
  const headOffsetY = breathe * 1.15 + metrics.headOffsetYExtra;

  if (headEntry.ready) {
    ctx.save();
    ctx.translate(headOffsetX, headOffsetY);
    ctx.rotate(headTilt);
    ctx.scale(metrics.headScale, metrics.headScale);
    ctx.drawImage(headEntry.img, -48, -96, 96, 96);
    ctx.restore();
  }

  // 6b. Eyes & facial expression accent
  drawHeroFaceAccent(ctx, headOffsetY, headOffsetX, headTilt, app.faceStyle);

  // 7. Optional Fitted Helmet or Custom Hair Bangs / Front Ribbon (skipped when bald)
  if (helmet) {
    drawAnimeHelmetOverlay(ctx, helmet, 0, headOffsetY, headTilt);
  } else if (bald) {
    ctx.save();
    ctx.translate(headOffsetX, headOffsetY);
    ctx.rotate(headTilt);
    ctx.scale(metrics.headScale, metrics.headScale);
    ctx.fillStyle = skinColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -76, 17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.ellipse(-5, -84, 5, 3, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    drawHeroHairFront(ctx, elapsed, isRunning, headOffsetY, headOffsetX, headTilt, app, isFemale);
  }

  // 7b. NPC Head / Face Accessories (glasses, beard, mustache, hats, crown, headband, ribbon)
  if (accSet.size > 0) {
    drawNpcHeadAccessories(
      ctx,
      accSet,
      headOffsetX,
      headOffsetY,
      headTilt,
      metrics.headScale,
      app.hairColor || '#1f1726',
      elapsed,
      accentColor
    );
  }

  // 8. Heavy Shield stands in front of torso/face
  if (heavyShield) {
    drawHeavyShieldInFront(ctx, heavyShield, isClone, breathe);
  }

  ctx.restore();
}

export function drawHeroPortraitCanvas(
  canvas: HTMLCanvasElement,
  equipped: Record<EquipSlotKey, EquipmentItem | null>,
  elapsed = 0,
  gender: CharacterGender = 'male',
  appearance?: CharacterAppearance
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Dark moody graveyard vignette backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, gender === 'female' ? '#362738' : '#26323e');
  bg.addColorStop(0.65, '#151d26');
  bg.addColorStop(1, '#0d1218');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  const scale = w / 106;
  ctx.translate(w * 0.5, h * 0.94);
  ctx.scale(scale, scale);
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
