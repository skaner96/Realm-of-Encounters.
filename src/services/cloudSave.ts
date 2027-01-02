import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.ts';
import {
  DEFAULT_APPEARANCE_FEMALE,
  DEFAULT_APPEARANCE_MALE,
} from '../chibi/types.ts';
import {
  CURRENT_PROFILE_SCHEMA_VERSION,
  CURRENT_SAVE_SCHEMA_VERSION,
  LOCAL_PENDING_SAVE_PREFIX,
  LOCAL_PROFILE_CACHE_PREFIX,
  safeLocalStorageSet,
  sanitizeLightweightUrl,
} from '../utils/localStorageGuard.ts';
import type {
  BoneMaterials,
  BoneMaterialType,
  CharacterAppearance,
  CharacterGender,
  CharacterProfession,
  CharacterProfile,
  EquipSlotKey,
  EquipmentItem,
  EquippedSlot,
  ForgeResources,
  GameZone,
  GemType,
  MonsterKind,
  MonsterTier,
  OwnedSkill,
  SkillId,
  StatKey,
  SubSkillHotkey,
} from '../chibi/types.ts';

export interface SavedMinion {
  id: number;
  tier: MonsterTier;
  kind: MonsterKind;
  name: string;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  attackRange: number;
  scale: number;
  tint: string;
  soulCost: number;
  skills: string[];
}

export interface PlayerSaveData {
  schemaVersion: 1;
  character: {
    level: number;
    xp: number;
    xpToNext: number;
    hp: number;
    maxHp: number;
    mp: number;
    maxMp: number;
    baseAtk: number;
    baseInt: number;
    baseDef: number;
    baseSpd: number;
    statPoints: number;
    allocatedStats: Record<StatKey, number>;
    profession?: CharacterProfession;
  };
  progress: {
    kills: number;
    dropsCollected: number;
    zone: GameZone;
    matchElapsed: number;
  };
  boneMaterials: BoneMaterials;
  forgeResources: ForgeResources;
  equippedGear: Record<EquipSlotKey, EquipmentItem | null>;
  equipBag: EquipmentItem[];
  slots: (EquippedSlot | null)[];
  bag: OwnedSkill[];
  minions: SavedMinion[];
  skillCastCounts?: Record<string, number>;
  subSkillBindings?: Partial<Record<SubSkillHotkey, string>>;
  subSkillAutoCombo?: Record<string, boolean>;
  giangLongUsedSubIds?: string[];
  conqueredMaps?: {
    graveyard: boolean;
  };
  graveyardQuest?: {
    killedIds: number[];
    subBossDefeated: boolean;
    bossDefeated: boolean;
    victoryCutsceneDone?: boolean;
    constructionCutsceneDone?: boolean;
    fogBits?: string;
  };
}

const VALID_SKILL_IDS = new Set<SkillId>([
  'shadow_clone',
  'necromancy_summon',
  'condensed_wind',
]);
const EQUIP_SLOT_KEYS: EquipSlotKey[] = [
  'leftHand',
  'rightHand',
  'armor',
  'helmet',
  'cape',
  'ring',
];
const GEM_KEYS: GemType[] = [
  'ruby',
  'sapphire',
  'topaz',
  'amethyst',
  'emerald',
  'diamond',
];
const STAT_KEYS: StatKey[] = ['hp', 'mp', 'atk', 'int', 'def', 'spd'];

const MAX_DISPLAY_NAME_LEN = 80;
const MAX_PHOTO_URL_LEN = 512;
const MAX_EMAIL_LEN = 254;
const MAX_EQUIP_BAG = 20;
const MAX_SLOTS = 5;
const MAX_SKILL_BAG = 40;
const MAX_MINIONS = 20;

export const DEV_DISABLE_CLOUD_SAVE = true;

const saveDocExistsCache = new Map<string, boolean>();
const saveQueueByUid = new Map<string, Promise<void>>();

function clampInt(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : fallback;
  return Math.max(min, Math.min(max, n));
}

function clampNum(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, Number(n.toFixed(2))));
}

function truncStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, maxLen);
}

const VALID_EQUIP_SLOT_SET = new Set<EquipSlotKey>(EQUIP_SLOT_KEYS);
const VALID_GEM_SET = new Set<GemType>(GEM_KEYS);
const VALID_BONE_SET = new Set<BoneMaterialType>(['white', 'blue', 'gold', 'red']);

function sanitizeRarity(val: unknown): OwnedSkill['rarity'] {
  return val === 'rare' || val === 'epic' || val === 'mythic' ? val : 'common';
}

function sanitizeProfession(val: unknown): CharacterProfession {
  return val === 'farmer' ? 'farmer' : val === 'blacksmith' ? 'blacksmith' : 'adventurer';
}

