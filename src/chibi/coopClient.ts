import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isQuotaExceededError,
  OperationType,
} from '../firebase.ts';
import type {
  BoneMaterialType,
  CharacterAppearance,
  CharacterGender,
  CompactEquipVisual,
  CoopWorldSnapshot,
  EquipSlotKey,
  GameZone,
  HeroPose,
  MonsterAIState,
  MonsterKind,
  MonsterTier,
  RemoteMinionState,
  RemotePlayerState,
  ServerMonsterSnapshot,
  WorldChatMessage,
} from './types.ts';
import { DEFAULT_APPEARANCE_FEMALE, DEFAULT_APPEARANCE_MALE } from './types.ts';

export type CoopConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

export interface CoopJoinPayload {
  uid: string;
  name: string;
  gender: CharacterGender;
  appearance?: CharacterAppearance;
  level: number;
  zone: GameZone;
  x: number;
  y: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  isBusyPanel: boolean;
  equipped: Partial<Record<EquipSlotKey, CompactEquipVisual | null>>;
  minions: RemoteMinionState[];
}

export interface CoopSyncPayload {
  zone: GameZone;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  pose: HeroPose;
  walkPhase: number;
  level: number;
  hp: number;
  maxHp: number;
  isBusyPanel: boolean;
  castColor?: string;
  castTimer?: number;
  name?: string;
  gender?: CharacterGender;
  appearance?: CharacterAppearance;
  equipped?: Partial<Record<EquipSlotKey, CompactEquipVisual | null>>;
  minions?: RemoteMinionState[];
}

export interface CoopMonsterHitEvent {
  monsterId: number;
  hp: number;
  maxHp: number;
  dmg: number;
  crit: boolean;
  knockAngle: number;
  knockForce: number;
  sourceUid: string;
  source: 'player' | 'skill_necro' | 'minion';
}

export interface CoopMonsterDeadEvent {
  monster: ServerMonsterSnapshot;
  killerUid: string;
  killerName: string;
  source: 'player' | 'skill_necro' | 'minion';
  subBossCountdown: number;
  bossCountdown: number;
}

export interface CoopPersonalLootEvent {
  monsterId: number;
  tier: MonsterTier;
  x: number;
  y: number;
  xp: number;
  bones: BoneMaterialType[];
  isKiller: boolean;
}

export interface CoopTickEvent {
  monsters: ServerMonsterSnapshot[];
  subBossCountdown: number;
  bossCountdown: number;
}

export interface CoopClientCallbacks {
  onStatusChange: (status: CoopConnectionStatus) => void;
  onInit: (snapshot: CoopWorldSnapshot) => void;
  onPlayerJoined: (player: RemotePlayerState) => void;
  onPlayerLeft: (uid: string) => void;
  onPlayersDelta: (players: RemotePlayerState[]) => void;
  onTick: (event: CoopTickEvent) => void;
  onMonsterSpawned: (monster: ServerMonsterSnapshot) => void;
  onMonsterHit: (event: CoopMonsterHitEvent) => void;
  onMonsterDead: (event: CoopMonsterDeadEvent) => void;
  onPersonalLoot: (event: CoopPersonalLootEvent) => void;
  onChat: (msg: WorldChatMessage) => void;
  onQuotaExceeded?: () => void;
}

const WORLD_CHANNEL_ID = 'world-main';
const SUB_BOSS_SPAWN_SEC = 180;
const BOSS_SPAWN_SEC = 300;
const BOSS_SPAWN_X = 2420;
const BOSS_SPAWN_Y = 470;
const LOOT_ASSIST_RADIUS = 760;
const PLAYER_STALE_MS = 90_000;
const HEARTBEAT_MS = 20_000;
const MOVE_SYNC_MIN_MS = 1000;
const IDLE_SYNC_MIN_MS = 1000;
const MONSTER_POS_SYNC_MS = 900;
const HIT_BATCH_MS = 160;

interface WorldMonsterSeedDef {
  key: string;
  id: number;
  name: string;
  tier: MonsterTier;
  kind: MonsterKind;
  isBossSummon: boolean;
  x: number;
  y: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  attackRange: number;
  scale: number;
  tint: string;
}

