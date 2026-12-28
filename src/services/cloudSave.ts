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
import type {
  BoneMaterials,
  BoneMaterialType,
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

const saveDocExistsCache = new Map<string, boolean>();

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

function sanitizeOwnedSkill(raw: OwnedSkill | null | undefined): OwnedSkill | null {
  if (!raw || typeof raw !== 'object') return null;
  if (!VALID_SKILL_IDS.has(raw.skillId)) return null;
  const uid = truncStr(raw.uid, 80);
  if (!uid) return null;
  return {
    uid,
    skillId: raw.skillId,
    rarity: raw.rarity,
    level: clampInt(raw.level, 1, 99, 1),
    bonusDmgPct: clampNum(raw.bonusDmgPct, 0, 1000, 0),
  };
}

function sanitizeEquipmentItem(raw: EquipmentItem | null | undefined): EquipmentItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const uid = truncStr(raw.uid, 80);
  if (!uid) return null;

  const clean: EquipmentItem = {
    uid,
    slot: raw.slot,
    name: truncStr(raw.name, 80, 'Trang bị'),
    rarity: raw.rarity,
    statLabel: truncStr(raw.statLabel, 160, ''),
    icon: raw.icon,
    visualId: truncStr(raw.visualId, 64, 'default'),
    primaryColor: truncStr(raw.primaryColor, 24, '#cbd5e1'),
    accentColor: truncStr(raw.accentColor, 24, '#94a3b8'),
  };

  if (raw.handedness === '1h' || raw.handedness === '2h') clean.handedness = raw.handedness;
  if (typeof raw.weaponKind === 'string') clean.weaponKind = truncStr(raw.weaponKind, 24) as EquipmentItem['weaponKind'];
  if (typeof raw.bookTier === 'string') clean.bookTier = truncStr(raw.bookTier, 12) as BoneMaterialType;
  if (Array.isArray(raw.inscribedSkills)) {
    clean.inscribedSkills = raw.inscribedSkills.slice(0, 2).map((s) => sanitizeOwnedSkill(s));
  }
  if (Array.isArray(raw.boneColors)) {
    clean.boneColors = raw.boneColors.slice(0, 25);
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
    clean.socketedGems = raw.socketedGems.slice(0, 6).map((g) => g ?? null);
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

function sanitizeMinion(raw: SavedMinion): SavedMinion {
  return {
    id: clampInt(raw.id, 1, 999999999, 1),
    tier: raw.tier,
    kind: raw.kind,
    name: truncStr(raw.name, 64, 'Ma Xương'),
    hp: clampNum(raw.hp, 1, 10000000, 100),
    maxHp: clampNum(raw.maxHp, 1, 10000000, 100),
    radius: clampNum(raw.radius, 4, 120, 16),
    speed: clampNum(raw.speed, 10, 1000, 140),
    damage: clampNum(raw.damage, 0, 1000000, 10),
    attackRange: clampNum(raw.attackRange, 10, 500, 60),
    scale: clampNum(raw.scale, 0.3, 5, 1),
    tint: truncStr(raw.tint, 24, '#e2e8f0'),
    soulCost: clampInt(raw.soulCost, 1, 10, 1),
    skills: Array.isArray(raw.skills)
      ? raw.skills.slice(0, 8).map((s) => truncStr(s, 48))
      : [],
  };
}

export function sanitizePlayerSave(raw: PlayerSaveData): PlayerSaveData {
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
    },
    progress: {
      kills: clampInt(raw.progress?.kills, 0, 10000000, 0),
      dropsCollected: clampInt(raw.progress?.dropsCollected, 0, 10000000, 0),
      zone: raw.progress?.zone === 'graveyard' ? 'graveyard' : 'citadel',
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
  };
}

export function computeSaveSignature(save: PlayerSaveData): string {
  const clean = sanitizePlayerSave(save);
  return JSON.stringify({
    lvl: clean.character.level,
    xp: Math.floor(clean.character.xp),
    sp: clean.character.statPoints,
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
  });
}

export async function ensureUserProfile(user: User): Promise<void> {
  const uid = user.uid;
  const displayName = truncStr(user.displayName || 'Người chơi', MAX_DISPLAY_NAME_LEN);
  const photoURL = truncStr(user.photoURL || '', MAX_PHOTO_URL_LEN);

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
}

export async function loadCloudSave(uid: string): Promise<PlayerSaveData | null> {
  const savePath = `users/${uid}/saves/main`;
  const saveRef = doc(db, 'users', uid, 'saves', 'main');
  try {
    const snap = await getDoc(saveRef);
    if (!snap.exists()) {
      saveDocExistsCache.set(uid, false);
      return null;
    }
    saveDocExistsCache.set(uid, true);
    const data = snap.data() as PlayerSaveData;
    return sanitizePlayerSave(data);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }
}

export async function saveCloudData(uid: string, rawSave: PlayerSaveData): Promise<void> {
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

  if (!exists) {
    try {
      await setDoc(saveRef, {
        uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      saveDocExistsCache.set(uid, true);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, savePath);
    }
  } else {
    try {
      await updateDoc(saveRef, {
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
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, savePath);
    }
  }
}

export async function deleteCloudSave(uid: string): Promise<void> {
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