function isValidSkillId(val: unknown): val is SkillId {
  if (typeof val !== 'string') return false;
  if (VALID_SKILL_IDS.has(val)) return true;
  return /^[a-zA-Z0-9_-]{1,80}$/.test(val);
}

function sanitizeOwnedSkill(raw: OwnedSkill | null | undefined): OwnedSkill | null {
  if (!raw || typeof raw !== 'object') return null;
  if (!isValidSkillId(raw.skillId)) return null;
  const uid = truncStr(raw.uid, 80);
  if (!uid) return null;
  return {
    uid,
    skillId: raw.skillId,
    rarity: sanitizeRarity(raw.rarity),
    level: clampInt(raw.level, 1, 99, 1),
    bonusDmgPct: clampNum(raw.bonusDmgPct, 0, 1000, 0),
  };
}

function sanitizeEquipmentItem(raw: EquipmentItem | null | undefined): EquipmentItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const uid = truncStr(raw.uid, 80);
  if (!uid) return null;
  if (!VALID_EQUIP_SLOT_SET.has(raw.slot)) return null;

  const clean: EquipmentItem = {
    uid,
    slot: raw.slot,
    name: truncStr(raw.name, 80, 'Trang bị'),
    rarity: sanitizeRarity(raw.rarity),
    statLabel: truncStr(raw.statLabel, 160, ''),
    icon: truncStr(raw.icon, 24, 'sword') as EquipmentItem['icon'],
    visualId: truncStr(raw.visualId, 64, 'default'),
    primaryColor: truncStr(raw.primaryColor, 24, '#cbd5e1'),
    accentColor: truncStr(raw.accentColor, 24, '#94a3b8'),
  };

  if (typeof raw.catalogItemId === 'string') clean.catalogItemId = truncStr(raw.catalogItemId, 80);
  const safeImage = sanitizeLightweightUrl(raw.image, 256);
  if (safeImage) clean.image = safeImage;
  const safeGroundImage = sanitizeLightweightUrl(raw.groundImage, 256);
  if (safeGroundImage) clean.groundImage = safeGroundImage;
  if (typeof raw.description === 'string') clean.description = truncStr(raw.description, 400);
  if (typeof raw.dropVfx === 'string') clean.dropVfx = truncStr(raw.dropVfx, 400);
  if (typeof raw.itemType === 'string') clean.itemType = truncStr(raw.itemType, 40);
  if (typeof raw.isSkillBook === 'boolean') clean.isSkillBook = raw.isSkillBook;
  if (isValidSkillId(raw.teachesSkillId)) clean.teachesSkillId = raw.teachesSkillId;
  if (typeof raw.isConsumable === 'boolean') clean.isConsumable = raw.isConsumable;
  if (typeof raw.healHp === 'number') clean.healHp = clampNum(raw.healHp, 0, 100000);
  if (typeof raw.healMp === 'number') clean.healMp = clampNum(raw.healMp, 0, 100000);
  if (raw.handedness === '1h' || raw.handedness === '2h') clean.handedness = raw.handedness;
  if (typeof raw.weaponKind === 'string') clean.weaponKind = truncStr(raw.weaponKind, 24) as EquipmentItem['weaponKind'];
  if (VALID_BONE_SET.has(raw.bookTier as BoneMaterialType)) clean.bookTier = raw.bookTier;
  if (Array.isArray(raw.inscribedSkills)) {
    clean.inscribedSkills = raw.inscribedSkills.slice(0, 2).map((s) => sanitizeOwnedSkill(s));
  }
  if (Array.isArray(raw.boneColors)) {
    clean.boneColors = raw.boneColors
      .filter((c): c is BoneMaterialType => VALID_BONE_SET.has(c))
      .slice(0, 25);
  }
  if (typeof raw.redGlow === 'boolean') clean.redGlow = raw.redGlow;
  if (typeof raw.bonusHp === 'number') clean.bonusHp = clampNum(raw.bonusHp, 0, 100000);
  if (typeof raw.bonusMp === 'number') clean.bonusMp = clampNum(raw.bonusMp, 0, 100000);
  if (typeof raw.bonusAtk === 'number') clean.bonusAtk = clampNum(raw.bonusAtk, 0, 100000);
  if (typeof raw.bonusInt === 'number') clean.bonusInt = clampNum(raw.bonusInt, 0, 100000);
  if (typeof raw.bonusDef === 'number') clean.bonusDef = clampNum(raw.bonusDef, 0, 100000);
  if (typeof raw.bonusSpd === 'number') clean.bonusSpd = clampNum(raw.bonusSpd, -1000, 5000);
  if (typeof raw.enhanceLevel === 'number') clean.enhanceLevel = clampInt(raw.enhanceLevel, 0, 20);
  if (Array.isArray(raw.socketedGems)) {
    clean.socketedGems = raw.socketedGems
      .slice(0, 6)
      .map((g) => (g && VALID_GEM_SET.has(g) ? g : null));
  }

  return clean;
}

