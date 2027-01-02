import crypto from 'crypto';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  BoneMaterialType,
  CharacterAppearance,
  CharacterGender,
  CompactEquipVisual,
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
} from '../chibi/types.ts';

const GRAVEYARD_W = 2800;
const GRAVEYARD_H = 1720;
const CITADEL_W = 1600;
const CITADEL_H = 1000;
const FARM_W = 4200;
const FARM_H = 3400;
const SMITHY_W = 1800;
const SMITHY_H = 1500;
const TRAINING_W = 1400;
const TRAINING_H = 960;
const BOSS_SPAWN_X = 2420;
const BOSS_SPAWN_Y = 470;
const SUB_BOSS_SPAWN_SEC = 180;
const BOSS_SPAWN_SEC = 300;
const WORLD_CHANNEL_ID = 'world-main';
const MAX_CHAT_HISTORY = 25;
const MAX_CHAT_LEN = 120;
const CHAT_COOLDOWN_MS = 750;
const CHAT_BUBBLE_MS = 4500;
const LOOT_ASSIST_RADIUS = 760;

interface MonsterDef {
  id: number;
  name: string;
  tier: MonsterTier;
  kind: MonsterKind;
  x: number;
  y: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  scale: number;
  tint: string;
}

const WORLD_MONSTER_DEFS: MonsterDef[] = [
  { id: 1, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 860, y: 540, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 2, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 1890, y: 520, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 3, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 880, y: 1180, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 4, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 1920, y: 1200, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 7, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 420, y: 310, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 8, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 430, y: 1410, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 9, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 2180, y: 740, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 10, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 2410, y: 1360, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 5, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', x: 2140, y: 740, maxHp: 300, speed: 118, damage: 30, radius: 20, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { id: 6, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', x: 640, y: 860, maxHp: 300, speed: 118, damage: 30, radius: 20, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { id: 11, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', x: 1400, y: 360, maxHp: 300, speed: 118, damage: 30, radius: 20, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { id: 12, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', x: 1400, y: 1360, maxHp: 300, speed: 118, damage: 30, radius: 20, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
];

const VALID_POSES = new Set<HeroPose>(['idle', 'run', 'windup', 'strike', 'cast']);
const VALID_SLOTS: EquipSlotKey[] = ['leftHand', 'rightHand', 'armor', 'helmet', 'cape', 'ring'];
const VALID_BONES = new Set<BoneMaterialType>(['white', 'blue', 'gold', 'red']);
const UID_RE = /^[a-zA-Z0-9_-]{4,128}$/;

interface ServerMonster {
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
  aiState: MonsterAIState;
  attackAngle: number;
  attackRange: number;
  alive: boolean;
  respawnTimer: number;
  tint: string;
  scale: number;
  patrolWait: number;
  targetX: number;
  targetY: number;
  targetPlayerUid: string | null;
  contributors: Map<string, number>;
}

interface WorldClient {
  ws: WebSocket;
  state: RemotePlayerState | null;
  lastChatAt: number;
  lastSyncAt: number;
  dirty: boolean;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeEquipped(raw: unknown): Partial<Record<EquipSlotKey, CompactEquipVisual | null>> {
  const out: Partial<Record<EquipSlotKey, CompactEquipVisual | null>> = {};
  if (!raw || typeof raw !== 'object') return out;
  const obj = raw as Record<string, unknown>;
  for (const slot of VALID_SLOTS) {
    const val = obj[slot];
    if (!val || typeof val !== 'object') {
      out[slot] = null;
      continue;
    }
    const item = val as Record<string, unknown>;
    const visualId = sanitizeText(item.visualId, 48);
    const icon = sanitizeText(item.icon, 24);
    const primaryColor = sanitizeText(item.primaryColor, 24);
    const accentColor = sanitizeText(item.accentColor, 24);
    if (!visualId || !icon) {
      out[slot] = null;
      continue;
    }
    const clean: CompactEquipVisual = {
      slot,
      visualId,
      icon: icon as CompactEquipVisual['icon'],
      primaryColor: primaryColor || '#cbd5e1',
      accentColor: accentColor || '#94a3b8',
    };
    if (typeof item.weaponKind === 'string') {
      clean.weaponKind = sanitizeText(item.weaponKind, 24) as CompactEquipVisual['weaponKind'];
    }
    if (item.handedness === '1h' || item.handedness === '2h') {
      clean.handedness = item.handedness;
    }
    if (Array.isArray(item.boneColors)) {
      clean.boneColors = item.boneColors
        .slice(0, 25)
        .filter((b): b is BoneMaterialType => typeof b === 'string' && VALID_BONES.has(b as BoneMaterialType));
    }
    if (typeof item.redGlow === 'boolean') {
      clean.redGlow = item.redGlow;
    }
    out[slot] = clean;
  }
  return out;
}

function sanitizeMinions(raw: unknown): RemoteMinionState[] {
  if (!Array.isArray(raw)) return [];
  const out: RemoteMinionState[] = [];
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const id = Number(m.id);
    if (!Number.isFinite(id)) continue;
    const tier: MonsterTier =
      m.tier === 'boss' || m.tier === 'sub_boss' || m.tier === 'elite' ? m.tier : 'normal';
    const kind: MonsterKind = m.kind === 'captain' ? 'captain' : 'raider';
    out.push({
      id: Math.floor(id),
      tier,
      kind,
      name: sanitizeText(m.name, 48) || 'Ma Xương',
      x: clamp(Number(m.x), 0, FARM_W),
      y: clamp(Number(m.y), 0, FARM_H),
      vx: clamp(Number(m.vx), -600, 600),
      vy: clamp(Number(m.vy), -600, 600),
      facing: m.facing === -1 ? -1 : 1,
      hp: clamp(Number(m.hp), 0, 10000000),
      maxHp: Math.max(1, clamp(Number(m.maxHp), 1, 10000000)),
      radius: clamp(Number(m.radius), 6, 90),
      scale: clamp(Number(m.scale), 0.3, 4.5),
      tint: sanitizeText(m.tint, 32) || 'rgba(226,232,240,0.6)',
    });
  }
  return out;
}

const VALID_HAIR_STYLES = new Set(['classic', 'ponytail', 'long', 'spiky', 'bun']);
const VALID_FACE_STYLES = new Set(['resolute', 'calm', 'sharp', 'mystic', 'fierce']);
const VALID_OUTFIT_STYLES = new Set(['novice', 'wanderer', 'ronin', 'hunter', 'noble']);

function sanitizeAppearance(raw: unknown, gender: CharacterGender): CharacterAppearance {
  const isFemale = gender === 'female';
  const defaultApp: CharacterAppearance = isFemale
    ? {
        hairStyle: 'long',
        hairColor: '#e2e8f0',
        faceStyle: 'sharp',
        outfitStyle: 'novice',
        outfitColor: '#fce7f3',
      }
    : {
        hairStyle: 'classic',
        hairColor: '#1f1726',
        faceStyle: 'resolute',
        outfitStyle: 'novice',
        outfitColor: '#ffffff',
      };
  if (!raw || typeof raw !== 'object') return defaultApp;
  const o = raw as Record<string, unknown>;
  const hairStyle =
    typeof o.hairStyle === 'string' && VALID_HAIR_STYLES.has(o.hairStyle)
      ? (o.hairStyle as CharacterAppearance['hairStyle'])
      : defaultApp.hairStyle;
  const hairColor =
    typeof o.hairColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.hairColor)
      ? o.hairColor
      : defaultApp.hairColor;
  const faceStyle =
    typeof o.faceStyle === 'string' && VALID_FACE_STYLES.has(o.faceStyle)
      ? (o.faceStyle as CharacterAppearance['faceStyle'])
      : defaultApp.faceStyle;
  const outfitStyle =
    typeof o.outfitStyle === 'string' && VALID_OUTFIT_STYLES.has(o.outfitStyle)
      ? (o.outfitStyle as CharacterAppearance['outfitStyle'])
      : defaultApp.outfitStyle;
  const outfitColor =
    typeof o.outfitColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.outfitColor)
      ? o.outfitColor
      : defaultApp.outfitColor;

  return { hairStyle, hairColor, faceStyle, outfitStyle, outfitColor };
}

