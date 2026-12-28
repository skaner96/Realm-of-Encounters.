import { requestQueuedImage } from './assetLoader.ts';
import { chibiAudio } from './audio.ts';
import {
  computeEffectiveStats,
  drawLayeredHero,
  generateRandomEquip,
  STARTER_TEST_BAG,
} from './gear.ts';
import {
  BOSS_SPAWN_X,
  BOSS_SPAWN_Y,
  drawBonePile2D,
  drawBossTombLandmark,
  drawGraveProp2D,
  drawGraveyardFloor2D,
  drawSkeleton2D,
  GRAVE_PROPS,
  type TileDeco,
} from './graveyardRenderer.ts';
import {
  BLACKSMITH_DOOR_X,
  BLACKSMITH_DOOR_Y,
  BLACKSMITH_EXIT_RESET_RADIUS,
  BLACKSMITH_HALF_H,
  BLACKSMITH_HALF_W,
  BLACKSMITH_TRIGGER_RADIUS,
  BLACKSMITH_X,
  BLACKSMITH_Y,
  CITADEL_GATE_Y,
  CITADEL_H,
  CITADEL_PROPS,
  CITADEL_W,
  drawBlacksmithShop2D,
  drawCitadelFloor2D,
  drawCitadelProp2D,
  drawWoodenCitadelGate,
  GATE_HALF_H,
  GRAVEYARD_GATE_Y,
  GRAVEYARD_H,
  GRAVEYARD_W,
} from './citadelRenderer.ts';
import {
  BONE_TIER_ORDER,
  canInscribeSkillInBook,
  createInitialForgeResources,
  formatItemStatLabel,
  GEM_DEFS,
  getBookAllowedRarityLabel,
  getEnhanceCost,
  getEnhanceSuccessRate,
  getItemSocketSlots,
  isHeavyShieldItem,
  isSmallShieldItem,
  isSpellbookItem,
  isTwoHandedItem,
  matchBoneCraftingGrid,
  MAX_ENHANCE_LEVEL,
} from './forge.ts';
import {
  computeSkillCooldown,
  computeSkillDamage,
  generateRandomSkill,
  RARITY_INFO,
  SKILL_TEMPLATES,
} from './skills.ts';
import type {
  Afterimage,
  AreaEffect,
  BoneMaterials,
  BoneMaterialType,
  BossTelegraph,
  CameraViewMode,
  DroppedSkillOrb,
  EquipSlotKey,
  EquipmentItem,
  EquippedSlot,
  FloatingText,
  ForgeActionResult,
  ForgeResources,
  GameZone,
  GemType,
  GroundDecal,
  HeroPose,
  HudSnapshot,
  MonsterCorpse,
  MonsterState,
  MonsterTier,
  OwnedSkill,
  Particle,
  PickupNotice,
  PlayerClone,
  PlayerState,
  PlayerStatsBreakdown,
  Projectile,
  SkillRarity,
  SkillId,
  SlashArc,
  StatKey,
  SummonedMinion,
  WorldNpc,
} from './types.ts';
import {
  createCitadelResidentNpcs,
  createGateGuardNpcs,
  drawCitadelResidentSprite,
  drawGateGuardSprite,
  drawPatrolSoldierSprite,
  drawNpcSpeechBubble,
  getInterNpcDialogue,
} from './npcs.ts';
import { renderFirstPersonScene } from './firstPersonRenderer.ts';
import type { PlayerSaveData, SavedMinion } from '../services/cloudSave.ts';
import {
  getSkillDragRadius,
  getSkillDragRange,
  getSkillKind,
  popHoldFade,
  vfxSprites,
  type SkillKind,
} from './vfxAssets.ts';

export const MAX_SKILL_SLOTS = 3;
export const MAX_EQUIP_BAG = 20;

export const WORLD_W = GRAVEYARD_W;
export const WORLD_H = GRAVEYARD_H;
const WALL_PAD = 58;
const HIT_DROP_CHANCE = 0.24;
const HIT_PITY_THRESHOLD = 6;
const DASH_MAX_COOLDOWN = 0.62;
const SUB_BOSS_SPAWN_SEC = 180; // 3 minutes (Boss Vàng)
const BOSS_SPAWN_SEC = 300; // 5 minutes (Boss Đỏ)

interface MonsterSpawnDef {
  id: number;
  name: string;
  tier: MonsterTier;
  kind: 'raider' | 'captain';
  x: number;
  y: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  scale: number;
  tint: string;
}