function sanitizeSlot(raw: EquippedSlot | null | undefined): EquippedSlot | null {
  if (!raw || typeof raw !== 'object') return null;
  const skill = sanitizeOwnedSkill(raw.skill);
  if (!skill) return null;
  return {
    skill,
    cooldownLeft: 0,
    maxCooldown: clampNum(raw.maxCooldown, 0.1, 600, 1),
  };
}

function sanitizeMinion(raw: unknown): SavedMinion | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<SavedMinion>;
  const tier: MonsterTier =
    r.tier === 'elite' || r.tier === 'sub_boss' || r.tier === 'boss' ? r.tier : 'normal';
  const kind: MonsterKind = r.kind === 'captain' ? 'captain' : 'raider';
  const maxHp = clampNum(r.maxHp, 1, 10000000, 100);
  return {
    id: clampInt(r.id, 1, 999999999, 1),
    tier,
    kind,
    name: truncStr(r.name, 64, 'Ma Xương'),
    hp: clampNum(r.hp, 1, maxHp, maxHp),
    maxHp,
    radius: clampNum(r.radius, 4, 120, 16),
    speed: clampNum(r.speed, 10, 1000, 140),
    damage: clampNum(r.damage, 0, 1000000, 10),
    attackRange: clampNum(r.attackRange, 10, 500, 60),
    scale: clampNum(r.scale, 0.3, 5, 1),
    tint: truncStr(r.tint, 40, '#e2e8f0'),
    soulCost: clampInt(r.soulCost, 1, 10, 1),
    skills: Array.isArray(r.skills)
      ? r.skills.slice(0, 8).map((s) => truncStr(s, 48))
      : [],
  };
}