function rollBonesForTier(tier: MonsterTier): BoneMaterialType[] {
  const rolls = tier === 'boss' ? 10 : tier === 'sub_boss' ? 5 : 1;
  const result: BoneMaterialType[] = [];
  for (let i = 0; i < rolls; i++) {
    const r = Math.random();
    if (tier === 'normal') {
      if (r < 0.1) result.push('white');
    } else if (tier === 'elite') {
      if (r < 0.05) result.push('blue');
      else if (r < 0.25) result.push('white');
    } else if (tier === 'sub_boss') {
      if (r < 0.05) result.push('gold');
      else if (r < 0.35) result.push('blue');
      else if (r < 0.65) result.push('white');
    } else {
      if (r < 0.05) result.push('red');
      else if (r < 0.15) result.push('gold');
      else if (r < 0.45) result.push('blue');
      else if (r < 0.75) result.push('white');
    }
  }
  return result;
}

function monsterToSnapshot(m: ServerMonster): ServerMonsterSnapshot {
  return {
    id: m.id,
    name: m.name,
    tier: m.tier,
    kind: m.kind,
    isBossSummon: m.isBossSummon,
    x: Math.round(m.x * 10) / 10,
    y: Math.round(m.y * 10) / 10,
    homeX: m.homeX,
    homeY: m.homeY,
    vx: Math.round(m.vx * 10) / 10,
    vy: Math.round(m.vy * 10) / 10,
    facing: m.facing,
    hp: Math.round(m.hp),
    maxHp: m.maxHp,
    radius: m.radius,
    speed: m.speed,
    damage: m.damage,
    aiState: m.aiState,
    attackAngle: Math.round(m.attackAngle * 100) / 100,
    attackRange: m.attackRange,
    alive: m.alive,
    tint: m.tint,
    scale: m.scale,
  };
}