const WORLD_MONSTER_SEEDS: WorldMonsterSeedDef[] = [
  { key: 'm_1', id: 1, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', isBossSummon: false, x: 860, y: 540, maxHp: 100, speed: 78, damage: 15, radius: 17, attackRange: 44, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { key: 'm_2', id: 2, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', isBossSummon: false, x: 1890, y: 520, maxHp: 100, speed: 78, damage: 15, radius: 17, attackRange: 44, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { key: 'm_3', id: 3, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', isBossSummon: false, x: 880, y: 1180, maxHp: 100, speed: 78, damage: 15, radius: 17, attackRange: 44, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { key: 'm_4', id: 4, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', isBossSummon: false, x: 1920, y: 1200, maxHp: 100, speed: 78, damage: 15, radius: 17, attackRange: 44, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { key: 'm_7', id: 7, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', isBossSummon: false, x: 420, y: 310, maxHp: 100, speed: 78, damage: 15, radius: 17, attackRange: 44, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { key: 'm_8', id: 8, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', isBossSummon: false, x: 430, y: 1410, maxHp: 100, speed: 78, damage: 15, radius: 17, attackRange: 44, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { key: 'm_9', id: 9, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', isBossSummon: false, x: 2180, y: 740, maxHp: 100, speed: 78, damage: 15, radius: 17, attackRange: 44, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { key: 'm_10', id: 10, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', isBossSummon: false, x: 2410, y: 1360, maxHp: 100, speed: 78, damage: 15, radius: 17, attackRange: 44, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { key: 'm_5', id: 5, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', isBossSummon: false, x: 2140, y: 740, maxHp: 300, speed: 118, damage: 30, radius: 20, attackRange: 46, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { key: 'm_6', id: 6, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', isBossSummon: false, x: 640, y: 860, maxHp: 300, speed: 118, damage: 30, radius: 20, attackRange: 46, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { key: 'm_11', id: 11, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', isBossSummon: false, x: 1400, y: 360, maxHp: 300, speed: 118, damage: 30, radius: 20, attackRange: 46, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { key: 'm_12', id: 12, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', isBossSummon: false, x: 1400, y: 1360, maxHp: 300, speed: 118, damage: 30, radius: 20, attackRange: 46, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
];

const SUB_BOSS_SEED: WorldMonsterSeedDef = {
  key: 'm_sub_boss',
  id: 9001,
  name: 'Boss Vàng',
  tier: 'sub_boss',
  kind: 'captain',
  isBossSummon: false,
  x: BOSS_SPAWN_X - 72,
  y: BOSS_SPAWN_Y + 26,
  maxHp: 900,
  speed: 112,
  damage: 60,
  radius: 46,
  attackRange: 92,
  scale: 2.64,
  tint: 'rgba(250, 204, 21, 0.92)',
};

const BOSS_SEED: WorldMonsterSeedDef = {
  key: 'm_boss',
  id: 9501,
  name: 'Boss Đỏ',
  tier: 'boss',
  kind: 'captain',
  isBossSummon: false,
  x: BOSS_SPAWN_X + 72,
  y: BOSS_SPAWN_Y + 34,
  maxHp: 2400,
  speed: 102,
  damage: 150,
  radius: 58,
  attackRange: 108,
  scale: 3.52,
  tint: 'rgba(239, 68, 68, 0.95)',
};

interface WorldMonsterDocData {
  key: string;
  worldId: string;
  id: number;
  name: string;
  tier: MonsterTier;
  kind: MonsterKind;
  isBossSummon: boolean;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  attackRange: number;
  scale: number;
  tint: string;
  aiState: MonsterAIState;
  alive: boolean;
  respawnAtMs: number;
  lastHitByUid: string;
  lastHitByName: string;
  lastHitDmg: number;
  lastHitCrit: boolean;
  lastHitSeq: number;
  killerUid: string;
  killerName: string;
}

interface PendingMonsterHitBatch {
  monsterId: number;
  monsterKey: string;
  dmg: number;
  crit: boolean;
  knockAngle: number;
  knockForce: number;
  source: 'player' | 'skill_necro' | 'minion';
  mx: number;
  my: number;
  timer: ReturnType<typeof setTimeout> | null;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val * 10) / 10;
}

function sanitizeSafeName(raw: unknown): string {
  const clean = typeof raw === 'string'
    ? raw.replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20)
    : '';
  return clean.length >= 2 ? clean : 'Lữ Khách';
}

function sanitizeSafeAppearance(raw: unknown, gender: CharacterGender): CharacterAppearance {
  const fb = gender === 'female' ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE;
  if (!raw || typeof raw !== 'object') return { ...fb };
  const obj = raw as Record<string, unknown>;
  const safeStr = (val: unknown, fallback?: string, maxLen = 40): string | undefined => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.trim().slice(0, maxLen);
    return trimmed ? trimmed : fallback;
  };
  const rawBody = safeStr(obj.bodyShape, fb.bodyShape || 'balanced', 32);
  const bodyShape = rawBody === 'normal' ? 'balanced' : rawBody;
  const heightPercent =
    typeof obj.heightPercent === 'number' && Number.isFinite(obj.heightPercent)
      ? Math.max(75, Math.min(125, Math.round(obj.heightPercent)))
      : fb.heightPercent ?? 100;
  return {
    hairStyle: safeStr(obj.hairStyle, fb.hairStyle) || fb.hairStyle,
    hairColor: safeStr(obj.hairColor, fb.hairColor, 32) || fb.hairColor,
    faceStyle: safeStr(obj.faceStyle, fb.faceStyle) || fb.faceStyle,
    outfitStyle: safeStr(obj.outfitStyle, fb.outfitStyle) || fb.outfitStyle,
    outfitColor: safeStr(obj.outfitColor, fb.outfitColor, 32) || fb.outfitColor,
    skinColor: safeStr(obj.skinColor, fb.skinColor, 32),
    outfitAccentColor: safeStr(obj.outfitAccentColor, fb.outfitAccentColor, 32),
    hatStyle: safeStr(obj.hatStyle, 'none', 32),
    heldItem: safeStr(obj.heldItem, 'none', 32),
    eyeColor: safeStr(obj.eyeColor, fb.eyeColor, 32),
    browStyle: safeStr(obj.browStyle, fb.browStyle, 32),
    mouthStyle: safeStr(obj.mouthStyle, fb.mouthStyle, 32),
    faceShape: safeStr(obj.faceShape, fb.faceShape, 32),
    faceAccessory: safeStr(obj.faceAccessory, 'none', 32),
    bodyShape,
    beardStyle: gender === 'female' ? 'none' : safeStr(obj.beardStyle, 'none', 32),
    heightPercent,
  };
}

function sanitizeCompactEquipped(
  raw?: Partial<Record<EquipSlotKey, CompactEquipVisual | null>>
): Partial<Record<EquipSlotKey, CompactEquipVisual | null>> {
  const slots: EquipSlotKey[] = ['leftHand', 'rightHand', 'armor', 'helmet', 'cape', 'ring'];
  const out: Partial<Record<EquipSlotKey, CompactEquipVisual | null>> = {};
  if (!raw) return out;
  for (const s of slots) {
    const item = raw[s];
    if (!item) {
      out[s] = null;
      continue;
    }
    const clean: CompactEquipVisual = {
      slot: s,
      visualId: String(item.visualId ?? 'default').slice(0, 64),
      icon: (typeof item.icon === 'string' && item.icon ? item.icon.slice(0, 24) : 'sword') as CompactEquipVisual['icon'],
      primaryColor: String(item.primaryColor ?? '#cbd5e1').slice(0, 24),
      accentColor: String(item.accentColor ?? '#94a3b8').slice(0, 24),
    };
    if (item.weaponKind) clean.weaponKind = String(item.weaponKind).slice(0, 24) as CompactEquipVisual['weaponKind'];
    if (item.handedness === '1h' || item.handedness === '2h') clean.handedness = item.handedness;
    if (Array.isArray(item.boneColors)) clean.boneColors = item.boneColors.slice(0, 25);
    if (typeof item.redGlow === 'boolean') clean.redGlow = item.redGlow;
    out[s] = clean;
  }
  return out;
}

function sanitizeRemoteMinions(raw?: RemoteMinionState[]): RemoteMinionState[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 20).map((mn) => ({
    id: Math.max(1, Math.floor(Number(mn.id) || 1)),
    tier: mn.tier,
    kind: mn.kind,
    name: String(mn.name ?? 'Ma Xương').slice(0, 64),
    x: round1(clamp(Number(mn.x) || 0, -180, 4180)),
    y: round1(clamp(Number(mn.y) || 0, -180, 3180)),
    vx: round1(clamp(Number(mn.vx) || 0, -2500, 2500)),
    vy: round1(clamp(Number(mn.vy) || 0, -2500, 2500)),
    facing: mn.facing === -1 ? -1 : 1,
    hp: round1(clamp(Number(mn.hp) || 0, 0, 10000000)),
    maxHp: Math.max(1, round1(clamp(Number(mn.maxHp) || 1, 1, 10000000))),
    radius: round1(clamp(Number(mn.radius) || 16, 2, 160)),
    scale: round1(clamp(Number(mn.scale) || 1, 0.2, 6)),
    tint: String(mn.tint ?? '#e2e8f0').slice(0, 40),
  }));
}

function rollBonesForTier(tier: MonsterTier): BoneMaterialType[] {
  const rolls = tier === 'boss' ? 10 : tier === 'sub_boss' ? 5 : 1;
  const out: BoneMaterialType[] = [];
  for (let i = 0; i < rolls; i++) {
    const r = Math.random();
    if (tier === 'normal') {
      if (r < 0.1) out.push('white');
    } else if (tier === 'elite') {
      if (r < 0.05) out.push('blue');
      else if (r < 0.25) out.push('white');
    } else if (tier === 'sub_boss') {
      if (r < 0.05) out.push('gold');
      else if (r < 0.35) out.push('blue');
      else if (r < 0.65) out.push('white');
    } else {
      if (r < 0.05) out.push('red');
      else if (r < 0.15) out.push('gold');
      else if (r < 0.45) out.push('blue');
      else if (r < 0.75) out.push('white');
    }
  }
  return out;
}

function xpForTier(tier: MonsterTier): number {
  if (tier === 'boss') return 500;
  if (tier === 'sub_boss') return 180;
  if (tier === 'elite') return 65;
  return 28;
}

function toMonsterSnapshot(docData: WorldMonsterDocData): ServerMonsterSnapshot {
  return {
    id: docData.id,
    name: docData.name,
    tier: docData.tier,
    kind: docData.kind,
    isBossSummon: docData.isBossSummon,
    x: docData.x,
    y: docData.y,
    homeX: docData.homeX,
    homeY: docData.homeY,
    vx: docData.vx,
    vy: docData.vy,
    facing: docData.facing,
    hp: docData.hp,
    maxHp: docData.maxHp,
    radius: docData.radius,
    speed: docData.speed,
    damage: docData.damage,
    aiState: docData.aiState,
    attackAngle: 0,
    attackRange: docData.attackRange,
    alive: docData.alive,
    tint: docData.tint,
    scale: docData.scale,
  };
}

export class CoopWorldClient {
  private status: CoopConnectionStatus = 'disconnected';
  private callbacks: CoopClientCallbacks;
  private joinGetter: (() => CoopJoinPayload | null) | null = null;
  private selfUid = '';
  private selfName = 'Lữ Khách';
  private selfGender: CharacterGender = 'male';
  private selfZone: GameZone = 'citadel';
  private selfX = 760;
  private selfY = 620;
  private selfDocCreated = false;
  private pendingDisconnectDelete: Promise<void> | null = null;
  private quotaTripped = false;
  private initializedSent = false;

  private unsubPlayers: Unsubscribe | null = null;
  private unsubMonsters: Unsubscribe | null = null;
  private unsubWorldState: Unsubscribe | null = null;
  private unsubChat: Unsubscribe | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private hostTimer: ReturnType<typeof setInterval> | null = null;
  private unloadHandler: (() => void) | null = null;

  private serverClockOffsetMs: number | null = null;
  private activeRemotePlayers = new Map<string, { state: RemotePlayerState; seenAtMs: number; serverUpdatedMs: number | null }>();
  private worldMonsters = new Map<string, WorldMonsterDocData>();
  private monsterKeyById = new Map<number, string>();
  private seenMonsterHitSeq = new Map<string, number>();
  private seenMonsterAlive = new Map<string, boolean>();
  private localContributedMonsters = new Set<number>();
  private pendingHitBatches = new Map<number, PendingMonsterHitBatch>();
  private lastMonsterPosSentAt = new Map<number, number>();
  private lastMonsterPosSig = new Map<number, string>();
  private seenChatIds = new Set<string>();
  private chatHistory: WorldChatMessage[] = [];

  private subBossNextAtMs = Date.now() + SUB_BOSS_SPAWN_SEC * 1000;
  private bossNextAtMs = Date.now() + BOSS_SPAWN_SEC * 1000;

  private lastSyncSentAt = 0;
  private lastSyncSig = '';
  private lastEquipSnapshot: Partial<Record<EquipSlotKey, CompactEquipVisual | null>> = {};
  private lastAppearanceSnapshot: CharacterAppearance = { ...DEFAULT_APPEARANCE_MALE };
  private syncInFlight = false;
  private presenceQueue: Promise<void> = Promise.resolve();
  private seededMonstersOnce = false;
  private seededWorldStateOnce = false;
  private lastPingMs: number | null = null;

  constructor(callbacks: CoopClientCallbacks) {
    this.callbacks = callbacks;
  }

  public getStatus(): CoopConnectionStatus {
    return this.status;
  }

  public getPingMs(): number | null {
    if (!this.isConnected()) return null;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
    return this.lastPingMs;
  }

  public isConnected(): boolean {
    return this.status === 'connected' && !this.quotaTripped && Boolean(auth.currentUser);
  }

  public isQuotaTripped(): boolean {
    return this.quotaTripped;
  }

  private setStatus(next: CoopConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    if (next !== 'connected') {
      this.lastPingMs = null;
    }
    this.callbacks.onStatusChange(next);
  }

  private handleError(error: unknown, op: OperationType, path: string): boolean {
    if (isQuotaExceededError(error)) {
      this.tripQuotaFallback();
      return true;
    }
    try {
      handleFirestoreError(error, op, path);
    } catch {
      // handleFirestoreError logs rich FirestoreErrorInfo for debugging
    }
    return false;
  }

  private tripQuotaFallback(): void {
    if (this.quotaTripped) return;
    this.quotaTripped = true;
    this.teardownListeners();
    this.setStatus('disconnected');
    this.callbacks.onQuotaExceeded?.();
  }

  public connect(joinGetter: () => CoopJoinPayload | null): void {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) {
      this.disconnect();
      return;
    }
    const nextJoin = joinGetter();
    if (!nextJoin) return;

    this.joinGetter = joinGetter;
    this.quotaTripped = false;

    const alreadyConnectedSameUser =
      this.selfUid === currentUser.uid &&
      (this.unsubPlayers !== null || this.status === 'connecting');
    if (alreadyConnectedSameUser) {
      this.selfName = sanitizeSafeName(nextJoin.name);
      this.selfGender = nextJoin.gender;
      this.selfZone = nextJoin.zone;
      this.selfX = nextJoin.x;
      this.selfY = nextJoin.y;
      this.lastAppearanceSnapshot = sanitizeSafeAppearance(nextJoin.appearance, nextJoin.gender);
      this.lastEquipSnapshot = sanitizeCompactEquipped(nextJoin.equipped);
      void this.pushPresence(
        {
          zone: nextJoin.zone,
          x: nextJoin.x,
          y: nextJoin.y,
          vx: 0,
          vy: 0,
          facing: nextJoin.facing,
          pose: 'idle',
          walkPhase: 0,
          level: nextJoin.level,
          hp: nextJoin.hp,
          maxHp: nextJoin.maxHp,
          isBusyPanel: nextJoin.isBusyPanel,
          name: this.selfName,
          gender: nextJoin.gender,
          appearance: this.lastAppearanceSnapshot,
          equipped: this.lastEquipSnapshot,
          minions: nextJoin.minions,
        },
        true
      );
      return;
    }

    this.teardownListeners();
    this.selfUid = currentUser.uid;
    this.selfName = sanitizeSafeName(nextJoin.name);
    this.selfGender = nextJoin.gender;
    this.selfZone = nextJoin.zone;
    this.selfX = nextJoin.x;
    this.selfY = nextJoin.y;
    this.lastAppearanceSnapshot = sanitizeSafeAppearance(nextJoin.appearance, nextJoin.gender);
    this.lastEquipSnapshot = sanitizeCompactEquipped(nextJoin.equipped);
    this.selfDocCreated = false;
    this.initializedSent = false;
    this.seededMonstersOnce = false;
    this.seededWorldStateOnce = false;
    this.serverClockOffsetMs = null;
    this.activeRemotePlayers.clear();
    this.worldMonsters.clear();
    this.monsterKeyById.clear();
    this.seenMonsterHitSeq.clear();
    this.seenMonsterAlive.clear();
    this.localContributedMonsters.clear();
    this.seenChatIds.clear();
    this.chatHistory = [];

    this.setStatus('connecting');
    void this.startFirestoreSubscriptions(nextJoin);
  }

  private teardownListeners(): void {
    if (this.unsubPlayers) {
      this.unsubPlayers();
      this.unsubPlayers = null;
    }
    if (this.unsubMonsters) {
      this.unsubMonsters();
      this.unsubMonsters = null;
    }
    if (this.unsubWorldState) {
      this.unsubWorldState();
      this.unsubWorldState = null;
    }
    if (this.unsubChat) {
      this.unsubChat();
      this.unsubChat = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.hostTimer) {
      clearInterval(this.hostTimer);
      this.hostTimer = null;
    }
    for (const batch of this.pendingHitBatches.values()) {
      if (batch.timer) clearTimeout(batch.timer);
    }
    this.pendingHitBatches.clear();
    if (this.unloadHandler && typeof window !== 'undefined') {
      window.removeEventListener('pagehide', this.unloadHandler);
      window.removeEventListener('beforeunload', this.unloadHandler);
      this.unloadHandler = null;
    }
  }

  public disconnect(): void {
    const uidToRemove = this.selfUid;
    this.teardownListeners();
    this.joinGetter = null;
    this.selfUid = '';
    this.selfDocCreated = false;
    this.initializedSent = false;
    this.activeRemotePlayers.clear();
    this.worldMonsters.clear();
    this.monsterKeyById.clear();
    this.seenChatIds.clear();
    this.chatHistory = [];
    this.setStatus('disconnected');

    if (uidToRemove && auth.currentUser?.uid === uidToRemove && !this.quotaTripped) {
      const delPromise = deleteDoc(doc(db, 'world_players', uidToRemove))
        .catch(() => {
          // ignore cleanup error on sign-out
        })
        .finally(() => {
          if (this.pendingDisconnectDelete === delPromise) {
            this.pendingDisconnectDelete = null;
          }
        });
      this.pendingDisconnectDelete = delPromise;
    }
  }

  private async startFirestoreSubscriptions(initialJoin: CoopJoinPayload): Promise<void> {
    if (!this.selfUid || this.quotaTripped) return;

    await this.pushPresence(
      {
        zone: initialJoin.zone,
        x: initialJoin.x,
        y: initialJoin.y,
        vx: 0,
        vy: 0,
        facing: initialJoin.facing,
        pose: 'idle',
        walkPhase: 0,
        level: initialJoin.level,
        hp: initialJoin.hp,
        maxHp: initialJoin.maxHp,
        isBusyPanel: initialJoin.isBusyPanel,
        name: this.selfName,
        gender: initialJoin.gender,
        appearance: this.lastAppearanceSnapshot,
        equipped: this.lastEquipSnapshot,
        minions: initialJoin.minions,
      },
      true
    );
    if (this.quotaTripped || !this.selfUid) return;

    // 1. Live world_players listener
    const playersQ = query(
      collection(db, 'world_players'),
      where('worldId', '==', WORLD_CHANNEL_ID),
      limit(30)
    );
    this.unsubPlayers = onSnapshot(
      playersQ,
      (snap) => {
        if (this.quotaTripped) return;
        const nowLocal = Date.now();
        const presentUids = new Set<string>();
        const deltas: RemotePlayerState[] = [];
        const joined: RemotePlayerState[] = [];

        for (const docSnap of snap.docs) {
          const raw = docSnap.data({ serverTimestamps: 'estimate' }) as Record<string, unknown>;
          const uid = String(raw.uid ?? docSnap.id);
          const tsVal = raw.updatedAt instanceof Timestamp ? raw.updatedAt.toMillis() : null;

          if (uid === this.selfUid) {
            if (!docSnap.metadata.hasPendingWrites && tsVal !== null) {
              this.serverClockOffsetMs = tsVal - nowLocal;
            }
            continue;
          }

          // Prune stale docs (>90s inactive) without clock-skew issues
          if (tsVal !== null && this.serverClockOffsetMs !== null) {
            const approxServerNow = nowLocal + this.serverClockOffsetMs;
            if (approxServerNow - tsVal > PLAYER_STALE_MS) {
              continue;
            }
          }

          presentUids.add(uid);
          const gender: CharacterGender = raw.gender === 'female' ? 'female' : 'male';
          const rp: RemotePlayerState = {
            uid,
            name: sanitizeSafeName(raw.name),
            gender,
            appearance: sanitizeSafeAppearance(raw.appearance, gender),
            level: Math.max(1, Math.floor(Number(raw.level) || 1)),
            zone:
              raw.zone === 'graveyard'
                ? 'graveyard'
                : raw.zone === 'farm'
                  ? 'farm'
                  : raw.zone === 'smithy'
                    ? 'smithy'
                    : raw.zone === 'training'
                      ? 'training'
                      : 'citadel',
            x: Number(raw.x) || 760,
            y: Number(raw.y) || 620,
            vx: Number(raw.vx) || 0,
            vy: Number(raw.vy) || 0,
            facing: raw.facing === -1 ? -1 : 1,
            pose:
              raw.pose === 'run' ||
              raw.pose === 'windup' ||
              raw.pose === 'strike' ||
              raw.pose === 'cast'
                ? raw.pose
                : 'idle',
            walkPhase: Number(raw.walkPhase) || 0,
            hp: Number(raw.hp) || 100,
            maxHp: Math.max(1, Number(raw.maxHp) || 100),
            isBusyPanel: Boolean(raw.isBusyPanel),
            castColor: typeof raw.castColor === 'string' ? raw.castColor : '',
            castTimer: Number(raw.castTimer) || 0,
            equipped: sanitizeCompactEquipped(
              raw.equipped as Partial<Record<EquipSlotKey, CompactEquipVisual | null>>
            ),
            minions: sanitizeRemoteMinions(raw.minions as RemoteMinionState[]),
          };

          const existing = this.activeRemotePlayers.get(uid);
          this.activeRemotePlayers.set(uid, {
            state: rp,
            seenAtMs: nowLocal,
            serverUpdatedMs: tsVal,
          });
          if (!existing) {
            joined.push(rp);
          } else {
            deltas.push(rp);
          }
        }

        // Remove players whose doc disappeared or went stale
        for (const uid of Array.from(this.activeRemotePlayers.keys())) {
          if (!presentUids.has(uid)) {
            this.activeRemotePlayers.delete(uid);
            if (this.initializedSent) {
              this.callbacks.onPlayerLeft(uid);
            }
          }
        }

        if (!this.initializedSent) {
          this.maybeEmitInit();
        } else {
          for (const pl of joined) {
            this.callbacks.onPlayerJoined(pl);
          }
          if (deltas.length > 0) {
            this.callbacks.onPlayersDelta(deltas);
          }
        }
      },
      (error) => {
        this.handleError(error, OperationType.LIST, 'world_players');
      }
    );

    // 2. Live world_monsters listener
    const monstersQ = query(
      collection(db, 'world_monsters'),
      where('worldId', '==', WORLD_CHANNEL_ID),
      limit(40)
    );
    this.unsubMonsters = onSnapshot(
      monstersQ,
      (snap) => {
        if (this.quotaTripped) return;

        const missingSeeds = WORLD_MONSTER_SEEDS.filter(
          (seed) => !snap.docs.some((d) => d.id === seed.key)
        );
        if (missingSeeds.length > 0 && !this.seededMonstersOnce) {
          this.seededMonstersOnce = true;
          void this.seedMissingMonsters(missingSeeds);
        }

        const tickSnapshots: ServerMonsterSnapshot[] = [];
        for (const docSnap of snap.docs) {
          const d = docSnap.data() as Partial<WorldMonsterDocData>;
          if (!d || typeof d.id !== 'number' || !d.key) continue;
          const mDoc: WorldMonsterDocData = {
            key: String(d.key),
            worldId: WORLD_CHANNEL_ID,
            id: Number(d.id),
            name: String(d.name ?? 'Ma Xương'),
            tier: (d.tier as MonsterTier) || 'normal',
            kind: (d.kind as MonsterKind) || 'raider',
            isBossSummon: Boolean(d.isBossSummon),
            x: Number(d.x ?? 800),
            y: Number(d.y ?? 600),
            homeX: Number(d.homeX ?? d.x ?? 800),
            homeY: Number(d.homeY ?? d.y ?? 600),
            vx: Number(d.vx ?? 0),
            vy: Number(d.vy ?? 0),
            facing: d.facing === -1 ? -1 : 1,
            hp: Number(d.hp ?? 100),
            maxHp: Math.max(1, Number(d.maxHp ?? 100)),
            radius: Number(d.radius ?? 17),
            speed: Number(d.speed ?? 78),
            damage: Number(d.damage ?? 15),
            attackRange: Number(d.attackRange ?? 44),
            scale: Number(d.scale ?? 1),
            tint: String(d.tint ?? 'rgba(226, 232, 240, 0.55)'),
            aiState: (d.aiState as MonsterAIState) || 'patrol',
            alive: Boolean(d.alive),
            respawnAtMs: Number(d.respawnAtMs ?? 0),
            lastHitByUid: String(d.lastHitByUid ?? ''),
            lastHitByName: String(d.lastHitByName ?? ''),
            lastHitDmg: Number(d.lastHitDmg ?? 0),
            lastHitCrit: Boolean(d.lastHitCrit),
            lastHitSeq: Number(d.lastHitSeq ?? 0),
            killerUid: String(d.killerUid ?? ''),
            killerName: String(d.killerName ?? ''),
          };

          const prevAlive = this.seenMonsterAlive.get(mDoc.key);
          const prevSeq = this.seenMonsterHitSeq.get(mDoc.key) ?? mDoc.lastHitSeq;
          this.worldMonsters.set(mDoc.key, mDoc);
          this.monsterKeyById.set(mDoc.id, mDoc.key);
          this.seenMonsterAlive.set(mDoc.key, mDoc.alive);
          this.seenMonsterHitSeq.set(mDoc.key, mDoc.lastHitSeq);

          const snapItem = toMonsterSnapshot(mDoc);
          tickSnapshots.push(snapItem);

          if (this.initializedSent) {
            if (prevAlive === false && mDoc.alive) {
              this.localContributedMonsters.delete(mDoc.id);
              this.callbacks.onMonsterSpawned(snapItem);
            } else if (prevAlive === undefined && mDoc.alive && (mDoc.tier === 'boss' || mDoc.tier === 'sub_boss')) {
              this.callbacks.onMonsterSpawned(snapItem);
            }

            if (mDoc.lastHitSeq > prevSeq && mDoc.lastHitDmg > 0) {
              this.callbacks.onMonsterHit({
                monsterId: mDoc.id,
                hp: mDoc.hp,
                maxHp: mDoc.maxHp,
                dmg: mDoc.lastHitDmg,
                crit: mDoc.lastHitCrit,
                knockAngle: 0,
                knockForce: 85,
                sourceUid: mDoc.lastHitByUid,
                source: 'player',
              });
            }

            if (prevAlive === true && !mDoc.alive) {
              const subCd = Math.max(0, Math.ceil((this.subBossNextAtMs - Date.now()) / 1000));
              const bossCd = Math.max(0, Math.ceil((this.bossNextAtMs - Date.now()) / 1000));
              this.callbacks.onMonsterDead({
                monster: snapItem,
                killerUid: mDoc.killerUid,
                killerName: mDoc.killerName || mDoc.lastHitByName || 'Đồng đội',
                source: 'player',
                subBossCountdown: subCd,
                bossCountdown: bossCd,
              });
              const contributed =
                this.localContributedMonsters.has(mDoc.id) || mDoc.killerUid === this.selfUid;
              const inAssistRange =
                this.selfZone === 'graveyard' &&
                Math.hypot(this.selfX - mDoc.x, this.selfY - mDoc.y) <= LOOT_ASSIST_RADIUS;
              this.localContributedMonsters.delete(mDoc.id);
              if (contributed || inAssistRange) {
                this.callbacks.onPersonalLoot({
                  monsterId: mDoc.id,
                  tier: mDoc.tier,
                  x: mDoc.x,
                  y: mDoc.y,
                  xp: xpForTier(mDoc.tier),
                  bones: mDoc.isBossSummon ? [] : rollBonesForTier(mDoc.tier),
                  isKiller: mDoc.killerUid === this.selfUid,
                });
              }
            }
          }
        }

        if (!this.initializedSent) {
          if (tickSnapshots.length > 0) {
            this.maybeEmitInit();
          }
        } else {
          this.callbacks.onTick({
            monsters: tickSnapshots,
            subBossCountdown: Math.max(0, Math.ceil((this.subBossNextAtMs - Date.now()) / 1000)),
            bossCountdown: Math.max(0, Math.ceil((this.bossNextAtMs - Date.now()) / 1000)),
          });
        }
      },
      (error) => {
        this.handleError(error, OperationType.LIST, 'world_monsters');
      }
    );

    // 3. Live world_state/world-main listener (shared Boss countdowns)
    const stateRef = doc(db, 'world_state', WORLD_CHANNEL_ID);
    this.unsubWorldState = onSnapshot(
      stateRef,
      (snap) => {
        if (this.quotaTripped) return;
        if (!snap.exists()) {
          if (!this.seededWorldStateOnce) {
            this.seededWorldStateOnce = true;
            void this.seedWorldState();
          }
          return;
        }
        const data = snap.data() as { subBossNextAtMs?: number; bossNextAtMs?: number };
        if (typeof data.subBossNextAtMs === 'number') {
          this.subBossNextAtMs = data.subBossNextAtMs;
        }
        if (typeof data.bossNextAtMs === 'number') {
          this.bossNextAtMs = data.bossNextAtMs;
        }
      },
      (error) => {
        this.handleError(error, OperationType.GET, 'world_state/world-main');
      }
    );

    // 4. Live world_chat listener (single where + limit, client-sorted to avoid composite index requirements)
    const chatQ = query(
      collection(db, 'world_chat'),
      where('worldId', '==', WORLD_CHANNEL_ID),
      limit(40)
    );
    this.unsubChat = onSnapshot(
      chatQ,
      (snap) => {
        if (this.quotaTripped) return;
        const msgs: WorldChatMessage[] = [];
        for (const d of snap.docs) {
          const data = d.data() as Record<string, unknown>;
          const id = String(data.id ?? d.id);
          msgs.push({
            id,
            uid: String(data.uid ?? ''),
            name: sanitizeSafeName(data.name),
            gender: data.gender === 'female' ? 'female' : 'male',
            zone:
              data.zone === 'graveyard'
                ? 'graveyard'
                : data.zone === 'farm'
                  ? 'farm'
                  : data.zone === 'smithy'
                    ? 'smithy'
                    : data.zone === 'training'
                      ? 'training'
                      : 'citadel',
            text: String(data.text ?? '').slice(0, 120),
            timestamp: Number(data.createdAtMs ?? Date.now()),
          });
        }
        msgs.sort((a, b) => a.timestamp - b.timestamp);
        const latest25 = msgs.slice(-25);
        this.chatHistory = latest25;

        if (this.initializedSent) {
          for (const m of latest25) {
            if (!this.seenChatIds.has(m.id)) {
              this.seenChatIds.add(m.id);
              this.callbacks.onChat(m);
            }
          }
        } else {
          for (const m of latest25) {
            this.seenChatIds.add(m.id);
          }
        }
      },
      (error) => {
        this.handleError(error, OperationType.LIST, 'world_chat');
      }
    );

    // 5. Heartbeat & host maintenance timers
    this.heartbeatTimer = setInterval(() => {
      if (this.quotaTripped || !this.selfUid) return;
      const now = Date.now();
      // Prune stale remote players locally even if no Firestore change fired
      for (const [uid, entry] of Array.from(this.activeRemotePlayers.entries())) {
        if (entry.serverUpdatedMs !== null && this.serverClockOffsetMs !== null) {
          if (now + this.serverClockOffsetMs - entry.serverUpdatedMs > PLAYER_STALE_MS) {
            this.activeRemotePlayers.delete(uid);
            this.callbacks.onPlayerLeft(uid);
          }
        } else if (now - entry.seenAtMs > PLAYER_STALE_MS + 30_000) {
          this.activeRemotePlayers.delete(uid);
          this.callbacks.onPlayerLeft(uid);
        }
      }

      if (now - this.lastSyncSentAt >= HEARTBEAT_MS && this.joinGetter) {
        const j = this.joinGetter();
        if (j) {
          void this.pushPresence(
            {
              zone: j.zone,
              x: j.x,
              y: j.y,
              vx: 0,
              vy: 0,
              facing: j.facing,
              pose: 'idle',
              walkPhase: 0,
              level: j.level,
              hp: j.hp,
              maxHp: j.maxHp,
              isBusyPanel: j.isBusyPanel,
              name: j.name,
              gender: j.gender,
              appearance: j.appearance,
              equipped: j.equipped,
              minions: j.minions,
            },
            true
          );
        }
      }
    }, 5000);

    this.hostTimer = setInterval(() => {
      void this.runHostMaintenance();
    }, 1500);

    if (typeof window !== 'undefined') {
      this.unloadHandler = () => {
        if (this.selfUid && !this.quotaTripped) {
          void deleteDoc(doc(db, 'world_players', this.selfUid)).catch(() => {});
        }
      };
      window.addEventListener('pagehide', this.unloadHandler);
      window.addEventListener('beforeunload', this.unloadHandler);
    }

    // Ensure init fires promptly even if monsters are still seeding
    setTimeout(() => {
      if (!this.initializedSent && !this.quotaTripped && this.selfUid) {
        this.maybeEmitInit();
      }
    }, 700);
  }

  private maybeEmitInit(): void {
    if (this.initializedSent || this.quotaTripped || !this.selfUid) return;
    this.initializedSent = true;
    this.setStatus('connected');

    const remoteList = Array.from(this.activeRemotePlayers.values()).map((e) => e.state);
    const monsterSnaps =
      this.worldMonsters.size > 0
        ? Array.from(this.worldMonsters.values()).map(toMonsterSnapshot)
        : WORLD_MONSTER_SEEDS.map((s) => ({
            id: s.id,
            name: s.name,
            tier: s.tier,
            kind: s.kind,
            isBossSummon: s.isBossSummon,
            x: s.x,
            y: s.y,
            homeX: s.x,
            homeY: s.y,
            vx: 0,
            vy: 0,
            facing: 1 as const,
            hp: s.maxHp,
            maxHp: s.maxHp,
            radius: s.radius,
            speed: s.speed,
            damage: s.damage,
            aiState: 'patrol' as const,
            attackAngle: 0,
            attackRange: s.attackRange,
            alive: true,
            tint: s.tint,
            scale: s.scale,
          }));

    this.callbacks.onInit({
      channel: WORLD_CHANNEL_ID,
      selfUid: this.selfUid,
      players: remoteList,
      monsters: monsterSnaps,
      subBossCountdown: Math.max(0, Math.ceil((this.subBossNextAtMs - Date.now()) / 1000)),
      bossCountdown: Math.max(0, Math.ceil((this.bossNextAtMs - Date.now()) / 1000)),
      chatHistory: [...this.chatHistory],
    });
  }

  private isWorldHost(): boolean {
    if (!this.selfUid) return false;
    const graveyardUids: string[] = [];
    if (this.selfZone === 'graveyard') graveyardUids.push(this.selfUid);
    for (const e of this.activeRemotePlayers.values()) {
      if (e.state.zone === 'graveyard') graveyardUids.push(e.state.uid);
    }
    if (graveyardUids.length > 0) {
      graveyardUids.sort();
      return graveyardUids[0] === this.selfUid;
    }
    const allUids = [this.selfUid, ...Array.from(this.activeRemotePlayers.keys())].sort();
    return allUids[0] === this.selfUid;
  }

  private async seedMissingMonsters(missing: WorldMonsterSeedDef[]): Promise<void> {
    if (this.quotaTripped || !auth.currentUser) return;
    for (const def of missing) {
      if (this.quotaTripped) return;
      const ref = doc(db, 'world_monsters', def.key);
      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          if (snap.exists()) return;
          tx.set(ref, {
            key: def.key,
            worldId: WORLD_CHANNEL_ID,
            id: def.id,
            name: def.name,
            tier: def.tier,
            kind: def.kind,
            isBossSummon: def.isBossSummon,
            x: def.x,
            y: def.y,
            homeX: def.x,
            homeY: def.y,
            vx: 0,
            vy: 0,
            facing: 1,
            hp: def.maxHp,
            maxHp: def.maxHp,
            radius: def.radius,
            speed: def.speed,
            damage: def.damage,
            attackRange: def.attackRange,
            scale: def.scale,
            tint: def.tint,
            aiState: 'patrol',
            alive: true,
            respawnAtMs: 0,
            lastHitByUid: '',
            lastHitByName: '',
            lastHitDmg: 0,
            lastHitCrit: false,
            lastHitSeq: 0,
            killerUid: '',
            killerName: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      } catch (err) {
        if (this.handleError(err, OperationType.WRITE, `world_monsters/${def.key}`)) return;
      }
    }
  }

  private async seedWorldState(): Promise<void> {
    if (this.quotaTripped || !auth.currentUser) return;
    const ref = doc(db, 'world_state', WORLD_CHANNEL_ID);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists()) return;
        const now = Date.now();
        tx.set(ref, {
          worldId: WORLD_CHANNEL_ID,
          subBossNextAtMs: now + SUB_BOSS_SPAWN_SEC * 1000,
          bossNextAtMs: now + BOSS_SPAWN_SEC * 1000,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    } catch (err) {
      this.handleError(err, OperationType.WRITE, 'world_state/world-main');
    }
  }

  private async runHostMaintenance(): Promise<void> {
    if (this.quotaTripped || !this.isConnected() || !this.isWorldHost()) return;
    const now = Date.now();

    // 1. Respawn dead normal & elite monsters whose timer elapsed
    for (const m of this.worldMonsters.values()) {
      if (m.alive || (m.tier !== 'normal' && m.tier !== 'elite')) continue;
      if (m.respawnAtMs > 0 && now >= m.respawnAtMs) {
        const ref = doc(db, 'world_monsters', m.key);
        try {
          await updateDoc(ref, {
            alive: true,
            hp: m.maxHp,
            maxHp: m.maxHp,
            x: m.homeX,
            y: m.homeY,
            vx: 0,
            vy: 0,
            facing: 1,
            aiState: 'patrol',
            respawnAtMs: 0,
            lastHitByUid: '',
            lastHitByName: '',
            lastHitDmg: 0,
            lastHitCrit: false,
            lastHitSeq: (m.lastHitSeq || 0) + 1,
            killerUid: '',
            killerName: '',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          if (this.handleError(err, OperationType.UPDATE, `world_monsters/${m.key}`)) return;
        }
      }
    }

    // 2. Spawn Sub-Boss / Boss on shared world timer
    const subDoc = this.worldMonsters.get(SUB_BOSS_SEED.key);
    if ((!subDoc || !subDoc.alive) && now >= this.subBossNextAtMs) {
      await this.spawnOrReviveBoss(SUB_BOSS_SEED);
    }
    const bossDoc = this.worldMonsters.get(BOSS_SEED.key);
    if ((!bossDoc || !bossDoc.alive) && now >= this.bossNextAtMs) {
      await this.spawnOrReviveBoss(BOSS_SEED);
    }
  }

  public async summonSubBossNow(): Promise<void> {
    if (this.quotaTripped || !this.isConnected()) return;
    await this.spawnOrReviveBoss(SUB_BOSS_SEED);
    await this.writeWorldStateTimers(Date.now(), this.bossNextAtMs);
  }

  public async summonBossNow(): Promise<void> {
    if (this.quotaTripped || !this.isConnected()) return;
    await this.spawnOrReviveBoss(BOSS_SEED);
    await this.writeWorldStateTimers(this.subBossNextAtMs, Date.now());
  }

  private async writeWorldStateTimers(subBossNextAtMs: number, bossNextAtMs: number): Promise<void> {
    if (this.quotaTripped || !auth.currentUser) return;
    const ref = doc(db, 'world_state', WORLD_CHANNEL_ID);
    try {
      await updateDoc(ref, {
        subBossNextAtMs,
        bossNextAtMs,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'not-found') {
        try {
          await setDoc(ref, {
            worldId: WORLD_CHANNEL_ID,
            subBossNextAtMs,
            bossNextAtMs,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (createErr) {
          this.handleError(createErr, OperationType.WRITE, 'world_state/world-main');
        }
        return;
      }
      this.handleError(err, OperationType.UPDATE, 'world_state/world-main');
    }
  }

  private async spawnOrReviveBoss(def: WorldMonsterSeedDef): Promise<void> {
    if (this.quotaTripped || !auth.currentUser) return;
    const ref = doc(db, 'world_monsters', def.key);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) {
          tx.set(ref, {
            key: def.key,
            worldId: WORLD_CHANNEL_ID,
            id: def.id,
            name: def.name,
            tier: def.tier,
            kind: def.kind,
            isBossSummon: false,
            x: def.x,
            y: def.y,
            homeX: def.x,
            homeY: def.y,
            vx: 0,
            vy: 0,
            facing: 1,
            hp: def.maxHp,
            maxHp: def.maxHp,
            radius: def.radius,
            speed: def.speed,
            damage: def.damage,
            attackRange: def.attackRange,
            scale: def.scale,
            tint: def.tint,
            aiState: 'patrol',
            alive: true,
            respawnAtMs: 0,
            lastHitByUid: '',
            lastHitByName: '',
            lastHitDmg: 0,
            lastHitCrit: false,
            lastHitSeq: 0,
            killerUid: '',
            killerName: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return;
        }
        const cur = snap.data() as WorldMonsterDocData;
        if (cur.alive) return;
        tx.update(ref, {
          alive: true,
          hp: def.maxHp,
          maxHp: def.maxHp,
          x: def.x,
          y: def.y,
          vx: 0,
          vy: 0,
          facing: 1,
          aiState: 'patrol',
          respawnAtMs: 0,
          lastHitByUid: '',
          lastHitByName: '',
          lastHitDmg: 0,
          lastHitCrit: false,
          lastHitSeq: (cur.lastHitSeq || 0) + 1,
          killerUid: '',
          killerName: '',
          updatedAt: serverTimestamp(),
        });
      });
    } catch (err) {
      this.handleError(err, OperationType.WRITE, `world_monsters/${def.key}`);
    }
  }

  public sendSync(payload: CoopSyncPayload, force = false): void {
    if (this.quotaTripped || !this.selfUid || !auth.currentUser) return;
    this.selfZone = payload.zone;
    this.selfX = payload.x;
    this.selfY = payload.y;
    if (payload.name) this.selfName = sanitizeSafeName(payload.name);
    if (payload.gender) this.selfGender = payload.gender;
    if (payload.appearance) {
      this.lastAppearanceSnapshot = sanitizeSafeAppearance(payload.appearance, this.selfGender);
    }
    if (payload.equipped) {
      this.lastEquipSnapshot = sanitizeCompactEquipped(payload.equipped);
    }

    const now = Date.now();
    const isMovingOrActing =
      Math.abs(payload.vx) > 4 ||
      Math.abs(payload.vy) > 4 ||
      payload.pose === 'windup' ||
      payload.pose === 'strike' ||
      payload.pose === 'cast';
    const minInterval = isMovingOrActing ? MOVE_SYNC_MIN_MS : IDLE_SYNC_MIN_MS;
    if (!force && now - this.lastSyncSentAt < minInterval) return;

    const quantizedMinions = sanitizeRemoteMinions(payload.minions).map((m) => ({
      ...m,
      x: Math.round(m.x / 6) * 6,
      y: Math.round(m.y / 6) * 6,
    }));
    const sig = JSON.stringify({
      z: payload.zone,
      x: Math.round(payload.x / 4) * 4,
      y: Math.round(payload.y / 4) * 4,
      f: payload.facing,
      p: payload.pose,
      hp: Math.round(payload.hp),
      lvl: payload.level,
      busy: payload.isBusyPanel,
      name: this.selfName,
      g: this.selfGender,
      app: this.lastAppearanceSnapshot,
      eq: this.lastEquipSnapshot,
      mn: quantizedMinions.map((m) => [m.id, m.x, m.y, m.hp]),
    });

    if (!force && sig === this.lastSyncSig && now - this.lastSyncSentAt < HEARTBEAT_MS) {
      return;
    }

    if (this.syncInFlight && !force) return;
    this.lastSyncSig = sig;
    this.lastSyncSentAt = now;
    void this.pushPresence(payload, false);
  }

  private pushPresence(payload: CoopSyncPayload, allowCreate: boolean): Promise<void> {
    const next = this.presenceQueue
      .catch(() => {})
      .then(() => this.pushPresenceInner(payload, allowCreate));
    this.presenceQueue = next;
    return next;
  }

  private async pushPresenceInner(payload: CoopSyncPayload, allowCreate: boolean): Promise<void> {
    const uid = this.selfUid;
    if (
      this.quotaTripped ||
      !uid ||
      !auth.currentUser ||
      auth.currentUser.uid !== uid ||
      !auth.currentUser.emailVerified
    ) {
      return;
    }
    this.syncInFlight = true;
    const ref = doc(db, 'world_players', uid);
    const gender: CharacterGender = payload.gender ?? this.selfGender;
    const name = sanitizeSafeName(payload.name ?? this.selfName);
    const appearance = sanitizeSafeAppearance(payload.appearance ?? this.lastAppearanceSnapshot, gender);
    const equipped = sanitizeCompactEquipped(payload.equipped ?? this.lastEquipSnapshot);
    const minions = sanitizeRemoteMinions(payload.minions);
    const validPose: HeroPose =
      payload.pose === 'run' ||
      payload.pose === 'windup' ||
      payload.pose === 'strike' ||
      payload.pose === 'cast'
        ? payload.pose
        : 'idle';

    const mutableFields = {
      name,
      gender,
      appearance,
      level: clamp(Math.floor(payload.level || 1), 1, 999),
      zone:
        payload.zone === 'graveyard'
          ? ('graveyard' as const)
          : payload.zone === 'farm'
            ? ('farm' as const)
            : ('citadel' as const),
      x: round1(clamp(payload.x, 0, 4200)),
      y: round1(clamp(payload.y, 0, 3400)),
      vx: round1(clamp(payload.vx, -2500, 2500)),
      vy: round1(clamp(payload.vy, -2500, 2500)),
      facing: payload.facing === -1 ? (-1 as const) : (1 as const),
      pose: validPose,
      walkPhase: round1(clamp(payload.walkPhase, -999999, 999999)),
      hp: round1(clamp(payload.hp, 0, 1000000)),
      maxHp: Math.max(1, round1(clamp(payload.maxHp, 1, 1000000))),
      isBusyPanel: Boolean(payload.isBusyPanel),
      castColor: String(payload.castColor ?? '').slice(0, 24),
      castTimer: round1(clamp(Number(payload.castTimer ?? 0), 0, 10)),
      equipped,
      minions,
      clientUpdatedMs: Date.now(),
      updatedAt: serverTimestamp(),
    };

    const writeFreshDoc = async () => {
      await setDoc(ref, {
        uid,
        worldId: WORLD_CHANNEL_ID,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
      this.selfDocCreated = true;
    };

    const recreateStaleDoc = async () => {
      await deleteDoc(ref);
      const afterDel = await getDoc(ref).catch(() => null);
      if (this.selfUid !== uid || this.quotaTripped || auth.currentUser?.uid !== uid) {
        return;
      }
      if (!afterDel || !afterDel.exists()) {
        await writeFreshDoc();
      } else {
        await updateDoc(ref, mutableFields);
        this.selfDocCreated = true;
      }
    };

    try {
      if (this.pendingDisconnectDelete) {
        await this.pendingDisconnectDelete;
      }
      if (this.selfUid !== uid || this.quotaTripped || auth.currentUser?.uid !== uid) {
        return;
      }

      if (!this.selfDocCreated || allowCreate) {
        const snap = await getDoc(ref);
        if (this.selfUid !== uid || this.quotaTripped || auth.currentUser?.uid !== uid) {
          return;
        }
        if (!snap.exists()) {
          const t0 = performance.now();
          await writeFreshDoc();
          this.lastPingMs = Math.max(1, Math.round(performance.now() - t0));
        } else {
          try {
            const t0 = performance.now();
            await updateDoc(ref, mutableFields);
            this.lastPingMs = Math.max(1, Math.round(performance.now() - t0));
            this.selfDocCreated = true;
          } catch (updateErr) {
            const code = (updateErr as { code?: string })?.code ?? '';
            if (code === 'not-found') {
              await writeFreshDoc();
            } else if (code === 'permission-denied') {
              // Recover cleanly if a legacy/stale presence doc fails update rules
              await recreateStaleDoc();
            } else {
              throw updateErr;
            }
          }
        }
      } else {
        try {
          const t0 = performance.now();
          await updateDoc(ref, mutableFields);
          this.lastPingMs = Math.max(1, Math.round(performance.now() - t0));
          this.selfDocCreated = true;
        } catch (err) {
          const code = (err as { code?: string })?.code ?? '';
          if (code === 'not-found' || code === 'permission-denied') {
            const checkSnap = await getDoc(ref).catch(() => null);
            if (this.selfUid !== uid || this.quotaTripped || auth.currentUser?.uid !== uid) {
              return;
            }
            if (!checkSnap || !checkSnap.exists()) {
              await writeFreshDoc();
            } else {
              await recreateStaleDoc();
            }
          } else {
            throw err;
          }
        }
      }
    } catch (err) {
      // Ignore late failure if user disconnected or signed out mid-request
      if (this.selfUid !== uid || !auth.currentUser || auth.currentUser.uid !== uid) {
        return;
      }
      this.handleError(err, OperationType.WRITE, `world_players/${uid}`);
    } finally {
      this.syncInFlight = false;
    }
  }

  public sendAttackMonster(opts: {
    monsterId: number;
    dmg: number;
    crit: boolean;
    knockAngle: number;
    knockForce: number;
    source: 'player' | 'skill_necro' | 'minion';
    mx: number;
    my: number;
  }): void {
    if (this.quotaTripped || !this.isConnected()) return;
    const key = this.monsterKeyById.get(opts.monsterId) ?? `m_${opts.monsterId}`;
    this.localContributedMonsters.add(opts.monsterId);

    const existing = this.pendingHitBatches.get(opts.monsterId);
    if (existing) {
      existing.dmg += Math.max(1, Math.round(opts.dmg));
      existing.crit = existing.crit || opts.crit;
      existing.knockAngle = opts.knockAngle;
      existing.knockForce = opts.knockForce;
      existing.source = opts.source;
      existing.mx = opts.mx;
      existing.my = opts.my;
      return;
    }

    const batch: PendingMonsterHitBatch = {
      monsterId: opts.monsterId,
      monsterKey: key,
      dmg: Math.max(1, Math.round(opts.dmg)),
      crit: opts.crit,
      knockAngle: opts.knockAngle,
      knockForce: opts.knockForce,
      source: opts.source,
      mx: opts.mx,
      my: opts.my,
      timer: setTimeout(() => {
        this.pendingHitBatches.delete(opts.monsterId);
        void this.flushMonsterHit(batch);
      }, HIT_BATCH_MS),
    };
    this.pendingHitBatches.set(opts.monsterId, batch);
  }

  private async flushMonsterHit(batch: PendingMonsterHitBatch): Promise<void> {
    if (this.quotaTripped || !this.selfUid || !auth.currentUser) return;
    const ref = doc(db, 'world_monsters', batch.monsterKey);
    try {
      let bossDiedTier: MonsterTier | null = null;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return;
        const cur = snap.data() as WorldMonsterDocData;
        if (!cur.alive) return;

        const nextHp = Math.max(0, Math.round((Number(cur.hp) - batch.dmg) * 10) / 10);
        const died = nextHp <= 0;
        const now = Date.now();
        const respawnDelay =
          cur.tier === 'elite' ? 5200 : cur.tier === 'normal' ? 3600 : 0;

        tx.update(ref, {
          hp: nextHp,
          alive: !died,
          x: round1(clamp(batch.mx, 0, 4000)),
          y: round1(clamp(batch.my, 0, 3000)),
          vx: 0,
          vy: 0,
          facing: cur.facing === -1 ? -1 : 1,
          aiState: cur.aiState,
          respawnAtMs: died && respawnDelay > 0 ? now + respawnDelay : 0,
          lastHitByUid: this.selfUid,
          lastHitByName: this.selfName,
          lastHitDmg: clamp(Math.round(batch.dmg), 0, 10000000),
          lastHitCrit: Boolean(batch.crit),
          lastHitSeq: (Number(cur.lastHitSeq) || 0) + 1,
          killerUid: died ? this.selfUid : cur.killerUid || '',
          killerName: died ? this.selfName : cur.killerName || '',
          updatedAt: serverTimestamp(),
        });

        if (died && (cur.tier === 'sub_boss' || cur.tier === 'boss')) {
          bossDiedTier = cur.tier;
        }
      });

      if (bossDiedTier) {
        const now = Date.now();
        const nextSub =
          bossDiedTier === 'sub_boss' ? now + SUB_BOSS_SPAWN_SEC * 1000 : this.subBossNextAtMs;
        const nextBoss =
          bossDiedTier === 'boss' ? now + BOSS_SPAWN_SEC * 1000 : this.bossNextAtMs;
        await this.writeWorldStateTimers(nextSub, nextBoss);
      }
    } catch (err) {
      this.handleError(err, OperationType.UPDATE, `world_monsters/${batch.monsterKey}`);
    }
  }

  public sendMonsterPos(
    monsterId: number,
    x: number,
    y: number,
    vx: number,
    vy: number,
    facing: 1 | -1,
    aiState: MonsterAIState,
    _attackAngle: number
  ): void {
    if (this.quotaTripped || !this.isConnected()) return;
    const key = this.monsterKeyById.get(monsterId);
    if (!key) return;
    const m = this.worldMonsters.get(key);
    if (!m || !m.alive) return;

    const now = Date.now();
    const prevTime = this.lastMonsterPosSentAt.get(monsterId) ?? 0;
    if (now - prevTime < MONSTER_POS_SYNC_MS) return;

    const qx = Math.round(x / 36) * 36;
    const qy = Math.round(y / 36) * 36;
    const sig = `${qx}:${qy}:${facing}:${aiState}`;
    if (this.lastMonsterPosSig.get(monsterId) === sig) return;

    this.lastMonsterPosSentAt.set(monsterId, now);
    this.lastMonsterPosSig.set(monsterId, sig);

    void updateDoc(doc(db, 'world_monsters', key), {
      x: round1(clamp(x, 0, 4000)),
      y: round1(clamp(y, 0, 3000)),
      vx: round1(clamp(vx, -2500, 2500)),
      vy: round1(clamp(vy, -2500, 2500)),
      facing: facing === -1 ? -1 : 1,
      aiState,
      hp: m.hp,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      this.handleError(err, OperationType.UPDATE, `world_monsters/${key}`);
    });
  }

  public sendChat(text: string): void {
    if (this.quotaTripped || !this.isConnected() || !this.selfUid) return;
    const clean = text.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 120);
    if (!clean) return;
    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    void setDoc(doc(db, 'world_chat', msgId), {
      id: msgId,
      worldId: WORLD_CHANNEL_ID,
      uid: this.selfUid,
      name: this.selfName,
      gender: this.selfGender,
      zone: this.selfZone,
      text: clean,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    }).catch((err) => {
      this.handleError(err, OperationType.CREATE, `world_chat/${msgId}`);
    });
  }
}