export function sanitizePlayerSave(rawInput: PlayerSaveData | unknown): PlayerSaveData {
  const raw: Partial<PlayerSaveData> =
    rawInput && typeof rawInput === 'object' ? (rawInput as Partial<PlayerSaveData>) : {};
  const allocatedStats: Record<StatKey, number> = {
    hp: 0,
    mp: 0,
    atk: 0,
    int: 0,
    def: 0,
    spd: 0,
  };
  for (const k of STAT_KEYS) {
    allocatedStats[k] = clampInt(raw.character?.allocatedStats?.[k], 0, 9999, 0);
  }

  const equippedGear: Record<EquipSlotKey, EquipmentItem | null> = {
    leftHand: null,
    rightHand: null,
    armor: null,
    helmet: null,
    cape: null,
    ring: null,
  };
  for (const slot of EQUIP_SLOT_KEYS) {
    equippedGear[slot] = sanitizeEquipmentItem(raw.equippedGear?.[slot]);
  }

  const gems: Record<GemType, number> = {
    ruby: 0,
    sapphire: 0,
    topaz: 0,
    amethyst: 0,
    emerald: 0,
    diamond: 0,
  };
  for (const g of GEM_KEYS) {
    gems[g] = clampInt(raw.forgeResources?.gems?.[g], 0, 99999, 0);
  }

  const bag: OwnedSkill[] = [];
  if (Array.isArray(raw.bag)) {
    for (const s of raw.bag) {
      if (bag.length >= MAX_SKILL_BAG) break;
      const clean = sanitizeOwnedSkill(s);
      if (clean) bag.push(clean);
    }
  }

  const equipBag: EquipmentItem[] = [];
  if (Array.isArray(raw.equipBag)) {
    for (const item of raw.equipBag) {
      if (equipBag.length >= MAX_EQUIP_BAG) break;
      const clean = sanitizeEquipmentItem(item);
      if (clean) equipBag.push(clean);
    }
  }

  const slots: (EquippedSlot | null)[] = Array.isArray(raw.slots)
    ? raw.slots.slice(0, MAX_SLOTS).map((s) => sanitizeSlot(s))
    : [null, null, null, null, null];

  const minions: SavedMinion[] = [];
  let soulTotal = 0;
  if (Array.isArray(raw.minions)) {
    for (const m of raw.minions) {
      if (minions.length >= MAX_MINIONS) break;
      const clean = sanitizeMinion(m);
      if (!clean) continue;
      if (soulTotal + clean.soulCost > 20) continue;
      soulTotal += clean.soulCost;
      minions.push(clean);
    }
  }

  return {
    schemaVersion: 1,
    character: {
      level: clampInt(raw.character?.level, 1, 999, 1),
      xp: clampNum(raw.character?.xp, 0, 100000000, 0),
      xpToNext: clampNum(raw.character?.xpToNext, 1, 100000000, 100),
      hp: clampNum(raw.character?.hp, 0, 1000000, 280),
      maxHp: clampNum(raw.character?.maxHp, 1, 1000000, 280),
      mp: clampNum(raw.character?.mp, 0, 1000000, 90),
      maxMp: clampNum(raw.character?.maxMp, 1, 1000000, 90),
      baseAtk: clampNum(raw.character?.baseAtk, 0, 100000, 12),
      baseInt: clampNum(raw.character?.baseInt, 0, 100000, 12),
      baseDef: clampNum(raw.character?.baseDef, 0, 100000, 12),
      baseSpd: clampNum(raw.character?.baseSpd, 10, 10000, 320),
      statPoints: clampInt(raw.character?.statPoints, 0, 99999, 0),
      allocatedStats,
      profession: sanitizeProfession(raw.character?.profession),
    },
    progress: {
      kills: clampInt(raw.progress?.kills, 0, 10000000, 0),
      dropsCollected: clampInt(raw.progress?.dropsCollected, 0, 10000000, 0),
      zone:
        raw.progress?.zone === 'graveyard'
          ? 'graveyard'
          : raw.progress?.zone === 'farm'
            ? 'farm'
            : raw.progress?.zone === 'smithy'
              ? 'smithy'
              : raw.progress?.zone === 'training'
                ? 'training'
                : 'citadel',
      matchElapsed: clampNum(raw.progress?.matchElapsed, 0, 100000000, 0),
    },
    boneMaterials: {
      white: clampInt(raw.boneMaterials?.white, 0, 999999, 0),
      blue: clampInt(raw.boneMaterials?.blue, 0, 999999, 0),
      gold: clampInt(raw.boneMaterials?.gold, 0, 999999, 0),
      red: clampInt(raw.boneMaterials?.red, 0, 999999, 0),
    },
    forgeResources: {
      gold: clampInt(raw.forgeResources?.gold, 0, 999999999, 0),
      enhanceStones: clampInt(raw.forgeResources?.enhanceStones, 0, 999999, 0),
      ironIngots: clampInt(raw.forgeResources?.ironIngots, 0, 999999, 0),
      craftScrolls: clampInt(raw.forgeResources?.craftScrolls, 0, 999999, 0),
      gems,
    },
    equippedGear,
    equipBag,
    slots,
    bag,
    minions,
    skillCastCounts: (() => {
      const out: Record<string, number> = {};
      if (raw.skillCastCounts && typeof raw.skillCastCounts === 'object') {
        for (const [k, v] of Object.entries(raw.skillCastCounts).slice(0, 64)) {
          if (/^[a-zA-Z0-9_-]{1,80}$/.test(k)) {
            out[k] = clampInt(v, 0, 1000000, 0);
          }
        }
      }
      return out;
    })(),
    subSkillBindings: (() => {
      const out: Partial<Record<SubSkillHotkey, string>> = {};
      if (raw.subSkillBindings && typeof raw.subSkillBindings === 'object') {
        const hotkeys: SubSkillHotkey[] = ['Z', 'X', 'V'];
        for (const hk of hotkeys) {
          const id = raw.subSkillBindings[hk];
          if (typeof id === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(id)) {
            out[hk] = id;
          }
        }
      }
      return out;
    })(),
    subSkillAutoCombo: (() => {
      const out: Record<string, boolean> = {};
      if (raw.subSkillAutoCombo && typeof raw.subSkillAutoCombo === 'object') {
        for (const [k, v] of Object.entries(raw.subSkillAutoCombo).slice(0, 128)) {
          if (/^[a-zA-Z0-9_-]{1,96}$/.test(k) && typeof v === 'boolean') {
            out[k] = v;
          }
        }
      }
      return out;
    })(),
    giangLongUsedSubIds: (() => {
      if (!Array.isArray(raw.giangLongUsedSubIds)) return [];
      const uniq = new Set<string>();
      for (const entry of raw.giangLongUsedSubIds) {
        if (typeof entry === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(entry)) {
          uniq.add(entry);
        }
      }
      return Array.from(uniq).slice(0, 8);
    })(),
    conqueredMaps: raw.conqueredMaps
      ? { graveyard: Boolean(raw.conqueredMaps.graveyard) }
      : { graveyard: false },
    graveyardQuest: raw.graveyardQuest
      ? {
          killedIds: Array.isArray(raw.graveyardQuest.killedIds)
            ? Array.from(
                new Set(
                  raw.graveyardQuest.killedIds
                    .map((id) => Math.floor(Number(id)))
                    .filter((id) => Number.isFinite(id) && id >= 1 && id <= 100)
                )
              ).slice(0, 120)
            : [],
          subBossDefeated: Boolean(raw.graveyardQuest.subBossDefeated),
          bossDefeated: Boolean(raw.graveyardQuest.bossDefeated),
          victoryCutsceneDone: Boolean(raw.graveyardQuest.victoryCutsceneDone),
          constructionCutsceneDone: Boolean(raw.graveyardQuest.constructionCutsceneDone),
          fogBits:
            typeof raw.graveyardQuest.fogBits === 'string'
              ? raw.graveyardQuest.fogBits.replace(/[^0-9a-fA-F]/g, '').slice(0, 300)
              : '',
        }
      : {
          killedIds: [],
          subBossDefeated: false,
          bossDefeated: false,
          victoryCutsceneDone: false,
          constructionCutsceneDone: false,
          fogBits: '',
        },
  };
}