export class SharedWorldChannel {
  public readonly wss: WebSocketServer;
  private clientsBySocket = new Map<WebSocket, WorldClient>();
  private clientsByUid = new Map<string, WorldClient>();
  private monsters = new Map<number, ServerMonster>();
  private chatHistory: WorldChatMessage[] = [];
  private subBossCountdown = SUB_BOSS_SPAWN_SEC;
  private bossCountdown = BOSS_SPAWN_SEC;
  private nextBossId = 9001;
  private tickTimer: ReturnType<typeof setInterval>;

  constructor() {
    this.wss = new WebSocketServer({ noServer: true });
    this.initMonsters();
    this.wss.on('connection', (ws) => this.handleConnection(ws));
    this.tickTimer = setInterval(() => this.tick(0.1), 100);
    // Keep server clean on shutdown
    this.wss.on('close', () => clearInterval(this.tickTimer));
  }

  private initMonsters(): void {
    for (const def of WORLD_MONSTER_DEFS) {
      this.monsters.set(def.id, this.createMonsterFromDef(def));
    }
  }

  private createMonsterFromDef(def: MonsterDef): ServerMonster {
    return {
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
      facing: def.x > GRAVEYARD_W / 2 ? -1 : 1,
      hp: def.maxHp,
      maxHp: def.maxHp,
      radius: def.radius,
      speed: def.speed,
      damage: def.damage,
      aiState: 'patrol',
      attackAngle: 0,
      attackRange: def.tier === 'boss' ? 225 : def.tier === 'sub_boss' ? 175 : 66,
      alive: true,
      respawnTimer: 0,
      tint: def.tint,
      scale: def.scale,
      patrolWait: 0.6 + Math.random() * 1.4,
      targetX: def.x,
      targetY: def.y,
      targetPlayerUid: null,
      contributors: new Map(),
    };
  }

  private spawnSubBoss(): void {
    const id = this.nextBossId++;
    const m = this.createMonsterFromDef({
      id,
      name: 'Boss Vàng',
      tier: 'sub_boss',
      kind: 'captain',
      x: BOSS_SPAWN_X - 72,
      y: BOSS_SPAWN_Y + 26,
      maxHp: 900,
      speed: 112,
      damage: 60,
      radius: 46,
      scale: 2.64,
      tint: 'rgba(250, 204, 21, 0.92)',
    });
    this.monsters.set(id, m);
    this.broadcast({ type: 'world:monster_spawned', monster: monsterToSnapshot(m) });
  }

  private spawnBoss(): void {
    const id = this.nextBossId++;
    const m = this.createMonsterFromDef({
      id,
      name: 'Boss Đỏ',
      tier: 'boss',
      kind: 'captain',
      x: BOSS_SPAWN_X + 72,
      y: BOSS_SPAWN_Y + 34,
      maxHp: 2400,
      speed: 102,
      damage: 150,
      radius: 58,
      scale: 3.52,
      tint: 'rgba(239, 68, 68, 0.95)',
    });
    this.monsters.set(id, m);
    this.broadcast({ type: 'world:monster_spawned', monster: monsterToSnapshot(m) });
  }