const MONSTER_SPAWNS: MonsterSpawnDef[] = [
  // Center-West & Center-East normal skeletons (+50% damage: 10 -> 15)
  { id: 1, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 860, y: 540, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 2, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 1890, y: 520, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 3, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 880, y: 1180, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 4, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 1920, y: 1200, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  // Outer expansion patrols (keeping west doorway safe)
  { id: 7, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 420, y: 310, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 8, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 430, y: 1410, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 9, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 2180, y: 740, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  { id: 10, name: 'Bộ Xương Trắng', tier: 'normal', kind: 'raider', x: 2410, y: 1360, maxHp: 100, speed: 78, damage: 15, radius: 17, scale: 0.88, tint: 'rgba(226, 232, 240, 0.55)' },
  // Elites across the arena (+50% damage: 20 -> 30)
  { id: 5, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', x: 2140, y: 740, maxHp: 300, speed: 118, damage: 30, radius: 20, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { id: 6, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', x: 640, y: 860, maxHp: 300, speed: 118, damage: 30, radius: 20, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { id: 11, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', x: 1400, y: 360, maxHp: 300, speed: 118, damage: 30, radius: 20, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
  { id: 12, name: 'Ma Xương Kiếm', tier: 'elite', kind: 'raider', x: 1400, y: 1360, maxHp: 300, speed: 118, damage: 30, radius: 20, scale: 1.0, tint: 'rgba(96, 165, 250, 0.65)' },
];

interface AmbientEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  color: string;
}

interface RibbonNode {
  x: number;
  y: number;
}

export class ChibiGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private hitstopTimer = 0;
  private shakeMag = 0;
  private hudSyncTimer = 0;

  // Cinematic polish states
  private screenFlash = 0;
  private screenFlashColor = '#fb7185';
  private zoomPunch = 0;
  private skyDarken = 0;
  private heroJumpZ = 0;
  private heroJumpVz = 0;
  private heroCastTimer = 0;
  private heroCastColor = '#f43f5e';
  private heroShear = 0;
  private heroPrevVx = 0;
  private swordSwingTimer = 0;
  private swordSwingAngle = 0;
  private swordSwingDir = 1;
  private swordSwingColor = '#f43f5e';
  private capeRibbonLeft: RibbonNode[] = [];
  private capeRibbonRight: RibbonNode[] = [];

  private active = false;
  private paused = false;
  private viewW = 1280;
  private viewH = 720;
  private camX = CITADEL_W / 2;
  private camY = CITADEL_H / 2;
  private zoom = 0.92;
  private minZoom = 0.5;
  private maxZoom = 1.85;
  private cameraFreePan = false;
  private zone: GameZone = 'citadel';
  private gateOpen = 0;
  private transitionPhase: 'none' | 'out' | 'in' = 'none';
  private transitionAlpha = 0;
  private pendingZone: GameZone | null = null;
  private safeWarnTimer = 0;
  private viewMode: CameraViewMode = 'topdown';
  private fpYaw = 0;
  private fpPitchOffset = 0;
  private fpRoll = 0;
  private fpBobPhase = 0;
  private fpMoveSpeedNorm = 0;
  private lastPointerX: number | null = null;
  private skillDragTarget: {
    slotIndex: number;
    skillId: SkillId;
    kind: SkillKind;
    worldX: number;
    worldY: number;
    radius: number;
    range: number;
    color: string;
    cancelled: boolean;
  } | null = null;

  private keys = new Set<string>();
  private moveVec = { x: 0, y: 0 };
  private touchMoveVec = { x: 0, y: 0 };
  private pointerScreen = { x: 0, y: 0, active: false };
  private pointerWorld = { x: WORLD_W / 2 + 120, y: WORLD_H / 2 };
  private attackingHold = false;

  private heroPoses: Record<HeroPose, HTMLImageElement>;
  private heroPoseReady: Record<HeroPose, boolean> = {
    idle: false,
    run: false,
    windup: false,
    strike: false,
    cast: false,
  };
  private raiderImg: HTMLImageElement | null = null;
  private raiderAttackImg: HTMLImageElement | null = null;
  private captainImg: HTMLImageElement | null = null;
  private captainAttackImg: HTMLImageElement | null = null;
  private imgsReady = {
    raider: false,
    raiderAttack: false,
    captain: false,
    captainAttack: false,
  };

  private tiles: TileDeco[] = [];
  private embers: AmbientEmber[] = [];

  private player: PlayerState;
  private monsters: MonsterState[] = [];
  private corpses: MonsterCorpse[] = [];
  private clones: PlayerClone[] = [];
  private minions: SummonedMinion[] = [];
  private gateGuards: WorldNpc[] = [];
  private citadelResidents: WorldNpc[] = [];
  private drops: DroppedSkillOrb[] = [];
  private afterimages: Afterimage[] = [];
  private slashes: SlashArc[] = [];
  private projectiles: Projectile[] = [];
  private areas: AreaEffect[] = [];
  private decals: GroundDecal[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];

  private slots: (EquippedSlot | null)[] = [null, null, null, null, null];
  private bookSlotCooldowns: [number, number] = [0, 0];
  private bookSlotMaxCooldowns: [number, number] = [1, 1];
  private bag: OwnedSkill[] = [];
  private offerQueue: OwnedSkill[] = [];
  private equippedGear: Record<EquipSlotKey, EquipmentItem | null> = {
    leftHand: null,
    rightHand: null,
    armor: null,
    helmet: null,
    cape: null,
    ring: null,
  };
  private equipBag: EquipmentItem[] = [];
  private npcChatCooldown = 12 + Math.random() * 8;
  private fullBagWarnTimer = 0;
  private recentNotice: PickupNotice | null = null;
  private noticeTimer = 0;

  private matchElapsed = 0;
  private subBossSpawned = false;
  private bossSpawned = false;
  private subBossCountdown = SUB_BOSS_SPAWN_SEC;
  private bossCountdown = BOSS_SPAWN_SEC;
  private bossTelegraphs: BossTelegraph[] = [];
  private boneMaterials: BoneMaterials = { white: 10, blue: 10, gold: 10, red: 10 };
  private boneAuraActiveTimer = 0;
  private goddessHealTickTimer = 0;
  private forgeResources: ForgeResources = createInitialForgeResources();
  private nearBlacksmith = false;
  private blacksmithExitGuard = false;
  private forgeOpenSeq = 0;

  private nextId = 1;
  private kills = 0;
  private dropsCollected = 0;
  private playerDead = false;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context');
    }
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    const loadHeroPose = (pose: HeroPose, src: string, priority: number) =>
      requestQueuedImage(src, priority, (ok) => {
        if (ok) this.heroPoseReady[pose] = true;
      });

    this.heroPoses = {
      idle: loadHeroPose('idle', '/sprites/test_hero.png', 0),
      run: loadHeroPose('run', '/sprites/hero_run.png', 1),
      windup: loadHeroPose('windup', '/sprites/hero_windup.png', 1),
      strike: loadHeroPose('strike', '/sprites/hero_strike.png', 1),
      cast: loadHeroPose('cast', '/sprites/hero_cast.png', 1),
    };

    this.buildArenaDecor();
    this.player = this.createInitialPlayer();
    this.initCapeRibbons();
    this.resetWorld(false);
    this.resize();
    this.emitHud();
  }

  private initCapeRibbons() {
    this.capeRibbonLeft = Array.from({ length: 7 }, () => ({ x: this.player.x, y: this.player.y - 36 }));
    this.capeRibbonRight = Array.from({ length: 7 }, () => ({ x: this.player.x, y: this.player.y - 32 }));
  }

  private buildArenaDecor() {
    this.tiles = [];
    const tileSize = 64;
    const cols = Math.ceil(WORLD_W / tileSize);
    const rows = Math.ceil(WORLD_H / tileSize);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const seed = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
        const n = seed - Math.floor(seed);
        const nearEdge = c <= 1 || r <= 1 || c >= cols - 2 || r >= rows - 2;
        this.tiles.push({
          col: c,
          row: r,
          shade: n,
          moss: (nearEdge && n > 0.45) || n > 0.89,
          crack: n < 0.14,
        });
      }
    }

    this.embers = [];
    for (let i = 0; i < 36; i++) {
      const cyanWisp = i % 2 === 0;
      this.embers.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        vx: (Math.random() - 0.5) * 16,
        vy: -10 - Math.random() * 18,
        size: 1.6 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        color: cyanWisp ? '#22d3ee' : '#c084fc',
      });
    }
  }

  private createInitialPlayer(): PlayerState {
    return {
      x: CITADEL_W / 2,
      y: CITADEL_H / 2 + 80,
      vx: 0,
      vy: 0,
      facing: 1,
      aimAngle: -Math.PI / 2,
      hp: 280,
      maxHp: 280,
      mp: 90,
      maxMp: 90,
      baseAtk: 12,
      baseInt: 12,
      baseDef: 12,
      baseSpd: 320,
      statPoints: 0,
      allocatedStats: {
        hp: 0,
        mp: 0,
        atk: 0,
        int: 0,
        def: 0,
        spd: 0,
      },
      level: 1,
      xp: 0,
      xpToNext: 100,
      radius: 16,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      invulnTimer: 0,
      attackTimer: 0,
      attackDuration: 0.28,
      activeAttackStep: 0,
      attackCooldown: 0,
      comboStep: 0,
      comboResetTimer: 0,
      hitFlash: 0,
      walkPhase: 0,
      squashX: 1,
      squashY: 1,
      tilt: 0,
    };
  }

  private getEffectiveStats(): PlayerStatsBreakdown {
    return computeEffectiveStats(this.player, this.equippedGear);
  }

  private spawnMonster(def: MonsterSpawnDef, isBossSummon = false): MonsterState {
    const angle = Math.random() * Math.PI * 2;
    const dist = 30 + Math.random() * 75;
    return {
      id: def.id,
      name: def.name,
      tier: def.tier,
      kind: def.kind,
      isBossSummon,
      x: def.x,
      y: def.y,
      homeX: def.x,
      homeY: def.y,
      patrolTargetX: this.clampWorldX(def.x + Math.cos(angle) * dist),
      patrolTargetY: this.clampWorldY(def.y + Math.sin(angle) * dist),
      patrolWait: 0.4 + Math.random() * 1.1,
      vx: 0,
      vy: 0,
      facing: def.x > WORLD_W / 2 ? -1 : 1,
      hp: def.maxHp,
      maxHp: def.maxHp,
      radius: def.radius,
      speed: def.speed,
      damage: def.damage,
      aiState: 'patrol',
      stateTimer: 0,
      attackAnimTimer: 0,
      attackAngle: 0,
      attackRange: def.tier === 'boss' ? 225 : def.tier === 'sub_boss' ? 175 : 66,
      attackCooldown: 0.6 + Math.random() * 0.6,
      hitFlash: 0,
      slowTimer: 0,
      chilledTimer: 0,
      necroCursedTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      alive: true,
      respawnTimer: 0,
      tint: def.tint,
      scale: def.scale,
      hitsTakenSinceDrop: 0,
      healCycleTimer: 5.0,
      spinSwordTimer: 9.0,
      summonSwarmTimer: 7.0,
      boneAuraCastTimer: 12.0,
      boneVolleyTimer: 4.5,
    };
  }

  public startPlay() {
    this.active = true;
    chibiAudio.unlock();
    if (this.playerDead) {
      this.resetWorld(true);
    }
    this.heroCastTimer = 0.55;
    this.heroCastColor = '#fb7185';
    this.spawnRingParticle(this.player.x, this.player.y, '#fb7185', 95);
    this.spawnPetals(this.player.x, this.player.y - 34, '#fb7185', 14, 150);
    this.emitHud();
  }

  private initDefaultTestSkills() {
    const createSlot = (skillId: SkillId, rarity: 'rare' | 'epic' | 'mythic', bonusDmgPct: number): EquippedSlot => {
      const skill: OwnedSkill = {
        uid: `sk_init_${skillId}`,
        skillId,
        rarity,
        level: 1,
        bonusDmgPct,
      };
      return {
        skill,
        cooldownLeft: 0,
        maxCooldown: Math.max(0.75, Number(computeSkillCooldown(skill).toFixed(2))),
      };
    };

    this.slots = [
      createSlot('shadow_clone', 'epic', 0),
      createSlot('necromancy_summon', 'epic', 20),
      createSlot('condensed_wind', 'epic', 20),
    ];
  }

  public resetWorld(keepBag = false) {
    this.player = this.createInitialPlayer();
    this.initCapeRibbons();
    this.monsters = MONSTER_SPAWNS.map((def) => this.spawnMonster(def));
    this.corpses = [];
    this.clones = [];
    this.minions = [];
    this.gateGuards = createGateGuardNpcs();
    this.citadelResidents = createCitadelResidentNpcs();
    this.drops = [];
    this.afterimages = [];
    this.slashes = [];
    this.projectiles = [];
    this.areas = [];
    this.decals = [];
    this.particles = [];
    this.texts = [];
    this.kills = 0;
    this.playerDead = false;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.screenFlash = 0;
    this.zoomPunch = 0;
    this.skyDarken = 0;
    this.heroJumpZ = 0;
    this.heroJumpVz = 0;
    this.heroCastTimer = 0;
    this.swordSwingTimer = 0;
    this.matchElapsed = 0;
    this.subBossSpawned = false;
    this.bossSpawned = false;
    this.subBossCountdown = SUB_BOSS_SPAWN_SEC;
    this.bossCountdown = BOSS_SPAWN_SEC;
    this.bossTelegraphs = [];
    this.boneAuraActiveTimer = 0;
    this.goddessHealTickTimer = 0;
    if (!keepBag) {
      this.initDefaultTestSkills();
      this.bag = [];
      this.offerQueue = [];
      this.equippedGear = {
        leftHand: null,
        rightHand: null,
        armor: null,
        helmet: null,
        cape: null,
        ring: null,
      };
      this.bookSlotCooldowns = [0, 0];
      this.bookSlotMaxCooldowns = [1, 1];
      this.npcChatCooldown = 12 + Math.random() * 8;
      this.equipBag = STARTER_TEST_BAG.map((item) => ({
        ...item,
        inscribedSkills: item.inscribedSkills ? [...item.inscribedSkills] : undefined,
      }));
      this.forgeResources = createInitialForgeResources();
      this.boneMaterials = { white: 10, blue: 10, gold: 10, red: 10 };
      this.dropsCollected = 0;
      this.recentNotice = null;
      this.noticeTimer = 0;
    } else {
      const stats = this.getEffectiveStats();
      this.player.hp = stats.maxHp;
      this.player.mp = stats.maxMp;
    }
    this.paused = false;
    this.zone = 'citadel';
    this.nearBlacksmith = false;
    this.blacksmithExitGuard = false;
    this.gateOpen = 0;
    this.transitionPhase = 'none';
    this.transitionAlpha = 0;
    this.pendingZone = null;
    this.cameraFreePan = false;
    this.updateMinZoom();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.clampCamera();
    this.resetFirstPersonCamera(this.player.aimAngle);
    this.pointerWorld.x = this.player.x + Math.cos(this.player.aimAngle) * 120;
    this.pointerWorld.y = this.player.y + Math.sin(this.player.aimAngle) * 120;
    this.emitHud();
  }

  public exportCloudSave(): PlayerSaveData {
    const p = this.player;
    const eq: Record<EquipSlotKey, EquipmentItem | null> = {
      leftHand: null,
      rightHand: null,
      armor: null,
      helmet: null,
      cape: null,
      ring: null,
    };
    (Object.keys(eq) as EquipSlotKey[]).forEach((slot) => {
      const item = this.equippedGear[slot];
      eq[slot] = item
        ? {
            ...item,
            inscribedSkills: item.inscribedSkills
              ? item.inscribedSkills.map((s) => (s ? { ...s } : null))
              : undefined,
            boneColors: item.boneColors ? [...item.boneColors] : undefined,
            socketedGems: item.socketedGems ? [...item.socketedGems] : undefined,
          }
        : null;
    });

    const minions: SavedMinion[] = this.minions.map((m) => ({
      id: m.id,
      tier: m.tier,
      kind: m.kind,
      name: m.name,
      hp: m.hp,
      maxHp: m.maxHp,
      radius: m.radius,
      speed: m.speed,
      damage: m.damage,
      attackRange: m.attackRange,
      scale: m.scale,
      tint: m.tint,
      soulCost: m.soulCost,
      skills: [...m.skills],
    }));

    return {
      schemaVersion: 1,
      character: {
        level: p.level,
        xp: p.xp,
        xpToNext: p.xpToNext,
        hp: p.hp,
        maxHp: p.maxHp,
        mp: p.mp,
        maxMp: p.maxMp,
        baseAtk: p.baseAtk,
        baseInt: p.baseInt,
        baseDef: p.baseDef,
        baseSpd: p.baseSpd,
        statPoints: p.statPoints,
        allocatedStats: { ...p.allocatedStats },
      },
      progress: {
        kills: this.kills,
        dropsCollected: this.dropsCollected,
        zone: this.zone,
        matchElapsed: this.matchElapsed,
      },
      boneMaterials: { ...this.boneMaterials },
      forgeResources: {
        ...this.forgeResources,
        gems: { ...this.forgeResources.gems },
      },
      equippedGear: eq,
      equipBag: this.equipBag.map((item) => ({
        ...item,
        inscribedSkills: item.inscribedSkills
          ? item.inscribedSkills.map((s) => (s ? { ...s } : null))
          : undefined,
        boneColors: item.boneColors ? [...item.boneColors] : undefined,
        socketedGems: item.socketedGems ? [...item.socketedGems] : undefined,
      })),
      slots: this.slots.map((s) =>
        s
          ? {
              skill: { ...s.skill },
              cooldownLeft: 0,
              maxCooldown: s.maxCooldown,
            }
          : null
      ),
      bag: this.bag.map((s) => ({ ...s })),
      minions,
    };
  }

  public applyCloudSave(save: PlayerSaveData) {
    const ch = save.character;
    this.player.level = ch.level;
    this.player.xp = ch.xp;
    this.player.xpToNext = ch.xpToNext;
    this.player.maxHp = ch.maxHp;
    this.player.maxMp = ch.maxMp;
    this.player.baseAtk = ch.baseAtk;
    this.player.baseInt = ch.baseInt;
    this.player.baseDef = ch.baseDef;
    this.player.baseSpd = ch.baseSpd;
    this.player.statPoints = ch.statPoints;
    this.player.allocatedStats = { ...ch.allocatedStats };

    this.equippedGear = {
      leftHand: save.equippedGear.leftHand ? { ...save.equippedGear.leftHand } : null,
      rightHand: save.equippedGear.rightHand ? { ...save.equippedGear.rightHand } : null,
      armor: save.equippedGear.armor ? { ...save.equippedGear.armor } : null,
      helmet: save.equippedGear.helmet ? { ...save.equippedGear.helmet } : null,
      cape: save.equippedGear.cape ? { ...save.equippedGear.cape } : null,
      ring: save.equippedGear.ring ? { ...save.equippedGear.ring } : null,
    };
    this.equipBag = save.equipBag.map((item) => ({
      ...item,
      inscribedSkills: item.inscribedSkills
        ? item.inscribedSkills.map((s) => (s ? { ...s } : null))
        : undefined,
      boneColors: item.boneColors ? [...item.boneColors] : undefined,
      socketedGems: item.socketedGems ? [...item.socketedGems] : undefined,
    }));
    this.boneMaterials = { ...save.boneMaterials };
    this.forgeResources = {
      ...save.forgeResources,
      gems: { ...save.forgeResources.gems },
    };

    const nextSlots: (EquippedSlot | null)[] = [null, null, null, null, null];
    for (let i = 0; i < Math.min(save.slots.length, 5); i++) {
      const s = save.slots[i];
      if (s && s.skill) {
        nextSlots[i] = {
          skill: { ...s.skill },
          cooldownLeft: 0,
          maxCooldown: Math.max(0.75, Number(computeSkillCooldown(s.skill).toFixed(2))),
        };
      }
    }
    this.slots = nextSlots;
    this.bag = save.bag.map((s) => ({ ...s }));
    this.bookSlotCooldowns = [0, 0];

    this.kills = save.progress.kills;
    this.dropsCollected = save.progress.dropsCollected;
    this.matchElapsed = save.progress.matchElapsed;
    this.zone = save.progress.zone === 'graveyard' ? 'graveyard' : 'citadel';
    this.playerDead = false;

    if (this.zone === 'citadel') {
      this.player.x = CITADEL_W / 2;
      this.player.y = CITADEL_H / 2 + 80;
    } else {
      this.player.x = WORLD_W / 2;
      this.player.y = WORLD_H - 260;
    }

    const eff = this.getEffectiveStats();
    this.player.hp = Math.max(1, Math.min(eff.maxHp, ch.hp || eff.maxHp));
    this.player.mp = Math.max(0, Math.min(eff.maxMp, ch.mp || eff.maxMp));

    // Restore permanent summoned undead neatly orbiting the player
    let maxMinionId = this.nextId;
    this.minions = save.minions.map((m, idx) => {
      if (m.id >= maxMinionId) maxMinionId = m.id + 1;
      const angle = (Math.PI * 2 * idx) / Math.max(1, save.minions.length);
      const dist = 54 + (idx % 3) * 18;
      return {
        id: m.id,
        tier: m.tier,
        kind: m.kind,
        name: m.name,
        x: this.clampWorldX(this.player.x + Math.cos(angle) * dist),
        y: this.clampWorldY(this.player.y + Math.sin(angle) * dist),
        vx: 0,
        vy: 0,
        facing: 1,
        hp: Math.max(1, Math.min(m.maxHp, m.hp)),
        maxHp: m.maxHp,
        radius: m.radius,
        speed: m.speed,
        damage: m.damage,
        attackRange: m.attackRange,
        attackCooldown: 0,
        attackAnimTimer: 0,
        attackAngle: 0,
        hitFlash: 0,
        walkPhase: idx * 0.7,
        life: 999999,
        maxLife: 999999,
        scale: m.scale,
        tint: m.tint,
        soulCost: m.soulCost,
        skills: [...m.skills],
      };
    });
    this.nextId = maxMinionId + 1;

    this.initCapeRibbons();
    this.updateMinZoom();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.clampCamera();
    this.resetFirstPersonCamera(this.player.aimAngle);
    this.emitHud();
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = Math.max(320, rect.width || window.innerWidth);
    this.viewH = Math.max(320, rect.height || window.innerHeight);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.updateMinZoom();
    // Choose a comfortable default zoom while respecting min/max bounds
    const fitX = this.viewW / this.getWorldW();
    const fitY = this.viewH / this.getWorldH();
    const targetDefault =
      this.viewW >= 1100 && this.viewH >= 680
        ? Math.max(this.minZoom, Math.min(1.05, Math.max(fitX * 1.35, fitY * 1.35)))
        : Math.max(this.minZoom, Math.min(0.95, Math.max(fitX * 1.4, fitY * 1.4)));
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, targetDefault));
    this.clampCamera();
  }

  private getWorldW(): number {
    return this.zone === 'citadel' ? CITADEL_W : GRAVEYARD_W;
  }

  private getWorldH(): number {
    return this.zone === 'citadel' ? CITADEL_H : GRAVEYARD_H;
  }

  private getCurrentProps() {
    return this.zone === 'citadel' ? CITADEL_PROPS : GRAVE_PROPS;
  }

  private updateMinZoom() {
    const w = this.getWorldW();
    const h = this.getWorldH();
    // Ensure viewport never reveals black empty space outside map bounds
    this.minZoom = Math.max(this.viewW / w, this.viewH / h);
    if (this.zoom < this.minZoom) this.zoom = this.minZoom;
    if (this.zoom > this.maxZoom) this.zoom = this.maxZoom;
  }

  private clampCamera() {
    const w = this.getWorldW();
    const h = this.getWorldH();
    const halfViewW = this.viewW / (2 * this.zoom);
    const halfViewH = this.viewH / (2 * this.zoom);
    if (w <= halfViewW * 2) {
      this.camX = w / 2;
    } else {
      this.camX = Math.max(halfViewW, Math.min(w - halfViewW, this.camX));
    }
    if (h <= halfViewH * 2) {
      this.camY = h / 2;
    } else {
      this.camY = Math.max(halfViewH, Math.min(h - halfViewH, this.camY));
    }
  }

  public zoomBy(factor: number, focusScreenX?: number, focusScreenY?: number) {
    if (this.paused || this.viewMode === 'firstperson') return;
    this.updateMinZoom();
    const prevZoom = this.zoom;
    const nextZoom = Math.max(this.minZoom, Math.min(this.maxZoom, prevZoom * factor));
    if (Math.abs(nextZoom - prevZoom) < 0.0005) return;

    if (focusScreenX !== undefined && focusScreenY !== undefined) {
      const worldX = (focusScreenX - this.viewW / 2) / prevZoom + this.camX;
      const worldY = (focusScreenY - this.viewH / 2) / prevZoom + this.camY;
      this.zoom = nextZoom;
      this.camX = worldX - (focusScreenX - this.viewW / 2) / nextZoom;
      this.camY = worldY - (focusScreenY - this.viewH / 2) / nextZoom;
    } else {
      this.zoom = nextZoom;
    }
    this.clampCamera();
    this.updatePointerWorld();
  }

  public panCameraBy(dxScreen: number, dyScreen: number) {
    if (this.paused || this.viewMode === 'firstperson') return;
    this.camX -= dxScreen / this.zoom;
    this.camY -= dyScreen / this.zoom;
    this.clampCamera();
    if (!this.cameraFreePan) {
      this.cameraFreePan = true;
      this.emitHud();
    }
    this.updatePointerWorld();
  }

  public recenterCamera() {
    if (this.cameraFreePan) {
      this.cameraFreePan = false;
      this.emitHud();
    }
  }

  private warnSafeZone() {
    if (this.safeWarnTimer > 0) return;
    this.safeWarnTimer = 1.4;
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 78,
      'Khu vực an toàn — đã khóa chiến đấu',
      '#fde68a',
      14
    );
  }

  public setMuted(muted: boolean) {
    chibiAudio.muted = muted;
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.clearKeys();
      this.lastPointerX = null;
    }
  }

  public getViewMode(): CameraViewMode {
    return this.viewMode;
  }

  private resetFirstPersonCamera(yaw?: number) {
    this.fpYaw = this.normalizeAngle(yaw ?? this.player.aimAngle);
    this.fpPitchOffset = 0;
    this.fpRoll = 0;
    this.fpBobPhase = 0;
    this.fpMoveSpeedNorm = 0;
    this.lastPointerX = null;
  }

  public setViewMode(mode: CameraViewMode) {
    if (this.viewMode === mode) return;
    this.viewMode = mode;
    this.lastPointerX = null;
    this.fpPitchOffset = 0;
    this.fpRoll = 0;
    this.attackingHold = false;
    if (mode === 'firstperson') {
      if (this.zone === 'citadel') {
        this.resetFirstPersonCamera(Math.atan2(500 - this.player.y, 760 - this.player.x));
      } else {
        const nearest = this.findNearestMonster(1200);
        if (nearest) {
          this.resetFirstPersonCamera(
            Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x)
          );
        } else {
          this.resetFirstPersonCamera(this.player.aimAngle);
        }
      }
    }
    this.emitHud();
  }

  public toggleViewMode() {
    this.setViewMode(this.viewMode === 'topdown' ? 'firstperson' : 'topdown');
  }

  public rotateFirstPersonYaw(deltaRad: number) {
    this.fpYaw = this.normalizeAngle(this.fpYaw + deltaRad);
  }

  public setSkillDragAim(clientX: number, clientY: number, slotIndex: number, cancelled: boolean) {
    const slot = this.slots[slotIndex];
    if (!slot) {
      this.skillDragTarget = null;
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const skillId = slot.skill.skillId;
    const kind = getSkillKind(skillId);
    const maxRange = getSkillDragRange(skillId);
    const radius = getSkillDragRadius(skillId, slot.skill.level);
    const tpl = SKILL_TEMPLATES[skillId];

    let wx = this.player.x;
    let wy = this.player.y;
    if (this.viewMode === 'firstperson') {
      // Map screen drag smoothly into ground coordinates relative to fpYaw
      const normX = (sx - this.viewW * 0.5) / Math.max(180, this.viewW * 0.45);
      const normY = (this.viewH * 0.88 - sy) / Math.max(180, this.viewH * 0.65);
      const forwardDist = Math.max(85, Math.min(maxRange, 120 + Math.max(0, normY) * (maxRange - 90)));
      const lateralDist = Math.max(-220, Math.min(220, normX * forwardDist * 0.65));
      const fx = Math.cos(this.fpYaw);
      const fy = Math.sin(this.fpYaw);
      const rx = -fy;
      const ry = fx;
      wx = this.clampWorldX(this.player.x + fx * forwardDist + rx * lateralDist);
      wy = this.clampWorldY(this.player.y + fy * forwardDist + ry * lateralDist);
    } else {
      const rawWx = (sx - this.viewW / 2) / this.zoom + this.camX;
      const rawWy = (sy - this.viewH / 2) / this.zoom + this.camY;
      const dx = rawWx - this.player.x;
      const dy = rawWy - this.player.y;
      const dist = Math.hypot(dx, dy);
      const clamp = dist > maxRange ? maxRange / dist : 1;
      wx = this.clampWorldX(this.player.x + dx * clamp);
      wy = this.clampWorldY(this.player.y + dy * clamp);
    }

    const dragAim = Math.atan2(wy - this.player.y, wx - this.player.x);
    this.player.aimAngle = dragAim;
    this.player.facing = Math.cos(dragAim) >= 0 ? 1 : -1;

    this.skillDragTarget = {
      slotIndex,
      skillId,
      kind,
      worldX: wx,
      worldY: wy,
      radius,
      range: maxRange,
      color: tpl.color,
      cancelled,
    };
  }

  public commitSkillDragAim() {
    const t = this.skillDragTarget;
    this.skillDragTarget = null;
    if (!t || t.cancelled) return;
    this.castSlot(t.slotIndex, { x: t.worldX, y: t.worldY });
  }

  public clearSkillDragAim() {
    this.skillDragTarget = null;
  }

  public setKey(code: string, down: boolean) {
    if (down) {
      if (this.paused) return;
      this.keys.add(code);
      if (this.active) {
        if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') {
          this.triggerDash();
        } else if (code === 'KeyJ') {
          this.triggerAttack();
        } else if (code === 'Digit1') {
          this.castSlot(0);
        } else if (code === 'Digit2') {
          this.castSlot(1);
        } else if (code === 'Digit3') {
          this.castSlot(2);
        } else if (code === 'Digit4') {
          this.castBookSlot(0);
        } else if (code === 'Digit5') {
          this.castBookSlot(1);
        }
      }
    } else {
      this.keys.delete(code);
    }
    this.syncKeyboardMoveVec();
  }

  public clearKeys() {
    this.keys.clear();
    this.moveVec = { x: 0, y: 0 };
    this.attackingHold = false;
  }

  private syncKeyboardMoveVec() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    this.moveVec = { x, y };
    if (len > 0 && this.cameraFreePan) {
      this.cameraFreePan = false;
      this.emitHud();
    }
  }

  public setTouchMove(nx: number, ny: number) {
    const len = Math.hypot(nx, ny);
    if (len > 1) {
      this.touchMoveVec = { x: nx / len, y: ny / len };
    } else {
      this.touchMoveVec = { x: nx, y: ny };
    }
    if (len > 0.08 && this.cameraFreePan) {
      this.cameraFreePan = false;
      this.emitHud();
    }
  }

  public setPointerScreen(x: number, y: number, isDragging = false) {
    if (
      this.viewMode === 'firstperson' &&
      this.active &&
      !this.paused &&
      this.lastPointerX !== null
    ) {
      const dx = x - this.lastPointerX;
      if (Math.abs(dx) < 160) {
        const sens = isDragging ? 0.0068 : 0.0046;
        this.fpYaw = this.normalizeAngle(this.fpYaw + dx * sens);
      }
    }
    this.lastPointerX = x;
    this.pointerScreen.x = x;
    this.pointerScreen.y = y;
    this.pointerScreen.active = true;
    this.updatePointerWorld();
  }

  public resetPointerDelta() {
    this.lastPointerX = null;
  }

  public setAttackHold(holding: boolean) {
    if (holding && this.zone === 'citadel') {
      this.attackingHold = false;
      this.warnSafeZone();
      return;
    }
    this.attackingHold = holding;
    if (holding && this.active) {
      chibiAudio.unlock();
      this.triggerAttack();
    }
  }

  public equipFromBag(bagUid: string, targetSlotIndex: number) {
    const bagIdx = this.bag.findIndex((s) => s.uid === bagUid);
    if (bagIdx === -1) return;
    const chosen = this.bag[bagIdx];
    const current = this.slots[targetSlotIndex];
    this.bag.splice(bagIdx, 1);
    if (current) {
      this.bag.unshift(current.skill);
    }
    const maxCd = Math.max(0.75, Number((computeSkillCooldown(chosen) * 0.92).toFixed(2)));
    this.slots[targetSlotIndex] = {
      skill: chosen,
      cooldownLeft: 0,
      maxCooldown: maxCd,
    };
    this.pushNotice(chosen, 'equipped');
    chibiAudio.skillPickup(chosen.rarity === 'epic' || chosen.rarity === 'mythic');
    this.emitHud();
  }

  public assignSkillToSlot(skillId: SkillId, targetSlotIndex: number) {
    if (targetSlotIndex < 0 || targetSlotIndex >= MAX_SKILL_SLOTS) return;
    const existingIdx = this.slots.findIndex((s) => s && s.skill.skillId === skillId);
    if (existingIdx !== -1) {
      const temp = this.slots[targetSlotIndex];
      this.slots[targetSlotIndex] = this.slots[existingIdx];
      this.slots[existingIdx] = temp;
    } else {
      const bagIdx = this.bag.findIndex((s) => s.skillId === skillId);
      if (bagIdx !== -1) {
        const [chosen] = this.bag.splice(bagIdx, 1);
        const current = this.slots[targetSlotIndex];
        if (current) this.bag.unshift(current.skill);
        const maxCd = Math.max(0.75, Number((computeSkillCooldown(chosen) * 0.92).toFixed(2)));
        this.slots[targetSlotIndex] = { skill: chosen, cooldownLeft: 0, maxCooldown: maxCd };
      } else {
        const newOwned: OwnedSkill = {
          uid: `sk_${Date.now().toString(36)}_${Math.random()}`,
          skillId,
          rarity: 'rare',
          level: 1,
          bonusDmgPct: 10,
        };
        const current = this.slots[targetSlotIndex];
        if (current) this.bag.unshift(current.skill);
        const maxCd = Math.max(0.75, Number((computeSkillCooldown(newOwned) * 0.92).toFixed(2)));
        this.slots[targetSlotIndex] = { skill: newOwned, cooldownLeft: 0, maxCooldown: maxCd };
      }
    }
    this.emitHud();
  }

  public dismissWeakestSummon() {
    if (this.minions.length === 0) return;
    let weakestIdx = 0;
    let minCost = this.minions[0].soulCost;
    for (let i = 1; i < this.minions.length; i++) {
      if (this.minions[i].soulCost <= minCost) {
        minCost = this.minions[i].soulCost;
        weakestIdx = i;
      }
    }
    const dismissed = this.minions.splice(weakestIdx, 1)[0];
    if (dismissed) {
      this.spawnRingParticle(dismissed.x, dismissed.y, '#94a3b8', 50);
      this.spawnFloatingText(dismissed.x, dismissed.y - 40, `Giải tán (-${dismissed.soulCost} linh hồn)`, '#94a3b8', 13);
      chibiAudio.equipItem();
    }
    this.emitHud();
  }

  public dismissSummonById(minionId: number) {
    const idx = this.minions.findIndex((m) => m.id === minionId);
    if (idx === -1) return;
    const dismissed = this.minions.splice(idx, 1)[0];
    if (dismissed) {
      this.spawnRingParticle(dismissed.x, dismissed.y, '#94a3b8', 50);
      this.spawnFloatingText(dismissed.x, dismissed.y - 40, `Giải tán (-${dismissed.soulCost} linh hồn)`, '#94a3b8', 13);
      chibiAudio.equipItem();
    }
    this.emitHud();
  }


  public allocateStat(key: StatKey) {
    const p = this.player;
    if (p.statPoints <= 0) return;
    p.statPoints -= 1;
    p.allocatedStats[key] += 1;
    const stats = this.getEffectiveStats();
    if (key === 'hp') {
      p.hp = Math.min(stats.maxHp, p.hp + 120);
    } else if (key === 'mp') {
      p.mp = Math.min(stats.maxMp, p.mp + 25);
    }
    chibiAudio.equipItem();
    this.spawnRingParticle(p.x, p.y, '#fde047', 48);
    this.emitHud();
  }

  private getEquippedSpellbook(): EquipmentItem | null {
    if (isSpellbookItem(this.equippedGear.leftHand)) return this.equippedGear.leftHand;
    if (isSpellbookItem(this.equippedGear.rightHand)) return this.equippedGear.rightHand;
    return null;
  }

  private getActiveMainWeapon(): EquipmentItem | null {
    const isShieldOrBook = (it: EquipmentItem | null) =>
      isSmallShieldItem(it) || isHeavyShieldItem(it) || isSpellbookItem(it);
    if (this.equippedGear.rightHand && !isShieldOrBook(this.equippedGear.rightHand)) {
      return this.equippedGear.rightHand;
    }
    if (this.equippedGear.leftHand && !isShieldOrBook(this.equippedGear.leftHand)) {
      return this.equippedGear.leftHand;
    }
    return null;
  }

  private isHeavyShieldEquipped(): boolean {
    return (
      isHeavyShieldItem(this.equippedGear.leftHand) ||
      isHeavyShieldItem(this.equippedGear.rightHand)
    );
  }

  public equipGearItem(uid: string, targetSlot?: EquipSlotKey) {
    const idx = this.equipBag.findIndex((item) => item.uid === uid);
    if (idx === -1) return;
    const chosen = this.equipBag[idx];
    const isHandItem = chosen.slot === 'leftHand' || chosen.slot === 'rightHand';
    const isTwoHand = isTwoHandedItem(chosen);

    if (isHandItem && isTwoHand) {
      // 2H weapon occupies both hands (stored in rightHand, leftHand cleared)
      const displaced: EquipmentItem[] = [];
      if (this.equippedGear.rightHand) displaced.push(this.equippedGear.rightHand);
      if (this.equippedGear.leftHand) displaced.push(this.equippedGear.leftHand);
      // Net bag change = -1 (chosen) + displaced.length
      if (this.equipBag.length - 1 + displaced.length > MAX_EQUIP_BAG) {
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 78,
          `Balo cần thêm chỗ để tháo 2 tay!`,
          '#f43f5e',
          14
        );
        return;
      }
      this.equipBag.splice(idx, 1);
      for (const d of displaced) this.equipBag.unshift(d);
      this.equippedGear.rightHand = chosen;
      this.equippedGear.leftHand = null;
      this.bookSlotCooldowns = [0, 0];
    } else if (isHandItem) {
      const dest: EquipSlotKey =
        targetSlot === 'leftHand' || targetSlot === 'rightHand' ? targetSlot : chosen.slot;
      const prevDest = this.equippedGear[dest];
      const rightIs2H = isTwoHandedItem(this.equippedGear.rightHand);
      const displaced: EquipmentItem[] = [];
      if (rightIs2H && this.equippedGear.rightHand) {
        displaced.push(this.equippedGear.rightHand);
      } else if (prevDest) {
        displaced.push(prevDest);
      }
      if (this.equipBag.length - 1 + displaced.length > MAX_EQUIP_BAG) {
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 78,
          `Balo đầy (${MAX_EQUIP_BAG}/${MAX_EQUIP_BAG})!`,
          '#f43f5e',
          14
        );
        return;
      }
      this.equipBag.splice(idx, 1);
      if (rightIs2H) {
        this.equippedGear.rightHand = null;
      }
      for (const d of displaced) this.equipBag.unshift(d);
      this.equippedGear[dest] = chosen;
      if (isSpellbookItem(chosen)) {
        this.bookSlotCooldowns = [0, 0];
      }
    } else {
      this.equipBag.splice(idx, 1);
      const prev = this.equippedGear[chosen.slot];
      if (prev) {
        this.equipBag.unshift(prev);
      }
      this.equippedGear[chosen.slot] = chosen;
    }

    const stats = this.getEffectiveStats();
    this.player.hp = Math.min(stats.maxHp, this.player.hp + (chosen.bonusHp || 0));
    this.player.mp = Math.min(stats.maxMp, this.player.mp + (chosen.bonusMp || 0));
    chibiAudio.equipItem();
    this.spawnRingParticle(this.player.x, this.player.y, chosen.accentColor, 62);
    this.spawnFloatingText(this.player.x, this.player.y - 78, `Mặc: ${chosen.name}`, chosen.accentColor, 14);
    this.emitHud();
  }

  public unequipGearSlot(slot: EquipSlotKey) {
    const current = this.equippedGear[slot];
    if (!current) return;
    if (this.equipBag.length >= MAX_EQUIP_BAG) {
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 78,
        `Balo đầy (${MAX_EQUIP_BAG}/${MAX_EQUIP_BAG})!`,
        '#f43f5e',
        14
      );
      return;
    }
    this.equippedGear[slot] = null;
    if (isSpellbookItem(current)) {
      this.bookSlotCooldowns = [0, 0];
    }
    this.equipBag.unshift(current);
    const stats = this.getEffectiveStats();
    this.player.hp = Math.min(stats.maxHp, this.player.hp);
    this.player.mp = Math.min(stats.maxMp, this.player.mp);
    chibiAudio.equipItem();
    this.emitHud();
  }

  public inscribeSkillToBook(
    bookUid: string,
    source: 'bag' | 'equip',
    slotIdx: 0 | 1,
    skill: OwnedSkill
  ): ForgeActionResult {
    const book = this.findEquipItem(bookUid, source);
    if (!book || !isSpellbookItem(book)) {
      return { ok: false, kind: 'socket', success: false, message: 'Không tìm thấy Sách phép!' };
    }
    const tier = book.bookTier ?? 'white';
    if (!canInscribeSkillInBook(tier, skill.rarity)) {
      return {
        ok: false,
        kind: 'socket',
        success: false,
        message: `Sách này chỉ ghi được kỹ năng phẩm chất ${getBookAllowedRarityLabel(tier)}!`,
      };
    }
    const list: (OwnedSkill | null)[] = book.inscribedSkills
      ? [...book.inscribedSkills]
      : [null, null];
    while (list.length < 2) list.push(null);
    list[slotIdx] = { ...skill };
    book.inscribedSkills = list;
    if (source === 'equip') {
      this.bookSlotCooldowns[slotIdx] = 0;
    }
    chibiAudio.equipItem();
    this.emitHud();
    return {
      ok: true,
      kind: 'socket',
      success: true,
      message: `Đã ghi "${SKILL_TEMPLATES[skill.skillId].name}" vào Ô ${4 + slotIdx} của Sách phép!`,
      item: book,
    };
  }

  public removeSkillFromBook(
    bookUid: string,
    source: 'bag' | 'equip',
    slotIdx: 0 | 1
  ): ForgeActionResult {
    const book = this.findEquipItem(bookUid, source);
    if (!book || !isSpellbookItem(book)) {
      return { ok: false, kind: 'unsocket', success: false, message: 'Không tìm thấy Sách phép!' };
    }
    const list: (OwnedSkill | null)[] = book.inscribedSkills
      ? [...book.inscribedSkills]
      : [null, null];
    while (list.length < 2) list.push(null);
    list[slotIdx] = null;
    book.inscribedSkills = list;
    if (source === 'equip') {
      this.bookSlotCooldowns[slotIdx] = 0;
    }
    chibiAudio.equipItem();
    this.emitHud();
    return {
      ok: true,
      kind: 'unsocket',
      success: true,
      message: `Đã xóa kỹ năng khỏi Ô ${4 + slotIdx} của Sách phép.`,
      item: book,
    };
  }

  public summonSubBossNow() {
    const alreadyAlive = this.monsters.some((m) => m.alive && m.tier === 'sub_boss');
    if (alreadyAlive) return;
    this.subBossSpawned = true;
    this.subBossCountdown = 0;
    this.spawnSubBoss();
    this.emitHud();
  }

  public summonBossNow() {
    const alreadyAlive = this.monsters.some((m) => m.alive && m.tier === 'boss');
    if (alreadyAlive) return;
    this.bossSpawned = true;
    this.bossCountdown = 0;
    this.spawnBoss();
    this.emitHud();
  }

  private spawnSubBoss() {
    const sx = BOSS_SPAWN_X - 72;
    const sy = BOSS_SPAWN_Y + 26;
    const sub = this.spawnMonster({
      id: 9001 + this.nextId++,
      name: 'Boss Vàng',
      tier: 'sub_boss',
      kind: 'captain',
      x: sx,
      y: sy,
      maxHp: 900,
      speed: 112,
      damage: 60,
      radius: 46,
      scale: 2.64, // 3× normal skeleton (0.88 × 3)
      tint: 'rgba(250, 204, 21, 0.92)',
    });
    this.monsters.push(sub);
    chibiAudio.bossSpawn();
    this.shakeMag = Math.max(this.shakeMag, 9);
    this.spawnRingParticle(sx, sy, '#facc15', 160);
    this.spawnFloatingText(sx, sy - 190, 'BOSS VÀNG XUẤT HIỆN!', '#facc15', 22);
  }

  private spawnBoss() {
    const bx = BOSS_SPAWN_X + 72;
    const by = BOSS_SPAWN_Y + 34;
    const boss = this.spawnMonster({
      id: 9501 + this.nextId++,
      name: 'Boss Đỏ',
      tier: 'boss',
      kind: 'captain',
      x: bx,
      y: by,
      maxHp: 2400,
      speed: 102,
      damage: 150,
      radius: 58,
      scale: 3.52, // 4× normal skeleton (0.88 × 4)
      tint: 'rgba(239, 68, 68, 0.95)',
    });
    this.monsters.push(boss);
    chibiAudio.bossSpawn();
    this.shakeMag = Math.max(this.shakeMag, 14);
    this.skyDarken = Math.max(this.skyDarken, 0.45);
    this.spawnRingParticle(bx, by, '#ef4444', 210);
    this.spawnFloatingText(bx, by - 240, 'BOSS ĐỎ GIÁNG LÂM!', '#ef4444', 25);
  }

  public triggerDash() {
    if (!this.active || this.playerDead) return;
    if (this.zone === 'citadel') {
      this.warnSafeZone();
      return;
    }
    const p = this.player;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;

    chibiAudio.unlock();
    const rawInput = this.getActiveInputVec();
    const input = this.transformInputForView(rawInput.x, rawInput.y);
    let dx = input.x;
    let dy = input.y;
    if (Math.hypot(dx, dy) < 0.1) {
      const a = this.viewMode === 'firstperson' ? this.fpYaw : p.aimAngle;
      dx = Math.cos(a);
      dy = Math.sin(a);
    }
    const len = Math.hypot(dx, dy) || 1;
    p.dashDirX = dx / len;
    p.dashDirY = dy / len;
    p.facing = p.dashDirX >= 0 ? 1 : -1;
    p.dashTimer = 0.17;
    p.dashCooldown = DASH_MAX_COOLDOWN;
    p.invulnTimer = Math.max(p.invulnTimer, 0.28);
    p.squashX = 1.42;
    p.squashY = 0.7;
    this.heroShear = p.dashDirX * -0.35;

    chibiAudio.dash();
    this.spawnRingParticle(p.x, p.y, '#fb7185', 62);
    this.spawnPetals(p.x, p.y - 24, '#e11d48', 10, 175);
    this.spawnSparks(p.x, p.y - 16, '#fda4af', 10, 210);
  }

  public triggerAttack() {
    if (!this.active || this.playerDead) return;
    if (this.zone === 'citadel') {
      this.warnSafeZone();
      return;
    }
    const p = this.player;
    if (p.attackCooldown > 0) return;

    chibiAudio.unlock();
    const activeWeapon = this.getActiveMainWeapon();
    const wKind = activeWeapon?.weaponKind ?? 'short_sword';
    const heavyShield = this.isHeavyShieldEquipped();
    // Heavy Shield penalty: -25% attack speed => cooldown * (1 / 0.75) = 1.333
    const cdScale = heavyShield ? 1 / 0.75 : 1;

    const step = p.comboStep;
    p.comboStep = ((step + 1) % 3) as 0 | 1 | 2;
    p.comboResetTimer = 0.78;
    p.activeAttackStep = step;

    const stats = this.getEffectiveStats();
    const aimAngle = this.resolveCombatAimAngle(
      wKind === 'bow' || wKind === 'staff' ? 460 : wKind === 'spear' ? 240 : 190
    );
    p.aimAngle = aimAngle;
    p.facing = Math.cos(aimAngle) >= 0 ? 1 : -1;

    // 1. TRƯỢNG PHÉP: bắn tia/cầu phép thuật tầm xa tính theo INT (KHÔNG bị phạt ATK của khiên to)
    if (wKind === 'staff') {
      p.attackDuration = 0.28;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = 0.34 * cdScale;
      p.squashX = 1.15;
      p.squashY = 0.88;
      this.heroCastTimer = 0.26;
      this.heroCastColor = activeWeapon?.accentColor || '#38bdf8';
      const magicDmg = Math.round(stats.int * (step === 2 ? 1.38 : 1.05));
      const crit = Math.random() < (step === 2 ? 0.3 : 0.14);
      const speed = 640;
      this.projectiles.push({
        id: this.nextId++,
        kind: 'magic_bolt',
        x: p.x + Math.cos(aimAngle) * 28,
        y: p.y - 18 + Math.sin(aimAngle) * 18,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        angle: aimAngle,
        radius: step === 2 ? 14 : 10,
        damage: Math.round(magicDmg * (crit ? 1.5 : 1) * (0.92 + Math.random() * 0.16)),
        color: activeWeapon?.primaryColor || '#38bdf8',
        glow: activeWeapon?.accentColor || '#a78bfa',
        life: 1.05,
        maxLife: 1.05,
        pierce: step === 2,
        homing: true,
        hitIds: new Set(),
        trail: [],
      });
      chibiAudio.castSkill('condensed_wind');
      this.spawnSparks(p.x + Math.cos(aimAngle) * 26, p.y - 20, this.heroCastColor, 6, 120);
      return;
    }

    // 2. CUNG: bắn tên tầm xa 2 tay (chưa trừ đạn/tên)
    if (wKind === 'bow') {
      p.attackDuration = 0.26;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = 0.32 * cdScale;
      p.squashX = 1.12;
      p.squashY = 0.9;
      const arrowDmg = Math.round(stats.atk * (step === 2 ? 1.35 : 1.0));
      const crit = Math.random() < (step === 2 ? 0.35 : 0.16);
      const speed = 820;
      this.projectiles.push({
        id: this.nextId++,
        kind: 'arrow',
        x: p.x + Math.cos(aimAngle) * 28,
        y: p.y - 16 + Math.sin(aimAngle) * 14,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        angle: aimAngle,
        radius: 9,
        damage: Math.round(arrowDmg * (crit ? 1.55 : 1) * (0.92 + Math.random() * 0.16)),
        color: activeWeapon?.primaryColor || '#cbd5e1',
        glow: activeWeapon?.accentColor || '#fbbf24',
        life: 1.1,
        maxLife: 1.1,
        pierce: step === 2,
        homing: false,
        hitIds: new Set(),
        trail: [],
      });
      chibiAudio.slash(0);
      return;
    }

    // 3. CẬN CHIẾN (Kiếm ngắn, Kiếm dài, Trường kiếm, Đại đao, Thương)
    const isSpear = wKind === 'spear';
    const isLong = wKind === 'long_sword';
    const isGreat = wKind === 'great_sword' || activeWeapon?.visualId === 'bone_greataxe';

    const baseDur = isGreat ? 0.34 : isLong ? 0.29 : isSpear ? 0.26 : 0.26;
    p.attackDuration = step === 2 ? baseDur + 0.08 : baseDur;
    p.attackTimer = p.attackDuration;
    const baseCd = isGreat ? 0.3 : isLong ? 0.24 : isSpear ? 0.23 : 0.18;
    p.attackCooldown = (step === 2 ? baseCd + 0.1 : baseCd) * cdScale;

    const lunge = isSpear ? 270 : step === 2 ? 320 : 210;
    p.vx += Math.cos(aimAngle) * lunge;
    p.vy += Math.sin(aimAngle) * lunge;
    p.squashX = step === 2 ? 1.32 : 1.2;
    p.squashY = step === 2 ? 0.78 : 0.85;
    this.heroShear = Math.cos(aimAngle) * (step === 1 ? -0.22 : 0.26);

    if (step === 2) {
      this.heroJumpVz = 225;
      this.heroCastTimer = 0.28;
      this.heroCastColor = '#fbbf24';
    }

    this.swordSwingTimer = 0.22;
    this.swordSwingAngle = aimAngle;
    this.swordSwingDir = step === 1 ? -1 : 1;
    this.swordSwingColor =
      step === 2 ? '#fde047' : step === 1 ? '#e879f9' : activeWeapon?.accentColor || '#fb7185';

    const range = isSpear
      ? step === 2
        ? 192
        : 168
      : isGreat
        ? step === 2
          ? 162
          : 136
        : isLong
          ? step === 2
            ? 142
            : 120
          : step === 2
            ? 116
            : 92;
    const spread = isSpear
      ? 0.56
      : isGreat
        ? step === 2
          ? 2.85
          : 2.15
        : isLong
          ? step === 2
            ? 2.68
            : 1.96
          : step === 2
            ? 2.55
            : 1.75;
    const wDmgMul = isGreat ? 1.32 : isLong ? 1.18 : isSpear ? 1.14 : 1.0;
    const baseDmg = Math.round(stats.atk * wDmgMul * (step === 2 ? 1.45 : 1.0));
    const crit = step === 2 ? Math.random() < 0.45 : Math.random() < 0.12;

    if (isSpear) {
      // Long piercing thrust streak
      this.slashes.push({
        x: p.x + Math.cos(aimAngle) * (range * 0.52),
        y: p.y - 16 + Math.sin(aimAngle) * (range * 0.42),
        angle: aimAngle,
        radius: range * 0.65,
        spread: 0.42,
        life: 0.16,
        maxLife: 0.16,
        color: activeWeapon?.accentColor || '#38bdf8',
        secondary: '#ffffff',
        flip: false,
        heavy: step === 2,
      });
    } else {
      this.slashes.push({
        x: p.x + Math.cos(aimAngle) * 18,
        y: p.y - 16 + Math.sin(aimAngle) * 12,
        angle: aimAngle,
        radius: isGreat ? (step === 2 ? 138 : 114) : isLong ? (step === 2 ? 120 : 100) : step === 2 ? 98 : 78,
        spread: spread * 0.9,
        life: step === 2 ? 0.19 : 0.15,
        maxLife: step === 2 ? 0.19 : 0.15,
        color: step === 2 ? '#f43f5e' : activeWeapon?.accentColor || '#e11d48',
        secondary: '#ffffff',
        flip: step === 1,
        heavy: step === 2 || isGreat,
      });
    }

    chibiAudio.slash(step);

    let hitAny = false;
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const dx = m.x - p.x;
      const dy = m.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range + m.radius) continue;
      const ang = Math.atan2(dy, dx);
      const diff = Math.abs(this.normalizeAngle(ang - aimAngle));
      if (diff <= spread * 0.65 || dist < m.radius + 28) {
        const finalDmg = Math.round(baseDmg * (crit ? 1.55 : 1) * (0.9 + Math.random() * 0.2));
        this.damageMonster(m, finalDmg, crit, aimAngle, step === 2 ? 250 : isSpear ? 190 : 140, true);
        hitAny = true;
      }
    }

    if (hitAny && (step === 2 || isGreat)) {
      this.hitstopTimer = 0.024;
      this.shakeMag = Math.max(this.shakeMag, 3.2);
    }
  }

  public castSlot(index: number, targetWorld?: { x: number; y: number }) {
    if (!this.active || this.playerDead) return;
    if (this.zone === 'citadel') {
      this.warnSafeZone();
      return;
    }
    const slot = this.slots[index];
    if (!slot || slot.cooldownLeft > 0) return;

    const ok = this.executeCastSkill(slot.skill, targetWorld, (cd) => {
      slot.maxCooldown = cd;
      slot.cooldownLeft = cd;
    });
    if (ok) this.emitHud();
  }

  public castBookSlot(slotIndex: 0 | 1, targetWorld?: { x: number; y: number }) {
    if (!this.active || this.playerDead) return;
    if (this.zone === 'citadel') {
      this.warnSafeZone();
      return;
    }
    const book = this.getEquippedSpellbook();
    if (!book || !book.inscribedSkills) return;
    const skill = book.inscribedSkills[slotIndex];
    if (!skill || this.bookSlotCooldowns[slotIndex] > 0) return;

    const ok = this.executeCastSkill(skill, targetWorld, (cd) => {
      this.bookSlotMaxCooldowns[slotIndex] = cd;
      this.bookSlotCooldowns[slotIndex] = cd;
    });
    if (ok) this.emitHud();
  }

  private executeCastSkill(
    skill: OwnedSkill,
    targetWorld: { x: number; y: number } | undefined,
    onCooldown: (cd: number) => void
  ): boolean {
    chibiAudio.unlock();
    const tpl = SKILL_TEMPLATES[skill.skillId];
    const p = this.player;
    if (p.mp < tpl.mpCost) {
      this.spawnFloatingText(p.x, p.y - 76, `Thiếu MP (${tpl.mpCost})`, '#38bdf8', 13);
      return false;
    }

    const stats = this.getEffectiveStats();
    p.mp = Math.max(0, p.mp - tpl.mpCost);
    const dmg = computeSkillDamage(skill, stats.int);
    const maxCd =
      skill.skillId === 'shadow_clone'
        ? 30
        : Math.max(0.75, Number((computeSkillCooldown(skill) * 0.92).toFixed(2)));
    onCooldown(maxCd);

    const aim = targetWorld
      ? Math.atan2(targetWorld.y - p.y, targetWorld.x - p.x)
      : this.resolveCombatAimAngle(390);
    p.aimAngle = aim;
    p.facing = Math.cos(aim) >= 0 ? 1 : -1;
    p.squashX = 1.22;
    p.squashY = 0.82;
    this.heroCastTimer = 0.42;
    this.heroCastColor = tpl.color;
    this.heroJumpVz = Math.max(this.heroJumpVz, 120);
    this.swordSwingTimer = 0.18;
    this.swordSwingAngle = aim;
    this.swordSwingDir = 1;
    this.swordSwingColor = tpl.color;

    chibiAudio.castSkill(skill.skillId);
    this.spawnFloatingText(p.x, p.y - 78, tpl.name, tpl.glow, 14);

    switch (skill.skillId) {
      case 'shadow_clone': {
        const spawnX = targetWorld
          ? targetWorld.x
          : this.clampWorldX(p.x + Math.cos(aim) * 48);
        const spawnY = targetWorld
          ? targetWorld.y
          : this.clampWorldY(p.y + Math.sin(aim) * 48);
        const cloneStats = this.getEffectiveStats();
        const intBonusHp = Math.min(0.35, Math.max(0, cloneStats.int - 30) * 0.004);
        const cloneMaxHp = Math.max(1, Math.round(cloneStats.maxHp * (0.5 + intBonusHp)));
        const cloneLife = 10 + Math.min(5, Math.max(0, cloneStats.int - 30) * 0.08);
        const clone: PlayerClone = {
          id: this.nextId++,
          x: spawnX,
          y: spawnY,
          vx: 0,
          vy: 0,
          facing: Math.cos(aim) >= 0 ? 1 : -1,
          hp: cloneMaxHp,
          maxHp: cloneMaxHp,
          radius: p.radius,
          life: cloneLife,
          maxLife: cloneLife,
          walkPhase: 0,
          hitFlash: 0,
          tilt: 0,
          squashX: 0.85,
          squashY: 1.2,
        };
        this.resolveCircleObstacles(clone);
        this.clones.push(clone);
        this.spawnRingParticle(clone.x, clone.y, '#818cf8', 68);
        this.spawnPetals(clone.x, clone.y - 24, '#a5b4fc', 14, 150);
        this.spawnFloatingText(clone.x, clone.y - 68, `Bản sao (${cloneMaxHp} HP)`, '#c7d2fe', 13);
        break;
      }

      case 'necromancy_summon': {
        // Small AOE targeting corpses or enemies
        const nearCorpse = targetWorld
          ? null
          : this.corpses.find(
              (c) =>
                c.killedByPlayer &&
                !c.summonTried &&
                Math.hypot(c.x - p.x, c.y - p.y) <= 320
            );
        const nearMonster = targetWorld ? null : this.findNearestMonster(320);
        const cx = targetWorld
          ? targetWorld.x
          : nearCorpse
          ? nearCorpse.x
          : nearMonster
          ? nearMonster.x
          : this.clampWorldX(p.x + Math.cos(aim) * 120);
        const cy = targetWorld
          ? targetWorld.y
          : nearCorpse
          ? nearCorpse.y
          : nearMonster
          ? nearMonster.y
          : this.clampWorldY(p.y + Math.sin(aim) * 120);
        const radius = 115 + skill.level * 8;

        this.areas.push({
          id: this.nextId++,
          kind: 'necromancy',
          x: cx,
          y: cy,
          radius,
          damage: dmg,
          life: 0.95,
          maxLife: 0.95,
          delay: 0,
          triggered: true,
          color: '#10b981',
          tickTimer: 0,
          seed: Math.random() * 100,
        });
        this.decals.push({
          x: cx,
          y: cy,
          radius: radius * 0.85,
          kind: 'rune_burst',
          color: '#10b981',
          life: 2.0,
          maxLife: 2.0,
          angle: Math.random() * Math.PI,
        });
        this.spawnRingParticle(cx, cy, '#10b981', radius);

        // 1. Mark and damage living monsters in the small AOE; kills trigger 30%/5% summon
        for (const m of this.monsters) {
          if (!m.alive) continue;
          const dist = Math.hypot(m.x - cx, m.y - cy);
          if (dist <= radius + m.radius) {
            m.necroCursedTimer = Math.max(m.necroCursedTimer, 4.0);
            const ang = Math.atan2(m.y - cy, m.x - cx);
            this.damageMonster(m, dmg, false, ang, 110, true, 'skill_necro');
          }
        }

        // 2. Also attempt to resurrect eligible corpses lying within the small AOE
        for (let ci = this.corpses.length - 1; ci >= 0; ci--) {
          const corpse = this.corpses[ci];
          if (!corpse.killedByPlayer || corpse.summonTried) continue;
          if (Math.hypot(corpse.x - cx, corpse.y - cy) <= radius + corpse.radius + 18) {
            corpse.summonTried = true;
            this.trySummonFromCorpse(corpse, skill.level);
          }
        }

        this.shakeMag = Math.max(this.shakeMag, 3.6);
        break;
      }

      case 'condensed_wind': {
        const length = 290 + skill.level * 15;
        const width = 116 + skill.level * 6;
        const startX = p.x + Math.cos(aim) * 18;
        const startY = p.y + Math.sin(aim) * 18;
        this.areas.push({
          id: this.nextId++,
          kind: 'cold_wind',
          x: startX,
          y: startY,
          angle: aim,
          length,
          width,
          radius: width * 0.5,
          damage: 5, // 5% HP/s
          life: 5.0,
          maxLife: 5.0,
          delay: 0,
          triggered: true,
          color: '#22d3ee',
          tickTimer: 0.05,
          seed: Math.random() * 100,
        });
        this.shakeMag = Math.max(this.shakeMag, 2.8);
        break;
      }
    }

    return true;
  }

  private getActiveInputVec() {
    if (Math.hypot(this.touchMoveVec.x, this.touchMoveVec.y) > 0.08) {
      return this.touchMoveVec;
    }
    return this.moveVec;
  }

  private findNearestMonster(maxDist: number): MonsterState | null {
    let best: MonsterState | null = null;
    let bestDist = maxDist;
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  private transformInputForView(ix: number, iy: number): { x: number; y: number } {
    if (this.viewMode !== 'firstperson') {
      return { x: ix, y: iy };
    }
    const forward = -iy; // W is iy = -1 -> forward +1
    const strafe = ix; // D is ix = +1 -> right +1
    const fx = Math.cos(this.fpYaw);
    const fy = Math.sin(this.fpYaw);
    const rx = -fy;
    const ry = fx;
    return {
      x: fx * forward + rx * strafe,
      y: fy * forward + ry * strafe,
    };
  }

  private resolveCombatAimAngle(assistRange: number): number {
    if (this.viewMode === 'firstperson') {
      let best: MonsterState | null = null;
      let bestAngle = 0.2;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
        if (d > assistRange + 80) continue;
        const diff = Math.abs(
          this.normalizeAngle(Math.atan2(m.y - this.player.y, m.x - this.player.x) - this.fpYaw)
        );
        if (diff < bestAngle) {
          bestAngle = diff;
          best = m;
        }
      }
      if (best) {
        return Math.atan2(best.y - this.player.y, best.x - this.player.x);
      }
      return this.fpYaw;
    }
    const input = this.getActiveInputVec();
    const nearest = this.findNearestMonster(assistRange);
    if (nearest) {
      return Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x);
    }
    if (Math.hypot(input.x, input.y) > 0.15) {
      return Math.atan2(input.y, input.x);
    }
    if (this.pointerScreen.active) {
      return Math.atan2(this.pointerWorld.y - this.player.y, this.pointerWorld.x - this.player.x);
    }
    return this.player.facing === 1 ? 0 : Math.PI;
  }

  private normalizeAngle(a: number): number {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  private clampWorldX(x: number): number {
    return Math.max(WALL_PAD, Math.min(this.getWorldW() - WALL_PAD, x));
  }

  private clampWorldY(y: number): number {
    return Math.max(WALL_PAD, Math.min(this.getWorldH() - WALL_PAD, y));
  }

  private resolveCircleObstacles(ent: { x: number; y: number; radius: number }) {
    const w = this.getWorldW();
    const h = this.getWorldH();
    const isPlayer = ent === this.player;
    const gateY = this.zone === 'citadel' ? CITADEL_GATE_Y : GRAVEYARD_GATE_Y;
    const inGateBand = Math.abs(ent.y - gateY) < GATE_HALF_H - 12;
    const gatePassable = isPlayer && this.gateOpen >= 0.72 && inGateBand;

    const minX =
      this.zone === 'graveyard' && gatePassable ? 12 : WALL_PAD + ent.radius * 0.4;
    const maxX =
      this.zone === 'citadel' && gatePassable ? w - 12 : w - WALL_PAD - ent.radius * 0.4;

    ent.x = Math.max(minX, Math.min(maxX, ent.x));
    ent.y = Math.max(WALL_PAD + ent.radius * 0.4, Math.min(h - WALL_PAD - ent.radius * 0.4, ent.y));

    for (const prop of this.getCurrentProps()) {
      const dx = ent.x - prop.x;
      const dy = ent.y - prop.y;
      const dist = Math.hypot(dx, dy);
      const minDist = prop.radius + ent.radius * 0.75;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const ny = dist > 0.001 ? dy / dist : 0;
        ent.x = prop.x + nx * minDist;
        ent.y = prop.y + ny * minDist;
      }
    }

    // Solid collision footprint for the Blacksmith Shop building in the Citadel
    if (this.zone === 'citadel') {
      const left = BLACKSMITH_X - BLACKSMITH_HALF_W;
      const right = BLACKSMITH_X + BLACKSMITH_HALF_W;
      const top = BLACKSMITH_Y - BLACKSMITH_HALF_H;
      const bottom = BLACKSMITH_Y + BLACKSMITH_HALF_H;
      const cx = Math.max(left, Math.min(right, ent.x));
      const cy = Math.max(top, Math.min(bottom, ent.y));
      const dx = ent.x - cx;
      const dy = ent.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < ent.radius) {
        if (dist > 0.001) {
          ent.x = cx + (dx / dist) * ent.radius;
          ent.y = cy + (dy / dist) * ent.radius;
        } else {
          ent.y = bottom + ent.radius;
        }
      }
    }
  }

  private updateGateAndTransition(dt: number) {
    if (this.safeWarnTimer > 0) {
      this.safeWarnTimer = Math.max(0, this.safeWarnTimer - dt);
    }

    // Handle active zone fade transition
    if (this.transitionPhase === 'out') {
      this.transitionAlpha = Math.min(1, this.transitionAlpha + dt * 3.1);
      if (this.transitionAlpha >= 1 && this.pendingZone) {
        const dest = this.pendingZone;
        this.pendingZone = null;
        this.zone = dest;
        this.slashes = [];
        this.projectiles = [];
        this.areas = [];
        this.attackingHold = false;
        this.skillDragTarget = null;
        this.player.vx = 0;
        this.player.vy = 0;
        this.gateOpen = 0.95;
        this.cameraFreePan = false;
        if (dest === 'citadel') {
          this.player.x = CITADEL_W - 132;
          this.player.y = CITADEL_GATE_Y;
          this.player.facing = -1;
          this.player.aimAngle = Math.PI;
          this.nearBlacksmith = false;
          this.blacksmithExitGuard = false;
          this.minions.forEach((mn, idx) => {
            const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 0.9 - Math.PI * 0.45;
            mn.x = this.player.x + 42 + Math.cos(ang) * 28;
            mn.y = this.player.y + Math.sin(ang) * 34;
            mn.vx = 0;
            mn.vy = 0;
          });
        } else {
          this.player.x = 148;
          this.player.y = GRAVEYARD_GATE_Y;
          this.player.facing = 1;
          this.player.aimAngle = 0;
          // Bring back permanent Necromancy summons intact around the player
          this.minions.forEach((mn, idx) => {
            const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 0.9 - Math.PI * 0.45;
            mn.x = this.player.x + 56 + Math.cos(ang) * 44;
            mn.y = this.player.y + Math.sin(ang) * 58;
            mn.vx = 0;
            mn.vy = 0;
          });
        }
        // Always sync both 2D and 1P camera immediately to spawn point & inward direction
        this.updateMinZoom();
        this.camX = this.player.x;
        this.camY = this.player.y;
        this.clampCamera();
        this.resetFirstPersonCamera(this.player.aimAngle);
        this.pointerWorld.x = this.player.x + Math.cos(this.player.aimAngle) * 120;
        this.pointerWorld.y = this.player.y + Math.sin(this.player.aimAngle) * 120;
        this.transitionPhase = 'in';
        this.emitHud();
      }
      return;
    }

    if (this.transitionPhase === 'in') {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 2.8);
      if (this.transitionAlpha <= 0) {
        this.transitionPhase = 'none';
      }
    }

    // Automatic double wooden door proximity open/close
    const gateX = this.zone === 'citadel' ? CITADEL_W - 24 : 24;
    const gateY = this.zone === 'citadel' ? CITADEL_GATE_Y : GRAVEYARD_GATE_Y;
    const distToGate = Math.hypot(this.player.x - gateX, this.player.y - gateY);
    const shouldOpen = distToGate < 175;
    const targetOpen = shouldOpen ? 1 : 0;
    this.gateOpen += (targetOpen - this.gateOpen) * Math.min(1, 5.5 * dt);

    // Trigger smooth map transition when walking across the open doorway threshold
    if (this.active && !this.playerDead && this.transitionPhase === 'none' && this.gateOpen >= 0.72) {
      if (
        this.zone === 'graveyard' &&
        this.player.x <= 48 &&
        Math.abs(this.player.y - GRAVEYARD_GATE_Y) < GATE_HALF_H - 10
      ) {
        this.transitionPhase = 'out';
        this.pendingZone = 'citadel';
      } else if (
        this.zone === 'citadel' &&
        this.player.x >= CITADEL_W - 48 &&
        Math.abs(this.player.y - CITADEL_GATE_Y) < GATE_HALF_H - 10
      ) {
        this.transitionPhase = 'out';
        this.pendingZone = 'graveyard';
      }
    }
  }

  private damageMonster(
    m: MonsterState,
    dmg: number,
    crit: boolean,
    knockAngle: number,
    knockForce: number,
    canDrop: boolean,
    source: 'player' | 'skill_necro' | 'minion' = 'player'
  ) {
    if (!m.alive) return;
    m.hp = Math.max(0, m.hp - dmg);
    m.hitFlash = 0.14;
    m.vx += Math.cos(knockAngle) * knockForce;
    m.vy += Math.sin(knockAngle) * knockForce;
    m.hitsTakenSinceDrop += 1;

    if (m.aiState === 'patrol') {
      m.aiState = 'chase';
      m.stateTimer = 0.2;
    }

    chibiAudio.hit(crit);
    this.spawnFloatingText(
      m.x + (Math.random() - 0.5) * 20,
      m.y - 54 * m.scale,
      crit ? `${dmg}!` : `${dmg}`,
      crit ? '#fde047' : '#ffffff',
      crit ? 22 : 15
    );
    this.spawnSparks(m.x, m.y - 18, crit ? '#fde047' : '#fb7185', crit ? 14 : 7, crit ? 220 : 140);

    // Equipment & Skill drops disabled — only bone material drops on death!
    void canDrop;

    if (m.hp <= 0) {
      m.alive = false;
      m.respawnTimer = m.tier === 'elite' ? 5.2 : 3.6;
      this.kills += 1;
      chibiAudio.monsterDie();
      const dieColor =
        m.tier === 'boss' ? '#ef4444' : m.tier === 'sub_boss' ? '#facc15' : '#fb7185';
      this.spawnRingParticle(m.x, m.y, dieColor, 68 * m.scale);
      this.spawnPetals(m.x, m.y - 16, dieColor, 16, 210);
      this.spawnSparks(m.x, m.y - 16, '#fde047', 12, 180);

      const killedByPlayer = source === 'player' || source === 'skill_necro';
      const corpse: MonsterCorpse = {
        id: this.nextId++,
        tier: m.tier,
        kind: m.kind,
        name: m.name,
        x: m.x,
        y: m.y,
        facing: m.facing,
        scale: m.scale,
        tint: m.tint,
        radius: m.radius,
        maxHp: m.maxHp,
        speed: m.speed,
        damage: m.damage,
        attackRange: m.attackRange,
        life: 10,
        maxLife: 10,
        fallProg: 0,
        killedByPlayer,
        summonTried: false,
      };
      this.corpses.push(corpse);

      if (killedByPlayer && (source === 'skill_necro' || m.necroCursedTimer > 0)) {
        corpse.summonTried = true;
        this.trySummonFromCorpse(corpse, 1);
      }

      // Exact bone material drop tables (no equipment or skill drops)
      if (m.tier === 'boss') {
        this.rollAndDropBones(m.x, m.y, 'boss');
        this.bossSpawned = false;
        this.bossCountdown = BOSS_SPAWN_SEC;
        this.gainXp(500);
        this.shakeMag = Math.max(this.shakeMag, 14);
      } else if (m.tier === 'sub_boss') {
        this.rollAndDropBones(m.x, m.y, 'sub_boss');
        this.subBossSpawned = false;
        this.subBossCountdown = SUB_BOSS_SPAWN_SEC;
        this.gainXp(180);
        this.shakeMag = Math.max(this.shakeMag, 10);
      } else if (m.tier === 'elite') {
        this.rollAndDropBones(m.x, m.y, 'elite');
        this.gainXp(65);
        this.shakeMag = Math.max(this.shakeMag, 7);
      } else {
        if (!m.isBossSummon) {
          this.rollAndDropBones(m.x, m.y, 'normal');
        }
        this.gainXp(28);
        this.shakeMag = Math.max(this.shakeMag, 5);
      }
    }
  }

  private rollAndDropBones(x: number, y: number, tier: MonsterTier) {
    const rolls = tier === 'boss' ? 10 : tier === 'sub_boss' ? 5 : 1;
    let droppedCount = 0;
    for (let i = 0; i < rolls; i++) {
      const r = Math.random();
      let bone: BoneMaterialType | null = null;
      if (tier === 'normal') {
        // 10% Xương Trắng
        if (r < 0.1) bone = 'white';
      } else if (tier === 'elite') {
        // 20% Xương Trắng, 5% Xương Xanh
        if (r < 0.05) bone = 'blue';
        else if (r < 0.25) bone = 'white';
      } else if (tier === 'sub_boss') {
        // 5 independent rolls: 30% Trắng, 30% Xanh, 5% Vàng
        if (r < 0.05) bone = 'gold';
        else if (r < 0.35) bone = 'blue';
        else if (r < 0.65) bone = 'white';
      } else {
        // Boss Đỏ — 10 independent rolls: 30% Trắng, 30% Xanh, 10% Vàng, 5% Đỏ
        if (r < 0.05) bone = 'red';
        else if (r < 0.15) bone = 'gold';
        else if (r < 0.45) bone = 'blue';
        else if (r < 0.75) bone = 'white';
      }
      if (!bone) continue;
      const spread = tier === 'boss' ? 92 : tier === 'sub_boss' ? 72 : 24;
      const ang = (droppedCount * 1.45) + Math.random() * 0.6;
      const dist = droppedCount === 0 && rolls === 1 ? 0 : 20 + Math.random() * spread;
      this.spawnBoneDrop(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist * 0.68, bone);
      droppedCount += 1;
    }
  }

  private spawnBoneDrop(x: number, y: number, boneType: BoneMaterialType) {
    this.drops.push({
      id: this.nextId++,
      x: this.clampWorldX(x),
      y: this.clampWorldY(y),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      boneType,
      age: 0,
      life: 60,
    });
    chibiAudio.skillDrop();
  }

  private trySummonFromCorpse(corpse: MonsterCorpse, skillLevel: number) {
    const soulCost =
      corpse.tier === 'boss'
        ? 10
        : corpse.tier === 'sub_boss'
        ? 7
        : corpse.tier === 'elite'
        ? 3
        : 1;

    const currentSoul = this.minions.reduce((sum, m) => sum + m.soulCost, 0);
    if (currentSoul + soulCost > 20) {
      this.spawnFloatingText(corpse.x, corpse.y - 36, `Linh hồn đã đạt 20/20!`, '#f43f5e', 14);
      return;
    }

    const successRate =
      corpse.tier === 'boss'
        ? 0.10
        : corpse.tier === 'sub_boss'
        ? 0.30
        : corpse.tier === 'elite'
        ? 0.40
        : 0.60;

    const rateText = `${Math.round(successRate * 100)}%`;

    if (Math.random() < successRate) {
      const idx = this.corpses.findIndex((c) => c.id === corpse.id);
      if (idx !== -1) this.corpses.splice(idx, 1);
      const stats = this.getEffectiveStats();
      const intBonusDmg = Math.max(0, Math.round((stats.int - 12) * 0.6));
      const minionMaxHp = Math.round(corpse.maxHp * 0.9);
      const retainedSkills =
        corpse.tier === 'boss'
          ? ['Ma Xương Vô Hạn', 'Aura Huyết Xương', 'Gai Huyết Xương']
          : corpse.tier === 'sub_boss'
          ? ['Tụ Khí Hồi Phục', 'Đại Kiếm Xoay']
          : corpse.tier === 'elite'
          ? ['Chém Xương', 'Kiếm Kích Đột Phá']
          : ['Chém Xương'];
      const minion: SummonedMinion = {
        id: this.nextId++,
        tier: corpse.tier,
        kind: corpse.kind,
        name: `Hồn ${corpse.name}`,
        x: corpse.x,
        y: corpse.y,
        vx: 0,
        vy: 0,
        facing: corpse.facing,
        hp: minionMaxHp,
        maxHp: minionMaxHp,
        radius: corpse.radius,
        speed: corpse.speed * 1.18,
        damage: Math.round(corpse.damage * 1.65) + (skillLevel - 1) * 6 + intBonusDmg,
        attackRange: corpse.attackRange,
        attackCooldown: 0.4,
        attackAnimTimer: 0,
        attackAngle: 0,
        hitFlash: 0,
        walkPhase: 0,
        life: Infinity,
        maxLife: Infinity,
        scale: corpse.scale,
        tint: '#10b981',
        soulCost,
        skills: retainedSkills,
        healTimer: 4.0,
        specialTimer: 3.5,
        auraTimer: 5.0,
        auraBuffTimer: 0,
      };
      this.minions.push(minion);
      this.spawnRingParticle(corpse.x, corpse.y, '#10b981', 72 * corpse.scale);
      this.spawnDiamonds(corpse.x, corpse.y - 24, '#34d399', '#a855f7', 16, 170);
      this.spawnFloatingText(
        corpse.x,
        corpse.y - 68 * corpse.scale,
        `Triệu hồi thành công! (${rateText} · tốn ${soulCost} linh hồn)`,
        '#34d399',
        15
      );
    } else {
      this.spawnSparks(corpse.x, corpse.y - 10, '#64748b', 6, 90);
      this.spawnFloatingText(
        corpse.x,
        corpse.y - 36,
        `Triệu hồi trượt (${rateText})`,
        '#94a3b8',
        12
      );
    }
  }

  private gainXp(amount: number) {
    const p = this.player;
    p.xp += amount;
    while (p.xp >= p.xpToNext) {
      p.xp -= p.xpToNext;
      p.level += 1;
      p.statPoints += 3;
      p.xpToNext = Math.round(p.xpToNext * 1.28);
      const stats = this.getEffectiveStats();
      p.hp = stats.maxHp;
      p.mp = stats.maxMp;
      chibiAudio.levelUp();
      this.heroCastTimer = 0.7;
      this.heroCastColor = '#fde047';
      this.spawnFloatingText(p.x, p.y - 96, `Cấp ${p.level}! (+3 điểm chỉ số)`, '#fde047', 21);
      this.spawnRingParticle(p.x, p.y, '#fde047', 115);
      this.spawnDiamonds(p.x, p.y - 20, '#fef08a', '#f59e0b', 20, 210);
    }
  }

  private spawnSkillDrop(x: number, y: number, guaranteedMin?: SkillRarity) {
    const skill = generateRandomSkill(guaranteedMin);
    const jx = (Math.random() - 0.5) * 20;
    const jy = (Math.random() - 0.5) * 14;
    this.drops.push({
      id: this.nextId++,
      x: this.clampWorldX(x + jx),
      y: this.clampWorldY(y + jy),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      skill,
      age: 0,
      life: 40,
    });
    chibiAudio.skillDrop();
  }

  private spawnEquipDrop(x: number, y: number, guaranteedMin?: SkillRarity) {
    const equip = generateRandomEquip(guaranteedMin);
    const jx = (Math.random() - 0.5) * 24;
    const jy = (Math.random() - 0.5) * 16;
    this.drops.push({
      id: this.nextId++,
      x: this.clampWorldX(x + jx),
      y: this.clampWorldY(y + jy),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      equip,
      age: 0,
      life: 60,
    });
    chibiAudio.skillDrop();
  }

  private pickupSkillOrb(orb: DroppedSkillOrb): boolean {
    if (orb.boneType) {
      const bt = orb.boneType;
      const meta =
        bt === 'red'
          ? { name: 'Xương Đỏ', color: '#f87171', rarity: 'mythic' as SkillRarity }
          : bt === 'gold'
          ? { name: 'Xương Vàng', color: '#facc15', rarity: 'legendary' as SkillRarity }
          : bt === 'blue'
          ? { name: 'Xương Xanh', color: '#60a5fa', rarity: 'rare' as SkillRarity }
          : { name: 'Xương Trắng', color: '#f1f5f9', rarity: 'common' as SkillRarity };
      this.boneMaterials[bt] += 1;
      this.dropsCollected += 1;
      chibiAudio.equipItem();
      this.spawnRingParticle(orb.x, orb.y, meta.color, 44);
      this.spawnFloatingText(this.player.x, this.player.y - 76, `+1 ${meta.name}`, meta.color, 14);
      this.recentNotice = {
        id: this.nextId++,
        name: meta.name,
        rarity: meta.rarity,
        action: 'equip_item',
        level: 1,
        color: meta.color,
      };
      this.noticeTimer = 2.0;
      this.emitHud();
      return true;
    }

    if (orb.equip) {
      if (this.equipBag.length >= MAX_EQUIP_BAG) {
        if (this.fullBagWarnTimer <= 0) {
          this.fullBagWarnTimer = 1.6;
          this.spawnFloatingText(
            this.player.x,
            this.player.y - 78,
            `Balo đầy (${MAX_EQUIP_BAG}/${MAX_EQUIP_BAG})!`,
            '#f43f5e',
            14
          );
        }
        return false;
      }
      const eq = orb.equip;
      const rInfo = RARITY_INFO[eq.rarity];
      this.dropsCollected += 1;
      this.equipBag.push(eq);
      this.spawnRingParticle(orb.x, orb.y, rInfo.color, 60);
      this.spawnDiamonds(orb.x, orb.y - 8, '#ffffff', rInfo.color, 10, 120);
      chibiAudio.equipItem();
      this.recentNotice = {
        id: this.nextId++,
        name: eq.name,
        rarity: eq.rarity,
        action: 'equip_item',
        level: 1,
        color: rInfo.color,
      };
      this.noticeTimer = 2.8;
      this.spawnFloatingText(this.player.x, this.player.y - 78, `+ ${eq.name}`, rInfo.color, 15);
      this.emitHud();
      return true;
    }

    const sk = orb.skill;
    if (!sk) return true;
    this.dropsCollected += 1;
    const rInfo = RARITY_INFO[sk.rarity];

    this.spawnRingParticle(orb.x, orb.y, rInfo.color, 64);
    this.spawnDiamonds(orb.x, orb.y - 8, '#ffffff', rInfo.color, 10, 120);
    chibiAudio.skillPickup(true);

    // Tuck newly picked-up skill into the Skills bag/queue without interrupting combat
    this.offerQueue.push(sk);
    this.pushNotice(sk, 'stored');
    this.spawnFloatingText(this.player.x, this.player.y - 78, `+ Túi kỹ năng`, rInfo.color, 16);
    this.emitHud();
    return true;
  }

  public acceptPendingOffer(replaceSlotIndex?: number, uid?: string) {
    let idx = 0;
    if (uid) {
      idx = this.offerQueue.findIndex((s) => s.uid === uid);
      if (idx === -1) return;
    }
    const [sk] = this.offerQueue.splice(idx, 1);
    if (!sk) return;
    const tpl = SKILL_TEMPLATES[sk.skillId];
    const rInfo = RARITY_INFO[sk.rarity];

    // If same skill type is already learned, upgrade its level
    const sameIdx = this.slots.findIndex((s) => s && s.skill.skillId === sk.skillId);
    if (sameIdx !== -1 && this.slots[sameIdx]) {
      const target = this.slots[sameIdx]!;
      target.skill.level += 1;
      target.skill.bonusDmgPct = Math.max(target.skill.bonusDmgPct, sk.bonusDmgPct);
      const order: SkillRarity[] = ['common', 'rare', 'epic', 'mythic'];
      if (order.indexOf(sk.rarity) > order.indexOf(target.skill.rarity)) {
        target.skill.rarity = sk.rarity;
      }
      target.maxCooldown = Math.max(0.75, Number((computeSkillCooldown(target.skill) * 0.92).toFixed(2)));
      target.cooldownLeft = Math.min(target.cooldownLeft, target.maxCooldown);
      this.pushNotice(target.skill, 'upgraded');
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 82,
        `${tpl.name} Lv.${target.skill.level}!`,
        rInfo.color,
        18
      );
      this.emitHud();
      return;
    }

    // If fewer than 5 distinct skill types, equip into chosen or next empty slot
    const targetIdx =
      replaceSlotIndex !== undefined && replaceSlotIndex >= 0 && replaceSlotIndex < MAX_SKILL_SLOTS
        ? replaceSlotIndex
        : this.slots.findIndex((s) => s === null);

    if (targetIdx !== -1) {
      this.slots[targetIdx] = {
        skill: sk,
        cooldownLeft: 0,
        maxCooldown: Math.max(0.75, Number((computeSkillCooldown(sk) * 0.92).toFixed(2))),
      };
      this.pushNotice(sk, 'equipped');
      this.spawnFloatingText(this.player.x, this.player.y - 82, `+ [${targetIdx + 1}] ${tpl.name}`, rInfo.color, 17);
    } else {
      this.bag.unshift(sk);
      if (this.bag.length > 24) this.bag.pop();
      this.pushNotice(sk, 'stored');
    }
    this.emitHud();
  }

  public rejectPendingOffer(uid?: string) {
    let idx = 0;
    if (uid) {
      idx = this.offerQueue.findIndex((s) => s.uid === uid);
      if (idx === -1) return;
    }
    const [sk] = this.offerQueue.splice(idx, 1);
    if (!sk) return;
    const tpl = SKILL_TEMPLATES[sk.skillId];
    this.spawnFloatingText(this.player.x, this.player.y - 76, `Bỏ qua: ${tpl.name}`, '#94a3b8', 14);
    this.emitHud();
  }

  public forgetSkillSlot(slotIndex: number) {
    if (slotIndex < 0 || slotIndex >= MAX_SKILL_SLOTS) return;
    const current = this.slots[slotIndex];
    if (!current) return;
    this.slots[slotIndex] = null;
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 76,
      `Đã hủy: ${SKILL_TEMPLATES[current.skill.skillId].name}`,
      '#94a3b8',
      14
    );
    this.emitHud();
  }

  public forgetSkillById(skillId: SkillId) {
    let removed = false;
    for (let i = 0; i < this.slots.length; i++) {
      if (this.slots[i]?.skill.skillId === skillId) {
        this.slots[i] = null;
        removed = true;
      }
    }
    const prevBagLen = this.bag.length;
    this.bag = this.bag.filter((b) => b.skillId !== skillId);
    if (this.bag.length !== prevBagLen) {
      removed = true;
    }
    if (removed) {
      chibiAudio.equipItem();
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 78,
        `Đã hủy kỹ năng: ${SKILL_TEMPLATES[skillId].name}`,
        '#f87171',
        14
      );
      this.emitHud();
    }
  }

  private pushNotice(skill: OwnedSkill, action: 'equipped' | 'upgraded' | 'stored') {
    const tpl = SKILL_TEMPLATES[skill.skillId];
    this.recentNotice = {
      id: this.nextId++,
      name: tpl.name,
      rarity: skill.rarity,
      action,
      level: skill.level,
      color: RARITY_INFO[skill.rarity].color,
    };
    this.noticeTimer = 2.6;
  }

  // ==================== PARTICLE HELPERS ====================
  private spawnRingParticle(x: number, y: number, color: string, size: number) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size,
      color,
      alpha: 0.9,
      life: 0.34,
      maxLife: 0.34,
      shape: 'ring',
      additive: true,
    });
  }

  private spawnSparks(x: number, y: number, color: string, count: number, maxSpeed: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * maxSpeed;
      const life = 0.22 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 4.5,
        color,
        alpha: 1,
        life,
        maxLife: life,
        shape: 'spark',
        rot: a,
        additive: true,
      });
    }
  }

  private spawnPetals(x: number, y: number, color: string, count: number, maxSpeed: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * maxSpeed;
      const life = 0.45 + Math.random() * 0.45;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 4 + Math.random() * 4.5,
        color,
        alpha: 1,
        life,
        maxLife: life,
        shape: 'petal',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        gravity: 95,
        additive: true,
      });
    }
  }

  private spawnDiamonds(x: number, y: number, coreColor: string, glowColor: string, count: number, maxSpeed: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * maxSpeed;
      const life = 0.35 + Math.random() * 0.4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        size: 3.5 + Math.random() * 5,
        color: i % 2 === 0 ? coreColor : glowColor,
        alpha: 1,
        life,
        maxLife: life,
        shape: 'diamond',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8,
        additive: true,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, size: number) {
    this.texts.push({
      x,
      y,
      vy: -60 - Math.random() * 20,
      text,
      color,
      size,
      life: 0.82,
      maxLife: 0.82,
    });
  }

  // ==================== UPDATE ====================
  private update(dt: number) {
    this.elapsed += dt;

    // Pause combat only while Skills panel is open
    if (this.paused) {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.shakeMag = Math.max(0, this.shakeMag - dt * 30);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 1.15);
    this.zoomPunch = Math.max(0, this.zoomPunch - dt * 0.22);
    this.skyDarken = Math.max(0, this.skyDarken - dt * 0.65);

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) {
        this.recentNotice = null;
      }
    }

    const curW = this.getWorldW();
    const curH = this.getWorldH();
    for (const e of this.embers) {
      e.x += (e.vx + Math.sin(this.elapsed * 1.3 + e.phase) * 14) * dt;
      e.y += e.vy * dt;
      if (e.y < 20) {
        e.y = curH - 20;
        e.x = Math.random() * curW;
      }
      if (e.x < 10) e.x = curW - 10;
      if (e.x > curW - 10) e.x = 10;
    }

    this.updateGateAndTransition(dt);

    // Pause boss timers & combat simulation while safely inside the Citadel
    if (this.zone === 'graveyard' && this.active && !this.playerDead) {
      this.matchElapsed += dt;
      this.boneAuraActiveTimer = Math.max(0, this.boneAuraActiveTimer - dt);

      const subAlive = this.monsters.some((m) => m.alive && m.tier === 'sub_boss');
      if (!subAlive) {
        this.subBossCountdown = Math.max(0, this.subBossCountdown - dt);
        if (this.subBossCountdown <= 0) {
          this.subBossSpawned = true;
          this.spawnSubBoss();
        }
      }
      const bossAliveNow = this.monsters.some((m) => m.alive && m.tier === 'boss');
      if (!bossAliveNow) {
        this.bossCountdown = Math.max(0, this.bossCountdown - dt);
        if (this.bossCountdown <= 0) {
          this.bossSpawned = true;
          this.spawnBoss();
        }
      }
    }

    if (this.transitionPhase !== 'out') {
      this.updatePlayer(dt);
    }
    this.updateCapeRibbons(dt);
    if (this.zone === 'graveyard') {
      this.updateBossTelegraphs(dt);
      this.updateClones(dt);
      this.updateMinions(dt);
      this.updateGateGuards(dt);
      this.updateMonsters(dt);
      this.updateCorpses(dt);
      this.updateDrops(dt);
      this.updateProjectiles(dt);
      this.updateAreas(dt);
    } else {
      this.updateMinions(dt);
      this.updateCitadelResidents(dt);
    }
    this.updateEffects(dt);
    this.updateCamera(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateCorpses(dt: number) {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.fallProg = Math.min(1, c.fallProg + dt * 3.4);
      c.life -= dt;
      if (c.life <= 0) {
        this.corpses.splice(i, 1);
      }
    }
  }

  private updateClones(dt: number) {
    const p = this.player;
    for (let i = this.clones.length - 1; i >= 0; i--) {
      const c = this.clones[i];
      c.life -= dt;
      c.hitFlash = Math.max(0, c.hitFlash - dt);
      c.squashX += (1 - c.squashX) * Math.min(1, 14 * dt);
      c.squashY += (1 - c.squashY) * Math.min(1, 14 * dt);

      if (c.life <= 0 || c.hp <= 0) {
        this.spawnRingParticle(c.x, c.y, '#818cf8', 56);
        this.spawnPetals(c.x, c.y - 20, '#a5b4fc', 10, 140);
        this.clones.splice(i, 1);
        continue;
      }

      // Clone moves actively around monsters/arena as a mobile decoy (deals 0 damage)
      let nearestM: MonsterState | null = null;
      let bestDist = 420;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = Math.hypot(m.x - c.x, m.y - c.y);
        if (d < bestDist) {
          bestDist = d;
          nearestM = m;
        }
      }

      const orbitPhase = this.elapsed * 2.1 + c.id * 1.7;
      let targetX = p.x + Math.cos(orbitPhase) * 90;
      let targetY = p.y + Math.sin(orbitPhase) * 90;
      if (nearestM) {
        // Circle/strafe around monster at medium range to draw aggro and dodge slightly
        const desiredR = 72;
        const baseAng = Math.atan2(c.y - nearestM.y, c.x - nearestM.x) + dt * 1.6;
        targetX = nearestM.x + Math.cos(baseAng) * desiredR;
        targetY = nearestM.y + Math.sin(baseAng) * desiredR;
      }

      const dx = targetX - c.x;
      const dy = targetY - c.y;
      const d = Math.hypot(dx, dy);
      const moveSpeed = 230;
      if (d > 10) {
        const tvx = (dx / d) * moveSpeed;
        const tvy = (dy / d) * moveSpeed;
        c.vx += (tvx - c.vx) * Math.min(1, 9 * dt);
        c.vy += (tvy - c.vy) * Math.min(1, 9 * dt);
      } else {
        c.vx *= Math.pow(0.08, dt);
        c.vy *= Math.pow(0.08, dt);
      }

      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const spd = Math.hypot(c.vx, c.vy);
      if (spd > 15) {
        c.facing = c.vx >= 0 ? 1 : -1;
        c.walkPhase += dt * 11.5;
        c.tilt = (c.vx / moveSpeed) * 0.14;
      } else {
        c.tilt *= Math.pow(0.08, dt);
      }
      this.resolveCircleObstacles(c);
    }
  }

  private updateMinions(dt: number) {
    const p = this.player;
    const inCitadel = this.zone === 'citadel';

    for (let i = this.minions.length - 1; i >= 0; i--) {
      const mn = this.minions[i];
      mn.hitFlash = Math.max(0, mn.hitFlash - dt);
      mn.attackCooldown = Math.max(0, mn.attackCooldown - dt);
      mn.attackAnimTimer = Math.max(0, mn.attackAnimTimer - dt);
      mn.healTimer = Math.max(0, (mn.healTimer ?? 0) - dt);
      mn.specialTimer = Math.max(0, (mn.specialTimer ?? 0) - dt);
      mn.auraTimer = Math.max(0, (mn.auraTimer ?? 0) - dt);
      mn.auraBuffTimer = Math.max(0, (mn.auraBuffTimer ?? 0) - dt);

      if (mn.hp <= 0) {
        this.spawnRingParticle(mn.x, mn.y, '#10b981', 50 * mn.scale);
        this.spawnSparks(mn.x, mn.y - 16, '#34d399', 8, 120);
        this.minions.splice(i, 1);
        continue;
      }

      if (inCitadel) {
        // In safe Citadel: gently restore minion HP and float behind owner in wisp formation
        mn.hp = Math.min(mn.maxHp, mn.hp + mn.maxHp * 0.08 * dt);
        const total = Math.max(1, this.minions.length);
        const slotAngle = p.aimAngle + Math.PI + ((i - (total - 1) / 2) * 0.55);
        const followDist = 54 + (i % 2) * 20;
        const targetX = p.x + Math.cos(slotAngle) * followDist;
        const targetY = p.y + Math.sin(slotAngle) * followDist;
        const dx = targetX - mn.x;
        const dy = targetY - mn.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 340) {
          mn.x = targetX;
          mn.y = targetY;
          mn.vx = 0;
          mn.vy = 0;
        } else if (dist > 8) {
          const moveSpd = Math.max(180, p.baseSpd * 0.92);
          mn.vx += ((dx / dist) * moveSpd - mn.vx) * Math.min(1, 8 * dt);
          mn.vy += ((dy / dist) * moveSpd - mn.vy) * Math.min(1, 8 * dt);
          if (Math.abs(mn.vx) > 4) mn.facing = mn.vx >= 0 ? 1 : -1;
        } else {
          mn.vx *= Math.pow(0.05, dt);
          mn.vy *= Math.pow(0.05, dt);
          mn.facing = p.facing;
        }

        mn.x += mn.vx * dt;
        mn.y += mn.vy * dt;
        mn.walkPhase += dt * 4.2;
        continue;
      }

      // Graveyard Combat & Follow Priority
      const dxOwner = p.x - mn.x;
      const dyOwner = p.y - mn.y;
      const distOwner = Math.hypot(dxOwner, dyOwner);

      // Leash: if pulled beyond ~360px from owner, break combat and run back to owner!
      if (distOwner > 760) {
        const ang = Math.random() * Math.PI * 2;
        mn.x = this.clampWorldX(p.x + Math.cos(ang) * 75);
        mn.y = this.clampWorldY(p.y + Math.sin(ang) * 75);
        mn.vx = 0;
        mn.vy = 0;
        this.spawnRingParticle(mn.x, mn.y, '#10b981', 36);
        continue;
      }

      const auraSpeedMult = (mn.auraBuffTimer ?? 0) > 0 ? 1.28 : 1.0;
      const auraDmgMult = (mn.auraBuffTimer ?? 0) > 0 ? 1.25 : 1.0;
      const effSpeed = Math.max(mn.speed, p.baseSpd * 0.72) * auraSpeedMult;
      const effDamage = Math.round(mn.damage * auraDmgMult);

      if (distOwner > 360) {
        // Cancel combat & rush back to owner immediately
        const angOwner = Math.atan2(dyOwner, dxOwner);
        const returnSpd = Math.max(effSpeed * 1.4, p.baseSpd * 1.15);
        mn.vx += (Math.cos(angOwner) * returnSpd - mn.vx) * Math.min(1, 10 * dt);
        mn.vy += (Math.sin(angOwner) * returnSpd - mn.vy) * Math.min(1, 10 * dt);
        mn.facing = Math.cos(angOwner) >= 0 ? 1 : -1;
      } else {
        // Sub-Boss retained skill: Tụ Khí Hồi Phục
        if (mn.tier === 'sub_boss' && mn.hp < mn.maxHp * 0.75 && (mn.healTimer ?? 0) <= 0) {
          mn.healTimer = 14.0;
          const healAmt = Math.round(mn.maxHp * 0.25);
          mn.hp = Math.min(mn.maxHp, mn.hp + healAmt);
          this.spawnRingParticle(mn.x, mn.y, '#facc15', 70);
          this.spawnFloatingText(mn.x, mn.y - 78, `Tụ Khí +${healAmt} HP`, '#fde047', 13);
        }

        // Boss retained skill: Aura Huyết Xương (buffs all nearby allied minions!)
        if (mn.tier === 'boss' && (mn.auraTimer ?? 0) <= 0) {
          mn.auraTimer = 18.0;
          this.spawnRingParticle(mn.x, mn.y, '#ef4444', 180);
          this.spawnFloatingText(mn.x, mn.y - 102, 'Aura Huyết Xương!', '#fca5a5', 14);
          for (const ally of this.minions) {
            if (Math.hypot(ally.x - mn.x, ally.y - mn.y) <= 440) {
              ally.auraBuffTimer = 10.0;
            }
          }
        }

        // Search only for monsters close enough to owner/minion
        let target: MonsterState | null = null;
        let bestDist = 360;
        for (const m of this.monsters) {
          if (!m.alive) continue;
          const dFromOwner = Math.hypot(m.x - p.x, m.y - p.y);
          if (dFromOwner > 420) continue; // Keep engagements tethered near owner
          const d = Math.hypot(m.x - mn.x, m.y - mn.y);
          if (d < bestDist) {
            bestDist = d;
            target = m;
          }
        }

        if (target) {
          const ang = Math.atan2(target.y - mn.y, target.x - mn.x);

          // Execute Tier-specific Retained Monster Skills against enemies
          if (mn.tier === 'sub_boss' && (mn.specialTimer ?? 0) <= 0 && bestDist <= 420) {
            // Sub-Boss retained skill: Đại Kiếm Xoay (Allied Emerald-Gold Spinning Greatsword)
            mn.specialTimer = 10.0;
            mn.attackAnimTimer = 0.35;
            mn.facing = Math.cos(ang) >= 0 ? 1 : -1;
            this.spawnFloatingText(mn.x, mn.y - 84, 'Đại Kiếm Xoay!', '#fde047', 13);
            this.projectiles.push({
              id: this.nextId++,
              x: mn.x + Math.cos(ang) * 28,
              y: mn.y - 14 + Math.sin(ang) * 28,
              vx: Math.cos(ang) * 430,
              vy: Math.sin(ang) * 430,
              angle: ang,
              spinAngle: 0,
              radius: 50,
              damage: Math.round(effDamage * 1.65),
              color: '#34d399',
              glow: '#fde047',
              life: 1.6,
              maxLife: 1.6,
              pierce: true,
              homing: false,
              isEnemy: false,
              isAlly: true,
              kind: 'ally_spin_sword',
              hitIds: new Set<number>(),
              trail: [],
            });
          } else if (mn.tier === 'boss' && (mn.specialTimer ?? 0) <= 0 && bestDist <= 400) {
            // Boss Red retained skills: Gai Huyết Xương + Ma Xương Vô Hạn burst
            mn.specialTimer = 8.5;
            mn.attackAnimTimer = 0.38;
            mn.facing = Math.cos(ang) >= 0 ? 1 : -1;
            this.spawnFloatingText(mn.x, mn.y - 96, 'Gai Huyết Xương!', '#f87171', 14);
            const spikeDmg = Math.round(effDamage * 1.55);
            for (let si = 0; si < 3; si++) {
              const sAng = ang + (si - 1) * 0.45;
              const sDist = si === 1 ? bestDist : Math.max(85, bestDist * 0.9);
              const sx = this.clampWorldX(mn.x + Math.cos(sAng) * sDist);
              const sy = this.clampWorldY(mn.y + Math.sin(sAng) * sDist);
              this.areas.push({
                id: this.nextId++,
                kind: 'ally_bone_spikes',
                x: sx,
                y: sy,
                radius: 78,
                damage: 0,
                life: 0.72,
                maxLife: 0.72,
                delay: 0,
                triggered: true,
                color: '#10b981',
                tickTimer: 0,
                seed: Math.random() * 100,
              });
              for (const m of this.monsters) {
                if (!m.alive) continue;
                if (Math.hypot(m.x - sx, m.y - sy) <= 78 + m.radius) {
                  this.damageMonster(m, spikeDmg, true, sAng, 145, false, 'minion');
                }
              }
            }
            // Ma Xương Vô Hạn phantom homing skulls
            if ((mn.healTimer ?? 0) <= 0) {
              mn.healTimer = 16.0;
              for (let k = 0; k < 2; k++) {
                const kAng = ang + (k === 0 ? -0.35 : 0.35);
                this.projectiles.push({
                  id: this.nextId++,
                  x: mn.x,
                  y: mn.y - 16,
                  vx: Math.cos(kAng) * 380,
                  vy: Math.sin(kAng) * 380,
                  angle: kAng,
                  radius: 16,
                  damage: Math.round(effDamage * 1.15),
                  color: '#34d399',
                  glow: '#ef4444',
                  life: 1.5,
                  maxLife: 1.5,
                  pierce: false,
                  homing: true,
                  isEnemy: false,
                  isAlly: true,
                  kind: 'dagger',
                  hitIds: new Set<number>(),
                  trail: [],
                });
              }
            }
          }

          if (bestDist <= mn.attackRange + target.radius * 0.55) {
            mn.vx *= Math.pow(0.04, dt);
            mn.vy *= Math.pow(0.04, dt);
            mn.facing = Math.cos(ang) >= 0 ? 1 : -1;
            if (mn.attackCooldown <= 0) {
              // Elite retained skill: Kiếm Kích Đột Phá every ~4.5s
              const useEliteSkill = mn.tier === 'elite' && (mn.specialTimer ?? 0) <= 0;
              if (useEliteSkill) {
                mn.specialTimer = 4.5;
                mn.attackCooldown = 0.95;
                mn.attackAnimTimer = 0.3;
                mn.attackAngle = ang;
                this.slashes.push({
                  x: mn.x + Math.cos(ang) * 16,
                  y: mn.y - 10 + Math.sin(ang) * 10,
                  angle: ang,
                  radius: mn.attackRange * 1.45,
                  spread: 2.2,
                  life: 0.24,
                  maxLife: 0.24,
                  color: '#38bdf8',
                  secondary: '#a7f3d0',
                  flip: true,
                  heavy: true,
                });
                this.spawnFloatingText(mn.x, mn.y - 66, 'Kiếm Kích!', '#38bdf8', 12);
                for (const m of this.monsters) {
                  if (!m.alive) continue;
                  if (Math.hypot(m.x - mn.x, m.y - mn.y) <= mn.attackRange * 1.5 + m.radius) {
                    this.damageMonster(m, Math.round(effDamage * 1.55), true, ang, 160, false, 'minion');
                  }
                }
              } else {
                mn.attackCooldown = (mn.auraBuffTimer ?? 0) > 0 ? 0.78 : 1.05;
                mn.attackAnimTimer = 0.25;
                mn.attackAngle = ang;
                this.slashes.push({
                  x: mn.x + Math.cos(ang) * 12,
                  y: mn.y - 8 + Math.sin(ang) * 8,
                  angle: ang,
                  radius: mn.attackRange,
                  spread: 1.4,
                  life: 0.18,
                  maxLife: 0.18,
                  color: '#10b981',
                  secondary: '#a7f3d0',
                  flip: false,
                });
                this.damageMonster(target, effDamage, false, ang, 110, false, 'minion');
              }
            }
          } else {
            const tvx = Math.cos(ang) * effSpeed;
            const tvy = Math.sin(ang) * effSpeed;
            mn.vx += (tvx - mn.vx) * Math.min(1, 9 * dt);
            mn.vy += (tvy - mn.vy) * Math.min(1, 9 * dt);
            mn.facing = Math.cos(ang) >= 0 ? 1 : -1;
          }
        } else {
          // Follow closely behind owner when idle
          const total = Math.max(1, this.minions.length);
          const slotAngle = p.aimAngle + Math.PI + ((i - (total - 1) / 2) * 0.55);
          const followDist = 72 + (i % 2) * 24;
          const fx = p.x + Math.cos(slotAngle) * followDist;
          const fy = p.y + Math.sin(slotAngle) * followDist;
          const dx = fx - mn.x;
          const dy = fy - mn.y;
          const dp = Math.hypot(dx, dy);
          if (dp > 26) {
            const ang = Math.atan2(dy, dx);
            mn.vx += (Math.cos(ang) * effSpeed * 0.95 - mn.vx) * Math.min(1, 8 * dt);
            mn.vy += (Math.sin(ang) * effSpeed * 0.95 - mn.vy) * Math.min(1, 8 * dt);
            mn.facing = Math.cos(ang) >= 0 ? 1 : -1;
          } else {
            mn.vx *= Math.pow(0.08, dt);
            mn.vy *= Math.pow(0.08, dt);
          }
        }
      }

      mn.x += mn.vx * dt;
      mn.y += mn.vy * dt;
      mn.walkPhase += dt * (Math.hypot(mn.vx, mn.vy) > 12 ? 10 : 3.2);
      this.resolveCircleObstacles(mn);
    }
  }

  private updateGateGuards(dt: number) {
    const guardRange = 148;
    const p = this.player;
    for (const g of this.gateGuards) {
      // Stationary at guard posts & completely immortal
      g.x = g.homeX;
      g.y = g.homeY;
      g.vx = 0;
      g.vy = 0;
      g.attackCooldown = Math.max(0, g.attackCooldown - dt);
      g.attackAnimTimer = Math.max(0, g.attackAnimTimer - dt);
      g.dialogueShowTimer = Math.max(0, g.dialogueShowTimer - dt);

      // Find nearest alive monster wandering near the gate
      let nearestM: MonsterState | null = null;
      let bestDist = guardRange;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = Math.hypot(m.x - g.x, m.y - g.y);
        if (d <= bestDist + m.radius * 0.5) {
          bestDist = d;
          nearestM = m;
        }
      }

      if (nearestM) {
        const ang = Math.atan2(nearestM.y - g.y, nearestM.x - g.x);
        g.facing = Math.cos(ang) >= 0 ? 1 : -1;
        if (g.attackCooldown <= 0) {
          g.attackCooldown = 0.92;
          g.attackAnimTimer = 0.28;
          g.attackAngle = ang;
          this.slashes.push({
            x: g.x + Math.cos(ang) * 20,
            y: g.y - 18 + Math.sin(ang) * 14,
            angle: ang,
            radius: 74,
            spread: 1.65,
            life: 0.2,
            maxLife: 0.2,
            color: '#e2e8f0',
            secondary: '#38bdf8',
            flip: false,
            heavy: true,
          });
          if (Math.hypot(p.x - g.x, p.y - g.y) < 420) {
            chibiAudio.slash(0);
          }
          // Slash all monsters caught right next to the gate post & knock them back east
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - g.x, m.y - g.y) <= guardRange + m.radius * 0.6) {
              const pushA = Math.atan2(m.y - g.y, Math.max(24, m.x - g.x));
              this.damageMonster(m, 78, false, pushA, 320, false, 'minion');
            }
          }
        }
      } else {
        g.facing = 1;
        g.wasPlayerNear = false;
      }
    }
  }

  private updateCitadelResidents(dt: number) {
    const residents = this.citadelResidents;
    let anyTalking = false;

    // Update individual NPC movement & timers (no proximity-triggered player chatter)
    for (const r of residents) {
      r.dialogueShowTimer = Math.max(0, r.dialogueShowTimer - dt);
      r.interChatCooldown = Math.max(0, (r.interChatCooldown ?? 0) - dt);
      r.wasPlayerNear = false;
      if (r.dialogueShowTimer > 0) anyTalking = true;

      if (r.kind === 'patrol_soldier' && r.patrolPath && r.patrolPath.length > 0) {
        const path = r.patrolPath;
        const pIdx = (r.patrolPathIndex ?? 0) % path.length;
        const target = path[pIdx];
        const dx = target.x - r.x;
        const dy = target.y - r.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 14) {
          if (r.patrolWait <= 0) {
            r.patrolWait = 1.4 + Math.random() * 0.9;
            r.patrolPathIndex = (pIdx + 1) % path.length;
          } else {
            r.patrolWait -= dt;
            r.vx *= Math.pow(0.06, dt);
            r.vy *= Math.pow(0.06, dt);
          }
        } else if (r.patrolWait > 0) {
          r.patrolWait -= dt;
          r.vx *= Math.pow(0.06, dt);
          r.vy *= Math.pow(0.06, dt);
        } else {
          const tvx = (dx / dist) * r.speed;
          const tvy = (dy / dist) * r.speed;
          r.vx += (tvx - r.vx) * Math.min(1, 6 * dt);
          r.vy += (tvy - r.vy) * Math.min(1, 6 * dt);
          if (Math.abs(r.vx) > 4) r.facing = r.vx >= 0 ? 1 : -1;
        }
      } else if (r.patrolWait > 0) {
        r.patrolWait -= dt;
        r.vx *= Math.pow(0.06, dt);
        r.vy *= Math.pow(0.06, dt);
      } else {
        const dx = r.patrolTargetX - r.x;
        const dy = r.patrolTargetY - r.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 14) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 35 + Math.random() * Math.max(40, r.patrolRadius);
          let nx = Math.max(120, Math.min(CITADEL_W - 140, r.homeX + Math.cos(ang) * rad));
          let ny = Math.max(140, Math.min(CITADEL_H - 120, r.homeY + Math.sin(ang) * rad));
          if (Math.hypot(nx - 760, ny - 500) < 76) {
            nx = r.homeX;
            ny = r.homeY;
          }
          if (
            nx > BLACKSMITH_X - BLACKSMITH_HALF_W - 30 &&
            nx < BLACKSMITH_X + BLACKSMITH_HALF_W + 30 &&
            ny > BLACKSMITH_Y - BLACKSMITH_HALF_H - 25 &&
            ny < BLACKSMITH_Y + BLACKSMITH_HALF_H + 35
          ) {
            ny = BLACKSMITH_DOOR_Y + 42;
          }
          r.patrolTargetX = nx;
          r.patrolTargetY = ny;
          r.patrolWait = 1.4 + Math.random() * 2.1;
        } else {
          const tvx = (dx / dist) * r.speed;
          const tvy = (dy / dist) * r.speed;
          r.vx += (tvx - r.vx) * Math.min(1, 6 * dt);
          r.vy += (tvy - r.vy) * Math.min(1, 6 * dt);
          if (Math.abs(r.vx) > 4) r.facing = r.vx >= 0 ? 1 : -1;
        }
      }

      r.x += r.vx * dt;
      r.y += r.vy * dt;
      const spd = Math.hypot(r.vx, r.vy);
      r.walkPhase += dt * (spd > 8 ? 8.2 : 2.4);
      this.resolveCircleObstacles(r);
    }

    // Slow global inter-NPC chatter cycle: 12-20 seconds, max 1 pair talking at a time
    this.npcChatCooldown = Math.max(0, this.npcChatCooldown - dt);
    if (this.npcChatCooldown > 0 || anyTalking || residents.length < 2) return;

    const pairs: [WorldNpc, WorldNpc, number][] = [];
    for (let i = 0; i < residents.length; i++) {
      const a = residents[i];
      for (let j = i + 1; j < residents.length; j++) {
        const b = residents[j];
        const distBetween = Math.hypot(a.x - b.x, a.y - b.y);
        if (distBetween <= 240) {
          pairs.push([a, b, distBetween]);
        }
      }
    }

    let chosenPair: [WorldNpc, WorldNpc] | null = null;
    if (pairs.length > 0) {
      const pick = pairs[Math.floor(Math.random() * pairs.length)];
      chosenPair = [pick[0], pick[1]];
    } else {
      // Fallback: pick any 2 random residents so town remains gently alive
      const ia = Math.floor(Math.random() * residents.length);
      let ib = Math.floor(Math.random() * (residents.length - 1));
      if (ib >= ia) ib += 1;
      chosenPair = [residents[ia], residents[ib]];
    }

    const [a, b] = chosenPair;
    a.patrolWait = 4.2;
    b.patrolWait = 4.2;
    a.vx = 0;
    a.vy = 0;
    b.vx = 0;
    b.vy = 0;
    a.facing = b.x >= a.x ? 1 : -1;
    b.facing = a.x >= b.x ? 1 : -1;

    const chat = getInterNpcDialogue(a, b);
    a.dialogues = [chat.lineA];
    a.dialogueIndex = 0;
    a.dialogueShowTimer = 3.8;
    a.interChatPartnerId = b.id;

    b.dialogues = [chat.lineB];
    b.dialogueIndex = 0;
    b.dialogueShowTimer = 3.5;
    b.interChatPartnerId = a.id;

    this.npcChatCooldown = 12 + Math.random() * 8;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    this.heroCastTimer = Math.max(0, this.heroCastTimer - dt);
    this.swordSwingTimer = Math.max(0, this.swordSwingTimer - dt);

    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }

    for (const slot of this.slots) {
      if (slot && slot.cooldownLeft > 0) {
        slot.cooldownLeft = Math.max(0, slot.cooldownLeft - dt);
      }
    }
    this.bookSlotCooldowns[0] = Math.max(0, this.bookSlotCooldowns[0] - dt);
    this.bookSlotCooldowns[1] = Math.max(0, this.bookSlotCooldowns[1] - dt);

    if (this.active && !this.playerDead && this.attackingHold && p.attackCooldown <= 0) {
      this.triggerAttack();
    }

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const dashSpeed = 820;
      p.x += p.dashDirX * dashSpeed * dt;
      p.y += p.dashDirY * dashSpeed * dt;
      p.tilt = p.dashDirX * 0.28;

      if (Math.random() < 0.96) {
        this.afterimages.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          tilt: p.tilt,
          scaleX: p.squashX,
          scaleY: p.squashY,
          alpha: 0.72,
          tint: Math.random() < 0.5 ? '#fb7185' : '#a855f7',
          pose: 'run',
        });
      }
    } else if (this.active && !this.playerDead) {
      const rawInput = this.getActiveInputVec();
      const input = this.transformInputForView(rawInput.x, rawInput.y);
      if (this.viewMode === 'firstperson') {
        const turnSpeed = 2.45;
        if (this.keys.has('KeyQ')) this.fpYaw = this.normalizeAngle(this.fpYaw - turnSpeed * dt);
        if (this.keys.has('KeyE')) this.fpYaw = this.normalizeAngle(this.fpYaw + turnSpeed * dt);
        // Gentle screen-edge turning so players never get stuck without pointer lock
        if (this.pointerScreen.active && this.viewW > 320) {
          if (this.pointerScreen.x < 46) {
            this.fpYaw = this.normalizeAngle(this.fpYaw - 1.35 * dt);
          } else if (this.pointerScreen.x > this.viewW - 46) {
            this.fpYaw = this.normalizeAngle(this.fpYaw + 1.35 * dt);
          }
        }
        const targetRoll = -rawInput.x * 0.024;
        this.fpRoll += (targetRoll - this.fpRoll) * Math.min(1, 10 * dt);
      } else {
        this.fpRoll += (0 - this.fpRoll) * Math.min(1, 10 * dt);
      }

      const stats = this.getEffectiveStats();
      const moveSpeed = stats.spd;
      const targetVx = input.x * moveSpeed;
      const targetVy = input.y * moveSpeed;
      const hasInput = Math.hypot(input.x, input.y) > 0.05;
      const accel = hasInput ? 24 : 20;
      p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);
      p.vy += (targetVy - p.vy) * Math.min(1, accel * dt);

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.squashX += (1 - p.squashX) * Math.min(1, 14 * dt);
      p.squashY += (1 - p.squashY) * Math.min(1, 14 * dt);
      this.heroShear += (0 - this.heroShear) * Math.min(1, 14 * dt);

      const speed = Math.hypot(p.vx, p.vy);
      const speedNorm = Math.min(1, speed / moveSpeed);
      this.fpMoveSpeedNorm += (speedNorm - this.fpMoveSpeedNorm) * Math.min(1, 12 * dt);
      if (speed > 26) {
        this.fpBobPhase += dt * (10 + speedNorm * 4);
      }
      if (Math.abs(input.x) > 0.08) {
        p.facing = input.x > 0 ? 1 : -1;
      }
      if (speed > 26) {
        p.walkPhase += dt * (12.5 + speed * 0.015);
        p.tilt += ((p.vx / moveSpeed) * 0.18 - p.tilt) * Math.min(1, 14 * dt);
        if (Math.random() < 0.34) {
          this.particles.push({
            x: p.x + (Math.random() - 0.5) * 16,
            y: p.y + 3,
            vx: -p.vx * 0.18 + (Math.random() - 0.5) * 24,
            vy: -14 - Math.random() * 16,
            size: 2.5 + Math.random() * 2.8,
            color: Math.random() < 0.35 ? '#fb7185' : '#cbd5e1',
            alpha: 0.6,
            life: 0.3,
            maxLife: 0.3,
            shape: 'dot',
          });
        }
      } else {
        p.tilt += (0 - p.tilt) * Math.min(1, 12 * dt);
      }
    } else {
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      p.tilt *= Math.pow(0.08, dt);
      p.squashX += (1 - p.squashX) * Math.min(1, 14 * dt);
      p.squashY += (1 - p.squashY) * Math.min(1, 14 * dt);
    }

    // Hero jump arc physics (for combo finisher & skill leaps)
    if (this.heroJumpZ > 0 || this.heroJumpVz > 0) {
      this.heroJumpZ += this.heroJumpVz * dt;
      this.heroJumpVz -= 1050 * dt;
      if (this.heroJumpZ <= 0) {
        this.heroJumpZ = 0;
        this.heroJumpVz = 0;
        p.squashX = 1.24;
        p.squashY = 0.8;
        this.spawnRingParticle(p.x, p.y, 'rgba(251, 113, 133, 0.7)', 46);
      }
    }

    // Dynamic hair/cape sway shear reacting to horizontal acceleration
    const dvx = (p.vx - this.heroPrevVx) / Math.max(0.008, dt);
    this.heroPrevVx = p.vx;
    const windIdle = Math.sin(this.elapsed * 2.8) * 0.032;
    const targetShear = Math.max(-0.26, Math.min(0.26, -p.vx * 0.00048 - dvx * 0.00004 + windIdle));
    this.heroShear += (targetShear - this.heroShear) * Math.min(1, 12 * dt);

    // Subtle rising spirit wisps
    if (Math.random() < 0.12) {
      this.particles.push({
        x: p.x + (Math.random() - 0.5) * 44,
        y: p.y - Math.random() * 20,
        vx: (Math.random() - 0.5) * 14,
        vy: -32 - Math.random() * 28,
        size: 2.2 + Math.random() * 2.4,
        color: this.getActiveMainWeapon()?.accentColor || '#94a3b8',
        alpha: 0.7,
        life: 0.62,
        maxLife: 0.62,
        shape: 'diamond',
        additive: true,
      });
    }

    p.squashX += (1 - p.squashX) * Math.min(1, 15 * dt);
    p.squashY += (1 - p.squashY) * Math.min(1, 15 * dt);

    const eff = this.getEffectiveStats();
    if (this.active && !this.playerDead) {
      // Natural MP regeneration
      if (p.mp < eff.maxMp) {
        p.mp = Math.min(eff.maxMp, p.mp + (10 + eff.int * 0.12) * dt);
      }

      // Natural HP auto-recovery is COMPLETELY REMOVED outside in Graveyard.
      // Goddess Statue of Restoration (Bức tượng Nữ Thần Hồi Phục) Healing Aura at (760, 500)
      if (this.zone === 'citadel') {
        const distToGoddess = Math.hypot(p.x - 760, p.y - 500);
        if (distToGoddess <= 135) {
          const needsHp = p.hp < eff.maxHp;
          const needsMp = p.mp < eff.maxMp;

          // 2% Max HP per second
          if (needsHp) {
            p.hp = Math.min(eff.maxHp, p.hp + eff.maxHp * 0.02 * dt);
          }
          // 2% Max MP per second inside the aura
          if (needsMp) {
            p.mp = Math.min(eff.maxMp, p.mp + eff.maxMp * 0.02 * dt);
          }

          if (needsHp || needsMp) {
            this.goddessHealTickTimer -= dt;
            if (this.goddessHealTickTimer <= 0) {
              this.goddessHealTickTimer = 0.65;
              const hpHealVal = Math.max(1, Math.round(eff.maxHp * 0.02 * 0.65));
              const mpHealVal = Math.max(1, Math.round(eff.maxMp * 0.02 * 0.65));

              if (needsHp) {
                this.spawnFloatingText(p.x, p.y - 44, `+${hpHealVal} HP`, '#34d399', 16);
              } else if (needsMp) {
                this.spawnFloatingText(p.x, p.y - 44, `+${mpHealVal} MP`, '#38bdf8', 15);
              }

              chibiAudio.goddessBlessing();

              // Upward floating blessing sparkles and crosses
              for (let i = 0; i < 3; i++) {
                const ang = Math.random() * Math.PI * 2;
                const r = 8 + Math.random() * 20;
                this.particles.push({
                  x: p.x + Math.cos(ang) * r,
                  y: p.y + Math.sin(ang) * r,
                  vx: (Math.random() - 0.5) * 16,
                  vy: -28 - Math.random() * 32,
                  size: 2.4 + Math.random() * 1.6,
                  color: i % 2 === 0 ? '#34d399' : '#facc15',
                  alpha: 1,
                  life: 0.75,
                  maxLife: 0.75,
                  shape: i % 2 === 0 ? 'spark' : 'diamond',
                });
              }
            }
          }
        }
      }
    }

    this.resolveCircleObstacles(p);

    // Blacksmith Shop auto-open trigger on the crimson-gold entrance rug in the Citadel
    if (this.zone === 'citadel' && this.active && !this.playerDead && this.transitionPhase === 'none') {
      const distToShop = Math.hypot(p.x - BLACKSMITH_DOOR_X, p.y - BLACKSMITH_DOOR_Y);
      const isNear = distToShop <= BLACKSMITH_EXIT_RESET_RADIUS;
      this.nearBlacksmith = isNear;
      if (distToShop <= BLACKSMITH_TRIGGER_RADIUS && !this.blacksmithExitGuard) {
        this.blacksmithExitGuard = true;
        this.forgeOpenSeq += 1;
        this.clearKeys();
        this.player.vx = 0;
        this.player.vy = 0;
        this.emitHud();
      } else if (distToShop > BLACKSMITH_EXIT_RESET_RADIUS) {
        this.blacksmithExitGuard = false;
      }
    } else {
      this.nearBlacksmith = false;
      this.blacksmithExitGuard = false;
    }

    this.updatePointerWorld();
  }

  public markBlacksmithClosed() {
    this.blacksmithExitGuard = true;
  }

  public openBlacksmithManually() {
    this.blacksmithExitGuard = true;
    this.forgeOpenSeq += 1;
    this.clearKeys();
    this.player.vx = 0;
    this.player.vy = 0;
    this.emitHud();
  }

  private findEquipItem(uid: string, source: 'bag' | 'equip'): EquipmentItem | null {
    if (source === 'bag') {
      return this.equipBag.find((it) => it.uid === uid) ?? null;
    }
    for (const key of Object.keys(this.equippedGear) as EquipSlotKey[]) {
      const it = this.equippedGear[key];
      if (it && it.uid === uid) return it;
    }
    return null;
  }

  public craftBoneGrid(grid: (BoneMaterialType | null)[]): ForgeActionResult {
    const preview = matchBoneCraftingGrid(grid);
    if (!preview) {
      return {
        ok: false,
        kind: 'craft',
        success: false,
        message: 'Hình dáng trên bàn rèn chưa khớp công thức nào! Hãy xem Sổ Công Thức.',
      };
    }

    if (this.equipBag.length >= MAX_EQUIP_BAG) {
      return {
        ok: false,
        kind: 'craft',
        success: false,
        message: 'Balo đã đầy (20/20)! Hãy giải phóng 1 ô trống.',
      };
    }

    for (const tier of BONE_TIER_ORDER) {
      const need = preview.consumedCounts[tier];
      if (need > 0 && (this.boneMaterials[tier] ?? 0) < need) {
        return {
          ok: false,
          kind: 'craft',
          success: false,
          message: 'Không đủ nguyên liệu Xương trong Balo!',
        };
      }
    }

    for (const tier of BONE_TIER_ORDER) {
      const need = preview.consumedCounts[tier];
      if (need > 0) {
        this.boneMaterials[tier] = Math.max(0, (this.boneMaterials[tier] ?? 0) - need);
      }
    }

    chibiAudio.forgeStrike();

    const item: EquipmentItem = {
      uid: `eq_craft_${this.nextId++}_${Date.now()}`,
      slot: preview.recipe.slot,
      name: preview.name,
      rarity: preview.rarity,
      statLabel: preview.statLabel,
      icon: preview.recipe.icon,
      visualId: preview.recipe.visualId,
      primaryColor: preview.primaryColor,
      accentColor: preview.accentColor,
      boneColors: [...preview.boneColors],
      redGlow: preview.redGlow,
      bonusHp: preview.bonusHp,
      bonusMp: preview.bonusMp,
      bonusAtk: preview.bonusAtk,
      bonusInt: preview.bonusInt,
      bonusDef: preview.bonusDef,
      bonusSpd: preview.bonusSpd,
      enhanceLevel: 0,
      socketedGems: [null, null, null],
      handedness: preview.recipe.handedness,
      weaponKind: preview.recipe.weaponKind,
      bookTier: preview.recipe.weaponKind === 'spellbook' ? preview.dominantBone : undefined,
      inscribedSkills: preview.recipe.weaponKind === 'spellbook' ? [null, null] : undefined,
    };

    this.equipBag.push(item);
    chibiAudio.forgeSuccess();
    this.emitHud();
    return {
      ok: true,
      kind: 'craft',
      success: true,
      message: `Rèn thành công ${item.name}! Đã thêm vào Balo.`,
      item,
    };
  }

  public enhanceEquipmentItem(uid: string, source: 'bag' | 'equip'): ForgeActionResult {
    const item = this.findEquipItem(uid, source);
    if (!item) {
      return { ok: false, kind: 'enhance', success: false, message: 'Không tìm thấy trang bị!' };
    }
    const lvl = item.enhanceLevel ?? 0;
    if (lvl >= MAX_ENHANCE_LEVEL) {
      return { ok: false, kind: 'enhance', success: false, message: 'Trang bị đã đạt cấp tối đa (+15)!' };
    }

    const cost = getEnhanceCost(lvl);
    const res = this.forgeResources;
    if (res.gold < cost.gold) {
      return { ok: false, kind: 'enhance', success: false, message: 'Không đủ Vàng!' };
    }
    if (res.enhanceStones < cost.stones) {
      return { ok: false, kind: 'enhance', success: false, message: 'Không đủ Đá Cường Hóa!' };
    }

    res.gold -= cost.gold;
    res.enhanceStones -= cost.stones;

    const rate = getEnhanceSuccessRate(lvl);
    const success = Math.random() * 100 < rate;
    chibiAudio.forgeStrike();

    if (success) {
      item.enhanceLevel = lvl + 1;
      item.statLabel = formatItemStatLabel(item);
      chibiAudio.forgeSuccess();
      this.emitHud();
      return {
        ok: true,
        kind: 'enhance',
        success: true,
        message: `Cường hóa thành công! ${item.name} đã lên +${item.enhanceLevel}.`,
        item: { ...item },
      };
    } else {
      if (lvl >= 6) {
        item.enhanceLevel = lvl - 1;
        item.statLabel = formatItemStatLabel(item);
      }
      chibiAudio.forgeFail();
      this.emitHud();
      return {
        ok: true,
        kind: 'enhance',
        success: false,
        message:
          lvl >= 6
            ? `Cường hóa thất bại! ${item.name} bị giảm về +${item.enhanceLevel}.`
            : `Cường hóa thất bại! Cấp độ ${item.name} được giữ nguyên.`,
        item: { ...item },
      };
    }
  }

  public socketGemIntoItem(
    uid: string,
    source: 'bag' | 'equip',
    socketIndex: number,
    gemType: GemType
  ): ForgeActionResult {
    const item = this.findEquipItem(uid, source);
    if (!item) {
      return { ok: false, kind: 'socket', success: false, message: 'Không tìm thấy trang bị!' };
    }
    if (socketIndex < 0 || socketIndex > 2) {
      return { ok: false, kind: 'socket', success: false, message: 'Lỗ khảm không hợp lệ!' };
    }
    const res = this.forgeResources;
    if ((res.gems[gemType] ?? 0) <= 0) {
      return { ok: false, kind: 'socket', success: false, message: 'Bạn không đủ viên đá quý này!' };
    }

    const sockets = getItemSocketSlots(item);
    const previous = sockets[socketIndex];
    if (previous) {
      res.gems[previous] += 1;
    }
    res.gems[gemType] -= 1;
    sockets[socketIndex] = gemType;
    item.socketedGems = sockets;
    item.statLabel = formatItemStatLabel(item);

    chibiAudio.gemSocket();
    this.emitHud();
    return {
      ok: true,
      kind: 'socket',
      success: true,
      message: `Đã khảm ${GEM_DEFS[gemType].name} vào ô #${socketIndex + 1} của ${item.name}!`,
      item: { ...item },
    };
  }

  public unsocketGemFromItem(
    uid: string,
    source: 'bag' | 'equip',
    socketIndex: number
  ): ForgeActionResult {
    const item = this.findEquipItem(uid, source);
    if (!item) {
      return { ok: false, kind: 'unsocket', success: false, message: 'Không tìm thấy trang bị!' };
    }
    const sockets = getItemSocketSlots(item);
    const existing = sockets[socketIndex];
    if (!existing) {
      return { ok: false, kind: 'unsocket', success: false, message: 'Lỗ khảm đang trống!' };
    }
    sockets[socketIndex] = null;
    item.socketedGems = sockets;
    this.forgeResources.gems[existing] += 1;
    item.statLabel = formatItemStatLabel(item);

    chibiAudio.equipItem();
    this.emitHud();
    return {
      ok: true,
      kind: 'unsocket',
      success: true,
      message: `Đã gỡ ${GEM_DEFS[existing].name} về lại túi đá quý.`,
      item: { ...item },
    };
  }

  public addTestForgeResource(kind: 'gold' | 'stones') {
    if (kind === 'gold') {
      this.forgeResources.gold += 100_000;
    } else {
      this.forgeResources.enhanceStones += 20;
    }
    chibiAudio.skillPickup(false);
    this.emitHud();
  }

  private updateCapeRibbons(dt: number) {
    const p = this.player;
    const speed = Math.hypot(p.vx, p.vy);
    const bobY =
      (speed > 26 ? Math.abs(Math.sin(p.walkPhase)) * -9 : Math.sin(this.elapsed * 3.2) * 2.5) -
      this.heroJumpZ;

    const updateChain = (chain: RibbonNode[], offX: number, offY: number, waveSign: number) => {
      chain[0].x = p.x + offX * p.facing;
      chain[0].y = p.y + bobY + offY;
      for (let i = 1; i < chain.length; i++) {
        const prev = chain[i - 1];
        const cur = chain[i];
        cur.x += (-p.facing * 28 - p.vx * 0.25 + Math.sin(this.elapsed * 9 + i * 0.8 + waveSign) * 22) * dt;
        cur.y += (26 + Math.cos(this.elapsed * 7 + i * 0.9) * 14) * dt;

        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const dist = Math.hypot(dx, dy) || 1;
        const segLen = 9.5;
        if (dist > segLen) {
          cur.x = prev.x + (dx / dist) * segLen;
          cur.y = prev.y + (dy / dist) * segLen;
        }
      }
    };

    updateChain(this.capeRibbonLeft, -10, -40, 0);
    updateChain(this.capeRibbonRight, -4, -33, 1.8);
  }

  private applyPlayerDamage(rawDmg: number, pushX: number, pushY: number) {
    const p = this.player;
    if (this.playerDead || p.invulnTimer > 0) return;
    const stats = this.getEffectiveStats();
    const reduced = Math.max(1, Math.round(rawDmg * (100 / (100 + stats.def * 0.6))));
    p.hp = Math.max(0, p.hp - reduced);
    p.hitFlash = 0.22;
    p.invulnTimer = 0.5;
    p.vx += pushX;
    p.vy += pushY;
    this.shakeMag = Math.max(this.shakeMag, 7.2);
    chibiAudio.playerHurt();
    this.spawnFloatingText(p.x, p.y - 68, `-${reduced}`, '#fda4af', 17);
    if (p.hp <= 0) {
      this.playerDead = true;
    }
  }

  private updateMonsters(dt: number) {
    const p = this.player;
    const auraActive = this.boneAuraActiveTimer > 0;
    const auraSpeedBonus = auraActive ? 1.3 : 1.0;
    const auraAtkSpdFactor = auraActive ? 0.9 : 1.0;
    const auraDmgMult = auraActive ? 1.1 : 1.0;

    for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
      const m = this.monsters[mi];
      if (!m.alive) {
        if (m.isBossSummon || m.tier === 'sub_boss' || m.tier === 'boss') {
          this.monsters.splice(mi, 1);
          continue;
        }
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          const def = MONSTER_SPAWNS.find((d) => d.id === m.id);
          if (def) {
            Object.assign(m, this.spawnMonster(def));
            this.areas.push({
              id: this.nextId++,
              kind: 'respawn',
              x: m.x,
              y: m.y,
              radius: 48,
              damage: 0,
              life: 0.5,
              maxLife: 0.5,
              delay: 0,
              triggered: true,
              color: m.tint,
              tickTimer: 0,
            });
          }
        }
        continue;
      }

      m.hitFlash = Math.max(0, m.hitFlash - dt);
      m.slowTimer = Math.max(0, m.slowTimer - dt);
      m.chilledTimer = Math.max(0, m.chilledTimer - dt);
      m.necroCursedTimer = Math.max(0, m.necroCursedTimer - dt);
      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      m.attackAnimTimer = Math.max(0, m.attackAnimTimer - dt);

      const speedMult = (m.slowTimer > 0 ? 0.45 : m.chilledTimer > 0 ? 0.7 : 1) * auraSpeedBonus;
      const effectiveAtk = Math.round(m.damage * auraDmgMult);
      const aggroRange = this.active && !this.playerDead ? 280 : 0;

      // Sub-Boss (Boss Vàng) Skills: (1) Tụ Khí Hồi Phục, (2) Đại Kiếm Xoay (1.3s red line warning)
      if (this.active && !this.playerDead && m.tier === 'sub_boss') {
        if (m.aiState !== 'channel_heal') {
          m.healCycleTimer -= dt;
          if (m.healCycleTimer <= 0) {
            m.healCycleTimer = 14.0;
            m.aiState = 'channel_heal';
            m.stateTimer = 1.0;
            m.vx = 0;
            m.vy = 0;
            chibiAudio.enemySkill();
            this.spawnFloatingText(m.x, m.y - 180, 'Tụ Khí!', '#fde047', 16);
          }
        }

        const pdxSub = p.x - m.x;
        const pdySub = p.y - m.y;
        const pdistSub = Math.hypot(pdxSub, pdySub);
        m.spinSwordTimer -= dt;
        if (m.spinSwordTimer <= 0 && m.aiState !== 'channel_heal' && pdistSub <= 620) {
          m.spinSwordTimer = 16.0;
          const ang = Math.atan2(pdySub, pdxSub);
          const spinDmg = Math.round(effectiveAtk * 1.5);
          chibiAudio.enemySkill();
          this.spawnFloatingText(m.x, m.y - 196, 'Đại Kiếm Xoay!', '#facc15', 18);
          this.bossTelegraphs.push({
            id: this.nextId++,
            kind: 'line',
            x: m.x,
            y: m.y,
            angle: ang,
            radius: 0,
            length: 1080,
            width: 112,
            elapsed: 0,
            duration: 1.3,
            color: '#ef4444',
            damage: spinDmg,
            payload: 'spin_sword',
          });
        }
      }

      // Boss Đỏ Skills: (1) Ma xương vô hạn, (2) Aura xương, (3) Mưa Huyết Xương (1.35s red circle warnings)
      if (this.active && !this.playerDead && m.tier === 'boss') {
        const pdistBoss = Math.hypot(p.x - m.x, p.y - m.y);
        m.summonSwarmTimer -= dt;
        if (m.summonSwarmTimer <= 0 && pdistBoss <= 680) {
          m.summonSwarmTimer = 38.0;
          chibiAudio.bossSpawn();
          this.spawnFloatingText(m.x, m.y - 236, 'Ma Xương Vô Hạn! (+5)', '#ef4444', 18);
          this.spawnRingParticle(m.x, m.y, '#ef4444', 180);
          for (let s = 0; s < 5; s++) {
            const ang = (s / 5) * Math.PI * 2 + Math.random() * 0.4;
            const sx = this.clampWorldX(m.x + Math.cos(ang) * 145);
            const sy = this.clampWorldY(m.y + Math.sin(ang) * 145);
            const summon = this.spawnMonster(
              {
                id: 10000 + this.nextId++,
                name: 'Bộ Xương Trắng',
                tier: 'normal',
                kind: 'raider',
                x: sx,
                y: sy,
                maxHp: 100,
                speed: 78,
                damage: 15,
                radius: 17,
                scale: 0.88,
                tint: 'rgba(226, 232, 240, 0.55)',
              },
              true
            );
            this.monsters.push(summon);
            this.spawnRingParticle(sx, sy, '#ef4444', 52);
          }
        }

        m.boneAuraCastTimer -= dt;
        if (m.boneAuraCastTimer <= 0 && pdistBoss <= 680) {
          m.boneAuraCastTimer = 50.0;
          this.boneAuraActiveTimer = 18.0;
          chibiAudio.enemySkill();
          this.spawnFloatingText(m.x, m.y - 252, 'AURA HUYẾT XƯƠNG!', '#f87171', 18);
          this.spawnRingParticle(m.x, m.y, '#ef4444', 240);
          this.areas.push({
            id: this.nextId++,
            kind: 'bone_aura_pulse',
            x: m.x,
            y: m.y,
            radius: 440,
            damage: 0,
            life: 1.05,
            maxLife: 1.05,
            delay: 0,
            triggered: true,
            color: '#ef4444',
            tickTimer: 0,
          });
        }

        m.boneVolleyTimer -= dt;
        if (m.boneVolleyTimer <= 0 && pdistBoss <= 720) {
          m.boneVolleyTimer = 9.0;
          const rainDmg = Math.round(effectiveAtk * 0.65);
          chibiAudio.enemySkill();
          this.spawnFloatingText(m.x, m.y - 224, 'Gai Huyết Xương!', '#ef4444', 18);
          // Spinning crimson sword burst around Boss Đỏ when unleashing Gai Huyết Xương
          for (let si = 0; si < 3; si++) {
            this.slashes.push({
              x: m.x,
              y: m.y - 30,
              angle: (si / 3) * Math.PI * 2,
              radius: 175,
              spread: 2.1,
              life: 0.34,
              maxLife: 0.34,
              color: '#ef4444',
              secondary: '#fef08a',
              flip: si % 2 === 1,
              heavy: true,
            });
          }
          // 12 red warning circles targeting the player's vicinity
          for (let ri = 0; ri < 12; ri++) {
            let tx = p.x;
            let ty = p.y;
            if (ri === 0) {
              tx = p.x;
              ty = p.y;
            } else if (ri <= 4) {
              const ang = ((ri - 1) / 4) * Math.PI * 2 + Math.random() * 0.45;
              const dist = 105 + Math.random() * 50;
              tx = p.x + Math.cos(ang) * dist;
              ty = p.y + Math.sin(ang) * dist;
            } else {
              const ang = ((ri - 5) / 7) * Math.PI * 2 + Math.random() * 0.4;
              const dist = 185 + Math.random() * 115;
              tx = p.x + Math.cos(ang) * dist;
              ty = p.y + Math.sin(ang) * dist;
            }
            this.bossTelegraphs.push({
              id: this.nextId++,
              kind: 'circle',
              x: this.clampWorldX(tx),
              y: this.clampWorldY(ty),
              angle: 0,
              radius: 82,
              length: 0,
              width: 0,
              elapsed: 0,
              duration: 1.35,
              color: '#ef4444',
              damage: rainDmg,
              payload: 'blood_bone_drop',
            });
          }
        }
      }

      // Pick best target among active clones (taunt priority), minions, and player
      let targetX = p.x;
      let targetY = p.y;
      let targetRadius = p.radius;
      let distToTarget = Math.hypot(p.x - m.x, p.y - m.y);
      if (this.active) {
        let bestCloneScore = Infinity;
        for (const c of this.clones) {
          if (c.hp <= 0) continue;
          const dc = Math.hypot(c.x - m.x, c.y - m.y);
          if (dc <= 280 && dc < bestCloneScore) {
            bestCloneScore = dc;
            targetX = c.x;
            targetY = c.y;
            targetRadius = c.radius;
            distToTarget = dc;
          }
        }
        if (bestCloneScore === Infinity) {
          for (const mn of this.minions) {
            if (mn.hp <= 0) continue;
            const dm = Math.hypot(mn.x - m.x, mn.y - m.y);
            if (dm < distToTarget && dm <= 240) {
              targetX = mn.x;
              targetY = mn.y;
              targetRadius = mn.radius;
              distToTarget = dm;
            }
          }
        }
      }

      if (m.aiState === 'channel_heal') {
        m.stateTimer -= dt;
        m.vx = 0;
        m.vy = 0;
        if (Math.random() < 0.45) {
          this.particles.push({
            x: m.x + (Math.random() - 0.5) * 44,
            y: m.y - Math.random() * 20,
            vx: 0,
            vy: -42,
            size: 3.5,
            color: '#d8b4fe',
            alpha: 0.85,
            life: 0.45,
            maxLife: 0.45,
            shape: 'diamond',
            additive: true,
          });
        }
        if (m.stateTimer <= 0) {
          const healAmt = Math.max(1, Math.round(m.maxHp * 0.05));
          m.hp = Math.min(m.maxHp, m.hp + healAmt);
          this.spawnFloatingText(m.x, m.y - 78, `+${healAmt} HP`, '#d8b4fe', 16);
          this.spawnRingParticle(m.x, m.y, '#c084fc', 64);
          m.aiState = 'chase';
        }
      } else if (m.aiState === 'windup') {
        m.stateTimer -= dt;
        m.vx *= Math.pow(0.02, dt);
        m.vy *= Math.pow(0.02, dt);
        if (m.stateTimer <= 0) {
          m.attackAnimTimer = 0.28;
          m.vx += Math.cos(m.attackAngle) * (m.tier === 'boss' || m.tier === 'sub_boss' ? 190 : 150);
          m.vy += Math.sin(m.attackAngle) * (m.tier === 'boss' || m.tier === 'sub_boss' ? 190 : 150);
          this.slashes.push({
            x: m.x,
            y: m.y - 6,
            angle: m.attackAngle,
            radius: m.attackRange,
            spread: m.tier === 'boss' || m.tier === 'sub_boss' ? 1.85 : 1.4,
            life: 0.22,
            maxLife: 0.22,
            color: m.tier === 'boss' ? '#ef4444' : m.tier === 'sub_boss' ? '#facc15' : '#ef4444',
            secondary: '#fee2e2',
            flip: false,
          });

          if (!this.playerDead && p.invulnTimer <= 0) {
            const pdx = p.x - m.x;
            const pdy = p.y - m.y;
            const pdist = Math.hypot(pdx, pdy);
            const angDiff = Math.abs(this.normalizeAngle(Math.atan2(pdy, pdx) - m.attackAngle));
            if (pdist <= m.attackRange + p.radius * 0.65 && angDiff <= 0.92) {
              const pushA = Math.atan2(pdy, pdx);
              this.applyPlayerDamage(effectiveAtk, Math.cos(pushA) * 240, Math.sin(pushA) * 240);
            }
          }

          // Check hits on active clones
          for (const c of this.clones) {
            if (c.hp <= 0) continue;
            const cdx = c.x - m.x;
            const cdy = c.y - m.y;
            const cdist = Math.hypot(cdx, cdy);
            const angDiff = Math.abs(this.normalizeAngle(Math.atan2(cdy, cdx) - m.attackAngle));
            if (cdist <= m.attackRange + c.radius * 0.8 && angDiff <= 1.05) {
              c.hp = Math.max(0, c.hp - effectiveAtk);
              c.hitFlash = 0.2;
              c.squashX = 1.24;
              c.squashY = 0.82;
              const pushA = Math.atan2(cdy, cdx);
              c.vx += Math.cos(pushA) * 180;
              c.vy += Math.sin(pushA) * 180;
              this.spawnFloatingText(c.x, c.y - 64, `-${effectiveAtk}`, '#a5b4fc', 15);
            }
          }

          // Check hits on summoned minions
          for (const mn of this.minions) {
            if (mn.hp <= 0) continue;
            const mdx = mn.x - m.x;
            const mdy = mn.y - m.y;
            const mdist = Math.hypot(mdx, mdy);
            const angDiff = Math.abs(this.normalizeAngle(Math.atan2(mdy, mdx) - m.attackAngle));
            if (mdist <= m.attackRange + mn.radius * 0.8 && angDiff <= 1.05) {
              mn.hp = Math.max(0, mn.hp - effectiveAtk);
              mn.hitFlash = 0.18;
              const pushA = Math.atan2(mdy, mdx);
              mn.vx += Math.cos(pushA) * 140;
              mn.vy += Math.sin(pushA) * 140;
              this.spawnFloatingText(mn.x, mn.y - 52, `-${effectiveAtk}`, '#6ee7b7', 14);
            }
          }

          m.aiState = 'recover';
          m.stateTimer = 0.4;
          const baseCd = m.tier === 'boss' ? 2.0 : m.tier === 'sub_boss' ? 1.8 : 1.4;
          m.attackCooldown = baseCd * auraAtkSpdFactor;
        }
      } else if (m.aiState === 'recover') {
        m.stateTimer -= dt;
        m.vx *= Math.pow(0.05, dt);
        m.vy *= Math.pow(0.05, dt);
        if (m.stateTimer <= 0) m.aiState = 'patrol';
      } else if (m.aiState === 'chase') {
        const homeDist = Math.hypot(m.x - m.homeX, m.y - m.homeY);
        const maxChaseDist = m.tier === 'boss' || m.tier === 'sub_boss' ? 760 : 420;
        if (!this.active || this.playerDead || distToTarget > maxChaseDist || homeDist > maxChaseDist) {
          m.aiState = 'patrol';
        } else if (distToTarget <= m.attackRange + targetRadius * 0.35 - 8 && m.attackCooldown <= 0) {
          m.aiState = 'windup';
          // Boss attacks telegraph for a clear 1.2s so players can dodge!
          m.stateTimer = m.tier === 'boss' || m.tier === 'sub_boss' ? 1.2 : 0.48 * auraAtkSpdFactor;
          m.attackAngle = Math.atan2(targetY - m.y, targetX - m.x);
          m.facing = Math.cos(m.attackAngle) >= 0 ? 1 : -1;
        } else {
          const ang = Math.atan2(targetY - m.y, targetX - m.x);
          const tvx = Math.cos(ang) * m.speed * 1.15 * speedMult;
          const tvy = Math.sin(ang) * m.speed * 1.15 * speedMult;
          m.vx += (tvx - m.vx) * Math.min(1, 8 * dt);
          m.vy += (tvy - m.vy) * Math.min(1, 8 * dt);
          m.facing = Math.cos(ang) >= 0 ? 1 : -1;
        }
      } else {
        if (distToTarget < aggroRange) {
          m.aiState = 'chase';
        } else if (m.patrolWait > 0) {
          m.patrolWait -= dt;
          m.vx *= Math.pow(0.08, dt);
          m.vy *= Math.pow(0.08, dt);
        } else {
          const dx = m.patrolTargetX - m.x;
          const dy = m.patrolTargetY - m.y;
          const d = Math.hypot(dx, dy);
          if (d < 16) {
            const nextAngle = Math.random() * Math.PI * 2;
            const nextDist = 48 + Math.random() * 78;
            m.patrolTargetX = this.clampWorldX(m.homeX + Math.cos(nextAngle) * nextDist);
            m.patrolTargetY = this.clampWorldY(m.homeY + Math.sin(nextAngle) * nextDist);
            m.patrolWait = 0.7 + Math.random() * 1.4;
          } else {
            const tvx = (dx / d) * m.speed * 0.65 * speedMult;
            const tvy = (dy / d) * m.speed * 0.65 * speedMult;
            m.vx += (tvx - m.vx) * Math.min(1, 6 * dt);
            m.vy += (tvy - m.vy) * Math.min(1, 6 * dt);
            m.facing = dx >= 0 ? 1 : -1;
          }
        }
      }

      for (const other of this.monsters) {
        if (other.id === m.id || !other.alive) continue;
        const sdx = m.x - other.x;
        const sdy = m.y - other.y;
        const sdist = Math.hypot(sdx, sdy);
        const minSep = m.radius + other.radius + 14;
        if (sdist < minSep && sdist > 0.01) {
          const push = (minSep - sdist) * 3.5;
          m.vx += (sdx / sdist) * push * dt;
          m.vy += (sdy / sdist) * push * dt;
        }
      }

      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.walkPhase += dt * (Math.hypot(m.vx, m.vy) > 12 ? 9.5 : 3.2);
      this.resolveCircleObstacles(m);
    }
  }

  private updateBossTelegraphs(dt: number) {
    const p = this.player;
    for (let i = this.bossTelegraphs.length - 1; i >= 0; i--) {
      const t = this.bossTelegraphs[i];
      t.elapsed += dt;
      if (t.elapsed < t.duration) continue;

      if (t.payload === 'spin_sword') {
        this.shakeMag = Math.max(this.shakeMag, 8);
        this.projectiles.push({
          id: this.nextId++,
          x: t.x + Math.cos(t.angle) * 44,
          y: t.y - 16 + Math.sin(t.angle) * 44,
          vx: Math.cos(t.angle) * 460,
          vy: Math.sin(t.angle) * 460,
          angle: t.angle,
          spinAngle: 0,
          radius: 62, // Massive golden spinning greatsword matching x3 boss
          damage: t.damage,
          color: '#facc15',
          glow: '#fef08a',
          life: 4.5,
          maxLife: 4.5,
          pierce: true,
          homing: false,
          isEnemy: true,
          kind: 'enemy_spin_sword',
          hitIds: new Set<number>(),
          trail: [],
        });
      } else if (t.payload === 'blood_bone_drop') {
        this.shakeMag = Math.max(this.shakeMag, 9);
        this.spawnRingParticle(t.x, t.y, '#ef4444', t.radius * 1.25);
        this.spawnSparks(t.x, t.y - 12, '#fca5a5', 16, 260);
        this.areas.push({
          id: this.nextId++,
          kind: 'blood_rain_burst',
          x: t.x,
          y: t.y,
          radius: t.radius,
          damage: 0,
          life: 0.72,
          maxLife: 0.72,
          delay: 0,
          triggered: true,
          color: '#ef4444',
          tickTimer: 0,
          seed: Math.random() * 100,
        });
        this.decals.push({
          x: t.x,
          y: t.y,
          radius: t.radius * 0.85,
          kind: 'crater',
          color: '#ef4444',
          life: 2.2,
          maxLife: 2.2,
          angle: Math.random() * Math.PI,
        });
        this.slashes.push({
          x: t.x,
          y: t.y - 10,
          angle: Math.random() * Math.PI * 2,
          radius: t.radius * 0.92,
          spread: 2.4,
          life: 0.24,
          maxLife: 0.24,
          color: '#ef4444',
          secondary: '#fecaca',
          flip: false,
          heavy: true,
        });
        if (!this.playerDead && p.invulnTimer <= 0) {
          const d = Math.hypot(p.x - t.x, p.y - t.y);
          if (d <= t.radius + p.radius * 0.5) {
            const pushA = Math.atan2(p.y - t.y, p.x - t.x);
            this.applyPlayerDamage(t.damage, Math.cos(pushA) * 200, Math.sin(pushA) * 200);
          }
        }
        for (const c of this.clones) {
          if (c.hp > 0 && Math.hypot(c.x - t.x, c.y - t.y) <= t.radius + c.radius * 0.6) {
            c.hp = Math.max(0, c.hp - t.damage);
            c.hitFlash = 0.2;
          }
        }
        for (const mn of this.minions) {
          if (mn.hp > 0 && Math.hypot(mn.x - t.x, mn.y - t.y) <= t.radius + mn.radius * 0.6) {
            mn.hp = Math.max(0, mn.hp - t.damage);
            mn.hitFlash = 0.18;
          }
        }
      }

      this.bossTelegraphs.splice(i, 1);
    }
  }

  private drawBossTelegraphs(ctx: CanvasRenderingContext2D) {
    for (const t of this.bossTelegraphs) {
      const prog = Math.min(1, t.elapsed / Math.max(0.05, t.duration));
      ctx.save();
      if (t.kind === 'circle') {
        // Outer crisp bright-red warning ring
        ctx.fillStyle = `rgba(220, 38, 38, ${0.18 + prog * 0.22})`;
        ctx.strokeStyle = '#ff2a4b';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crosshair lines & dashed warning circle
        ctx.strokeStyle = 'rgba(254, 202, 202, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(t.x - t.radius * 0.65, t.y);
        ctx.lineTo(t.x + t.radius * 0.65, t.y);
        ctx.moveTo(t.x, t.y - t.radius * 0.65);
        ctx.lineTo(t.x, t.y + t.radius * 0.65);
        ctx.stroke();

        // Filling inner warning disk showing exact detonation timing
        ctx.fillStyle = 'rgba(239, 68, 68, 0.46)';
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius * prog, 0, Math.PI * 2);
        ctx.fill();

        // Falling crimson blood-bone spears hurtling down during final 0.55s
        if (t.payload === 'blood_bone_drop' && prog > 0.45) {
          const dropProg = (prog - 0.45) / 0.55;
          const offsets: [number, number][] = [
            [0, 0],
            [-28, -14],
            [26, 16],
          ];
          for (let bi = 0; bi < offsets.length; bi++) {
            const [ox, oy] = offsets[bi];
            const startY = t.y + oy - 360 * (1 - dropProg);
            const startX = t.x + ox + 110 * (1 - dropProg);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const streak = ctx.createLinearGradient(startX, startY, startX + 34, startY - 108);
            streak.addColorStop(0, 'rgba(254, 226, 226, 0.95)');
            streak.addColorStop(0.4, 'rgba(239, 68, 68, 0.85)');
            streak.addColorStop(1, 'rgba(185, 28, 28, 0)');
            ctx.strokeStyle = streak;
            ctx.lineWidth = bi === 0 ? 11 : 7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(startX + 34, startY - 108);
            ctx.stroke();

            ctx.fillStyle = '#fecaca';
            ctx.beginPath();
            ctx.arc(startX, startY, bi === 0 ? 6 : 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      } else if (t.kind === 'line') {
        ctx.translate(t.x, t.y);
        ctx.rotate(t.angle);
        ctx.fillStyle = `rgba(220, 38, 38, ${0.18 + prog * 0.2})`;
        ctx.strokeStyle = '#ff2a4b';
        ctx.lineWidth = 3.4;
        ctx.fillRect(0, -t.width / 2, t.length, t.width);
        ctx.strokeRect(0, -t.width / 2, t.length, t.width);

        // Progress fill sweeping along line warning
        ctx.fillStyle = 'rgba(239, 68, 68, 0.48)';
        ctx.fillRect(0, -t.width / 2, t.length * prog, t.width);
      }
      ctx.restore();
    }
  }

  private updateDrops(dt: number) {
    const p = this.player;
    if (this.fullBagWarnTimer > 0) {
      this.fullBagWarnTimer = Math.max(0, this.fullBagWarnTimer - dt);
    }
    const pickupRadius = p.radius + 16;

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      d.life -= dt;

      // Touch-only pickup: no magnetic pull from afar
      if (this.active && !this.playerDead && d.age > 0.22) {
        const dx = p.x - d.x;
        const dy = p.y - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= pickupRadius) {
          const picked = this.pickupSkillOrb(d);
          if (picked) {
            this.drops.splice(i, 1);
            continue;
          }
        }
      }

      if (d.life <= 0) {
        this.drops.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.spinAngle !== undefined) {
        pr.spinAngle += dt * (pr.kind === 'enemy_spin_sword' || pr.kind === 'ally_spin_sword' ? 16 : 12);
      }
      pr.trail.push({ x: pr.x, y: pr.y });
      if (pr.trail.length > (pr.kind === 'wave' || pr.kind === 'enemy_spin_sword' || pr.kind === 'ally_spin_sword' ? 9 : 14)) {
        pr.trail.shift();
      }

      if (pr.homing && !pr.isEnemy) {
        let nearest: MonsterState | null = null;
        let bestD = 360;
        for (const m of this.monsters) {
          if (!m.alive || pr.hitIds.has(m.id)) continue;
          const d = Math.hypot(m.x - pr.x, m.y - pr.y);
          if (d < bestD) {
            bestD = d;
            nearest = m;
          }
        }
        if (nearest) {
          const desired = Math.atan2(nearest.y - pr.y, nearest.x - pr.x);
          const diff = this.normalizeAngle(desired - pr.angle);
          pr.angle += diff * Math.min(1, 10.5 * dt);
          const spd = Math.hypot(pr.vx, pr.vy);
          pr.vx = Math.cos(pr.angle) * spd;
          pr.vy = Math.sin(pr.angle) * spd;
        }
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      let removed = false;
      if (pr.isEnemy) {
        const p = this.player;
        if (!this.playerDead && !pr.hitIds.has(-1)) {
          const dp = Math.hypot(p.x - pr.x, p.y - pr.y);
          if (dp <= pr.radius + p.radius) {
            pr.hitIds.add(-1);
            this.applyPlayerDamage(pr.damage, Math.cos(pr.angle) * 190, Math.sin(pr.angle) * 190);
            if (!pr.pierce) {
              this.projectiles.splice(i, 1);
              removed = true;
            }
          }
        }
        if (!removed) {
          for (const c of this.clones) {
            if (c.hp <= 0 || pr.hitIds.has(c.id)) continue;
            if (Math.hypot(c.x - pr.x, c.y - pr.y) <= pr.radius + c.radius) {
              pr.hitIds.add(c.id);
              c.hp = Math.max(0, c.hp - pr.damage);
              c.hitFlash = 0.2;
              this.spawnFloatingText(c.x, c.y - 62, `-${pr.damage}`, '#a5b4fc', 15);
              if (!pr.pierce) {
                this.projectiles.splice(i, 1);
                removed = true;
                break;
              }
            }
          }
        }
        if (!removed) {
          for (const mn of this.minions) {
            if (mn.hp <= 0 || pr.hitIds.has(mn.id)) continue;
            if (Math.hypot(mn.x - pr.x, mn.y - pr.y) <= pr.radius + mn.radius) {
              pr.hitIds.add(mn.id);
              mn.hp = Math.max(0, mn.hp - pr.damage);
              mn.hitFlash = 0.18;
              this.spawnFloatingText(mn.x, mn.y - 52, `-${pr.damage}`, '#6ee7b7', 14);
              if (!pr.pierce) {
                this.projectiles.splice(i, 1);
                removed = true;
                break;
              }
            }
          }
        }
      } else {
        for (const m of this.monsters) {
          if (!m.alive || pr.hitIds.has(m.id)) continue;
          const d = Math.hypot(m.x - pr.x, m.y - pr.y);
          if (d <= pr.radius + m.radius) {
            pr.hitIds.add(m.id);
            this.damageMonster(
              m,
              pr.damage,
              pr.kind === 'wave' || pr.kind === 'ally_spin_sword',
              pr.angle,
              165,
              !pr.isAlly,
              pr.isAlly ? 'minion' : 'player'
            );
            if (pr.kind === 'dagger') {
              this.spawnRingParticle(pr.x, pr.y, '#fb7185', 38);
            }
            if (!pr.pierce) {
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          }
        }
      }

      if (
        !removed &&
        (pr.life <= 0 || pr.x < 10 || pr.x > WORLD_W - 10 || pr.y < 10 || pr.y > WORLD_H - 10)
      ) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateAreas(dt: number) {
    for (let i = this.areas.length - 1; i >= 0; i--) {
      const a = this.areas[i];
      if (a.delay > 0) {
        a.delay -= dt;
        if (a.delay <= 0 && !a.triggered) {
          a.triggered = true;
          this.shakeMag = Math.max(this.shakeMag, a.kind === 'meteor' ? 6.5 : 4.2);
          this.screenFlash = Math.max(this.screenFlash, a.kind === 'meteor' ? 0.12 : 0.08);
          this.screenFlashColor = a.kind === 'meteor' ? '#fb923c' : '#fef08a';

          if (a.kind === 'meteor') {
            this.decals.push({
              x: a.x,
              y: a.y,
              radius: a.radius * 0.82,
              kind: 'crater',
              color: '#f97316',
              life: 2.2,
              maxLife: 2.2,
              angle: Math.random() * Math.PI,
            });
          } else if (a.kind === 'thunder') {
            this.decals.push({
              x: a.x,
              y: a.y,
              radius: a.radius * 0.65,
              kind: 'scorch',
              color: '#facc15',
              life: 1.6,
              maxLife: 1.6,
              angle: Math.random() * Math.PI,
            });
          }

          for (const m of this.monsters) {
            if (!m.alive) continue;
            const d = Math.hypot(m.x - a.x, m.y - a.y);
            if (d <= a.radius + m.radius) {
              const ang = Math.atan2(m.y - a.y, m.x - a.x);
              this.damageMonster(m, a.damage, true, ang, a.kind === 'meteor' ? 310 : 185, true);
            }
          }
        }
        continue;
      }

      a.life -= dt;
      if (a.kind === 'vortex') {
        a.tickTimer -= dt;
        for (const m of this.monsters) {
          if (!m.alive) continue;
          const dx = a.x - m.x;
          const dy = a.y - m.y;
          const d = Math.hypot(dx, dy);
          if (d < a.radius + 55 && d > 12) {
            m.x += (dx / d) * 130 * dt;
            m.y += (dy / d) * 130 * dt;
          }
        }
        if (a.tickTimer <= 0) {
          a.tickTimer = 0.32;
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - a.x, m.y - a.y) <= a.radius + m.radius * 0.5) {
              this.damageMonster(m, a.damage, false, Math.atan2(m.y - a.y, m.x - a.x), 30, true);
            }
          }
        }
      }

      if (a.kind === 'cold_wind') {
        a.tickTimer -= dt;
        const ang = a.angle ?? 0;
        const len = a.length ?? 290;
        const halfW = (a.width ?? 116) * 0.5;
        for (const m of this.monsters) {
          if (!m.alive) continue;
          if (this.isPointInWindRect(m.x, m.y, a.x, a.y, ang, len, halfW + m.radius * 0.55)) {
            m.chilledTimer = Math.max(m.chilledTimer, 0.85);
          }
        }
        // Ambient rushing frost gusts along the wind corridor
        if (Math.random() < 0.65) {
          const along = Math.random() * len * 0.88;
          const across = (Math.random() - 0.5) * halfW * 1.7;
          const px = a.x + Math.cos(ang) * along - Math.sin(ang) * across;
          const py = a.y + Math.sin(ang) * along + Math.cos(ang) * across;
          this.particles.push({
            x: px,
            y: py - 10,
            vx: Math.cos(ang) * (160 + Math.random() * 90),
            vy: Math.sin(ang) * (160 + Math.random() * 90) - 8,
            size: 2.5 + Math.random() * 3,
            color: Math.random() < 0.5 ? '#cffafe' : '#22d3ee',
            alpha: 0.85,
            life: 0.36,
            maxLife: 0.36,
            shape: 'diamond',
            additive: true,
          });
        }
        // 5% maxHP damage every 1 second + INT cold power bonus
        if (a.tickTimer <= 0) {
          a.tickTimer = 1.0;
          const intColdBonus = Math.max(0, Math.round((this.getEffectiveStats().int - 30) * 0.65));
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (this.isPointInWindRect(m.x, m.y, a.x, a.y, ang, len, halfW + m.radius * 0.55)) {
              const pctDmg = Math.max(1, Math.round(m.maxHp * 0.05) + intColdBonus);
              this.damageMonster(m, pctDmg, false, ang, 18, false, 'player');
            }
          }
        }
      }

      if (a.life <= 0) {
        this.areas.splice(i, 1);
      }
    }
  }

  private isPointInWindRect(
    px: number,
    py: number,
    rx: number,
    ry: number,
    angle: number,
    length: number,
    halfWidth: number
  ): boolean {
    const dx = px - rx;
    const dy = py - ry;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const along = dx * cos + dy * sin;
    const across = -dx * sin + dy * cos;
    return along >= -14 && along <= length && Math.abs(across) <= halfWidth;
  }

  private updateEffects(dt: number) {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 3.0;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].life -= dt;
      if (this.decals[i].life <= 0) this.decals.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.gravity) pt.vy += pt.gravity * dt;
      if (pt.rot !== undefined && pt.vrot !== undefined) pt.rot += pt.vrot * dt;
      pt.vx *= Math.pow(0.22, dt);
      pt.vy *= Math.pow(0.22, dt);
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const ft = this.texts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.35, dt);
      if (ft.life <= 0) this.texts.splice(i, 1);
    }
  }

  private updateCamera(dt: number) {
    if (this.cameraFreePan) {
      this.clampCamera();
      return;
    }
    const w = this.getWorldW();
    const h = this.getWorldH();
    const halfViewW = this.viewW / (2 * this.zoom);
    const halfViewH = this.viewH / (2 * this.zoom);
    let targetX = this.player.x;
    let targetY = this.player.y;

    if (w <= halfViewW * 2) {
      targetX = w / 2;
    } else {
      targetX = Math.max(halfViewW, Math.min(w - halfViewW, targetX));
    }

    if (h <= halfViewH * 2) {
      targetY = h / 2;
    } else {
      targetY = Math.max(halfViewH, Math.min(h - halfViewH, targetY));
    }

    this.camX += (targetX - this.camX) * Math.min(1, 7.5 * dt);
    this.camY += (targetY - this.camY) * Math.min(1, 7.5 * dt);
  }

  private updatePointerWorld() {
    this.pointerWorld.x = (this.pointerScreen.x - this.viewW / 2) / this.zoom + this.camX;
    this.pointerWorld.y = (this.pointerScreen.y - this.viewH / 2) / this.zoom + this.camY;
  }

  private emitHud() {
    const p = this.player;
    const stats = this.getEffectiveStats();
    const aliveCount = this.monsters.filter((m) => m.alive).length;
    const subBossAlive = this.monsters.some((m) => m.alive && m.tier === 'sub_boss');
    const bossAlive = this.monsters.some((m) => m.alive && m.tier === 'boss');
    const eqList = Object.values(this.equippedGear).filter((x): x is EquipmentItem => x !== null);
    const eqBook = this.getEquippedSpellbook();
    const bookSlots: (EquippedSlot | null)[] = eqBook
      ? ([0, 1] as const).map((idx) => {
          const sk = eqBook.inscribedSkills?.[idx] ?? null;
          if (!sk) return null;
          return {
            skill: { ...sk },
            cooldownLeft: this.bookSlotCooldowns[idx],
            maxCooldown: this.bookSlotMaxCooldowns[idx],
          };
        })
      : [null, null];
    this.onHudUpdate({
      hp: stats.hp,
      maxHp: stats.maxHp,
      mp: stats.mp,
      maxMp: stats.maxMp,
      level: p.level,
      xp: p.xp,
      xpToNext: p.xpToNext,
      statPoints: p.statPoints,
      effectiveStats: stats,
      allocatedStats: { ...p.allocatedStats },
      kills: this.kills,
      dropsCollected: this.dropsCollected,
      aliveMonsters: aliveCount,
      totalMonsters: this.monsters.length,
      dashCooldownLeft: p.dashCooldown,
      dashMaxCooldown: DASH_MAX_COOLDOWN,
      slots: this.slots.map((s) => (s ? { ...s, skill: { ...s.skill } } : null)),
      bookSlots,
      heavyShieldActive: this.isHeavyShieldEquipped(),
      maxSlots: MAX_SKILL_SLOTS,
      bag: this.bag.map((b) => ({ ...b })),
      equipment: eqList,
      equippedGear: { ...this.equippedGear },
      equipBag: this.equipBag.map((e) => ({
        ...e,
        inscribedSkills: e.inscribedSkills ? [...e.inscribedSkills] : undefined,
      })),
      pendingOffer: this.offerQueue.length > 0 ? { ...this.offerQueue[0] } : null,
      pendingOffers: this.offerQueue.map((s) => ({ ...s })),
      pendingQueueCount: this.offerQueue.length,
      recentNotice: this.recentNotice ? { ...this.recentNotice } : null,
      playerDead: this.playerDead,
      viewMode: this.viewMode,
      matchElapsed: this.matchElapsed,
      subBossSpawned: this.subBossSpawned,
      subBossAlive,
      subBossCountdown: this.subBossCountdown,
      bossSpawned: this.bossSpawned,
      bossAlive,
      bossCountdown: this.bossCountdown,
      boneAuraActive: this.boneAuraActiveTimer > 0,
      soulUsed: this.minions.reduce((sum, m) => sum + m.soulCost, 0),
      soulMax: 20,
      minions: this.minions.map((m) => ({ ...m })),
      zone: this.zone,
      isSafeZone: this.zone === 'citadel',
      cameraFreePan: this.cameraFreePan,
      forgeResources: {
        ...this.forgeResources,
        gems: { ...this.forgeResources.gems },
      },
      boneMaterials: { ...this.boneMaterials },
      nearBlacksmith: this.nearBlacksmith,
      forgeOpenSeq: this.forgeOpenSeq,
    });
  }

  private getMonsterSprite(
    m: MonsterState,
    isAttackPose: boolean
  ): { img: HTMLImageElement; ready: boolean } {
    if (m.kind === 'captain') {
      if (!this.captainImg) {
        this.captainImg = requestQueuedImage('/sprites/boss_dragonlord.png', 3, (ok) => {
          if (ok) this.imgsReady.captain = true;
        });
      }
      if (!this.captainAttackImg) {
        this.captainAttackImg = requestQueuedImage('/sprites/captain_attack.png', 3, (ok) => {
          if (ok) this.imgsReady.captainAttack = true;
        });
      }
      if (isAttackPose && this.imgsReady.captainAttack) {
        return { img: this.captainAttackImg, ready: true };
      }
      return { img: this.captainImg, ready: this.imgsReady.captain };
    }
    if (!this.raiderImg) {
      this.raiderImg = requestQueuedImage('/sprites/enemy_raider.png', 3, (ok) => {
        if (ok) this.imgsReady.raider = true;
      });
    }
    if (!this.raiderAttackImg) {
      this.raiderAttackImg = requestQueuedImage('/sprites/raider_attack.png', 3, (ok) => {
        if (ok) this.imgsReady.raiderAttack = true;
      });
    }
    if (isAttackPose && this.imgsReady.raiderAttack) {
      return { img: this.raiderAttackImg, ready: true };
    }
    return { img: this.raiderImg, ready: this.imgsReady.raider };
  }

  // ==================== RENDERING ====================
  private render() {
    const ctx = this.ctx;
    if (this.viewMode === 'firstperson') {
      const inCitadel = this.zone === 'citadel';
      renderFirstPersonScene(ctx, {
        zone: this.zone,
        gateOpen: this.gateOpen,
        viewW: this.viewW,
        viewH: this.viewH,
        worldW: this.getWorldW(),
        worldH: this.getWorldH(),
        elapsed: this.elapsed,
        fpYaw: this.fpYaw,
        fpPitchOffset: this.fpPitchOffset,
        fpRoll: this.fpRoll,
        fpBobPhase: this.fpBobPhase,
        fpMoveSpeedNorm: this.fpMoveSpeedNorm,
        shakeMag: this.shakeMag,
        screenFlash: this.screenFlash,
        screenFlashColor: this.screenFlashColor,
        skyDarken: this.skyDarken,
        heroJumpZ: this.heroJumpZ,
        heroCastTimer: this.heroCastTimer,
        heroCastColor: this.heroCastColor,
        swordSwingTimer: this.swordSwingTimer,
        swordSwingColor: this.swordSwingColor,
        player: this.player,
        equippedGear: this.equippedGear,
        graveProps: inCitadel ? [] : GRAVE_PROPS,
        boneAuraActive: !inCitadel && this.boneAuraActiveTimer > 0,
        pillars: inCitadel
          ? CITADEL_PROPS.filter((p) => p.id !== 501).map((g) => ({
              x: g.x,
              y: g.y,
              radius: g.radius,
            }))
          : GRAVE_PROPS.map((g) => ({ x: g.x, y: g.y, radius: g.radius })),
        braziers: [],
        monsters: inCitadel ? [] : this.monsters,
        npcs: inCitadel ? this.citadelResidents : this.gateGuards,
        bossTelegraphs: inCitadel ? [] : this.bossTelegraphs,
        corpses: inCitadel ? [] : this.corpses,
        clones: inCitadel ? [] : this.clones,
        minions: this.minions,
        drops: inCitadel ? [] : this.drops,
        slashes: this.slashes,
        projectiles: this.projectiles,
        areas: this.areas,
        decals: inCitadel ? [] : this.decals,
        particles: this.particles,
        texts: this.texts,
        skillDragTarget: this.skillDragTarget,
        getMonsterSprite: (m, isAttackPose) => this.getMonsterSprite(m, isAttackPose),
        getHeroSprite: (pose) => this.getHeroImage(pose),
      });
      return;
    }

    ctx.save();

    ctx.fillStyle = '#0e1318';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const activeZoom = this.zoom * (1 + this.zoomPunch);
    const sx = (Math.random() - 0.5) * this.shakeMag * 2;
    const sy = (Math.random() - 0.5) * this.shakeMag * 2;
    ctx.translate(this.viewW / 2 + sx, this.viewH / 2 + sy);
    ctx.scale(activeZoom, activeZoom);
    ctx.translate(-this.camX, -this.camY);

    if (this.zone === 'citadel') {
      drawCitadelFloor2D(ctx, CITADEL_W, CITADEL_H, this.elapsed);
      drawWoodenCitadelGate(
        ctx,
        CITADEL_W - 24,
        CITADEL_GATE_Y,
        'right',
        this.gateOpen,
        this.elapsed,
        'Ra Nghĩa Trang'
      );
    } else {
      drawGraveyardFloor2D(ctx, GRAVEYARD_W, GRAVEYARD_H, this.tiles, this.elapsed);
      drawWoodenCitadelGate(
        ctx,
        24,
        GRAVEYARD_GATE_Y,
        'left',
        this.gateOpen,
        this.elapsed,
        'Cổng Tòa Thành'
      );
      drawBossTombLandmark(
        ctx,
        this.elapsed,
        this.monsters.some((m) => m.alive && m.tier === 'sub_boss'),
        this.subBossCountdown,
        this.monsters.some((m) => m.alive && m.tier === 'boss'),
        this.bossCountdown
      );
      this.drawGroundDecals(ctx);
      this.drawAreaGroundIndicators(ctx);
      this.drawBossTelegraphs(ctx);
      this.drawCorpses(ctx);
    }
    if (this.skillDragTarget) {
      const dt = this.skillDragTarget;
      ctx.save();
      if (dt.kind === 'aoe') {
        ctx.strokeStyle = dt.cancelled ? 'rgba(248, 113, 113, 0.85)' : dt.color;
        ctx.fillStyle = dt.cancelled ? 'rgba(239, 68, 68, 0.16)' : `${dt.color}28`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(dt.worldX, dt.worldY, dt.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(this.player.x, this.player.y);
        ctx.lineTo(dt.worldX, dt.worldY);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(dt.worldX, dt.worldY, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (dt.kind === 'rect_aoe') {
        const dx = dt.worldX - this.player.x;
        const dy = dt.worldY - this.player.y;
        const angle = Math.hypot(dx, dy) > 2 ? Math.atan2(dy, dx) : this.player.aimAngle;
        const rectLen = dt.range;
        const rectW = dt.radius * 2;
        ctx.save();
        ctx.translate(this.player.x + Math.cos(angle) * 18, this.player.y + Math.sin(angle) * 18);
        ctx.rotate(angle);
        ctx.strokeStyle = dt.cancelled ? 'rgba(248, 113, 113, 0.9)' : dt.color;
        ctx.fillStyle = dt.cancelled ? 'rgba(239, 68, 68, 0.18)' : `${dt.color}2a`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(0, -rectW / 2, rectLen, rectW, 10);
        ctx.fill();
        ctx.stroke();

        // Forward wind chevrons
        ctx.strokeStyle = 'rgba(207, 250, 254, 0.7)';
        ctx.lineWidth = 2;
        for (let ci = 1; ci <= 3; ci++) {
          const cxPos = (rectLen / 4) * ci;
          ctx.beginPath();
          ctx.moveTo(cxPos - 10, -14);
          ctx.lineTo(cxPos + 6, 0);
          ctx.lineTo(cxPos - 10, 14);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Dash or Projectile: LoL-style arrow starting from player
        const dx = dt.worldX - this.player.x;
        const dy = dt.worldY - this.player.y;
        const dist = Math.hypot(dx, dy);
        const len = Math.min(dist, dt.range);
        const angle = Math.atan2(dy, dx);
        const endX = this.player.x + Math.cos(angle) * len;
        const endY = this.player.y + Math.sin(angle) * len;

        ctx.strokeStyle = dt.cancelled ? 'rgba(248, 113, 113, 0.95)' : dt.color;
        ctx.fillStyle = dt.cancelled ? 'rgba(239, 68, 68, 0.45)' : `${dt.color}88`;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(this.player.x, this.player.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        const headLen = 18;
        const headAngle = 0.52;
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(endX - Math.cos(angle - headAngle) * headLen, endY - Math.sin(angle - headAngle) * headLen);
        ctx.lineTo(endX - Math.cos(angle + headAngle) * headLen, endY - Math.sin(angle + headAngle) * headLen);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    if (this.zone === 'graveyard') {
      this.drawDroppedOrbs(ctx);
    }

    const drawList: { y: number; draw: () => void }[] = [];
    if (this.zone === 'citadel') {
      drawList.push({
        y: BLACKSMITH_Y + BLACKSMITH_HALF_H - 12,
        draw: () => drawBlacksmithShop2D(ctx, this.elapsed, this.nearBlacksmith),
      });
      for (const prop of CITADEL_PROPS) {
        drawList.push({ y: prop.y + 8, draw: () => drawCitadelProp2D(ctx, prop, this.elapsed) });
      }
      for (const res of this.citadelResidents) {
        drawList.push({ y: res.y, draw: () => this.drawWorldNpc2D(ctx, res) });
      }
      for (const mn of this.minions) {
        drawList.push({ y: mn.y, draw: () => this.drawSummonedMinion(ctx, mn) });
      }
    } else {
      for (const prop of GRAVE_PROPS) {
        drawList.push({ y: prop.y + 8, draw: () => drawGraveProp2D(ctx, prop, this.elapsed) });
      }
      for (const guard of this.gateGuards) {
        drawList.push({ y: guard.y, draw: () => this.drawWorldNpc2D(ctx, guard) });
      }
      for (const m of this.monsters) {
        if (!m.alive) continue;
        drawList.push({ y: m.y, draw: () => this.drawMonster(ctx, m) });
      }
      for (const c of this.clones) {
        drawList.push({ y: c.y, draw: () => this.drawPlayerClone(ctx, c) });
      }
      for (const mn of this.minions) {
        drawList.push({ y: mn.y, draw: () => this.drawSummonedMinion(ctx, mn) });
      }
    }
    drawList.push({ y: this.player.y, draw: () => this.drawPlayer(ctx) });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    const activeNpcs = this.zone === 'citadel' ? this.citadelResidents : this.gateGuards;
    for (const npc of activeNpcs) {
      if (npc.dialogueShowTimer > 0 && npc.dialogues.length > 0) {
        const line = npc.dialogues[npc.dialogueIndex % npc.dialogues.length];
        const alpha = Math.min(1, npc.dialogueShowTimer * 1.8);
        const bubbleY =
          npc.kind === 'gate_guard'
            ? 94
            : npc.kind === 'patrol_soldier'
              ? 94
              : npc.archetype === 'child'
                ? 68
                : 82;
        drawNpcSpeechBubble(ctx, npc.x, npc.y - bubbleY, line, alpha, 1);
      }
    }

    if (this.zone === 'graveyard') {
      this.drawSlashes(ctx);
      this.drawProjectiles(ctx);
      this.drawAreaBursts(ctx);
    }
    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);

    if (this.zone === 'graveyard') {
      for (const e of this.embers) {
        ctx.save();
        ctx.globalAlpha = 0.28 + 0.3 * Math.sin(this.elapsed * 2.5 + e.phase);
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();

    // Screen flash glow on massive skills
    if (this.screenFlash > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.screenFlash * 0.45;
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }

    const vig = ctx.createRadialGradient(
      this.viewW / 2,
      this.viewH / 2,
      Math.min(this.viewW, this.viewH) * 0.36,
      this.viewW / 2,
      this.viewH / 2,
      Math.max(this.viewW, this.viewH) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, this.zone === 'citadel' ? 'rgba(20,12,6,0.32)' : 'rgba(10,14,20,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Smooth fade transition between Graveyard and Citadel
    if (this.transitionAlpha > 0.005) {
      ctx.fillStyle = `rgba(8, 10, 14, ${Math.min(1, this.transitionAlpha)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }


  private drawGroundDecals(ctx: CanvasRenderingContext2D) {
    for (const d of this.decals) {
      const alpha = Math.min(1, (d.life / d.maxLife) * 1.4);
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.globalAlpha = alpha;

      if (d.kind === 'crater') {
        const isCrimson = d.color === '#ef4444';
        const g = ctx.createRadialGradient(0, 0, 8, 0, 0, d.radius);
        g.addColorStop(0, isCrimson ? 'rgba(69, 10, 10, 0.78)' : 'rgba(15, 10, 8, 0.72)');
        g.addColorStop(0.5, isCrimson ? 'rgba(220, 38, 38, 0.42)' : 'rgba(234, 88, 12, 0.32)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isCrimson ? 'rgba(248, 113, 113, 0.78)' : 'rgba(253, 186, 116, 0.55)';
        ctx.lineWidth = isCrimson ? 3 : 2.5;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
          ctx.lineTo(Math.cos(a) * d.radius * 0.78, Math.sin(a) * d.radius * 0.78);
          ctx.stroke();
        }
      } else if (d.kind === 'frost_mark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * d.radius * 0.8, Math.sin(a) * d.radius * 0.8);
          ctx.stroke();
        }
      } else if (d.kind === 'rune_burst') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.42)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, d.radius * 0.85, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, d.radius);
        g.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
        g.addColorStop(0.45, 'rgba(15, 23, 42, 0.5)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }


  private getHeroPose(): HeroPose {
    const p = this.player;
    if (p.dashTimer > 0) return 'run';
    if (p.attackTimer > 0) {
      const prog = 1 - p.attackTimer / Math.max(0.01, p.attackDuration);
      if (p.activeAttackStep === 0) {
        return prog < 0.34 ? 'windup' : 'strike';
      }
      if (p.activeAttackStep === 1) {
        return prog < 0.3 ? 'strike' : 'windup';
      }
      return prog < 0.4 ? 'cast' : 'strike';
    }
    if (this.heroCastTimer > 0) return 'cast';
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 34) {
      // Rhythmic stride feel while sprinting
      return Math.sin(p.walkPhase) > -0.65 ? 'run' : 'idle';
    }
    return 'idle';
  }


  private getHeroImage(pose: HeroPose): HTMLImageElement | null {
    if (this.heroPoseReady[pose]) return this.heroPoses[pose];
    if (this.heroPoseReady.idle) return this.heroPoses.idle;
    return null;
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const activePose = this.getHeroPose();
    const attackProg =
      p.attackTimer > 0 && p.attackDuration > 0 ? 1 - p.attackTimer / p.attackDuration : 0;

    // Dash / Blink afterimages
    for (const img of this.afterimages) {
      ctx.save();
      ctx.translate(img.x, img.y);
      ctx.rotate(img.tilt);
      ctx.scale(img.facing * img.scaleX, img.scaleY);
      ctx.globalAlpha = img.alpha * 0.55;
      drawLayeredHero({
        ctx,
        equipped: this.equippedGear,
        pose: img.pose,
        walkPhase: p.walkPhase,
        elapsed: this.elapsed,
        attackProg: 0,
        activeAttackStep: p.activeAttackStep,
        castTimer: 0,
        castColor: img.tint,
        isClone: true,
      });
      ctx.restore();
    }

    // Ground shadow scales down softly when leaping
    const shadowScale = Math.max(0.55, 1 - this.heroJumpZ / 160);
    ctx.fillStyle = 'rgba(10, 12, 18, 0.5)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 22 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle casting sigil under hero
    if (this.heroCastTimer > 0) {
      ctx.save();
      ctx.translate(p.x, p.y + 3);
      ctx.scale(1, 0.44);
      ctx.rotate(this.elapsed * 4.2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = this.heroCastColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const speed = Math.hypot(p.vx, p.vy);
    const bobY =
      (speed > 26 ? Math.abs(Math.sin(p.walkPhase)) * -7 : Math.sin(this.elapsed * 3.2) * 2) -
      this.heroJumpZ;
    const scaleIdleY = speed > 26 ? 1 : 1 + Math.sin(this.elapsed * 3.2) * 0.022;

    ctx.save();
    ctx.translate(p.x, p.y + bobY);
    ctx.rotate(p.tilt);
    ctx.transform(1, 0, this.heroShear * 0.45, 1, 0, 0);
    ctx.scale(p.facing * p.squashX * 1.06, p.squashY * scaleIdleY * 1.06);

    if (p.invulnTimer > 0 && Math.floor(this.elapsed * 20) % 2 === 0 && p.dashTimer <= 0) {
      ctx.globalAlpha = 0.65;
    }

    drawLayeredHero({
      ctx,
      equipped: this.equippedGear,
      pose: activePose,
      walkPhase: p.walkPhase,
      elapsed: this.elapsed,
      attackProg,
      activeAttackStep: p.activeAttackStep,
      castTimer: this.heroCastTimer,
      castColor: this.heroCastColor,
      hitFlash: p.hitFlash,
    });

    ctx.restore();

    // Compact overhead HP bar above main character for quick combat tracking
    const hStats = this.getEffectiveStats();
    const hpRatio = Math.max(0, Math.min(1, hStats.hp / Math.max(1, hStats.maxHp)));
    const bw = 46;
    const bh = 5;
    const bx = p.x - bw / 2;
    const by = p.y + bobY - 82;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 20, 0.85)';
    ctx.beginPath();
    ctx.roundRect(bx - 1, by - 1, bw + 2, bh + 2, 3);
    ctx.fill();
    ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
    if (hpRatio > 0) {
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * hpRatio, bh, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWorldNpc2D(ctx: CanvasRenderingContext2D, npc: WorldNpc) {
    // Ground contact shadow
    ctx.fillStyle = 'rgba(10, 12, 18, 0.48)';
    ctx.beginPath();
    ctx.ellipse(
      npc.x,
      npc.y + 4,
      npc.kind === 'gate_guard' || npc.kind === 'patrol_soldier' ? 22 : (npc.archetype === 'child' ? 14 : 18),
      npc.archetype === 'child' ? 6 : 8,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    if (npc.kind === 'gate_guard') {
      // Subtle steel guard aura ring at feet
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 3, 25, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(npc.x, npc.y);
      drawGateGuardSprite(ctx, npc, this.elapsed, 1.08);
      ctx.restore();

      ctx.save();
      ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
      ctx.lineWidth = 3;
      ctx.strokeText(npc.name, npc.x, npc.y - 88);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(npc.name, npc.x, npc.y - 88);
      ctx.restore();
    } else if (npc.kind === 'patrol_soldier') {
      // Steel patrol ring at feet
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 3, 23, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(npc.x, npc.y);
      drawPatrolSoldierSprite(ctx, npc, this.elapsed, 1.05);
      ctx.restore();

      ctx.save();
      ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
      ctx.lineWidth = 3;
      ctx.strokeText(npc.name, npc.x, npc.y - 88);
      ctx.fillStyle = '#93c5fd';
      ctx.fillText(npc.name, npc.x, npc.y - 88);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(npc.x, npc.y);
      drawCitadelResidentSprite(ctx, npc, this.elapsed, npc.scale ?? 1.0);
      ctx.restore();

      ctx.save();
      ctx.font = '600 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(15, 12, 8, 0.94)';
      ctx.lineWidth = 3;
      const yOffset = npc.archetype === 'child' ? -62 : npc.archetype === 'elder' ? -70 : -74;
      ctx.strokeText(npc.name, npc.x, npc.y + yOffset);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(npc.name, npc.x, npc.y + yOffset);
      ctx.restore();
    }
  }

  private drawMonster(ctx: CanvasRenderingContext2D, m: MonsterState) {
    if (m.aiState === 'windup') {
      const isBigBoss = m.tier === 'boss' || m.tier === 'sub_boss';
      const totalWindup = isBigBoss ? 1.2 : 0.48;
      const prog = Math.max(0, Math.min(1, 1 - m.stateTimer / totalWindup));
      const coneHalf = isBigBoss ? 0.92 : 0.72;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.fillStyle = `rgba(220, 38, 38, ${0.14 + prog * 0.2})`;
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
      ctx.lineWidth = isBigBoss ? 3.2 : 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, m.attackRange, m.attackAngle - coneHalf, m.attackAngle + coneHalf);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Filling progress sector inside the red warning cone
      ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, m.attackRange * prog, m.attackAngle - coneHalf, m.attackAngle + coneHalf);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(10, 12, 18, 0.48)';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 4, 22 * m.scale, 9 * m.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const frozen = m.slowTimer > 0 || m.chilledTimer > 0;
    ctx.strokeStyle = frozen ? 'rgba(56, 189, 248, 0.95)' : m.tint;
    ctx.lineWidth = m.tier === 'boss' || m.tier === 'sub_boss' ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 3, 25 * m.scale, 10.5 * m.scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Vivid crimson Aura Huyết Xương + orbiting blade ring for Boss Đỏ
    if (m.tier === 'boss' && this.boneAuraActiveTimer > 0) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.85 + Math.sin(this.elapsed * 6) * 0.15;
      const auraGrad = ctx.createRadialGradient(0, -18, 20, 0, -18, 128 * pulse);
      auraGrad.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
      auraGrad.addColorStop(0.55, 'rgba(220, 38, 38, 0.2)');
      auraGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, -18, 128 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.scale(1, 0.45);
      ctx.rotate(this.elapsed * 2.8);
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 4;
      ctx.setLineDash([28, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, 114, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    const moving = Math.hypot(m.vx, m.vy) > 12;
    const bob = moving ? Math.abs(Math.sin(m.walkPhase)) * -4.5 : Math.sin(this.elapsed * 3 + m.id) * 1.5;

    ctx.save();
    ctx.translate(m.x, m.y + bob);
    drawSkeleton2D({
      ctx,
      tier: m.tier,
      facing: m.facing,
      walkPhase: m.walkPhase,
      elapsed: this.elapsed,
      aiState: m.aiState,
      attackAnimTimer: m.attackAnimTimer,
      hitFlash: m.hitFlash,
      frozen,
      boneAuraActive: this.boneAuraActiveTimer > 0,
      scale: m.scale * 1.15,
    });
    ctx.restore();

    // Ice-coating glaze & frost crystals covering chilled/frozen monsters
    if (frozen) {
      ctx.save();
      ctx.translate(m.x, m.y + bob - 26 * m.scale);
      ctx.globalCompositeOperation = 'lighter';
      const iceCoat = ctx.createRadialGradient(0, -4, 4, 0, 0, 34 * m.scale);
      iceCoat.addColorStop(0, 'rgba(224, 242, 254, 0.52)');
      iceCoat.addColorStop(0.55, 'rgba(56, 189, 248, 0.34)');
      iceCoat.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = iceCoat;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26 * m.scale, 34 * m.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 1.2;
      for (let s = 0; s < 5; s++) {
        const ang = (s / 5) * Math.PI * 2 + this.elapsed * 0.45;
        const rx = Math.cos(ang) * 19 * m.scale;
        const ry = Math.sin(ang) * 15 * m.scale + 10 * m.scale;
        ctx.beginPath();
        ctx.moveTo(rx, ry - 11 * m.scale);
        ctx.lineTo(rx + 5 * m.scale, ry);
        ctx.lineTo(rx, ry + 7 * m.scale);
        ctx.lineTo(rx - 5 * m.scale, ry);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    const tierColor =
      m.tier === 'boss'
        ? '#ef4444'
        : m.tier === 'sub_boss'
        ? '#facc15'
        : m.tier === 'elite'
        ? '#60a5fa'
        : '#f8fafc';

    const barW = m.tier === 'boss' ? 148 : m.tier === 'sub_boss' ? 124 : m.tier === 'elite' ? 56 : 46;
    const barH = m.tier === 'boss' || m.tier === 'sub_boss' ? 9 : 5.5;
    const headTop =
      m.y - (m.tier === 'boss' ? 104 : m.tier === 'sub_boss' ? 96 : 94) * m.scale;
    const barX = m.x - barW / 2;
    const barY = headTop;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(barX - 1, barY - 1, barW + 2, barH + 2, 3);
    ctx.fill();

    const pct = Math.max(0, m.hp / m.maxHp);
    ctx.fillStyle = tierColor;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * pct, barH, 2);
    ctx.fill();

    ctx.font = `700 ${m.tier === 'boss' ? 16 : m.tier === 'sub_boss' ? 14 : 10}px "Be Vietnam Pro", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
    ctx.lineWidth = m.tier === 'boss' || m.tier === 'sub_boss' ? 4 : 3;
    ctx.strokeText(m.name, m.x, barY - 6);
    ctx.fillStyle = tierColor;
    ctx.fillText(m.name, m.x, barY - 6);
  }

  private drawCorpses(ctx: CanvasRenderingContext2D) {
    for (const c of this.corpses) {
      drawBonePile2D(ctx, c, this.elapsed);
    }
  }

  private drawPlayerClone(ctx: CanvasRenderingContext2D, c: PlayerClone) {
    const fade = c.life < 1.2 ? Math.max(0.25, c.life / 1.2) : 1;
    const speed = Math.hypot(c.vx, c.vy);
    const bobY = speed > 15 ? Math.abs(Math.sin(c.walkPhase)) * -6 : Math.sin(this.elapsed * 3.2 + c.id) * 2;
    const pose: HeroPose = speed > 22 ? 'run' : 'idle';

    ctx.save();
    ctx.globalAlpha = 0.78 * fade;
    ctx.fillStyle = 'rgba(30, 27, 75, 0.42)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 4, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(129, 140, 248, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 3, 26, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(c.x, c.y + bobY);
    ctx.rotate(c.tilt);
    ctx.scale(c.facing * c.squashX * 1.05, c.squashY * 1.05);
    drawLayeredHero({
      ctx,
      equipped: this.equippedGear,
      pose,
      walkPhase: c.walkPhase,
      elapsed: this.elapsed,
      attackProg: 0,
      activeAttackStep: 0,
      castTimer: 0,
      castColor: '#818cf8',
      hitFlash: c.hitFlash,
      isClone: true,
    });
    ctx.restore();

    const barW = 54;
    const barH = 5;
    const barX = c.x - barW / 2;
    const barY = c.y - 104;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(barX, barY, barW * Math.max(0, c.hp / Math.max(1, c.maxHp)), barH);
    ctx.font = '600 10px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c7d2fe';
    ctx.fillText(`Phân Thân (${Math.ceil(c.life)}s)`, c.x, barY - 4);
    ctx.restore();
  }

  private drawSummonedMinion(ctx: CanvasRenderingContext2D, mn: SummonedMinion) {
    if (this.zone === 'citadel') {
      // In safe Citadel: shrink into floating colored spirit flame wisps matching monster tier
      const wispColors =
        mn.tier === 'boss'
          ? { core: '#fef2f2', mid: '#ef4444', glow: 'rgba(239, 68, 68, 0.55)' }
          : mn.tier === 'sub_boss'
          ? { core: '#fefce8', mid: '#facc15', glow: 'rgba(250, 204, 21, 0.55)' }
          : mn.tier === 'elite'
          ? { core: '#f0f9ff', mid: '#38bdf8', glow: 'rgba(56, 189, 248, 0.55)' }
          : { core: '#ffffff', mid: '#e2e8f0', glow: 'rgba(226, 232, 240, 0.5)' };

      const floatY = -26 + Math.sin(this.elapsed * 4.2 + mn.id) * 5;
      const pulse = 1 + Math.sin(this.elapsed * 7 + mn.id * 1.7) * 0.14;
      const baseR = (mn.tier === 'boss' ? 11 : mn.tier === 'sub_boss' ? 9.5 : 8) * pulse;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 12, 18, 0.32)';
      ctx.beginPath();
      ctx.ellipse(mn.x, mn.y + 3, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(mn.x, mn.y + floatY);
      ctx.globalCompositeOperation = 'lighter';

      // Soft outer wisp aura
      const auraGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, baseR * 2.2);
      auraGrad.addColorStop(0, wispColors.glow);
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Flame teardrop body
      const flicker = Math.sin(this.elapsed * 12 + mn.id) * 2.2;
      ctx.fillStyle = wispColors.mid;
      ctx.beginPath();
      ctx.moveTo(0, -baseR * 1.9 + flicker * 0.4);
      ctx.quadraticCurveTo(baseR * 1.15, -baseR * 0.2, 0, baseR * 1.05);
      ctx.quadraticCurveTo(-baseR * 1.15, -baseR * 0.2, 0, -baseR * 1.9 + flicker * 0.4);
      ctx.closePath();
      ctx.fill();

      // Bright inner core
      ctx.fillStyle = wispColors.core;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const fade = mn.life < 1.5 ? Math.max(0.25, mn.life / 1.5) : 1;
    const moving = Math.hypot(mn.vx, mn.vy) > 12;
    const bob = moving ? Math.abs(Math.sin(mn.walkPhase)) * -4.5 : Math.sin(this.elapsed * 3.5 + mn.id) * 1.8;

    ctx.save();
    ctx.globalAlpha = 0.88 * fade;
    ctx.strokeStyle =
      (mn.auraBuffTimer ?? 0) > 0 ? 'rgba(248, 113, 113, 0.92)' : 'rgba(16, 185, 129, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(mn.x, mn.y + 3, 24 * mn.scale, 10 * mn.scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(mn.x, mn.y + bob);
    drawSkeleton2D({
      ctx,
      tier: mn.tier,
      facing: mn.facing,
      walkPhase: mn.walkPhase,
      elapsed: this.elapsed,
      aiState: 'chase',
      attackAnimTimer: mn.attackAnimTimer,
      hitFlash: mn.hitFlash,
      frozen: false,
      boneAuraActive: (mn.auraBuffTimer ?? 0) > 0,
      isMinion: true,
      scale: mn.scale * 1.12,
    });
    ctx.restore();

    const barW = 48;
    const barH = 5;
    const barX = mn.x - barW / 2;
    const barY =
      mn.y - (mn.tier === 'boss' ? 126 : mn.tier === 'sub_boss' ? 106 : 94) * mn.scale;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(barX, barY, barW * Math.max(0, mn.hp / Math.max(1, mn.maxHp)), barH);
    ctx.font = '600 10px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText(mn.name, mn.x, barY - 4);
    ctx.restore();
  }

  private drawGroundEquipIcon(ctx: CanvasRenderingContext2D, eq: EquipmentItem, x: number, y: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (eq.icon) {
      case 'sword': {
        ctx.rotate(-0.68);
        // Blade
        ctx.fillStyle = eq.accentColor;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.lineTo(3.8, -11);
        ctx.lineTo(3.2, 5);
        ctx.lineTo(-3.2, 5);
        ctx.lineTo(-3.8, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Inner edge highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -14.5);
        ctx.lineTo(0, 3.5);
        ctx.stroke();
        // Crossguard
        ctx.fillStyle = eq.primaryColor;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-8, 4, 16, 3.6, 1.5);
        ctx.fill();
        ctx.stroke();
        // Hilt & pommel
        ctx.fillStyle = '#475569';
        ctx.fillRect(-1.8, 7.6, 3.6, 6.2);
        ctx.fillStyle = eq.accentColor;
        ctx.beginPath();
        ctx.arc(0, 14.8, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'helmet': {
        // Horns / side crest
        ctx.fillStyle = eq.accentColor;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-9, -4);
        ctx.lineTo(-14, -13);
        ctx.lineTo(-6, -9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(9, -4);
        ctx.lineTo(14, -13);
        ctx.lineTo(6, -9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Dome
        ctx.fillStyle = eq.primaryColor;
        ctx.beginPath();
        ctx.arc(0, -2, 10, Math.PI, 0);
        ctx.lineTo(10, 7);
        ctx.lineTo(4, 10);
        ctx.lineTo(0, 6);
        ctx.lineTo(-4, 10);
        ctx.lineTo(-10, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Visor slit
        ctx.fillStyle = eq.accentColor;
        ctx.fillRect(-6, -1, 12, 3.2);
        break;
      }
      case 'shield': {
        // Chest armor / tunic silhouette
        ctx.fillStyle = eq.primaryColor;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-5.5, -11);
        ctx.lineTo(5.5, -11);
        ctx.lineTo(12.5, -6);
        ctx.lineTo(11, 2);
        ctx.lineTo(7.5, 0.5);
        ctx.lineTo(8, 11);
        ctx.lineTo(-8, 11);
        ctx.lineTo(-7.5, 0.5);
        ctx.lineTo(-11, 2);
        ctx.lineTo(-12.5, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Collar cutout
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, -10.5, 3.6, 0, Math.PI);
        ctx.fill();
        // Chest trim & core emblem
        ctx.strokeStyle = eq.accentColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-5.5, -4);
        ctx.lineTo(0, 2);
        ctx.lineTo(5.5, -4);
        ctx.stroke();
        ctx.fillStyle = eq.accentColor;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(2.8, 0);
        ctx.lineTo(0, 4.5);
        ctx.lineTo(-2.8, 0);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'cape': {
        ctx.fillStyle = eq.primaryColor;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-6, -11);
        ctx.lineTo(6, -11);
        ctx.quadraticCurveTo(10, -2, 12.5, 11);
        ctx.lineTo(4, 9);
        ctx.lineTo(0, 12);
        ctx.lineTo(-4, 9);
        ctx.lineTo(-12.5, 11);
        ctx.quadraticCurveTo(-10, -2, -6, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Clasp bar & hem accent
        ctx.fillStyle = eq.accentColor;
        ctx.beginPath();
        ctx.roundRect(-6.5, -11.5, 13, 3.5, 1.5);
        ctx.fill();
        ctx.strokeStyle = eq.accentColor;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-8.5, 6);
        ctx.quadraticCurveTo(0, 9.5, 8.5, 6);
        ctx.stroke();
        break;
      }
      case 'ring': {
        // Metallic band
        ctx.strokeStyle = eq.accentColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 3.5, 8.5, 6.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 3.5, 10.5, 8.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Faceted gem
        ctx.fillStyle = eq.primaryColor;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(5.5, -5.5);
        ctx.lineTo(3.5, -1.5);
        ctx.lineTo(-3.5, -1.5);
        ctx.lineTo(-5.5, -5.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(0, -9.2);
        ctx.lineTo(2.4, -5.8);
        ctx.lineTo(-1.2, -5.8);
        ctx.closePath();
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  }

  private drawDroppedOrbs(ctx: CanvasRenderingContext2D) {
    for (const d of this.drops) {
      if (d.boneType) {
        const bt = d.boneType;
        const bMeta =
          bt === 'red'
            ? { color: '#ef4444', bg: 'rgba(127, 29, 29, 0.65)', label: 'Xương Đỏ' }
            : bt === 'gold'
            ? { color: '#facc15', bg: 'rgba(113, 63, 18, 0.65)', label: 'Xương Vàng' }
            : bt === 'blue'
            ? { color: '#60a5fa', bg: 'rgba(30, 58, 138, 0.65)', label: 'Xương Xanh' }
            : { color: '#f1f5f9', bg: 'rgba(51, 65, 85, 0.65)', label: 'Xương Trắng' };

        // Ground contact shadow + colored glow ring
        ctx.fillStyle = 'rgba(8, 11, 16, 0.55)';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 4, 15, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.strokeStyle = bMeta.color;
        ctx.fillStyle = bMeta.bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 3, 16, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Stylized bone graphic resting on ground
        ctx.save();
        ctx.translate(d.x, d.y - 6 + Math.sin(this.elapsed * 4 + d.id) * 1.6);
        ctx.rotate(-0.45);
        ctx.fillStyle = bMeta.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-10, -3.2, 20, 6.4, 2.5);
        ctx.fill();
        ctx.stroke();
        // Knobby bone ends
        for (const [ex, ey] of [
          [-10, -3],
          [-10, 3],
          [10, -3],
          [10, 3],
        ] as const) {
          ctx.beginPath();
          ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(10, 14, 20, 0.92)';
        ctx.strokeText(bMeta.label, d.x, d.y + 12);
        ctx.fillStyle = bMeta.color;
        ctx.fillText(bMeta.label, d.x, d.y + 12);
        ctx.restore();
        continue;
      }

      const rarity = d.equip ? d.equip.rarity : d.skill ? d.skill.rarity : 'common';
      const label = d.equip ? d.equip.name : d.skill ? SKILL_TEMPLATES[d.skill.skillId].name : '';
      const rInfo = RARITY_INFO[rarity];

      // Subtle grounded contact shadow
      ctx.fillStyle = 'rgba(8, 11, 16, 0.55)';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 4, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle stationary rarity ring on the ground
      ctx.save();
      ctx.strokeStyle = rInfo.border;
      ctx.lineWidth = 1.4;
      ctx.fillStyle = rInfo.bg;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 3, 18, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.stroke();
      ctx.restore();

      // Item miniature icon resting directly on the ground
      if (d.equip) {
        this.drawGroundEquipIcon(ctx, d.equip, d.x, d.y - 6);
      } else {
        ctx.save();
        ctx.translate(d.x, d.y - 7);
        ctx.fillStyle = rInfo.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 12);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(0, -1.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Item name colored by rarity directly BELOW the icon
      ctx.save();
      ctx.font = '600 11px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(10, 14, 20, 0.92)';
      ctx.strokeText(label, d.x, d.y + 13);
      ctx.fillStyle = rInfo.color;
      ctx.fillText(label, d.x, d.y + 13);
      ctx.restore();
    }
  }

  private drawSlashes(ctx: CanvasRenderingContext2D) {
    if (this.slashes.length === 0) return;
    const bladeImg = vfxSprites.get('crimson');
    for (const s of this.slashes) {
      const t = 1 - s.life / Math.max(0.01, s.maxLife);
      const { scale, alpha } = popHoldFade(t);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      if (s.flip) ctx.scale(1, -1);
      ctx.globalAlpha = alpha;
      if (bladeImg) {
        const size = s.radius * 2.2 * scale;
        ctx.drawImage(bladeImg, -size * 0.42, -size * 0.5, size, size);
      } else {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.heavy ? 12 : 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * scale, -0.75, 0.75);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D) {
    if (this.projectiles.length === 0) return;
    const bladeImg = vfxSprites.get('crimson');
    for (const pr of this.projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      if (pr.kind === 'enemy_spin_sword' || pr.kind === 'ally_spin_sword') {
        const isAllySword = pr.kind === 'ally_spin_sword';
        // Large spinning greatsword flying across map with crisp blade rings!
        ctx.rotate(pr.spinAngle || this.elapsed * 16);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = isAllySword ? 'rgba(52, 211, 153, 0.92)' : 'rgba(239, 68, 68, 0.92)';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, 0, Math.PI * 1.45);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 0.82, Math.PI * 0.55, Math.PI * 2.0);
        ctx.stroke();
        ctx.strokeStyle = isAllySword ? 'rgba(209, 250, 229, 0.75)' : 'rgba(254, 226, 226, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 0.62, Math.PI * 0.15, Math.PI * 1.15);
        ctx.stroke();
        ctx.restore();

        // Greatsword blade spinning around center
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = isAllySword ? '#065f46' : '#7f1d1d';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-7, -38, 14, 76, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isAllySword ? '#10b981' : '#ef4444';
        ctx.fillRect(-16, -5, 32, 8);
      } else if (pr.kind === 'enemy_bone_shard') {
        ctx.rotate(pr.spinAngle || pr.angle);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(232, 121, 249, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#f1f5f9';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-8, -5);
        ctx.lineTo(-14, 0);
        ctx.lineTo(-8, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (pr.kind === 'wave') {
        ctx.rotate(pr.angle);
        if (bladeImg) {
          const sz = pr.radius * 2.6;
          ctx.drawImage(bladeImg, -sz * 0.56, -sz * 0.5, sz, sz);
        } else {
          ctx.strokeStyle = pr.color;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-8, 0, pr.radius, -0.9, 0.9);
          ctx.stroke();
        }
      } else if (pr.kind === 'arrow') {
        ctx.rotate(pr.angle);
        // Arrow shaft
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        // Bone arrowhead
        ctx.fillStyle = pr.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(10, -4.5);
        ctx.lineTo(12, 0);
        ctx.lineTo(10, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Feather fletching
        ctx.strokeStyle = pr.glow;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(-20, -4.5);
        ctx.moveTo(-15, 0);
        ctx.lineTo(-20, 4.5);
        ctx.stroke();
      } else if (pr.kind === 'magic_bolt') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, pr.radius * 2.1);
        gr.addColorStop(0, '#ffffff');
        gr.addColorStop(0.35, pr.glow);
        gr.addColorStop(0.7, pr.color);
        gr.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(pr.angle);
        ctx.fillStyle = pr.glow;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-10, -5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-6, -2.5);
        ctx.lineTo(-6, 2.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawAreaGroundIndicators(ctx: CanvasRenderingContext2D) {
    for (const a of this.areas) {
      if (a.delay <= 0) continue;
      const maxD = a.maxDelay || 0.45;
      const prog = 1 - Math.max(0, a.delay / maxD);
      ctx.save();
      ctx.translate(a.x, a.y);

      // Rotating arcane target seal
      ctx.strokeStyle = a.color;
      ctx.fillStyle = a.kind === 'meteor' ? 'rgba(249, 115, 22, 0.24)' : 'rgba(250, 204, 21, 0.2)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(this.elapsed * 3.5);
      ctx.setLineDash([16, 10]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(12, a.radius * (1 - prog * 0.72)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Visible blazing meteor hurtling down from upper-right sky!
      if (a.kind === 'meteor') {
        const startX = a.x + 210;
        const startY = a.y - 420;
        const mx = startX + (a.x - startX) * prog;
        const my = startY + (a.y - startY) * prog;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        // Fiery tail
        const tailGrad = ctx.createLinearGradient(mx, my, mx + 120, my - 240);
        tailGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        tailGrad.addColorStop(0.4, 'rgba(249, 115, 22, 0.75)');
        tailGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = 52;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + 120, my - 240);
        ctx.stroke();

        // Incandescent meteor core
        const coreGrad = ctx.createRadialGradient(mx, my, 4, mx, my, 44);
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.35, '#fef08a');
        coreGrad.addColorStop(0.7, '#f97316');
        coreGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(mx, my, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private drawAreaBursts(ctx: CanvasRenderingContext2D) {
    if (this.areas.length === 0) return;
    const fireImg = vfxSprites.get('fire');
    const waterImg = vfxSprites.get('water');
    const iceImg = vfxSprites.get('ice');
    const thunderImg = vfxSprites.get('thunder');
    const shadowImg = vfxSprites.get('shadow');

    for (const a of this.areas) {
      if (a.delay > 0) continue;
      const prog = 1 - Math.max(0, a.life / Math.max(0.01, a.maxLife));
      const { scale, alpha } = popHoldFade(prog);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (a.kind === 'blink_line' && a.x2 !== undefined && a.y2 !== undefined) {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 6 * (1 - prog);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x2, a.y2);
        ctx.stroke();
      } else if (a.kind === 'vortex') {
        // Crisp swirling Water Vortex sprite
        ctx.translate(a.x, a.y);
        ctx.rotate(this.elapsed * 2.2);
        if (waterImg) {
          const sz = a.radius * 2.25 * (0.94 + Math.sin(this.elapsed * 3) * 0.04);
          ctx.globalAlpha = Math.min(1, (a.life / a.maxLife) * 3.5) * 0.94;
          ctx.drawImage(waterImg, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, 0, a.radius * 0.85, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (a.kind === 'thunder') {
        ctx.translate(a.x, a.y);
        if (thunderImg) {
          const h = Math.max(260, a.radius * 3.4) * scale;
          const w = a.radius * 2.55 * scale;
          ctx.drawImage(thunderImg, -w / 2, -h * 0.84, w, h);
        } else {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 10 * alpha;
          ctx.beginPath();
          ctx.moveTo(0, -320);
          ctx.lineTo(0, 0);
          ctx.stroke();
        }
      } else if (a.kind === 'meteor') {
        ctx.translate(a.x, a.y);
        if (fireImg) {
          const sz = a.radius * 2.45 * scale;
          ctx.drawImage(fireImg, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(0, 0, a.radius * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (a.kind === 'frost') {
        ctx.translate(a.x, a.y);
        if (iceImg) {
          const sz = a.radius * 2.25 * scale;
          ctx.drawImage(iceImg, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, 0, a.radius * scale, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (a.kind === 'burst') {
        ctx.translate(a.x, a.y);
        if (shadowImg) {
          const sz = a.radius * 2.35 * scale;
          ctx.drawImage(shadowImg, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, 0, a.radius * scale, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (a.kind === 'necromancy') {
        ctx.translate(a.x, a.y);
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, a.radius * scale);
        grad.addColorStop(0, 'rgba(52, 211, 153, 0.45)');
        grad.addColorStop(0.65, 'rgba(16, 185, 129, 0.25)');
        grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, a.radius * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, a.radius * scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(-this.elapsed * 2.5);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, a.radius * 0.72 * scale, 0, Math.PI * 2);
        ctx.stroke();
      } else if (a.kind === 'cold_wind') {
        const ang = a.angle ?? 0;
        const len = a.length ?? 290;
        const width = a.width ?? 116;
        const lifeAlpha = Math.min(1, a.life / 0.8) * Math.min(1, (a.maxLife - a.life) * 4 + 0.35);
        ctx.globalAlpha = lifeAlpha;
        ctx.translate(a.x, a.y);
        ctx.rotate(ang);

        const windGrad = ctx.createLinearGradient(0, 0, len, 0);
        windGrad.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
        windGrad.addColorStop(0.6, 'rgba(103, 232, 249, 0.28)');
        windGrad.addColorStop(1, 'rgba(165, 243, 252, 0.08)');
        ctx.fillStyle = windGrad;
        ctx.beginPath();
        ctx.roundRect(0, -width / 2, len, width, 12);
        ctx.fill();

        ctx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Rushing wind streaks inside rectangle
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(0, -width / 2, len, width, 12);
        ctx.clip();
        ctx.globalCompositeOperation = 'lighter';
        for (let si = 0; si < 7; si++) {
          const offset = ((this.elapsed * 260 + si * 58) % (len + 80)) - 40;
          const sy = ((si - 3) / 3.2) * (width * 0.44);
          ctx.strokeStyle = si % 2 === 0 ? 'rgba(224, 242, 254, 0.8)' : 'rgba(34, 211, 238, 0.65)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(offset, sy);
          ctx.lineTo(offset + 52, sy + Math.sin(this.elapsed * 8 + si) * 4);
          ctx.stroke();
        }
        ctx.restore();
      } else if (a.kind === 'bone_aura_pulse') {
        ctx.translate(a.x, a.y);
        ctx.globalCompositeOperation = 'lighter';
        const rPulse = a.radius * (0.25 + prog * 0.75);
        const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, rPulse);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        grad.addColorStop(0.65, 'rgba(220, 38, 38, 0.34)');
        grad.addColorStop(1, 'rgba(248, 113, 113, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rPulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ff2a4b';
        ctx.lineWidth = 6 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, rPulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(this.elapsed * 4.5);
        ctx.strokeStyle = '#fecaca';
        ctx.lineWidth = 3 * alpha;
        ctx.setLineDash([24, 16]);
        ctx.beginPath();
        ctx.arc(0, 0, rPulse * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      } else if (a.kind === 'blood_rain_burst' || a.kind === 'ally_bone_spikes') {
        const isAllySpike = a.kind === 'ally_bone_spikes';
        const tipColor = isAllySpike ? '#10b981' : '#ef4444';
        const glowRgba = isAllySpike ? 'rgba(16, 185, 129, 0.48)' : 'rgba(239, 68, 68, 0.52)';
        const rise = prog < 0.24 ? prog / 0.24 : prog > 0.78 ? Math.max(0, (1 - prog) / 0.22) : 1;

        ctx.translate(a.x, a.y);

        // Cracked ground rupture ring beneath the bone spikes
        ctx.fillStyle = isAllySpike ? 'rgba(6, 78, 59, 0.58)' : 'rgba(69, 10, 10, 0.62)';
        ctx.strokeStyle = tipColor;
        ctx.lineWidth = 2.5 * alpha;
        ctx.beginPath();
        ctx.ellipse(0, 4, a.radius * 0.85, a.radius * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing burst aura under the erupting spikes
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const burstGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, a.radius * 0.85);
        burstGrad.addColorStop(0, glowRgba);
        burstGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = burstGrad;
        ctx.beginPath();
        ctx.arc(0, 0, a.radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 7 sharp jagged bone spikes erupting straight up from underground
        const seed = a.seed ?? 1.7;
        const spikeCount = 7;
        for (let si = 0; si < spikeCount; si++) {
          const frac = si / (spikeCount - 1) - 0.5; // -0.5 to +0.5
          const sx = frac * a.radius * 1.15 + Math.sin(seed + si * 3.1) * 8;
          const sy = Math.cos(seed + si * 2.3) * a.radius * 0.14;
          const tilt = frac * 0.42 + Math.sin(seed + si) * 0.12;
          const maxH = (si === 3 ? 86 : 56 + ((si * 19) % 24)) * (a.radius / 82);
          const h = Math.max(4, maxH * rise);
          const baseW = si === 3 ? 13 : 9.5;

          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(tilt);

          // Left bone facet (bright ivory)
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-baseW, 4);
          ctx.lineTo(0, -h);
          ctx.lineTo(0, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Right bone facet (shaded slate ivory)
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.lineTo(0, -h);
          ctx.lineTo(baseW, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Crimson/Emerald stained sharp spike tip
          ctx.fillStyle = tipColor;
          ctx.beginPath();
          ctx.moveTo(-baseW * 0.34, -h * 0.66);
          ctx.lineTo(0, -h);
          ctx.lineTo(baseW * 0.34, -h * 0.66);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.translate(a.x, a.y);
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, a.radius * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const pt of this.particles) {
      ctx.save();
      if (pt.additive) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = pt.alpha;

      if (pt.shape === 'ring') {
        const prog = 1 - pt.life / pt.maxLife;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.5, 8 * (1 - prog));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.28 + prog * 0.85), 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.shape === 'spark') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size * 1.4, -1.4, pt.size * 2.8, 2.8);
      } else if (pt.shape === 'petal') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 1.2, pt.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === 'diamond') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(0, -pt.size);
        ctx.lineTo(pt.size * 0.65, 0);
        ctx.lineTo(0, pt.size);
        ctx.lineTo(-pt.size * 0.65, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D) {
    ctx.textAlign = 'center';
    for (const ft of this.texts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${ft.size}px "Be Vietnam Pro", system-ui, sans-serif`;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