export function computeSaveSignature(save: PlayerSaveData): string {
  const clean = sanitizePlayerSave(save);
  return JSON.stringify({
    lvl: clean.character.level,
    xp: Math.floor(clean.character.xp),
    sp: clean.character.statPoints,
    prof: clean.character.profession ?? 'adventurer',
    alloc: clean.character.allocatedStats,
    kills: clean.progress.kills,
    drops: clean.progress.dropsCollected,
    zone: clean.progress.zone,
    bone: clean.boneMaterials,
    forge: clean.forgeResources,
    eq: clean.equippedGear,
    eqBag: clean.equipBag,
    slots: clean.slots.map((s) => (s ? s.skill : null)),
    bag: clean.bag,
    minions: clean.minions.map((m) => [m.id, m.tier, m.soulCost, Math.floor(m.hp)]),
    scc: clean.skillCastCounts ?? {},
    ssb: clean.subSkillBindings ?? {},
    ssac: clean.subSkillAutoCombo ?? {},
    glus: clean.giangLongUsedSubIds ?? [],
    cm: clean.conqueredMaps,
    gq: clean.graveyardQuest
      ? {
          k: clean.graveyardQuest.killedIds.length,
          sb: clean.graveyardQuest.subBossDefeated,
          b: clean.graveyardQuest.bossDefeated,
          vc: Boolean(clean.graveyardQuest.victoryCutsceneDone),
          cc: Boolean(clean.graveyardQuest.constructionCutsceneDone),
          fb: clean.graveyardQuest.fogBits ?? '',
        }
      : null,
  });
}

export function sanitizeAppearance(
  raw: unknown,
  gender: CharacterGender
): CharacterAppearance {
  const fallback = gender === 'female' ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE;
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const obj = raw as Record<string, unknown>;
  const hairStyle =
    typeof obj.hairStyle === 'string' && obj.hairStyle.trim()
      ? truncStr(obj.hairStyle, 40, fallback.hairStyle)
      : fallback.hairStyle;
  const hairColor = truncStr(obj.hairColor, 32, fallback.hairColor);
  const faceStyle =
    typeof obj.faceStyle === 'string' && obj.faceStyle.trim()
      ? truncStr(obj.faceStyle, 40, fallback.faceStyle)
      : fallback.faceStyle;
  const outfitStyle =
    typeof obj.outfitStyle === 'string' && obj.outfitStyle.trim()
      ? truncStr(obj.outfitStyle, 40, fallback.outfitStyle)
      : fallback.outfitStyle;
  const outfitColor = truncStr(obj.outfitColor, 32, fallback.outfitColor);
  const skinColor = typeof obj.skinColor === 'string' ? truncStr(obj.skinColor, 32, fallback.skinColor) : fallback.skinColor;
  const outfitAccentColor =
    typeof obj.outfitAccentColor === 'string'
      ? truncStr(obj.outfitAccentColor, 32, fallback.outfitAccentColor || '#38bdf8')
      : fallback.outfitAccentColor;
  const hatStyle = typeof obj.hatStyle === 'string' ? truncStr(obj.hatStyle, 32, 'none') : 'none';
  const heldItem = typeof obj.heldItem === 'string' ? truncStr(obj.heldItem, 32, 'short_sword') : 'short_sword';
  const eyeColor = typeof obj.eyeColor === 'string' ? truncStr(obj.eyeColor, 32, fallback.eyeColor || '#38bdf8') : fallback.eyeColor;
  const browStyle = typeof obj.browStyle === 'string' ? truncStr(obj.browStyle, 32, fallback.browStyle || 'gentle') : fallback.browStyle;
  const mouthStyle = typeof obj.mouthStyle === 'string' ? truncStr(obj.mouthStyle, 32, fallback.mouthStyle || 'soft_smile') : fallback.mouthStyle;
  const faceShape = typeof obj.faceShape === 'string' ? truncStr(obj.faceShape, 32, fallback.faceShape || 'round') : fallback.faceShape;
  const faceAccessory = typeof obj.faceAccessory === 'string' ? truncStr(obj.faceAccessory, 32, 'none') : 'none';
  const rawBodyShape = typeof obj.bodyShape === 'string' ? truncStr(obj.bodyShape, 32, 'balanced') : 'balanced';
  const bodyShape = rawBodyShape === 'normal' ? 'balanced' : rawBodyShape;
  const beardStyle = typeof obj.beardStyle === 'string' ? truncStr(obj.beardStyle, 32, 'none') : 'none';
  const heightPercent =
    typeof obj.heightPercent === 'number' && Number.isFinite(obj.heightPercent)
      ? Math.max(75, Math.min(125, Math.round(obj.heightPercent)))
      : fallback.heightPercent ?? 100;

  return {
    hairStyle,
    hairColor,
    faceStyle,
    outfitStyle,
    outfitColor,
    skinColor,
    outfitAccentColor,
    hatStyle,
    heldItem,
    eyeColor,
    browStyle,
    mouthStyle,
    faceShape,
    faceAccessory,
    bodyShape,
    beardStyle,
    heightPercent,
  };
}