  private send(ws: WebSocket, msg: unknown): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  private broadcast(msg: unknown, excludeUid?: string): void {
    const payload = JSON.stringify(msg);
    for (const [uid, client] of this.clientsByUid) {
      if (excludeUid && uid === excludeUid) continue;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(payload);
      }
    }
  }

  private handleConnection(ws: WebSocket): void {
    const client: WorldClient = {
      ws,
      state: null,
      lastChatAt: 0,
      lastSyncAt: 0,
      dirty: false,
    };
    this.clientsBySocket.set(ws, client);

    ws.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      this.handleMessage(client, data);
    });

    ws.on('close', () => {
      this.clientsBySocket.delete(ws);
      const uid = client.state?.uid;
      if (uid && this.clientsByUid.get(uid) === client) {
        this.clientsByUid.delete(uid);
        this.broadcast({ type: 'world:player_left', uid });
      }
    });
  }

  private handleMessage(client: WorldClient, data: Record<string, unknown>): void {
    const type = data.type;

    if (type === 'world:join') {
      const uid = typeof data.uid === 'string' ? data.uid.trim() : '';
      if (!UID_RE.test(uid)) {
        this.send(client.ws, { type: 'world:error', message: 'Phiên đăng nhập không hợp lệ.' });
        return;
      }
      const name = sanitizeText(data.name, 20);
      if (name.length < 2) {
        this.send(client.ws, { type: 'world:error', message: 'Tên nhân vật chưa hợp lệ.' });
        return;
      }
      const gender: CharacterGender = data.gender === 'female' ? 'female' : 'male';
      const zone: GameZone =
        data.zone === 'graveyard'
          ? 'graveyard'
          : data.zone === 'farm'
            ? 'farm'
            : data.zone === 'smithy'
              ? 'smithy'
              : data.zone === 'training'
                ? 'training'
                : 'citadel';
      const maxX =
        zone === 'citadel'
          ? CITADEL_W
          : zone === 'farm'
            ? FARM_W
            : zone === 'smithy'
              ? SMITHY_W
              : zone === 'training'
                ? TRAINING_W
                : GRAVEYARD_W;
      const maxY =
        zone === 'citadel'
          ? CITADEL_H
          : zone === 'farm'
            ? FARM_H
            : zone === 'smithy'
              ? SMITHY_H
              : zone === 'training'
                ? TRAINING_H
                : GRAVEYARD_H;

      // Replace duplicate session for the same UID cleanly
      const prev = this.clientsByUid.get(uid);
      if (prev && prev !== client && prev.ws.readyState === WebSocket.OPEN) {
        prev.state = null;
        prev.ws.close(4000, 'Replaced by new session');
      }

      const state: RemotePlayerState = {
        uid,
        name,
        gender,
        appearance: sanitizeAppearance(data.appearance, gender),
        level: Math.max(1, Math.min(999, Math.floor(Number(data.level) || 1))),
        zone,
        x: clamp(Number(data.x) || maxX / 2, 0, maxX),
        y: clamp(Number(data.y) || maxY / 2, 0, maxY),
        vx: 0,
        vy: 0,
        facing: data.facing === -1 ? -1 : 1,
        pose: 'idle',
        walkPhase: 0,
        hp: Math.max(0, Math.min(1000000, Math.round(Number(data.hp) || 280))),
        maxHp: Math.max(1, Math.min(1000000, Math.round(Number(data.maxHp) || 280))),
        isBusyPanel: Boolean(data.isBusyPanel),
        equipped: sanitizeEquipped(data.equipped),
        minions: sanitizeMinions(data.minions),
      };

      client.state = state;
      client.dirty = true;
      this.clientsByUid.set(uid, client);

      const players = Array.from(this.clientsByUid.values())
        .map((c) => c.state)
        .filter((s): s is RemotePlayerState => Boolean(s));

      const monsters = Array.from(this.monsters.values()).map(monsterToSnapshot);

      this.send(client.ws, {
        type: 'world:init',
        channel: WORLD_CHANNEL_ID,
        selfUid: uid,
        players,
        monsters,
        subBossCountdown: Math.round(this.subBossCountdown * 10) / 10,
        bossCountdown: Math.round(this.bossCountdown * 10) / 10,
        chatHistory: this.chatHistory,
      });

      this.broadcast({ type: 'world:player_joined', player: state }, uid);
      return;
    }

    const p = client.state;
    if (!p) return;

    if (type === 'world:sync') {
      const zone: GameZone =
        data.zone === 'graveyard'
          ? 'graveyard'
          : data.zone === 'farm'
            ? 'farm'
            : data.zone === 'smithy'
              ? 'smithy'
              : data.zone === 'training'
                ? 'training'
                : 'citadel';
      const maxX =
        zone === 'citadel'
          ? CITADEL_W
          : zone === 'farm'
            ? FARM_W
            : zone === 'smithy'
              ? SMITHY_W
              : zone === 'training'
                ? TRAINING_W
                : GRAVEYARD_W;
      const maxY =
        zone === 'citadel'
          ? CITADEL_H
          : zone === 'farm'
            ? FARM_H
            : zone === 'smithy'
              ? SMITHY_H
              : zone === 'training'
                ? TRAINING_H
                : GRAVEYARD_H;
      p.zone = zone;
      p.x = clamp(Number(data.x), 0, maxX);
      p.y = clamp(Number(data.y), 0, maxY);
      p.vx = clamp(Number(data.vx), -1200, 1200);
      p.vy = clamp(Number(data.vy), -1200, 1200);
      p.facing = data.facing === -1 ? -1 : 1;
      p.pose = VALID_POSES.has(data.pose as HeroPose) ? (data.pose as HeroPose) : 'idle';
      p.walkPhase = Number.isFinite(Number(data.walkPhase)) ? Number(data.walkPhase) : 0;
      p.level = Math.max(1, Math.min(999, Math.floor(Number(data.level) || p.level)));
      p.hp = clamp(Number(data.hp), 0, 1000000);
      p.maxHp = Math.max(1, clamp(Number(data.maxHp), 1, 1000000));
      p.isBusyPanel = Boolean(data.isBusyPanel);
      if (typeof data.castColor === 'string') {
        p.castColor = sanitizeText(data.castColor, 24);
      }
      if (Number.isFinite(Number(data.castTimer))) {
        p.castTimer = clamp(Number(data.castTimer), 0, 5);
      }
      if (data.equipped !== undefined) {
        p.equipped = sanitizeEquipped(data.equipped);
      }
      if (data.minions !== undefined) {
        p.minions = sanitizeMinions(data.minions);
      }
      if (data.appearance !== undefined) {
        p.appearance = sanitizeAppearance(data.appearance, p.gender);
      }
      if (typeof data.name === 'string') {
        const cleanName = sanitizeText(data.name, 20);
        if (cleanName.length >= 2) p.name = cleanName;
      }
      if (data.gender === 'male' || data.gender === 'female') {
        p.gender = data.gender;
      }
      client.lastSyncAt = Date.now();
      client.dirty = true;
      return;
    }

    if (type === 'world:chat') {
      const now = Date.now();
      if (now - client.lastChatAt < CHAT_COOLDOWN_MS) return;
      const text = sanitizeText(data.text, MAX_CHAT_LEN);
      if (!text) return;
      client.lastChatAt = now;

      const msg: WorldChatMessage = {
        id: crypto.randomUUID(),
        uid: p.uid,
        name: p.name,
        gender: p.gender,
        zone: p.zone,
        text,
        timestamp: now,
      };
      p.chatText = text;
      p.chatExpiresAt = now + CHAT_BUBBLE_MS;
      client.dirty = true;

      this.chatHistory.push(msg);
      if (this.chatHistory.length > MAX_CHAT_HISTORY) {
        this.chatHistory.shift();
      }
      this.broadcast({ type: 'world:chat', message: msg });
      return;
    }

    if (type === 'world:attack_monster') {
      const monsterId = Number(data.monsterId);
      const m = this.monsters.get(monsterId);
      if (!m || !m.alive || p.zone !== 'graveyard') return;

      const dmg = Math.max(1, Math.min(25000, Math.round(Number(data.dmg) || 0)));
      if (dmg <= 0) return;
      const crit = Boolean(data.crit);
      const knockAngle = Number.isFinite(Number(data.knockAngle)) ? Number(data.knockAngle) : 0;
      const knockForce = clamp(Number(data.knockForce) || 0, 0, 420);
      const source =
        data.source === 'skill_necro' || data.source === 'minion' ? data.source : 'player';

      // Sync optional position hint if monster was knocked back/chasing reasonably close
      if (Number.isFinite(Number(data.mx)) && Number.isFinite(Number(data.my))) {
        const dx = Number(data.mx) - m.x;
        const dy = Number(data.my) - m.y;
        if (Math.hypot(dx, dy) < 260) {
          m.x = clamp(Number(data.mx), 80, GRAVEYARD_W - 80);
          m.y = clamp(Number(data.my), 80, GRAVEYARD_H - 80);
        }
      }

      m.hp = Math.max(0, m.hp - dmg);
      m.aiState = 'chase';
      m.targetPlayerUid = p.uid;
      m.contributors.set(p.uid, (m.contributors.get(p.uid) ?? 0) + dmg);

      this.broadcast({
        type: 'world:monster_hit',
        monsterId: m.id,
        hp: Math.round(m.hp),
        maxHp: m.maxHp,
        dmg,
        crit,
        knockAngle,
        knockForce,
        sourceUid: p.uid,
        source,
      });

      if (m.hp <= 0) {
        m.alive = false;
        m.respawnTimer = m.tier === 'elite' ? 5.2 : 3.6;

        if (m.tier === 'boss') {
          this.bossCountdown = BOSS_SPAWN_SEC;
        } else if (m.tier === 'sub_boss') {
          this.subBossCountdown = SUB_BOSS_SPAWN_SEC;
        }

        const xpReward =
          m.tier === 'boss' ? 500 : m.tier === 'sub_boss' ? 180 : m.tier === 'elite' ? 65 : 28;

        // Collect all qualifying players (damage contributors + nearby allies in graveyard)
        const rewardUids = new Set<string>(m.contributors.keys());
        for (const [uid, c] of this.clientsByUid) {
          if (
            c.state &&
            c.state.zone === 'graveyard' &&
            Math.hypot(c.state.x - m.x, c.state.y - m.y) <= LOOT_ASSIST_RADIUS
          ) {
            rewardUids.add(uid);
          }
        }

        // Send shared corpse / kill event to everyone
        this.broadcast({
          type: 'world:monster_dead',
          monster: monsterToSnapshot(m),
          killerUid: p.uid,
          killerName: p.name,
          source,
          subBossCountdown: Math.round(this.subBossCountdown * 10) / 10,
          bossCountdown: Math.round(this.bossCountdown * 10) / 10,
        });

        // Personal Loot per contributor/nearby ally so everyone shares rewards fairly
        for (const uid of rewardUids) {
          const recipient = this.clientsByUid.get(uid);
          if (!recipient || recipient.ws.readyState !== WebSocket.OPEN) continue;
          const bones = m.isBossSummon ? [] : rollBonesForTier(m.tier);
          this.send(recipient.ws, {
            type: 'world:personal_loot',
            monsterId: m.id,
            tier: m.tier,
            x: Math.round(m.x),
            y: Math.round(m.y),
            xp: xpReward,
            bones,
            isKiller: uid === p.uid,
          });
        }

        m.contributors.clear();
        if (m.tier === 'boss' || m.tier === 'sub_boss') {
          this.monsters.delete(m.id);
        }
      }
      return;
    }

    if (type === 'world:monster_pos') {
      // Lightweight AI position sync only from the player currently holding aggro
      const monsterId = Number(data.monsterId);
      const m = this.monsters.get(monsterId);
      if (!m || !m.alive || p.zone !== 'graveyard') return;
      if (!m.targetPlayerUid || m.targetPlayerUid === p.uid) {
        m.targetPlayerUid = p.uid;
        if (Number.isFinite(Number(data.x)) && Number.isFinite(Number(data.y))) {
          m.x = clamp(Number(data.x), 80, GRAVEYARD_W - 80);
          m.y = clamp(Number(data.y), 80, GRAVEYARD_H - 80);
        }
        if (Number.isFinite(Number(data.vx)) && Number.isFinite(Number(data.vy))) {
          m.vx = clamp(Number(data.vx), -600, 600);
          m.vy = clamp(Number(data.vy), -600, 600);
        }
        if (data.facing === -1 || data.facing === 1) m.facing = data.facing;
        if (typeof data.aiState === 'string') {
          m.aiState = data.aiState as MonsterAIState;
        }
        if (Number.isFinite(Number(data.attackAngle))) {
          m.attackAngle = Number(data.attackAngle);
        }
      }
    }
  }

  private tick(dt: number): void {
    const now = Date.now();

    // Update Boss Vàng / Boss Đỏ timers whenever the world has active players
    if (this.clientsByUid.size > 0) {
      let hasSubBoss = false;
      let hasBoss = false;
      for (const m of this.monsters.values()) {
        if (m.alive && m.tier === 'sub_boss') hasSubBoss = true;
        if (m.alive && m.tier === 'boss') hasBoss = true;
      }

      if (!hasSubBoss) {
        this.subBossCountdown = Math.max(0, this.subBossCountdown - dt);
        if (this.subBossCountdown <= 0) {
          this.spawnSubBoss();
        }
      }
      if (!hasBoss) {
        this.bossCountdown = Math.max(0, this.bossCountdown - dt);
        if (this.bossCountdown <= 0) {
          this.spawnBoss();
        }
      }
    }

    // Update monster respawns & idle patrol
    const graveyardPlayers: RemotePlayerState[] = [];
    for (const c of this.clientsByUid.values()) {
      if (c.state && c.state.zone === 'graveyard') {
        graveyardPlayers.push(c.state);
      }
      if (c.state?.chatExpiresAt && now >= c.state.chatExpiresAt) {
        c.state.chatText = undefined;
        c.state.chatExpiresAt = undefined;
        c.dirty = true;
      }
    }

    const monsterSnapshots: ServerMonsterSnapshot[] = [];
    for (const m of this.monsters.values()) {
      if (!m.alive) {
        if (m.tier === 'normal' || m.tier === 'elite') {
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0) {
            m.alive = true;
            m.hp = m.maxHp;
            m.x = m.homeX;
            m.y = m.homeY;
            m.vx = 0;
            m.vy = 0;
            m.aiState = 'patrol';
            m.targetPlayerUid = null;
            m.contributors.clear();
            this.broadcast({ type: 'world:monster_spawned', monster: monsterToSnapshot(m) });
          }
        }
        continue;
      }

      // Release aggro if tracked player left graveyard or disconnected
      if (m.targetPlayerUid) {
        const holder = this.clientsByUid.get(m.targetPlayerUid);
        if (!holder?.state || holder.state.zone !== 'graveyard') {
          m.targetPlayerUid = null;
          m.aiState = 'patrol';
        }
      }

      // Gentle server-side patrol when no player is actively pulling the monster
      if (!m.targetPlayerUid && graveyardPlayers.length > 0) {
        const dx = m.targetX - m.x;
        const dy = m.targetY - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 16) {
          m.vx = 0;
          m.vy = 0;
          m.patrolWait -= dt;
          if (m.patrolWait <= 0) {
            const ang = Math.random() * Math.PI * 2;
            const r = 45 + Math.random() * 90;
            m.targetX = clamp(m.homeX + Math.cos(ang) * r, 100, GRAVEYARD_W - 100);
            m.targetY = clamp(m.homeY + Math.sin(ang) * r, 100, GRAVEYARD_H - 100);
            m.patrolWait = 1.2 + Math.random() * 1.8;
          }
        } else {
          const sp = m.speed * 0.42;
          m.vx = (dx / dist) * sp;
          m.vy = (dy / dist) * sp;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.facing = m.vx >= 0 ? 1 : -1;
        }
      }

      monsterSnapshots.push(monsterToSnapshot(m));
    }

    // Broadcast player deltas at 10Hz
    const changedPlayers: RemotePlayerState[] = [];
    for (const c of this.clientsByUid.values()) {
      if (c.state && c.dirty) {
        changedPlayers.push(c.state);
        c.dirty = false;
      }
    }
    if (changedPlayers.length > 0) {
      this.broadcast({ type: 'world:players_delta', players: changedPlayers });
    }

    // Broadcast authoritative monster state & boss timers to graveyard players
    if (this.clientsByUid.size > 0) {
      const payload = JSON.stringify({
        type: 'world:tick',
        monsters: monsterSnapshots,
        subBossCountdown: Math.round(this.subBossCountdown),
        bossCountdown: Math.round(this.bossCountdown),
      });
      for (const c of this.clientsByUid.values()) {
        if (c.ws.readyState === WebSocket.OPEN) {
          c.ws.send(payload);
        }
      }
    }
  }
}