export function sanitizeCharacterName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
}

export async function ensureUserProfile(user: User): Promise<CharacterProfile | null> {
  const uid = user.uid;
  const cached = readLocalCharacterProfile(uid);
  if (DEV_DISABLE_CLOUD_SAVE) {
    if (cached) return cached;
    const defaultProfile: CharacterProfile = {
      characterName: sanitizeCharacterName(user.displayName || 'Hiệp Sĩ'),
      gender: 'male',
      appearance: { ...DEFAULT_APPEARANCE_MALE },
      profession: 'adventurer',
    };
    cacheLocalCharacterProfile(uid, defaultProfile);
    return defaultProfile;
  }

  const displayName = truncStr(user.displayName || 'Người chơi', MAX_DISPLAY_NAME_LEN);
  const photoURL = sanitizeLightweightUrl(user.photoURL, MAX_PHOTO_URL_LEN) ?? '';
  let charProfile: CharacterProfile | null = null;

  // 1. Non-PII profile document (/users/{uid})
  const profilePath = `users/${uid}`;
  const profileRef = doc(db, 'users', uid);
  let profileSnap;
  try {
    profileSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!profileSnap.exists()) {
    try {
      await setDoc(profileRef, {
        uid,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
  } else {
    const existingData = profileSnap.data() as Record<string, unknown>;
    if (
      typeof existingData.characterName === 'string' &&
      existingData.characterName.trim().length >= 2 &&
      (existingData.gender === 'male' || existingData.gender === 'female')
    ) {
      charProfile = {
        characterName: sanitizeCharacterName(existingData.characterName),
        gender: existingData.gender,
        appearance: sanitizeAppearance(existingData.appearance, existingData.gender),
        profession: sanitizeProfession(existingData.profession),
      };
    }
    try {
      await updateDoc(profileRef, {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }

  // 2. Isolated PII document (/users/{uid}/private/info)
  if (user.email) {
    const email = truncStr(user.email, MAX_EMAIL_LEN);
    const privatePath = `users/${uid}/private/info`;
    const privateRef = doc(db, 'users', uid, 'private', 'info');
    let privateSnap;
    try {
      privateSnap = await getDoc(privateRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, privatePath);
    }

    if (!privateSnap.exists()) {
      try {
        await setDoc(privateRef, {
          uid,
          email,
          emailVerified: user.emailVerified,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, privatePath);
      }
    } else {
      try {
        await updateDoc(privateRef, {
          email,
          emailVerified: user.emailVerified,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, privatePath);
      }
    }
  }
  return charProfile;
}

export async function saveCharacterProfile(
  uid: string,
  characterName: string,
  gender: CharacterGender,
  appearance?: CharacterAppearance,
  profession: CharacterProfession = 'adventurer'
): Promise<CharacterProfile> {
  const cleanName = sanitizeCharacterName(characterName);
  if (cleanName.length < 2) {
    throw new Error('Tên nhân vật phải có từ 2 đến 20 ký tự.');
  }
  const cleanGender: CharacterGender = gender === 'female' ? 'female' : 'male';
  const cleanApp = sanitizeAppearance(appearance, cleanGender);
  const cleanProfession: CharacterProfession = sanitizeProfession(profession);
  const profile: CharacterProfile = {
    characterName: cleanName,
    gender: cleanGender,
    appearance: cleanApp,
    profession: cleanProfession,
  };
  cacheLocalCharacterProfile(uid, profile);

  if (DEV_DISABLE_CLOUD_SAVE) {
    return profile;
  }

  const profilePath = `users/${uid}`;
  const profileRef = doc(db, 'users', uid);
  try {
    await updateDoc(profileRef, {
      characterName: cleanName,
      gender: cleanGender,
      appearance: cleanApp,
      profession: cleanProfession,
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export interface CloudSaveWithMeta {
  save: PlayerSaveData;
  updatedAtMs: number;
}

export interface LocalPendingSaveRecord {
  schemaVersion: number;
  uid: string;
  updatedAtMs: number;
  pendingSync: boolean;
  save: PlayerSaveData;
}

export function cacheLocalCharacterProfile(uid: string, profile: CharacterProfile): void {
  if (typeof window === 'undefined' || !uid) return;
  safeLocalStorageSet(`${LOCAL_PROFILE_CACHE_PREFIX}${uid}`, {
    schemaVersion: CURRENT_PROFILE_SCHEMA_VERSION,
    characterName: sanitizeCharacterName(profile.characterName),
    gender: profile.gender === 'female' ? 'female' : 'male',
    appearance: sanitizeAppearance(profile.appearance, profile.gender),
    profession: sanitizeProfession(profile.profession),
  });
}

export function readLocalCharacterProfile(uid: string): CharacterProfile | null {
  if (typeof window === 'undefined' || !uid) return null;
  const key = `${LOCAL_PROFILE_CACHE_PREFIX}${uid}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as (Partial<CharacterProfile> & { schemaVersion?: number }) | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      (parsed.schemaVersion !== undefined && parsed.schemaVersion !== CURRENT_PROFILE_SCHEMA_VERSION)
    ) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
      return null;
    }
    const gender: CharacterGender = parsed.gender === 'female' ? 'female' : 'male';
    const name = sanitizeCharacterName(parsed.characterName ?? '');
    if (name.length < 2) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
      return null;
    }
    return {
      characterName: name,
      gender,
      appearance: sanitizeAppearance(parsed.appearance, gender),
      profession: sanitizeProfession(parsed.profession),
    };
  } catch {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    return null;
  }
}

export function writeLocalPendingSave(
  uid: string,
  rawSave: PlayerSaveData,
  pendingSync: boolean
): void {
  if (typeof window === 'undefined' || !uid) return;
  const clean = sanitizePlayerSave(rawSave);
  const record: LocalPendingSaveRecord = {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    uid,
    updatedAtMs: Date.now(),
    pendingSync,
    save: clean,
  };
  safeLocalStorageSet(`${LOCAL_PENDING_SAVE_PREFIX}${uid}`, record);
}

export function readLocalPendingSave(uid: string): LocalPendingSaveRecord | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_PENDING_SAVE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalPendingSaveRecord> | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.uid !== uid ||
      !parsed.save ||
      typeof parsed.save !== 'object' ||
      (parsed.schemaVersion !== undefined && parsed.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION) ||
      parsed.save.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION
    ) {
      clearLocalPendingSave(uid);
      return null;
    }
    return {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      uid,
      updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : 0,
      pendingSync: Boolean(parsed.pendingSync),
      save: sanitizePlayerSave(parsed.save),
    };
  } catch {
    clearLocalPendingSave(uid);
    return null;
  }
}

export function markLocalSaveSynced(uid: string): void {
  const existing = readLocalPendingSave(uid);
  if (!existing) return;
  writeLocalPendingSave(uid, existing.save, false);
}

export function clearLocalPendingSave(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.removeItem(`${LOCAL_PENDING_SAVE_PREFIX}${uid}`);
  } catch {
    // ignore
  }
}

export function scoreSaveProgress(save: PlayerSaveData): number {
  return (
    save.character.level * 1_000_000 +
    Math.floor(save.character.xp) * 100 +
    save.progress.kills * 25 +
    save.progress.dropsCollected * 10 +
    Math.floor(save.progress.matchElapsed)
  );
}

export async function loadCloudSaveWithMeta(uid: string): Promise<CloudSaveWithMeta | null> {
  if (DEV_DISABLE_CLOUD_SAVE) {
    const local = readLocalPendingSave(uid);
    if (local?.save) {
      return {
        save: local.save,
        updatedAtMs: local.updatedAtMs,
      };
    }
    return null;
  }

  const savePath = `users/${uid}/saves/main`;
  const saveRef = doc(db, 'users', uid, 'saves', 'main');
  try {
    const snap = await getDoc(saveRef);
    if (!snap.exists()) {
      saveDocExistsCache.set(uid, false);
      return null;
    }
    saveDocExistsCache.set(uid, true);
    const data = snap.data() as PlayerSaveData & { updatedAt?: { toMillis?: () => number } };
    const updatedAtMs =
      data.updatedAt && typeof data.updatedAt.toMillis === 'function'
        ? data.updatedAt.toMillis()
        : 0;
    return {
      save: sanitizePlayerSave(data),
      updatedAtMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }
}

export async function loadCloudSave(uid: string): Promise<PlayerSaveData | null> {
  const res = await loadCloudSaveWithMeta(uid);
  return res ? res.save : null;
}

export async function saveCloudData(uid: string, rawSave: PlayerSaveData): Promise<void> {
  if (DEV_DISABLE_CLOUD_SAVE) {
    writeLocalPendingSave(uid, rawSave, false);
    return;
  }

  const prev = saveQueueByUid.get(uid) ?? Promise.resolve();
  const run = prev
    .catch(() => {})
    .then(() => saveCloudDataInner(uid, rawSave));
  saveQueueByUid.set(uid, run);
  try {
    await run;
  } finally {
    if (saveQueueByUid.get(uid) === run) {
      saveQueueByUid.delete(uid);
    }
  }
}

async function saveCloudDataInner(uid: string, rawSave: PlayerSaveData): Promise<void> {
  const clean = sanitizePlayerSave(rawSave);
  const savePath = `users/${uid}/saves/main`;
  const saveRef = doc(db, 'users', uid, 'saves', 'main');

  let exists = saveDocExistsCache.get(uid);
  if (exists === undefined) {
    try {
      const snap = await getDoc(saveRef);
      exists = snap.exists();
      saveDocExistsCache.set(uid, exists);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, savePath);
    }
  }

  const payload: Record<string, unknown> = {
    schemaVersion: clean.schemaVersion,
    character: clean.character,
    progress: clean.progress,
    boneMaterials: clean.boneMaterials,
    forgeResources: clean.forgeResources,
    equippedGear: clean.equippedGear,
    equipBag: clean.equipBag,
    slots: clean.slots,
    bag: clean.bag,
    minions: clean.minions,
    skillCastCounts: clean.skillCastCounts ?? {},
    subSkillBindings: clean.subSkillBindings ?? {},
    subSkillAutoCombo: clean.subSkillAutoCombo ?? {},
    giangLongUsedSubIds: clean.giangLongUsedSubIds ?? [],
    conqueredMaps: clean.conqueredMaps,
    graveyardQuest: clean.graveyardQuest,
    updatedAt: serverTimestamp(),
  };

  if (!exists) {
    try {
      await setDoc(saveRef, {
        uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
      saveDocExistsCache.set(uid, true);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'permission-denied') {
        let alreadyExists = false;
        try {
          const checkSnap = await getDoc(saveRef);
          alreadyExists = checkSnap.exists();
        } catch {
          alreadyExists = false;
        }
        if (alreadyExists) {
          saveDocExistsCache.set(uid, true);
          try {
            await updateDoc(saveRef, payload);
            return;
          } catch (updateErr) {
            handleFirestoreError(updateErr, OperationType.UPDATE, savePath);
          }
        }
      }
      handleFirestoreError(error, OperationType.CREATE, savePath);
    }
  } else {
    try {
      await updateDoc(saveRef, payload);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'not-found') {
        saveDocExistsCache.set(uid, false);
        try {
          await setDoc(saveRef, {
            uid,
            ...payload,
            createdAt: serverTimestamp(),
          });
          saveDocExistsCache.set(uid, true);
          return;
        } catch (createErr) {
          handleFirestoreError(createErr, OperationType.CREATE, savePath);
        }
      }
      handleFirestoreError(error, OperationType.UPDATE, savePath);
    }
  }
}

export async function deleteCloudSave(uid: string): Promise<void> {
  clearLocalPendingSave(uid);
  if (DEV_DISABLE_CLOUD_SAVE) {
    saveDocExistsCache.set(uid, false);
    return;
  }
  const savePath = `users/${uid}/saves/main`;
  const saveRef = doc(db, 'users', uid, 'saves', 'main');
  try {
    await deleteDoc(saveRef);
    saveDocExistsCache.set(uid, false);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, savePath);
  }
}

export function clearSaveExistsCache(uid?: string) {
  if (uid) {
    saveDocExistsCache.delete(uid);
  } else {
    saveDocExistsCache.clear();
  }
}
