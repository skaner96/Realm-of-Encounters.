import { requestQueuedImage } from './assetLoader.ts';
import { chibiAudio } from './audio.ts';
import {
  ANGEL_SWORD_NAME,
  ANGEL_SWORD_VISUAL_ID,
  computeEffectiveStats,
  createAngelSwordItem,
  drawLayeredHero,
  drawWeaponInHand,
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
  FOG_CELL_SIZE,
  FOG_COLS,
  FOG_ROWS,
  FOG_VISION_RADIUS,
  GRAVE_MAZE_PROPS,
  GRAVE_PROPS,
  GraveyardFogOfWar,
  SUB_BOSS_MAZE_X,
  SUB_BOSS_MAZE_Y,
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
  GODDESS_STATUE_RADIUS,
  GODDESS_STATUE_X,
  GODDESS_STATUE_Y,
  GRAVEYARD_GATE_Y,
  GRAVEYARD_H,
  GRAVEYARD_W,
} from './citadelRenderer.ts';
import {
  drawFarmFloor2D,
  drawRusticFarmGate2D,
  FARM_EXIT_GATE_X,
  FARM_EXIT_GATE_Y,
  FARM_GATE_CITADEL_X,
  FARM_GATE_CITADEL_Y,
  FARM_GATE_HALF_W,
  FARM_H,
  FARM_PIER_X,
  FARM_PIER_Y,
  FARM_PROPS,
  FARM_W,
  resolveFarmTerrainCollision,
} from './farmRenderer.ts';
import {
  drawSmithyBats2D,
  drawSmithyFloor2D,
  drawSmithyLighting2D,
  MINE_PORTAL_X,
  MINE_PORTAL_Y,
  resolveSmithyTerrainCollision,
  SMITHY_EXIT_GATE_X,
  SMITHY_EXIT_GATE_Y,
  SMITHY_GATE_CITADEL_X,
  SMITHY_GATE_CITADEL_Y,
  SMITHY_GATE_HALF_W,
  SMITHY_H,
  SMITHY_PROPS,
  SMITHY_W,
} from './smithyRenderer.ts';
import {
  drawBookshelf2D,
  drawStrawDummy2D,
  drawTrainingFloor2D,
  TRAINING_BOOKSHELF_INTERACT_RADIUS,
  TRAINING_BOOKSHELF_RADIUS,
  TRAINING_BOOKSHELF_X,
  TRAINING_BOOKSHELF_Y,
  TRAINING_DUMMY_SPAWNS,
  TRAINING_EXIT_GATE_X,
  TRAINING_EXIT_GATE_Y,
  TRAINING_GATE_CITADEL_X,
  TRAINING_GATE_CITADEL_Y,
  TRAINING_GATE_HALF_H,
  TRAINING_H,
  TRAINING_PROPS,
  TRAINING_W,
} from './trainingRenderer.ts';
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
  CORE_SKILL_IDS,
  generateRandomSkill,
  getAllSkillTemplates,
  getSkillTemplate,
  RARITY_INFO,
} from './skills.ts';
import {
  createEquipmentFromCatalog,
  evaluateSubSkillUnlock,
  fetchPublicMapJson,
  getAllCatalogItems,
  getSkillIdForBook,
  isSkillBookId,
  loadItemsCatalog,
  loadPublicMapsIndex,
  parseDropVfxFromVietnameseText,
  parseVfxFromVietnameseDesc,
  registerOrUpdateCatalogManual,
} from './itemsCatalog.ts';
import {
  readCustomManualStore,
  updateCustomManualPlayerState,
  type CustomManualJson,
  type CustomManualPlayerState,
} from './customManuals.ts';
import {
  createDropConvergeEvent,
  drawDropCinematicVignette,
  drawDropConvergeDragons,
  drawGroundFloorAura,
  drawGroundLootLightPillar,
  drawGroundWeaponOrGear,
  drawSegmentedFireDragon2D,
  getGroundRarityPalette,
  preloadDragonBodySprite,
  preloadDragonHeadSprite,
  type DropConvergeEvent,
} from './dropVfx.ts';
import { preloadAnimeTextures } from './animeTextures.ts';
import {
  drawDynamicMonster2D,
  drawDynamicSprite2D,
  drawDynamicTile2D,
  getDynamicVisualImageSrc,
  preloadDynamicVisual,
  shouldRemoveBgForVisual,
} from './dynamicRenderer.ts';
import {
  drawFlightDashAura,
  drawKeywordAreaVfx,
  drawKeywordProjectileVfx,
  drawMonsterStatusOverlays2D,
  drawPlayerBuffAura,
} from './keywordVfxRenderer.ts';
import {
  drawModularShape2D,
  isBarrierShapeKind,
  isStructureShapeKind,
} from './modularShapeRenderer.ts';
import { VfxEffectPool } from './vfxPool.ts';
import {
  CoopWorldClient,
  type CoopConnectionStatus,
  type CoopMonsterDeadEvent,
  type CoopMonsterHitEvent,
  type CoopPersonalLootEvent,
  type CoopTickEvent,
} from './coopClient.ts';
import {
  DEFAULT_APPEARANCE_FEMALE,
  DEFAULT_APPEARANCE_MALE,
} from './types.ts';
import type {
  ActivePlayerBuff,
  Afterimage,
  AreaEffect,
  BoneMaterials,
  BoneMaterialType,
  BossTelegraph,
  CameraViewMode,
  CharacterAppearance,
  CharacterGender,
  DynamicTileSpec,
  CharacterProfession,
  CompactEquipVisual,
  CoopWorldSnapshot,
  DroppedSkillOrb,
  EditorBrush,
  EditorMapJson,
  EditorMode,
  EditorPlacedItem,
  EquipSlotKey,
  EquipmentItem,
  EquippedSlot,
  FloatingText,
  ForgeActionResult,
  ForgeResources,
  GameZone,
  GemType,
  GraveProp,
  GroundDecal,
  HeroPose,
  HudSnapshot,
  KeywordVfxProfile,
  ModularStructureEntity,
  MonsterCorpse,
  MonsterSpawnDef,
  MonsterState,
  MonsterTier,
  OnlinePlayerSummary,
  OwnedSkill,
  Particle,
  PickupNotice,
  PlayerClone,
  PlayerState,
  PlayerStatsBreakdown,
  Projectile,
  RemoteMinionState,
  RemotePlayerState,
  ServerMonsterSnapshot,
  SkillRarity,
  SkillId,
  SkillTemplate,
  SlashArc,
  StatKey,
  SubSkillDef,
  SubSkillHotkey,
  SubSkillHudEntry,
  SummonedMinion,
  TeleportMapData,
  WorldChatMessage,
  WorldNpc,
} from './types.ts';
import {
  cellKey,
  cellToWorldCenter,
  createCustomEditorNpc,
  CUSTOM_MAP_H,
  CUSTOM_MAP_W,
  drawBlankMapFloor2D,
  drawCoordGridOverlay2D,
  drawCustomPortal2D,
  drawCustomWallOrTree2D,
  drawEditorGridOverlay2D,
  EDITOR_CELL_SIZE,
  getVariantDef,
  parseEditorMapJson,
  resolvePortalTargetZone,
  serializeEditorMapJson,
  worldToCell,
} from './mapEditor.ts';
import {
  createCitadelResidentNpcs,
  createFarmGatekeeperNpc,
  createGateGuardNpcs,
  createSmithyGatekeeperNpc,
  createSmithyMinerNpcs,
  drawCitadelResidentSprite,
  drawFarmGatekeeperSprite,
  drawGateGuardSprite,
  drawPatrolSoldierSprite,
  drawSmithyGatekeeperSprite,
  drawSmithyMinerSprite,
  drawNpcSpeechBubble,
  getInterNpcDialogue,
} from './npcs.ts';
import { renderFirstPersonScene } from './firstPersonRenderer.ts';
import {
  drawCustomNpcPartsCanvasLayer,
  getNpcSvgCanvasSprite,
  getPlayerSvgCanvasSprite,
  npcAppearanceToLegacyCustomAppearance,
  worldNpcToSvgAppearance,
} from './npcBridge.ts';
import {
  sanitizeCustomPartsList,
  type CustomNpcPart,
} from '../components/NpcAvatarSvg.tsx';
import { sanitizePlayerSave, type PlayerSaveData, type SavedMinion } from '../services/cloudSave.ts';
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
export const MAX_PARTICLE_POOL = 180;
export const MAX_PROJECTILE_POOL = 40;

export const WORLD_W = GRAVEYARD_W;
export const WORLD_H = GRAVEYARD_H;
const WALL_PAD = 58;
const HIT_DROP_CHANCE = 0.24;
const HIT_PITY_THRESHOLD = 6;
const DASH_MAX_COOLDOWN = 0.62;
const ANGEL_SWORD_GROUND_X = GODDESS_STATUE_X + 108;
const ANGEL_SWORD_GROUND_Y = GODDESS_STATUE_Y + 34;
const ANGEL_SWORD_PICKUP_RADIUS = 74;
const ANGEL_SKY_BEAM_INTERVAL = 10.0;
const ANGEL_WINGS_MAX_COOLDOWN = 1.0;
const SUB_BOSS_SPAWN_SEC = 180; // 3 minutes (Boss Vàng)
const BOSS_SPAWN_SEC = 300; // 5 minutes (Boss Đỏ)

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

function findClearMazePos(x: number, y: number, radius: number): { x: number; y: number } {
  let px = Math.max(90, Math.min(GRAVEYARD_W - 90, x));
  let py = Math.max(90, Math.min(GRAVEYARD_H - 90, y));
  for (let pass = 0; pass < 6; pass++) {
    let pushed = false;
    for (const prop of GRAVE_MAZE_PROPS) {
      const dx = px - prop.x;
      const dy = py - prop.y;
      const dist = Math.hypot(dx, dy);
      const minDist = prop.radius + radius + 12;
      if (dist < minDist) {
        const nx = dist > 0.01 ? dx / dist : Math.cos((pass + 1) * 1.1);
        const ny = dist > 0.01 ? dy / dist : Math.sin((pass + 1) * 1.1);
        px = prop.x + nx * minDist;
        py = prop.y + ny * minDist;
        pushed = true;
      }
    }
    px = Math.max(90, Math.min(GRAVEYARD_W - 90, px));
    py = Math.max(90, Math.min(GRAVEYARD_H - 90, py));
    if (!pushed) break;
  }
  return { x: Math.round(px), y: Math.round(py) };
}

function generateGraveyard100Spawns(): MonsterSpawnDef[] {
  const spawns: MonsterSpawnDef[] = [];
  const makeWhite = (id: number, x: number, y: number): MonsterSpawnDef => {
    const pos = findClearMazePos(x, y, 17);
    return {
      id,
      name: 'Bộ Xương Trắng',
      tier: 'normal',
      kind: 'raider',
      x: pos.x,
      y: pos.y,
      maxHp: 100,
      speed: 78,
      damage: 15,
      radius: 17,
      scale: 0.88,
      tint: 'rgba(226, 232, 240, 0.55)',
    };
  };
  const makeBlue = (id: number, x: number, y: number): MonsterSpawnDef => {
    const pos = findClearMazePos(x, y, 20);
    return {
      id,
      name: 'Ma Xương Kiếm',
      tier: 'elite',
      kind: 'raider',
      x: pos.x,
      y: pos.y,
      maxHp: 300,
      speed: 118,
      damage: 30,
      radius: 20,
      scale: 1.0,
      tint: 'rgba(96, 165, 250, 0.65)',
    };
  };

  let id = 1;
  // 1. Early path (West entry & winding approaches): 12 scattered White Skeletons (1–2–3 per spot)
  const earlyWhite: [number, number][] = [
    [325, 845],
    [340, 910],
    [255, 650],
    [255, 1080],
    [215, 360], [285, 395], // west-north dead end pair
    [225, 1345], [295, 1375], // west-south dead end pair
    [555, 760], [600, 825], [565, 920], // group of 3 right inside gate
    [580, 1020],
  ];
  for (const [x, y] of earlyWhite) {
    spawns.push(makeWhite(id++, x, y));
  }

  // 2. Mid path (Winding central labyrinth & dead ends): 31 White + 30 Blue Skeletons
  const midWhiteClusters: [number, number, number][] = [
    [640, 400, 3], // upper-west pocket
    [790, 380, 2],
    [640, 1270, 3], // lower-west pocket
    [820, 1275, 2],
    [1060, 420, 3], // upper corridor
    [1060, 860, 4], // central crossing
    [1090, 1300, 3], // lower corridor
    [1460, 280, 3], // north dead-end crypt vault
    [1400, 860, 4], // central S-curve
    [1380, 1320, 2], // south-center passage
    [1640, 1180, 2], // east-mid dead-end alcove
  ];
  for (const [cx, cy, count] of midWhiteClusters) {
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2;
      const rad = count > 1 ? 34 : 0;
      spawns.push(makeWhite(id++, cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad));
    }
  }

  // IDs 44..73: 30 Blue Skeletons in mid-labyrinth packs
  const midBlueClusters: [number, number, number][] = [
    [660, 500, 2],
    [720, 1520, 2],
    [1080, 220, 3],
    [1080, 930, 3],
    [1100, 1460, 2],
    [1460, 360, 3],
    [1560, 820, 4],
    [1410, 1080, 3],
    [1620, 1290, 3],
    [1810, 740, 2],
    [1820, 1080, 3],
  ];
  for (const [cx, cy, count] of midBlueClusters) {
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + 0.35;
      const rad = count > 1 ? 42 : 0;
      spawns.push(makeBlue(id++, cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad));
    }
  }

  // 3. Boss Vàng arena (SE): 10 White (id 74..83) + 5 Blue (id 84..88) + 1 Boss Vàng (id 99)
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const rad = i % 2 === 0 ? 132 : 165;
    spawns.push(makeWhite(id++, SUB_BOSS_MAZE_X + Math.cos(ang) * rad, SUB_BOSS_MAZE_Y + Math.sin(ang) * rad * 0.72));
  }
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + 0.4;
    spawns.push(makeBlue(id++, SUB_BOSS_MAZE_X + Math.cos(ang) * 95, SUB_BOSS_MAZE_Y + Math.sin(ang) * 76));
  }

  // 4. Boss Đỏ arena (NE Grand Tomb, spawns ONLY after Boss Vàng dies): 10 Blue (id 89..98) + 1 Boss Đỏ (id 100)
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const rad = i % 2 === 0 ? 150 : 186;
    spawns.push(makeBlue(id++, BOSS_SPAWN_X + Math.cos(ang) * rad, BOSS_SPAWN_Y + Math.sin(ang) * rad * 0.72));
  }

  const subPos = findClearMazePos(SUB_BOSS_MAZE_X, SUB_BOSS_MAZE_Y, 46);
  spawns.push({
    id: 99,
    name: 'Boss Vàng',
    tier: 'sub_boss',
    kind: 'captain',
    x: subPos.x,
    y: subPos.y,
    maxHp: 1200,
    speed: 112,
    damage: 55,
    radius: 46,
    scale: 2.64,
    tint: 'rgba(250, 204, 21, 0.92)',
  });

  const bossPos = findClearMazePos(BOSS_SPAWN_X, BOSS_SPAWN_Y, 58);
  spawns.push({
    id: 100,
    name: 'Boss Đỏ',
    tier: 'boss',
    kind: 'captain',
    x: bossPos.x,
    y: bossPos.y,
    maxHp: 2500,
    speed: 106,
    damage: 110,
    radius: 58,
    scale: 3.52,
    tint: 'rgba(239, 68, 68, 0.95)',
  });

  return spawns;
}

const GRAVEYARD_BOSS_RED_ESCORT_IDS = [89, 90, 91, 92, 93, 94, 95, 96, 97, 98];
const GRAVEYARD_100_SPAWNS = generateGraveyard100Spawns();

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
  private dropShakeTimer = 0;
  private dropShakeDuration = 0;
  private dropShakeMag = 0;
  private dropConvergeEffects: DropConvergeEvent[] = [];
  private dropZoomFactor = 1;
  private dropZoomTarget = 1;
  private dropZoomHoldTimer = 0;
  private dropCamBlend = 0;
  private dropCamTargetX = 0;
  private dropCamTargetY = 0;
  private dropVignetteIntensity = 0;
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
  private swordSwingDuration = 0.28;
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
  private farmGateOpen = 0;
  private smithyGateOpen = 0;
  private trainingGateOpen = 0;
  private transitionPhase: 'none' | 'out' | 'in' = 'none';
  private transitionAlpha = 0;
  private pendingZone: GameZone | null = null;
  private pendingPortalTarget: { x?: number; y?: number } | null = null;
  private safeWarnTimer = 0;
  private editorActive = false;
  private editorMode: EditorMode = 'overlay';
  private editorReturnZone: GameZone = 'citadel';
  private editorBrush: EditorBrush = {
    tool: 'tree',
    variant: 'green_tree',
    portalTarget: 'citadel',
  };
  private editorHoverCell: { c: number; r: number } | null = null;
  private customWorldW = CUSTOM_MAP_W;
  private customWorldH = CUSTOM_MAP_H;
  private customCellSize = EDITOR_CELL_SIZE;
  private customSpawnCell: { c: number; r: number } | null = null;
  private customMapName: string | null = null;
  private customPortalFetching = false;
  private customMapsByZone: Partial<Record<GameZone, Map<string, EditorPlacedItem>>> = {};
  private customTilesByZone: Partial<Record<GameZone, DynamicTileSpec[]>> = {};
  private customPropsByZone: Partial<
    Record<GameZone, { prop: GraveProp; item: EditorPlacedItem }[]>
  > = {};
  private customPortalsByZone: Partial<
    Record<
      GameZone,
      {
        id: number;
        c: number;
        r: number;
        x: number;
        y: number;
        to: GameZone;
        targetMapRaw?: string;
        targetX?: number;
        targetY?: number;
        label?: string;
      }[]
    >
  > = {};
  private customNpcsByZone: Partial<Record<GameZone, WorldNpc[]>> = {};
  private customNpcPartsByZone: Partial<Record<GameZone, CustomNpcPart[]>> = {};
  private customPortalCooldown = 0;
  private autoCitadelPortals: {
    id: number;
    mapId: string;
    file: string;
    name: string;
    c: number;
    r: number;
    x: number;
    y: number;
    isExplicitPos: boolean;
  }[] = [];
  private lastEnteredCitadelPortal: {
    file: string;
    citadelX: number;
    citadelY: number;
    name: string;
  } | null = null;
  private showCoordGrid = false;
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
  private farmGatekeeper: WorldNpc = createFarmGatekeeperNpc();
  private smithyGatekeeper: WorldNpc = createSmithyGatekeeperNpc();
  private smithyWorkers: WorldNpc[] = createSmithyMinerNpcs();
  private farmGateNotice: HudSnapshot['farmGateNotice'] = null;
  private farmGateDeniedCooldown = false;
  private smithyGateDeniedCooldown = false;
  private minePortalCooldown = false;
  private activeWorkerNoticeId: number | null = null;
  private drops: DroppedSkillOrb[] = [];
  private itemImageCache = new Map<string, HTMLImageElement>();
  private itemImageReady = new Map<string, boolean>();
  private afterimages: Afterimage[] = [];
  private slashes: SlashArc[] = [];
  private projectiles: Projectile[] = [];
  private projectilePool: Projectile[] = Array.from({ length: MAX_PROJECTILE_POOL }, () => ({
    id: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: 10,
    damage: 0,
    color: '#ffffff',
    glow: '#ffffff',
    life: 0,
    maxLife: 1,
    pierce: false,
    homing: false,
    kind: 'arrow',
    hitIds: new Set<number>(),
    trail: [],
  }));
  private areas: AreaEffect[] = [];
  private modularStructures: ModularStructureEntity[] = [];
  private playerHiddenInShelter = false;
  private modularStructIdSeq = 1;
  private decals: GroundDecal[] = [];
  private particles: Particle[] = [];
  private particlePool: Particle[] = Array.from({ length: MAX_PARTICLE_POOL }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 3,
    color: '#ffffff',
    alpha: 1,
    life: 0,
    maxLife: 1,
  }));
  private texts: FloatingText[] = [];
  private vfxPool = new VfxEffectPool();

  private slots: (EquippedSlot | null)[] = [null, null, null, null, null];
  private bookSlotCooldowns: [number, number] = [0, 0];
  private bookSlotMaxCooldowns: [number, number] = [1, 1];
  private skillCastCounts: Record<string, number> = {};
  private subSkillCooldowns: Record<string, number> = {};
  private subSkillMaxCooldowns: Record<string, number> = {};
  private subSkillBindings: Partial<Record<SubSkillHotkey, string>> = {};
  private subSkillAutoCombo: Record<string, boolean> = {};
  private unlockedSkillIds = new Set<string>();
  private giangLongUsedSubIds = new Set<string>();
  private pendingAutoComboQueue: {
    subSkillId: string;
    timer: number;
    targetWorld?: { x: number; y: number };
  }[] = [];
  private activeBuffs: ActivePlayerBuff[] = [];
  private heroFlightTimer = 0;
  private heroFlightDuration = 0;
  private heroFlightZ = 0;
  private heroFlightColor = '#38bdf8';
  private heroFlightGlow = '#fef08a';
  private heroDragonRideActive = false;
  private heroDragonRideAngle = 0;
  private heroDragonRideDmg = 0;
  private heroDragonRideVfx: KeywordVfxProfile | null = null;
  private heroDragonRideHitCd = new Map<number, number>();
  private heroDragonRidePhase = 0;
  private heroDragonRideMountTimer = 0;
  private giantDragonSweeps: {
    x: number;
    y: number;
    angle: number;
    speed: number;
    halfWidth: number;
    maxDist: number;
    traveled: number;
    damage: number;
    vfx: KeywordVfxProfile;
    hitIds: Set<number>;
    phase: number;
  }[] = [];
  private speedTrails: {
    x: number;
    y: number;
    angle: number;
    length: number;
    halfWidth: number;
    life: number;
    maxLife: number;
  }[] = [];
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
  private nearGoddessStatue = false;
  private nearAngelSword = false;
  private angelSkyBeamTimer = ANGEL_SKY_BEAM_INTERVAL;
  private angelWingsCooldownLeft = 0;
  private angelSkyBeams: {
    x: number;
    y: number;
    life: number;
    maxLife: number;
    width: number;
    followPlayer?: boolean;
    isTeleport?: boolean;
  }[] = [];
  private blacksmithExitGuard = false;
  private forgeOpenSeq = 0;
  private nearBookshelf = false;
  private bookshelfOpenSeq = 0;

  private nextId = 1;
  private kills = 0;
  private dropsCollected = 0;
  private playerDead = false;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private conqueredMaps: { graveyard: boolean } = { graveyard: false };
  private graveyardQuest: {
    killedIds: number[];
    subBossDefeated: boolean;
    bossDefeated: boolean;
    victoryCutsceneDone?: boolean;
    constructionCutsceneDone?: boolean;
    fogBits?: string;
  } = {
    killedIds: [],
    subBossDefeated: false,
    bossDefeated: false,
    victoryCutsceneDone: false,
    constructionCutsceneDone: false,
    fogBits: '',
  };
  private fogOfWar = new GraveyardFogOfWar(GRAVEYARD_W, GRAVEYARD_H);
  private fogFadeAlpha = 1;
  private cutscenePhase: 'none' | 'boss_quake' | 'victory_soldiers' | 'victory_villagers' | 'construction' = 'none';
  private cutsceneTimer = 0;
  private cutsceneDuration = 0;
  private cutsceneHoldStarted = false;
  private cutsceneHoldTimer = 0;
  private cutsceneBossX = BOSS_SPAWN_X;
  private cutsceneBossY = BOSS_SPAWN_Y;
  private cutsceneFocusX = BOSS_SPAWN_X;
  private cutsceneFocusY = BOSS_SPAWN_Y;
  private cutsceneNpcs: WorldNpc[] = [];
  private cutsceneTargets = new Map<number, { x: number; y: number; propId?: number; hopPhase: number }>();
  private mazeDismantleProgress = new Map<number, number>();
  private onConquestComplete?: () => void;

  // Performance telemetry (smoothed real FPS) & cached camera culling rect
  private fpsValue = 60;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private cullLeft = -200;
  private cullTop = -200;
  private cullRight = 3000;
  private cullBottom = 1920;

  public getFps(): number {
    return this.fpsValue;
  }

  public getNetworkPingMs(): number | null {
    return this.coopClient?.getPingMs() ?? null;
  }

  private getRenderDpr(): number {
    const raw = window.devicePixelRatio || 1;
    const isMobileLike =
      window.matchMedia?.('(pointer: coarse)').matches ||
      Math.min(window.innerWidth || 0, window.innerHeight || 0) <= 900;
    return isMobileLike ? Math.min(raw, 1.25) : Math.min(raw, 2);
  }

  public isInCullRect(wx: number, wy: number, pad = 120): boolean {
    return (
      wx + pad >= this.cullLeft &&
      wx - pad <= this.cullRight &&
      wy + pad >= this.cullTop &&
      wy - pad <= this.cullBottom
    );
  }

  public isMonsterCurrentlyVisible(m: MonsterState): boolean {
    const isUnconqueredGrave = this.zone === 'graveyard' && !this.conqueredMaps.graveyard;
    if (!isUnconqueredGrave || this.fogFadeAlpha <= 0.25) return true;
    return this.fogOfWar.isPointVisible(
      m.x,
      m.y,
      this.player.x,
      this.player.y,
      FOG_VISION_RADIUS,
      Math.max(22, m.radius * 0.75)
    );
  }

  public renderMinimapToCanvas(canvas: HTMLCanvasElement) {
    if (this.zone !== 'graveyard' || this.conqueredMaps.graveyard) return;
    const size = canvas.width;
    if (size <= 0) return;
    const mctx = canvas.getContext('2d');
    if (!mctx) return;
    const props = this.getCurrentGraveProps();
    this.fogOfWar.updateVisibility(this.player.x, this.player.y, FOG_VISION_RADIUS, props);
    const visibleEnemies: { x: number; y: number; tier: MonsterState['tier'] }[] = [];
    for (let i = 0; i < this.monsters.length; i++) {
      const m = this.monsters[i];
      if (!m.alive) continue;
      if (this.isMonsterCurrentlyVisible(m)) {
        visibleEnemies.push({ x: m.x, y: m.y, tier: m.tier });
      }
    }
    this.fogOfWar.renderMinimap(
      mctx,
      size,
      this.player.x,
      this.player.y,
      FOG_VISION_RADIUS,
      props,
      visibleEnemies
    );
  }

  public setOnConquestComplete(cb: () => void) {
    this.onConquestComplete = cb;
  }

  public isGraveyardConquered(): boolean {
    return this.conqueredMaps.graveyard;
  }

  private isCoopActiveInCurrentZone(): boolean {
    if (!this.coopClient?.isConnected()) return false;
    // Unconquered Graveyard runs as a solo instance until Boss Đỏ & cutscenes finish
    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) return false;
    return true;
  }

  private getCurrentGraveProps() {
    if (!this.conqueredMaps.graveyard || this.cutscenePhase === 'construction') {
      return GRAVE_MAZE_PROPS;
    }
    return GRAVE_PROPS;
  }

  private initMonstersForZone() {
    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) {
      const killedSet = new Set(this.graveyardQuest.killedIds);
      const subDead = this.graveyardQuest.subBossDefeated || killedSet.has(99);
      const bossDead = this.graveyardQuest.bossDefeated || killedSet.has(100);
      this.graveyardQuest.subBossDefeated = subDead;
      this.graveyardQuest.bossDefeated = bossDead;
      this.fogFadeAlpha = this.cutscenePhase === 'none' ? 1 : 0;
      const list: MonsterState[] = [];
      for (const def of GRAVEYARD_100_SPAWNS) {
        const isRedGroup = def.id === 100 || GRAVEYARD_BOSS_RED_ESCORT_IDS.includes(def.id);
        if (isRedGroup && !subDead) continue;
        if (killedSet.has(def.id)) continue;
        const m = this.spawnMonster(def);
        m.respawnTimer = 999999;
        list.push(m);
      }
      this.monsters = list;
      this.subBossSpawned = !subDead;
      this.bossSpawned = subDead && !bossDead;
      // Resume interrupted cutscene if Boss Đỏ was already defeated on reload
      if (bossDead && this.cutscenePhase === 'none') {
        if (!this.graveyardQuest.victoryCutsceneDone) {
          this.startVictorySoldiersCutscene(BOSS_SPAWN_X, BOSS_SPAWN_Y);
        } else if (!this.graveyardQuest.constructionCutsceneDone) {
          this.startConstructionCutscene();
        } else {
          this.finishGraveyardConquest();
        }
      }
    } else if (this.zone === 'farm' || this.zone === 'smithy') {
      this.fogOfWar.revealAll();
      this.fogFadeAlpha = 0;
      this.monsters = [];
    } else if (this.zone === 'training') {
      this.fogOfWar.revealAll();
      this.fogFadeAlpha = 0;
      this.monsters = TRAINING_DUMMY_SPAWNS.map((def) => ({
        ...this.spawnMonster(def),
        isTrainingDummy: true,
        isSparringDummy: def.isSparringDummy,
        dummyAttackTimer: def.isSparringDummy ? 1.8 : 0,
        dummyTotalDamage: 0,
        dummyWindowDamage: 0,
        dummyWindowStart: 0,
        dummyLastHitAt: 0,
        dummyDps: 0,
        dummyIdleResetTimer: 0,
        dummyHealTimer: 0,
      }));
    } else if (this.zone === 'custom') {
      this.fogOfWar.revealAll();
      this.fogFadeAlpha = 0;
      this.monsters = [];
    } else {
      this.fogOfWar.revealAll();
      this.fogFadeAlpha = 0;
      this.monsters = MONSTER_SPAWNS.map((def) => this.spawnMonster(def));
    }
    this.rebuildCustomZoneEntities(this.zone);
    this.syncCustomMonstersInCurrentZone();
  }

  // Co-op real-time multiplayer state
  private playerName = 'Hiệp Sĩ';
  private playerGender: CharacterGender = 'male';
  private playerAppearance: CharacterAppearance = DEFAULT_APPEARANCE_MALE;
  private playerProfession: CharacterProfession = 'adventurer';
  private coopClient: CoopWorldClient | null = null;
  private coopStatus: CoopConnectionStatus = 'disconnected';
  private selfCoopUid = '';
  private remotePlayers = new Map<string, RemotePlayerState & { rx: number; ry: number }>();
  private monsterNetTargets = new Map<
    number,
    { tx: number; ty: number; vx: number; vy: number; facing: 1 | -1; aiState: MonsterState['aiState'] }
  >();
  private chatHistory: WorldChatMessage[] = [];
  private localChatText = '';
  private localChatTimer = 0;
  private lastEquipHash = '';
  private coopSyncAccum = 0;
  private onOnlineStateChange?: (state: {
    status: CoopConnectionStatus;
    players: OnlinePlayerSummary[];
    chat: WorldChatMessage[];
  }) => void;
  private onQuotaExceeded?: () => void;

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
      idle: loadHeroPose('idle', '/sprites/hero_idle.png', 0),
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
    preloadAnimeTextures();
    void preloadDragonHeadSprite();
    void preloadDragonBodySprite();
    void loadItemsCatalog().then(() => {
      this.restoreCustomManualState();
      this.emitHud();
    });
    void this.refreshAutoCitadelPortals();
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
      profession: this.playerProfession,
    };
  }

  private getActiveBuffBonuses(): {
    atkPct: number;
    atkSpdPct: number;
    spdPct: number;
    lifestealPct: number;
    manaStealPct: number;
  } {
    let atkPct = 0;
    let atkSpdPct = 0;
    let spdPct = 0;
    let lifestealPct = 0;
    let manaStealPct = 0;
    for (let i = 0; i < this.activeBuffs.length; i++) {
      const b = this.activeBuffs[i];
      atkPct += b.atkPct;
      atkSpdPct += b.atkSpdPct;
      spdPct += b.spdPct;
      lifestealPct += b.lifestealPct;
      manaStealPct += b.manaStealPct ?? 0;
    }
    return { atkPct, atkSpdPct, spdPct, lifestealPct, manaStealPct };
  }

  private isPlayerUnstoppable(): boolean {
    for (let i = 0; i < this.activeBuffs.length; i++) {
      const b = this.activeBuffs[i];
      if (b.unstoppable || b.buffKind === 'unstoppable') return true;
    }
    return false;
  }

  private getActiveShieldTotals(): { shieldHp: number; shieldMaxHp: number } {
    let shieldHp = 0;
    let shieldMaxHp = 0;
    for (let i = 0; i < this.activeBuffs.length; i++) {
      const b = this.activeBuffs[i];
      if ((b.shieldHp ?? 0) > 0) {
        shieldHp += b.shieldHp ?? 0;
        shieldMaxHp += b.shieldMaxHp ?? b.shieldHp ?? 0;
      }
    }
    return { shieldHp: Math.round(shieldHp), shieldMaxHp: Math.round(shieldMaxHp) };
  }

  private getEffectiveStats(): PlayerStatsBreakdown {
    const base = computeEffectiveStats(this.player, this.equippedGear);
    if (this.activeBuffs.length === 0) return base;
    const bonus = this.getActiveBuffBonuses();
    return {
      ...base,
      atk: Math.round(base.atk * (1 + bonus.atkPct / 100)),
      int: Math.round(base.int * (1 + bonus.atkPct / 100)),
      spd: Math.round(base.spd * (1 + bonus.spdPct / 100)),
    };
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
    this.initMonstersForZone();
    this.corpses = [];
    this.clones = [];
    this.minions = [];
    this.gateGuards = this.conqueredMaps.graveyard ? createGateGuardNpcs() : [];
    this.citadelResidents = createCitadelResidentNpcs();
    this.farmGatekeeper = createFarmGatekeeperNpc();
    this.smithyGatekeeper = createSmithyGatekeeperNpc();
    this.smithyWorkers = createSmithyMinerNpcs();
    this.farmGateNotice = null;
    this.farmGateDeniedCooldown = false;
    this.smithyGateDeniedCooldown = false;
    this.minePortalCooldown = false;
    this.activeWorkerNoticeId = null;
    this.drops = [];
    this.afterimages = [];
    this.slashes = [];
    this.clearProjectilesPooled();
    this.areas = [];
    this.modularStructures = [];
    this.playerHiddenInShelter = false;
    this.decals = [];
    this.clearParticlesPooled();
    this.vfxPool.clear();
    this.texts = [];
    this.activeBuffs = [];
    this.pendingAutoComboQueue = [];
    this.heroFlightTimer = 0;
    this.heroFlightDuration = 0;
    this.heroFlightZ = 0;
    this.resetDragonRideState();
    this.giantDragonSweeps = [];
    this.speedTrails = [];
    this.kills = 0;
    this.playerDead = false;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.dropShakeTimer = 0;
    this.dropShakeDuration = 0;
    this.dropShakeMag = 0;
    this.dropConvergeEffects = [];
    this.resetDropCameraState();
    this.screenFlash = 0;
    this.zoomPunch = 0;
    this.skyDarken = 0;
    this.heroJumpZ = 0;
    this.heroJumpVz = 0;
    this.heroCastTimer = 0;
    this.swordSwingTimer = 0;
    this.swordSwingDuration = 0.28;
    this.matchElapsed = 0;
    this.subBossSpawned = false;
    this.bossSpawned = false;
    this.subBossCountdown = SUB_BOSS_SPAWN_SEC;
    this.bossCountdown = BOSS_SPAWN_SEC;
    this.bossTelegraphs = [];
    this.boneAuraActiveTimer = 0;
    this.goddessHealTickTimer = 0;
    this.angelSkyBeamTimer = ANGEL_SKY_BEAM_INTERVAL;
    this.angelWingsCooldownLeft = 0;
    this.angelSkyBeams = [];
    this.nearAngelSword = false;
    this.cutscenePhase = 'none';
    this.cutsceneTimer = 0;
    this.cutsceneHoldStarted = false;
    this.cutsceneHoldTimer = 0;
    this.cutsceneNpcs = [];
    this.cutsceneTargets.clear();
    this.mazeDismantleProgress.clear();
    if (!keepBag) {
      this.conqueredMaps = { graveyard: false };
      this.graveyardQuest = {
        killedIds: [],
        subBossDefeated: false,
        bossDefeated: false,
        victoryCutsceneDone: false,
        constructionCutsceneDone: false,
        fogBits: '',
      };
      this.fogOfWar.reset();
      this.fogFadeAlpha = 1;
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
      this.skillCastCounts = {};
      this.subSkillCooldowns = {};
      this.subSkillMaxCooldowns = {};
      this.subSkillBindings = {};
      this.subSkillAutoCombo = {};
      this.unlockedSkillIds.clear();
      this.giangLongUsedSubIds.clear();
      this.restoreCustomManualState();
      this.npcChatCooldown = 12 + Math.random() * 8;
      this.equipBag = [];
      this.forgeResources = createInitialForgeResources();
      this.boneMaterials = { white: 10, blue: 10, gold: 10, red: 10 };
      this.dropsCollected = 0;
      this.recentNotice = null;
      this.noticeTimer = 0;
      const initialStats = this.getEffectiveStats();
      this.player.hp = initialStats.maxHp;
      this.player.mp = initialStats.maxMp;
    } else {
      const stats = this.getEffectiveStats();
      this.player.hp = stats.maxHp;
      this.player.mp = stats.maxMp;
    }
    this.paused = false;
    this.zone = 'citadel';
    this.nearBlacksmith = false;
    this.nearBookshelf = false;
    this.blacksmithExitGuard = false;
    this.gateOpen = 0;
    this.farmGateOpen = 0;
    this.smithyGateOpen = 0;
    this.trainingGateOpen = 0;
    this.transitionPhase = 'none';
    this.transitionAlpha = 0;
    this.pendingZone = null;
    this.pendingPortalTarget = null;
    this.cameraFreePan = false;
    this.updateMinZoom();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.clampCamera();
    this.resetFirstPersonCamera(this.player.aimAngle);
    this.pointerWorld.x = this.player.x + Math.cos(this.player.aimAngle) * 120;
    this.pointerWorld.y = this.player.y + Math.sin(this.player.aimAngle) * 120;
    this.emitHud();
    void this.refreshAutoCitadelPortals(true);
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

    const minions: SavedMinion[] = this.minions
      .filter((m) => !m.isTemporary)
      .map((m) => ({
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
        profession: p.profession,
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
      skillCastCounts: { ...this.skillCastCounts },
      subSkillBindings: { ...this.subSkillBindings },
      subSkillAutoCombo: { ...this.subSkillAutoCombo },
      giangLongUsedSubIds: Array.from(this.giangLongUsedSubIds).slice(0, 8),
      conqueredMaps: { ...this.conqueredMaps },
      graveyardQuest: {
        killedIds: [...this.graveyardQuest.killedIds],
        subBossDefeated: this.graveyardQuest.subBossDefeated,
        bossDefeated: this.graveyardQuest.bossDefeated,
        victoryCutsceneDone: Boolean(this.graveyardQuest.victoryCutsceneDone),
        constructionCutsceneDone: Boolean(this.graveyardQuest.constructionCutsceneDone),
        fogBits: this.conqueredMaps.graveyard ? '' : this.fogOfWar.serializeHex(),
      },
    };
  }

  public applyCloudSave(rawSave: PlayerSaveData) {
    const save = sanitizePlayerSave(rawSave);
    this.conqueredMaps = save.conqueredMaps
      ? { graveyard: Boolean(save.conqueredMaps.graveyard) }
      : { graveyard: false };
    this.graveyardQuest = save.graveyardQuest
      ? {
          killedIds: Array.isArray(save.graveyardQuest.killedIds) ? [...save.graveyardQuest.killedIds] : [],
          subBossDefeated: Boolean(save.graveyardQuest.subBossDefeated),
          bossDefeated: Boolean(save.graveyardQuest.bossDefeated),
          victoryCutsceneDone: Boolean(save.graveyardQuest.victoryCutsceneDone),
          constructionCutsceneDone: Boolean(save.graveyardQuest.constructionCutsceneDone),
          fogBits: typeof save.graveyardQuest.fogBits === 'string' ? save.graveyardQuest.fogBits : '',
        }
      : {
          killedIds: [],
          subBossDefeated: false,
          bossDefeated: false,
          victoryCutsceneDone: false,
          constructionCutsceneDone: false,
          fogBits: '',
        };
    if (this.conqueredMaps.graveyard) {
      this.fogOfWar.revealAll();
      this.fogFadeAlpha = 0;
    } else {
      this.fogOfWar.loadHex(this.graveyardQuest.fogBits);
      this.fogFadeAlpha = 1;
    }
    this.cutscenePhase = 'none';
    this.cutsceneTimer = 0;
    this.cutsceneHoldStarted = false;
    this.cutsceneHoldTimer = 0;
    this.cutsceneNpcs = [];
    this.cutsceneTargets.clear();
    this.mazeDismantleProgress.clear();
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
    this.playerProfession =
      ch.profession === 'farmer'
        ? 'farmer'
        : ch.profession === 'blacksmith'
          ? 'blacksmith'
          : 'adventurer';
    this.player.profession = this.playerProfession;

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
    this.skillCastCounts = save.skillCastCounts ? { ...save.skillCastCounts } : {};
    this.subSkillBindings = save.subSkillBindings ? { ...save.subSkillBindings } : {};
    this.subSkillAutoCombo = save.subSkillAutoCombo ? { ...save.subSkillAutoCombo } : {};
    this.giangLongUsedSubIds = new Set(
      Array.isArray(save.giangLongUsedSubIds) ? save.giangLongUsedSubIds.slice(0, 8) : []
    );
    this.subSkillCooldowns = {};
    this.subSkillMaxCooldowns = {};
    this.pendingAutoComboQueue = [];
    this.activeBuffs = [];
    this.heroFlightTimer = 0;
    this.heroFlightZ = 0;
    this.resetDragonRideState();

    this.kills = save.progress.kills;
    this.dropsCollected = save.progress.dropsCollected;
    this.matchElapsed = save.progress.matchElapsed;
    this.zone =
      save.progress.zone === 'graveyard'
        ? 'graveyard'
        : save.progress.zone === 'farm'
          ? 'farm'
          : save.progress.zone === 'smithy'
            ? 'smithy'
            : save.progress.zone === 'training'
              ? 'training'
              : 'citadel';
    this.playerDead = false;

    if (this.zone === 'citadel') {
      this.player.x = CITADEL_W / 2;
      this.player.y = CITADEL_H / 2 + 80;
    } else if (this.zone === 'farm') {
      this.player.x = FARM_EXIT_GATE_X;
      this.player.y = FARM_EXIT_GATE_Y + 95;
    } else if (this.zone === 'smithy') {
      this.player.x = SMITHY_EXIT_GATE_X;
      this.player.y = SMITHY_EXIT_GATE_Y - 76;
    } else if (this.zone === 'training') {
      this.player.x = TRAINING_EXIT_GATE_X - 115;
      this.player.y = TRAINING_EXIT_GATE_Y;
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
      if (rawDt > 0 && rawDt < 1) {
        this.fpsFrames++;
        this.fpsAccum += rawDt;
        if (this.fpsAccum >= 0.4) {
          this.fpsValue = Math.max(1, Math.min(240, Math.round(this.fpsFrames / this.fpsAccum)));
          this.fpsFrames = 0;
          this.fpsAccum = 0;
        }
      }
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      try {
        this.update(dt);
        this.render();
      } catch (err) {
        console.error('Game engine loop error:', err);
      }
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
    const dpr = this.getRenderDpr();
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
    return this.zone === 'citadel'
      ? CITADEL_W
      : this.zone === 'farm'
        ? FARM_W
        : this.zone === 'smithy'
          ? SMITHY_W
          : this.zone === 'training'
            ? TRAINING_W
            : this.zone === 'custom'
              ? this.customWorldW
              : GRAVEYARD_W;
  }

  private getWorldH(): number {
    return this.zone === 'citadel'
      ? CITADEL_H
      : this.zone === 'farm'
        ? FARM_H
        : this.zone === 'smithy'
          ? SMITHY_H
          : this.zone === 'training'
            ? TRAINING_H
            : this.zone === 'custom'
              ? this.customWorldH
              : GRAVEYARD_H;
  }

  private getActiveCellSize(): number {
    return this.zone === 'custom' ? this.customCellSize : EDITOR_CELL_SIZE;
  }

  private getWallPad(): number {
    if (this.zone === 'custom') {
      return Math.min(WALL_PAD, Math.max(12, Math.floor(this.customCellSize * 0.28)));
    }
    return WALL_PAD;
  }

  private getCustomPropsForZone(zone: GameZone = this.zone): GraveProp[] {
    const entries = this.customPropsByZone[zone];
    if (!entries || entries.length === 0) return [];
    return entries.map((e) => e.prop);
  }

  private getCurrentProps() {
    const base =
      this.zone === 'citadel'
        ? CITADEL_PROPS
        : this.zone === 'farm'
          ? FARM_PROPS
          : this.zone === 'smithy'
            ? SMITHY_PROPS
            : this.zone === 'training'
              ? TRAINING_PROPS
              : this.zone === 'custom'
                ? []
                : this.getCurrentGraveProps();
    const custom = this.getCustomPropsForZone(this.zone);
    return custom.length > 0 ? [...base, ...custom] : base;
  }

  private hasCustomMonstersInZone(zone: GameZone = this.zone): boolean {
    if (this.monsters.some((m) => m.alive && m.isCustomPlaced)) return true;
    const map = this.customMapsByZone[zone];
    if (!map) return false;
    for (const item of map.values()) {
      if (item.t === 'monster') return true;
    }
    return false;
  }

  private isZoneSafeForCombat(): boolean {
    if (this.zone === 'custom' || this.zone === 'training') return false;
    if (this.zone === 'graveyard') return false;
    return !this.hasCustomMonstersInZone(this.zone);
  }

  private isCombatZoneActive(): boolean {
    return !this.isZoneSafeForCombat();
  }

  private updateMinZoom() {
    const w = this.getWorldW();
    const h = this.getWorldH();
    if (this.editorActive) {
      const fitAll = Math.min(this.viewW / w, this.viewH / h) * 0.85;
      this.minZoom = Math.max(0.22, Math.min(0.85, fitAll));
      const topZoom = Math.max(this.maxZoom, 2.8);
      if (this.zoom < this.minZoom) this.zoom = this.minZoom;
      if (this.zoom > topZoom) this.zoom = topZoom;
      return;
    }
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
    if ((this.paused && !this.editorActive) || this.viewMode === 'firstperson') return;
    this.updateMinZoom();
    const prevZoom = this.zoom;
    const topZoom = this.editorActive ? Math.max(this.maxZoom, 2.8) : this.maxZoom;
    const nextZoom = Math.max(this.minZoom, Math.min(topZoom, prevZoom * factor));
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

  public resetEditorView() {
    if (!this.editorActive || this.viewMode === 'firstperson') return;
    const w = this.getWorldW();
    const h = this.getWorldH();
    this.updateMinZoom();
    const fitZoom = Math.min(this.viewW / w, this.viewH / h) * 0.9;
    const defaultZoom = w < 1000 || h < 1000 ? fitZoom : Math.max(fitZoom, 0.88);
    const topZoom = Math.max(this.maxZoom, 2.8);
    this.zoom = Math.max(this.minZoom, Math.min(topZoom, defaultZoom));
    this.camX = w / 2;
    this.camY = h / 2;
    this.clampCamera();
    this.updatePointerWorld();
  }

  public panCameraBy(dxScreen: number, dyScreen: number) {
    if ((this.paused && !this.editorActive) || this.viewMode === 'firstperson') return;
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
      this.attackingHold = false;
      this.lastPointerX = null;
    }
    this.syncCoopState(true);
  }

  public setOnOnlineStateChange(
    cb?: (state: {
      status: CoopConnectionStatus;
      players: OnlinePlayerSummary[];
      chat: WorldChatMessage[];
    }) => void
  ) {
    this.onOnlineStateChange = cb;
    this.emitOnlineState();
  }

  public setCharacterIdentity(
    name: string,
    gender: CharacterGender,
    appearance?: CharacterAppearance,
    triggerSync = true,
    profession?: CharacterProfession
  ) {
    const clean = name.trim().slice(0, 20);
    if (clean.length >= 2) {
      this.playerName = clean;
    }
    this.playerGender = gender === 'female' ? 'female' : 'male';
    if (appearance) {
      this.playerAppearance = appearance;
    } else if (!this.playerAppearance) {
      this.playerAppearance = this.playerGender === 'female' ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE;
    }
    if (profession) {
      this.playerProfession =
        profession === 'farmer'
          ? 'farmer'
          : profession === 'blacksmith'
            ? 'blacksmith'
            : 'adventurer';
      this.player.profession = this.playerProfession;
    }
    if (triggerSync) {
      this.syncCoopState(true);
    }
    this.emitOnlineState();
  }

  public setProfession(prof: CharacterProfession) {
    this.playerProfession =
      prof === 'farmer'
        ? 'farmer'
        : prof === 'blacksmith'
          ? 'blacksmith'
          : 'adventurer';
    this.player.profession = this.playerProfession;
    if (this.playerProfession === 'farmer' && this.farmGateNotice?.npcName === this.farmGatekeeper.name) {
      this.farmGateNotice = null;
      this.farmGateDeniedCooldown = false;
    }
    if (this.playerProfession === 'blacksmith' && this.farmGateNotice?.npcName === this.smithyGatekeeper.name) {
      this.farmGateNotice = null;
      this.smithyGateDeniedCooldown = false;
    }
    this.emitHud();
  }

  public dismissFarmGateNotice() {
    if (!this.farmGateNotice) return;
    this.farmGateNotice = null;
    this.activeWorkerNoticeId = null;
    this.emitHud();
  }

  public tryInteractNpcAtScreen(screenX: number, screenY: number): boolean {
    if (!this.active || this.paused || this.editorActive) return false;

    const customNpcs = this.customNpcsByZone[this.zone] ?? [];
    const baseCandidates: WorldNpc[] =
      this.zone === 'citadel'
        ? [this.farmGatekeeper, this.smithyGatekeeper, ...this.citadelResidents]
        : this.zone === 'smithy'
          ? [...this.smithyWorkers]
          : this.zone === 'graveyard'
            ? [...this.gateGuards]
            : [];
    const candidates = customNpcs.length > 0 ? [...baseCandidates, ...customNpcs] : baseCandidates;

    let hitNpc: WorldNpc | null = null;
    if (this.viewMode === 'firstperson') {
      let bestDist = 340;
      for (const npc of candidates) {
        const dx = npc.x - this.player.x;
        const dy = npc.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > bestDist) continue;
        const angDiff = Math.abs(this.normalizeAngle(Math.atan2(dy, dx) - this.fpYaw));
        if (angDiff < 0.34) {
          bestDist = dist;
          hitNpc = npc;
        }
      }
      if (!hitNpc && this.zone === 'smithy') {
        const dx = MINE_PORTAL_X - this.player.x;
        const dy = MINE_PORTAL_Y - this.player.y;
        const dist = Math.hypot(dx, dy);
        const angDiff = Math.abs(this.normalizeAngle(Math.atan2(dy, dx) - this.fpYaw));
        if (dist < 260 && angDiff < 0.42) {
          this.farmGateNotice = {
            id: this.nextId++,
            npcName: 'Hang động thợ mỏ',
            message: 'Khu vực này đang được khai phá, sẽ sớm mở cửa!',
            isPortalNotice: true,
          };
          this.activeWorkerNoticeId = null;
          this.emitHud();
          return true;
        }
      }
      if (!hitNpc && this.zone === 'training') {
        const dx = TRAINING_BOOKSHELF_X - this.player.x;
        const dy = TRAINING_BOOKSHELF_Y - this.player.y;
        const dist = Math.hypot(dx, dy);
        const angDiff = Math.abs(this.normalizeAngle(Math.atan2(dy, dx) - this.fpYaw));
        if (dist < 260 && angDiff < 0.44) {
          this.openBookshelfManually();
          return true;
        }
      }
    } else {
      const wx = this.camX + (screenX - this.viewW / 2) / this.zoom;
      const wy = this.camY + (screenY - this.viewH / 2) / this.zoom;
      if (
        this.zone === 'training' &&
        Math.hypot(wx - TRAINING_BOOKSHELF_X, wy - (TRAINING_BOOKSHELF_Y - 34)) < 62
      ) {
        this.openBookshelfManually();
        return true;
      }
      let bestDist = 56;
      for (const npc of candidates) {
        const d = Math.hypot(wx - npc.x, wy - (npc.y - 26));
        if (d < bestDist) {
          bestDist = d;
          hitNpc = npc;
        }
      }
      if (!hitNpc && this.zone === 'smithy') {
        if (Math.hypot(wx - MINE_PORTAL_X, wy - MINE_PORTAL_Y) < 92) {
          this.farmGateNotice = {
            id: this.nextId++,
            npcName: 'Hang động thợ mỏ',
            message: 'Khu vực này đang được khai phá, sẽ sớm mở cửa!',
            isPortalNotice: true,
          };
          this.activeWorkerNoticeId = null;
          this.emitHud();
          return true;
        }
      }
    }

    if (!hitNpc) return false;

    hitNpc.facing = this.player.x >= hitNpc.x ? 1 : -1;
    let message = hitNpc.dialogues[0] ?? '';
    if (hitNpc.kind === 'smithy_gatekeeper') {
      message =
        this.player.profession === 'blacksmith'
          ? 'Lối vào Hang Thợ Rèn luôn mở rộng chào đón người cùng nghề!'
          : 'Khu vực này chỉ dành riêng cho Thợ Rèn, người ngoài không được phép vào!';
    } else if (hitNpc.kind === 'farm_gatekeeper') {
      message =
        this.player.profession === 'farmer'
          ? 'Cổng Farm luôn rộng mở cho những người Nông dân chăm chỉ!'
          : 'Khu vực này chỉ dành riêng cho nghề Nông dân, bạn không thể vào trong!';
    } else if (hitNpc.dialogues.length > 0) {
      hitNpc.dialogueIndex = (hitNpc.dialogueIndex + 1) % hitNpc.dialogues.length;
      message = hitNpc.dialogues[hitNpc.dialogueIndex];
    }

    hitNpc.dialogueShowTimer = 4.6;
    this.activeWorkerNoticeId = hitNpc.id;
    this.farmGateNotice = this.makeNpcDialogueNotice(hitNpc, message);
    this.emitHud();
    return true;
  }

  private makeNpcDialogueNotice(
    npc: WorldNpc,
    message: string
  ): NonNullable<HudSnapshot['farmGateNotice']> {
    const { appearance, customParts } = worldNpcToSvgAppearance(npc);
    return {
      id: this.nextId++,
      npcName: npc.name,
      message,
      npcId: npc.npcId,
      npcAppearance: appearance,
      npcCustomParts: customParts,
    };
  }

  public setOnQuotaExceeded(cb?: () => void) {
    this.onQuotaExceeded = cb;
  }

  public connectCoop(uid: string, name: string, gender: CharacterGender, appearance?: CharacterAppearance) {
    this.selfCoopUid = uid;
    this.setCharacterIdentity(name, gender, appearance, false);
    if (!this.coopClient) {
      this.coopClient = new CoopWorldClient({
        onStatusChange: (status) => {
          this.coopStatus = status;
          if (status === 'disconnected') {
            this.remotePlayers.clear();
            this.monsterNetTargets.clear();
          }
          this.emitOnlineState();
          this.emitHud();
        },
        onInit: (snap) => this.handleCoopInit(snap),
        onPlayerJoined: (pl) => this.handleCoopPlayerJoined(pl),
        onPlayerLeft: (leftUid) => {
          this.remotePlayers.delete(leftUid);
          this.emitOnlineState();
        },
        onPlayersDelta: (players) => this.handleCoopPlayersDelta(players),
        onTick: (ev) => this.handleCoopTick(ev),
        onMonsterSpawned: (m) => this.handleCoopMonsterSpawned(m),
        onMonsterHit: (ev) => this.handleCoopMonsterHit(ev),
        onMonsterDead: (ev) => this.handleCoopMonsterDead(ev),
        onPersonalLoot: (ev) => this.handleCoopPersonalLoot(ev),
        onChat: (msg) => this.handleCoopChat(msg),
        onQuotaExceeded: () => {
          this.coopStatus = 'disconnected';
          this.selfCoopUid = '';
          this.remotePlayers.clear();
          this.monsterNetTargets.clear();
          this.emitOnlineState();
          this.emitHud();
          this.onQuotaExceeded?.();
        },
      });
    }
    this.coopClient.connect(() => {
      const stats = this.getEffectiveStats();
      return {
        uid: this.selfCoopUid,
        name: this.playerName,
        gender: this.playerGender,
        appearance: this.playerAppearance,
        level: this.player.level,
        zone: this.zone,
        x: this.player.x,
        y: this.player.y,
        facing: this.player.facing,
        hp: Math.round(stats.hp),
        maxHp: Math.round(stats.maxHp),
        isBusyPanel: this.paused,
        equipped: this.buildCompactEquipped(),
        minions: this.buildRemoteMinions(),
      };
    });
  }

  public disconnectCoop() {
    this.coopClient?.disconnect();
    this.coopStatus = 'disconnected';
    this.selfCoopUid = '';
    this.remotePlayers.clear();
    this.monsterNetTargets.clear();
    this.chatHistory = [];
    this.emitOnlineState();
    this.emitHud();
  }

  public sendWorldChat(text: string) {
    const clean = text.trim().slice(0, 120);
    if (!clean) return;
    if (this.coopClient?.isConnected()) {
      this.coopClient.sendChat(clean);
    } else {
      // Local echo fallback when disconnected
      this.localChatText = clean;
      this.localChatTimer = 4.5;
    }
  }

  private buildCompactEquipped(): Partial<Record<EquipSlotKey, CompactEquipVisual | null>> {
    const slots: EquipSlotKey[] = ['leftHand', 'rightHand', 'armor', 'helmet', 'cape', 'ring'];
    const out: Partial<Record<EquipSlotKey, CompactEquipVisual | null>> = {};
    for (const slot of slots) {
      const item = this.equippedGear[slot];
      if (!item) {
        out[slot] = null;
        continue;
      }
      out[slot] = {
        slot,
        visualId: item.visualId,
        icon: item.icon,
        primaryColor: item.primaryColor,
        accentColor: item.accentColor,
        weaponKind: item.weaponKind,
        handedness: item.handedness,
        boneColors: item.boneColors,
        redGlow: item.redGlow,
      };
    }
    return out;
  }

  private compactToEquipRecord(
    compact?: Partial<Record<EquipSlotKey, CompactEquipVisual | null>>
  ): Record<EquipSlotKey, EquipmentItem | null> {
    const slots: EquipSlotKey[] = ['leftHand', 'rightHand', 'armor', 'helmet', 'cape', 'ring'];
    const rec: Record<EquipSlotKey, EquipmentItem | null> = {
      leftHand: null,
      rightHand: null,
      armor: null,
      helmet: null,
      cape: null,
      ring: null,
    };
    if (!compact) return rec;
    for (const slot of slots) {
      const c = compact[slot];
      if (!c) continue;
      rec[slot] = {
        uid: `remote_${slot}_${c.visualId}`,
        slot,
        name: c.visualId,
        rarity: 'common',
        statLabel: '',
        icon: c.icon,
        visualId: c.visualId,
        primaryColor: c.primaryColor,
        accentColor: c.accentColor,
        weaponKind: c.weaponKind,
        handedness: c.handedness,
        boneColors: c.boneColors,
        redGlow: c.redGlow,
      };
    }
    return rec;
  }

  private buildRemoteMinions(): RemoteMinionState[] {
    return this.minions.filter((mn) => !mn.isDead && !mn.recalled).slice(0, 20).map((mn) => ({
      id: mn.id,
      tier: mn.tier,
      kind: mn.kind,
      name: mn.name,
      x: Math.round(mn.x * 10) / 10,
      y: Math.round(mn.y * 10) / 10,
      vx: Math.round(mn.vx * 10) / 10,
      vy: Math.round(mn.vy * 10) / 10,
      facing: mn.facing,
      hp: Math.round(mn.hp),
      maxHp: mn.maxHp,
      radius: mn.radius,
      scale: mn.scale,
      tint: mn.tint,
    }));
  }

  private syncCoopState(force = false) {
    if (!this.coopClient?.isConnected()) return;
    const stats = this.getEffectiveStats();
    const compactEquip = this.buildCompactEquipped();
    const eqHash = JSON.stringify(compactEquip);
    const includeEquip = force || eqHash !== this.lastEquipHash;
    if (includeEquip) {
      this.lastEquipHash = eqHash;
    }
    this.coopClient.sendSync(
      {
        zone: this.zone,
        x: Math.round(this.player.x * 10) / 10,
        y: Math.round(this.player.y * 10) / 10,
        vx: Math.round(this.player.vx * 10) / 10,
        vy: Math.round(this.player.vy * 10) / 10,
        facing: this.player.facing,
        pose: this.paused ? 'idle' : this.getHeroPose(),
        walkPhase: this.player.walkPhase,
        level: this.player.level,
        hp: Math.round(stats.hp),
        maxHp: Math.round(stats.maxHp),
        isBusyPanel: this.paused,
        castColor: this.heroCastColor,
        castTimer: this.heroCastTimer > 0 ? this.heroCastTimer : 0,
        name: this.playerName,
        gender: this.playerGender,
        appearance: this.playerAppearance,
        equipped: includeEquip ? compactEquip : undefined,
        minions: this.buildRemoteMinions(),
      },
      force
    );
  }

  private emitOnlineState() {
    if (!this.onOnlineStateChange) return;
    const stats = this.getEffectiveStats();
    const summaries: OnlinePlayerSummary[] = [];
    if (this.selfCoopUid) {
      summaries.push({
        uid: this.selfCoopUid,
        name: this.playerName,
        gender: this.playerGender,
        level: this.player.level,
        zone: this.zone,
        hp: Math.round(stats.hp),
        maxHp: Math.round(stats.maxHp),
      });
    }
    for (const rp of this.remotePlayers.values()) {
      summaries.push({
        uid: rp.uid,
        name: rp.name,
        gender: rp.gender,
        level: rp.level,
        zone: rp.zone,
        hp: Math.round(rp.hp),
        maxHp: Math.round(rp.maxHp),
      });
    }
    this.onOnlineStateChange({
      status: this.coopStatus,
      players: summaries,
      chat: [...this.chatHistory],
    });
  }

  private upsertServerMonster(snap: ServerMonsterSnapshot, snapImmediately = false) {
    let existing = this.monsters.find((m) => m.id === snap.id);
    if (!existing) {
      existing = this.spawnMonster(
        {
          id: snap.id,
          name: snap.name,
          tier: snap.tier,
          kind: snap.kind,
          x: snap.x,
          y: snap.y,
          maxHp: snap.maxHp,
          speed: snap.speed,
          damage: snap.damage,
          radius: snap.radius,
          scale: snap.scale,
          tint: snap.tint,
        },
        Boolean(snap.isBossSummon)
      );
      existing.alive = snap.alive;
      existing.hp = snap.hp;
      existing.facing = snap.facing;
      existing.aiState = snap.aiState;
      this.monsters.push(existing);
    } else {
      existing.alive = snap.alive;
      existing.maxHp = snap.maxHp;
      existing.hp = Math.min(snap.maxHp, Math.max(0, snap.hp));
      if (snapImmediately) {
        existing.x = snap.x;
        existing.y = snap.y;
        existing.vx = snap.vx;
        existing.vy = snap.vy;
        existing.facing = snap.facing;
        existing.aiState = snap.aiState;
      } else {
        this.monsterNetTargets.set(snap.id, {
          tx: snap.x,
          ty: snap.y,
          vx: snap.vx,
          vy: snap.vy,
          facing: snap.facing,
          aiState: snap.aiState,
        });
      }
    }
  }

  private handleCoopInit(snap: CoopWorldSnapshot) {
    this.selfCoopUid = snap.selfUid;
    this.remotePlayers.clear();
    for (const pl of snap.players) {
      if (pl.uid === this.selfCoopUid) continue;
      this.remotePlayers.set(pl.uid, { ...pl, rx: pl.x, ry: pl.y });
    }
    this.chatHistory = [...snap.chatHistory];
    if (!(this.zone === 'graveyard' && !this.conqueredMaps.graveyard)) {
      this.monsterNetTargets.clear();
      this.monsters = [];
      for (const ms of snap.monsters) {
        this.upsertServerMonster(ms, true);
      }
      this.subBossCountdown = snap.subBossCountdown;
      this.bossCountdown = snap.bossCountdown;
      this.subBossSpawned = this.monsters.some((m) => m.alive && m.tier === 'sub_boss');
      this.bossSpawned = this.monsters.some((m) => m.alive && m.tier === 'boss');
    }
    this.lastEquipHash = '';
    this.syncCoopState(true);
    this.emitOnlineState();
    this.emitHud();
  }

  private handleCoopPlayerJoined(pl: RemotePlayerState) {
    if (pl.uid === this.selfCoopUid) return;
    this.remotePlayers.set(pl.uid, { ...pl, rx: pl.x, ry: pl.y });
    this.spawnFloatingText(this.player.x, this.player.y - 106, `${pl.name} vừa vào thế giới`, '#34d399', 14);
    this.emitOnlineState();
    this.emitHud();
  }

  private handleCoopPlayersDelta(players: RemotePlayerState[]) {
    let summaryChanged = false;
    for (const pl of players) {
      if (pl.uid === this.selfCoopUid) continue;
      const prev = this.remotePlayers.get(pl.uid);
      if (!prev) {
        this.remotePlayers.set(pl.uid, { ...pl, rx: pl.x, ry: pl.y });
        summaryChanged = true;
      } else {
        if (prev.zone !== pl.zone) {
          prev.rx = pl.x;
          prev.ry = pl.y;
          summaryChanged = true;
        }
        if (prev.name !== pl.name || prev.level !== pl.level || prev.gender !== pl.gender) {
          summaryChanged = true;
        }
        Object.assign(prev, pl);
        // Ensure cleared chatText from server is not stuck stale
        prev.chatText = pl.chatText;
        prev.chatExpiresAt = pl.chatExpiresAt;
      }
    }
    if (summaryChanged) {
      this.emitOnlineState();
    }
  }

  private handleCoopTick(ev: CoopTickEvent) {
    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) return;
    this.subBossCountdown = ev.subBossCountdown;
    this.bossCountdown = ev.bossCountdown;
    const seenIds = new Set<number>();
    for (const ms of ev.monsters) {
      seenIds.add(ms.id);
      this.upsertServerMonster(ms, false);
    }
    // Sync boss spawn flags cleanly
    this.subBossSpawned = this.monsters.some((m) => m.alive && m.tier === 'sub_boss');
    this.bossSpawned = this.monsters.some((m) => m.alive && m.tier === 'boss');
  }

  private handleCoopMonsterSpawned(ms: ServerMonsterSnapshot) {
    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) return;
    this.upsertServerMonster(ms, true);
    if (ms.tier === 'sub_boss') {
      this.subBossSpawned = true;
      if (this.zone === 'graveyard') {
        chibiAudio.bossSpawn();
        this.shakeMag = Math.max(this.shakeMag, 9);
        this.spawnRingParticle(ms.x, ms.y, '#facc15', 160);
        this.spawnFloatingText(ms.x, ms.y - 190, 'BOSS VÀNG XUẤT HIỆN!', '#facc15', 22);
      }
    } else if (ms.tier === 'boss') {
      this.bossSpawned = true;
      if (this.zone === 'graveyard') {
        chibiAudio.bossSpawn();
        this.shakeMag = Math.max(this.shakeMag, 14);
        this.skyDarken = Math.max(this.skyDarken, 0.45);
        this.spawnRingParticle(ms.x, ms.y, '#ef4444', 210);
        this.spawnFloatingText(ms.x, ms.y - 240, 'BOSS ĐỎ GIÁNG LÂM!', '#ef4444', 25);
      }
    } else if (this.zone === 'graveyard') {
      this.areas.push({
        id: this.nextId++,
        kind: 'respawn',
        x: ms.x,
        y: ms.y,
        radius: 48,
        damage: 0,
        life: 0.5,
        maxLife: 0.5,
        delay: 0,
        triggered: true,
        color: ms.tint,
        tickTimer: 0,
      });
    }
  }

  private handleCoopMonsterHit(ev: CoopMonsterHitEvent) {
    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) return;
    const m = this.monsters.find((it) => it.id === ev.monsterId);
    if (!m) return;
    m.hp = Math.max(0, Math.min(m.maxHp, ev.hp));
    if (ev.sourceUid === this.selfCoopUid) return; // already showed optimistic VFX locally
    m.hitFlash = 0.14;
    m.vx += Math.cos(ev.knockAngle) * ev.knockForce;
    m.vy += Math.sin(ev.knockAngle) * ev.knockForce;
    if (this.zone === 'graveyard') {
      this.spawnFloatingText(
        m.x + (Math.random() - 0.5) * 20,
        m.y - 54 * m.scale,
        ev.crit ? `${ev.dmg}!` : `${ev.dmg}`,
        ev.crit ? '#fde047' : '#cbd5e1',
        ev.crit ? 19 : 14
      );
      this.spawnSparks(m.x, m.y - 18, ev.crit ? '#fde047' : '#94a3b8', ev.crit ? 9 : 4, 140);
    }
  }

  private handleCoopMonsterDead(ev: CoopMonsterDeadEvent) {
    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) return;
    const ms = ev.monster;
    this.subBossCountdown = ev.subBossCountdown;
    this.bossCountdown = ev.bossCountdown;
    const m = this.monsters.find((it) => it.id === ms.id);
    if (m) {
      m.alive = false;
      m.hp = 0;
      m.x = ms.x;
      m.y = ms.y;
    }
    this.monsterNetTargets.delete(ms.id);

    if (ms.tier === 'boss') this.bossSpawned = false;
    if (ms.tier === 'sub_boss') this.subBossSpawned = false;

    const killedBySelf = ev.killerUid === this.selfCoopUid;
    if (killedBySelf) {
      this.kills += 1;
    }

    if (this.zone === 'graveyard') {
      chibiAudio.monsterDie();
      const dieColor =
        ms.tier === 'boss' ? '#ef4444' : ms.tier === 'sub_boss' ? '#facc15' : '#fb7185';
      this.spawnRingParticle(ms.x, ms.y, dieColor, 68 * ms.scale);
      this.spawnPetals(ms.x, ms.y - 16, dieColor, 14, 200);
      this.spawnSparks(ms.x, ms.y - 16, '#fde047', 10, 170);

      const corpse: MonsterCorpse = {
        id: this.nextId++,
        tier: ms.tier,
        kind: ms.kind,
        name: ms.name,
        x: ms.x,
        y: ms.y,
        facing: ms.facing,
        scale: ms.scale,
        tint: ms.tint,
        radius: ms.radius,
        maxHp: ms.maxHp,
        speed: ms.speed,
        damage: ms.damage,
        attackRange: ms.attackRange,
        life: 15,
        maxLife: 15,
        fallProg: 0,
        killedByPlayer: true,
        summonTried: false,
      };
      this.corpses.push(corpse);

      if (killedBySelf && (ev.source === 'skill_necro' || (m && m.necroCursedTimer > 0))) {
        corpse.summonTried = true;
        this.trySummonFromCorpse(corpse, 1);
      }
      if (ms.tier === 'boss') {
        this.shakeMag = Math.max(this.shakeMag, 14);
        this.spawnFloatingText(ms.x, ms.y - 180, `${ev.killerName} hạ gục Boss Đỏ!`, '#fde047', 20);
      } else if (ms.tier === 'sub_boss') {
        this.shakeMag = Math.max(this.shakeMag, 10);
        this.spawnFloatingText(ms.x, ms.y - 150, `${ev.killerName} hạ gục Boss Vàng!`, '#facc15', 18);
      }
    }
  }

  private handleCoopPersonalLoot(ev: CoopPersonalLootEvent) {
    if (ev.xp > 0) {
      this.gainXp(ev.xp);
    }
    if (ev.bones && ev.bones.length > 0 && this.zone === 'graveyard') {
      const spread = ev.tier === 'boss' ? 92 : ev.tier === 'sub_boss' ? 72 : 24;
      ev.bones.forEach((bone, idx) => {
        const ang = idx * 1.45 + Math.random() * 0.6;
        const dist = idx === 0 && ev.bones.length === 1 ? 0 : 20 + Math.random() * spread;
        this.spawnBoneDrop(ev.x + Math.cos(ang) * dist, ev.y + Math.sin(ang) * dist * 0.68, bone);
      });
    }
  }

  private handleCoopChat(msg: WorldChatMessage) {
    this.chatHistory.push(msg);
    if (this.chatHistory.length > 25) {
      this.chatHistory.shift();
    }
    if (msg.uid === this.selfCoopUid) {
      this.localChatText = msg.text;
      this.localChatTimer = 4.5;
    } else {
      const rp = this.remotePlayers.get(msg.uid);
      if (rp) {
        rp.chatText = msg.text;
        rp.chatExpiresAt = Date.now() + 4500;
      }
    }
    this.emitOnlineState();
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
      } else if (this.zone === 'farm') {
        this.resetFirstPersonCamera(Math.PI / 2);
      } else if (this.zone === 'smithy') {
        this.resetFirstPersonCamera(-Math.PI / 2);
      } else if (this.zone === 'training') {
        this.resetFirstPersonCamera(Math.PI);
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
    const tpl = getSkillTemplate(skillId);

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
      if (this.paused || this.editorActive) return;
      this.keys.add(code);
      if (this.active) {
        if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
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
        } else if (code === 'KeyZ') {
          this.castSubSkillHotkey('Z');
        } else if (code === 'KeyX') {
          this.castSubSkillHotkey('X');
        } else if (code === 'KeyV') {
          this.castSubSkillHotkey('V');
        } else if (
          code === 'KeyE' &&
          this.viewMode === 'topdown' &&
          this.zone === 'citadel' &&
          this.nearAngelSword
        ) {
          this.pickupAngelSword();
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
    if (this.editorActive) {
      this.attackingHold = false;
      return;
    }
    if (holding && this.isZoneSafeForCombat()) {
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

  public bindSubSkillHotkey(subSkillId: string, hotkey: SubSkillHotkey | null) {
    const keys: SubSkillHotkey[] = ['Z', 'X', 'V'];
    for (const k of keys) {
      if (this.subSkillBindings[k] === subSkillId) {
        delete this.subSkillBindings[k];
      }
    }
    if (hotkey) {
      this.subSkillBindings[hotkey] = subSkillId;
    }
    this.persistManualPlayerState();
    this.emitHud();
  }

  public toggleSubSkillAutoCombo(subSkillId: string, enabled?: boolean) {
    const cur = this.subSkillAutoCombo[subSkillId] !== false;
    this.subSkillAutoCombo[subSkillId] = enabled !== undefined ? enabled : !cur;
    this.persistManualPlayerState();
    this.emitHud();
  }

  private isSubSkillUnlocked(
    skillId: string,
    skillLevel: number,
    castCount: number,
    sub: SubSkillDef
  ): { unlocked: boolean; progressText: string } {
    if (skillId === 'giang_long_thap_bat_chuong') {
      return { unlocked: true, progressText: 'Đã mở khóa' };
    }
    if (this.unlockedSkillIds.has(skillId)) {
      return { unlocked: true, progressText: 'Đã mở khóa (Xem thử)' };
    }
    return evaluateSubSkillUnlock(sub.unlockCondition, skillLevel, castCount);
  }

  public getCustomManualPlayerStateSnapshot(): CustomManualPlayerState {
    const store = readCustomManualStore();
    const customSkillIds = new Set(store.items.map((it) => getSkillIdForBook(it.id)));
    const skillProgress: CustomManualPlayerState['skillProgress'] = {
      ...store.playerState.skillProgress,
    };
    const recordOwned = (sk: OwnedSkill) => {
      if (!customSkillIds.has(sk.skillId) && !this.unlockedSkillIds.has(sk.skillId)) return;
      skillProgress[sk.skillId] = {
        level: sk.level,
        rarity: sk.rarity,
        castCount: this.skillCastCounts[sk.skillId] ?? 0,
      };
    };
    for (const slot of this.slots) {
      if (slot) recordOwned(slot.skill);
    }
    for (const b of this.bag) {
      recordOwned(b);
    }
    return {
      unlockedSkillIds: Array.from(this.unlockedSkillIds),
      subSkillBindings: { ...this.subSkillBindings },
      subSkillAutoCombo: { ...this.subSkillAutoCombo },
      skillProgress,
      giangLongUsedSubIds: Array.from(this.giangLongUsedSubIds).slice(0, 8),
    };
  }

  private persistManualPlayerState() {
    updateCustomManualPlayerState(this.getCustomManualPlayerStateSnapshot());
  }

  public restoreCustomManualState() {
    const store = readCustomManualStore();
    for (const manual of store.items) {
      if (
        manual.id === 'mat_tich_giang_long_thap_bat_chuong' &&
        manual.sub_skills.length < 8
      ) {
        continue;
      }
      registerOrUpdateCatalogManual(manual);
    }
    const ps = store.playerState;
    for (const sid of ps.unlockedSkillIds) {
      this.unlockedSkillIds.add(sid);
    }
    if (Array.isArray(ps.giangLongUsedSubIds) && ps.giangLongUsedSubIds.length > 0) {
      this.giangLongUsedSubIds = new Set(ps.giangLongUsedSubIds.slice(0, 8));
    }
    (['Z', 'X', 'V'] as SubSkillHotkey[]).forEach((hk) => {
      if (ps.subSkillBindings[hk]) {
        this.subSkillBindings[hk] = ps.subSkillBindings[hk];
      }
    });
    for (const [subId, enabled] of Object.entries(ps.subSkillAutoCombo)) {
      this.subSkillAutoCombo[subId] = enabled;
    }

    // Ensure every custom manual skill saved locally exists in slots or bag after reload
    const hasSkill = (sid: string) =>
      this.slots.some((s) => s?.skill.skillId === sid) ||
      this.bag.some((b) => b.skillId === sid);

    for (const [sid, prog] of Object.entries(ps.skillProgress)) {
      if (prog.castCount > (this.skillCastCounts[sid] ?? 0)) {
        this.skillCastCounts[sid] = prog.castCount;
      }
      if (!hasSkill(sid)) {
        const owned: OwnedSkill = {
          uid: `sk_saved_${sid}`,
          skillId: sid,
          rarity: prog.rarity,
          level: Math.max(1, prog.level),
          bonusDmgPct: 12,
        };
        const emptySlotIdx = this.slots.findIndex((s) => s === null);
        if (emptySlotIdx !== -1 && emptySlotIdx < MAX_SKILL_SLOTS) {
          const maxCd = Math.max(0.75, Number((computeSkillCooldown(owned) * 0.92).toFixed(2)));
          this.slots[emptySlotIdx] = { skill: owned, cooldownLeft: 0, maxCooldown: maxCd };
        } else {
          this.bag.push(owned);
        }
      }
    }

    for (const manual of store.items) {
      const sid = getSkillIdForBook(manual.id);
      if (!hasSkill(sid)) {
        const owned: OwnedSkill = {
          uid: `sk_custom_${sid}`,
          skillId: sid,
          rarity: manual.rarity,
          level: 1,
          bonusDmgPct: 12,
        };
        const emptySlotIdx = this.slots.findIndex((s) => s === null);
        if (emptySlotIdx !== -1 && emptySlotIdx < MAX_SKILL_SLOTS) {
          const maxCd = Math.max(0.75, Number((computeSkillCooldown(owned) * 0.92).toFixed(2)));
          this.slots[emptySlotIdx] = { skill: owned, cooldownLeft: 0, maxCooldown: maxCd };
        } else {
          this.bag.push(owned);
        }
      }
    }
  }

  public grantAndUnlockManualForPreview(
    skillId: SkillId,
    rarity: SkillRarity = 'epic',
    autoBindHotkeys = true
  ) {
    this.unlockedSkillIds.add(skillId);
    const existingSlot = this.slots.find((s) => s && s.skill.skillId === skillId);
    const existingBag = this.bag.find((b) => b.skillId === skillId);
    if (existingSlot) {
      existingSlot.skill.rarity = rarity;
      existingSlot.cooldownLeft = 0;
    } else if (existingBag) {
      existingBag.rarity = rarity;
    } else {
      const newOwned: OwnedSkill = {
        uid: `sk_manual_${skillId}_${Date.now().toString(36)}`,
        skillId,
        rarity,
        level: 1,
        bonusDmgPct: 15,
      };
      const emptyIdx = this.slots.findIndex((s) => s === null);
      if (emptyIdx !== -1 && emptyIdx < MAX_SKILL_SLOTS) {
        const maxCd = Math.max(0.75, Number((computeSkillCooldown(newOwned) * 0.92).toFixed(2)));
        this.slots[emptyIdx] = { skill: newOwned, cooldownLeft: 0, maxCooldown: maxCd };
      } else {
        this.bag.unshift(newOwned);
      }
    }

    if (autoBindHotkeys) {
      const tpl = getSkillTemplate(skillId);
      const hotkeys: SubSkillHotkey[] = ['Z', 'X', 'V'];
      for (const sub of tpl.subSkills ?? []) {
        if (this.getHotkeyForSubSkill(sub.id)) continue;
        const freeHk = hotkeys.find((hk) => !this.subSkillBindings[hk]);
        if (!freeHk) break;
        this.subSkillBindings[freeHk] = sub.id;
      }
    }

    this.persistManualPlayerState();
    this.emitHud();
  }

  public syncManualStateAfterImport(
    items: CustomManualJson[],
    importedPlayerState?: CustomManualPlayerState
  ) {
    for (const manual of items) {
      registerOrUpdateCatalogManual(manual);
    }
    if (importedPlayerState) {
      for (const sid of importedPlayerState.unlockedSkillIds) {
        this.unlockedSkillIds.add(sid);
      }
      (['Z', 'X', 'V'] as SubSkillHotkey[]).forEach((hk) => {
        if (importedPlayerState.subSkillBindings[hk]) {
          this.subSkillBindings[hk] = importedPlayerState.subSkillBindings[hk];
        }
      });
      for (const [subId, enabled] of Object.entries(importedPlayerState.subSkillAutoCombo)) {
        this.subSkillAutoCombo[subId] = enabled;
      }
    }
    this.restoreCustomManualState();
    this.persistManualPlayerState();
    this.emitHud();
  }

  public hasSubSkillBound(hotkey: SubSkillHotkey): boolean {
    return Boolean(this.subSkillBindings[hotkey]);
  }

  public castSubSkillHotkey(hotkey: SubSkillHotkey): boolean {
    const subSkillId = this.subSkillBindings[hotkey];
    if (!subSkillId) return false;
    return this.castSubSkillById(subSkillId);
  }

  private findSubSkillContext(
    subSkillId: string
  ): { skill: OwnedSkill; tpl: SkillTemplate; subSkill: SubSkillDef } | null {
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s) continue;
      const tpl = getSkillTemplate(s.skill.skillId);
      const found = tpl.subSkills?.find((sub) => sub.id === subSkillId);
      if (found) return { skill: s.skill, tpl, subSkill: found };
    }
    for (let i = 0; i < this.bag.length; i++) {
      const b = this.bag[i];
      const tpl = getSkillTemplate(b.skillId);
      const found = tpl.subSkills?.find((sub) => sub.id === subSkillId);
      if (found) return { skill: b, tpl, subSkill: found };
    }
    return null;
  }

  private getHotkeyForSubSkill(subSkillId: string): SubSkillHotkey | null {
    if (this.subSkillBindings.Z === subSkillId) return 'Z';
    if (this.subSkillBindings.X === subSkillId) return 'X';
    if (this.subSkillBindings.V === subSkillId) return 'V';
    return null;
  }

  private getAllOwnedSubSkillEntries(): SubSkillHudEntry[] {
    const seenSkillIds = new Set<string>();
    const ownedList: OwnedSkill[] = [];
    for (const s of this.slots) {
      if (s && !seenSkillIds.has(s.skill.skillId)) {
        seenSkillIds.add(s.skill.skillId);
        ownedList.push(s.skill);
      }
    }
    for (const b of this.bag) {
      if (!seenSkillIds.has(b.skillId)) {
        seenSkillIds.add(b.skillId);
        ownedList.push(b);
      }
    }
    const entries: SubSkillHudEntry[] = [];
    for (const skill of ownedList) {
      const tpl = getSkillTemplate(skill.skillId);
      if (!tpl.subSkills || tpl.subSkills.length === 0) continue;
      const castCount = this.skillCastCounts[skill.skillId] ?? 0;
      for (const sub of tpl.subSkills) {
        const evalRes = this.isSubSkillUnlocked(skill.skillId, skill.level, castCount, sub);
        entries.push({
          subSkill: sub,
          parentSkillId: skill.skillId,
          parentSkillName: tpl.name,
          unlocked: evalRes.unlocked,
          unlockReason: evalRes.progressText,
          cooldownLeft: Math.max(0, this.subSkillCooldowns[sub.id] ?? 0),
          maxCooldown: Math.max(0.1, this.subSkillMaxCooldowns[sub.id] ?? sub.cooldown),
          boundHotkey: this.getHotkeyForSubSkill(sub.id),
          autoCombo: this.subSkillAutoCombo[sub.id] !== false,
        });
      }
    }
    return entries;
  }

  public castSubSkillById(
    subSkillId: string,
    targetWorld?: { x: number; y: number }
  ): boolean {
    if (!this.active || this.playerDead || this.editorActive) return false;
    if (this.isZoneSafeForCombat()) {
      this.warnSafeZone();
      return false;
    }
    const ctx = this.findSubSkillContext(subSkillId);
    if (!ctx) return false;
    const castCount = this.skillCastCounts[ctx.skill.skillId] ?? 0;
    const unlock = this.isSubSkillUnlocked(
      ctx.skill.skillId,
      ctx.skill.level,
      castCount,
      ctx.subSkill
    );
    if (!unlock.unlocked) {
      this.spawnFloatingText(this.player.x, this.player.y - 78, unlock.progressText, '#fbbf24', 13);
      return false;
    }
    if ((this.subSkillCooldowns[subSkillId] ?? 0) > 0) return false;
    const ok = this.executeSubSkill(ctx, targetWorld);
    if (ok) this.emitHud();
    return ok;
  }

  private turnOffToggleAura(toggleKey: string, label: string): boolean {
    const idx = this.areas.findIndex((a) => a.persistent && a.toggleKey === toggleKey);
    if (idx === -1) return false;
    const area = this.areas[idx];
    this.areas.splice(idx, 1);
    this.vfxPool.emitRing(
      this.player.x,
      this.player.y - 12,
      Math.max(70, area.radius * 0.65),
      area.color || '#38bdf8',
      '#f8fafc',
      0.34,
      2.5,
      false
    );
    this.spawnFloatingText(this.player.x, this.player.y - 78, `Tắt: ${label}`, '#94a3b8', 13);
    return true;
  }

  private spawnParsedKeywordArea(
    vfx: KeywordVfxProfile,
    x: number,
    y: number,
    radius: number,
    damage: number,
    life: number,
    opts?: {
      delay?: number;
      triggered?: boolean;
      tickTimer?: number;
      pullStrength?: number;
      appliesDragonRain?: boolean;
      followPlayer?: boolean;
      persistent?: boolean;
      toggleKey?: string;
      isMagnet?: boolean;
      isFanBurst?: boolean;
      angle?: number;
      length?: number;
      width?: number;
    }
  ): AreaEffect {
    const area: AreaEffect = {
      id: this.nextId++,
      kind: 'keyword_vfx',
      vfxProfile: vfx,
      x,
      y,
      angle: opts?.angle,
      length: opts?.length,
      width: opts?.width,
      radius,
      damage,
      life,
      maxLife: life,
      delay: opts?.delay ?? 0,
      maxDelay: opts?.delay ?? 0,
      triggered: opts?.triggered ?? true,
      color: vfx.primaryColor || '#38bdf8',
      tickTimer: opts?.tickTimer ?? 0.08,
      seed: Math.random() * 100,
      appliesPull: vfx.appliesPull,
      pullStrength: opts?.pullStrength ?? vfx.pullStrength,
      appliesPullItems: vfx.appliesPullItems,
      pullToFront: vfx.pullToFront,
      bindAfterPull: vfx.bindAfterPull,
      bindTriggered: false,
      appliesDragonRain: opts?.appliesDragonRain ?? false,
      rainSpawnTimer: opts?.appliesDragonRain ? 0.04 : undefined,
      followPlayer: opts?.followPlayer ?? vfx.followPlayer,
      persistent: opts?.persistent ?? false,
      toggleKey: opts?.toggleKey,
      isMagnet: opts?.isMagnet ?? vfx.isMagnet,
      isFanBurst: opts?.isFanBurst ?? false,
      appliesStun: vfx.appliesStun,
      stunKind: vfx.stunKind,
      stunDuration: vfx.stunDuration,
      appliesSilence: vfx.appliesSilence,
      silenceDuration: vfx.silenceDuration,
      appliesBlind: vfx.appliesBlind,
      blindMissPct: vfx.blindMissPct,
      blindDuration: vfx.blindDuration,
      appliesArmorBreak: vfx.appliesArmorBreak,
      armorBreakPct: vfx.armorBreakPct,
      armorBreakDuration: vfx.armorBreakDuration,
      appliesExecute: vfx.appliesExecute,
      dotKind: vfx.dotKind,
      dotKinds: vfx.dotKinds,
      dotDuration: vfx.dotDuration,
    };
    this.areas.push(area);
    return area;
  }

  private spawnParsedSummons(
    vfx: KeywordVfxProfile,
    label: string,
    aim: number,
    dmg: number,
    stats: PlayerStatsBreakdown
  ): void {
    if (!vfx.hasSummon) return;
    const p = this.player;
    const dur = Math.max(5, Math.min(25, vfx.durationSec ?? 8.5));
    const spawnCount = vfx.summonKind === 'clone' ? Math.min(2, vfx.projectileCount ?? 1) : 1;
    for (let si = 0; si < spawnCount; si++) {
      const offsetAng = aim + (si === 0 ? 0.55 : -0.55);
      const sx = this.clampWorldX(p.x + Math.cos(offsetAng) * 58);
      const sy = this.clampWorldY(p.y + Math.sin(offsetAng) * 58);
      if (vfx.summonKind === 'clone') {
        const clone: PlayerClone = {
          id: this.nextId++,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          facing: Math.cos(aim) >= 0 ? 1 : -1,
          hp: Math.max(80, Math.round(stats.maxHp * 0.4)),
          maxHp: Math.max(80, Math.round(stats.maxHp * 0.4)),
          radius: p.radius,
          life: dur,
          maxLife: dur,
          walkPhase: 0,
          hitFlash: 0,
          tilt: 0,
          squashX: 0.9,
          squashY: 1.15,
          isTemporary: true,
          customTint: vfx.primaryColor,
        };
        this.resolveCircleObstacles(clone);
        this.clones.push(clone);
        this.spawnRingParticle(sx, sy, vfx.primaryColor, 54);
      } else {
        const spiritHp = Math.max(160, Math.round(stats.maxHp * 0.55));
        const spiritDmg = Math.max(24, Math.round(dmg * 0.45));
        const spirit: SummonedMinion = {
          id: this.nextId++,
          tier: 'elite',
          kind: 'captain',
          name: label,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          facing: Math.cos(aim) >= 0 ? 1 : -1,
          hp: spiritHp,
          maxHp: spiritHp,
          radius: 17,
          speed: Math.max(210, stats.spd * 0.85),
          damage: spiritDmg,
          attackRange: 88,
          attackCooldown: 0.2,
          attackAnimTimer: 0,
          attackAngle: aim,
          hitFlash: 0,
          walkPhase: 0,
          life: dur,
          maxLife: dur,
          scale: 0.96,
          tint: vfx.primaryColor,
          soulCost: 0,
          skills: [],
          isTemporary: true,
        };
        this.resolveCircleObstacles(spirit);
        this.minions.push(spirit);
        this.spawnRingParticle(sx, sy, vfx.primaryColor, 62);
      }
    }
  }

  private spawnParsedProjectiles(
    vfx: KeywordVfxProfile,
    aim: number,
    dmg: number,
    range: number,
    skillLevel: number
  ): void {
    const p = this.player;
    const count = Math.max(1, Math.min(8, vfx.projectileCount ?? 1));
    const palette =
      vfx.colors && vfx.colors.length > 0
        ? vfx.colors
        : [vfx.primaryColor, vfx.secondaryColor];
    const isDragon = vfx.tags.includes('dragon');
    const speed = isDragon ? 460 : 550;
    const projR = (isDragon ? (count > 1 ? 28 : 42) : count > 1 ? 24 : 34) + skillLevel * 2;
    const maxLife = Math.max(0.85, (range || 360) / speed);
    const isPierce = Boolean(vfx.appliesPierce);
    for (let i = 0; i < count; i++) {
      const offsetAng = count > 1 ? (i - (count - 1) / 2) * 0.28 : 0;
      const launchAng = aim + offsetAng;
      const col = palette[i % palette.length];
      const secCol = palette[(i + 1) % palette.length];
      this.spawnProjectilePooled({
        id: this.nextId++,
        x: p.x + Math.cos(launchAng) * 26,
        y: p.y + Math.sin(launchAng) * 26 - 12,
        vx: Math.cos(launchAng) * speed,
        vy: Math.sin(launchAng) * speed,
        angle: launchAng,
        radius: projR,
        damage: Math.max(20, dmg),
        color: col,
        glow: secCol,
        life: maxLife,
        maxLife,
        pierce: isPierce || count === 1,
        homing: !isPierce && isDragon,
        appliesExecute: vfx.appliesExecute,
        kind: 'keyword_vfx',
        vfxProfile: {
          ...vfx,
          primaryColor: col,
          secondaryColor: secCol,
          glowColor: vfx.glowColor,
        },
        explodeRadius: !isPierce && count > 1 ? 82 : undefined,
        explodeDamage: !isPierce && count > 1 ? Math.round(dmg * 0.65) : undefined,
        weaveAmp: isDragon && !isPierce ? 30 : 0,
        weaveFreq: isDragon && !isPierce ? 10 : 0,
        weavePhase: i * 1.6,
      });
    }
    this.spawnRingParticle(p.x + Math.cos(aim) * 28, p.y + Math.sin(aim) * 28, vfx.primaryColor, 54);
    this.shakeMag = Math.max(this.shakeMag, 4.0);
  }

  private tryExecuteModularSkill(
    vfx: KeywordVfxProfile,
    cx: number,
    cy: number,
    dmg: number,
    skillLevel: number,
    maxHp: number,
    _aim: number
  ): boolean {
    const shape = vfx.shape ?? 'orb';
    const element = vfx.element ?? 'arcane';
    const isStruct = Boolean(vfx.isShelter) || isStructureShapeKind(shape);
    const isBarrier = Boolean(vfx.isBarrier || vfx.isCage || vfx.isTrap) || isBarrierShapeKind(shape);

    // 1. Destructible Structures / Shelters / Barriers / Cages / Traps
    if (isStruct || isBarrier) {
      const hpPct = vfx.structureHpPct ?? (shape === 'tent' ? 85 : isBarrier ? 100 : 120);
      const structMaxHp = Math.max(80, Math.round(maxHp * (hpPct / 100)));
      const life = Math.max(5, Math.min(25, vfx.durationSec ?? 10));
      const radius = vfx.isCage ? 68 : vfx.isTrap ? 46 : shape === 'wall' || shape === 'fence' ? 54 : 56;
      const sx = this.clampWorldX(cx);
      const sy = this.clampWorldY(cy);

      // Keep at most 4 active structures/barriers for clean mobile FPS
      if (this.modularStructures.length >= 4) {
        this.modularStructures.shift();
      }
      this.modularStructures.push({
        id: this.modularStructIdSeq++,
        shape,
        element,
        x: sx,
        y: sy,
        angle: 0,
        width: radius * 1.8,
        radius,
        hp: structMaxHp,
        maxHp: structMaxHp,
        life,
        maxLife: life,
        color: vfx.primaryColor,
        secondaryColor: vfx.secondaryColor,
        glowColor: vfx.glowColor,
        isShelter: Boolean(vfx.isShelter),
        isBarrier: isBarrier && !vfx.isTrap,
        isCage: Boolean(vfx.isCage),
        isTrap: Boolean(vfx.isTrap),
        regenHpPctPerSec: vfx.regenHpPctPerSec ?? (vfx.isShelter ? 6 : 0),
        regenMpPctPerSec: vfx.regenMpPctPerSec ?? (vfx.isShelter ? 8 : 0),
        damage: Math.max(12, Math.round(dmg * 0.45)),
        tickTimer: 0.35,
        hitFlash: 0,
        seed: Math.random() * 100,
      });
      this.vfxPool.emitRing(sx, sy, radius + 24, vfx.primaryColor, vfx.glowColor, 0.45, 3.2, true);
      if (vfx.isShelter) {
        this.spawnFloatingText(sx, sy - 76, `Trú ẩn (${structMaxHp} HP)`, '#6ee7b7', 14);
      } else if (vfx.isCage) {
        this.spawnFloatingText(sx, sy - 70, `Lồng giam (${structMaxHp} HP)`, vfx.glowColor, 14);
      } else if (vfx.isTrap) {
        this.spawnFloatingText(sx, sy - 46, 'Đã đặt bẫy!', vfx.glowColor, 13);
      } else {
        this.spawnFloatingText(sx, sy - 58, `Chặn quái (${structMaxHp} HP)`, vfx.glowColor, 14);
      }
      this.shakeMag = Math.max(this.shakeMag, 2.5);
      return true;
    }

    // 2. Pooled Sky-Fall (6–8 drops for smooth mobile FPS)
    if (vfx.trajectory === 'sky_fall') {
      const count = Math.max(6, Math.min(8, vfx.projectileCount ?? 7));
      const spread = 128 + skillLevel * 6;
      const dropRadius = 68 + skillLevel * 3;
      const perDropDmg = Math.max(18, Math.round(dmg * 0.58));
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const dist = i === 0 ? 0 : 28 + Math.random() * (spread * 0.72);
        const tx = this.clampWorldX(cx + Math.cos(ang) * dist);
        const ty = this.clampWorldY(cy + Math.sin(ang) * dist * 0.8);
        this.vfxPool.emitSkyFall(
          tx,
          ty,
          shape,
          element,
          vfx.primaryColor,
          vfx.secondaryColor,
          vfx.glowColor,
          dropRadius,
          perDropDmg,
          i * 0.095,
          shape === 'rock' ? 1.1 : 1.0,
          vfx.primaryColor
        );
      }
      this.shakeMag = Math.max(this.shakeMag, 3.2);
      return true;
    }

    // 3. Pooled Orbiting Objects around player (3–5 objects for smooth mobile FPS)
    if (vfx.trajectory === 'orbit') {
      const count = Math.max(3, Math.min(5, vfx.projectileCount ?? 4));
      const orbitLife = Math.max(3.5, Math.min(18, vfx.durationSec ?? 6));
      const orbitR = 96;
      const perHitDmg = Math.max(16, Math.round(dmg * 0.52));
      for (let i = 0; i < count; i++) {
        this.vfxPool.emitOrbitObject(
          this.player.x,
          this.player.y - 22,
          (i / count) * Math.PI * 2,
          orbitR,
          orbitLife,
          shape,
          element,
          vfx.primaryColor,
          vfx.secondaryColor,
          vfx.glowColor,
          perHitDmg,
          1.0
        );
      }
      this.vfxPool.emitRing(this.player.x, this.player.y - 12, orbitR + 20, vfx.primaryColor, vfx.glowColor, 0.42, 3, false);
      return true;
    }

    // 4. Pooled Ground Eruption (thorns, rocks, weapons rising beneath monsters)
    if (vfx.trajectory === 'erupt') {
      const eruptR = 72 + skillLevel * 4;
      const targets = this.monsters
        .filter((m) => m.alive && Math.hypot(m.x - cx, m.y - cy) <= 185 + m.radius)
        .slice(0, 5);
      const spots =
        targets.length > 0
          ? targets.map((m) => ({ x: m.x, y: m.y }))
          : [
              { x: cx, y: cy },
              { x: this.clampWorldX(cx - 52), y: this.clampWorldY(cy + 14) },
              { x: this.clampWorldX(cx + 52), y: this.clampWorldY(cy + 14) },
            ];
      for (const sp of spots) {
        this.vfxPool.emitEruptObject(
          sp.x,
          sp.y,
          shape === 'orb' ? 'thorn' : shape,
          element,
          vfx.primaryColor,
          vfx.secondaryColor,
          vfx.glowColor,
          eruptR,
          1.15,
          1.05
        );
        for (const m of this.monsters) {
          if (!m.alive) continue;
          if (Math.hypot(m.x - sp.x, m.y - sp.y) <= eruptR + m.radius) {
            this.damageMonster(m, Math.max(24, dmg), true, Math.atan2(m.y - sp.y, m.x - sp.x), 85, true, 'player');
            this.applySkillKeywordEffectsToMonster(m, vfx, sp.x, sp.y, dmg);
          }
        }
      }
      this.shakeMag = Math.max(this.shakeMag, 3.8);
      return true;
    }

    return false;
  }

  private executeParsedFanBurst(
    vfx: KeywordVfxProfile,
    aim: number,
    dmg: number,
    skillLevel: number
  ): void {
    const p = this.player;
    const fanLen = 350 + skillLevel * 8;
    const halfSpread = (58 * Math.PI) / 180;
    this.spawnParsedKeywordArea(vfx, p.x, p.y, fanLen * 0.65, dmg, 0.72, {
      angle: aim,
      length: fanLen,
      width: fanLen * 1.15,
      isFanBurst: true,
      tickTimer: 0,
    });
    const isDragonSkill = vfx.shape === 'dragon' || vfx.tags.includes('dragon');
    for (let fi = -1; fi <= 1; fi++) {
      const fAng = aim + fi * 0.36;
      if (isDragonSkill) {
        this.vfxPool.emitSweepDragon(
          p.x + Math.cos(fAng) * 24,
          p.y - 16 + Math.sin(fAng) * 18,
          fAng,
          520,
          0.92,
          0.45,
          vfx.primaryColor || '#f59e0b',
          vfx.glowColor || '#fef08a',
          fi * 1.2
        );
      } else {
        this.vfxPool.emitRing(
          p.x + Math.cos(fAng) * (95 + Math.abs(fi) * 18),
          p.y + Math.sin(fAng) * (95 + Math.abs(fi) * 18),
          64,
          vfx.primaryColor,
          vfx.glowColor,
          0.38,
          3.2,
          true
        );
      }
    }
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const dx = m.x - p.x;
      const dy = m.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d <= fanLen + m.radius) {
        const angDiff = Math.abs(this.normalizeAngle(Math.atan2(dy, dx) - aim));
        if (angDiff <= halfSpread) {
          this.damageMonster(m, dmg, true, Math.atan2(dy, dx), 175, true, 'player');
          this.applySkillKeywordEffectsToMonster(m, vfx, p.x, p.y, dmg);
        }
      }
    }
    this.shakeMag = Math.max(this.shakeMag, 4.5);
  }

  private executeParsedProtectVortex(
    vfx: KeywordVfxProfile,
    aim: number,
    dmg: number,
    skillLevel: number
  ): void {
    const p = this.player;
    const protectR = 165 + skillLevel * 5;
    const protectDur = Math.max(2.5, Math.min(30, vfx.durationSec ?? 4.0));
    this.spawnParsedKeywordArea(vfx, p.x, p.y, protectR, dmg, protectDur, {
      followPlayer: true,
      tickTimer: 0.4,
    });
    this.vfxPool.emitRing(
      p.x,
      p.y - 16,
      protectR,
      vfx.primaryColor || '#facc15',
      vfx.glowColor || '#fef08a',
      0.55,
      6,
      true
    );
    this.vfxPool.emitRing(p.x, p.y - 16, protectR * 0.68, '#38bdf8', '#ffffff', 0.4, 3.5, false);
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d <= protectR + m.radius) {
        const ang = d > 0.01 ? Math.atan2(m.y - p.y, m.x - p.x) : aim;
        this.damageMonster(m, dmg, true, ang, 235, true, 'player');
        this.applySkillKeywordEffectsToMonster(m, vfx, p.x, p.y, dmg);
        this.spawnFloatingText(m.x, m.y - 68 * m.scale, 'Hất tung!', '#fde047', 13);
      }
    }
    this.shakeMag = Math.max(this.shakeMag, 4.5);
  }

  private activateToggleAura(
    toggleKey: string,
    label: string,
    vfx: KeywordVfxProfile,
    range: number,
    skillLevel: number,
    dmg: number
  ): void {
    const p = this.player;
    const baseR = vfx.isMagnet
      ? Math.max(190, Math.min(380, Math.round((range || 320) * 0.78) + skillLevel * 8))
      : Math.max(145, Math.min(320, Math.round((range || 280) * 0.56) + skillLevel * 6));
    const tickDmg = dmg > 0 ? Math.max(10, Math.round(dmg * 0.35)) : 0;
    this.spawnParsedKeywordArea(vfx, p.x, p.y, baseR, tickDmg, 1.0, {
      followPlayer: true,
      persistent: true,
      toggleKey,
      isMagnet: Boolean(vfx.isMagnet),
      pullStrength: vfx.isMagnet ? Math.max(290, vfx.pullStrength ?? 310) : vfx.pullStrength,
      tickTimer: 0.45,
    });
    this.vfxPool.emitRing(
      p.x,
      p.y - 12,
      baseR,
      vfx.primaryColor || '#38bdf8',
      vfx.glowColor || '#e0f2fe',
      0.52,
      4.5,
      true
    );
    this.spawnFloatingText(p.x, p.y - 84, `Bật: ${label}`, vfx.glowColor || '#7dd3fc', 14);
  }

  private executeSubSkill(
    ctx: { skill: OwnedSkill; tpl: SkillTemplate; subSkill: SubSkillDef },
    targetWorld?: { x: number; y: number }
  ): boolean {
    const p = this.player;
    const sub = ctx.subSkill;
    const vfx = parseVfxFromVietnameseDesc(sub.vfxDescription, sub.name);
    if (vfx.isToggleAura && this.turnOffToggleAura(sub.id, sub.name)) {
      this.subSkillMaxCooldowns[sub.id] = 0.35;
      this.subSkillCooldowns[sub.id] = 0.35;
      return true;
    }
    if (p.mp < sub.mpCost) {
      this.spawnFloatingText(p.x, p.y - 76, `Thiếu MP (${sub.mpCost})`, '#38bdf8', 13);
      return false;
    }
    chibiAudio.unlock();
    const stats = this.getEffectiveStats();
    p.mp = Math.max(0, p.mp - sub.mpCost);
    const maxCd = vfx.isToggleAura ? 0.5 : Math.max(1.0, sub.cooldown);
    this.subSkillMaxCooldowns[sub.id] = maxCd;
    this.subSkillCooldowns[sub.id] = maxCd;

    const aim = targetWorld
      ? Math.atan2(targetWorld.y - p.y, targetWorld.x - p.x)
      : this.resolveCombatAimAngle(420);
    p.aimAngle = aim;
    p.facing = Math.cos(aim) >= 0 ? 1 : -1;
    p.squashX = 1.2;
    p.squashY = 0.84;
    this.heroCastTimer = 0.34;
    this.heroCastColor = vfx.primaryColor;
    this.swordSwingDuration = 0.28;
    this.swordSwingTimer = 0.28;
    this.swordSwingAngle = aim;
    this.swordSwingDir = 1;
    this.swordSwingColor = '#fde047';
    this.slashes.push({
      x: p.x + Math.cos(aim) * 26,
      y: p.y - 16 + Math.sin(aim) * 16,
      angle: aim,
      radius: 118,
      spread: 2.38,
      life: 0.24,
      maxLife: 0.24,
      color: '#fde047',
      secondary: vfx.primaryColor || '#38bdf8',
      flip: false,
      heavy: true,
    });
    chibiAudio.castSkill(ctx.skill.skillId);
    this.spawnFloatingText(p.x, p.y - 86, sub.name, vfx.glowColor, 14);

    const baseSkillDmg = computeSkillDamage(ctx.skill, stats.int);
    const baseRef = baseSkillDmg > 0 ? baseSkillDmg : Math.round((stats.atk + stats.int) * 1.4);
    const subDmg = Math.max(18, Math.round(baseRef * Math.max(0.25, sub.damageMultiplier)));

    if (!vfx.appliesDragonRide) {
      this.applySkillDashIfNeeded(vfx, aim);
    }
    this.applySkillSelfBuffsIfNeeded(
      sub.id,
      ctx.skill.skillId,
      vfx,
      stats.maxHp,
      subDmg,
      sub.behaviorType === 'buff'
    );

    switch (sub.behaviorType) {
      case 'homing_projectiles': {
        const count = Math.max(2, Math.min(6, vfx.projectileCount ?? 3));
        const palette =
          vfx.colors && vfx.colors.length > 0
            ? vfx.colors
            : [vfx.primaryColor, vfx.secondaryColor];
        const speed = vfx.tags.includes('dragon') ? 450 : 540;
        const projR = vfx.tags.includes('dragon') ? 28 : 22;
        const isPierce = Boolean(vfx.appliesPierce);
        for (let i = 0; i < count; i++) {
          const offsetAng = (i - (count - 1) / 2) * 0.34;
          const launchAng = aim + offsetAng;
          const col = palette[i % palette.length];
          const secCol = palette[(i + 1) % palette.length];
          this.spawnProjectilePooled({
            id: this.nextId++,
            x: p.x + Math.cos(launchAng) * 26,
            y: p.y + Math.sin(launchAng) * 26 - 14,
            vx: Math.cos(launchAng) * speed,
            vy: Math.sin(launchAng) * speed,
            angle: launchAng,
            radius: projR,
            damage: subDmg,
            color: col,
            glow: secCol,
            life: 2.2,
            maxLife: 2.2,
            pierce: isPierce,
            homing: !isPierce,
            appliesExecute: vfx.appliesExecute,
            kind: 'keyword_vfx',
            vfxProfile: {
              ...vfx,
              primaryColor: col,
              secondaryColor: secCol,
              glowColor: vfx.glowColor,
            },
            explodeRadius: isPierce ? undefined : 88,
            explodeDamage: isPierce ? undefined : Math.round(subDmg * 0.7),
            weaveAmp: isPierce ? 0 : 34,
            weaveFreq: isPierce ? 0 : 10.5,
            weavePhase: i * 1.6,
          });
        }
        this.spawnRingParticle(p.x, p.y - 12, vfx.primaryColor, 58);
        this.shakeMag = Math.max(this.shakeMag, 3.5);
        break;
      }

      case 'flight_dash': {
        const dur = Math.max(1.8, Math.min(5.0, vfx.dragonRideDuration ?? vfx.durationSec ?? 3.0));
        if (vfx.appliesDragonRide) {
          this.activateDragonRide(vfx, aim, subDmg, dur);
          break;
        }
        this.heroFlightTimer = dur;
        this.heroFlightDuration = dur;
        this.heroFlightColor = vfx.primaryColor;
        this.heroFlightGlow = vfx.glowColor;
        p.vx = Math.cos(aim) * 520;
        p.vy = Math.sin(aim) * 520;
        p.invulnTimer = Math.max(p.invulnTimer, 0.55);
        p.squashX = 1.24;
        p.squashY = 0.82;
        this.spawnRingParticle(p.x, p.y, vfx.primaryColor, 82);
        this.spawnDiamonds(p.x, p.y - 24, vfx.glowColor, vfx.primaryColor, 12, 190);
        if (sub.damageMultiplier > 0) {
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - p.x, m.y - p.y) <= 130 + m.radius) {
              this.damageMonster(
                m,
                subDmg,
                true,
                Math.atan2(m.y - p.y, m.x - p.x),
                170,
                true,
                'player'
              );
              this.applySkillKeywordEffectsToMonster(m, vfx, p.x, p.y, subDmg);
            }
          }
        }
        this.shakeMag = Math.max(this.shakeMag, 3.0);
        break;
      }

      case 'aoe_summon': {
        if (vfx.isToggleAura) {
          this.activateToggleAura(sub.id, sub.name, vfx, ctx.tpl.range || 320, ctx.skill.level, subDmg);
          this.spawnParsedSummons(vfx, sub.name, aim, subDmg, stats);
          break;
        }
        // 1. Tiềm Long Vật Dụng: stationary protective vortex centered on player + knock-up + counter
        if (vfx.appliesProtectVortex) {
          this.executeParsedProtectVortex(vfx, aim, subDmg, ctx.skill.level);
          this.spawnParsedSummons(vfx, sub.name, aim, subDmg, stats);
          break;
        }

        // 2. Kiến Long Tại Điền: wide fan/lattice energy palm burst in front of the player
        if (vfx.appliesFanBurst) {
          this.executeParsedFanBurst(vfx, aim, subDmg, ctx.skill.level);
          this.spawnParsedSummons(vfx, sub.name, aim, subDmg, stats);
          break;
        }

        // Anchor for follow-player aura, front-pull vortex (Khống Hạc Cầm Long), or targeted AoE
        const nearTarget = targetWorld ? null : this.findNearestMonster(340);
        const isFrontPull = Boolean(vfx.appliesPull && (vfx.pullToFront || (vfx.appliesPullItems && !vfx.followPlayer)));
        const followPlayer = Boolean(vfx.followPlayer || vfx.isMagnet) && !isFrontPull;
        const cx = followPlayer
          ? p.x
          : isFrontPull
            ? this.clampWorldX(p.x + Math.cos(aim) * 76)
            : targetWorld
              ? targetWorld.x
              : nearTarget
                ? nearTarget.x
                : this.clampWorldX(p.x + Math.cos(aim) * 120);
        const cy = followPlayer
          ? p.y
          : isFrontPull
            ? this.clampWorldY(p.y + Math.sin(aim) * 76)
            : targetWorld
              ? targetWorld.y
              : nearTarget
                ? nearTarget.y
                : this.clampWorldY(p.y + Math.sin(aim) * 120);
        const aoeR = isFrontPull || followPlayer ? 160 + ctx.skill.level * 6 : 138 + ctx.skill.level * 6;
        if (!vfx.isToggleAura && !vfx.isMagnet && this.tryExecuteModularSkill(vfx, cx, cy, subDmg, ctx.skill.level, stats.maxHp, aim)) {
          this.spawnParsedSummons(vfx, sub.name, aim, subDmg, stats);
          break;
        }
        const isRain = Boolean(vfx.appliesDragonRain);
        const areaLife = isRain
          ? Math.max(2.5, Math.min(20, vfx.durationSec ?? 3.5))
          : vfx.durationSec !== undefined
            ? Math.max(1.0, Math.min(60, vfx.durationSec))
            : vfx.appliesPull
              ? 2.2
              : 1.0;

        this.spawnParsedKeywordArea(
          vfx,
          cx,
          cy,
          aoeR,
          isRain ? Math.max(14, Math.round(subDmg * 0.42)) : subDmg,
          areaLife,
          {
            pullStrength: isFrontPull ? 360 : vfx.pullStrength,
            appliesDragonRain: isRain,
            followPlayer,
            isMagnet: Boolean(vfx.isMagnet),
          }
        );
        this.spawnRingParticle(cx, cy, vfx.primaryColor, aoeR);
        this.spawnSparks(cx, cy - 12, vfx.glowColor, 10, 165);

        if (!isRain) {
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - cx, m.y - cy) <= aoeR + m.radius) {
              const ang = Math.atan2(m.y - cy, m.x - cx);
              this.damageMonster(
                m,
                subDmg,
                true,
                ang,
                vfx.appliesPull ? 20 : vfx.appliesKnockback ? 200 : 120,
                true,
                'player',
                Boolean(vfx.appliesExecute)
              );
              this.applySkillKeywordEffectsToMonster(m, vfx, cx, cy, subDmg);
            }
          }
        }
        if (vfx.healsPlayer) {
          const healVal = Math.round(stats.maxHp * 0.14);
          p.hp = Math.min(stats.maxHp, p.hp + healVal);
          this.spawnFloatingText(p.x, p.y - 68, `+${healVal} HP`, '#34d399', 15);
        }

        // Only spawn temporary clone / spirit minion when description explicitly requests summoning!
        this.spawnParsedSummons(vfx, sub.name, aim, subDmg, stats);
        this.shakeMag = Math.max(this.shakeMag, 4.0);
        break;
      }

      case 'buff': {
        const dur = Math.max(4, Math.min(18, vfx.durationSec ?? 7.5));
        const bStats = vfx.buffStats ?? {
          atkPct: 22,
          atkSpdPct: 20,
          spdPct: 15,
          lifestealPct: 10,
          manaStealPct: 0,
        };
        this.activeBuffs = this.activeBuffs.filter((b) => b.id !== sub.id);
        this.activeBuffs.push({
          id: sub.id,
          skillId: ctx.skill.skillId,
          name: sub.name,
          life: dur,
          maxLife: dur,
          atkPct: bStats.atkPct,
          atkSpdPct: bStats.atkSpdPct,
          spdPct: bStats.spdPct,
          lifestealPct: bStats.lifestealPct,
          manaStealPct: bStats.manaStealPct ?? 0,
          buffKind: 'stat',
          color: vfx.primaryColor,
          glow: vfx.glowColor,
        });
        this.spawnRingParticle(p.x, p.y, vfx.primaryColor, 88);
        this.spawnDiamonds(p.x, p.y - 24, '#ffffff', vfx.primaryColor, 12, 160);
        // Thần Long Bái Vĩ: immediate surprise dragon tail-sweep behind player's back
        if (vfx.appliesBackSweep) {
          this.performBackDragonSweep(aim + Math.PI, subDmg, vfx);
        }
        break;
      }
    }

    // Track Giáng Long Thập Bát Chưởng 8-sub-skill Ultimate charge + emit pooled golden dragons ONLY when description mentions rồng/long
    if (ctx.skill.skillId === 'giang_long_thap_bat_chuong') {
      const prevCount = this.giangLongUsedSubIds.size;
      this.giangLongUsedSubIds.add(sub.id);
      const nextCount = this.giangLongUsedSubIds.size;
      const isDragonSub = vfx.shape === 'dragon' || vfx.tags.includes('dragon');
      if (isDragonSub) {
        this.vfxPool.emitSweepDragon(
          p.x + Math.cos(aim) * 20,
          p.y - 18 + Math.sin(aim) * 16,
          aim,
          540,
          0.92,
          0.65,
          '#f59e0b',
          '#fef08a',
          nextCount * 0.9
        );
      }
      if (nextCount > prevCount) {
        if (nextCount >= 8) {
          this.vfxPool.emitRing(p.x, p.y - 18, 165, '#facc15', '#fef08a', 0.65, 5, true);
          this.spawnFloatingText(p.x, p.y - 108, 'Kháng Long Hữu Hối đã mở khóa (8/8)!', '#fde047', 16);
        } else {
          this.spawnFloatingText(p.x, p.y - 104, `Tụ lực Giáng Long: ${nextCount}/8`, '#fbbf24', 13);
        }
        this.persistManualPlayerState();
      }
    }

    return true;
  }

  private applySkillSelfBuffsIfNeeded(
    sourceId: string,
    skillId: SkillId,
    vfx: KeywordVfxProfile,
    maxHp: number,
    baseDmg: number,
    skipLeechStat = false
  ) {
    const p = this.player;
    const upsert = (buff: ActivePlayerBuff) => {
      this.activeBuffs = this.activeBuffs.filter((b) => b.id !== buff.id);
      this.activeBuffs.push(buff);
    };

    if (vfx.appliesShield) {
      const dur = Math.max(3.5, Math.min(10, vfx.shieldDuration ?? 6));
      const shieldAmt = Math.max(40, Math.round((maxHp * (vfx.shieldPctMaxHp ?? 25)) / 100));
      upsert({
        id: `${sourceId}_shield`,
        skillId,
        name: 'Giáp ảo',
        life: dur,
        maxLife: dur,
        atkPct: 0,
        atkSpdPct: 0,
        spdPct: 0,
        lifestealPct: 0,
        buffKind: 'shield',
        shieldHp: shieldAmt,
        shieldMaxHp: shieldAmt,
        color: '#38bdf8',
        glow: '#bae6fd',
      });
      this.vfxPool.emitRing(p.x, p.y - 20, 68, '#38bdf8', '#bae6fd', 0.45, 3.5, true);
      this.spawnFloatingText(p.x, p.y - 96, `+${shieldAmt} Giáp ảo`, '#7dd3fc', 13);
    }

    if (vfx.appliesReflect) {
      const dur = Math.max(3, Math.min(8, vfx.reflectDuration ?? 5));
      const pct = vfx.reflectPct ?? 40;
      upsert({
        id: `${sourceId}_reflect`,
        skillId,
        name: `Phản đòn ${pct}%`,
        life: dur,
        maxLife: dur,
        atkPct: 0,
        atkSpdPct: 0,
        spdPct: 0,
        lifestealPct: 0,
        buffKind: 'reflect',
        reflectPct: pct,
        color: '#c084fc',
        glow: '#facc15',
      });
      this.vfxPool.emitRing(p.x, p.y - 20, 64, '#c084fc', '#facc15', 0.42, 3, false);
    }

    if (vfx.appliesBlock) {
      const dur = Math.max(2.5, Math.min(7, vfx.blockDuration ?? 4.5));
      const pct = vfx.blockPct ?? 75;
      upsert({
        id: `${sourceId}_block`,
        skillId,
        name: pct >= 100 ? 'Chặn tuyệt đối' : `Đỡ đòn ${pct}%`,
        life: dur,
        maxLife: dur,
        atkPct: 0,
        atkSpdPct: 0,
        spdPct: 0,
        lifestealPct: 0,
        buffKind: 'block',
        blockPct: pct,
        blockStacks: vfx.blockStacks ?? 1,
        color: '#fbbf24',
        glow: '#fef08a',
      });
      this.vfxPool.emitRing(p.x, p.y - 20, 62, '#fbbf24', '#fef08a', 0.4, 3.5, false);
    }

    if (vfx.appliesCounterStance) {
      const dur = Math.max(2.5, Math.min(6, vfx.counterDuration ?? 4));
      const redPct = vfx.counterReducePct ?? 75;
      const rad = vfx.counterRadius ?? 240;
      const kb = vfx.counterKnockback ?? 220;
      const cDmg = Math.max(60, Math.round(baseDmg * 1.4));
      upsert({
        id: `${sourceId}_counter`,
        skillId,
        name: 'Hộ thể phản kích',
        life: dur,
        maxLife: dur,
        atkPct: 0,
        atkSpdPct: 0,
        spdPct: 0,
        lifestealPct: 0,
        buffKind: 'counter',
        counterReducePct: redPct,
        counterRadius: rad,
        counterDamage: cDmg,
        counterKnockback: kb,
        color: '#fde047',
        glow: '#38bdf8',
      });
      this.vfxPool.emitRing(p.x, p.y - 20, 76, '#fde047', '#38bdf8', 0.5, 4, true);
      this.spawnFloatingText(p.x, p.y - 102, 'Hộ thể phản kích!', '#fde047', 14);
    }

    if (vfx.appliesHaste) {
      const dur = Math.max(2.5, Math.min(7, vfx.hasteDuration ?? 4));
      const pct = vfx.hastePct ?? 45;
      upsert({
        id: `${sourceId}_haste`,
        skillId,
        name: `Bứt tốc +${pct}%`,
        life: dur,
        maxLife: dur,
        atkPct: 0,
        atkSpdPct: 15,
        spdPct: pct,
        lifestealPct: 0,
        buffKind: 'haste',
        color: '#22d3ee',
        glow: '#cffafe',
      });
      this.vfxPool.emitRing(p.x, p.y - 12, 62, '#22d3ee', '#cffafe', 0.36, 3, false);
    }

    if (vfx.appliesUnstoppable) {
      const dur = Math.max(2.5, Math.min(7, vfx.unstoppableDuration ?? 4));
      upsert({
        id: `${sourceId}_unstoppable`,
        skillId,
        name: 'Bá thể',
        life: dur,
        maxLife: dur,
        atkPct: 0,
        atkSpdPct: 0,
        spdPct: 0,
        lifestealPct: 0,
        buffKind: 'unstoppable',
        unstoppable: true,
        color: '#f59e0b',
        glow: '#ef4444',
      });
      this.vfxPool.emitRing(p.x, p.y - 20, 70, '#f59e0b', '#ef4444', 0.44, 4, false);
      this.spawnFloatingText(p.x, p.y - 108, 'Bá thể!', '#fbbf24', 14);
    }

    if (!skipLeechStat && ((vfx.lifestealPct ?? 0) > 0 || (vfx.manaStealPct ?? 0) > 0)) {
      const dur = Math.max(3.5, Math.min(10, vfx.durationSec ?? 6));
      upsert({
        id: `${sourceId}_leech`,
        skillId,
        name: (vfx.lifestealPct ?? 0) > 0 ? 'Hút máu' : 'Hồi nội lực',
        life: dur,
        maxLife: dur,
        atkPct: 0,
        atkSpdPct: 0,
        spdPct: 0,
        lifestealPct: vfx.lifestealPct ?? 0,
        manaStealPct: vfx.manaStealPct ?? 0,
        buffKind: 'stat',
        color: '#10b981',
        glow: '#6ee7b7',
      });
    }
  }

  private resetDragonRideState() {
    this.heroDragonRideActive = false;
    this.heroDragonRideDmg = 0;
    this.heroDragonRideVfx = null;
    this.heroDragonRideMountTimer = 0;
    this.heroDragonRideHitCd.clear();
  }

  private activateDragonRide(
    vfx: KeywordVfxProfile,
    aim: number,
    damage: number,
    durationOverride?: number
  ) {
    const p = this.player;
    const dur = Math.max(2.0, Math.min(5.0, durationOverride ?? vfx.dragonRideDuration ?? 3.0));
    preloadDragonHeadSprite();
    preloadDragonBodySprite();

    // Launch one giant fire dragon forward from the player via Object Pool
    this.vfxPool.emitSweepDragon(
      p.x + Math.cos(aim) * 28,
      p.y - 18 + Math.sin(aim) * 20,
      aim,
      580,
      1.35,
      0.55,
      vfx.primaryColor || '#f59e0b',
      vfx.glowColor || '#fef08a',
      Math.random() * Math.PI * 2
    );

    this.heroFlightTimer = dur;
    this.heroFlightDuration = dur;
    this.heroFlightColor = vfx.primaryColor || '#f59e0b';
    this.heroFlightGlow = vfx.glowColor || '#fef08a';
    this.heroDragonRideActive = true;
    this.heroDragonRideAngle = aim;
    this.heroDragonRideDmg = Math.max(18, Math.round(damage));
    this.heroDragonRideVfx = vfx;
    this.heroDragonRidePhase = Math.random() * Math.PI * 2;
    this.heroDragonRideMountTimer = 0.35;
    this.heroDragonRideHitCd.clear();

    // Leap upward onto the dragon's back & dash forward smoothly
    this.heroJumpVz = Math.max(this.heroJumpVz, 340);
    this.heroFlightZ = Math.max(this.heroFlightZ, 16);
    p.vx = Math.cos(aim) * 460;
    p.vy = Math.sin(aim) * 460;
    p.facing = Math.cos(aim) >= 0 ? 1 : -1;
    p.invulnTimer = Math.max(p.invulnTimer, 0.55);
    p.squashX = 1.18;
    p.squashY = 0.86;
    this.spawnRingParticle(p.x, p.y, vfx.primaryColor || '#f59e0b', 92);
    this.shakeMag = Math.max(this.shakeMag, 4.0);
  }

  private resolvePlayerSafeLanding(ent: { x: number; y: number; radius: number }) {
    // Run multiple passes to smoothly push out of overlapping props, walls, or buildings
    for (let iter = 0; iter < 6; iter++) {
      this.resolveCircleObstacles(ent);
    }
    const checkBlocked = (x: number, y: number): boolean => {
      for (const prop of this.getCurrentProps()) {
        if (Math.hypot(x - prop.x, y - prop.y) < prop.radius + ent.radius * 0.72) {
          return true;
        }
      }
      if (this.zone === 'citadel') {
        const cx = Math.max(BLACKSMITH_X - BLACKSMITH_HALF_W, Math.min(BLACKSMITH_X + BLACKSMITH_HALF_W, x));
        const cy = Math.max(BLACKSMITH_Y - BLACKSMITH_HALF_H, Math.min(BLACKSMITH_Y + BLACKSMITH_HALF_H, y));
        if (Math.hypot(x - cx, y - cy) < ent.radius) return true;
      }
      return false;
    };
    if (!checkBlocked(ent.x, ent.y)) return;
    const origX = ent.x;
    const origY = ent.y;
    for (let ring = 1; ring <= 6; ring++) {
      const r = ring * 28;
      for (let step = 0; step < 12; step++) {
        const ang = (step / 12) * Math.PI * 2;
        const tx = this.clampWorldX(origX + Math.cos(ang) * r);
        const ty = this.clampWorldY(origY + Math.sin(ang) * r);
        if (!checkBlocked(tx, ty)) {
          ent.x = tx;
          ent.y = ty;
          return;
        }
      }
    }
  }

  private isPointOnSpeedTrail(x: number, y: number): boolean {
    for (const tr of this.speedTrails) {
      if (this.isPointInWindRect(x, y, tr.x, tr.y, tr.angle, tr.length, tr.halfWidth)) {
        return true;
      }
    }
    return false;
  }

  private launchGiantGoldenDragon(aim: number, damage: number, vfx: KeywordVfxProfile) {
    const p = this.player;
    preloadDragonHeadSprite();
    preloadDragonBodySprite();
    const width = Math.min(720, Math.max(360, Math.round(this.getWorldW() * 0.44)));
    const maxDist = Math.max(820, Math.round(this.viewW * 1.02));
    this.giantDragonSweeps.push({
      x: p.x + Math.cos(aim) * 28,
      y: p.y - 12 + Math.sin(aim) * 20,
      angle: aim,
      speed: 980,
      halfWidth: width * 0.5,
      maxDist,
      traveled: 0,
      damage: Math.max(240, Math.round(damage)),
      vfx,
      hitIds: new Set<number>(),
      phase: Math.random() * Math.PI * 2,
    });
    // Spawn golden speed-boost trail on the ground (5s duration, +50% move speed for player & allies)
    this.speedTrails.push({
      x: p.x,
      y: p.y,
      angle: aim,
      length: maxDist,
      halfWidth: width * 0.42,
      life: 5.0,
      maxLife: 5.0,
    });
    if (this.speedTrails.length > 3) this.speedTrails.shift();
    this.vfxPool.emitRing(p.x, p.y - 16, 220, '#f59e0b', '#fef08a', 0.65, 7, true);
    this.shakeMag = Math.max(this.shakeMag, 12);
    this.screenFlash = Math.max(this.screenFlash, 0.14);
    this.screenFlashColor = '#fde047';
  }

  private performBackDragonSweep(backAng: number, damage: number, vfx: KeywordVfxProfile) {
    const p = this.player;
    const sweepR = 230;
    const halfCone = (78 * Math.PI) / 180;
    if (vfx.shape === 'dragon' || vfx.tags.includes('dragon')) {
      this.vfxPool.emitSweepDragon(
        p.x + Math.cos(backAng) * 22,
        p.y - 16 + Math.sin(backAng) * 18,
        backAng,
        540,
        1.18,
        0.48,
        vfx.primaryColor || '#f59e0b',
        '#fef08a',
        Math.random() * Math.PI * 2
      );
    } else {
      this.vfxPool.emitRing(
        p.x + Math.cos(backAng) * 80,
        p.y - 16 + Math.sin(backAng) * 60,
        120,
        vfx.primaryColor,
        vfx.glowColor,
        0.42,
        4,
        true
      );
    }
    this.vfxPool.emitRing(
      p.x + Math.cos(backAng) * 55,
      p.y - 16 + Math.sin(backAng) * 40,
      145,
      '#fde047',
      '#f59e0b',
      0.4,
      4.5,
      true
    );
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const dx = m.x - p.x;
      const dy = m.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d <= sweepR + m.radius) {
        const diff = Math.abs(this.normalizeAngle(Math.atan2(dy, dx) - backAng));
        if (diff <= halfCone) {
          this.damageMonster(m, damage, true, Math.atan2(dy, dx), 240, true, 'player');
          this.applySkillKeywordEffectsToMonster(m, vfx, p.x, p.y, damage);
        }
      }
    }
    this.spawnFloatingText(p.x, p.y - 96, 'Quét đuôi rồng!', '#fde047', 14);
  }

  private applySkillDashIfNeeded(vfx: KeywordVfxProfile, aim: number) {
    if (!vfx.appliesDash) return;
    const p = this.player;
    const dashDist = Math.max(90, Math.min(260, vfx.dashDistance ?? 175));
    const steps = 5;
    const stepDist = dashDist / steps;
    const dx = Math.cos(aim) * stepDist;
    const dy = Math.sin(aim) * stepDist;
    p.invulnTimer = Math.max(p.invulnTimer, 0.25);
    p.facing = Math.cos(aim) >= 0 ? 1 : -1;
    p.squashX = 1.28;
    p.squashY = 0.78;
    for (let s = 0; s < steps; s++) {
      this.afterimages.push({
        x: p.x,
        y: p.y,
        facing: p.facing,
        tilt: Math.cos(aim) * 0.14,
        scaleX: 1.05,
        scaleY: 0.95,
        alpha: 0.52 - s * 0.08,
        tint: vfx.primaryColor || '#38bdf8',
        pose: 'run',
      });
      p.x += dx;
      p.y += dy;
      this.resolveCircleObstacles(p);
    }
    p.vx = Math.cos(aim) * 260;
    p.vy = Math.sin(aim) * 260;
    this.spawnRingParticle(p.x, p.y, vfx.primaryColor || '#38bdf8', 58);
    this.spawnSparks(p.x, p.y - 14, vfx.glowColor || '#bae6fd', 10, 175);
  }

  private applySkillKeywordEffectsToMonster(
    m: MonsterState,
    vfx: KeywordVfxProfile,
    centerX: number,
    centerY: number,
    hitDamage: number,
    skipKnockback = false
  ) {
    if (!m.alive) return;

    // 1. Direct Knockback / Hất văng coordinate displacement
    if (!skipKnockback && vfx.appliesKnockback) {
      let dx = m.x - centerX;
      let dy = m.y - centerY;
      let dist = Math.hypot(dx, dy);
      if (dist < 4) {
        dx = m.x - this.player.x;
        dy = m.y - this.player.y;
        dist = Math.hypot(dx, dy);
      }
      const nx = dist > 0.01 ? dx / dist : this.player.facing;
      const ny = dist > 0.01 ? dy / dist : 0;
      const tierFactor = m.tier === 'boss' ? 0.5 : m.tier === 'sub_boss' ? 0.72 : 1.0;
      const totalPush = (vfx.knockbackDist ?? 95) * tierFactor;
      const steps = 3;
      for (let s = 0; s < steps; s++) {
        m.x += (nx * totalPush) / steps;
        m.y += (ny * totalPush) / steps;
        this.resolveCircleObstacles(m);
      }
      m.vx += nx * 165 * tierFactor;
      m.vy += ny * 165 * tierFactor;
    }

    // 2. Hard CC: Choáng / Đóng băng / Đứng yên / Trói
    if (vfx.appliesStun) {
      const dur = Math.max(1.2, Math.min(5.0, vfx.stunDuration ?? 2.5));
      m.isStunned = true;
      m.stunTimer = Math.max(m.stunTimer ?? 0, dur);
      m.stunKind = vfx.stunKind ?? 'stun';
      m.aiState = 'recover';
      if (!vfx.appliesKnockback || skipKnockback) {
        m.vx = 0;
        m.vy = 0;
      }
      const ccLabel =
        m.stunKind === 'freeze' ? 'Đóng băng!' : m.stunKind === 'bind' ? 'Bị trói!' : 'Choáng!';
      const ccColor =
        m.stunKind === 'freeze' ? '#67e8f9' : m.stunKind === 'bind' ? '#c084fc' : '#fde047';
      this.spawnFloatingText(m.x, m.y - 72 * m.scale, ccLabel, ccColor, 13);
    }

    // 3. Làm chậm (-50% tốc độ di chuyển & giảm tốc đánh)
    if (vfx.appliesSlow) {
      const slowDur = Math.max(2.0, Math.min(6.0, vfx.slowDuration ?? 3.5));
      if ((vfx.slowPct ?? 35) >= 50) {
        m.slowTimer = Math.max(m.slowTimer, slowDur);
      } else {
        m.chilledTimer = Math.max(m.chilledTimer, slowDur);
      }
      this.spawnFloatingText(m.x, m.y - 78 * m.scale, 'Làm chậm!', '#7dd3fc', 12);
    }

    // 3b. Câm lặng / Phong ấn (khóa dùng chiêu đặc biệt)
    if (vfx.appliesSilence) {
      const sDur = Math.max(2.0, Math.min(6.0, vfx.silenceDuration ?? 3.5));
      m.silenceTimer = Math.max(m.silenceTimer ?? 0, sDur);
      this.spawnFloatingText(m.x, m.y - 84 * m.scale, 'Câm lặng!', '#e879f9', 13);
    }

    // 3c. Làm mù (tăng tỷ lệ đánh trượt Miss)
    if (vfx.appliesBlind) {
      const bDur = Math.max(2.5, Math.min(6.0, vfx.blindDuration ?? 4.0));
      m.blindTimer = Math.max(m.blindTimer ?? 0, bDur);
      m.blindMissPct = Math.max(m.blindMissPct ?? 0, vfx.blindMissPct ?? 45);
      this.spawnFloatingText(m.x, m.y - 90 * m.scale, 'Bị mù!', '#cbd5e1', 13);
    }

    // 3d. Phá giáp / Giảm thủ (tăng sát thương nhận vào)
    if (vfx.appliesArmorBreak) {
      const aDur = Math.max(3.0, Math.min(8.0, vfx.armorBreakDuration ?? 5.0));
      m.armorBreakTimer = Math.max(m.armorBreakTimer ?? 0, aDur);
      m.armorBreakPct = Math.max(m.armorBreakPct ?? 0, vfx.armorBreakPct ?? 35);
      this.spawnFloatingText(m.x, m.y - 96 * m.scale, 'Phá giáp!', '#fb923c', 13);
    }

    // 4. Sát thương theo thời gian (DoT: Thiêu đốt / Nội thương / Độc / Chảy máu 3-5s)
    const dotList = vfx.dotKinds ?? (vfx.dotKind ? [vfx.dotKind] : []);
    if (dotList.length > 0) {
      const dotDur = Math.max(3, Math.min(5, vfx.dotDuration ?? 4));
      const tickDmg = Math.max(6, Math.round(Math.max(24, hitDamage) * 0.24));
      m.dotDamagePerTick = Math.max(m.dotDamagePerTick ?? 0, tickDmg);
      for (const dk of dotList) {
        if (dk === 'burn') m.burnTimer = Math.max(m.burnTimer ?? 0, dotDur);
        else if (dk === 'internal_injury') m.internalInjuryTimer = Math.max(m.internalInjuryTimer ?? 0, dotDur);
        else if (dk === 'poison') {
          m.poisonTimer = Math.max(m.poisonTimer ?? 0, dotDur);
          m.necroCursedTimer = Math.max(m.necroCursedTimer, dotDur);
        } else if (dk === 'bleed') {
          m.bleedTimer = Math.max(m.bleedTimer ?? 0, dotDur);
        }
      }
      if ((m.dotTickTimer ?? 0) <= 0) {
        m.dotTickTimer = 1.0;
      }
    }
  }

  private applyDotDamage(m: MonsterState, dmg: number, color: string, label: string) {
    if (!m.alive || dmg <= 0) return;
    if (m.isTrainingDummy) {
      m.hp = Math.max(1, m.hp - dmg);
      m.hitFlash = Math.max(m.hitFlash, 0.08);
      const now = this.elapsed;
      if (!m.dummyWindowStart || now - (m.dummyLastHitAt ?? 0) > 4.5) {
        m.dummyWindowStart = now;
        m.dummyWindowDamage = 0;
      }
      m.dummyLastHitAt = now;
      m.dummyTotalDamage = (m.dummyTotalDamage ?? 0) + dmg;
      m.dummyWindowDamage = (m.dummyWindowDamage ?? 0) + dmg;
      m.dummyDps = Math.round(
        m.dummyWindowDamage / Math.max(0.6, now - m.dummyWindowStart)
      );
      m.dummyHealTimer = 2.6;
      m.dummyIdleResetTimer = 2.6;
      this.spawnFloatingText(
        m.x + (Math.random() - 0.5) * 18,
        m.y - 46 * m.scale,
        `${label} -${dmg}`,
        color,
        12
      );
      return;
    }
    this.damageMonster(m, dmg, false, 0, 0, false, 'player');
    this.spawnFloatingText(
      m.x + (Math.random() - 0.5) * 18,
      m.y - 46 * m.scale,
      `${label} -${dmg}`,
      color,
      12
    );
  }

  private triggerHomingExplosion(pr: Projectile) {
    if (!pr.explodeRadius || pr.explodeRadius <= 0) return;
    const rad = pr.explodeRadius;
    const vfx = pr.vfxProfile;
    this.spawnRingParticle(pr.x, pr.y, pr.color, rad);
    this.spawnSparks(pr.x, pr.y, pr.glow, 8, 170);
    if (vfx) {
      this.areas.push({
        id: this.nextId++,
        kind: 'keyword_vfx',
        vfxProfile: vfx,
        x: pr.x,
        y: pr.y,
        radius: rad * 0.85,
        damage: 0,
        life: vfx.appliesPull ? 1.6 : 0.48,
        maxLife: vfx.appliesPull ? 1.6 : 0.48,
        delay: 0,
        triggered: true,
        color: pr.color,
        tickTimer: 0,
        seed: Math.random() * 100,
        appliesPull: vfx.appliesPull,
        pullStrength: vfx.pullStrength,
      });
    }
    const splashDmg = Math.max(12, pr.explodeDamage ?? Math.round(pr.damage * 0.65));
    for (const m of this.monsters) {
      if (!m.alive || pr.hitIds.has(m.id)) continue;
      if (Math.hypot(m.x - pr.x, m.y - pr.y) <= rad + m.radius) {
        pr.hitIds.add(m.id);
        this.damageMonster(
          m,
          splashDmg,
          false,
          Math.atan2(m.y - pr.y, m.x - pr.x),
          125,
          false,
          'player'
        );
        if (vfx) {
          this.applySkillKeywordEffectsToMonster(m, vfx, pr.x, pr.y, splashDmg);
        }
      }
    }
  }

  public dismissWeakestSummon() {
    let weakestIdx = -1;
    let minCost = Infinity;
    for (let i = 0; i < this.minions.length; i++) {
      const m = this.minions[i];
      if (m.isTemporary) continue;
      if (m.soulCost <= minCost) {
        minCost = m.soulCost;
        weakestIdx = i;
      }
    }
    if (weakestIdx === -1) return;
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

  public resurrectAllDeadMinions(): boolean {
    const deadMinions = this.minions.filter((m) => m.isDead);
    if (deadMinions.length === 0) {
      this.spawnFloatingText(this.player.x, this.player.y - 70, 'Không có đệ tử tử trận nào!', '#cbd5e1', 13);
      return false;
    }

    let highestTier: MonsterTier = 'normal';
    for (const m of deadMinions) {
      if (m.tier === 'boss') highestTier = 'boss';
      else if (m.tier === 'sub_boss' && highestTier !== 'boss') highestTier = 'sub_boss';
      else if (m.tier === 'elite' && highestTier !== 'boss' && highestTier !== 'sub_boss') highestTier = 'elite';
    }

    const mpRatio =
      highestTier === 'boss'
        ? 1.0
        : highestTier === 'sub_boss'
          ? 0.5
          : highestTier === 'elite'
            ? 0.35
            : 0.20;

    const stats = this.getEffectiveStats();
    const mpCost = Math.round(stats.maxMp * mpRatio);

    if (this.player.mp < mpCost) {
      this.spawnFloatingText(this.player.x, this.player.y - 70, `Không đủ MP! Cần ${mpCost} MP để Trỗi dậy`, '#f87171', 14);
      chibiAudio.forgeFail();
      return false;
    }

    this.player.mp = Math.max(0, this.player.mp - mpCost);
    deadMinions.forEach((m, idx) => {
      if (m.recalled) {
        const ang = (idx / Math.max(1, deadMinions.length)) * Math.PI * 2;
        m.x = this.clampWorldX(this.player.x + Math.cos(ang) * 48);
        m.y = this.clampWorldY(this.player.y + Math.sin(ang) * 48);
      }
      m.hp = m.maxHp;
      m.isDead = false;
      m.recalled = false;
      m.vx = 0;
      m.vy = 0;
      this.spawnRingParticle(m.x, m.y, '#10b981', 60);
      this.spawnSparks(m.x, m.y - 12, '#34d399', 12, 140);
    });

    this.spawnFloatingText(this.player.x, this.player.y - 85, `TRỖI DẬY! (Tốn ${mpCost} MP)`, '#34d399', 16);
    chibiAudio.levelUp();
    this.emitHud();
    return true;
  }

  public recallAllMinions() {
    let count = 0;
    for (const m of this.minions) {
      if (!m.recalled) {
        m.recalled = true;
        m.vx = 0;
        m.vy = 0;
        count++;
      }
    }
    if (count > 0) {
      this.spawnFloatingText(this.player.x, this.player.y - 70, `Đã thu hồi ${count} đệ tử`, '#94a3b8', 13);
      chibiAudio.equipItem();
    }
    this.emitHud();
  }

  public summonRecalledMinions() {
    let count = 0;
    const p = this.player;
    this.minions.forEach((m, idx) => {
      if (m.recalled) {
        m.recalled = false;
        const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 2;
        m.x = this.clampWorldX(p.x + Math.cos(ang) * 45);
        m.y = this.clampWorldY(p.y + Math.sin(ang) * 45);
        m.vx = 0;
        m.vy = 0;
        this.spawnRingParticle(m.x, m.y, m.isDead ? '#ef4444' : '#f59e0b', 50);
        count++;
      }
    });
    if (count > 0) {
      this.spawnFloatingText(p.x, p.y - 70, `Đã triệu tập ${count} đệ tử`, '#fbbf24', 14);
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

  public useInventoryItem(uid: string): { ok: boolean; message: string } {
    const idx = this.equipBag.findIndex((item) => item.uid === uid);
    if (idx === -1) return { ok: false, message: 'Không tìm thấy vật phẩm.' };
    const chosen = this.equipBag[idx];

    if (chosen.isSkillBook || (chosen.catalogItemId && isSkillBookId(chosen.catalogItemId))) {
      const skillId: SkillId =
        chosen.teachesSkillId ??
        getSkillIdForBook(chosen.catalogItemId ?? chosen.visualId.replace(/^catalog_/, ''));
      const tpl = getSkillTemplate(skillId);
      const rInfo = RARITY_INFO[chosen.rarity];

      // Check if already owned in active slots or bag
      const existingSlot = this.slots.find((s) => s && s.skill.skillId === skillId);
      const existingBag = this.bag.find((b) => b.skillId === skillId);

      let resultSkill: OwnedSkill;
      let upgraded = false;
      if (existingSlot) {
        existingSlot.skill.level += 1;
        existingSlot.skill.bonusDmgPct = Math.max(existingSlot.skill.bonusDmgPct, 12);
        const order: SkillRarity[] = ['common', 'rare', 'epic', 'mythic'];
        if (order.indexOf(chosen.rarity) > order.indexOf(existingSlot.skill.rarity)) {
          existingSlot.skill.rarity = chosen.rarity;
        }
        existingSlot.maxCooldown = Math.max(
          0.75,
          Number((computeSkillCooldown(existingSlot.skill) * 0.92).toFixed(2))
        );
        existingSlot.cooldownLeft = Math.min(existingSlot.cooldownLeft, existingSlot.maxCooldown);
        resultSkill = existingSlot.skill;
        upgraded = true;
      } else if (existingBag) {
        existingBag.level += 1;
        existingBag.bonusDmgPct = Math.max(existingBag.bonusDmgPct, 12);
        const order: SkillRarity[] = ['common', 'rare', 'epic', 'mythic'];
        if (order.indexOf(chosen.rarity) > order.indexOf(existingBag.rarity)) {
          existingBag.rarity = chosen.rarity;
        }
        resultSkill = existingBag;
        upgraded = true;
      } else {
        resultSkill = {
          uid: `sk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
          skillId,
          rarity: chosen.rarity,
          level: 1,
          bonusDmgPct: 12,
        };
        // Put into Bảng Kỹ Năng (empty slot if available among 1-3, otherwise bag)
        const emptySlotIdx = [0, 1, 2].find((i) => this.slots[i] === null);
        if (emptySlotIdx !== undefined) {
          const maxCd = Math.max(
            0.75,
            Number((computeSkillCooldown(resultSkill) * 0.92).toFixed(2))
          );
          this.slots[emptySlotIdx] = {
            skill: resultSkill,
            cooldownLeft: 0,
            maxCooldown: maxCd,
          };
        } else {
          this.bag.push(resultSkill);
        }
      }

      // Consume the skill book from backpack
      this.equipBag.splice(idx, 1);
      chibiAudio.skillPickup(true);
      this.spawnRingParticle(this.player.x, this.player.y - 24, tpl.color || rInfo.color, 72);
      this.spawnDiamonds(this.player.x, this.player.y - 28, '#ffffff', tpl.color || rInfo.color, 12, 150);
      this.pushNotice(resultSkill, upgraded ? 'upgraded' : 'stored');
      const msg = upgraded
        ? `Nâng cấp ${tpl.name} lên Lv.${resultSkill.level}!`
        : `Đã lĩnh hội kỹ năng ${tpl.name}! (Xem trong Bảng Kỹ Năng)`;
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 84,
        upgraded ? `${tpl.name} Lv.${resultSkill.level}!` : `+ Học: ${tpl.name}`,
        tpl.color || rInfo.color,
        16
      );
      this.emitHud();
      return { ok: true, message: msg };
    }

    if (chosen.isConsumable) {
      const stats = this.getEffectiveStats();
      const healHp = chosen.healHp ?? 0;
      const healMp = chosen.healMp ?? 0;
      if (
        (healHp > 0 && this.player.hp >= stats.maxHp) &&
        (healMp <= 0 || this.player.mp >= stats.maxMp)
      ) {
        this.spawnFloatingText(this.player.x, this.player.y - 78, 'HP & MP đã đầy!', '#94a3b8', 13);
        return { ok: false, message: 'HP và MP đã đầy!' };
      }
      if (healHp > 0) {
        const gainedHp = Math.min(healHp, stats.maxHp - this.player.hp);
        this.player.hp = Math.min(stats.maxHp, this.player.hp + healHp);
        if (gainedHp > 0) {
          this.spawnFloatingText(this.player.x, this.player.y - 78, `+${Math.round(gainedHp)} HP`, '#34d399', 16);
        }
      }
      if (healMp > 0) {
        const gainedMp = Math.min(healMp, stats.maxMp - this.player.mp);
        this.player.mp = Math.min(stats.maxMp, this.player.mp + healMp);
        if (gainedMp > 0) {
          this.spawnFloatingText(this.player.x, this.player.y - 98, `+${Math.round(gainedMp)} MP`, '#38bdf8', 15);
        }
      }
      this.equipBag.splice(idx, 1);
      chibiAudio.equipItem();
      this.spawnRingParticle(this.player.x, this.player.y - 20, '#34d399', 54);
      this.emitHud();
      return { ok: true, message: `Đã sử dụng ${chosen.name}.` };
    }

    return { ok: false, message: 'Vật phẩm này dùng để trang bị.' };
  }

  public equipGearItem(uid: string, targetSlot?: EquipSlotKey) {
    const idx = this.equipBag.findIndex((item) => item.uid === uid);
    if (idx === -1) return;
    const chosen = this.equipBag[idx];
    if (chosen.isSkillBook || chosen.isConsumable) {
      this.useInventoryItem(uid);
      return;
    }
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
      message: `Đã ghi "${getSkillTemplate(skill.skillId).name}" vào Ô ${4 + slotIdx} của Sách phép!`,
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
    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) return;
    const alreadyAlive = this.monsters.some((m) => m.alive && m.tier === 'sub_boss');
    if (alreadyAlive) return;
    if (this.coopClient?.isConnected()) {
      void this.coopClient.summonSubBossNow();
      return;
    }
    this.subBossSpawned = true;
    this.subBossCountdown = 0;
    this.spawnSubBoss();
    this.emitHud();
  }

  public summonBossNow() {
    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) return;
    const alreadyAlive = this.monsters.some((m) => m.alive && m.tier === 'boss');
    if (alreadyAlive) return;
    if (this.coopClient?.isConnected()) {
      void this.coopClient.summonBossNow();
      return;
    }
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
    if (!this.active || this.playerDead || this.editorActive) return;
    if (this.isZoneSafeForCombat()) {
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
    if (!this.active || this.playerDead || this.editorActive) return;
    if (this.isZoneSafeForCombat()) {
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
    const buffBonus = this.getActiveBuffBonuses();
    const atkSpdMult = 1 + buffBonus.atkSpdPct / 100;
    const cdScale = (heavyShield ? 1 / 0.75 : 1) / Math.max(0.5, atkSpdMult);

    const step = p.comboStep;
    p.comboStep = ((step + 1) % 3) as 0 | 1 | 2;
    p.comboResetTimer = 0.78;
    p.activeAttackStep = step;

    const stats = this.getEffectiveStats();
    const aimAngle = this.resolveCombatAimAngle(
      activeWeapon?.visualId === ANGEL_SWORD_VISUAL_ID
        ? 900
        : wKind === 'bow' || wKind === 'staff'
          ? 460
          : wKind === 'spear'
            ? 240
            : 190
    );
    p.aimAngle = aimAngle;
    p.facing = Math.cos(aimAngle) >= 0 ? 1 : -1;

    // 0. THÁNH KIẾM THIÊN THẦN: launch massive piercing sword-energy wave across entire map + clear fog
    if (activeWeapon?.visualId === ANGEL_SWORD_VISUAL_ID) {
      p.attackDuration = 0.25;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = 0.22 * cdScale;
      p.squashX = 1.24;
      p.squashY = 0.84;
      this.heroShear = Math.cos(aimAngle) * (step === 1 ? -0.2 : 0.22);
      this.swordSwingDuration = 0.26;
      this.swordSwingTimer = 0.26;
      this.swordSwingAngle = aimAngle;
      this.swordSwingDir = step === 1 ? -1 : 1;
      this.swordSwingColor = '#fde047';
      this.heroCastTimer = 0.24;
      this.heroCastColor = '#38bdf8';

      this.slashes.push({
        x: p.x + Math.cos(aimAngle) * 32,
        y: p.y - 16 + Math.sin(aimAngle) * 20,
        angle: aimAngle,
        radius: 148,
        spread: 2.45,
        life: 0.24,
        maxLife: 0.24,
        color: '#fde047',
        secondary: '#38bdf8',
        flip: step === 1,
        heavy: true,
      });

      const waveSpeed = 1480;
      const waveDamage = Math.max(99999, Math.round(stats.atk * 2.5));
      this.spawnProjectilePooled({
        id: this.nextId++,
        kind: 'angel_wave',
        x: p.x + Math.cos(aimAngle) * 42,
        y: p.y - 16 + Math.sin(aimAngle) * 26,
        vx: Math.cos(aimAngle) * waveSpeed,
        vy: Math.sin(aimAngle) * waveSpeed,
        angle: aimAngle,
        radius: 135,
        damage: waveDamage,
        color: '#fef08a',
        glow: '#38bdf8',
        life: 2.6,
        maxLife: 2.6,
        pierce: true,
        homing: false,
      });

      if (this.zone === 'graveyard') {
        this.fogOfWar.revealCircle(p.x, p.y, 200);
      }
      this.screenFlash = Math.max(this.screenFlash, 0.22);
      this.screenFlashColor = '#fef9c3';
      this.shakeMag = Math.max(this.shakeMag, 4.2);
      this.spawnSparks(p.x + Math.cos(aimAngle) * 36, p.y - 18, '#fef08a', 12, 240);
      this.spawnSparks(p.x + Math.cos(aimAngle) * 36, p.y - 18, '#38bdf8', 8, 190);
      chibiAudio.slash(2);
      return;
    }

    // 1. TRƯỢNG PHÉP: bắn tia/cầu phép thuật tầm xa tính theo INT (KHÔNG bị phạt ATK của khiên to)
    if (wKind === 'staff') {
      p.attackDuration = 0.28;
      p.attackTimer = p.attackDuration;
      p.attackCooldown = 0.34 * cdScale;
      p.squashX = 1.15;
      p.squashY = 0.88;
      this.swordSwingDuration = 0.25;
      this.swordSwingTimer = 0.25;
      this.swordSwingAngle = aimAngle;
      this.swordSwingDir = step === 1 ? -1 : 1;
      this.swordSwingColor = '#fde047';
      this.heroCastTimer = 0.26;
      this.heroCastColor = activeWeapon?.accentColor || '#38bdf8';
      const magicDmg = Math.round(stats.int * (step === 2 ? 1.38 : 1.05));
      const crit = Math.random() < (step === 2 ? 0.3 : 0.14);
      const speed = 640;
      this.spawnProjectilePooled({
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
      this.swordSwingDuration = 0.24;
      this.swordSwingTimer = 0.24;
      this.swordSwingAngle = aimAngle;
      this.swordSwingDir = 1;
      this.swordSwingColor = '#fde047';
      const arrowDmg = Math.round(stats.atk * (step === 2 ? 1.35 : 1.0));
      const crit = Math.random() < (step === 2 ? 0.35 : 0.16);
      const speed = 820;
      this.spawnProjectilePooled({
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

    this.swordSwingDuration = step === 2 ? 0.3 : 0.26;
    this.swordSwingTimer = this.swordSwingDuration;
    this.swordSwingAngle = aimAngle;
    this.swordSwingDir = step === 1 ? -1 : 1;
    this.swordSwingColor = '#fde047';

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

    this.slashes.push({
      x: p.x + Math.cos(aimAngle) * 24,
      y: p.y - 16 + Math.sin(aimAngle) * 14,
      angle: aimAngle,
      radius: Math.max(88, Math.min(138, range * 0.95)),
      spread: isSpear ? 1.2 : Math.max(2.15, Math.min(2.62, spread)),
      life: 0.22,
      maxLife: 0.22,
      color: '#fde047',
      secondary: activeWeapon?.accentColor || '#38bdf8',
      flip: step === 1,
      heavy: step === 2 || isGreat,
    });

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
    if (!this.active || this.playerDead || this.editorActive) return;
    if (this.isZoneSafeForCombat()) {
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
    if (!this.active || this.playerDead || this.editorActive) return;
    if (this.isZoneSafeForCombat()) {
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
    const tpl = getSkillTemplate(skill.skillId);
    const p = this.player;
    const isCoreSpecial =
      skill.skillId === 'shadow_clone' ||
      skill.skillId === 'necromancy_summon' ||
      skill.skillId === 'condensed_wind' ||
      skill.skillId === 'giang_long_thap_bat_chuong';
    const parsedToggleVfx = !isCoreSpecial
      ? parseVfxFromVietnameseDesc(tpl.vfxDescription || tpl.shortDesc, tpl.name)
      : null;
    if (parsedToggleVfx?.isToggleAura && this.turnOffToggleAura(skill.skillId, tpl.name)) {
      onCooldown(0.35);
      return true;
    }
    if (skill.skillId === 'giang_long_thap_bat_chuong' && this.giangLongUsedSubIds.size < 8) {
      this.spawnFloatingText(
        p.x,
        p.y - 84,
        `Cần dùng đủ 8 chiêu phụ (${this.giangLongUsedSubIds.size}/8)!`,
        '#fbbf24',
        14
      );
      return false;
    }
    if (p.mp < tpl.mpCost) {
      this.spawnFloatingText(p.x, p.y - 76, `Thiếu MP (${tpl.mpCost})`, '#38bdf8', 13);
      return false;
    }

    const stats = this.getEffectiveStats();
    p.mp = Math.max(0, p.mp - tpl.mpCost);
    const dmg = computeSkillDamage(skill, stats.int);
    const maxCd = parsedToggleVfx?.isToggleAura
      ? 0.5
      : skill.skillId === 'shadow_clone'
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
    this.swordSwingDuration = 0.3;
    this.swordSwingTimer = 0.3;
    this.swordSwingAngle = aim;
    this.swordSwingDir = 1;
    this.swordSwingColor = '#fde047';
    this.slashes.push({
      x: p.x + Math.cos(aim) * 26,
      y: p.y - 16 + Math.sin(aim) * 16,
      angle: aim,
      radius: 124,
      spread: 2.42,
      life: 0.24,
      maxLife: 0.24,
      color: '#fde047',
      secondary: tpl.color || '#38bdf8',
      flip: false,
      heavy: true,
    });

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

      case 'giang_long_thap_bat_chuong': {
        // Chiêu Trấn Phái: Giáng Long Thập Bát Chưởng (tích 8/8) — 1 colossal golden dragon + 5s/+50% speed trail!
        const ultDmg = Math.max(260, Math.round(dmg * 5.2));
        const ultVfx = parseVfxFromVietnameseDesc(
          'Phóng 1 rồng vàng khổng lồ để lại vệt sáng vàng tăng tốc độ gây thiêu đốt và phá giáp 35% đẩy lùi mạnh kẻ địch.',
          'Giáng Long Thập Bát Chưởng'
        );
        this.launchGiantGoldenDragon(aim, ultDmg, ultVfx);
        this.spawnFloatingText(p.x, p.y - 114, 'GIÁNG LONG THẬP BÁT CHƯỞNG!', '#fde047', 21);
        this.giangLongUsedSubIds.clear();
        this.persistManualPlayerState();
        break;
      }

      default: {
        const vfx =
          parsedToggleVfx ??
          parseVfxFromVietnameseDesc(tpl.vfxDescription || tpl.shortDesc, tpl.name);
        if (vfx.isToggleAura) {
          this.applySkillSelfBuffsIfNeeded(skill.uid, skill.skillId, vfx, stats.maxHp, dmg);
          this.activateToggleAura(skill.skillId, tpl.name, vfx, tpl.range || 320, skill.level, dmg);
          this.spawnParsedSummons(vfx, tpl.name, aim, dmg, stats);
          break;
        }
        if (vfx.appliesGiantDragonTrail) {
          this.launchGiantGoldenDragon(aim, Math.max(120, Math.round(dmg * 3.4)), vfx);
          break;
        }
        if (vfx.appliesDragonRide) {
          this.activateDragonRide(vfx, aim, Math.max(20, dmg));
          this.applySkillSelfBuffsIfNeeded(skill.uid, skill.skillId, vfx, stats.maxHp, dmg);
          break;
        }
        if (vfx.appliesBackSweep) {
          this.performBackDragonSweep(aim + Math.PI, Math.max(30, Math.round(dmg * 1.2)), vfx);
        }
        this.applySkillDashIfNeeded(vfx, aim);
        this.applySkillSelfBuffsIfNeeded(skill.uid, skill.skillId, vfx, stats.maxHp, dmg);

        if (vfx.appliesProtectVortex) {
          this.executeParsedProtectVortex(vfx, aim, Math.max(24, dmg), skill.level);
        }
        if (vfx.appliesFanBurst) {
          this.executeParsedFanBurst(vfx, aim, Math.max(24, dmg), skill.level);
        }

        const nearTarget = targetWorld ? null : this.findNearestMonster(tpl.range || 320);
        const isFrontPull = Boolean(
          vfx.appliesPull && (vfx.pullToFront || (vfx.appliesPullItems && !vfx.followPlayer))
        );
        const followPlayer = Boolean(vfx.followPlayer || vfx.isMagnet) && !isFrontPull;
        const cx = followPlayer
          ? p.x
          : isFrontPull
            ? this.clampWorldX(p.x + Math.cos(aim) * 76)
            : targetWorld
              ? targetWorld.x
              : nearTarget
                ? nearTarget.x
                : this.clampWorldX(p.x + Math.cos(aim) * Math.min(220, (tpl.range || 280) * 0.65));
        const cy = followPlayer
          ? p.y
          : isFrontPull
            ? this.clampWorldY(p.y + Math.sin(aim) * 76)
            : targetWorld
              ? targetWorld.y
              : nearTarget
                ? nearTarget.y
                : this.clampWorldY(p.y + Math.sin(aim) * Math.min(220, (tpl.range || 280) * 0.65));

        if (vfx.healsPlayer || vfx.delivery === 'heal_nova') {
          const healAmt = Math.round(
            (tpl.healAmount ?? Math.max(70, Math.round(stats.maxHp * 0.14))) *
              (1 + (skill.level - 1) * 0.25) +
              Math.max(0, stats.int - 30) * 1.4
          );
          const beforeHp = p.hp;
          p.hp = Math.min(stats.maxHp, p.hp + healAmt);
          const gained = Math.round(p.hp - beforeHp);
          this.spawnFloatingText(p.x, p.y - 92, `+${gained > 0 ? gained : healAmt} HP`, '#34d399', 17);
          const healR = 135 + skill.level * 8;
          for (const mn of this.minions) {
            if (mn.isDead || mn.recalled) continue;
            if (Math.hypot(mn.x - p.x, mn.y - p.y) <= healR) {
              mn.hp = Math.min(mn.maxHp, mn.hp + Math.round(healAmt * 0.8));
            }
          }
          for (const cl of this.clones) {
            if (Math.hypot(cl.x - p.x, cl.y - p.y) <= healR) {
              cl.hp = Math.min(cl.maxHp, cl.hp + Math.round(healAmt * 0.8));
            }
          }
          this.spawnRingParticle(p.x, p.y, vfx.primaryColor, healR);
          this.spawnPetals(p.x, p.y - 24, vfx.glowColor, 14, 150);
          if (vfx.delivery === 'heal_nova') {
            const areaDur =
              vfx.durationSec !== undefined
                ? Math.max(1.0, Math.min(60, vfx.durationSec))
                : vfx.appliesPull
                  ? 2.2
                  : 1.15;
            this.spawnParsedKeywordArea(vfx, p.x, p.y, healR, 0, areaDur, {
              followPlayer: true,
            });
            if (
              vfx.appliesPull ||
              vfx.appliesKnockback ||
              vfx.appliesStun ||
              vfx.appliesSlow ||
              vfx.appliesSilence ||
              vfx.appliesBlind ||
              vfx.appliesArmorBreak ||
              vfx.dotKind
            ) {
              for (const m of this.monsters) {
                if (!m.alive) continue;
                if (Math.hypot(m.x - p.x, m.y - p.y) <= healR + m.radius) {
                  this.applySkillKeywordEffectsToMonster(m, vfx, p.x, p.y, Math.max(20, dmg));
                }
              }
            }
          }
        }

        if (!vfx.isToggleAura && !vfx.isMagnet && this.tryExecuteModularSkill(vfx, cx, cy, Math.max(24, dmg), skill.level, stats.maxHp, aim)) {
          if (vfx.hasSummon) {
            this.spawnParsedSummons(vfx, tpl.name, aim, Math.max(24, dmg), stats);
          }
          break;
        }

        if (vfx.delivery === 'projectile') {
          this.spawnParsedProjectiles(vfx, aim, Math.max(24, dmg), tpl.range || 360, skill.level);
          if (vfx.appliesPull || vfx.appliesPullItems || vfx.appliesDragonRain) {
            const auxR = 148 + skill.level * 6;
            const auxDur = Math.max(1.8, Math.min(60, vfx.durationSec ?? 2.4));
            this.spawnParsedKeywordArea(vfx, cx, cy, auxR, Math.max(14, Math.round(dmg * 0.4)), auxDur, {
              followPlayer,
              isMagnet: Boolean(vfx.isMagnet),
              appliesDragonRain: Boolean(vfx.appliesDragonRain),
              pullStrength: isFrontPull ? 360 : vfx.pullStrength,
            });
          }
        } else if (vfx.delivery === 'strike') {
          const strikeRadius = 96 + skill.level * 6;
          const strikeLife =
            vfx.durationSec !== undefined
              ? Math.max(1.0, Math.min(60, vfx.durationSec))
              : vfx.appliesPull
                ? 2.2
                : 0.72;
          this.spawnParsedKeywordArea(vfx, cx, cy, strikeRadius, Math.max(28, dmg), strikeLife, {
            delay: 0.14,
            triggered: false,
            followPlayer,
            isMagnet: Boolean(vfx.isMagnet),
            pullStrength: isFrontPull ? 360 : vfx.pullStrength,
          });
          this.spawnRingParticle(cx, cy, vfx.primaryColor, strikeRadius);
          this.shakeMag = Math.max(this.shakeMag, 4.5);
        } else if (vfx.delivery === 'area_dot' || vfx.appliesDragonRain || followPlayer) {
          const dotRadius =
            vfx.isMagnet
              ? Math.max(170, Math.min(340, Math.round((tpl.range || 300) * 0.68) + skill.level * 6))
              : 128 + skill.level * 6;
          const areaDur =
            vfx.durationSec !== undefined
              ? Math.max(1.2, Math.min(60, vfx.durationSec))
              : 4.5;
          const isRain = Boolean(vfx.appliesDragonRain);
          this.spawnParsedKeywordArea(
            vfx,
            cx,
            cy,
            dotRadius,
            Math.max(16, Math.round(dmg * 0.44)),
            areaDur,
            {
              followPlayer,
              isMagnet: Boolean(vfx.isMagnet),
              appliesDragonRain: isRain,
              pullStrength: isFrontPull ? 360 : vfx.pullStrength,
            }
          );
          if (!isRain) {
            for (const m of this.monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - cx, m.y - cy) <= dotRadius + m.radius) {
                this.applySkillKeywordEffectsToMonster(m, vfx, cx, cy, Math.max(20, dmg));
              }
            }
          }
          this.spawnRingParticle(cx, cy, vfx.primaryColor, dotRadius);
          this.shakeMag = Math.max(this.shakeMag, 3.0);
        } else if (vfx.delivery !== 'heal_nova' && !vfx.appliesProtectVortex && !vfx.appliesFanBurst) {
          const burstRadius = isFrontPull ? 155 + skill.level * 6 : 128 + skill.level * 6;
          const burstLife =
            vfx.durationSec !== undefined
              ? Math.max(0.85, Math.min(60, vfx.durationSec))
              : vfx.appliesPull
                ? 2.2
                : 0.85;
          this.spawnParsedKeywordArea(vfx, cx, cy, burstRadius, Math.max(26, dmg), burstLife, {
            followPlayer,
            isMagnet: Boolean(vfx.isMagnet),
            pullStrength: isFrontPull ? 360 : vfx.pullStrength,
          });
          this.spawnRingParticle(cx, cy, vfx.primaryColor, burstRadius);
          this.spawnSparks(cx, cy, vfx.glowColor, 14, 180);
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - cx, m.y - cy) <= burstRadius + m.radius) {
              const ang = Math.atan2(m.y - cy, m.x - cx);
              const hitDmg = Math.max(26, dmg);
              this.damageMonster(
                m,
                hitDmg,
                true,
                ang,
                vfx.appliesPull ? 20 : vfx.appliesKnockback ? 240 : 120,
                true,
                'player',
                Boolean(vfx.appliesExecute)
              );
              this.applySkillKeywordEffectsToMonster(m, vfx, cx, cy, hitDmg);
            }
          }
          this.shakeMag = Math.max(this.shakeMag, 5.2);
        }

        this.spawnParsedSummons(vfx, tpl.name, aim, Math.max(20, dmg), stats);
        break;
      }
    }

    // Track main skill casts for sub-skill unlock progression + trigger Auto-Combo chain
    const nextCastCount = (this.skillCastCounts[skill.skillId] ?? 0) + 1;
    this.skillCastCounts[skill.skillId] = nextCastCount;
    if (this.unlockedSkillIds.has(skill.skillId) || tpl.fromItemId?.startsWith('mat_tich_')) {
      this.persistManualPlayerState();
    }

    if (tpl.subSkills && tpl.subSkills.length > 0) {
      let comboDelay = 0.24;
      for (const sub of tpl.subSkills) {
        const evalRes = this.isSubSkillUnlocked(skill.skillId, skill.level, nextCastCount, sub);
        if (!evalRes.unlocked) continue;
        if (this.subSkillAutoCombo[sub.id] === false) continue;
        if ((this.subSkillCooldowns[sub.id] ?? 0) > 0) continue;
        if (p.mp < sub.mpCost) continue;
        this.pendingAutoComboQueue.push({
          subSkillId: sub.id,
          timer: comboDelay,
          targetWorld,
        });
        comboDelay += 0.28;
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
    const pad = this.getWallPad();
    return Math.max(pad, Math.min(this.getWorldW() - pad, x));
  }

  private clampWorldY(y: number): number {
    const pad = this.getWallPad();
    return Math.max(pad, Math.min(this.getWorldH() - pad, y));
  }

  private resolveCircleObstacles(ent: { x: number; y: number; radius: number }) {
    const w = this.getWorldW();
    const h = this.getWorldH();
    const wallPad = this.getWallPad();
    const isPlayer = ent === this.player;
    const gateY = this.zone === 'citadel' ? CITADEL_GATE_Y : GRAVEYARD_GATE_Y;
    const inGateBand = Math.abs(ent.y - gateY) < GATE_HALF_H - 12;
    const gatePassable = isPlayer && this.gateOpen >= 0.72 && inGateBand;

    const inFarmCitadelBand = Math.abs(ent.x - FARM_GATE_CITADEL_X) < FARM_GATE_HALF_W - 12;
    const farmCitadelPassable =
      isPlayer &&
      this.zone === 'citadel' &&
      this.player.profession === 'farmer' &&
      this.farmGateOpen >= 0.72 &&
      inFarmCitadelBand;

    const inFarmExitBand = Math.abs(ent.x - FARM_EXIT_GATE_X) < FARM_GATE_HALF_W - 12;
    const farmExitPassable =
      isPlayer &&
      this.zone === 'farm' &&
      this.farmGateOpen >= 0.72 &&
      inFarmExitBand;

    const inSmithyCitadelBand = Math.abs(ent.x - SMITHY_GATE_CITADEL_X) < SMITHY_GATE_HALF_W - 12;
    const smithyCitadelPassable =
      isPlayer &&
      this.zone === 'citadel' &&
      this.player.profession === 'blacksmith' &&
      this.smithyGateOpen >= 0.72 &&
      inSmithyCitadelBand;

    const inSmithyExitBand = Math.abs(ent.x - SMITHY_EXIT_GATE_X) < SMITHY_GATE_HALF_W - 12;
    const smithyExitPassable =
      isPlayer &&
      this.zone === 'smithy' &&
      this.smithyGateOpen >= 0.72 &&
      inSmithyExitBand;

    const inTrainingCitadelBand = Math.abs(ent.y - TRAINING_GATE_CITADEL_Y) < TRAINING_GATE_HALF_H - 12;
    const trainingCitadelPassable =
      isPlayer &&
      this.zone === 'citadel' &&
      this.trainingGateOpen >= 0.72 &&
      inTrainingCitadelBand;

    const inTrainingExitBand = Math.abs(ent.y - TRAINING_EXIT_GATE_Y) < TRAINING_GATE_HALF_H - 12;
    const trainingExitPassable =
      isPlayer &&
      this.zone === 'training' &&
      this.trainingGateOpen >= 0.72 &&
      inTrainingExitBand;

    const radInset = this.zone === 'custom' && this.customCellSize <= 56 ? ent.radius * 0.25 : ent.radius * 0.4;
    const minX =
      (this.zone === 'graveyard' && gatePassable) || trainingCitadelPassable
        ? 12
        : wallPad + radInset;
    const maxX =
      (this.zone === 'citadel' && gatePassable) || trainingExitPassable
        ? w - 12
        : w - wallPad - radInset;
    const minY = farmExitPassable || smithyCitadelPassable ? 12 : wallPad + radInset;
    const maxY = farmCitadelPassable || smithyExitPassable ? h - 12 : h - wallPad - radInset;

    ent.x = Math.max(minX, Math.min(maxX, ent.x));
    ent.y = Math.max(minY, Math.min(maxY, ent.y));

    if (isPlayer && this.heroFlightTimer > 0) {
      return;
    }

    if (this.zone === 'farm') {
      resolveFarmTerrainCollision(ent);
    } else if (this.zone === 'smithy') {
      resolveSmithyTerrainCollision(ent);
    }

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

    // Solid collision footprint for Kệ Sách Võ Công in Training Room
    if (this.zone === 'training') {
      const dx = ent.x - TRAINING_BOOKSHELF_X;
      const dy = ent.y - TRAINING_BOOKSHELF_Y;
      const dist = Math.hypot(dx, dy);
      const minDist = TRAINING_BOOKSHELF_RADIUS + ent.radius * 0.72;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : 1;
        ent.x = TRAINING_BOOKSHELF_X + nx * minDist;
        ent.y = TRAINING_BOOKSHELF_Y + ny * minDist;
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
        const prevZone = this.zone;
        const dest = this.pendingZone;
        const portalCoord = this.pendingPortalTarget;
        this.pendingZone = null;
        this.pendingPortalTarget = null;
        this.zone = dest;
        this.initMonstersForZone();
        this.slashes = [];
        this.clearProjectilesPooled();
        this.vfxPool.clear();
        this.areas = [];
        this.modularStructures = [];
        this.playerHiddenInShelter = false;
        this.attackingHold = false;
        this.skillDragTarget = null;
        this.player.vx = 0;
        this.player.vy = 0;
        this.heroFlightTimer = 0;
        this.heroFlightZ = 0;
        this.resetDragonRideState();
        this.gateOpen = 0.95;
        this.farmGateOpen = 0.95;
        this.smithyGateOpen = 0.95;
        this.trainingGateOpen = 0.95;
        this.farmGateNotice = null;
        this.farmGateDeniedCooldown = false;
        this.smithyGateDeniedCooldown = false;
        this.minePortalCooldown = false;
        this.activeWorkerNoticeId = null;
        this.cameraFreePan = false;
        if (dest === 'citadel') {
          if (prevZone === 'farm') {
            this.player.x = FARM_GATE_CITADEL_X;
            this.player.y = CITADEL_H - 125;
            this.player.facing = 1;
            this.player.aimAngle = -Math.PI / 2;
          } else if (prevZone === 'smithy') {
            this.player.x = SMITHY_GATE_CITADEL_X;
            this.player.y = 104;
            this.player.facing = 1;
            this.player.aimAngle = Math.PI / 2;
          } else if (prevZone === 'training') {
            this.player.x = 112;
            this.player.y = TRAINING_GATE_CITADEL_Y;
            this.player.facing = 1;
            this.player.aimAngle = 0;
          } else if (prevZone === 'custom' && this.lastEnteredCitadelPortal) {
            const ret = this.lastEnteredCitadelPortal;
            const dx = CITADEL_W * 0.5 - ret.citadelX;
            const dy = CITADEL_H * 0.5 - ret.citadelY;
            const len = Math.hypot(dx, dy) || 1;
            const spawnDist = 74;
            this.player.x = this.clampWorldX(ret.citadelX + (dx / len) * spawnDist);
            this.player.y = this.clampWorldY(ret.citadelY + (dy / len) * spawnDist);
            this.resolveCircleObstacles(this.player);
            this.player.facing = dx >= 0 ? 1 : -1;
            this.player.aimAngle = Math.atan2(dy, dx);
          } else {
            this.player.x = CITADEL_W - 132;
            this.player.y = CITADEL_GATE_Y;
            this.player.facing = -1;
            this.player.aimAngle = Math.PI;
          }
          this.nearBlacksmith = false;
          this.blacksmithExitGuard = false;
          void this.refreshAutoCitadelPortals(true);
          this.minions.forEach((mn, idx) => {
            const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 0.9 - Math.PI * 0.45;
            mn.x = this.player.x + Math.cos(ang) * 32;
            mn.y = this.player.y + Math.sin(ang) * 34;
            mn.vx = 0;
            mn.vy = 0;
          });
        } else if (dest === 'training') {
          this.player.x = TRAINING_EXIT_GATE_X - 115;
          this.player.y = TRAINING_EXIT_GATE_Y;
          this.player.facing = -1;
          this.player.aimAngle = Math.PI;
          this.minions.forEach((mn, idx) => {
            const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 0.9 - Math.PI * 0.45;
            mn.x = this.player.x + Math.cos(ang) * 38;
            mn.y = this.player.y + Math.sin(ang) * 38;
            mn.vx = 0;
            mn.vy = 0;
          });
        } else if (dest === 'farm') {
          this.player.x = FARM_EXIT_GATE_X;
          this.player.y = FARM_EXIT_GATE_Y + 95;
          this.player.facing = 1;
          this.player.aimAngle = Math.PI / 2;
          this.minions.forEach((mn, idx) => {
            const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 0.9 - Math.PI * 0.45;
            mn.x = this.player.x + Math.cos(ang) * 42;
            mn.y = this.player.y + 24 + Math.sin(ang) * 36;
            resolveFarmTerrainCollision(mn);
            mn.vx = 0;
            mn.vy = 0;
          });
        } else if (dest === 'smithy') {
          this.player.x = SMITHY_EXIT_GATE_X;
          this.player.y = SMITHY_EXIT_GATE_Y - 76;
          this.player.facing = 1;
          this.player.aimAngle = -Math.PI / 2;
          this.minions.forEach((mn, idx) => {
            const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 0.9 - Math.PI * 0.45;
            mn.x = this.player.x + Math.cos(ang) * 38;
            mn.y = this.player.y - 18 + Math.sin(ang) * 32;
            resolveSmithyTerrainCollision(mn);
            mn.vx = 0;
            mn.vy = 0;
          });
        } else if (dest === 'custom') {
          if (this.customSpawnCell) {
            const sp = cellToWorldCenter(this.customSpawnCell.c, this.customSpawnCell.r, this.customCellSize);
            this.player.x = sp.x;
            this.player.y = sp.y;
          } else {
            this.player.x = this.customWorldW / 2;
            this.player.y = this.customWorldH / 2;
          }
          this.player.facing = 1;
          this.player.aimAngle = -Math.PI / 2;
          this.resolveCircleObstacles(this.player);
          this.minions.forEach((mn, idx) => {
            const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 0.9 - Math.PI * 0.45;
            mn.x = this.player.x + Math.cos(ang) * 36;
            mn.y = this.player.y + Math.sin(ang) * 36;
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

        // Apply explicit portal targetX / targetY if provided
        // Ignore default Map Maker (0, 0) when returning to the exact Citadel portal exited earlier
        const isDefaultZeroReturn =
          dest === 'citadel' &&
          prevZone === 'custom' &&
          Boolean(this.lastEnteredCitadelPortal) &&
          portalCoord?.x === 0 &&
          portalCoord?.y === 0;
        if (
          !isDefaultZeroReturn &&
          portalCoord &&
          typeof portalCoord.x === 'number' &&
          typeof portalCoord.y === 'number'
        ) {
          this.applyPortalArrivalCoords(portalCoord.x, portalCoord.y, dest);
        }

        this.customPortalCooldown = dest === 'citadel' && prevZone === 'custom' ? 1.9 : 1.6;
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

    if (this.zone === 'citadel' || this.zone === 'graveyard') {
      const gateX = this.zone === 'citadel' ? CITADEL_W - 24 : 24;
      const gateY = this.zone === 'citadel' ? CITADEL_GATE_Y : GRAVEYARD_GATE_Y;
      const distToGate = Math.hypot(this.player.x - gateX, this.player.y - gateY);
      const targetOpen = distToGate < 175 ? 1 : 0;
      this.gateOpen += (targetOpen - this.gateOpen) * Math.min(1, 5.5 * dt);

      if (this.active && !this.playerDead && this.transitionPhase === 'none' && this.gateOpen >= 0.72) {
        if (
          this.zone === 'graveyard' &&
          this.player.x <= 48 &&
          Math.abs(this.player.y - GRAVEYARD_GATE_Y) < GATE_HALF_H - 10
        ) {
          this.transitionPhase = 'out';
          this.pendingZone = 'citadel';
          return;
        } else if (
          this.zone === 'citadel' &&
          this.player.x >= CITADEL_W - 48 &&
          Math.abs(this.player.y - CITADEL_GATE_Y) < GATE_HALF_H - 10
        ) {
          this.transitionPhase = 'out';
          this.pendingZone = 'graveyard';
          return;
        }
      }
    }

    // Bottom-left rustic Farm Gate & Top-left Thợ Rèn portal inside Citadel
    if (this.zone === 'citadel') {
      const distToFarmGate = Math.hypot(
        this.player.x - FARM_GATE_CITADEL_X,
        this.player.y - (FARM_GATE_CITADEL_Y - 12)
      );
      if (this.player.profession === 'farmer') {
        const targetFarmOpen = distToFarmGate < 175 ? 1 : 0;
        this.farmGateOpen += (targetFarmOpen - this.farmGateOpen) * Math.min(1, 5.5 * dt);
        if (this.farmGateNotice?.npcName === this.farmGatekeeper.name) {
          this.farmGateNotice = null;
          this.emitHud();
        }
        if (
          this.active &&
          !this.playerDead &&
          this.transitionPhase === 'none' &&
          this.farmGateOpen >= 0.72 &&
          this.player.y >= CITADEL_H - 52 &&
          Math.abs(this.player.x - FARM_GATE_CITADEL_X) < FARM_GATE_HALF_W - 10
        ) {
          this.transitionPhase = 'out';
          this.pendingZone = 'farm';
          return;
        }
      } else {
        this.farmGateOpen += (0 - this.farmGateOpen) * Math.min(1, 6.5 * dt);
        if (this.active && !this.playerDead && this.transitionPhase === 'none') {
          if (distToFarmGate < 98) {
            if (this.player.y > CITADEL_H - 80 && Math.abs(this.player.x - FARM_GATE_CITADEL_X) < FARM_GATE_HALF_W) {
              this.player.y = CITADEL_H - 80;
              if (this.player.vy > 0) this.player.vy = 0;
            }
            this.farmGatekeeper.facing = this.player.x >= this.farmGatekeeper.x ? 1 : -1;
            this.farmGatekeeper.dialogueIndex = 0;
            this.farmGatekeeper.dialogueShowTimer = 4.6;
            if (!this.farmGateDeniedCooldown) {
              this.farmGateDeniedCooldown = true;
              this.activeWorkerNoticeId = this.farmGatekeeper.id;
              this.farmGateNotice = this.makeNpcDialogueNotice(
                this.farmGatekeeper,
                'Khu vực này chỉ dành riêng cho nghề Nông dân, bạn không thể vào trong!'
              );
              this.emitHud();
            }
          } else if (distToFarmGate > 142) {
            this.farmGateDeniedCooldown = false;
            if (this.farmGateNotice?.npcName === this.farmGatekeeper.name) {
              this.farmGateNotice = null;
              this.activeWorkerNoticeId = null;
              this.emitHud();
            }
          }
        }
      }

      // Top-left Thợ Rèn portal (requires profession === 'blacksmith')
      const distToSmithyGate = Math.hypot(
        this.player.x - SMITHY_GATE_CITADEL_X,
        this.player.y - (SMITHY_GATE_CITADEL_Y + 14)
      );
      if (this.player.profession === 'blacksmith') {
        const targetSmithyOpen = distToSmithyGate < 175 ? 1 : 0;
        this.smithyGateOpen += (targetSmithyOpen - this.smithyGateOpen) * Math.min(1, 5.5 * dt);
        if (this.farmGateNotice?.npcName === this.smithyGatekeeper.name) {
          this.farmGateNotice = null;
          this.emitHud();
        }
        if (
          this.active &&
          !this.playerDead &&
          this.transitionPhase === 'none' &&
          this.smithyGateOpen >= 0.72 &&
          this.player.y <= 52 &&
          Math.abs(this.player.x - SMITHY_GATE_CITADEL_X) < SMITHY_GATE_HALF_W - 10
        ) {
          this.transitionPhase = 'out';
          this.pendingZone = 'smithy';
          return;
        }
      } else {
        this.smithyGateOpen += (0 - this.smithyGateOpen) * Math.min(1, 6.5 * dt);
        if (this.active && !this.playerDead && this.transitionPhase === 'none') {
          if (distToSmithyGate < 104) {
            if (this.player.y < 84 && Math.abs(this.player.x - SMITHY_GATE_CITADEL_X) < SMITHY_GATE_HALF_W) {
              this.player.y = 84;
              if (this.player.vy < 0) this.player.vy = 0;
            }
            this.smithyGatekeeper.facing = this.player.x >= this.smithyGatekeeper.x ? 1 : -1;
            this.smithyGatekeeper.dialogueIndex = 0;
            this.smithyGatekeeper.dialogueShowTimer = 4.6;
            if (!this.smithyGateDeniedCooldown) {
              this.smithyGateDeniedCooldown = true;
              this.activeWorkerNoticeId = this.smithyGatekeeper.id;
              this.farmGateNotice = this.makeNpcDialogueNotice(
                this.smithyGatekeeper,
                'Khu vực này chỉ dành riêng cho Thợ Rèn, người ngoài không được phép vào!'
              );
              this.emitHud();
            }
          } else if (distToSmithyGate > 148) {
            this.smithyGateDeniedCooldown = false;
            if (this.farmGateNotice?.npcName === this.smithyGatekeeper.name) {
              this.farmGateNotice = null;
              this.activeWorkerNoticeId = null;
              this.emitHud();
            }
          }
        }
      }

      // West Training Room Gate inside Citadel (open to all professions)
      const distToTrainingGate = Math.hypot(
        this.player.x - TRAINING_GATE_CITADEL_X,
        this.player.y - TRAINING_GATE_CITADEL_Y
      );
      const targetTrainOpen = distToTrainingGate < 175 ? 1 : 0;
      this.trainingGateOpen += (targetTrainOpen - this.trainingGateOpen) * Math.min(1, 5.5 * dt);
      if (
        this.active &&
        !this.playerDead &&
        this.transitionPhase === 'none' &&
        this.trainingGateOpen >= 0.72 &&
        this.player.x <= 48 &&
        Math.abs(this.player.y - TRAINING_GATE_CITADEL_Y) < TRAINING_GATE_HALF_H - 10
      ) {
        this.transitionPhase = 'out';
        this.pendingZone = 'training';
        return;
      }
    } else if (this.zone === 'training') {
      const distToExit = Math.hypot(
        this.player.x - TRAINING_EXIT_GATE_X,
        this.player.y - TRAINING_EXIT_GATE_Y
      );
      const targetTrainExitOpen = distToExit < 175 ? 1 : 0;
      this.trainingGateOpen += (targetTrainExitOpen - this.trainingGateOpen) * Math.min(1, 5.5 * dt);
      if (
        this.active &&
        !this.playerDead &&
        this.transitionPhase === 'none' &&
        this.trainingGateOpen >= 0.72 &&
        this.player.x >= TRAINING_W - 48 &&
        Math.abs(this.player.y - TRAINING_EXIT_GATE_Y) < TRAINING_GATE_HALF_H - 10
      ) {
        this.transitionPhase = 'out';
        this.pendingZone = 'citadel';
        return;
      }
    } else if (this.zone === 'farm') {
      const distToExit = Math.hypot(
        this.player.x - FARM_EXIT_GATE_X,
        this.player.y - FARM_EXIT_GATE_Y
      );
      const targetFarmOpen = distToExit < 175 ? 1 : 0;
      this.farmGateOpen += (targetFarmOpen - this.farmGateOpen) * Math.min(1, 5.5 * dt);
      if (
        this.active &&
        !this.playerDead &&
        this.transitionPhase === 'none' &&
        this.farmGateOpen >= 0.72 &&
        this.player.y <= 58 &&
        Math.abs(this.player.x - FARM_EXIT_GATE_X) < FARM_GATE_HALF_W - 10
      ) {
        this.transitionPhase = 'out';
        this.pendingZone = 'citadel';
      }
    } else if (this.zone === 'smithy') {
      const distToExit = Math.hypot(
        this.player.x - SMITHY_EXIT_GATE_X,
        this.player.y - SMITHY_EXIT_GATE_Y
      );
      const targetSmithyOpen = distToExit < 175 ? 1 : 0;
      this.smithyGateOpen += (targetSmithyOpen - this.smithyGateOpen) * Math.min(1, 5.5 * dt);
      if (
        this.active &&
        !this.playerDead &&
        this.transitionPhase === 'none' &&
        this.smithyGateOpen >= 0.72 &&
        this.player.y >= SMITHY_H - 54 &&
        Math.abs(this.player.x - SMITHY_EXIT_GATE_X) < SMITHY_GATE_HALF_W - 10
      ) {
        this.transitionPhase = 'out';
        this.pendingZone = 'citadel';
        return;
      }

      // North placeholder portal ("Hang động thợ mỏ")
      const distToMine = Math.hypot(
        this.player.x - MINE_PORTAL_X,
        this.player.y - (MINE_PORTAL_Y + 34)
      );
      if (this.active && !this.playerDead && this.transitionPhase === 'none') {
        if (distToMine < 98) {
          if (this.player.y < 142 && Math.abs(this.player.x - MINE_PORTAL_X) < 88) {
            this.player.y = 142;
            if (this.player.vy < 0) this.player.vy = 0;
          }
          if (!this.minePortalCooldown) {
            this.minePortalCooldown = true;
            this.activeWorkerNoticeId = null;
            this.farmGateNotice = {
              id: this.nextId++,
              npcName: 'Hang động thợ mỏ',
              message: 'Khu vực này đang được khai phá, sẽ sớm mở cửa!',
              isPortalNotice: true,
            };
            this.emitHud();
          }
        } else if (distToMine > 148) {
          this.minePortalCooldown = false;
          if (this.farmGateNotice?.npcName === 'Hang động thợ mỏ') {
            this.farmGateNotice = null;
            this.emitHud();
          }
        }
      }
    }

    // Custom portals placed via Map Editor or Map Maker
    if (this.customPortalCooldown > 0) {
      this.customPortalCooldown = Math.max(0, this.customPortalCooldown - dt);
    } else if (this.active && !this.playerDead && this.transitionPhase === 'none' && !this.customPortalFetching) {
      const portals = this.customPortalsByZone[this.zone];
      if (portals && portals.length > 0) {
        const triggerDist = Math.max(28, Math.min(42, this.getActiveCellSize() * 0.85));
        for (const pt of portals) {
          const d = Math.hypot(this.player.x - pt.x, this.player.y - pt.y);
          if (d < triggerDist) {
            const resolved = resolvePortalTargetZone(pt.targetMapRaw ?? pt.to);
            if (resolved.zone) {
              if (resolved.zone !== this.zone) {
                this.customPortalCooldown = 1.6;
                this.pendingPortalTarget =
                  typeof pt.targetX === 'number' || typeof pt.targetY === 'number'
                    ? { x: pt.targetX, y: pt.targetY }
                    : null;
                this.transitionPhase = 'out';
                this.pendingZone = resolved.zone;
                return;
              }
            } else if (resolved.customFile) {
              this.customPortalCooldown = 2.0;
              void this.teleportViaPortalToPublicMap(resolved.customFile, pt.targetX, pt.targetY);
              return;
            }
          }
        }
      }
      // Auto-generated portals in Citadel loaded from /maps/index.json
      if (this.zone === 'citadel' && this.autoCitadelPortals.length > 0) {
        const triggerDist = 38;
        for (const pt of this.autoCitadelPortals) {
          const d = Math.hypot(this.player.x - pt.x, this.player.y - pt.y);
          if (d < triggerDist) {
            this.customPortalCooldown = 2.0;
            this.lastEnteredCitadelPortal = {
              file: pt.file,
              citadelX: pt.x,
              citadelY: pt.y,
              name: pt.name,
            };
            void this.teleportViaPortalToPublicMap(pt.file);
            return;
          }
        }
      }
    }
  }

  private applyPortalArrivalCoords(targetX: number, targetY: number, destZone: GameZone) {
    const cs = destZone === 'custom' ? this.customCellSize : EDITOR_CELL_SIZE;
    const w = this.getWorldW();
    const h = this.getWorldH();
    const looksLikeTile =
      Math.abs(targetX) <= 60 && Math.abs(targetY) <= 60 && Math.floor(w / cs) > targetX && Math.floor(h / cs) > targetY;
    const wx = looksLikeTile ? targetX * cs + cs * 0.5 : targetX;
    const wy = looksLikeTile ? targetY * cs + cs * 0.5 : targetY;
    this.player.x = wx;
    this.player.y = wy;
    this.resolveCircleObstacles(this.player);
    this.minions.forEach((mn, idx) => {
      const ang = (idx / Math.max(1, this.minions.length)) * Math.PI * 0.9 - Math.PI * 0.45;
      mn.x = this.clampWorldX(this.player.x + Math.cos(ang) * 32);
      mn.y = this.clampWorldY(this.player.y + Math.sin(ang) * 32);
      mn.vx = 0;
      mn.vy = 0;
    });
  }

  private async teleportViaPortalToPublicMap(file: string, targetX?: number, targetY?: number) {
    this.customPortalFetching = true;
    try {
      const res = await this.loadPublicMapByFile(file);
      if (res.ok) {
        if (typeof targetX === 'number' && typeof targetY === 'number') {
          this.applyPortalArrivalCoords(targetX, targetY, this.zone);
          this.camX = this.player.x;
          this.camY = this.player.y;
          this.clampCamera();
          this.emitHud();
        }
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 72,
          `Đến ${this.customMapName || file.replace(/\.json$/i, '')}`,
          '#22d3ee',
          15
        );
      } else {
        if (this.lastEnteredCitadelPortal?.file === file) {
          this.lastEnteredCitadelPortal = null;
        }
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 72,
          `Chưa có file /maps/${file}`,
          '#fbbf24',
          14
        );
      }
    } finally {
      this.customPortalFetching = false;
    }
  }

  private damageMonster(
    m: MonsterState,
    dmg: number,
    crit: boolean,
    knockAngle: number,
    knockForce: number,
    canDrop: boolean,
    source: 'player' | 'skill_necro' | 'minion' = 'player',
    appliesExecute = false
  ) {
    if (!m.alive) return;

    // Armor Break / Phá giáp amplifies incoming damage
    if ((m.armorBreakTimer ?? 0) > 0 && (m.armorBreakPct ?? 0) > 0) {
      dmg = Math.round(dmg * (1 + Math.min(0.85, (m.armorBreakPct ?? 35) / 100)));
    }

    // Execute / Kết liễu doubles crit damage when target HP < 30%
    let isExecuteProc = false;
    if (appliesExecute && m.hp / Math.max(1, m.maxHp) < 0.3) {
      isExecuteProc = true;
      dmg = Math.round(dmg * (crit ? 2.0 : 2.5));
      crit = true;
    }

    // Lifesteal & ManaSteal recovery + pooled homing orbs
    if (source === 'player' && dmg > 0 && !this.playerDead && this.activeBuffs.length > 0) {
      const bonuses = this.getActiveBuffBonuses();
      const stats = this.getEffectiveStats();
      if (bonuses.lifestealPct > 0) {
        const healAmt = Math.max(1, Math.round((dmg * bonuses.lifestealPct) / 100));
        if (this.player.hp < stats.maxHp) {
          this.player.hp = Math.min(stats.maxHp, this.player.hp + healAmt);
        }
        this.vfxPool.emitLeechOrb(m.x, m.y - 24 * m.scale, 'hp', 2);
      }
      if (bonuses.manaStealPct > 0) {
        const mpAmt = Math.max(1, Math.round((dmg * bonuses.manaStealPct) / 100));
        if (this.player.mp < stats.maxMp) {
          this.player.mp = Math.min(stats.maxMp, this.player.mp + mpAmt);
        }
        this.vfxPool.emitLeechOrb(m.x, m.y - 28 * m.scale, 'mp', 2);
      }
    }

    if (m.isTrainingDummy) {
      m.hp = Math.max(1, m.hp - dmg);
      m.hitFlash = 0.16;
      m.vx += Math.cos(knockAngle) * knockForce;
      m.vy += Math.sin(knockAngle) * knockForce;
      const now = this.elapsed;
      const hasActiveDot =
        (m.burnTimer ?? 0) > 0 ||
        (m.poisonTimer ?? 0) > 0 ||
        (m.bleedTimer ?? 0) > 0 ||
        (m.internalInjuryTimer ?? 0) > 0;
      if (!m.dummyWindowStart || (now - (m.dummyLastHitAt ?? 0) > 4.5 && !hasActiveDot)) {
        m.dummyWindowStart = now;
        m.dummyWindowDamage = 0;
      }
      m.dummyLastHitAt = now;
      m.dummyTotalDamage = (m.dummyTotalDamage ?? 0) + dmg;
      m.dummyWindowDamage = (m.dummyWindowDamage ?? 0) + dmg;
      m.dummyDps = Math.round(
        m.dummyWindowDamage / Math.max(0.6, now - m.dummyWindowStart)
      );
      m.dummyHealTimer = 2.6;
      m.dummyIdleResetTimer = 2.6;

      chibiAudio.hit(crit);
      this.spawnFloatingText(
        m.x + (Math.random() - 0.5) * 20,
        m.y - 54 * m.scale,
        isExecuteProc ? `KẾT LIỄU ${dmg}!` : crit ? `${dmg}!` : `${dmg}`,
        isExecuteProc ? '#f43f5e' : crit ? '#fde047' : '#ffffff',
        isExecuteProc ? 24 : crit ? 22 : 15
      );
      this.spawnSparks(
        m.x,
        m.y - 18,
        isExecuteProc ? '#f43f5e' : crit ? '#fde047' : '#f59e0b',
        crit ? 12 : 6,
        crit ? 200 : 130
      );
      return;
    }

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
      isExecuteProc ? `KẾT LIỄU ${dmg}!` : crit ? `${dmg}!` : `${dmg}`,
      isExecuteProc ? '#f43f5e' : crit ? '#fde047' : '#ffffff',
      isExecuteProc ? 24 : crit ? 22 : 15
    );
    this.spawnSparks(
      m.x,
      m.y - 18,
      isExecuteProc ? '#f43f5e' : crit ? '#fde047' : '#fb7185',
      crit ? 14 : 7,
      crit ? 220 : 140
    );

    // Equipment & Skill drops disabled — only bone material drops on death!
    void canDrop;

    const isUnconqueredGrave = this.zone === 'graveyard' && !this.conqueredMaps.graveyard;
    const isCoopOnline = this.isCoopActiveInCurrentZone();
    if (isCoopOnline) {
      this.coopClient!.sendAttackMonster({
        monsterId: m.id,
        dmg,
        crit,
        knockAngle,
        knockForce,
        source,
        mx: m.x,
        my: m.y,
      });
      // Wait for authoritative server world:monster_dead & world:personal_loot!
      return;
    }

    if (m.hp <= 0) {
      m.alive = false;
      m.respawnTimer = isUnconqueredGrave
        ? 999999
        : m.tier === 'boss'
          ? 12
          : m.tier === 'sub_boss'
            ? 8
            : m.tier === 'elite'
              ? 5.2
              : 3.6;
      this.kills += 1;
      chibiAudio.monsterDie();
      const dieColor =
        m.tier === 'boss' ? '#ef4444' : m.tier === 'sub_boss' ? '#facc15' : '#fb7185';
      this.spawnRingParticle(m.x, m.y, dieColor, 68 * m.scale);
      this.spawnPetals(m.x, m.y - 16, dieColor, 16, 210);
      this.spawnSparks(m.x, m.y - 16, '#fde047', 12, 180);

      if (isUnconqueredGrave && !m.isCustomPlaced && m.id >= 1 && m.id <= 100 && !this.graveyardQuest.killedIds.includes(m.id)) {
        this.graveyardQuest.killedIds.push(m.id);
      }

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
        life: 15,
        maxLife: 15,
        fallProg: 0,
        killedByPlayer,
        summonTried: false,
      };
      this.corpses.push(corpse);

      if (killedByPlayer && (source === 'skill_necro' || m.necroCursedTimer > 0)) {
        corpse.summonTried = true;
        this.trySummonFromCorpse(corpse, 1);
      }

      // Exact bone material drop tables (guaranteed Gold/Red bone on first kill in unconquered Graveyard)
      if (m.tier === 'boss') {
        this.rollAndDropBones(m.x, m.y, 'boss');
        this.gainXp(500);
        if (isUnconqueredGrave && !m.isCustomPlaced && !this.graveyardQuest.bossDefeated) {
          this.shakeMag = Math.max(this.shakeMag, 2.4);
          this.graveyardQuest.bossDefeated = true;
          this.spawnBoneDrop(m.x + 18, m.y + 8, 'red');
          this.spawnFloatingText(m.x, m.y - 120, 'Chắc chắn rơi +1 Xương Đỏ!', '#f87171', 22);
          this.bossSpawned = false;
          this.startBossQuakeCutscene(m.x, m.y);
        } else {
          this.shakeMag = Math.max(this.shakeMag, 14);
          this.bossSpawned = false;
          this.bossCountdown = BOSS_SPAWN_SEC;
        }
      } else if (m.tier === 'sub_boss') {
        this.rollAndDropBones(m.x, m.y, 'sub_boss');
        this.gainXp(180);
        this.shakeMag = Math.max(this.shakeMag, 10);
        if (isUnconqueredGrave && !m.isCustomPlaced && !this.graveyardQuest.subBossDefeated) {
          this.graveyardQuest.subBossDefeated = true;
          this.spawnBoneDrop(m.x + 18, m.y + 8, 'gold');
          this.spawnFloatingText(m.x, m.y - 110, 'Chắc chắn rơi +1 Xương Vàng!', '#facc15', 21);
          this.subBossSpawned = false;
          this.spawnUnconqueredRedBossGroup();
        } else {
          this.subBossSpawned = false;
          this.subBossCountdown = SUB_BOSS_SPAWN_SEC;
        }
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

      this.rollCustomMonsterDrops(m);
    }
  }

  private rollCustomMonsterDrops(m: MonsterState) {
    if (!m.drops || m.drops.length === 0) return;
    for (let idx = 0; idx < m.drops.length; idx++) {
      const entry = m.drops[idx];
      const rawChance = Number(entry.chance);
      if (!Number.isFinite(rawChance) || rawChance <= 0) continue;
      const prob = rawChance > 1 ? Math.min(1, rawChance / 100) : rawChance;
      if (Math.random() >= prob) continue;

      const eq = createEquipmentFromCatalog(entry.itemId);
      if (!eq) continue;
      const ang = (idx / Math.max(1, m.drops.length)) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 16 + Math.random() * 20;
      this.spawnCatalogEquipDrop(m.x + Math.cos(ang) * dist, m.y + Math.sin(ang) * dist, eq);
      const rInfo = RARITY_INFO[eq.rarity];
      this.spawnFloatingText(
        m.x,
        m.y - 88 - idx * 18,
        `Rơi: ${eq.name}!`,
        rInfo.color,
        15
      );
    }
  }

  private spawnCatalogEquipDrop(x: number, y: number, equip: EquipmentItem) {
    const cx = this.clampWorldX(x);
    const cy = this.clampWorldY(y);
    const orbId = this.nextId++;
    const vfx = parseDropVfxFromVietnameseText(equip.dropVfx, equip.rarity);

    const orb: DroppedSkillOrb = {
      id: orbId,
      x: cx,
      y: cy,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      equip,
      hasLightPillar: Boolean(vfx?.lightPillar),
      pillarActive: Boolean(vfx?.lightPillar && !vfx.convergeDragons),
      pillarColor: vfx?.pillarColor,
      age: 0,
      life: 90,
    };
    this.drops.push(orb);
    chibiAudio.skillDrop();

    if (vfx) {
      if (vfx.shake) {
        this.dropShakeDuration = Math.max(this.dropShakeDuration, vfx.shakeDuration);
        this.dropShakeTimer = Math.max(this.dropShakeTimer, vfx.shakeDuration);
        this.dropShakeMag = Math.max(
          this.dropShakeMag,
          vfx.shakeDuration >= 1.9 ? 12 : 8.5
        );
      }
      if (vfx.cameraZoomOut && !this.editorActive && this.viewMode !== 'firstperson') {
        this.dropZoomTarget = Math.min(this.dropZoomTarget, vfx.targetZoomFactor);
        this.dropZoomHoldTimer = Math.max(this.dropZoomHoldTimer, vfx.convergeDragons ? 0.35 : 1.05);
        if (this.dropCamBlend > 0.12) {
          this.dropCamTargetX = this.dropCamTargetX * 0.45 + cx * 0.55;
          this.dropCamTargetY = this.dropCamTargetY * 0.45 + cy * 0.55;
        } else {
          this.dropCamTargetX = cx;
          this.dropCamTargetY = cy;
        }
      }
      if (vfx.convergeDragons) {
        this.dropConvergeEffects.push(
          createDropConvergeEvent(
            this.nextId++,
            orbId,
            cx,
            cy,
            vfx.dragonColors,
            vfx.flash,
            vfx.lightPillar,
            vfx.pillarColor,
            {
              dragonCount: vfx.dragonCount,
              dragonScale: vfx.dragonScale,
              cameraZoomOut: vfx.cameraZoomOut,
              targetZoomFactor: vfx.targetZoomFactor,
            }
          )
        );
      } else if (vfx.flash) {
        this.screenFlash = Math.max(this.screenFlash, 0.92);
        this.screenFlashColor = '#fef9c3';
        this.spawnRingParticle(cx, cy, vfx.pillarColor, 96);
        this.spawnDiamonds(cx, cy - 12, '#ffffff', vfx.pillarColor, 18, 200);
      }
    }
  }

  private resetDropCameraState() {
    this.dropZoomFactor = 1;
    this.dropZoomTarget = 1;
    this.dropZoomHoldTimer = 0;
    this.dropCamBlend = 0;
    this.dropCamTargetX = this.camX;
    this.dropCamTargetY = this.camY;
    this.dropVignetteIntensity = 0;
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
    const tpl = getSkillTemplate(sk.skillId);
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
    const tpl = getSkillTemplate(sk.skillId);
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
      `Đã hủy: ${getSkillTemplate(current.skill.skillId).name}`,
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
      this.unlockedSkillIds.delete(skillId);
      this.persistManualPlayerState();
      chibiAudio.equipItem();
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 78,
        `Đã hủy kỹ năng: ${getSkillTemplate(skillId).name}`,
        '#f87171',
        14
      );
      this.emitHud();
    }
  }

  private pushNotice(skill: OwnedSkill, action: 'equipped' | 'upgraded' | 'stored') {
    const tpl = getSkillTemplate(skill.skillId);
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

  // ==================== OBJECT POOL HELPERS (180 PARTICLES / 40 PROJECTILES) ====================
  private releaseParticleAt(index: number) {
    const lastIdx = this.particles.length - 1;
    const pt = this.particles[index];
    if (index !== lastIdx) {
      this.particles[index] = this.particles[lastIdx];
    }
    this.particles.pop();
    pt.life = 0;
    pt.gravity = undefined;
    pt.rot = undefined;
    pt.vrot = undefined;
    pt.additive = undefined;
    pt.shape = undefined;
    if (this.particlePool.length < MAX_PARTICLE_POOL) {
      this.particlePool.push(pt);
    }
  }

  private clearParticlesPooled() {
    while (this.particles.length > 0) {
      this.releaseParticleAt(this.particles.length - 1);
    }
  }

  private spawnParticlePooled(init: Particle) {
    let pt: Particle;
    if (this.particlePool.length > 0) {
      pt = this.particlePool.pop()!;
    } else if (this.particles.length >= MAX_PARTICLE_POOL) {
      pt = this.particles[0];
      const last = this.particles.pop()!;
      if (this.particles.length > 0) {
        this.particles[0] = last;
      }
    } else {
      pt = { ...init };
    }
    pt.x = init.x;
    pt.y = init.y;
    pt.vx = init.vx;
    pt.vy = init.vy;
    pt.size = init.size;
    pt.color = init.color;
    pt.alpha = init.alpha;
    pt.life = init.life;
    pt.maxLife = init.maxLife;
    pt.gravity = init.gravity;
    pt.shape = init.shape;
    pt.rot = init.rot;
    pt.vrot = init.vrot;
    pt.additive = init.additive;
    this.particles.push(pt);
  }

  private releaseProjectileAt(index: number) {
    const lastIdx = this.projectiles.length - 1;
    const pr = this.projectiles[index];
    if (index !== lastIdx) {
      this.projectiles[index] = this.projectiles[lastIdx];
    }
    this.projectiles.pop();
    pr.hitIds.clear();
    pr.trail.length = 0;
    pr.vfxProfile = undefined;
    pr.spinAngle = undefined;
    pr.isEnemy = undefined;
    pr.isAlly = undefined;
    pr.explodeRadius = undefined;
    pr.explodeDamage = undefined;
    pr.weaveAmp = undefined;
    pr.weaveFreq = undefined;
    pr.weavePhase = undefined;
    if (this.projectilePool.length < MAX_PROJECTILE_POOL) {
      this.projectilePool.push(pr);
    }
  }

  private clearProjectilesPooled() {
    while (this.projectiles.length > 0) {
      this.releaseProjectileAt(this.projectiles.length - 1);
    }
  }

  private spawnProjectilePooled(
    init: Omit<Projectile, 'hitIds' | 'trail'>
  ): Projectile {
    let pr: Projectile;
    if (this.projectilePool.length > 0) {
      pr = this.projectilePool.pop()!;
    } else if (this.projectiles.length >= MAX_PROJECTILE_POOL) {
      // Recycle oldest non-angel projectile (fallback index 0)
      let recycleIdx = this.projectiles.findIndex((p) => p.kind !== 'angel_wave');
      if (recycleIdx === -1) recycleIdx = 0;
      pr = this.projectiles[recycleIdx];
      const last = this.projectiles.pop()!;
      if (recycleIdx < this.projectiles.length) {
        this.projectiles[recycleIdx] = last;
      }
    } else {
      pr = {
        ...init,
        hitIds: new Set<number>(),
        trail: [],
      };
    }
    pr.id = init.id;
    pr.x = init.x;
    pr.y = init.y;
    pr.vx = init.vx;
    pr.vy = init.vy;
    pr.angle = init.angle;
    pr.spinAngle = init.spinAngle;
    pr.radius = init.radius;
    pr.damage = init.damage;
    pr.color = init.color;
    pr.glow = init.glow;
    pr.life = init.life;
    pr.maxLife = init.maxLife;
    pr.pierce = init.pierce;
    pr.homing = init.homing;
    pr.isEnemy = init.isEnemy;
    pr.isAlly = init.isAlly;
    pr.kind = init.kind;
    pr.vfxProfile = init.vfxProfile;
    pr.explodeRadius = init.explodeRadius;
    pr.explodeDamage = init.explodeDamage;
    pr.weaveAmp = init.weaveAmp;
    pr.weaveFreq = init.weaveFreq;
    pr.weavePhase = init.weavePhase;
    pr.hitIds.clear();
    pr.trail.length = 0;
    this.projectiles.push(pr);
    return pr;
  }

  // ==================== PARTICLE HELPERS ====================
  private spawnRingParticle(x: number, y: number, color: string, size: number) {
    this.spawnParticlePooled({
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
      this.spawnParticlePooled({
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
      this.spawnParticlePooled({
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
      this.spawnParticlePooled({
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

  private spawnUnconqueredRedBossGroup() {
    const killedSet = new Set(this.graveyardQuest.killedIds);
    for (const def of GRAVEYARD_100_SPAWNS) {
      const isRedGroup = def.id === 100 || GRAVEYARD_BOSS_RED_ESCORT_IDS.includes(def.id);
      if (!isRedGroup || killedSet.has(def.id)) continue;
      if (this.monsters.some((m) => m.id === def.id && m.alive)) continue;
      const m = this.spawnMonster(def);
      m.respawnTimer = 999999;
      this.monsters.push(m);
    }
    this.bossSpawned = true;
    chibiAudio.bossSpawn();
    this.shakeMag = Math.max(this.shakeMag, 12);
    this.spawnRingParticle(BOSS_SPAWN_X, BOSS_SPAWN_Y, '#ef4444', 200);
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 95,
      'Boss Đỏ đã xuất hiện ở Đông Bắc!',
      '#f87171',
      22
    );
  }

  public skipCutscene() {
    // Cutscenes cannot be skipped per user request
  }

  private dissolveBossCorpse() {
    const bossCorpse = this.corpses.find((c) => c.tier === 'boss');
    const bx = bossCorpse ? bossCorpse.x : this.cutsceneBossX;
    const by = bossCorpse ? bossCorpse.y : this.cutsceneBossY;
    this.corpses = this.corpses.filter((c) => c.tier !== 'boss');

    // Soft rising radiant aura beam as Boss Đỏ dissolves peacefully
    this.angelSkyBeams.push({
      x: bx,
      y: by,
      life: 2.8,
      maxLife: 2.8,
      width: 190,
      isTeleport: true,
    });
    this.spawnRingParticle(bx, by, '#fef08a', 140);
    this.spawnRingParticle(bx, by, '#fca5a5', 95);
    this.spawnDiamonds(bx, by - 16, '#fef9c3', '#fda4af', 22, 165);
    for (let i = 0; i < 20; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * 48;
      this.spawnParticlePooled({
        x: bx + Math.cos(ang) * r,
        y: by + Math.sin(ang) * r * 0.55 - 8,
        vx: (Math.random() - 0.5) * 32,
        vy: -36 - Math.random() * 68,
        size: 3 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#fef08a' : '#bae6fd',
        alpha: 0.9,
        life: 1.5 + Math.random() * 0.9,
        maxLife: 2.4,
        shape: 'diamond',
      });
    }
    chibiAudio.goddessBlessing();
  }

  private startBossQuakeCutscene(bossX: number, bossY: number) {
    this.cutscenePhase = 'boss_quake';
    this.cutsceneTimer = 0;
    this.cutsceneDuration = 5.0;
    this.cutsceneHoldStarted = false;
    this.cutsceneHoldTimer = 0;
    this.cutsceneBossX = bossX;
    this.cutsceneBossY = bossY;
    this.cutsceneFocusX = Math.max(320, Math.min(GRAVEYARD_W - 320, bossX));
    this.cutsceneFocusY = Math.max(240, Math.min(GRAVEYARD_H - 240, bossY));
    // Teleport player right next to the boss corpse wherever they are on the map
    this.player.x = bossX + 35;
    this.player.y = bossY + 15;
    this.player.vx = 0;
    this.player.vy = 0;
    this.clearProjectilesPooled();
    this.bossTelegraphs = [];
    this.areas = [];
    this.modularStructures = [];
    this.playerHiddenInShelter = false;
    this.attackingHold = false;
    this.skillDragTarget = null;
    this.cutsceneNpcs = [];
    this.cutsceneTargets.clear();
    this.mazeDismantleProgress.clear();
    this.shakeMag = 2.0;
    this.spawnFloatingText(bossX, bossY - 140, 'BOSS ĐỎ ĐÃ GỤC NGÃ!', '#fca5a5', 24);
    this.emitHud();
  }

  private startVictorySoldiersCutscene(bossX: number, bossY: number) {
    this.cutscenePhase = 'victory_soldiers';
    this.cutsceneTimer = 0;
    this.cutsceneDuration = 5.0;
    this.cutsceneHoldStarted = false;
    this.cutsceneHoldTimer = 0;
    this.cutsceneBossX = bossX;
    this.cutsceneBossY = bossY;
    this.cutsceneFocusX = Math.max(320, Math.min(GRAVEYARD_W - 320, bossX));
    this.cutsceneFocusY = Math.max(240, Math.min(GRAVEYARD_H - 240, bossY));
    this.clearProjectilesPooled();
    this.bossTelegraphs = [];
    this.areas = [];
    this.modularStructures = [];
    this.playerHiddenInShelter = false;
    this.attackingHold = false;
    this.skillDragTarget = null;
    this.cutsceneNpcs = [];
    this.cutsceneTargets.clear();
    this.mazeDismantleProgress.clear();

    // Phase 2: 6 Soldiers rush out FIRST to encircle the fallen Boss spot and stand for 5s
    const soldierLines = [
      'Thủ lĩnh đã ngã xuống!',
      'Giải phóng Nghĩa Trang rồi!',
      'Ngươi thật dũng cảm!',
      'Thành lũy được an toàn!',
      'Chiến thắng vang dội!',
      'Vinh quang cho anh hùng!',
    ];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const tx = bossX + Math.cos(ang) * 118;
      const ty = bossY + Math.sin(ang) * 84;
      const startX = Math.max(110, bossX - 660 - (i % 3) * 85);
      const startY = Math.min(GRAVEYARD_H - 120, Math.max(140, bossY + (i - 2.5) * 85));
      const npc: WorldNpc = {
        id: 2100 + i,
        kind: 'patrol_soldier',
        archetype: 'soldier',
        name: 'Vệ Binh Thành',
        x: startX,
        y: startY,
        homeX: tx,
        homeY: ty,
        vx: 0,
        vy: 0,
        radius: 18,
        facing: 1,
        walkPhase: i * 0.9,
        primaryColor: '#475569',
        accentColor: '#facc15',
        scale: 1.04,
        attackCooldown: 0,
        attackAnimTimer: 0,
        attackAngle: 0,
        patrolTargetX: tx,
        patrolTargetY: ty,
        patrolWait: 0,
        patrolRadius: 0,
        speed: 255 + (i % 3) * 26,
        dialogues: [soldierLines[i]],
        dialogueIndex: 0,
        dialogueShowTimer: 0,
        wasPlayerNear: false,
        interChatCooldown: 0,
        interChatPartnerId: null,
      };
      this.cutsceneNpcs.push(npc);
      this.cutsceneTargets.set(npc.id, { x: tx, y: ty, hopPhase: i * 0.8 });
    }

    this.spawnFloatingText(bossX, bossY - 140, 'VỆ BINH ĐANG TIẾN RA!', '#fde047', 22);
    this.emitHud();
  }

  private spawnVictoryVillagers() {
    this.cutscenePhase = 'victory_villagers';
    this.cutsceneTimer = 0;
    this.cutsceneDuration = 10.0;
    this.cutsceneHoldStarted = false;
    this.cutsceneHoldTimer = 0;

    const bossX = this.cutsceneBossX;
    const bossY = this.cutsceneBossY;

    // Phase 3: 8 Villagers run out AFTER soldiers have stood for 5s, celebrate for 10s
    const archetypes: WorldNpc['archetype'][] = [
      'elder',
      'child',
      'man',
      'woman',
      'thin',
      'fat',
      'woman',
      'child',
    ];
    const villagerLines = [
      'Cảm ơn hiệp sĩ đã giải phóng!',
      'Hoan hô! Không còn quái nữa!',
      'Cả làng mang ơn ngươi lắm!',
      'Nghĩa trang sắp sáng lại rồi!',
      'Tuyệt vời quá!',
      'Từ nay ta hết sợ bóng tối!',
      'Thật là một anh hùng!',
      'Mừng chiến thắng!',
    ];
    const villagerNames = [
      'Bà Lão Tâm',
      'Bé An',
      'Chú Minh',
      'Cô Lan',
      'Anh Tùng',
      'Bác Béo',
      'Chị Hoa',
      'Bé Bo',
    ];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.3;
      const tx = bossX + Math.cos(ang) * 208;
      const ty = bossY + Math.sin(ang) * 148;
      const startX = Math.max(90, bossX - 780 - (i % 4) * 75);
      const startY = Math.min(GRAVEYARD_H - 120, Math.max(150, bossY + (i - 3.5) * 72));
      const npc: WorldNpc = {
        id: 2200 + i,
        kind: 'resident',
        archetype: archetypes[i],
        name: villagerNames[i],
        x: startX,
        y: startY,
        homeX: tx,
        homeY: ty,
        vx: 0,
        vy: 0,
        radius: 16,
        facing: 1,
        walkPhase: i * 0.65,
        primaryColor: i % 2 === 0 ? '#0ea5e9' : '#10b981',
        accentColor: '#fde047',
        scale: archetypes[i] === 'child' ? 0.85 : 1.0,
        attackCooldown: 0,
        attackAnimTimer: 0,
        attackAngle: 0,
        patrolTargetX: tx,
        patrolTargetY: ty,
        patrolWait: 0,
        patrolRadius: 0,
        speed: 230 + (i % 3) * 22,
        dialogues: [villagerLines[i]],
        dialogueIndex: 0,
        dialogueShowTimer: 0,
        wasPlayerNear: false,
        interChatCooldown: 0,
        interChatPartnerId: null,
      };
      this.cutsceneNpcs.push(npc);
      this.cutsceneTargets.set(npc.id, { x: tx, y: ty, hopPhase: i * 0.9 });
    }

    this.spawnFloatingText(bossX, bossY - 140, 'NGƯỜI DÂN ĐANG RA ĂN MỪNG!', '#34d399', 23);
    this.emitHud();
  }

  private startConstructionCutscene() {
    this.graveyardQuest.victoryCutsceneDone = true;
    this.cutscenePhase = 'construction';
    this.cutsceneTimer = 0;
    this.cutsceneDuration = 8.0;
    this.fogFadeAlpha = 0;
    this.cutsceneFocusX = GRAVEYARD_W * 0.52;
    this.cutsceneFocusY = GRAVEYARD_H * 0.52;
    this.cutsceneNpcs = [];
    this.cutsceneTargets.clear();
    this.mazeDismantleProgress.clear();
    for (const p of GRAVE_MAZE_PROPS) {
      this.mazeDismantleProgress.set(p.id, 0);
    }

    const workLines = [
      'Đang tháo dỡ vật cản!',
      'Cốc! Cốc! Dọn lối đi!',
      'Phá tường mê cung thôi!',
      'Sắp thông thoáng rồi!',
      'Anh em cố lên nào!',
      'Mở rộng nghĩa trang!',
    ];
    const workerCount = 10;
    for (let i = 0; i < workerCount; i++) {
      const targetIdx = Math.floor((i / workerCount) * GRAVE_MAZE_PROPS.length);
      const targetProp = GRAVE_MAZE_PROPS[targetIdx] ?? GRAVE_MAZE_PROPS[0];
      const startX = targetProp.x + (i % 2 === 0 ? -90 : 90);
      const startY = targetProp.y + (i % 3 === 0 ? -65 : 65);
      const isSoldier = i % 2 === 0;
      const npc: WorldNpc = {
        id: 2300 + i,
        kind: isSoldier ? 'patrol_soldier' : 'resident',
        archetype: isSoldier ? 'soldier' : i % 4 === 1 ? 'man' : 'fat',
        name: isSoldier ? 'Vệ Binh Thi Công' : 'Dân Làng Thi Công',
        x: Math.max(80, Math.min(GRAVEYARD_W - 80, startX)),
        y: Math.max(80, Math.min(GRAVEYARD_H - 80, startY)),
        homeX: targetProp.x,
        homeY: targetProp.y,
        vx: 0,
        vy: 0,
        radius: 17,
        facing: 1,
        walkPhase: i * 0.7,
        primaryColor: isSoldier ? '#f59e0b' : '#b45309',
        accentColor: '#fef08a',
        scale: 1.0,
        attackCooldown: 0,
        attackAnimTimer: 0,
        attackAngle: 0,
        patrolTargetX: targetProp.x,
        patrolTargetY: targetProp.y,
        patrolWait: 0,
        patrolRadius: 0,
        speed: 320,
        dialogues: [workLines[i % workLines.length]],
        dialogueIndex: 0,
        dialogueShowTimer: 6,
        wasPlayerNear: false,
        interChatCooldown: 0,
        interChatPartnerId: null,
      };
      this.cutsceneNpcs.push(npc);
      this.cutsceneTargets.set(npc.id, {
        x: targetProp.x,
        y: targetProp.y + 18,
        propId: targetProp.id,
        hopPhase: i * 0.9,
      });
    }
    this.emitHud();
  }

  private finishGraveyardConquest() {
    this.conqueredMaps.graveyard = true;
    this.graveyardQuest.victoryCutsceneDone = true;
    this.graveyardQuest.constructionCutsceneDone = true;
    this.cutscenePhase = 'none';
    this.cutsceneTimer = 0;
    this.cutsceneNpcs = [];
    this.cutsceneTargets.clear();
    this.mazeDismantleProgress.clear();
    this.gateGuards = createGateGuardNpcs();
    this.fogOfWar.revealAll();
    this.fogFadeAlpha = 0;
    this.subBossCountdown = SUB_BOSS_SPAWN_SEC;
    this.bossCountdown = BOSS_SPAWN_SEC;
    this.subBossSpawned = false;
    this.bossSpawned = false;
    this.initMonstersForZone();
    this.clampCamera();
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 110,
      'Nghĩa Trang đã được giải phóng!',
      '#34d399',
      24
    );
    this.recentNotice = {
      id: this.nextId++,
      name: 'Nghĩa Trang đã được giải phóng!',
      rarity: 'mythic',
      action: 'upgraded',
      level: this.player.level,
      color: '#34d399',
    };
    this.noticeTimer = 6.5;
    this.onConquestComplete?.();
    this.emitHud();
  }

  private updateCutscene(dt: number) {
    this.cutsceneTimer += dt;
    const progress = Math.min(1, this.cutsceneTimer / Math.max(0.1, this.cutsceneDuration));

    // Phase 1: 5s gentle earthquake with fallen Boss Đỏ corpse lying in place
    if (this.cutscenePhase === 'boss_quake') {
      this.fogFadeAlpha = Math.max(0, this.fogFadeAlpha - dt * 0.45);
      const halfW = this.viewW / (2 * this.zoom);
      const halfH = this.viewH / (2 * this.zoom);
      const tx = Math.max(halfW, Math.min(GRAVEYARD_W - halfW, this.cutsceneFocusX));
      const ty = Math.max(halfH, Math.min(GRAVEYARD_H - halfH, this.cutsceneFocusY));
      this.camX += (tx - this.camX) * Math.min(1, dt * 3.4);
      this.camY += (ty - this.camY) * Math.min(1, dt * 3.4);

      // Keep Boss corpse visibly collapsing and lying still on the ground
      for (const c of this.corpses) {
        if (c.tier === 'boss') {
          c.fallProg = Math.min(1, c.fallProg + dt * 2.2);
        }
      }

      // Very gentle low-amplitude earthquake tremor softening over 5s
      this.shakeMag = Math.max(0.65, 2.1 * (1 - progress * 0.6));

      // Subtle drifting ember/dust wisps rising from the fallen boss
      if (Math.random() < dt * 7 && this.particles.length < MAX_PARTICLE_POOL) {
        const ang = Math.random() * Math.PI * 2;
        const r = 10 + Math.random() * 52;
        this.spawnParticlePooled({
          x: this.cutsceneBossX + Math.cos(ang) * r,
          y: this.cutsceneBossY + Math.sin(ang) * r * 0.5,
          vx: (Math.random() - 0.5) * 14,
          vy: -18 - Math.random() * 26,
          size: 2 + Math.random() * 2.4,
          color: Math.random() < 0.55 ? '#fca5a5' : '#fef08a',
          alpha: 0.65,
          life: 1.2,
          maxLife: 1.2,
          shape: 'spark',
        });
      }

      if (this.cutsceneTimer >= this.cutsceneDuration) {
        this.shakeMag = 0;
        this.dissolveBossCorpse();
        this.startVictorySoldiersCutscene(this.cutsceneBossX, this.cutsceneBossY);
      }
      return;
    }

    // Phase 2 & 3: Soldiers arrive first -> stand 5s -> Villagers arrive -> stand 10s
    if (this.cutscenePhase === 'victory_soldiers' || this.cutscenePhase === 'victory_villagers') {
      // Fade fog out smoothly so celebration scene is brightly visible
      this.fogFadeAlpha = Math.max(0, this.fogFadeAlpha - dt * 1.15);
      const halfW = this.viewW / (2 * this.zoom);
      const halfH = this.viewH / (2 * this.zoom);
      const tx = Math.max(halfW, Math.min(GRAVEYARD_W - halfW, this.cutsceneFocusX));
      const ty = Math.max(halfH, Math.min(GRAVEYARD_H - halfH, this.cutsceneFocusY));
      this.camX += (tx - this.camX) * Math.min(1, dt * 3.8);
      this.camY += (ty - this.camY) * Math.min(1, dt * 3.8);

      let allArrived = true;
      for (const npc of this.cutsceneNpcs) {
        const tgt = this.cutsceneTargets.get(npc.id);
        if (!tgt) continue;
        const dx = tgt.x - npc.x;
        const dy = tgt.y - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 12) {
          allArrived = false;
          const step = Math.min(dist, npc.speed * dt);
          npc.vx = (dx / dist) * npc.speed;
          npc.vy = (dy / dist) * npc.speed;
          npc.x += (dx / dist) * step;
          npc.y += (dy / dist) * step;
          npc.facing = dx >= 0 ? 1 : -1;
          npc.walkPhase += dt * 11;
        } else {
          npc.vx = 0;
          npc.vy = 0;
          npc.facing = this.cutsceneFocusX >= npc.x ? 1 : -1;
          npc.walkPhase += dt * (npc.kind === 'resident' ? 5.5 : 2.6);
          npc.dialogueShowTimer = 6;
          if (Math.random() < dt * 1.2 && npc.kind === 'resident') {
            this.spawnPetals(npc.x, npc.y - 42, Math.random() < 0.5 ? '#fde047' : '#34d399', 1, 68);
          }
        }
      }

      // Start the exact standing countdown (5s for soldiers / 10s for villagers) once gathered
      const maxRunSafety = this.cutscenePhase === 'victory_soldiers' ? 5.5 : 6.5;
      if (!this.cutsceneHoldStarted && (allArrived || this.cutsceneTimer >= maxRunSafety)) {
        this.cutsceneHoldStarted = true;
        this.cutsceneHoldTimer = 0;
      }
      if (this.cutsceneHoldStarted) {
        this.cutsceneHoldTimer += dt;
        if (this.cutsceneHoldTimer >= this.cutsceneDuration) {
          if (this.cutscenePhase === 'victory_soldiers') {
            this.spawnVictoryVillagers();
          } else {
            this.startConstructionCutscene();
          }
        }
      }
      return;
    }

    if (this.cutscenePhase === 'construction') {
      this.fogFadeAlpha = 0;
      // Zoom smoothly out to a scenic wide view while NPCs dismantle the maze
      const targetZoom = Math.max(this.minZoom, Math.min(0.68, this.minZoom * 1.08));
      this.zoom += (targetZoom - this.zoom) * Math.min(1, dt * 1.8);
      const halfW = this.viewW / (2 * this.zoom);
      const halfH = this.viewH / (2 * this.zoom);
      const sweepX = GRAVEYARD_W * (0.28 + progress * 0.44);
      const tx = Math.max(halfW, Math.min(GRAVEYARD_W - halfW, sweepX));
      const ty = Math.max(halfH, Math.min(GRAVEYARD_H - halfH, GRAVEYARD_H * 0.5));
      this.camX += (tx - this.camX) * Math.min(1, dt * 2.2);
      this.camY += (ty - this.camY) * Math.min(1, dt * 2.2);

      // Wave dismantling across all maze props left-to-right over the duration
      for (const prop of GRAVE_MAZE_PROPS) {
        const waveStart = ((prop.x / GRAVEYARD_W) * 0.55);
        const localP = Math.max(0, Math.min(1, (progress - waveStart) / 0.35));
        const prev = this.mazeDismantleProgress.get(prop.id) ?? 0;
        this.mazeDismantleProgress.set(prop.id, localP);
        if (prev < 0.5 && localP >= 0.5 && Math.random() < 0.5) {
          this.spawnSparks(prop.x, prop.y - 12, '#fde047', 4, 110);
        }
      }

      for (const npc of this.cutsceneNpcs) {
        const tgt = this.cutsceneTargets.get(npc.id);
        if (!tgt) continue;
        const dx = tgt.x - npc.x;
        const dy = tgt.y - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          const step = Math.min(dist, npc.speed * dt);
          npc.vx = (dx / dist) * npc.speed;
          npc.vy = (dy / dist) * npc.speed;
          npc.x += (dx / dist) * step;
          npc.y += (dy / dist) * step;
          npc.facing = dx >= 0 ? 1 : -1;
          npc.walkPhase += dt * 12;
        } else {
          npc.walkPhase += dt * 16;
          npc.attackAnimTimer = 0.25;
          npc.dialogueShowTimer = 3.5;
          if (Math.random() < dt * 4.5) {
            this.spawnSparks(npc.x + npc.facing * 18, npc.y - 18, '#fde68a', 2, 95);
          }
          // Hop to another remaining obstacle once this one is cleared
          const curDismantle = tgt.propId ? this.mazeDismantleProgress.get(tgt.propId) ?? 0 : 1;
          if (curDismantle >= 0.92) {
            const nextProp = GRAVE_MAZE_PROPS.find(
              (p) => (this.mazeDismantleProgress.get(p.id) ?? 0) < 0.75
            );
            if (nextProp) {
              tgt.propId = nextProp.id;
              tgt.x = nextProp.x;
              tgt.y = nextProp.y + 18;
            }
          }
        }
      }

      if (this.cutsceneTimer >= this.cutsceneDuration) {
        this.finishGraveyardConquest();
      }
    }
  }

  // ==================== UPDATE ====================
  private update(dt: number) {
    this.elapsed += dt;

    if (this.cutscenePhase !== 'none') {
      this.updateCutscene(dt);
      this.updateEffects(dt);
      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.1) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
      return;
    }

    const isCoopOnline = this.isCoopActiveInCurrentZone();

    // Pause simulation in Map Editor or when solo/offline modal is open
    if (this.editorActive) {
      return;
    }

    if (this.paused && !isCoopOnline) {
      return;
    }

    if (this.localChatTimer > 0) {
      this.localChatTimer = Math.max(0, this.localChatTimer - dt);
      if (this.localChatTimer <= 0) this.localChatText = '';
    }

    // Smoothly interpolate remote players & clear expired remote bubbles
    const nowMs = Date.now();
    for (const rp of this.remotePlayers.values()) {
      const lerpAmt = Math.min(1, dt * 11);
      rp.rx += (rp.x - rp.rx) * lerpAmt;
      rp.ry += (rp.y - rp.ry) * lerpAmt;
      if (rp.chatExpiresAt && nowMs >= rp.chatExpiresAt) {
        rp.chatText = undefined;
        rp.chatExpiresAt = undefined;
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.shakeMag = Math.max(0, this.shakeMag - dt * 30);
    if (this.dropShakeTimer > 0) {
      this.dropShakeTimer = Math.max(0, this.dropShakeTimer - dt);
      if (this.dropShakeTimer <= 0) {
        this.dropShakeMag = 0;
        this.dropShakeDuration = 0;
      }
    }
    this.screenFlash = Math.max(0, this.screenFlash - dt * 1.15);
    this.zoomPunch = Math.max(0, this.zoomPunch - dt * 0.22);
    this.skyDarken = Math.max(0, this.skyDarken - dt * 0.65);

    if (this.drops.length > 0) {
      for (const d of this.drops) {
        if (d.pillarBurstTimer && d.pillarBurstTimer > 0) {
          d.pillarBurstTimer = Math.max(0, d.pillarBurstTimer - dt);
        }
      }
    }

    if (this.dropConvergeEffects.length > 0) {
      for (let i = this.dropConvergeEffects.length - 1; i >= 0; i--) {
        const ev = this.dropConvergeEffects[i];
        ev.elapsed += dt;
        if (ev.elapsed >= ev.duration) {
          if (ev.flash || ev.streams.length >= 7) {
            this.screenFlash = 1.0;
            this.screenFlashColor = '#fef3c7';
            this.shakeMag = Math.max(this.shakeMag, ev.streams.length >= 7 ? 16 : 11);
          }
          this.spawnRingParticle(ev.targetX, ev.targetY, ev.pillarColor, ev.streams.length >= 7 ? 195 : 124);
          this.spawnDiamonds(ev.targetX, ev.targetY - 14, '#ffffff', '#fde047', ev.streams.length >= 7 ? 32 : 22, 290);
          if (ev.lightPillar || ev.streams.length >= 7) {
            const targetOrb = this.drops.find((d) => d.id === ev.orbId);
            if (targetOrb) {
              targetOrb.pillarActive = true;
              targetOrb.hasLightPillar = true;
              targetOrb.pillarColor = ev.pillarColor;
              targetOrb.pillarBurstTimer = 3.2;
            }
          }
          this.dropConvergeEffects.splice(i, 1);
        }
      }
    }

    // Smooth non-destructive panoramic camera zoom-out around player while dragons roam,
    // shifting gently toward the dropped item during the final convergence dive.
    const activeCameraEv =
      !this.editorActive && this.viewMode !== 'firstperson'
        ? this.dropConvergeEffects.find((ev) => ev.cameraZoomOut)
        : undefined;

    if (activeCameraEv) {
      this.dropZoomHoldTimer = Math.max(this.dropZoomHoldTimer, 1.35);
      const isDiving = activeCameraEv.elapsed >= activeCameraEv.duration * activeCameraEv.roamFraction;
      const targetBlend = isDiving ? 0.5 : 0.16;
      const easeIn = 1 - Math.exp(-dt * 3.8);
      this.dropZoomFactor += (this.dropZoomTarget - this.dropZoomFactor) * easeIn;
      this.dropCamBlend += (targetBlend - this.dropCamBlend) * (1 - Math.exp(-dt * 2.8));
      this.dropVignetteIntensity += ((isDiving ? 0.85 : 0.62) - this.dropVignetteIntensity) * (1 - Math.exp(-dt * 3.5));
    } else if (this.dropZoomHoldTimer > 0 && !this.editorActive && this.viewMode !== 'firstperson') {
      this.dropZoomHoldTimer = Math.max(0, this.dropZoomHoldTimer - dt);
      const easeHold = 1 - Math.exp(-dt * 3.0);
      this.dropZoomFactor += (this.dropZoomTarget - this.dropZoomFactor) * easeHold;
      this.dropVignetteIntensity += (0.58 - this.dropVignetteIntensity) * easeHold;
    } else {
      const easeOut = 1 - Math.exp(-dt * 2.6);
      this.dropZoomTarget = 1;
      this.dropZoomFactor += (1 - this.dropZoomFactor) * easeOut;
      this.dropCamBlend += (0 - this.dropCamBlend) * easeOut;
      this.dropVignetteIntensity += (0 - this.dropVignetteIntensity) * easeOut;
      if (Math.abs(1 - this.dropZoomFactor) < 0.002) this.dropZoomFactor = 1;
      if (this.dropCamBlend < 0.002) this.dropCamBlend = 0;
      if (this.dropVignetteIntensity < 0.004) this.dropVignetteIntensity = 0;
    }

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

    // Pause local boss timers when inside Citadel or when server is authoritative in Co-op
    if (this.zone === 'graveyard' && this.active && !this.playerDead) {
      this.matchElapsed += dt;
      this.boneAuraActiveTimer = Math.max(0, this.boneAuraActiveTimer - dt);

      if (!isCoopOnline && this.conqueredMaps.graveyard) {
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
    }

    if (this.transitionPhase !== 'out' && !this.paused) {
      this.updatePlayer(dt);
    } else if (this.paused) {
      // Gentle settle when panel is open in Co-op
      this.player.vx *= Math.pow(0.05, dt);
      this.player.vy *= Math.pow(0.05, dt);
    }
    this.updateCapeRibbons(dt);
    const combatZone = this.isCombatZoneActive();
    if (combatZone) {
      this.updateBossTelegraphs(dt);
      this.updateClones(dt);
      this.updateMinions(dt);
      if (this.zone === 'graveyard') {
        this.updateGateGuards(dt);
      }
      this.updateMonsters(dt);
      this.updateCorpses(dt);
      this.updateDrops(dt);
      this.updateProjectiles(dt);
      this.updateAreas(dt);
    } else {
      this.updateMinions(dt);
    }
    if (this.zone === 'citadel') {
      this.updateCitadelResidents(dt);
    } else if (this.zone === 'smithy') {
      this.updateSmithyWorkers(dt);
    }
    this.updateCustomNpcs(dt);
    this.updateModularStructures(dt);
    this.updateEffects(dt);
    this.updateCamera(dt);

    if (isCoopOnline) {
      this.coopSyncAccum += dt;
      if (this.coopSyncAccum >= 1.0) {
        this.coopSyncAccum = 0;
        this.syncCoopState(false);
      }
    }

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
    const inCitadel = this.zone === 'citadel' || this.zone === 'farm' || this.zone === 'smithy';

    for (let i = this.minions.length - 1; i >= 0; i--) {
      const mn = this.minions[i];
      mn.hitFlash = Math.max(0, mn.hitFlash - dt);
      mn.attackCooldown = Math.max(0, mn.attackCooldown - dt);
      mn.attackAnimTimer = Math.max(0, mn.attackAnimTimer - dt);
      mn.healTimer = Math.max(0, (mn.healTimer ?? 0) - dt);
      mn.specialTimer = Math.max(0, (mn.specialTimer ?? 0) - dt);
      mn.auraTimer = Math.max(0, (mn.auraTimer ?? 0) - dt);
      mn.auraBuffTimer = Math.max(0, (mn.auraBuffTimer ?? 0) - dt);

      if (mn.isTemporary) {
        mn.life -= dt;
        if (mn.life <= 0) {
          this.spawnRingParticle(mn.x, mn.y, '#38bdf8', 36 * mn.scale);
          this.spawnSparks(mn.x, mn.y - 14, '#7dd3fc', 6, 90);
          this.minions.splice(i, 1);
          continue;
        }
      }

      if (mn.recalled) continue;

      if (mn.hp <= 0 && !mn.isDead) {
        mn.isDead = true;
        mn.hp = 0;
        mn.vx = 0;
        mn.vy = 0;
        this.spawnRingParticle(mn.x, mn.y, '#ef4444', 45 * mn.scale);
        this.spawnSparks(mn.x, mn.y - 16, '#f87171', 8, 100);
        this.spawnFloatingText(mn.x, mn.y - 40, `${mn.name} đã tử trận!`, '#f87171', 12);
        continue;
      }

      if (mn.isDead) {
        mn.vx = 0;
        mn.vy = 0;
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
      const trailSpeedMult = this.isPointOnSpeedTrail(mn.x, mn.y) ? 1.5 : 1.0;
      const auraDmgMult = (mn.auraBuffTimer ?? 0) > 0 ? 1.25 : 1.0;
      const effSpeed = Math.max(mn.speed, p.baseSpd * 0.72) * auraSpeedMult * trailSpeedMult;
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
            if (ally.isDead || ally.recalled) continue;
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
            this.spawnProjectilePooled({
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
                this.spawnProjectilePooled({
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

    this.farmGatekeeper.dialogueShowTimer = Math.max(0, this.farmGatekeeper.dialogueShowTimer - dt);
    this.farmGatekeeper.walkPhase += dt * 2.2;
    if (Math.hypot(this.player.x - this.farmGatekeeper.x, this.player.y - this.farmGatekeeper.y) < 260) {
      this.farmGatekeeper.facing = this.player.x >= this.farmGatekeeper.x ? 1 : -1;
    }

    this.smithyGatekeeper.dialogueShowTimer = Math.max(0, this.smithyGatekeeper.dialogueShowTimer - dt);
    this.smithyGatekeeper.walkPhase += dt * 2.2;
    if (Math.hypot(this.player.x - this.smithyGatekeeper.x, this.player.y - this.smithyGatekeeper.y) < 260) {
      this.smithyGatekeeper.facing = this.player.x >= this.smithyGatekeeper.x ? 1 : -1;
    }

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

  private updateSmithyWorkers(dt: number) {
    const p = this.player;
    for (const w of this.smithyWorkers) {
      w.dialogueShowTimer = Math.max(0, w.dialogueShowTimer - dt);

      const distToPlayer = Math.hypot(p.x - w.x, p.y - w.y);
      if (distToPlayer < 220) {
        w.facing = p.x >= w.x ? 1 : -1;
      }

      if (distToPlayer < 92) {
        w.vx *= Math.pow(0.05, dt);
        w.vy *= Math.pow(0.05, dt);
        if (!w.wasPlayerNear) {
          w.wasPlayerNear = true;
          if (w.dialogues.length > 0) {
            w.dialogueIndex = (w.dialogueIndex + 1) % w.dialogues.length;
            const msg = w.dialogues[w.dialogueIndex];
            w.dialogueShowTimer = 4.6;
            this.activeWorkerNoticeId = w.id;
            this.farmGateNotice = this.makeNpcDialogueNotice(w, msg);
            this.emitHud();
          }
        }
      } else {
        if (w.wasPlayerNear && distToPlayer > 155) {
          w.wasPlayerNear = false;
          if (this.activeWorkerNoticeId === w.id) {
            this.activeWorkerNoticeId = null;
            this.farmGateNotice = null;
            this.emitHud();
          }
        }

        if (w.patrolWait > 0) {
          w.patrolWait -= dt;
          w.vx *= Math.pow(0.06, dt);
          w.vy *= Math.pow(0.06, dt);
        } else {
          const dx = w.patrolTargetX - w.x;
          const dy = w.patrolTargetY - w.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 14) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 16 + Math.random() * Math.max(20, w.patrolRadius);
            w.patrolTargetX = Math.max(150, Math.min(SMITHY_W - 150, w.homeX + Math.cos(ang) * rad));
            w.patrolTargetY = Math.max(190, Math.min(SMITHY_H - 150, w.homeY + Math.sin(ang) * rad));
            w.patrolWait = 2.2 + Math.random() * 2.8;
          } else {
            const tvx = (dx / dist) * w.speed;
            const tvy = (dy / dist) * w.speed;
            w.vx += (tvx - w.vx) * Math.min(1, 6 * dt);
            w.vy += (tvy - w.vy) * Math.min(1, 6 * dt);
            if (Math.abs(w.vx) > 4) w.facing = w.vx >= 0 ? 1 : -1;
          }
        }
      }

      w.x += w.vx * dt;
      w.y += w.vy * dt;
      const spd = Math.hypot(w.vx, w.vy);
      w.walkPhase += dt * (spd > 8 ? 7.8 : 2.6);
      this.resolveCircleObstacles(w);
    }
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
    this.angelWingsCooldownLeft = Math.max(0, this.angelWingsCooldownLeft - dt);

    // Update active heavenly light beams
    for (let i = this.angelSkyBeams.length - 1; i >= 0; i--) {
      const b = this.angelSkyBeams[i];
      b.life -= dt;
      if (b.followPlayer) {
        b.x = p.x;
        b.y = p.y;
      }
      if (b.life <= 0) {
        this.angelSkyBeams.splice(i, 1);
      }
    }

    // Periodic 10-second sky beam while holding Thánh Kiếm Thiên Thần (wide, slow, smooth & gentle)
    if (this.isAngelSwordEquipped() && !this.playerDead) {
      this.angelSkyBeamTimer -= dt;
      if (this.angelSkyBeamTimer <= 0) {
        this.angelSkyBeamTimer = ANGEL_SKY_BEAM_INTERVAL;
        this.angelSkyBeams.push({
          x: p.x,
          y: p.y,
          life: 3.8,
          maxLife: 3.8,
          width: 220,
          followPlayer: true,
        });
        // Gentle slow-rising golden-sky motes instead of sharp pops
        for (let i = 0; i < 8; i++) {
          const ang = Math.random() * Math.PI * 2;
          const r = 14 + Math.random() * 58;
          this.spawnParticlePooled({
            x: p.x + Math.cos(ang) * r,
            y: p.y + Math.sin(ang) * r * 0.48 - 4,
            vx: (Math.random() - 0.5) * 14,
            vy: -22 - Math.random() * 26,
            size: 2.2 + Math.random() * 2.2,
            color: i % 2 === 0 ? '#fef9c3' : '#bae6fd',
            alpha: 0.72,
            life: 2.2 + Math.random() * 1.1,
            maxLife: 3.3,
            shape: 'diamond',
          });
        }
        chibiAudio.goddessBlessing();
      }
    } else {
      this.angelSkyBeamTimer = ANGEL_SKY_BEAM_INTERVAL;
    }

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

    for (const subId of Object.keys(this.subSkillCooldowns)) {
      const left = this.subSkillCooldowns[subId];
      if (left > 0) {
        this.subSkillCooldowns[subId] = Math.max(0, left - dt);
      }
    }
    for (let i = this.activeBuffs.length - 1; i >= 0; i--) {
      this.activeBuffs[i].life -= dt;
      if (this.activeBuffs[i].life <= 0) {
        this.activeBuffs.splice(i, 1);
      }
    }
    for (let i = this.pendingAutoComboQueue.length - 1; i >= 0; i--) {
      const entry = this.pendingAutoComboQueue[i];
      entry.timer -= dt;
      if (entry.timer <= 0) {
        this.pendingAutoComboQueue.splice(i, 1);
        if (this.active && !this.playerDead) {
          this.castSubSkillById(entry.subSkillId, entry.targetWorld);
        }
      }
    }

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
      const trailBoost = this.isPointOnSpeedTrail(p.x, p.y) ? 1.5 : 1.0;
      const moveSpeed = stats.spd * (this.heroFlightTimer > 0 ? 1.65 : 1) * trailBoost;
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
      if (speed > 18) {
        this.fpBobPhase += dt * (10 + speedNorm * 4);
      }
      if (Math.abs(input.x) > 0.03) {
        p.facing = input.x > 0 ? 1 : -1;
      } else if (Math.abs(p.vx) > 6 && p.attackTimer <= 0 && this.swordSwingTimer <= 0) {
        p.facing = p.vx > 0 ? 1 : -1;
      }
      if (speed > 10) {
        p.walkPhase += dt * (12.5 + speed * 0.016);
        p.tilt += ((p.vx / moveSpeed) * 0.045 - p.tilt) * Math.min(1, 14 * dt);
        const hasHaste = this.activeBuffs.some((b) => b.buffKind === 'haste' || b.spdPct >= 30);
        if (hasHaste) {
          if (Math.random() < 0.65) {
            this.vfxPool.emitParticle(
              p.x + (Math.random() - 0.5) * 20,
              p.y - 8 - Math.random() * 26,
              -p.vx * 0.55,
              -p.vy * 0.55,
              4.2,
              '#67e8f9',
              0.24,
              'wind_streak'
            );
          }
          if (Math.random() < 0.35) {
            this.afterimages.push({
              x: p.x,
              y: p.y,
              facing: p.facing,
              tilt: p.tilt,
              scaleX: p.squashX,
              scaleY: p.squashY,
              alpha: 0.38,
              tint: '#22d3ee',
              pose: 'run',
            });
          }
        }
        if (speed > 26 && Math.random() < 0.34) {
          this.spawnParticlePooled({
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

    // Sub-skill flight_dash & Dragon Ride elevation, mobile hitbox, and safe obstacle resolution on landing
    if (this.heroFlightTimer > 0) {
      const prevFlight = this.heroFlightTimer;
      this.heroFlightTimer = Math.max(0, this.heroFlightTimer - dt);
      const targetZ = this.heroDragonRideActive ? 48 : 44;
      this.heroFlightZ += (targetZ - this.heroFlightZ) * Math.min(1, 10 * dt);

      if (this.heroDragonRideActive) {
        this.heroDragonRidePhase += dt;
        this.heroDragonRideMountTimer = Math.max(0, this.heroDragonRideMountTimer - dt);

        // Smoothly steer the dragon underneath the player toward movement velocity
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > 28) {
          const desiredAng = Math.atan2(p.vy, p.vx);
          const diff = this.normalizeAngle(desiredAng - this.heroDragonRideAngle);
          this.heroDragonRideAngle = this.normalizeAngle(
            this.heroDragonRideAngle + diff * Math.min(1, 11 * dt)
          );
        }

        // Subtle pooled ember trail behind the riding dragon
        if (Math.random() < 0.45) {
          const backAng = this.heroDragonRideAngle + Math.PI;
          const distBack = 32 + Math.random() * 90;
          const tx = p.x + Math.cos(backAng) * distBack + (Math.random() - 0.5) * 26;
          const ty = p.y - this.heroFlightZ * 0.5 + Math.sin(backAng) * distBack * 0.72 + (Math.random() - 0.5) * 16;
          this.vfxPool.emitParticle(
            tx,
            ty,
            Math.cos(backAng) * (35 + Math.random() * 45),
            Math.sin(backAng) * (24 + Math.random() * 35) - 18,
            4 + Math.random() * 4,
            Math.random() < 0.5 ? '#fde047' : '#f97316',
            0.35 + Math.random() * 0.2,
            'flame'
          );
        }

        // Tick down per-monster 0.5s damage cooldowns
        for (const [mid, cd] of this.heroDragonRideHitCd) {
          const next = cd - dt;
          if (next <= 0) this.heroDragonRideHitCd.delete(mid);
          else this.heroDragonRideHitCd.set(mid, next);
        }

        // Moving dragon-body corridor hitbox (head forward to tail behind)
        const cosA = Math.cos(this.heroDragonRideAngle);
        const sinA = Math.sin(this.heroDragonRideAngle);
        const ax = p.x + cosA * 56;
        const ay = p.y + sinA * 56;
        const bx = p.x - cosA * 155;
        const by = p.y - sinA * 155;
        const abx = bx - ax;
        const aby = by - ay;
        const abLenSq = Math.max(1, abx * abx + aby * aby);
        // Perpendicular unit vector for gentle lateral knockback to both sides
        const nx = -sinA;
        const ny = cosA;

        for (const m of this.monsters) {
          if (!m.alive) continue;
          if ((this.heroDragonRideHitCd.get(m.id) ?? 0) > 0) continue;
          const tProj = Math.max(0, Math.min(1, ((m.x - ax) * abx + (m.y - ay) * aby) / abLenSq));
          const cx = ax + abx * tProj;
          const cy = ay + aby * tProj;
          if (Math.hypot(m.x - cx, m.y - cy) <= 58 + m.radius) {
            this.heroDragonRideHitCd.set(m.id, 0.5);
            const side = (m.x - cx) * nx + (m.y - cy) * ny >= 0 ? 1 : -1;
            const pushAng = Math.atan2(ny * side, nx * side);
            this.damageMonster(
              m,
              this.heroDragonRideDmg,
              true,
              pushAng,
              125,
              true,
              'player'
            );
            if (this.heroDragonRideVfx) {
              this.applySkillKeywordEffectsToMonster(
                m,
                this.heroDragonRideVfx,
                cx,
                cy,
                this.heroDragonRideDmg
              );
            }
          }
        }
      } else if (Math.random() < 0.35) {
        this.afterimages.push({
          x: p.x,
          y: p.y - this.heroFlightZ,
          facing: p.facing,
          tilt: p.tilt,
          scaleX: p.squashX,
          scaleY: p.squashY,
          alpha: 0.45,
          tint: this.heroFlightColor || '#38bdf8',
          pose: 'run',
        });
      }

      if (prevFlight > 0 && this.heroFlightTimer <= 0) {
        const wasRiding = this.heroDragonRideActive;
        this.resetDragonRideState();
        if (wasRiding) {
          this.resolvePlayerSafeLanding(p);
        } else {
          this.resolveCircleObstacles(p);
        }
        this.spawnRingParticle(p.x, p.y, this.heroFlightColor || '#f59e0b', wasRiding ? 72 : 58);
      }
    } else if (this.heroFlightZ > 0.1) {
      this.heroFlightZ = Math.max(0, this.heroFlightZ - 160 * dt);
      if (this.heroFlightZ <= 0.1) this.heroFlightZ = 0;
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
      this.spawnParticlePooled({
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
                this.spawnParticlePooled({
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

      // Goddess Statue of Restoration proximity check
      const distToStatue = Math.hypot(p.x - GODDESS_STATUE_X, p.y - GODDESS_STATUE_Y);
      this.nearGoddessStatue = distToStatue <= GODDESS_STATUE_RADIUS;

      // Ground Thánh Kiếm Thiên Thần pickup proximity check
      if (!this.hasAngelSwordOwned()) {
        const distToSword = Math.hypot(p.x - ANGEL_SWORD_GROUND_X, p.y - ANGEL_SWORD_GROUND_Y);
        this.nearAngelSword = distToSword <= ANGEL_SWORD_PICKUP_RADIUS;
        if (distToSword <= 38) {
          this.pickupAngelSword();
        }
      } else {
        this.nearAngelSword = false;
      }
    } else {
      this.nearBlacksmith = false;
      this.blacksmithExitGuard = false;
      this.nearGoddessStatue = false;
      this.nearAngelSword = false;
    }

    if (this.zone === 'training' && this.active && !this.playerDead && this.transitionPhase === 'none') {
      const distToShelf = Math.hypot(p.x - TRAINING_BOOKSHELF_X, p.y - TRAINING_BOOKSHELF_Y);
      this.nearBookshelf = distToShelf <= TRAINING_BOOKSHELF_INTERACT_RADIUS;
    } else {
      this.nearBookshelf = false;
    }

    this.updatePointerWorld();
  }

  public isAngelSwordEquipped(): boolean {
    return (
      this.equippedGear.rightHand?.visualId === ANGEL_SWORD_VISUAL_ID ||
      this.equippedGear.leftHand?.visualId === ANGEL_SWORD_VISUAL_ID
    );
  }

  public hasAngelSwordOwned(): boolean {
    if (this.isAngelSwordEquipped()) return true;
    return this.equipBag.some((item) => item.visualId === ANGEL_SWORD_VISUAL_ID);
  }

  public pickupAngelSword(): boolean {
    if (this.zone !== 'citadel' || this.hasAngelSwordOwned()) return false;
    if (this.equipBag.length >= MAX_EQUIP_BAG) {
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 78,
        'Túi trang bị đã đầy!',
        '#f87171',
        15
      );
      return false;
    }
    const sword = createAngelSwordItem();
    this.equipBag.push(sword);
    this.nearAngelSword = false;
    this.angelSkyBeams.push({
      x: ANGEL_SWORD_GROUND_X,
      y: ANGEL_SWORD_GROUND_Y,
      life: 1.15,
      maxLife: 1.15,
      width: 110,
      isTeleport: true,
    });
    this.spawnRingParticle(ANGEL_SWORD_GROUND_X, ANGEL_SWORD_GROUND_Y, '#fef08a', 90);
    this.spawnDiamonds(ANGEL_SWORD_GROUND_X, ANGEL_SWORD_GROUND_Y - 18, '#ffffff', '#fde047', 16, 175);
    chibiAudio.goddessBlessing();
    this.recentNotice = {
      id: this.nextId++,
      name: ANGEL_SWORD_NAME,
      rarity: 'mythic',
      action: 'equip_item',
      level: 1,
      color: '#fde047',
    };
    this.noticeTimer = 3.2;
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 84,
      `+ ${ANGEL_SWORD_NAME}`,
      '#fde047',
      16
    );
    this.emitHud();
    return true;
  }

  public getTeleportMapData(): TeleportMapData {
    if (this.zone === 'citadel') {
      return {
        zone: 'citadel',
        worldW: CITADEL_W,
        worldH: CITADEL_H,
        conquered: true,
        fogCols: 0,
        fogRows: 0,
        fogCellSize: FOG_CELL_SIZE,
        fogBits: '',
        playerX: this.player.x,
        playerY: this.player.y,
        gateX: CITADEL_W - 60,
        gateY: CITADEL_GATE_Y,
        obstacles: [
          ...CITADEL_PROPS.map((pr) => ({ x: pr.x, y: pr.y, r: pr.radius })),
          { x: BLACKSMITH_X, y: BLACKSMITH_Y, r: BLACKSMITH_HALF_W * 0.72 },
        ],
        markers: [
          { x: GODDESS_STATUE_X, y: GODDESS_STATUE_Y, kind: 'statue', label: 'Tượng Nữ Thần' },
          { x: BLACKSMITH_X, y: BLACKSMITH_Y, kind: 'forge', label: 'Lò Rèn' },
          ...this.autoCitadelPortals.map((pt) => ({
            x: pt.x,
            y: pt.y,
            kind: 'portal' as const,
            label: pt.name,
          })),
        ],
      };
    }

    if (this.zone === 'farm') {
      return {
        zone: 'farm',
        worldW: FARM_W,
        worldH: FARM_H,
        conquered: true,
        fogCols: 0,
        fogRows: 0,
        fogCellSize: FOG_CELL_SIZE,
        fogBits: '',
        playerX: this.player.x,
        playerY: this.player.y,
        gateX: FARM_EXIT_GATE_X,
        gateY: FARM_EXIT_GATE_Y + 24,
        obstacles: FARM_PROPS.map((pr) => ({ x: pr.x, y: pr.y, r: pr.radius })),
        markers: [{ x: FARM_PIER_X, y: FARM_PIER_Y, kind: 'statue', label: 'Bến Câu Cá' }],
      };
    }

    if (this.zone === 'smithy') {
      return {
        zone: 'smithy',
        worldW: SMITHY_W,
        worldH: SMITHY_H,
        conquered: true,
        fogCols: 0,
        fogRows: 0,
        fogCellSize: FOG_CELL_SIZE,
        fogBits: '',
        playerX: this.player.x,
        playerY: this.player.y,
        gateX: SMITHY_EXIT_GATE_X,
        gateY: SMITHY_EXIT_GATE_Y - 20,
        obstacles: [
          ...SMITHY_PROPS.map((pr) => ({ x: pr.x, y: pr.y, r: pr.radius })),
          ...this.getCustomPropsForZone('smithy').map((pr) => ({ x: pr.x, y: pr.y, r: pr.radius })),
        ],
        markers: [{ x: MINE_PORTAL_X, y: MINE_PORTAL_Y, kind: 'forge', label: 'Hang động thợ mỏ' }],
      };
    }

    if (this.zone === 'training') {
      return {
        zone: 'training',
        worldW: TRAINING_W,
        worldH: TRAINING_H,
        conquered: true,
        fogCols: 0,
        fogRows: 0,
        fogCellSize: FOG_CELL_SIZE,
        fogBits: '',
        playerX: this.player.x,
        playerY: this.player.y,
        gateX: TRAINING_EXIT_GATE_X - 40,
        gateY: TRAINING_EXIT_GATE_Y,
        obstacles: [
          ...TRAINING_PROPS.map((pr) => ({ x: pr.x, y: pr.y, r: pr.radius })),
          ...this.getCustomPropsForZone('training').map((pr) => ({ x: pr.x, y: pr.y, r: pr.radius })),
        ],
        markers: TRAINING_DUMMY_SPAWNS.map((d) => ({
          x: d.x,
          y: d.y,
          kind: 'sub_boss' as const,
          label: d.name,
        })),
      };
    }

    if (this.zone === 'custom') {
      return {
        zone: 'custom',
        worldW: this.customWorldW,
        worldH: this.customWorldH,
        conquered: true,
        fogCols: 0,
        fogRows: 0,
        fogCellSize: FOG_CELL_SIZE,
        fogBits: '',
        playerX: this.player.x,
        playerY: this.player.y,
        gateX: this.customWorldW * 0.5,
        gateY: this.customWorldH * 0.5,
        obstacles: this.getCustomPropsForZone('custom').map((pr) => ({
          x: pr.x,
          y: pr.y,
          r: pr.radius,
        })),
        markers: (this.customPortalsByZone.custom ?? []).map((pt) => ({
          x: pt.x,
          y: pt.y,
          kind: 'statue' as const,
          label: `Cổng → ${pt.label ?? pt.to}`,
        })),
      };
    }

    const conquered = this.conqueredMaps.graveyard;
    const markers: TeleportMapData['markers'] = [];
    for (const m of this.monsters) {
      if (!m.alive) continue;
      if (m.tier === 'sub_boss' || m.tier === 'boss') {
        if (conquered || this.isMonsterCurrentlyVisible(m)) {
          markers.push({
            x: m.x,
            y: m.y,
            kind: m.tier === 'boss' ? 'boss' : 'sub_boss',
            label: m.tier === 'boss' ? 'Boss Đỏ' : 'Boss Vàng',
          });
        }
      }
    }

    return {
      zone: 'graveyard',
      worldW: GRAVEYARD_W,
      worldH: GRAVEYARD_H,
      conquered,
      fogCols: FOG_COLS,
      fogRows: FOG_ROWS,
      fogCellSize: FOG_CELL_SIZE,
      fogBits: conquered ? '' : this.fogOfWar.serializeHex(),
      playerX: this.player.x,
      playerY: this.player.y,
      gateX: 70,
      gateY: GRAVEYARD_GATE_Y,
      obstacles: this.getCurrentGraveProps().map((pr) => ({
        x: pr.x,
        y: pr.y,
        r: pr.radius,
      })),
      markers,
    };
  }

  public teleportToWorldPoint(wx: number, wy: number): boolean {
    if (!this.isAngelSwordEquipped() || this.playerDead) return false;
    if (this.angelWingsCooldownLeft > 0.01) return false;

    const worldW = this.getWorldW();
    const worldH = this.getWorldH();
    const clampedX = Math.max(76, Math.min(worldW - 76, wx));
    const clampedY = Math.max(76, Math.min(worldH - 76, wy));

    if (this.zone === 'graveyard' && !this.conqueredMaps.graveyard) {
      if (!this.fogOfWar.isPointRevealed(clampedX, clampedY)) {
        return false;
      }
    }

    let destX = clampedX;
    let destY = clampedY;
    if (this.zone === 'graveyard') {
      const clear = this.conqueredMaps.graveyard
        ? { x: clampedX, y: clampedY }
        : findClearMazePos(clampedX, clampedY, this.player.radius);
      destX = clear.x;
      destY = clear.y;
    } else if (this.zone === 'farm') {
      const tempPt = { x: destX, y: destY, radius: this.player.radius + 8 };
      resolveFarmTerrainCollision(tempPt);
      destX = tempPt.x;
      destY = tempPt.y;
      for (const prop of FARM_PROPS) {
        const dx = destX - prop.x;
        const dy = destY - prop.y;
        const d = Math.hypot(dx, dy);
        const minDist = prop.radius + this.player.radius + 14;
        if (d < minDist) {
          const ang = d > 0.01 ? Math.atan2(dy, dx) : 0;
          destX = prop.x + Math.cos(ang) * minDist;
          destY = prop.y + Math.sin(ang) * minDist;
        }
      }
      destX = Math.max(76, Math.min(FARM_W - 76, destX));
      destY = Math.max(76, Math.min(FARM_H - 76, destY));
    } else if (this.zone === 'smithy') {
      const tempPt = { x: destX, y: destY, radius: this.player.radius + 8 };
      resolveSmithyTerrainCollision(tempPt);
      destX = tempPt.x;
      destY = tempPt.y;
      for (const prop of SMITHY_PROPS) {
        const dx = destX - prop.x;
        const dy = destY - prop.y;
        const d = Math.hypot(dx, dy);
        const minDist = prop.radius + this.player.radius + 14;
        if (d < minDist) {
          const ang = d > 0.01 ? Math.atan2(dy, dx) : 0;
          destX = prop.x + Math.cos(ang) * minDist;
          destY = prop.y + Math.sin(ang) * minDist;
        }
      }
      destX = Math.max(120, Math.min(SMITHY_W - 120, destX));
      destY = Math.max(150, Math.min(SMITHY_H - 80, destY));
    } else if (this.zone === 'training') {
      for (const prop of TRAINING_PROPS) {
        const dx = destX - prop.x;
        const dy = destY - prop.y;
        const d = Math.hypot(dx, dy);
        const minDist = prop.radius + this.player.radius + 14;
        if (d < minDist) {
          const ang = d > 0.01 ? Math.atan2(dy, dx) : 0;
          destX = prop.x + Math.cos(ang) * minDist;
          destY = prop.y + Math.sin(ang) * minDist;
        }
      }
      destX = Math.max(76, Math.min(TRAINING_W - 76, destX));
      destY = Math.max(76, Math.min(TRAINING_H - 76, destY));
    } else {
      for (const prop of CITADEL_PROPS) {
        const dx = destX - prop.x;
        const dy = destY - prop.y;
        const d = Math.hypot(dx, dy);
        const minDist = prop.radius + this.player.radius + 14;
        if (d < minDist) {
          const ang = d > 0.01 ? Math.atan2(dy, dx) : 0;
          destX = prop.x + Math.cos(ang) * minDist;
          destY = prop.y + Math.sin(ang) * minDist;
        }
      }
      // Keep clear of blacksmith building footprint
      if (
        destX > BLACKSMITH_X - BLACKSMITH_HALF_W - 18 &&
        destX < BLACKSMITH_X + BLACKSMITH_HALF_W + 18 &&
        destY > BLACKSMITH_Y - BLACKSMITH_HALF_H - 18 &&
        destY < BLACKSMITH_Y + BLACKSMITH_HALF_H + 22
      ) {
        destY = BLACKSMITH_DOOR_Y + 26;
      }
      destX = Math.max(76, Math.min(CITADEL_W - 76, destX));
      destY = Math.max(76, Math.min(CITADEL_H - 76, destY));
    }

    const oldX = this.player.x;
    const oldY = this.player.y;
    this.angelSkyBeams.push(
      { x: oldX, y: oldY, life: 0.65, maxLife: 0.65, width: 78, isTeleport: true },
      { x: destX, y: destY, life: 0.95, maxLife: 0.95, width: 108, isTeleport: true }
    );
    this.spawnRingParticle(oldX, oldY, '#e0f2fe', 72);
    this.spawnDiamonds(oldX, oldY - 12, '#ffffff', '#38bdf8', 10, 150);

    this.player.x = destX;
    this.player.y = destY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.dashTimer = 0;
    this.camX = destX;
    this.camY = destY;
    this.angelWingsCooldownLeft = ANGEL_WINGS_MAX_COOLDOWN;

    this.spawnRingParticle(destX, destY, '#fef08a', 96);
    this.spawnDiamonds(destX, destY - 12, '#fef9c3', '#38bdf8', 14, 185);
    this.screenFlash = Math.max(this.screenFlash, 0.25);
    this.screenFlashColor = '#e0f2fe';
    chibiAudio.goddessBlessing();
    this.emitHud();
    return true;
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

  private applyPlayerDamage(
    rawDmg: number,
    pushX: number,
    pushY: number,
    attacker?: MonsterState | null
  ) {
    const p = this.player;
    if (this.playerDead || p.invulnTimer > 0 || this.playerHiddenInShelter) return;

    // 1. Unstoppable / Bá thể negates incoming knockback
    if (this.isPlayerUnstoppable()) {
      pushX = 0;
      pushY = 0;
    }

    const stats = this.getEffectiveStats();
    let reduced = Math.max(1, Math.round(rawDmg * (100 / (100 + stats.def * 0.6))));

    // 2. Counter Stance / Hộ thể phản kích: 75% damage reduction + circular blast + wide knockback
    const counterIdx = this.activeBuffs.findIndex(
      (b) => b.buffKind === 'counter' || (b.counterReducePct ?? 0) > 0
    );
    if (counterIdx !== -1) {
      const cBuff = this.activeBuffs[counterIdx];
      const redPct = Math.max(50, Math.min(90, cBuff.counterReducePct ?? 75));
      reduced = Math.max(1, Math.round(reduced * (1 - redPct / 100)));
      const rad = cBuff.counterRadius ?? 240;
      const blastDmg = Math.max(45, cBuff.counterDamage ?? Math.round(stats.int * 2.4 + stats.atk));
      const kbForce = cBuff.counterKnockback ?? 220;
      this.activeBuffs.splice(counterIdx, 1);

      this.vfxPool.emitRing(p.x, p.y - 20, rad, '#facc15', '#38bdf8', 0.55, 7, true);
      this.vfxPool.emitRing(p.x, p.y - 20, rad * 0.72, '#ffffff', '#fde047', 0.4, 4, false);
      this.shakeMag = Math.max(this.shakeMag, 9.5);
      this.spawnFloatingText(p.x, p.y - 98, 'Hộ thể phản kích!', '#fde047', 16);

      // Shockwave counter-blast beam toward attacker (no forced dragon)
      const counterAng =
        attacker ? Math.atan2(attacker.y - p.y, attacker.x - p.x) : p.aimAngle + Math.PI;
      this.vfxPool.emitRing(
        p.x + Math.cos(counterAng) * 68,
        p.y - 16 + Math.sin(counterAng) * 52,
        125,
        '#facc15',
        '#38bdf8',
        0.4,
        5,
        true
      );

      for (const m of this.monsters) {
        if (!m.alive) continue;
        const dx = m.x - p.x;
        const dy = m.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d <= rad + m.radius) {
          const ang = d > 0.01 ? Math.atan2(dy, dx) : p.facing > 0 ? 0 : Math.PI;
          const tierMul = m.tier === 'boss' ? 0.55 : m.tier === 'sub_boss' ? 0.75 : 1;
          const pushStep = kbForce * tierMul;
          for (let s = 0; s < 3; s++) {
            m.x += (Math.cos(ang) * pushStep) / 3;
            m.y += (Math.sin(ang) * pushStep) / 3;
            this.resolveCircleObstacles(m);
          }
          this.damageMonster(m, blastDmg, true, ang, 240 * tierMul, true, 'player');
        }
      }
    }

    // 3. Block / Chặn đòn / Đỡ đòn
    const blockIdx = this.activeBuffs.findIndex(
      (b) => b.buffKind === 'block' || (b.blockPct ?? 0) > 0
    );
    if (blockIdx !== -1 && reduced > 0) {
      const bBuff = this.activeBuffs[blockIdx];
      const bPct = Math.max(50, Math.min(100, bBuff.blockPct ?? 75));
      reduced = bPct >= 100 ? 0 : Math.max(1, Math.round(reduced * (1 - bPct / 100)));
      this.vfxPool.emitRing(p.x, p.y - 22, 58, '#fbbf24', '#ffffff', 0.32, 4, false);
      for (let sp = 0; sp < 6; sp++) {
        const a = Math.random() * Math.PI * 2;
        this.vfxPool.emitParticle(
          p.x + p.facing * 12,
          p.y - 24,
          Math.cos(a) * 180,
          Math.sin(a) * 140 - 60,
          3,
          '#fde047',
          0.26,
          'spark'
        );
      }
      this.spawnFloatingText(p.x, p.y - 84, 'Đỡ đòn!', '#fde047', 15);
      const nextStacks = (bBuff.blockStacks ?? 1) - 1;
      if (nextStacks <= 0) {
        this.activeBuffs.splice(blockIdx, 1);
      } else {
        bBuff.blockStacks = nextStacks;
      }
    }

    // 4. Reflect / Phản đòn
    if (attacker && attacker.alive) {
      let totalReflect = 0;
      for (let i = 0; i < this.activeBuffs.length; i++) {
        totalReflect += this.activeBuffs[i].reflectPct ?? 0;
      }
      if (totalReflect > 0) {
        const reflectDmg = Math.max(5, Math.round((rawDmg * Math.min(120, totalReflect)) / 100));
        this.vfxPool.emitBeam(
          p.x,
          p.y - 24,
          attacker.x,
          attacker.y - 24 * attacker.scale,
          '#facc15',
          '#c084fc',
          0.36
        );
        const rAng = Math.atan2(attacker.y - p.y, attacker.x - p.x);
        this.damageMonster(attacker, reflectDmg, false, rAng, 60, false, 'player');
        this.spawnFloatingText(p.x, p.y - 90, 'Phản đòn!', '#e879f9', 13);
      }
    }

    // 5. Shield / Giáp ảo absorption before HP loss
    if (reduced > 0) {
      let absorbedTotal = 0;
      for (let i = this.activeBuffs.length - 1; i >= 0 && reduced > 0; i--) {
        const sb = this.activeBuffs[i];
        if ((sb.shieldHp ?? 0) > 0) {
          const take = Math.min(sb.shieldHp!, reduced);
          sb.shieldHp = Math.max(0, sb.shieldHp! - take);
          reduced -= take;
          absorbedTotal += take;
          if (sb.shieldHp <= 0) {
            this.vfxPool.emitRing(p.x, p.y - 22, 62, '#7dd3fc', '#ffffff', 0.35, 3, false);
            this.activeBuffs.splice(i, 1);
          }
        }
      }
      if (absorbedTotal > 0) {
        this.spawnFloatingText(p.x, p.y - 76, `Hấp thụ -${absorbedTotal}`, '#7dd3fc', 13);
      }
    }

    p.hitFlash = 0.2;
    p.invulnTimer = 0.5;
    p.vx += pushX;
    p.vy += pushY;

    if (reduced <= 0) {
      return;
    }

    p.hp = Math.max(0, p.hp - reduced);
    this.shakeMag = Math.max(this.shakeMag, 7.2);
    chibiAudio.playerHurt();
    this.spawnFloatingText(p.x, p.y - 68, `-${reduced}`, '#fda4af', 17);
    if (p.hp <= 0) {
      this.playerDead = true;
      this.heroFlightTimer = 0;
      this.heroFlightZ = 0;
      this.resetDragonRideState();
    }
  }

  private updateMonsters(dt: number) {
    const p = this.player;
    const auraActive = this.boneAuraActiveTimer > 0;
    const auraSpeedBonus = auraActive ? 1.3 : 1.0;
    const auraAtkSpdFactor = auraActive ? 0.9 : 1.0;
    const auraDmgMult = auraActive ? 1.1 : 1.0;

    const isUnconqueredGrave = this.zone === 'graveyard' && !this.conqueredMaps.graveyard;
    const graveProps = isUnconqueredGrave ? this.getCurrentGraveProps() : [];
    if (isUnconqueredGrave) {
      this.fogOfWar.updateVisibility(p.x, p.y, FOG_VISION_RADIUS, graveProps);
    }
    const isCoopOnline = this.isCoopActiveInCurrentZone();
    for (let mi = this.monsters.length - 1; mi >= 0; mi--) {
      const m = this.monsters[mi];
      if (!m.alive) {
        if (m.isCustomPlaced) {
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0 && m.customCellKey) {
            const customItem = this.customMapsByZone[this.zone]?.get(m.customCellKey);
            if (customItem && customItem.t === 'monster') {
              const spawned = this.createCustomMonsterFromItem(customItem, m.id);
              Object.assign(m, spawned);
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
              continue;
            }
            this.monsters.splice(mi, 1);
          }
          continue;
        }
        if (isUnconqueredGrave || m.isBossSummon || m.tier === 'sub_boss' || m.tier === 'boss') {
          this.monsters.splice(mi, 1);
          continue;
        }
        if (isCoopOnline) {
          // Server handles respawns authoritatively via world:monster_spawned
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

      if (isCoopOnline) {
        const target = this.monsterNetTargets.get(m.id);
        const distPlayer = Math.hypot(p.x - m.x, p.y - m.y);
        if (target && (m.aiState === 'patrol' || distPlayer > 320)) {
          const lerp = Math.min(1, dt * 8);
          m.x += (target.tx - m.x) * lerp;
          m.y += (target.ty - m.y) * lerp;
          m.vx = target.vx;
          m.vy = target.vy;
          m.facing = target.facing;
          m.walkPhase += Math.hypot(m.vx, m.vy) * 0.055 * dt;
        } else if (m.aiState === 'chase' || m.aiState === 'windup') {
          this.coopClient!.sendMonsterPos(
            m.id,
            m.x,
            m.y,
            m.vx,
            m.vy,
            m.facing,
            m.aiState,
            m.attackAngle
          );
        }
      }

      m.hitFlash = Math.max(0, m.hitFlash - dt);
      m.slowTimer = Math.max(0, m.slowTimer - dt);
      m.chilledTimer = Math.max(0, m.chilledTimer - dt);
      m.necroCursedTimer = Math.max(0, m.necroCursedTimer - dt);
      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      m.attackAnimTimer = Math.max(0, m.attackAnimTimer - dt);

      if ((m.stunTimer ?? 0) > 0) {
        m.stunTimer = Math.max(0, (m.stunTimer ?? 0) - dt);
        m.isStunned = m.stunTimer > 0;
      } else {
        m.isStunned = false;
      }
      m.burnTimer = Math.max(0, (m.burnTimer ?? 0) - dt);
      m.poisonTimer = Math.max(0, (m.poisonTimer ?? 0) - dt);
      m.bleedTimer = Math.max(0, (m.bleedTimer ?? 0) - dt);
      m.internalInjuryTimer = Math.max(0, (m.internalInjuryTimer ?? 0) - dt);
      m.silenceTimer = Math.max(0, (m.silenceTimer ?? 0) - dt);
      m.blindTimer = Math.max(0, (m.blindTimer ?? 0) - dt);
      m.armorBreakTimer = Math.max(0, (m.armorBreakTimer ?? 0) - dt);

      // Pooled Blind smoke puffs around head
      if ((m.blindTimer ?? 0) > 0 && Math.random() < 0.22) {
        this.vfxPool.emitParticle(
          m.x + (Math.random() - 0.5) * 20 * m.scale,
          m.y - (52 + Math.random() * 14) * m.scale,
          (Math.random() - 0.5) * 18,
          -14 - Math.random() * 10,
          5.5 * m.scale,
          '#1e293b',
          0.45,
          'smoke'
        );
      }

      const hasBurn = (m.burnTimer ?? 0) > 0;
      const hasPoison = (m.poisonTimer ?? 0) > 0;
      const hasBleed = (m.bleedTimer ?? 0) > 0;
      const hasInternal = (m.internalInjuryTimer ?? 0) > 0;
      if (hasBurn || hasPoison || hasBleed || hasInternal) {
        if (Math.random() < 0.26) {
          if (hasBurn) {
            this.vfxPool.emitParticle(
              m.x + (Math.random() - 0.5) * 24 * m.scale,
              m.y - (10 + Math.random() * 28) * m.scale,
              (Math.random() - 0.5) * 16,
              -38,
              4.2,
              '#fb923c',
              0.4,
              'flame'
            );
          } else if (hasInternal || hasBleed) {
            this.vfxPool.emitParticle(
              m.x + (Math.random() - 0.5) * 24 * m.scale,
              m.y - (12 + Math.random() * 26) * m.scale,
              (Math.random() - 0.5) * 16,
              hasInternal ? -32 : 24,
              3.6,
              hasInternal ? '#f43f5e' : '#ef4444',
              0.4,
              'blood_qi'
            );
          } else {
            this.spawnParticlePooled({
              x: m.x + (Math.random() - 0.5) * 24 * m.scale,
              y: m.y - (10 + Math.random() * 28) * m.scale,
              vx: (Math.random() - 0.5) * 18,
              vy: -34,
              size: 3.1,
              color: '#4ade80',
              alpha: 0.85,
              life: 0.42,
              maxLife: 0.42,
              shape: 'diamond',
            });
          }
        }
        m.dotTickTimer = (m.dotTickTimer ?? 1.0) - dt;
        if (m.dotTickTimer <= 0) {
          m.dotTickTimer += 1.0;
          const baseDot = Math.max(6, m.dotDamagePerTick ?? Math.round(m.maxHp * 0.025));
          if (hasBurn) this.applyDotDamage(m, baseDot, '#fb923c', 'Thiêu đốt');
          if (m.alive && hasInternal) this.applyDotDamage(m, baseDot, '#f43f5e', 'Nội thương');
          if (m.alive && hasPoison) this.applyDotDamage(m, baseDot, '#4ade80', 'Độc');
          if (m.alive && hasBleed) this.applyDotDamage(m, baseDot, '#f87171', 'Chảy máu');
        }
      } else {
        m.dotTickTimer = 0;
      }
      if (!m.alive) continue;

      // Training Dummy: stationary, immortal, tracks DPS & springs gently back to anchor post
      if (m.isTrainingDummy) {
        const hasAnyDot =
          (m.burnTimer ?? 0) > 0 ||
          (m.poisonTimer ?? 0) > 0 ||
          (m.bleedTimer ?? 0) > 0 ||
          (m.internalInjuryTimer ?? 0) > 0;
        if ((m.dummyHealTimer ?? 0) > 0) {
          m.dummyHealTimer = Math.max(0, (m.dummyHealTimer ?? 0) - dt);
        } else if (!hasAnyDot && m.hp < m.maxHp) {
          m.hp = m.maxHp;
        }
        if ((m.dummyIdleResetTimer ?? 0) > 0) {
          m.dummyIdleResetTimer = Math.max(0, (m.dummyIdleResetTimer ?? 0) - dt);
        } else if (!m.isStunned) {
          const homeDx = m.homeX - m.x;
          const homeDy = m.homeY - m.y;
          if (Math.hypot(homeDx, homeDy) > 2) {
            m.x += homeDx * Math.min(1, 5.5 * dt);
            m.y += homeDy * Math.min(1, 5.5 * dt);
          }
        }
        if ((m.dummyWindowDamage ?? 0) > 0 && (this.elapsed - (m.dummyLastHitAt ?? 0)) > 4.5 && !hasAnyDot) {
          m.dummyWindowDamage = 0;
          m.dummyWindowStart = 0;
          m.dummyDps = 0;
        } else if ((m.dummyWindowDamage ?? 0) > 0 && m.dummyWindowStart) {
          m.dummyDps = Math.round(
            (m.dummyWindowDamage ?? 0) / Math.max(0.6, this.elapsed - m.dummyWindowStart)
          );
        }

        // Immortal Sparring Dummy: periodic light practice strikes so players can test Blind, Block, Reflect, Counter Stance, Shield
        if (m.isSparringDummy && this.active && !this.playerDead && !m.isStunned) {
          const slowRate = m.slowTimer > 0 ? 0.55 : m.chilledTimer > 0 ? 0.72 : 1.0;
          m.dummyAttackTimer = (m.dummyAttackTimer ?? 2.0) - dt * slowRate;
          const pdx = p.x - m.x;
          const pdy = p.y - m.y;
          const pdist = Math.hypot(pdx, pdy);
          if (pdist <= 430) {
            m.facing = pdx >= 0 ? 1 : -1;
            if ((m.dummyAttackTimer ?? 0) <= 0) {
              m.dummyAttackTimer = 2.2;
              const ang = Math.atan2(pdy, pdx);
              m.attackAngle = ang;
              m.attackAnimTimer = 0.28;
              if ((m.blindTimer ?? 0) > 0 && Math.random() * 100 < (m.blindMissPct ?? 45)) {
                this.spawnFloatingText(m.x, m.y - 78 * m.scale, 'Trượt (Miss)!', '#94a3b8', 13);
              } else if (pdist <= 105) {
                this.applyPlayerDamage(
                  Math.max(12, m.damage),
                  Math.cos(ang) * 165,
                  Math.sin(ang) * 165,
                  m
                );
              } else {
                this.spawnProjectilePooled({
                  id: this.nextId++,
                  x: m.x + Math.cos(ang) * 28,
                  y: m.y - 24 + Math.sin(ang) * 28,
                  vx: Math.cos(ang) * 330,
                  vy: Math.sin(ang) * 330,
                  angle: ang,
                  spinAngle: 0,
                  radius: 16,
                  damage: Math.max(12, m.damage),
                  color: '#fb7185',
                  glow: '#fda4af',
                  life: 1.6,
                  maxLife: 1.6,
                  pierce: false,
                  homing: false,
                  isEnemy: true,
                  sourceMonsterId: m.id,
                  kind: 'enemy_bone_shard',
                });
              }
            }
          }
        }

        m.vx *= Math.pow(0.015, dt);
        m.vy *= Math.pow(0.015, dt);
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        this.resolveCircleObstacles(m);
        continue;
      }

      // Hard CC (isStunned): locks movement AI & all monster attacks/skills completely
      if (m.isStunned) {
        m.vx *= Math.pow(0.02, dt);
        m.vy *= Math.pow(0.02, dt);
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        this.resolveCircleObstacles(m);
        continue;
      }

      // In unconquered Graveyard, monsters outside live wall-blocked 300px vision freeze completely
      if (isUnconqueredGrave && this.fogFadeAlpha > 0.25 && !this.isMonsterCurrentlyVisible(m)) {
        m.vx = 0;
        m.vy = 0;
        if (m.aiState !== 'patrol') {
          m.aiState = 'patrol';
          m.stateTimer = 0;
        }
        continue;
      }

      const speedMult = (m.slowTimer > 0 ? 0.5 : m.chilledTimer > 0 ? 0.7 : 1) * auraSpeedBonus;
      const atkSpdSlowFactor = m.slowTimer > 0 ? 1.55 : m.chilledTimer > 0 ? 1.28 : 1.0;
      const effectiveAtk = Math.round(m.damage * auraDmgMult);
      const aggroRange = this.active && !this.playerDead ? FOG_VISION_RADIUS - 10 : 0;

      // Sub-Boss (Boss Vàng) Skills: locked when silenced
      if (this.active && !this.playerDead && m.tier === 'sub_boss' && (m.silenceTimer ?? 0) <= 0) {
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
          this.shakeMag = Math.max(this.shakeMag, 8);
          this.spawnProjectilePooled({
            id: this.nextId++,
            x: m.x + Math.cos(ang) * 44,
            y: m.y - 16 + Math.sin(ang) * 44,
            vx: Math.cos(ang) * 460,
            vy: Math.sin(ang) * 460,
            angle: ang,
            spinAngle: 0,
            radius: 62,
            damage: spinDmg,
            color: '#facc15',
            glow: '#fef08a',
            life: 4.5,
            maxLife: 4.5,
            pierce: true,
            homing: false,
            isEnemy: true,
            sourceMonsterId: m.id,
            kind: 'enemy_spin_sword',
          });
        }
      }

      // Boss Đỏ Skills: locked when silenced
      if (this.active && !this.playerDead && m.tier === 'boss' && (m.silenceTimer ?? 0) <= 0) {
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
          this.shakeMag = Math.max(this.shakeMag, 9);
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
            this.triggerBloodBoneImpact(this.clampWorldX(tx), this.clampWorldY(ty), 82, rainDmg);
          }
        }
      }

      // Pick best target among active shelters (when player is hidden!), clones, minions, and player
      let targetX = p.x;
      let targetY = p.y;
      let targetRadius = p.radius;
      let distToTarget = this.playerHiddenInShelter ? Infinity : Math.hypot(p.x - m.x, p.y - m.y);
      let targetStructure: ModularStructureEntity | null = null;
      if (this.active) {
        if (this.playerHiddenInShelter) {
          for (const st of this.modularStructures) {
            if (!st.isShelter || st.hp <= 0) continue;
            const ds = Math.hypot(st.x - m.x, st.y - m.y);
            if (ds < distToTarget) {
              distToTarget = ds;
              targetX = st.x;
              targetY = st.y;
              targetRadius = st.radius;
              targetStructure = st;
            }
          }
        }
        // Check if blocked by a barrier or trapped in a cage right nearby -> attack it
        for (const st of this.modularStructures) {
          if (!st.isBarrier || st.hp <= 0) continue;
          const ds = Math.hypot(st.x - m.x, st.y - m.y);
          if (st.isCage && ds <= st.radius + 14) {
            targetX = st.x;
            targetY = st.y;
            targetRadius = 24;
            distToTarget = Math.min(distToTarget, 28);
            targetStructure = st;
            break;
          } else if (!st.isCage && ds <= st.radius + m.radius + 20 && ds < distToTarget) {
            targetX = st.x;
            targetY = st.y;
            targetRadius = st.radius;
            distToTarget = ds;
            targetStructure = st;
          }
        }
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
            targetStructure = null;
          }
        }
        if (bestCloneScore === Infinity && !targetStructure) {
          for (const mn of this.minions) {
            if (mn.hp <= 0 || mn.isDead || mn.recalled) continue;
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
          this.spawnParticlePooled({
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
        m.aiState = 'chase';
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
          // Direct instant strike with zero windup delay & zero red slash/telegraph
          m.attackAngle = Math.atan2(targetY - m.y, targetX - m.x);
          m.facing = Math.cos(m.attackAngle) >= 0 ? 1 : -1;
          m.attackAnimTimer = 0.28;
          m.vx += Math.cos(m.attackAngle) * (m.tier === 'boss' || m.tier === 'sub_boss' ? 190 : 150);
          m.vy += Math.sin(m.attackAngle) * (m.tier === 'boss' || m.tier === 'sub_boss' ? 190 : 150);

          if (!this.playerDead && p.invulnTimer <= 0) {
            const pdx = p.x - m.x;
            const pdy = p.y - m.y;
            const pdist = Math.hypot(pdx, pdy);
            const angDiff = Math.abs(this.normalizeAngle(Math.atan2(pdy, pdx) - m.attackAngle));
            if (pdist <= m.attackRange + p.radius * 0.65 && angDiff <= 0.92) {
              if ((m.blindTimer ?? 0) > 0 && Math.random() * 100 < (m.blindMissPct ?? 45)) {
                this.spawnFloatingText(m.x, m.y - 76 * m.scale, 'Trượt (Miss)!', '#94a3b8', 13);
              } else {
                const pushA = Math.atan2(pdy, pdx);
                this.applyPlayerDamage(effectiveAtk, Math.cos(pushA) * 240, Math.sin(pushA) * 240, m);
              }
            }
          }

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

          for (const mn of this.minions) {
            if (mn.hp <= 0 || mn.isDead || mn.recalled) continue;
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

          if (targetStructure && targetStructure.hp > 0) {
            targetStructure.hp = Math.max(0, targetStructure.hp - effectiveAtk);
            targetStructure.hitFlash = 0.16;
            this.spawnFloatingText(
              targetStructure.x,
              targetStructure.y - 58,
              `-${effectiveAtk}`,
              '#fca5a5',
              13
            );
          }

          m.aiState = 'recover';
          m.stateTimer = 0.4;
          const baseCd = m.tier === 'boss' ? 2.0 : m.tier === 'sub_boss' ? 1.8 : 1.4;
          m.attackCooldown = baseCd * auraAtkSpdFactor * atkSpdSlowFactor;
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
      // Modular barriers & cages block ONLY monsters (player walks through freely!)
      for (const st of this.modularStructures) {
        if (!st.isBarrier || st.hp <= 0) continue;
        const bdx = m.x - st.x;
        const bdy = m.y - st.y;
        const bd = Math.hypot(bdx, bdy);
        if (st.isCage) {
          const innerMax = Math.max(12, st.radius - m.radius * 0.4);
          if (bd > innerMax && bd < st.radius + 36) {
            m.x = st.x + (bdx / bd) * innerMax;
            m.y = st.y + (bdy / bd) * innerMax;
          }
        } else {
          const minR = st.radius + m.radius;
          if (bd < minR) {
            const nx = bd > 0.01 ? bdx / bd : 1;
            const ny = bd > 0.01 ? bdy / bd : 0;
            m.x = st.x + nx * minR;
            m.y = st.y + ny * minR;
          }
        }
      }
    }
  }

  private triggerBloodBoneImpact(tx: number, ty: number, radius: number, damage: number) {
    const p = this.player;
    this.spawnRingParticle(tx, ty, '#ef4444', radius * 1.25);
    this.spawnSparks(tx, ty - 12, '#fca5a5', 16, 260);
    this.areas.push({
      id: this.nextId++,
      kind: 'blood_rain_burst',
      x: tx,
      y: ty,
      radius,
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
      x: tx,
      y: ty,
      radius: radius * 0.85,
      kind: 'crater',
      color: '#ef4444',
      life: 2.2,
      maxLife: 2.2,
      angle: Math.random() * Math.PI,
    });
    if (!this.playerDead && p.invulnTimer <= 0) {
      const d = Math.hypot(p.x - tx, p.y - ty);
      if (d <= radius + p.radius * 0.5) {
        const pushA = Math.atan2(p.y - ty, p.x - tx);
        this.applyPlayerDamage(damage, Math.cos(pushA) * 200, Math.sin(pushA) * 200);
      }
    }
    for (const c of this.clones) {
      if (c.hp > 0 && Math.hypot(c.x - tx, c.y - ty) <= radius + c.radius * 0.6) {
        c.hp = Math.max(0, c.hp - damage);
        c.hitFlash = 0.2;
      }
    }
    for (const mn of this.minions) {
      if (mn.hp > 0 && !mn.isDead && !mn.recalled && Math.hypot(mn.x - tx, mn.y - ty) <= radius + mn.radius * 0.6) {
        mn.hp = Math.max(0, mn.hp - damage);
        mn.hitFlash = 0.18;
      }
    }
  }

  private updateBossTelegraphs(_dt: number) {
    if (this.bossTelegraphs.length > 0) {
      this.bossTelegraphs = [];
    }
  }

  private drawBossTelegraphs(_ctx: CanvasRenderingContext2D) {
    // Red boss ground telegraphs disabled per direct-attack setting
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
      if (
        pr.trail.length >
        (pr.kind === 'angel_wave'
          ? 7
          : pr.kind === 'wave' || pr.kind === 'enemy_spin_sword' || pr.kind === 'ally_spin_sword'
            ? 9
            : 14)
      ) {
        pr.trail.shift();
      }

      if (pr.homing && !pr.isEnemy) {
        let nearest: MonsterState | null = null;
        let bestD = pr.explodeRadius ? 460 : 360;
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
      if (pr.weaveAmp && pr.weaveFreq) {
        const wave = Math.sin(this.elapsed * pr.weaveFreq + (pr.weavePhase ?? 0)) * pr.weaveAmp;
        pr.x += -Math.sin(pr.angle) * wave * dt;
        pr.y += Math.cos(pr.angle) * wave * dt;
      }

      if (pr.kind === 'angel_wave' && this.zone === 'graveyard') {
        this.fogOfWar.revealCircle(pr.x, pr.y, 195);
        if (Math.random() < 0.65) {
          const perpX = -Math.sin(pr.angle);
          const perpY = Math.cos(pr.angle);
          const off = (Math.random() - 0.5) * pr.radius * 1.4;
          this.spawnParticlePooled({
            x: pr.x + perpX * off,
            y: pr.y + perpY * off,
            vx: -Math.cos(pr.angle) * 60 + (Math.random() - 0.5) * 40,
            vy: -Math.sin(pr.angle) * 60 + (Math.random() - 0.5) * 40,
            size: 2.5 + Math.random() * 2.5,
            color: Math.random() < 0.55 ? '#fef08a' : '#38bdf8',
            alpha: 0.95,
            life: 0.34,
            maxLife: 0.34,
            shape: 'diamond',
          });
        }
      }

      let removed = false;
      if (pr.isEnemy) {
        const p = this.player;
        if (!this.playerDead && !pr.hitIds.has(-1)) {
          const dp = Math.hypot(p.x - pr.x, p.y - pr.y);
          if (dp <= pr.radius + p.radius) {
            pr.hitIds.add(-1);
            const attacker = pr.sourceMonsterId
              ? this.monsters.find((mm) => mm.id === pr.sourceMonsterId) ?? null
              : null;
            this.applyPlayerDamage(
              pr.damage,
              Math.cos(pr.angle) * 190,
              Math.sin(pr.angle) * 190,
              attacker
            );
            if (!pr.pierce) {
              this.releaseProjectileAt(i);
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
                this.releaseProjectileAt(i);
                removed = true;
                break;
              }
            }
          }
        }
        if (!removed) {
          for (const mn of this.minions) {
            if (mn.hp <= 0 || mn.isDead || mn.recalled || pr.hitIds.has(mn.id)) continue;
            if (Math.hypot(mn.x - pr.x, mn.y - pr.y) <= pr.radius + mn.radius) {
              pr.hitIds.add(mn.id);
              mn.hp = Math.max(0, mn.hp - pr.damage);
              mn.hitFlash = 0.18;
              this.spawnFloatingText(mn.x, mn.y - 52, `-${pr.damage}`, '#6ee7b7', 14);
              if (!pr.pierce) {
                this.releaseProjectileAt(i);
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
            const kb =
              pr.kind === 'angel_wave'
                ? 240
                : pr.vfxProfile?.appliesKnockback
                  ? 220
                  : 165;
            this.damageMonster(
              m,
              pr.damage,
              pr.kind === 'wave' ||
                pr.kind === 'ally_spin_sword' ||
                pr.kind === 'angel_wave' ||
                pr.kind === 'keyword_vfx',
              pr.angle,
              kb,
              !pr.isAlly,
              pr.isAlly ? 'minion' : 'player',
              Boolean(pr.appliesExecute || pr.vfxProfile?.appliesExecute)
            );
            if (pr.vfxProfile) {
              this.applySkillKeywordEffectsToMonster(m, pr.vfxProfile, pr.x, pr.y, pr.damage);
            }
            if (pr.kind === 'dagger') {
              this.spawnRingParticle(pr.x, pr.y, '#fb7185', 38);
            }
            if (!pr.pierce) {
              if (pr.explodeRadius) {
                this.triggerHomingExplosion(pr);
              }
              this.releaseProjectileAt(i);
              removed = true;
              break;
            }
          }
        }
      }

      const pad = pr.kind === 'angel_wave' ? 220 : -10;
      const worldWBound = this.getWorldW();
      const worldHBound = this.getWorldH();
      if (
        !removed &&
        (pr.life <= 0 ||
          pr.x < -pad ||
          pr.x > worldWBound + pad ||
          pr.y < -pad ||
          pr.y > worldHBound + pad)
      ) {
        if (pr.life <= 0 && pr.explodeRadius && !pr.isEnemy) {
          this.triggerHomingExplosion(pr);
        }
        this.releaseProjectileAt(i);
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
              const kb =
                a.kind === 'meteor'
                  ? 310
                  : a.vfxProfile?.appliesKnockback
                    ? 220
                    : 185;
              this.damageMonster(
                m,
                a.damage,
                true,
                ang,
                kb,
                true,
                'player',
                Boolean(a.appliesExecute || a.vfxProfile?.appliesExecute)
              );
              if (a.vfxProfile) {
                this.applySkillKeywordEffectsToMonster(m, a.vfxProfile, a.x, a.y, a.damage);
              }
            }
          }
        }
        continue;
      }

      if (a.followPlayer) {
        a.x = this.player.x;
        a.y = this.player.y;
      }
      if (a.persistent) {
        a.life = a.maxLife;
      } else {
        a.life -= dt;
      }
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
            this.resolveCircleObstacles(m);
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
          this.spawnParticlePooled({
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

      if (a.kind === 'keyword_vfx' && a.vfxProfile) {
        // Continuous Pull ("hút" / "kéo" / "nam châm") toward area center (or player) for enemies AND items
        if (a.appliesPull || a.vfxProfile.appliesPull || a.isMagnet) {
          const isMag = Boolean(a.isMagnet || a.vfxProfile.isMagnet);
          const pullR = a.radius + (isMag ? 190 : 145);
          const pullSpd = a.pullStrength ?? a.vfxProfile.pullStrength ?? (isMag ? 310 : 260);
          const pullX = a.followPlayer ? this.player.x : a.x;
          const pullY = a.followPlayer ? this.player.y : a.y;
          for (const m of this.monsters) {
            if (!m.alive) continue;
            const dx = pullX - m.x;
            const dy = pullY - m.y;
            const d = Math.hypot(dx, dy);
            if (d <= pullR && d > 18) {
              const step = Math.min(d - 16, pullSpd * dt);
              m.x += (dx / d) * step;
              m.y += (dy / d) * step;
              this.resolveCircleObstacles(m);
            }
          }
          if (a.appliesPullItems || a.vfxProfile.appliesPullItems || isMag) {
            for (const dr of this.drops) {
              const dx = pullX - dr.x;
              const dy = pullY - dr.y;
              const d = Math.hypot(dx, dy);
              if (d <= pullR + 85 && d > 6) {
                const step = Math.min(d - 2, pullSpd * 1.35 * dt);
                dr.x += (dx / d) * step;
                dr.y += (dy / d) * step;
              }
            }
          }
          // After finite pull ends, bind/lock pulled enemies for 2.5s
          if (
            !a.persistent &&
            (a.bindAfterPull || a.vfxProfile.bindAfterPull) &&
            !a.bindTriggered &&
            a.life <= 0.35
          ) {
            a.bindTriggered = true;
            const bindDur = Math.max(2.0, Math.min(4.0, a.vfxProfile.durationSec ?? 2.5));
            for (const m of this.monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - pullX, m.y - pullY) <= a.radius + 25 + m.radius) {
                m.stunKind = 'bind';
                m.stunTimer = Math.max(m.stunTimer ?? 0, bindDur);
                this.spawnFloatingText(m.x, m.y - 72 * m.scale, 'Bị trói!', '#c084fc', 13);
              }
            }
          }
          // Throttled lightweight inward swirl particles (mobile-safe)
          if (Math.random() < (a.persistent ? 0.22 : 0.42)) {
            const ang = Math.random() * Math.PI * 2;
            const radP = a.radius * (0.68 + Math.random() * 0.36);
            this.spawnParticlePooled({
              x: pullX + Math.cos(ang) * radP,
              y: pullY + Math.sin(ang) * radP,
              vx: -Math.cos(ang) * 145,
              vy: -Math.sin(ang) * 145,
              size: 2.6,
              color: a.color || '#38bdf8',
              alpha: 0.72,
              life: 0.3,
              maxLife: 0.3,
              shape: 'diamond',
            });
          }
        }

        // Rain of dragons (ONLY when skill has dragon shape/tag) or modular elemental sky-fall
        if (a.appliesDragonRain || a.vfxProfile.appliesDragonRain) {
          a.rainSpawnTimer = (a.rainSpawnTimer ?? 0) - dt;
          if (a.rainSpawnTimer <= 0) {
            a.rainSpawnTimer = 0.42;
            const rAng = Math.random() * Math.PI * 2;
            const rDist = Math.random() * a.radius * 0.7;
            const sx = a.x + Math.cos(rAng) * rDist;
            const sy = a.y + Math.sin(rAng) * rDist;
            const flyAng = Math.random() * Math.PI * 2;
            const isDragonRain = a.vfxProfile.shape === 'dragon' || a.vfxProfile.tags.includes('dragon');
            if (isDragonRain) {
              this.vfxPool.emitSweepDragon(
                sx - Math.cos(flyAng) * 55,
                sy - Math.sin(flyAng) * 40 - 18,
                flyAng,
                460,
                0.68,
                0.42,
                a.vfxProfile.primaryColor || '#f59e0b',
                a.vfxProfile.glowColor || '#fef08a',
                Math.random() * 6
              );
              this.vfxPool.emitRing(sx, sy, 68, a.vfxProfile.primaryColor || '#f97316', a.vfxProfile.glowColor || '#fde047', 0.36, 3, true);
              for (const m of this.monsters) {
                if (!m.alive) continue;
                if (Math.hypot(m.x - a.x, m.y - a.y) <= a.radius + m.radius * 0.6) {
                  this.damageMonster(m, a.damage, false, flyAng, 40, false, 'player');
                  this.applySkillKeywordEffectsToMonster(m, a.vfxProfile, a.x, a.y, a.damage, true);
                }
              }
            } else {
              this.vfxPool.emitSkyFall(
                sx,
                sy,
                a.vfxProfile.shape ?? 'orb',
                a.vfxProfile.element ?? 'arcane',
                a.vfxProfile.primaryColor,
                a.vfxProfile.secondaryColor,
                a.vfxProfile.glowColor,
                68,
                a.damage,
                0,
                0.95,
                a.vfxProfile.primaryColor
              );
            }
          }
        } else if (a.vfxProfile.delivery === 'area_dot') {
          a.tickTimer -= dt;
          if (a.vfxProfile.appliesSlow) {
            for (const m of this.monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - a.x, m.y - a.y) <= a.radius + m.radius * 0.5) {
                if ((a.vfxProfile.slowPct ?? 35) >= 50) {
                  m.slowTimer = Math.max(m.slowTimer, 1.0);
                } else {
                  m.chilledTimer = Math.max(m.chilledTimer, 0.9);
                }
              }
            }
          }
          if (a.tickTimer <= 0) {
            a.tickTimer = 0.55;
            for (const m of this.monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - a.x, m.y - a.y) <= a.radius + m.radius * 0.6) {
                this.damageMonster(
                  m,
                  a.damage,
                  false,
                  Math.atan2(m.y - a.y, m.x - a.x),
                  25,
                  false,
                  'player',
                  Boolean(a.appliesExecute || a.vfxProfile?.appliesExecute)
                );
                this.applySkillKeywordEffectsToMonster(m, a.vfxProfile, a.x, a.y, a.damage, true);
              }
            }
          }
        }
      }

      if (!a.persistent && a.life <= 0) {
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

  private updateModularStructures(dt: number) {
    const p = this.player;
    const stats = this.getEffectiveStats();
    let inShelter = false;
    for (let i = this.modularStructures.length - 1; i >= 0; i--) {
      const st = this.modularStructures[i];
      st.life -= dt;
      st.hitFlash = Math.max(0, st.hitFlash - dt);
      if (st.hp <= 0 || st.life <= 0) {
        const destroyed = st.hp <= 0;
        this.vfxPool.emitRing(st.x, st.y, st.radius + 16, st.color, st.glowColor, 0.34, 2.5, false);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          this.vfxPool.emitParticle(
            st.x,
            st.y - 16,
            Math.cos(a) * 90,
            Math.sin(a) * 60 - 40,
            4.5,
            st.secondaryColor,
            0.42,
            'spark'
          );
        }
        if (destroyed) {
          this.spawnFloatingText(st.x, st.y - 52, 'Đã bị phá hủy!', '#fca5a5', 13);
        }
        this.modularStructures.splice(i, 1);
        continue;
      }

      if (st.isShelter && !this.playerDead) {
        const dp = Math.hypot(p.x - st.x, p.y - st.y);
        if (dp <= st.radius) {
          inShelter = true;
          if (st.regenHpPctPerSec > 0) {
            p.hp = Math.min(stats.maxHp, p.hp + stats.maxHp * (st.regenHpPctPerSec / 100) * dt);
          }
          if (st.regenMpPctPerSec > 0) {
            p.mp = Math.min(stats.maxMp, p.mp + stats.maxMp * (st.regenMpPctPerSec / 100) * dt);
          }
        }
      }

      if (st.isTrap) {
        st.tickTimer -= dt;
        if (st.tickTimer <= 0) {
          st.tickTimer = 0.55;
          for (const m of this.monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - st.x, m.y - st.y) <= st.radius + m.radius) {
              this.damageMonster(m, st.damage, false, Math.atan2(m.y - st.y, m.x - st.x), 20, false, 'player');
              m.slowTimer = Math.max(m.slowTimer, 1.1);
            }
          }
        }
      }
    }
    this.playerHiddenInShelter = inShelter;
  }

  private drawModularStructure(ctx: CanvasRenderingContext2D, st: ModularStructureEntity) {
    const playerInside = st.isShelter && Math.hypot(this.player.x - st.x, this.player.y - st.y) <= st.radius;
    const hpRatio = Math.max(0, Math.min(1, st.hp / Math.max(1, st.maxHp)));
    ctx.save();
    ctx.translate(st.x, st.y);
    drawModularShape2D(
      ctx,
      st.shape,
      st.element,
      st.hitFlash > 0 ? '#ffffff' : st.color,
      st.secondaryColor,
      st.glowColor,
      st.isCage ? 1.15 : 1.0,
      this.elapsed,
      0,
      { isShelter: st.isShelter, playerInside, hpRatio, seed: st.seed }
    );

    // Compact HP bar above destructible structures & barriers
    if (st.isShelter || st.isBarrier || st.isCage || st.isTrap) {
      const barY = st.shape === 'tower' || st.shape === 'pillar' ? -104 : st.shape === 'trap' ? -30 : -74;
      const bw = 54;
      const bh = 6;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
      ctx.fillRect(-bw / 2 - 1, barY - 1, bw + 2, bh + 2);
      ctx.fillStyle = hpRatio > 0.45 ? (st.isShelter ? '#34d399' : '#38bdf8') : '#ef4444';
      ctx.fillRect(-bw / 2, barY, bw * hpRatio, bh);
      if (playerInside) {
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('Ẩn nấp · Hồi phục', 0, barY - 6);
      }
    }
    ctx.restore();
  }

  private updateEffects(dt: number) {
    this.vfxPool.update(dt, this.player.x, this.player.y - 24, (ev) => {
      for (const m of this.monsters) {
        if (!m.alive) continue;
        if (Math.hypot(m.x - ev.x, m.y - ev.y) <= ev.radius + m.radius) {
          this.damageMonster(m, ev.damage, false, Math.atan2(m.y - ev.y, m.x - ev.x), 55, true, 'player');
          if (ev.element === 'ice') m.chilledTimer = Math.max(m.chilledTimer, 1.4);
          else if (ev.element === 'poison') m.poisonTimer = Math.max(m.poisonTimer ?? 0, 2.2);
          else if (ev.element === 'fire') m.burnTimer = Math.max(m.burnTimer ?? 0, 2.2);
        }
      }
    });
    // Orbiting objects damage nearby monsters & intercept enemy projectiles
    this.vfxPool.forEachOrbitObject((ox, oy, dmg, color, glow, canHit, markHit) => {
      for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
        const pr = this.projectiles[pi];
        if (pr.isEnemy && Math.hypot(pr.x - ox, pr.y - oy) <= 28 + pr.radius) {
          this.vfxPool.emitRing(pr.x, pr.y, 26, color, glow, 0.22, 2, false);
          this.releaseProjectileAt(pi);
        }
      }
      if (!canHit) return;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        if (Math.hypot(m.x - ox, m.y - oy) <= 30 + m.radius) {
          markHit();
          this.damageMonster(m, dmg, false, Math.atan2(m.y - oy, m.x - ox), 65, true, 'player');
          this.vfxPool.emitRing(ox, oy, 32, color, glow, 0.22, 2, false);
          break;
        }
      }
    });
    // Update colossal golden dragon sweeps (Giáng Long Thập Bát Chưởng)
    for (let i = this.giantDragonSweeps.length - 1; i >= 0; i--) {
      const g = this.giantDragonSweeps[i];
      const step = g.speed * dt;
      g.x += Math.cos(g.angle) * step;
      g.y += Math.sin(g.angle) * step;
      g.traveled += step;
      for (const m of this.monsters) {
        if (!m.alive || g.hitIds.has(m.id)) continue;
        if (this.isPointInWindRect(m.x, m.y, g.x - Math.cos(g.angle) * 260, g.y - Math.sin(g.angle) * 260, g.angle, 380, g.halfWidth + m.radius)) {
          g.hitIds.add(m.id);
          this.damageMonster(m, g.damage, true, g.angle, 310, true, 'player', true);
          this.applySkillKeywordEffectsToMonster(m, g.vfx, g.x, g.y, g.damage);
        }
      }
      if (g.traveled >= g.maxDist) {
        this.giantDragonSweeps.splice(i, 1);
      }
    }
    for (let i = this.speedTrails.length - 1; i >= 0; i--) {
      this.speedTrails[i].life -= dt;
      if (this.speedTrails[i].life <= 0) {
        this.speedTrails.splice(i, 1);
      }
    }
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
      if (pt.life <= 0) this.releaseParticleAt(i);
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
      activeToggleSkillIds: this.areas
        .filter((a) => a.persistent && a.toggleKey)
        .map((a) => a.toggleKey as string),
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
      soulUsed: this.minions.reduce((sum, m) => sum + (m.isTemporary ? 0 : m.soulCost), 0),
      soulMax: 20,
      deadMinionsCount: this.minions.filter((m) => m.isDead).length,
      recalledMinionsCount: this.minions.filter((m) => m.recalled).length,
      activeMinionsCount: this.minions.filter((m) => !m.isDead && !m.recalled).length,
      resurrectMpCost: (() => {
        const dead = this.minions.filter((m) => m.isDead);
        if (dead.length === 0) return 0;
        let high: MonsterTier = 'normal';
        for (const m of dead) {
          if (m.tier === 'boss') high = 'boss';
          else if (m.tier === 'sub_boss' && high !== 'boss') high = 'sub_boss';
          else if (m.tier === 'elite' && high !== 'boss' && high !== 'sub_boss') high = 'elite';
        }
        const ratio = high === 'boss' ? 1.0 : high === 'sub_boss' ? 0.5 : high === 'elite' ? 0.35 : 0.20;
        return Math.round(stats.maxMp * ratio);
      })(),
      minions: this.minions.map((m) => ({ ...m })),
      zone: this.zone,
      isSafeZone: this.isZoneSafeForCombat(),
      profession: this.player.profession,
      farmGateNotice: this.farmGateNotice,
      editorActive: this.editorActive,
      editorMode: this.zone === 'custom' ? 'blank' : 'overlay',
      editorItemCount: this.customMapsByZone[this.zone]?.size ?? 0,
      showCoordGrid: this.showCoordGrid,
      playerTileX: Math.max(0, Math.floor(this.player.x / this.getActiveCellSize())),
      playerTileY: Math.max(0, Math.floor(this.player.y / this.getActiveCellSize())),
      activeCellSize: this.getActiveCellSize(),
      cameraFreePan: this.cameraFreePan,
      forgeResources: {
        ...this.forgeResources,
        gems: { ...this.forgeResources.gems },
      },
      boneMaterials: { ...this.boneMaterials },
      nearBlacksmith: this.nearBlacksmith,
      nearGoddessStatue: this.nearGoddessStatue,
      forgeOpenSeq: this.forgeOpenSeq,
      onlineCount: this.selfCoopUid ? this.remotePlayers.size + 1 : 0,
      coopConnected: this.coopStatus === 'connected',
      coopStatus: this.coopStatus,
      graveyardConquered: this.conqueredMaps.graveyard,
      graveyardKilledCount: this.graveyardQuest.killedIds.length,
      graveyardTotalTargets: 100,
      graveyardSubBossDefeated: this.graveyardQuest.subBossDefeated,
      graveyardBossDefeated: this.graveyardQuest.bossDefeated,
      graveyardFogPct: Math.round(this.fogOfWar.getRevealedRatio() * 100),
      cutscenePhase: this.cutscenePhase,
      cutsceneBanner:
        this.cutscenePhase === 'boss_quake'
          ? 'Boss Đỏ đã gục ngã — mặt đất rung chuyển nhẹ rồi tan thành hào quang...'
          : this.cutscenePhase === 'victory_soldiers'
            ? this.cutsceneHoldStarted
              ? `Vệ binh đang đứng bảo vệ chiến trường (${Math.max(1, Math.ceil(this.cutsceneDuration - this.cutsceneHoldTimer))}s)`
              : 'Vệ binh Tòa Thành đang tiến ra chiến trường...'
            : this.cutscenePhase === 'victory_villagers'
              ? this.cutsceneHoldStarted
                ? `Người dân và vệ binh đang ăn mừng chiến thắng (${Math.max(1, Math.ceil(this.cutsceneDuration - this.cutsceneHoldTimer))}s)`
                : 'Người dân đang ùa ra ăn mừng chiến thắng...'
              : this.cutscenePhase === 'construction'
                ? 'Dân làng đang tháo dỡ vật cản mê cung, mở lại Nghĩa Trang...'
                : '',
      angelSwordEquipped: this.isAngelSwordEquipped(),
      angelSwordAvailableOnGround: !this.hasAngelSwordOwned(),
      nearAngelSword: this.nearAngelSword,
      angelWingsCooldownLeft: this.angelWingsCooldownLeft,
      angelWingsMaxCooldown: ANGEL_WINGS_MAX_COOLDOWN,
      skillCastCounts: { ...this.skillCastCounts },
      subSkillBindings: { ...this.subSkillBindings },
      subSkillAutoCombo: { ...this.subSkillAutoCombo },
      subSkills: this.getAllOwnedSubSkillEntries(),
      activeBuffs: this.activeBuffs.map((b) => ({ ...b })),
      ...this.getActiveShieldTotals(),
      isFlying: this.heroFlightTimer > 0,
      nearBookshelf: this.nearBookshelf,
      bookshelfOpenSeq: this.bookshelfOpenSeq,
      giangLongOwned: this.hasGiangLongOwned(),
      giangLongUltimateChargedSubs: Array.from(this.giangLongUsedSubIds),
      giangLongUltimateReady: this.giangLongUsedSubIds.size >= 8,
      bookshelfSkills: this.getBookshelfSkillsCatalog(),
    });
  }

  public hasGiangLongOwned(): boolean {
    if (this.slots.some((s) => s?.skill.skillId === 'giang_long_thap_bat_chuong')) return true;
    if (this.bag.some((b) => b.skillId === 'giang_long_thap_bat_chuong')) return true;
    const book = this.getEquippedSpellbook();
    if (book?.inscribedSkills?.some((s) => s?.skillId === 'giang_long_thap_bat_chuong')) return true;
    return false;
  }

  public openBookshelfManually() {
    this.bookshelfOpenSeq += 1;
    this.clearKeys();
    this.player.vx = 0;
    this.player.vy = 0;
    this.emitHud();
  }

  public getBookshelfSkillsCatalog(): NonNullable<HudSnapshot['bookshelfSkills']> {
    const allTemplates = getAllSkillTemplates();
    const catalogBySkillId = new Map<string, { rarity: SkillRarity; isManual: boolean }>();
    for (const def of getAllCatalogItems()) {
      if (isSkillBookId(def.id) || def.type === 'skill_book') {
        catalogBySkillId.set(getSkillIdForBook(def.id), {
          rarity: def.rarity,
          isManual: true,
        });
      }
    }
    const ownedBook = this.getEquippedSpellbook();
    const learnedIds = new Set<string>();
    const slotMap = new Map<string, number>();
    this.slots.forEach((s, idx) => {
      if (s) {
        learnedIds.add(s.skill.skillId);
        slotMap.set(s.skill.skillId, idx);
      }
    });
    for (const b of this.bag) {
      learnedIds.add(b.skillId);
    }
    for (const sk of ownedBook?.inscribedSkills ?? []) {
      if (sk) learnedIds.add(sk.skillId);
    }

    return allTemplates.map((tpl) => {
      const meta = catalogBySkillId.get(tpl.id);
      const isCore = CORE_SKILL_IDS.includes(tpl.id);
      const rarity: SkillRarity = meta?.rarity ?? (isCore ? 'rare' : 'epic');
      return {
        skillId: tpl.id,
        name: tpl.name,
        shortDesc: tpl.shortDesc,
        color: tpl.color,
        rarity,
        icon: tpl.icon,
        image: tpl.image,
        learned: learnedIds.has(tpl.id),
        equippedSlotIndex: slotMap.has(tpl.id) ? slotMap.get(tpl.id)! : null,
        isManual: Boolean(meta?.isManual || tpl.fromItemId?.startsWith('mat_tich_')),
        subSkillCount: tpl.subSkills?.length ?? 0,
      };
    });
  }

  private addSkillIntoEmptySlotOrBag(skillId: SkillId, rarity: SkillRarity): 'slot' | 'bag' | 'exists' {
    const inSlot = this.slots.find((s) => s?.skill.skillId === skillId);
    if (inSlot) {
      inSlot.cooldownLeft = 0;
      return 'exists';
    }
    const inBag = this.bag.find((b) => b.skillId === skillId);
    if (inBag) {
      return 'exists';
    }
    const owned: OwnedSkill = {
      uid: `sk_shelf_${skillId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      skillId,
      rarity,
      level: 1,
      bonusDmgPct: 12,
    };
    const emptyIdx = this.slots.findIndex((s, idx) => idx < MAX_SKILL_SLOTS && s === null);
    if (emptyIdx !== -1) {
      const maxCd = Math.max(0.75, Number((computeSkillCooldown(owned) * 0.92).toFixed(2)));
      this.slots[emptyIdx] = { skill: owned, cooldownLeft: 0, maxCooldown: maxCd };
      return 'slot';
    }
    this.bag.unshift(owned);
    return 'bag';
  }

  public learnSkillFromBookshelf(skillId: SkillId) {
    const tpl = getSkillTemplate(skillId);
    const catalogEntry = this.getBookshelfSkillsCatalog().find((e) => e.skillId === skillId);
    const rarity: SkillRarity = catalogEntry?.rarity ?? 'epic';
    this.unlockedSkillIds.add(skillId);
    const placement = this.addSkillIntoEmptySlotOrBag(skillId, rarity);
    if (placement === 'exists') {
      const emptyIdx = this.slots.findIndex((s, idx) => idx < MAX_SKILL_SLOTS && s === null);
      if (emptyIdx !== -1) {
        const bagIdx = this.bag.findIndex((b) => b.skillId === skillId);
        if (bagIdx !== -1) {
          const [moved] = this.bag.splice(bagIdx, 1);
          const maxCd = Math.max(0.75, Number((computeSkillCooldown(moved) * 0.92).toFixed(2)));
          this.slots[emptyIdx] = { skill: moved, cooldownLeft: 0, maxCooldown: maxCd };
        }
      }
      this.spawnFloatingText(this.player.x, this.player.y - 78, `Đã trang bị / làm mới: ${tpl.name}`, '#34d399', 14);
    } else if (placement === 'slot') {
      this.spawnFloatingText(this.player.x, this.player.y - 78, `Đã học: ${tpl.name}`, '#fde047', 15);
    } else {
      this.spawnFloatingText(this.player.x, this.player.y - 78, `Đã cất vào Túi Kỹ Năng: ${tpl.name}`, '#38bdf8', 14);
    }
    chibiAudio.skillPickup(rarity === 'epic' || rarity === 'mythic');
    this.persistManualPlayerState();
    this.emitHud();
  }

  public learnAllSkillsFromBookshelf() {
    const list = this.getBookshelfSkillsCatalog();
    let added = 0;
    for (const entry of list) {
      this.unlockedSkillIds.add(entry.skillId);
      const res = this.addSkillIntoEmptySlotOrBag(entry.skillId, entry.rarity);
      if (res === 'slot' || res === 'bag') added += 1;
    }
    chibiAudio.skillPickup(true);
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 84,
      added > 0 ? `Đã học thêm ${added} bí kíp mới!` : 'Bạn đã học toàn bộ võ công!',
      '#fde047',
      15
    );
    this.persistManualPlayerState();
    this.emitHud();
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
      const inFarm = this.zone === 'farm';
      const inSmithy = this.zone === 'smithy';
      const inTraining = this.zone === 'training';
      const inCustom = this.zone === 'custom';
      const isSafe = this.isZoneSafeForCombat();
      const customProps = this.getCustomPropsForZone(this.zone);
      const customNpcs = this.customNpcsByZone[this.zone] ?? [];
      renderFirstPersonScene(ctx, {
        zone: this.zone,
        gateOpen: inFarm
          ? this.farmGateOpen
          : inSmithy
            ? this.smithyGateOpen
            : inTraining
              ? this.trainingGateOpen
              : this.gateOpen,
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
        playerAppearance: this.playerAppearance,
        playerGender: this.playerGender,
        playerName: this.playerName,
        equippedGear: this.equippedGear,
        graveProps: inCitadel
          ? customProps
          : inFarm
            ? [...FARM_PROPS, ...customProps]
            : inSmithy
              ? [...SMITHY_PROPS, ...customProps]
              : inTraining
                ? [...TRAINING_PROPS, ...customProps]
                : inCustom
                  ? customProps
                  : [...this.getCurrentGraveProps(), ...customProps],
        customPropItems: this.customPropsByZone[this.zone],
        dynamicTiles: this.customTilesByZone[this.zone],
        customCellSize: this.zone === 'custom' ? this.customCellSize : EDITOR_CELL_SIZE,
        boneAuraActive: !isSafe && this.boneAuraActiveTimer > 0,
        pillars: inCitadel
          ? [...CITADEL_PROPS.filter((p) => p.id !== 501), ...customProps].map((g) => ({
              x: g.x,
              y: g.y,
              radius: g.radius,
            }))
          : inFarm
            ? [...FARM_PROPS, ...customProps].map((g) => ({ x: g.x, y: g.y, radius: g.radius }))
            : inSmithy
              ? [...SMITHY_PROPS, ...customProps].map((g) => ({ x: g.x, y: g.y, radius: g.radius }))
              : inTraining
                ? [...TRAINING_PROPS, ...customProps].map((g) => ({
                    x: g.x,
                    y: g.y,
                    radius: g.radius,
                  }))
                : inCustom
                  ? customProps.map((g) => ({ x: g.x, y: g.y, radius: g.radius }))
                  : [...this.getCurrentGraveProps(), ...customProps].map((g) => ({
                      x: g.x,
                      y: g.y,
                      radius: g.radius,
                    })),
        braziers: [],
        monsters: isSafe ? [] : this.monsters,
        npcs: inCitadel
          ? [...this.citadelResidents, this.farmGatekeeper, this.smithyGatekeeper, ...customNpcs]
          : inFarm || inTraining
            ? customNpcs
            : inSmithy
              ? [...this.smithyWorkers, ...customNpcs]
              : inCustom
                ? customNpcs
                : [...this.gateGuards, ...customNpcs],
        bossTelegraphs: isSafe ? [] : this.bossTelegraphs,
        corpses: isSafe ? [] : this.corpses,
        clones: isSafe ? [] : this.clones,
        minions: this.minions,
        drops: isSafe ? [] : this.drops,
        slashes: this.slashes,
        projectiles: this.projectiles,
        areas: this.areas,
        decals: isSafe ? [] : this.decals,
        particles: this.particles,
        texts: this.texts,
        skillDragTarget: this.skillDragTarget,
        getMonsterSprite: (m, isAttackPose) => this.getMonsterSprite(m, isAttackPose),
        getHeroSprite: (pose) => this.getHeroImage(pose),
      });
      return;
    }

    const dpr = this.getRenderDpr();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.save();

    ctx.fillStyle = '#0e1318';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const rawActiveZoom = this.zoom * (1 + this.zoomPunch) * this.dropZoomFactor;
    const activeZoom = this.editorActive
      ? rawActiveZoom
      : Math.max(this.minZoom, rawActiveZoom);
    const halfW = this.viewW / (2 * activeZoom);
    const halfH = this.viewH / (2 * activeZoom);
    const worldW = this.getWorldW();
    const worldH = this.getWorldH();
    let renderCamX = this.camX;
    let renderCamY = this.camY;
    if (!this.editorActive && this.dropCamBlend > 0.001) {
      renderCamX = this.camX + (this.dropCamTargetX - this.camX) * this.dropCamBlend;
      renderCamY = this.camY + (this.dropCamTargetY - this.camY) * this.dropCamBlend;
    }
    if (!this.editorActive) {
      renderCamX =
        worldW <= halfW * 2
          ? worldW * 0.5
          : Math.max(halfW, Math.min(worldW - halfW, renderCamX));
      renderCamY =
        worldH <= halfH * 2
          ? worldH * 0.5
          : Math.max(halfH, Math.min(worldH - halfH, renderCamY));
    }

    const dropShakeAmp =
      this.dropShakeTimer > 0 && this.dropShakeDuration > 0
        ? this.dropShakeMag * Math.pow(this.dropShakeTimer / this.dropShakeDuration, 0.72)
        : 0;
    const totalShake = Math.max(this.shakeMag, dropShakeAmp);
    const sx = (Math.random() - 0.5) * totalShake * 2;
    const sy = (Math.random() - 0.5) * totalShake * 2;
    ctx.translate(this.viewW / 2 + sx, this.viewH / 2 + sy);
    ctx.scale(activeZoom, activeZoom);
    ctx.translate(-renderCamX, -renderCamY);

    const viewLeft = renderCamX - halfW;
    const viewTop = renderCamY - halfH;
    const viewRight = renderCamX + halfW;
    const viewBottom = renderCamY + halfH;
    this.cullLeft = viewLeft;
    this.cullTop = viewTop;
    this.cullRight = viewRight;
    this.cullBottom = viewBottom;

    const isUnconqueredGrave = this.zone === 'graveyard' && !this.conqueredMaps.graveyard;
    const gravePropsForFog = isUnconqueredGrave ? this.getCurrentGraveProps() : [];
    if (isUnconqueredGrave && this.fogFadeAlpha > 0.01) {
      this.fogOfWar.updateVisibility(this.player.x, this.player.y, FOG_VISION_RADIUS, gravePropsForFog);
    }
    const hideBehindFog = (wx: number, wy: number, slack = 22) =>
      isUnconqueredGrave &&
      this.fogFadeAlpha > 0.25 &&
      !this.fogOfWar.isPointVisible(wx, wy, this.player.x, this.player.y, FOG_VISION_RADIUS, slack);

    if (this.zone === 'citadel') {
      drawCitadelFloor2D(ctx, CITADEL_W, CITADEL_H, this.elapsed);
      if (this.isInCullRect(24, TRAINING_GATE_CITADEL_Y, 200)) {
        drawWoodenCitadelGate(
          ctx,
          24,
          TRAINING_GATE_CITADEL_Y,
          'left',
          this.trainingGateOpen,
          this.elapsed,
          'Phòng Tập Luyện'
        );
      }
      if (this.isInCullRect(CITADEL_W - 24, CITADEL_GATE_Y, 200)) {
        drawWoodenCitadelGate(
          ctx,
          CITADEL_W - 24,
          CITADEL_GATE_Y,
          'right',
          this.gateOpen,
          this.elapsed,
          'Ra Nghĩa Trang'
        );
      }
      if (this.isInCullRect(FARM_GATE_CITADEL_X, FARM_GATE_CITADEL_Y, 200)) {
        drawRusticFarmGate2D(
          ctx,
          FARM_GATE_CITADEL_X,
          FARM_GATE_CITADEL_Y,
          this.farmGateOpen,
          this.elapsed,
          'Farm',
          -1
        );
      }
    } else if (this.zone === 'training') {
      drawTrainingFloor2D(ctx, TRAINING_W, TRAINING_H, this.elapsed);
      if (this.isInCullRect(TRAINING_EXIT_GATE_X, TRAINING_EXIT_GATE_Y, 200)) {
        drawWoodenCitadelGate(
          ctx,
          TRAINING_EXIT_GATE_X,
          TRAINING_EXIT_GATE_Y,
          'right',
          this.trainingGateOpen,
          this.elapsed,
          'Về Tòa Thành'
        );
      }
    } else if (this.zone === 'farm') {
      drawFarmFloor2D(
        ctx,
        viewLeft - 32,
        viewTop - 32,
        viewRight + 32,
        viewBottom + 32,
        this.elapsed
      );
      if (this.isInCullRect(FARM_EXIT_GATE_X, FARM_EXIT_GATE_Y, 200)) {
        drawRusticFarmGate2D(
          ctx,
          FARM_EXIT_GATE_X,
          FARM_EXIT_GATE_Y,
          this.farmGateOpen,
          this.elapsed,
          'Về Thành',
          1
        );
      }
    } else if (this.zone === 'smithy') {
      drawSmithyFloor2D(ctx, SMITHY_W, SMITHY_H, this.elapsed, this.smithyGateOpen);
    } else if (this.zone === 'custom') {
      drawBlankMapFloor2D(
        ctx,
        this.customWorldW,
        this.customWorldH,
        viewLeft - 32,
        viewTop - 32,
        viewRight + 32,
        viewBottom + 32,
        this.customCellSize,
        this.customTilesByZone.custom,
        this.elapsed
      );
      if (this.isCombatZoneActive()) {
        this.drawGroundDecals(ctx);
        this.drawAreaGroundIndicators(ctx);
        this.drawBossTelegraphs(ctx);
        this.drawCorpses(ctx);
      }
    } else {
      drawGraveyardFloor2D(
        ctx,
        GRAVEYARD_W,
        GRAVEYARD_H,
        this.tiles,
        this.elapsed,
        viewLeft - 32,
        viewTop - 32,
        viewRight + 32,
        viewBottom + 32
      );
      if (this.isInCullRect(24, GRAVEYARD_GATE_Y, 180)) {
        drawWoodenCitadelGate(
          ctx,
          24,
          GRAVEYARD_GATE_Y,
          'left',
          this.gateOpen,
          this.elapsed,
          'Cổng Tòa Thành'
        );
      }
      if (this.isInCullRect(2420, 290, 240) && !hideBehindFog(2420, 290, 80)) {
        drawBossTombLandmark(
          ctx,
          this.elapsed,
          this.monsters.some((m) => m.alive && m.tier === 'sub_boss'),
          this.subBossCountdown,
          this.monsters.some((m) => m.alive && m.tier === 'boss'),
          this.bossCountdown,
          isUnconqueredGrave
            ? {
                subBossDefeated: this.graveyardQuest.subBossDefeated,
                bossDefeated: this.graveyardQuest.bossDefeated,
              }
            : undefined
        );
      }
      this.drawGroundDecals(ctx);
      this.drawAreaGroundIndicators(ctx);
      this.drawBossTelegraphs(ctx);
      this.drawCorpses(ctx);
    }
    if (this.zone !== 'custom') {
      const overlayTiles = this.customTilesByZone[this.zone];
      if (overlayTiles && overlayTiles.length > 0) {
        const cs = EDITOR_CELL_SIZE;
        for (const tile of overlayTiles) {
          const tx = tile.c * cs;
          const ty = tile.r * cs;
          const tw = (tile.w ?? 1) * cs;
          const th = (tile.h ?? 1) * cs;
          if (tx + tw < viewLeft - 32 || tx > viewRight + 32 || ty + th < viewTop - 32 || ty > viewBottom + 32) {
            continue;
          }
          drawDynamicTile2D(ctx, tile, cs, this.elapsed);
        }
      }
    }
    if (this.zone !== 'graveyard' && this.zone !== 'custom' && this.isCombatZoneActive()) {
      this.drawGroundDecals(ctx);
      this.drawAreaGroundIndicators(ctx);
      this.drawBossTelegraphs(ctx);
      this.drawCorpses(ctx);
    }
    for (const pt of this.customPortalsByZone[this.zone] ?? []) {
      if (!this.isInCullRect(pt.x, pt.y, 120)) continue;
      drawCustomPortal2D(ctx, pt.x, pt.y, pt.to, this.elapsed, pt.label);
    }
    if (this.zone === 'citadel' && this.autoCitadelPortals.length > 0) {
      for (const pt of this.autoCitadelPortals) {
        if (!this.isInCullRect(pt.x, pt.y, 140)) continue;
        drawCustomPortal2D(ctx, pt.x, pt.y, 'custom', this.elapsed, pt.name);
      }
    }
    if (this.editorActive) {
      drawEditorGridOverlay2D(
        ctx,
        this.getWorldW(),
        this.getWorldH(),
        viewLeft - 16,
        viewTop - 16,
        viewRight + 16,
        viewBottom + 16,
        this.customMapsByZone[this.zone],
        this.editorHoverCell,
        this.editorBrush,
        this.getActiveCellSize()
      );
    } else if (this.showCoordGrid) {
      const activeCs = this.getActiveCellSize();
      drawCoordGridOverlay2D(
        ctx,
        this.getWorldW(),
        this.getWorldH(),
        viewLeft - 16,
        viewTop - 16,
        viewRight + 16,
        viewBottom + 16,
        activeCs,
        {
          c: Math.max(0, Math.floor(this.player.x / activeCs)),
          r: Math.max(0, Math.floor(this.player.y / activeCs)),
        },
        this.zoom
      );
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
    if (this.isCombatZoneActive()) {
      this.drawDroppedOrbs(ctx);
    }

    const drawList: { y: number; draw: () => void }[] = [];
    if (this.zone === 'citadel') {
      if (this.isInCullRect(BLACKSMITH_X, BLACKSMITH_Y, Math.max(BLACKSMITH_HALF_W, BLACKSMITH_HALF_H) + 140)) {
        drawList.push({
          y: BLACKSMITH_Y + BLACKSMITH_HALF_H - 12,
          draw: () => drawBlacksmithShop2D(ctx, this.elapsed, this.nearBlacksmith),
        });
      }
      for (const prop of CITADEL_PROPS) {
        if (!this.isInCullRect(prop.x, prop.y, 160)) continue;
        drawList.push({ y: prop.y + 8, draw: () => drawCitadelProp2D(ctx, prop, this.elapsed) });
      }
      for (const res of this.citadelResidents) {
        if (!this.isInCullRect(res.x, res.y, 130)) continue;
        drawList.push({ y: res.y, draw: () => this.drawWorldNpc2D(ctx, res) });
      }
      if (this.isInCullRect(this.farmGatekeeper.x, this.farmGatekeeper.y, 130)) {
        drawList.push({
          y: this.farmGatekeeper.y,
          draw: () => this.drawWorldNpc2D(ctx, this.farmGatekeeper),
        });
      }
      if (this.isInCullRect(this.smithyGatekeeper.x, this.smithyGatekeeper.y, 130)) {
        drawList.push({
          y: this.smithyGatekeeper.y,
          draw: () => this.drawWorldNpc2D(ctx, this.smithyGatekeeper),
        });
      }
      for (const mn of this.minions) {
        if (!this.isInCullRect(mn.x, mn.y, 110)) continue;
        drawList.push({ y: mn.y, draw: () => this.drawSummonedMinion(ctx, mn) });
      }
      if (!this.hasAngelSwordOwned() && this.isInCullRect(ANGEL_SWORD_GROUND_X, ANGEL_SWORD_GROUND_Y, 180)) {
        drawList.push({
          y: ANGEL_SWORD_GROUND_Y,
          draw: () => this.drawGroundAngelSword(ctx),
        });
      }
    } else if (this.zone === 'farm') {
      for (const prop of FARM_PROPS) {
        if (!this.isInCullRect(prop.x, prop.y, 140)) continue;
        drawList.push({
          y: prop.y + 8,
          draw: () => drawGraveProp2D(ctx, prop, this.elapsed, 0),
        });
      }
      for (const mn of this.minions) {
        if (!this.isInCullRect(mn.x, mn.y, 110)) continue;
        drawList.push({ y: mn.y, draw: () => this.drawSummonedMinion(ctx, mn) });
      }
    } else if (this.zone === 'smithy') {
      for (const prop of SMITHY_PROPS) {
        if (!this.isInCullRect(prop.x, prop.y, 140)) continue;
        drawList.push({
          y: prop.y + 8,
          draw: () => drawGraveProp2D(ctx, prop, this.elapsed, 0),
        });
      }
      for (const wk of this.smithyWorkers) {
        if (!this.isInCullRect(wk.x, wk.y, 120)) continue;
        drawList.push({ y: wk.y, draw: () => this.drawWorldNpc2D(ctx, wk) });
      }
      for (const mn of this.minions) {
        if (!this.isInCullRect(mn.x, mn.y, 110)) continue;
        drawList.push({ y: mn.y, draw: () => this.drawSummonedMinion(ctx, mn) });
      }
    } else if (this.zone === 'training') {
      for (const prop of TRAINING_PROPS) {
        if (!this.isInCullRect(prop.x, prop.y, 140)) continue;
        drawList.push({
          y: prop.y + 8,
          draw: () => drawGraveProp2D(ctx, prop, this.elapsed, 0),
        });
      }
      if (this.isInCullRect(TRAINING_BOOKSHELF_X, TRAINING_BOOKSHELF_Y, 150)) {
        drawList.push({
          y: TRAINING_BOOKSHELF_Y + 6,
          draw: () =>
            drawBookshelf2D(
              ctx,
              TRAINING_BOOKSHELF_X,
              TRAINING_BOOKSHELF_Y,
              this.elapsed,
              this.nearBookshelf
            ),
        });
      }
      for (const c of this.clones) {
        if (!this.isInCullRect(c.x, c.y, 110)) continue;
        drawList.push({ y: c.y, draw: () => this.drawPlayerClone(ctx, c) });
      }
      for (const mn of this.minions) {
        if (!this.isInCullRect(mn.x, mn.y, 110)) continue;
        drawList.push({ y: mn.y, draw: () => this.drawSummonedMinion(ctx, mn) });
      }
    } else if (this.zone === 'custom') {
      for (const mn of this.minions) {
        if (!this.isInCullRect(mn.x, mn.y, 110)) continue;
        drawList.push({ y: mn.y, draw: () => this.drawSummonedMinion(ctx, mn) });
      }
    } else {
      const graveProps = isUnconqueredGrave ? gravePropsForFog : this.getCurrentGraveProps();
      for (const prop of graveProps) {
        if (!this.isInCullRect(prop.x, prop.y, 130)) continue;
        // Skip props in pitch-black unexplored space completely
        if (isUnconqueredGrave && this.fogFadeAlpha > 0.25 && !this.fogOfWar.isPointRevealed(prop.x, prop.y)) {
          continue;
        }
        const dp =
          this.cutscenePhase === 'construction'
            ? this.mazeDismantleProgress.get(prop.id) ?? 0
            : 0;
        if (dp >= 1) continue;
        drawList.push({
          y: prop.y + 8,
          draw: () => drawGraveProp2D(ctx, prop, this.elapsed, dp),
        });
      }
      for (const guard of this.gateGuards) {
        if (!this.isInCullRect(guard.x, guard.y, 110)) continue;
        drawList.push({ y: guard.y, draw: () => this.drawWorldNpc2D(ctx, guard) });
      }
      if (this.cutscenePhase !== 'none') {
        for (const npc of this.cutsceneNpcs) {
          if (!this.isInCullRect(npc.x, npc.y, 110)) continue;
          drawList.push({ y: npc.y, draw: () => this.drawWorldNpc2D(ctx, npc) });
        }
      }
      for (const c of this.clones) {
        if (!this.isInCullRect(c.x, c.y, 110)) continue;
        drawList.push({ y: c.y, draw: () => this.drawPlayerClone(ctx, c) });
      }
      for (const mn of this.minions) {
        if (!this.isInCullRect(mn.x, mn.y, 110)) continue;
        drawList.push({ y: mn.y, draw: () => this.drawSummonedMinion(ctx, mn) });
      }
    }

    // Custom Map Editor walls, trees, NPCs, and monsters (across any zone)
    for (const entry of this.customPropsByZone[this.zone] ?? []) {
      if (!this.isInCullRect(entry.prop.x, entry.prop.y, 140)) continue;
      drawList.push({
        y: entry.prop.y + 8,
        draw: () => drawCustomWallOrTree2D(ctx, entry.item, entry.prop.x, entry.prop.y, this.elapsed),
      });
    }
    for (const cNpc of this.customNpcsByZone[this.zone] ?? []) {
      if (!this.isInCullRect(cNpc.x, cNpc.y, 120)) continue;
      drawList.push({ y: cNpc.y, draw: () => this.drawWorldNpc2D(ctx, cNpc) });
    }
    if (this.isCombatZoneActive()) {
      for (const m of this.monsters) {
        if (!m.alive) continue;
        if (!this.isInCullRect(m.x, m.y, 140)) continue;
        if (!this.isMonsterCurrentlyVisible(m)) continue;
        drawList.push({ y: m.y, draw: () => this.drawMonster(ctx, m) });
      }
    }
    // Render connected friends & their summoned Ma Xương minions only in shared zones
    if (!isUnconqueredGrave) {
      for (const rp of this.remotePlayers.values()) {
        if (rp.zone !== this.zone) continue;
        for (const rmn of rp.minions) {
          if (!this.isInCullRect(rmn.x, rmn.y, 120)) continue;
          drawList.push({
            y: rmn.y,
            draw: () => this.drawRemoteMinion(ctx, rmn, rp.name),
          });
        }
        if (this.isInCullRect(rp.rx, rp.ry, 150)) {
          drawList.push({ y: rp.ry, draw: () => this.drawRemotePlayer(ctx, rp) });
        }
      }
    }
    for (const st of this.modularStructures) {
      if (!this.isInCullRect(st.x, st.y, 120)) continue;
      drawList.push({ y: st.y, draw: () => this.drawModularStructure(ctx, st) });
    }
    drawList.push({ y: this.player.y, draw: () => this.drawPlayer(ctx) });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    const customActiveNpcs = this.customNpcsByZone[this.zone] ?? [];
    const activeNpcs =
      this.cutscenePhase !== 'none'
        ? this.cutsceneNpcs
        : this.zone === 'citadel'
          ? [...this.citadelResidents, this.farmGatekeeper, this.smithyGatekeeper, ...customActiveNpcs]
          : this.zone === 'farm' || this.zone === 'custom' || this.zone === 'training'
            ? customActiveNpcs
            : this.zone === 'smithy'
              ? [...this.smithyWorkers, ...customActiveNpcs]
              : [...this.gateGuards, ...customActiveNpcs];
    for (const npc of activeNpcs) {
      if (npc.dialogueShowTimer > 0 && npc.dialogues.length > 0) {
        if (!this.isInCullRect(npc.x, npc.y, 220)) continue;
        const line = npc.dialogues[npc.dialogueIndex % npc.dialogues.length];
        const alpha = Math.min(1, npc.dialogueShowTimer * 1.8);
        const bubbleY = npc.customAppearance
          ? Math.round(
              (npc.customAppearance.bodyBuild === 'child' ? 74 : npc.customAppearance.bodyBuild === 'slim' ? 92 : 88) *
                (npc.scale ?? 1) +
                (npc.customAppearance.accessory === 'hat' ||
                npc.customAppearance.accessory === 'conical_hat' ||
                npc.customAppearance.accessory === 'crown' ||
                npc.customAppearance.hatStyle === 'merchant_cap' ||
                npc.customAppearance.hatStyle === 'hat' ||
                npc.customAppearance.hatStyle === 'conical_hat' ||
                npc.customAppearance.hatStyle === 'crown' ||
                npc.customAppearance.accessories?.some((a) => a === 'hat' || a === 'conical_hat' || a === 'crown')
                  ? 14
                  : 0)
            )
          : npc.kind === 'gate_guard'
            ? 94
            : npc.kind === 'patrol_soldier'
              ? 94
              : npc.archetype === 'child'
                ? 68
                : 82;
        drawNpcSpeechBubble(ctx, npc.x, npc.y - bubbleY, line, alpha, 1);
      }
    }

    // Overhead world chat bubbles for self & friends
    if (this.localChatTimer > 0 && this.localChatText && this.isInCullRect(this.player.x, this.player.y - 118, 220)) {
      drawNpcSpeechBubble(
        ctx,
        this.player.x,
        this.player.y - 118,
        this.localChatText,
        Math.min(1, this.localChatTimer * 1.6),
        1
      );
    }
    for (const rp of this.remotePlayers.values()) {
      if (isUnconqueredGrave) continue;
      if (rp.zone !== this.zone || !rp.chatText || !rp.chatExpiresAt) continue;
      if (!this.isInCullRect(rp.rx, rp.ry - 118, 220)) continue;
      const remain = (rp.chatExpiresAt - Date.now()) / 1000;
      if (remain > 0) {
        drawNpcSpeechBubble(
          ctx,
          rp.rx,
          rp.ry - 118,
          rp.chatText,
          Math.min(1, remain * 1.6),
          1
        );
      }
    }

    if (this.isCombatZoneActive()) {
      this.drawSlashes(ctx);
      this.drawProjectiles(ctx);
      this.drawAreaBursts(ctx);
    }
    this.drawParticles(ctx);
    this.vfxPool.render(ctx, this.elapsed);
    this.drawGiantDragonSweeps(ctx);
    this.drawFloatingTexts(ctx);

    if (this.zone === 'graveyard') {
      ctx.save();
      for (const e of this.embers) {
        if (!this.isInCullRect(e.x, e.y, 24)) continue;
        if (hideBehindFog(e.x, e.y, 12)) continue;
        ctx.globalAlpha = 0.28 + 0.3 * Math.sin(this.elapsed * 2.5 + e.phase);
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // 2-Layer Fog of War (black unexplored, dimmed explored, wall-blocked 300px vision)
      if (isUnconqueredGrave || this.fogFadeAlpha > 0.01) {
        this.fogOfWar.render(
          ctx,
          this.player.x,
          this.player.y,
          FOG_VISION_RADIUS,
          this.fogFadeAlpha,
          gravePropsForFog,
          viewLeft - 24,
          viewTop - 24,
          this.viewW / activeZoom + 48,
          this.viewH / activeZoom + 48
        );
      }
    }

    // Cave bat flocks + moody cavern lighting veil inside Thợ Rèn
    if (this.zone === 'smithy') {
      drawSmithyBats2D(ctx, SMITHY_W, SMITHY_H, this.elapsed);
      drawSmithyLighting2D(ctx, SMITHY_W, SMITHY_H, this.player.x, this.player.y, this.elapsed);
    }

    // Massive heavenly light beams (10s Angel Sword beam, teleport arrival/departure)
    if (this.angelSkyBeams.length > 0) {
      this.drawAngelSkyBeams(ctx);
    }

    // Persistent vertical loot light pillars (remain until player picks up item)
    if (this.isCombatZoneActive() && this.drops.length > 0) {
      for (const d of this.drops) {
        if (!d.pillarActive || !d.pillarColor) continue;
        if (!this.isInCullRect(d.x, d.y, 200)) continue;
        const burst = d.pillarBurstTimer ? Math.min(1, d.pillarBurstTimer / 2.4) : 0;
        drawGroundLootLightPillar(ctx, d.x, d.y, d.pillarColor, this.elapsed, d.id, burst);
      }
    }

    // Dragon energy convergence streams spawned by Drop VFX descriptions
    if (this.dropConvergeEffects.length > 0) {
      drawDropConvergeDragons(
        ctx,
        this.dropConvergeEffects,
        viewLeft,
        viewTop,
        viewRight,
        viewBottom,
        this.elapsed,
        this.player.x,
        this.player.y
      );
    }

    ctx.restore();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // Screen flash glow on massive skills & Drop VFX impacts
    if (this.screenFlash > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.88, this.screenFlash * (this.screenFlash > 0.55 ? 0.68 : 0.45));
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }

    // Subtle ink-wash vignette framing the zoomed-out Drop VFX ritual
    if (this.dropVignetteIntensity > 0.01) {
      drawDropCinematicVignette(ctx, this.viewW, this.viewH, this.dropVignetteIntensity);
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
    vig.addColorStop(
      1,
      this.zone === 'citadel'
        ? 'rgba(20,12,6,0.32)'
        : this.zone === 'farm'
          ? 'rgba(14, 24, 14, 0.18)'
          : this.zone === 'smithy'
            ? 'rgba(6, 5, 10, 0.45)'
            : this.zone === 'training'
              ? 'rgba(26, 18, 8, 0.22)'
              : 'rgba(10,14,20,0.42)'
    );
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Smooth fade transition between Graveyard and Citadel
    if (this.transitionAlpha > 0.005) {
      ctx.fillStyle = `rgba(8, 10, 14, ${Math.min(1, this.transitionAlpha)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }


  private drawGiantDragonSweeps(ctx: CanvasRenderingContext2D) {
    if (this.giantDragonSweeps.length === 0) return;
    for (const g of this.giantDragonSweeps) {
      const tNorm = Math.max(0, Math.min(1, g.traveled / Math.max(1, g.maxDist)));
      const fadeIn = Math.min(1, tNorm * 7 + 0.25);
      const fadeOut = Math.min(1, (1 - tNorm) * 4.5);
      const alpha = fadeIn * fadeOut;
      const scale = Math.max(1.85, Math.min(2.75, g.halfWidth / 120));
      drawSegmentedFireDragon2D(
        ctx,
        g.x,
        g.y,
        g.angle,
        scale,
        this.elapsed,
        alpha,
        g.phase,
        18,
        0.95,
        0.72
      );
    }
  }

  private drawSpeedTrails(ctx: CanvasRenderingContext2D) {
    if (this.speedTrails.length === 0) return;
    for (const tr of this.speedTrails) {
      const alpha = Math.min(1, (tr.life / tr.maxLife) * 1.6);
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      ctx.globalAlpha = alpha * 0.48;
      const grad = ctx.createLinearGradient(0, 0, tr.length, 0);
      grad.addColorStop(0, 'rgba(250, 204, 21, 0.0)');
      grad.addColorStop(0.15, 'rgba(250, 204, 21, 0.55)');
      grad.addColorStop(0.85, 'rgba(245, 158, 11, 0.45)');
      grad.addColorStop(1, 'rgba(250, 204, 21, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, -tr.halfWidth, tr.length, tr.halfWidth * 2);

      // Subtle glowing golden borders & flowing speed chevrons
      ctx.globalAlpha = alpha * 0.65;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -tr.halfWidth);
      ctx.lineTo(tr.length, -tr.halfWidth);
      ctx.moveTo(0, tr.halfWidth);
      ctx.lineTo(tr.length, tr.halfWidth);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
      ctx.lineWidth = 3;
      const stride = 120;
      const flow = (this.elapsed * 240) % stride;
      for (let x = flow; x < tr.length - 40; x += stride) {
        ctx.beginPath();
        ctx.moveTo(x - 18, -tr.halfWidth * 0.45);
        ctx.lineTo(x + 12, 0);
        ctx.lineTo(x - 18, tr.halfWidth * 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawGroundDecals(ctx: CanvasRenderingContext2D) {
    this.drawSpeedTrails(ctx);
    const isUnconqueredGrave = this.zone === 'graveyard' && !this.conqueredMaps.graveyard;
    for (const d of this.decals) {
      if (!this.isInCullRect(d.x, d.y, d.radius + 40)) continue;
      if (
        isUnconqueredGrave &&
        this.fogFadeAlpha > 0.25 &&
        !this.fogOfWar.isPointVisible(d.x, d.y, this.player.x, this.player.y, FOG_VISION_RADIUS, d.radius * 0.5)
      ) {
        continue;
      }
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
      const afterSprite = getPlayerSvgCanvasSprite(
        this.playerAppearance,
        this.playerGender,
        img.pose === 'run',
        p.walkPhase,
        this.equippedGear,
        this.playerName
      );
      ctx.save();
      ctx.translate(img.x, img.y + 4);
      ctx.scale(img.facing * img.scaleX, img.scaleY);
      ctx.globalAlpha = img.alpha * 0.48;
      if (afterSprite && afterSprite.ready) {
        const drawW = 94;
        const drawH = drawW * 1.28;
        ctx.drawImage(afterSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
      } else {
        ctx.translate(0, -4);
        ctx.rotate(img.tilt);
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
          gender: this.playerGender,
          appearance: this.playerAppearance,
        });
      }
      ctx.restore();
    }

    // Ground shadow scales down softly when leaping or flying
    const totalLift = this.heroJumpZ + this.heroFlightZ;
    const shadowScale = Math.max(0.45, 1 - totalLift / 160);
    ctx.fillStyle = 'rgba(10, 12, 18, 0.5)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 22 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.activeBuffs.length > 0) {
      drawPlayerBuffAura(ctx, p.x, p.y, this.activeBuffs, this.elapsed);
    }

    if (this.heroFlightZ > 2) {
      if (this.heroDragonRideActive) {
        // Render the original multi-segment fire dragon undulating right beneath the hero's feet
        const fadeIn = Math.min(1, Math.max(0.25, (this.heroFlightDuration - this.heroFlightTimer) * 4.5 + 0.25));
        const fadeOut = Math.min(1, Math.max(0, this.heroFlightTimer * 2.5));
        const rideAlpha = fadeIn * fadeOut;
        const headOffsetX = Math.cos(this.heroDragonRideAngle) * 52;
        const headOffsetY = Math.sin(this.heroDragonRideAngle) * 32;
        const hoverBob = Math.sin(this.elapsed * 7.5) * 4;
        drawSegmentedFireDragon2D(
          ctx,
          p.x + headOffsetX,
          p.y - this.heroFlightZ + 14 + headOffsetY + hoverBob,
          this.heroDragonRideAngle,
          0.96,
          this.elapsed,
          rideAlpha,
          this.heroDragonRidePhase,
          18,
          0.94,
          0.92
        );
      } else {
        drawFlightDashAura(
          ctx,
          p.x,
          p.y,
          this.heroFlightZ,
          this.elapsed,
          this.heroFlightColor || '#38bdf8',
          this.heroFlightGlow || '#bae6fd'
        );
      }
    }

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

    // Continuous radiant golden-sky aura while wielding Thánh Kiếm Thiên Thần
    if (this.isAngelSwordEquipped()) {
      const pulse = 0.8 + 0.2 * Math.sin(this.elapsed * 4.2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Soft divine radial glow behind hero
      const bodyGlow = ctx.createRadialGradient(p.x, p.y - 26, 6, p.x, p.y - 26, 56 * pulse);
      bodyGlow.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
      bodyGlow.addColorStop(0.5, 'rgba(254, 240, 138, 0.16)');
      bodyGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = bodyGlow;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 26, 56 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rotating sacred ground ring
      ctx.translate(p.x, p.y + 3);
      ctx.scale(1, 0.42);
      ctx.rotate(this.elapsed * 1.4);
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.58 * pulse})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.55 * pulse})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const speed = Math.hypot(p.vx, p.vy);
    const moving = speed > 10;
    const strideSin = Math.abs(Math.sin(p.walkPhase));
    const moveBobY = moving ? -strideSin * 5.8 : Math.sin(this.elapsed * 3.2) * 1.5;
    const bobY = moveBobY - totalLift;
    const moveSquashX = moving ? 1 + (0.5 - strideSin) * 0.1 : 1;
    const moveSquashY = moving
      ? 1 - (0.5 - strideSin) * 0.1
      : 1 + Math.sin(this.elapsed * 3.2) * 0.022;

    const activeWeapon = this.getActiveMainWeapon();
    const heroSprite = getPlayerSvgCanvasSprite(
      this.playerAppearance,
      this.playerGender,
      moving,
      p.walkPhase,
      this.equippedGear,
      this.playerName,
      Boolean(activeWeapon)
    );

    ctx.save();
    if (this.playerHiddenInShelter) {
      ctx.globalAlpha = 0.42;
    } else if (p.invulnTimer > 0 && Math.floor(this.elapsed * 20) % 2 === 0 && p.dashTimer <= 0) {
      ctx.globalAlpha = 0.65;
    }

    if (heroSprite && heroSprite.ready) {
      const drawW = 94;
      const drawH = drawW * 1.28;
      ctx.translate(p.x, p.y + 4 + bobY);
      if (Math.abs(this.heroShear) > 0.001) {
        ctx.transform(1, 0, this.heroShear * 0.25, 1, 0, 0);
      }
      ctx.scale(p.facing * moveSquashX * p.squashX, moveSquashY * p.squashY);
      if (moving) {
        ctx.rotate(0.075);
      } else if (Math.abs(p.tilt) > 0.005) {
        ctx.rotate(p.tilt * 0.45);
      }
      ctx.drawImage(heroSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
      if (p.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.45, p.hitFlash * 2.5);
        ctx.drawImage(heroSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
        ctx.restore();
      }

      // Live animated weapon in hand (supports 140-degree sword swing & golden slash trail)
      if (activeWeapon) {
        const bodyShape = this.playerAppearance?.bodyShape ?? 'balanced';
        const shoulderMap: Record<string, number> = {
          slim: 13.5,
          balanced: 16.5,
          muscular: 22.5,
          potbelly: 16,
          heavy: 21.5,
        };
        const armMap: Record<string, number> = {
          slim: 6,
          balanced: 7.2,
          muscular: 9.2,
          potbelly: 7.2,
          heavy: 9.8,
        };
        const shoulderW = shoulderMap[bodyShape] ?? 16.5;
        const armW = armMap[bodyShape] ?? 7.2;
        const widthScale = bodyShape === 'heavy' ? 1.04 : bodyShape === 'slim' ? 0.95 : 1;
        const heightScale = Math.max(
          0.75,
          Math.min(1.25, (this.playerAppearance?.heightPercent ?? 100) / 100)
        );
        const svgHx = 50 + (shoulderW + armW * 0.16 + 3) * widthScale;
        const svgHy = 116 - (116 - 95.5) * heightScale + (moving ? strideSin * 1.4 : 0);
        const handLx = (svgHx - 50) * 0.94;
        const handLy = (svgHy - 116) * 0.94;

        const isBow = activeWeapon.weaponKind === 'bow' || activeWeapon.visualId === 'bone_bow';
        const restRot = isBow
          ? 0.06
          : 0.38 + (moving ? -Math.sin(p.walkPhase) * 0.14 : Math.sin(this.elapsed * 3.2) * 0.04);
        let weaponRot = restRot;
        let swingProg = -1;
        const swingDur = Math.max(0.08, this.swordSwingDuration);
        if (this.swordSwingTimer > 0 && !isBow) {
          swingProg = 1 - Math.max(0, Math.min(1, this.swordSwingTimer / swingDur));
          const startAng = this.swordSwingDir >= 0 ? -0.74 : 1.68;
          const endAng = this.swordSwingDir >= 0 ? 1.76 : -0.76; // 143 deg wide slash arc
          if (swingProg < 0.15) {
            const k = swingProg / 0.15;
            weaponRot = restRot + (startAng - restRot) * (1 - (1 - k) * (1 - k));
          } else if (swingProg < 0.6) {
            const k = (swingProg - 0.15) / 0.45;
            const easeOut = 1 - Math.pow(1 - k, 3);
            weaponRot = startAng + (endAng - startAng) * easeOut;
          } else {
            const k = (swingProg - 0.6) / 0.4;
            const smooth = k * k * (3 - 2 * k);
            weaponRot = endAng + (restRot - endAng) * smooth;
          }
        } else if (this.swordSwingTimer > 0 && isBow) {
          const bowProg = 1 - Math.max(0, Math.min(1, this.swordSwingTimer / swingDur));
          weaponRot = restRot - Math.sin(bowProg * Math.PI) * 0.18;
        }

        // Dynamic local golden blade motion-blur arc attached to the swinging sword
        if (!isBow && swingProg >= 0.12 && swingProg <= 0.72) {
          const arcAlpha = swingProg < 0.55 ? 0.9 : Math.max(0, 1 - (swingProg - 0.55) / 0.17);
          const arcR = activeWeapon.visualId === ANGEL_SWORD_VISUAL_ID ? 98 : 54;
          const baseStart = this.swordSwingDir >= 0 ? -0.74 : 1.68;
          // Draw in sword-tip coordinates (angle 0 in drawWeaponInHand is -PI/2 in canvas arc space)
          const tipHead = weaponRot - Math.PI / 2;
          const tipTail = baseStart - Math.PI / 2;
          const a0 = Math.min(tipHead, tipTail);
          const a1 = Math.max(tipHead, tipTail);
          ctx.save();
          ctx.translate(handLx, handLy);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = arcAlpha * 0.85;
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = activeWeapon.visualId === ANGEL_SWORD_VISUAL_ID ? 22 : 13;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, arcR, a0, a1);
          ctx.stroke();

          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = activeWeapon.visualId === ANGEL_SWORD_VISUAL_ID ? 11 : 7;
          ctx.beginPath();
          ctx.arc(0, 0, arcR + 4, a0, a1);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, arcR + 7, a0, a1);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(handLx, handLy);
        ctx.rotate(weaponRot);
        drawWeaponInHand(ctx, activeWeapon, false, this.elapsed);
        ctx.restore();
      }
    } else {
      ctx.translate(p.x, p.y + bobY);
      ctx.rotate(p.tilt);
      ctx.transform(1, 0, this.heroShear * 0.45, 1, 0, 0);
      ctx.scale(p.facing * moveSquashX * p.squashX * 1.06, moveSquashY * p.squashY * 1.06);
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
        gender: this.playerGender,
        appearance: this.playerAppearance,
      });
    }

    ctx.restore();

    // Compact overhead nameplate + HP bar above main character
    const hStats = this.getEffectiveStats();
    const hpRatio = Math.max(0, Math.min(1, hStats.hp / Math.max(1, hStats.maxHp)));
    const bw = 48;
    const bh = 5;
    const bx = p.x - bw / 2;
    const by = p.y + bobY - 104;
    ctx.save();
    ctx.font = '700 11px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const selfLabel = `${this.playerName} · Lv.${p.level}`;
    ctx.strokeStyle = 'rgba(10, 14, 20, 0.92)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(selfLabel, p.x, by - 6);
    ctx.fillStyle = this.playerGender === 'female' ? '#fbcfe8' : '#e2e8f0';
    ctx.fillText(selfLabel, p.x, by - 6);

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

  private drawRemotePlayer(ctx: CanvasRenderingContext2D, rp: RemotePlayerState & { rx: number; ry: number }) {
    const speed = Math.hypot(rp.vx, rp.vy);
    const bobY = speed > 26 ? 0 : Math.sin(this.elapsed * 3.1 + rp.rx * 0.01) * 2;
    const equippedRec = this.compactToEquipRecord(rp.equipped);

    // Ground shadow
    ctx.fillStyle = 'rgba(10, 12, 18, 0.45)';
    ctx.beginPath();
    ctx.ellipse(rp.rx, rp.ry + 4, 21, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Casting sigil
    if ((rp.castTimer ?? 0) > 0) {
      ctx.save();
      ctx.translate(rp.rx, rp.ry + 3);
      ctx.scale(1, 0.44);
      ctx.rotate(this.elapsed * 4);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rp.castColor || '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const moving = speed > 6;
    const remoteSprite = getPlayerSvgCanvasSprite(
      rp.appearance,
      rp.gender,
      moving,
      rp.walkPhase,
      equippedRec,
      rp.name
    );

    ctx.save();
    if (remoteSprite && remoteSprite.ready) {
      const drawW = 94;
      const drawH = drawW * 1.28;
      ctx.translate(rp.rx, rp.ry + 4 + bobY);
      ctx.scale(rp.facing, 1);
      ctx.drawImage(remoteSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
    } else {
      ctx.translate(rp.rx, rp.ry + bobY);
      ctx.scale(rp.facing * 1.04, 1.04);
      drawLayeredHero({
        ctx,
        equipped: equippedRec,
        pose: rp.pose,
        walkPhase: rp.walkPhase,
        elapsed: this.elapsed,
        attackProg: rp.pose === 'strike' ? 0.55 : 0,
        activeAttackStep: 0,
        castTimer: rp.castTimer ?? 0,
        castColor: rp.castColor || '#38bdf8',
        gender: rp.gender,
        appearance: rp.appearance,
      });
    }
    ctx.restore();

    // Overhead nameplate & HP bar
    const hpRatio = Math.max(0, Math.min(1, rp.hp / Math.max(1, rp.maxHp)));
    const bw = 46;
    const bh = 5;
    const bx = rp.rx - bw / 2;
    const by = rp.ry + bobY - 104;
    ctx.save();
    ctx.textAlign = 'center';
    if (rp.isBusyPanel) {
      ctx.font = '600 9.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(10, 14, 20, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText('Đang mở bảng', rp.rx, by - 20);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Đang mở bảng', rp.rx, by - 20);
    }
    ctx.font = '700 11px "Be Vietnam Pro", system-ui, sans-serif';
    const label = `${rp.name} · Lv.${rp.level}`;
    ctx.strokeStyle = 'rgba(10, 14, 20, 0.92)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(label, rp.rx, by - 6);
    ctx.fillStyle = rp.gender === 'female' ? '#f9a8d4' : '#7dd3fc';
    ctx.fillText(label, rp.rx, by - 6);

    ctx.fillStyle = 'rgba(10, 14, 20, 0.82)';
    ctx.beginPath();
    ctx.roundRect(bx - 1, by - 1, bw + 2, bh + 2, 3);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    if (hpRatio > 0) {
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * hpRatio, bh, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawRemoteMinion(ctx: CanvasRenderingContext2D, mn: RemoteMinionState, ownerName: string) {
    if (this.zone === 'citadel' || this.zone === 'farm' || this.zone === 'smithy') {
      const wispColors =
        mn.tier === 'boss'
          ? { core: '#fef2f2', mid: '#ef4444', glow: 'rgba(239, 68, 68, 0.45)' }
          : mn.tier === 'sub_boss'
          ? { core: '#fefce8', mid: '#facc15', glow: 'rgba(250, 204, 21, 0.45)' }
          : mn.tier === 'elite'
          ? { core: '#f0f9ff', mid: '#38bdf8', glow: 'rgba(56, 189, 248, 0.45)' }
          : { core: '#ffffff', mid: '#cbd5e1', glow: 'rgba(226, 232, 240, 0.4)' };
      const floatY = -26 + Math.sin(this.elapsed * 4 + mn.id) * 5;
      const baseR = mn.tier === 'boss' ? 10 : mn.tier === 'sub_boss' ? 8.5 : 7;
      ctx.save();
      ctx.translate(mn.x, mn.y + floatY);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = wispColors.mid;
      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = wispColors.core;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const moving = Math.hypot(mn.vx, mn.vy) > 12;
    const bob = moving ? Math.abs(Math.sin(this.elapsed * 8 + mn.id)) * -3.5 : Math.sin(this.elapsed * 3.2 + mn.id) * 1.5;
    ctx.save();
    ctx.globalAlpha = 0.82;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(mn.x, mn.y + 3, 22 * mn.scale, 9 * mn.scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(mn.x, mn.y + bob);
    drawSkeleton2D({
      ctx,
      tier: mn.tier,
      facing: mn.facing,
      walkPhase: this.elapsed * 6 + mn.id,
      elapsed: this.elapsed,
      aiState: 'chase',
      attackAnimTimer: 0,
      hitFlash: 0,
      frozen: false,
      boneAuraActive: false,
      isMinion: true,
      scale: mn.scale * 1.08,
    });
    ctx.restore();

    ctx.font = '600 9.5px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = 'rgba(10,14,20,0.88)';
    ctx.lineWidth = 3;
    ctx.strokeText(`[${ownerName}]`, mn.x, mn.y - 54 * mn.scale);
    ctx.fillText(`[${ownerName}]`, mn.x, mn.y - 54 * mn.scale);
    ctx.restore();
  }

  private drawWorldNpc2D(ctx: CanvasRenderingContext2D, npc: WorldNpc) {
    const externalImgSrc = npc.customAppearance
      ? npc.customAppearance.imageBase64 ??
        npc.customAppearance.spriteUrl ??
        getDynamicVisualImageSrc(npc.customAppearance.visual)
      : undefined;

    if (externalImgSrc && npc.customAppearance) {
      const appRaw = npc.customAppearance;
      const customBuild = appRaw.bodyBuild;
      const shadowScale = npc.scale ?? 1.0;
      const shadowRx =
        (customBuild === 'fat'
          ? 27
          : customBuild === 'belly'
            ? 24
            : customBuild === 'chubby' || customBuild === 'athletic'
              ? 22
              : customBuild === 'slim'
                ? 16
                : customBuild === 'child'
                  ? 14
                  : 19) * shadowScale;
      const shadowRy =
        (customBuild === 'fat' || customBuild === 'belly' ? 10 : customBuild === 'child' ? 6 : 8) *
        shadowScale;
      ctx.fillStyle = 'rgba(10, 12, 18, 0.48)';
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 4, shadowRx, shadowRy, 0, 0, Math.PI * 2);
      ctx.fill();

      const s = npc.scale ?? 1.0;
      const breatheOffset = Math.sin(this.elapsed * 2.8 + npc.id) * 1.1;
      const drawn = drawDynamicSprite2D(
        ctx,
        externalImgSrc,
        npc.x,
        npc.y + 4 + breatheOffset,
        68 * s,
        92 * s,
        {
          removeBg: shouldRemoveBgForVisual(appRaw.visual),
          anchor: 'bottom',
          facing: npc.facing,
          shadow: false,
          glowColor: appRaw.visual?.glowColor,
        }
      );
      if (drawn) {
        const genderHint: CharacterGender = npc.customGender ?? appRaw.gender ?? 'male';
        const nameY = npc.y - Math.round(92 * s);
        ctx.save();
        ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
        ctx.lineWidth = 3;
        ctx.strokeText(npc.name, npc.x, nameY);
        ctx.fillStyle = genderHint === 'female' ? '#fbcfe8' : '#fde68a';
        ctx.fillText(npc.name, npc.x, nameY);
        ctx.restore();
        return;
      }
    }

    const moving = Math.hypot(npc.vx, npc.vy) > 6;
    const svgSprite = getNpcSvgCanvasSprite(npc, moving, npc.walkPhase);
    if (svgSprite && svgSprite.ready) {
      if (npc.kind === 'gate_guard') {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(npc.x, npc.y + 3, 25, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (npc.kind === 'patrol_soldier') {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(npc.x, npc.y + 3, 23, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (npc.kind === 'farm_gatekeeper') {
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(npc.x, npc.y + 3, 24, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (npc.kind === 'smithy_gatekeeper') {
        ctx.save();
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.48)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(npc.x, npc.y + 3, 26, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const isAttacking = npc.attackAnimTimer > 0;
      const bobY = moving
        ? 0
        : Math.sin(this.elapsed * 2.6 + npc.id) * 1.1;
      const tilt = isAttacking
        ? Math.sin(this.elapsed * 18) * 0.08
        : 0;
      const extraScale =
        npc.customAppearance?.scale && svgSprite.appearance.heightPercent > 0
          ? Math.max(0.85, Math.min(1.4, (npc.customAppearance.scale * 100) / svgSprite.appearance.heightPercent))
          : 1;
      const drawW = 94 * extraScale;
      const drawH = drawW * 1.28;

      ctx.save();
      try {
        ctx.translate(npc.x, npc.y + 4 + bobY);
        ctx.scale(npc.facing, 1);
        if (tilt !== 0) ctx.rotate(tilt);
        ctx.drawImage(svgSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
      } finally {
        ctx.restore();
      }

      const hScale =
        Math.max(0.75, Math.min(1.25, svgSprite.appearance.heightPercent / 100)) * extraScale;
      const hasHat = svgSprite.appearance.hatStyle !== 'none';
      const nameY = npc.y - Math.round(98 * hScale + (hasHat ? 12 : 0));
      ctx.save();
      ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
      ctx.lineWidth = 3;
      ctx.strokeText(npc.name, npc.x, nameY);
      ctx.fillStyle =
        svgSprite.appearance.genderAge === 'female'
          ? '#fbcfe8'
          : npc.kind === 'gate_guard'
            ? '#e2e8f0'
            : npc.kind === 'patrol_soldier'
              ? '#93c5fd'
              : npc.kind === 'smithy_gatekeeper'
                ? '#fed7aa'
                : '#fde68a';
      ctx.fillText(npc.name, npc.x, nameY);
      ctx.restore();
      return;
    }

    // Ground contact shadow (fallback while SVG sprite decodes)
    const customBuild = npc.customAppearance?.bodyBuild;
    const shadowScale = npc.customAppearance ? npc.scale ?? 1.0 : 1.0;
    const shadowRx = npc.customAppearance
      ? (customBuild === 'fat'
          ? 27
          : customBuild === 'belly'
            ? 24
            : customBuild === 'chubby' || customBuild === 'athletic'
              ? 22
              : customBuild === 'slim'
                ? 16
                : customBuild === 'child'
                  ? 14
                  : 19) * shadowScale
      : npc.kind === 'gate_guard' || npc.kind === 'patrol_soldier'
        ? 22
        : npc.archetype === 'child'
          ? 14
          : 18;
    const shadowRy = npc.customAppearance
      ? (customBuild === 'fat' || customBuild === 'belly' ? 10 : customBuild === 'child' ? 6 : 8) *
        shadowScale
      : npc.archetype === 'child'
        ? 6
        : 8;

    ctx.fillStyle = 'rgba(10, 12, 18, 0.48)';
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 4, shadowRx, shadowRy, 0, 0, Math.PI * 2);
    ctx.fill();

    if (npc.customAppearance) {
      const appRaw = npc.customAppearance;
      const gender: CharacterGender = npc.customGender ?? appRaw.gender ?? 'male';
      const baseApp = gender === 'female' ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE;
      const resolvedApp: CharacterAppearance = {
        hairStyle:
          appRaw.hairStyle && appRaw.hairStyle !== 'side_balding'
            ? appRaw.hairStyle
            : baseApp.hairStyle,
        hairColor: appRaw.hairColor ?? baseApp.hairColor,
        faceStyle:
          appRaw.faceStyle && appRaw.faceStyle !== 'wrinkles'
            ? appRaw.faceStyle
            : baseApp.faceStyle,
        outfitStyle: appRaw.outfitStyle ?? baseApp.outfitStyle,
        outfitColor: appRaw.outfitColor ?? baseApp.outfitColor,
      };
      const emptyGear: Record<EquipSlotKey, EquipmentItem | null> = {
        leftHand: null,
        rightHand: null,
        armor: null,
        helmet: null,
        cape: null,
        ring: null,
      };
      const s = (npc.scale ?? 1.0) * 0.88;
      const moving = Math.hypot(npc.vx, npc.vy) > 6;
      const breatheOffset = Math.sin(this.elapsed * 2.8 + npc.id) * 1.1;

      ctx.save();
      try {
        ctx.translate(npc.x, npc.y + breatheOffset);
        ctx.scale(npc.facing * s, s);
        drawCustomNpcPartsCanvasLayer(ctx, npc, 'back', breatheOffset);
        drawLayeredHero({
          ctx,
          equipped: emptyGear,
          pose: moving ? 'run' : 'idle',
          walkPhase: npc.walkPhase,
          elapsed: this.elapsed + (npc.id % 19) * 0.31,
          attackProg: 0,
          activeAttackStep: 0,
          castTimer: 0,
          castColor: '',
          gender,
          appearance: resolvedApp,
          npcHairStyle: appRaw.hairStyle,
          npcFaceStyle: appRaw.faceStyle,
          beardStyle: appRaw.beardStyle,
          hatStyle: appRaw.hatStyle,
          heldItem: appRaw.heldItem,
          bodyBuild: appRaw.bodyBuild,
          accessory: appRaw.accessory,
          accessories: appRaw.accessories,
          bald: appRaw.bald,
          skinColor: appRaw.skinColor,
          accentColor: appRaw.accentColor,
          isNpc: true,
          strictCustomAppearance: true,
        });
        drawCustomNpcPartsCanvasLayer(ctx, npc, 'front', breatheOffset);
      } finally {
        ctx.restore();
      }

      const hasTallHeadwear =
        appRaw.accessory === 'hat' ||
        appRaw.accessory === 'conical_hat' ||
        appRaw.accessory === 'crown' ||
        appRaw.hatStyle === 'merchant_cap' ||
        appRaw.hatStyle === 'hat' ||
        appRaw.hatStyle === 'conical_hat' ||
        appRaw.hatStyle === 'crown' ||
        Boolean(appRaw.accessories?.some((a) => a === 'hat' || a === 'conical_hat' || a === 'crown'));
      const buildTopY =
        customBuild === 'child'
          ? 78
          : customBuild === 'elder'
            ? 96
            : customBuild === 'slim'
              ? 104
              : 100;
      const nameY = npc.y - Math.round((buildTopY + (hasTallHeadwear ? 14 : 0)) * (npc.scale ?? 1.0));
      ctx.save();
      ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
      ctx.lineWidth = 3;
      ctx.strokeText(npc.name, npc.x, nameY);
      ctx.fillStyle = gender === 'female' ? '#fbcfe8' : '#fde68a';
      ctx.fillText(npc.name, npc.x, nameY);
      ctx.restore();
      return;
    }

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
      ctx.strokeText(npc.name, npc.x, npc.y - 106);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(npc.name, npc.x, npc.y - 106);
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
      ctx.strokeText(npc.name, npc.x, npc.y - 103);
      ctx.fillStyle = '#93c5fd';
      ctx.fillText(npc.name, npc.x, npc.y - 103);
      ctx.restore();
    } else if (npc.kind === 'farm_gatekeeper') {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 3, 24, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(npc.x, npc.y);
      drawFarmGatekeeperSprite(ctx, npc, this.elapsed, npc.scale ?? 1.08);
      ctx.restore();

      ctx.save();
      ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
      ctx.lineWidth = 3;
      const farmNameY = npc.y - Math.round(108 * (npc.scale ?? 1.08));
      ctx.strokeText(npc.name, npc.x, farmNameY);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(npc.name, npc.x, farmNameY);
      ctx.restore();
    } else if (npc.kind === 'smithy_gatekeeper') {
      ctx.save();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.48)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(npc.x, npc.y + 3, 26, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(npc.x, npc.y);
      drawSmithyGatekeeperSprite(ctx, npc, this.elapsed, npc.scale ?? 1.15);
      ctx.restore();

      ctx.save();
      ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
      ctx.lineWidth = 3;
      const smithyGateNameY = npc.y - Math.round(100 * (npc.scale ?? 1.15));
      ctx.strokeText(npc.name, npc.x, smithyGateNameY);
      ctx.fillStyle = '#fed7aa';
      ctx.fillText(npc.name, npc.x, smithyGateNameY);
      ctx.restore();
    } else if (npc.kind === 'smithy_worker') {
      ctx.save();
      ctx.translate(npc.x, npc.y);
      drawSmithyMinerSprite(ctx, npc, this.elapsed, npc.scale ?? 1.0);
      ctx.restore();

      ctx.save();
      ctx.font = '600 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 11, 16, 0.95)';
      ctx.lineWidth = 3;
      const workerNameY = npc.y - Math.round(98 * (npc.scale ?? 1.0));
      ctx.strokeText(npc.name, npc.x, workerNameY);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(npc.name, npc.x, workerNameY);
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
      const yOffset = npc.archetype === 'child' ? -80 : npc.archetype === 'elder' ? -94 : -98;
      ctx.strokeText(npc.name, npc.x, npc.y + yOffset);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(npc.name, npc.x, npc.y + yOffset);
      ctx.restore();
    }
  }

  private drawMonster(ctx: CanvasRenderingContext2D, m: MonsterState) {
    ctx.fillStyle = 'rgba(10, 12, 18, 0.48)';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 4, 22 * m.scale, 9 * m.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = m.tint;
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
    const bob = m.isTrainingDummy
      ? 0
      : moving
        ? Math.abs(Math.sin(m.walkPhase)) * -4.5
        : Math.sin(this.elapsed * 3 + m.id) * 1.5;

    if (m.isTrainingDummy) {
      ctx.save();
      ctx.translate(m.x, m.y);
      drawStrawDummy2D(ctx, m, this.elapsed, m.scale * 1.05);
      ctx.restore();
    } else {
      const drawnDynamic = m.visual
        ? drawDynamicMonster2D(
            ctx,
            m.visual,
            m.name,
            m.x,
            m.y,
            m.facing,
            m.scale,
            this.elapsed,
            m.walkPhase,
            m.hitFlash
          )
        : false;

      if (!drawnDynamic) {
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
          frozen: false,
          boneAuraActive: this.boneAuraActiveTimer > 0,
          scale: m.scale * 1.15,
        });
        ctx.restore();
      }
    }

    // Status logic runs silently underneath; no blocking shapes, icons, frost glazes,
    // glowing blobs, stars, or rings are rendered over the target silhouette.

    if (m.isTrainingDummy) {
      const barW = 112;
      const barH = 11;
      const barX = m.x - barW / 2;
      const barY = m.y - 110 * m.scale;

      // Immortal Health Bar (Gold-Emerald)
      ctx.fillStyle = 'rgba(12, 16, 24, 0.92)';
      ctx.beginPath();
      ctx.roundRect(barX - 1.5, barY - 1.5, barW + 3, barH + 3, 4);
      ctx.fill();

      const pct = Math.max(0.08, m.hp / Math.max(1, m.maxHp));
      const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      hpGrad.addColorStop(0, '#10b981');
      hpGrad.addColorStop(0.55, '#34d399');
      hpGrad.addColorStop(1, '#facc15');
      ctx.fillStyle = hpGrad;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW * pct, barH, 3);
      ctx.fill();

      ctx.font = '700 8.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#090d14';
      ctx.fillText('BẤT TỬ · ∞', m.x, barY + barH / 2 + 0.5);

      // Dummy Name
      ctx.textBaseline = 'alphabetic';
      ctx.font = '700 11px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.95)';
      ctx.lineWidth = 3;
      ctx.strokeText(m.name, m.x, barY - 6);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(m.name, m.x, barY - 6);

      // Active Status Chips row above name
      const badges: { text: string; bg: string; fg: string }[] = [];
      if (m.isStunned && (m.stunTimer ?? 0) > 0) {
        const lbl =
          m.stunKind === 'freeze'
            ? `Đóng băng ${(m.stunTimer ?? 0).toFixed(1)}s`
            : m.stunKind === 'bind'
              ? `Trói ${(m.stunTimer ?? 0).toFixed(1)}s`
              : `Choáng ${(m.stunTimer ?? 0).toFixed(1)}s`;
        badges.push({ text: lbl, bg: 'rgba(250, 204, 21, 0.24)', fg: '#fde047' });
      }
      if (m.slowTimer > 0) {
        badges.push({ text: `Chậm -50% ${m.slowTimer.toFixed(1)}s`, bg: 'rgba(56, 189, 248, 0.24)', fg: '#7dd3fc' });
      } else if (m.chilledTimer > 0) {
        badges.push({ text: `Lạnh -30% ${m.chilledTimer.toFixed(1)}s`, bg: 'rgba(34, 211, 238, 0.2)', fg: '#67e8f9' });
      }
      if ((m.burnTimer ?? 0) > 0) {
        badges.push({ text: `Thiêu đốt ${(m.burnTimer ?? 0).toFixed(1)}s`, bg: 'rgba(249, 115, 22, 0.24)', fg: '#fdba74' });
      }
      if ((m.poisonTimer ?? 0) > 0) {
        badges.push({ text: `Độc ${(m.poisonTimer ?? 0).toFixed(1)}s`, bg: 'rgba(74, 222, 128, 0.22)', fg: '#86efac' });
      }
      if ((m.bleedTimer ?? 0) > 0) {
        badges.push({ text: `Chảy máu ${(m.bleedTimer ?? 0).toFixed(1)}s`, bg: 'rgba(239, 68, 68, 0.24)', fg: '#fca5a5' });
      }
      if ((m.internalInjuryTimer ?? 0) > 0) {
        badges.push({ text: `Nội thương ${(m.internalInjuryTimer ?? 0).toFixed(1)}s`, bg: 'rgba(244, 63, 94, 0.24)', fg: '#fda4af' });
      }
      if ((m.silenceTimer ?? 0) > 0) {
        badges.push({ text: `Câm lặng ${(m.silenceTimer ?? 0).toFixed(1)}s`, bg: 'rgba(232, 121, 249, 0.24)', fg: '#f0abfc' });
      }
      if ((m.blindTimer ?? 0) > 0) {
        badges.push({ text: `Mù ${(m.blindTimer ?? 0).toFixed(1)}s`, bg: 'rgba(148, 163, 184, 0.24)', fg: '#cbd5e1' });
      }
      if ((m.armorBreakTimer ?? 0) > 0) {
        badges.push({ text: `Phá giáp ${(m.armorBreakTimer ?? 0).toFixed(1)}s`, bg: 'rgba(251, 146, 60, 0.24)', fg: '#fdba74' });
      }
      if (badges.length > 0) {
        ctx.font = '700 9px "Be Vietnam Pro", system-ui, sans-serif';
        const line = badges.map((b) => b.text).join(' · ');
        ctx.strokeStyle = 'rgba(9, 13, 20, 0.96)';
        ctx.lineWidth = 3;
        ctx.strokeText(line, m.x, barY - 21);
        ctx.fillStyle = badges[0].fg;
        ctx.fillText(line, m.x, barY - 21);
      }

      // Live Total DPS + Total Damage readout below feet
      const dpsVal = Math.round(m.dummyDps ?? 0).toLocaleString('vi-VN');
      const totVal = Math.round(m.dummyTotalDamage ?? 0).toLocaleString('vi-VN');
      const dpsText = `DPS: ${dpsVal} · Tổng: ${totVal}`;
      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      const tw = ctx.measureText(dpsText).width + 12;
      ctx.fillStyle = 'rgba(9, 13, 20, 0.84)';
      ctx.beginPath();
      ctx.roundRect(m.x - tw / 2, m.y + 15, tw, 17, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = (m.dummyDps ?? 0) > 0 ? '#fde047' : '#cbd5e1';
      ctx.fillText(dpsText, m.x, m.y + 27);
      return;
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

    // Compact text-only status line above normal/elite/boss monsters
    const statusLabels: string[] = [];
    if (m.isStunned && (m.stunTimer ?? 0) > 0) {
      statusLabels.push(
        m.stunKind === 'freeze' ? 'Đóng băng' : m.stunKind === 'bind' ? 'Trói' : 'Choáng'
      );
    }
    if (m.slowTimer > 0 || m.chilledTimer > 0) statusLabels.push('Làm chậm');
    if ((m.silenceTimer ?? 0) > 0) statusLabels.push('Câm lặng');
    if ((m.blindTimer ?? 0) > 0) statusLabels.push('Mù');
    if ((m.armorBreakTimer ?? 0) > 0) statusLabels.push('Phá giáp');
    if ((m.burnTimer ?? 0) > 0) statusLabels.push('Thiêu đốt');
    if ((m.poisonTimer ?? 0) > 0) statusLabels.push('Độc');
    if ((m.bleedTimer ?? 0) > 0) statusLabels.push('Chảy máu');
    if ((m.internalInjuryTimer ?? 0) > 0) statusLabels.push('Nội thương');
    if (statusLabels.length > 0) {
      const statusText = statusLabels.join(' · ');
      ctx.font = '700 9px "Be Vietnam Pro", system-ui, sans-serif';
      const ty = barY - (m.tier === 'boss' || m.tier === 'sub_boss' ? 23 : 18);
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.94)';
      ctx.lineWidth = 3;
      ctx.strokeText(statusText, m.x, ty);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(statusText, m.x, ty);
    }
  }

  private drawCorpses(ctx: CanvasRenderingContext2D) {
    const isUnconqueredGrave = this.zone === 'graveyard' && !this.conqueredMaps.graveyard;
    for (const c of this.corpses) {
      if (!this.isInCullRect(c.x, c.y, 110)) continue;
      // Keep fallen boss corpse visible during the 5s boss_quake cutscene!
      if (
        this.cutscenePhase !== 'boss_quake' &&
        isUnconqueredGrave &&
        this.fogFadeAlpha > 0.25 &&
        !this.fogOfWar.isPointVisible(c.x, c.y, this.player.x, this.player.y, FOG_VISION_RADIUS, 28)
      ) {
        continue;
      }
      drawBonePile2D(ctx, c, this.elapsed);
    }
  }

  private drawPlayerClone(ctx: CanvasRenderingContext2D, c: PlayerClone) {
    const fade = c.life < 1.2 ? Math.max(0.25, c.life / 1.2) : 1;
    const speed = Math.hypot(c.vx, c.vy);
    const bobY = speed > 15 ? 0 : Math.sin(this.elapsed * 3.2 + c.id) * 2;
    const pose: HeroPose = speed > 22 ? 'run' : 'idle';

    ctx.save();
    ctx.globalAlpha = 0.78 * fade;
    ctx.fillStyle = 'rgba(30, 27, 75, 0.42)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 4, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const tint = c.customTint || '#818cf8';
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 3, 26, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    const moving = speed > 6;
    const cloneSprite = getPlayerSvgCanvasSprite(
      this.playerAppearance,
      this.playerGender,
      moving,
      c.walkPhase,
      this.equippedGear,
      this.playerName
    );

    ctx.save();
    if (cloneSprite && cloneSprite.ready) {
      const drawW = 94;
      const drawH = drawW * 1.28;
      ctx.translate(c.x, c.y + 4 + bobY);
      if (!moving && Math.abs(c.tilt) > 0.005) {
        ctx.rotate(c.tilt * 0.5);
      }
      ctx.scale(c.facing * c.squashX, c.squashY);
      ctx.drawImage(cloneSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
      if (c.hitFlash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.45, c.hitFlash * 2.5);
        ctx.drawImage(cloneSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
      }
    } else {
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
        castColor: tint,
        hitFlash: c.hitFlash,
        isClone: true,
        gender: this.playerGender,
        appearance: this.playerAppearance,
      });
    }
    ctx.restore();

    const barW = 54;
    const barH = 5;
    const barX = c.x - barW / 2;
    const barY = c.y - 104;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = tint;
    ctx.fillRect(barX, barY, barW * Math.max(0, c.hp / Math.max(1, c.maxHp)), barH);
    ctx.font = '600 10px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`${c.isTemporary ? 'Linh Ảnh' : 'Phân Thân'} (${Math.ceil(c.life)}s)`, c.x, barY - 4);
    ctx.restore();
  }

  private drawSummonedMinion(ctx: CanvasRenderingContext2D, mn: SummonedMinion) {
    if (mn.recalled) return;

    if (mn.isDead) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.beginPath();
      ctx.ellipse(mn.x, mn.y + 4, 20 * mn.scale, 8 * mn.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(mn.x, mn.y + 6);
      ctx.rotate(Math.PI * 0.5);
      drawSkeleton2D({
        ctx,
        tier: mn.tier,
        facing: mn.facing,
        walkPhase: 0,
        elapsed: this.elapsed,
        aiState: 'recover',
        attackAnimTimer: 0,
        hitFlash: 0,
        frozen: false,
        boneAuraActive: false,
        isMinion: true,
        scale: mn.scale * 1.05,
      });
      ctx.restore();

      const barW = 48;
      const barH = 5;
      const barX = mn.x - barW / 2;
      const barY = mn.y - 46 * mn.scale;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
      ctx.fillStyle = 'rgba(127, 29, 29, 0.9)';
      ctx.fillRect(barX, barY, barW, barH);

      ctx.font = '700 9px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 13, 20, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(`${mn.name} · TỬ TRẬN`, mn.x, barY - 4);
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(`${mn.name} · TỬ TRẬN`, mn.x, barY - 4);
      ctx.restore();
      return;
    }

    if (this.zone === 'citadel' || this.zone === 'farm' || this.zone === 'smithy') {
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
    ctx.strokeStyle = mn.isTemporary
      ? 'rgba(56, 189, 248, 0.92)'
      : (mn.auraBuffTimer ?? 0) > 0
        ? 'rgba(248, 113, 113, 0.92)'
        : 'rgba(16, 185, 129, 0.9)';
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
    ctx.fillStyle = mn.isTemporary ? '#38bdf8' : '#10b981';
    ctx.fillRect(barX, barY, barW * Math.max(0, mn.hp / Math.max(1, mn.maxHp)), barH);
    ctx.font = '600 10px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = mn.isTemporary ? '#bae6fd' : '#6ee7b7';
    ctx.fillText(
      mn.isTemporary ? `${mn.name} (${Math.max(1, Math.ceil(mn.life))}s)` : mn.name,
      mn.x,
      barY - 4
    );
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
    const isUnconqueredGrave = this.zone === 'graveyard' && !this.conqueredMaps.graveyard;
    for (const d of this.drops) {
      if (!this.isInCullRect(d.x, d.y, 60)) continue;
      if (
        isUnconqueredGrave &&
        this.fogFadeAlpha > 0.25 &&
        !this.fogOfWar.isPointVisible(d.x, d.y, this.player.x, this.player.y, FOG_VISION_RADIUS, 28)
      ) {
        continue;
      }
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
        ctx.font = '700 10px "Be Vietnam Pro", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(10, 14, 20, 0.94)';
        ctx.strokeText(bMeta.label, d.x, d.y - 22);
        ctx.fillStyle = bMeta.color;
        ctx.fillText(bMeta.label, d.x, d.y - 22);
        ctx.restore();
        continue;
      }

      const rarity = d.equip ? d.equip.rarity : d.skill ? d.skill.rarity : 'common';
      const label = d.equip ? d.equip.name : d.skill ? getSkillTemplate(d.skill.skillId).name : '';
      const palette = getGroundRarityPalette(rarity);
      const bob = Math.sin(this.elapsed * 3.8 + d.id) * 2.8;

      // Ground contact shadow + glowing rarity aura (Trắng / Xanh / Vàng / Đỏ)
      drawGroundFloorAura(ctx, d.x, d.y, palette, this.elapsed, d.id);

      // Item miniature icon gently bobbing above its aura
      ctx.save();
      ctx.translate(d.x, d.y - 10 + bob);
      if (d.equip) {
        drawGroundWeaponOrGear(ctx, d.equip, palette, this.elapsed, d.id);
      } else {
        ctx.fillStyle = palette.color;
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
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.arc(0, -1.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Compact item name colored by rarity directly ABOVE the icon
      const labelY = d.y - (d.equip?.groundImage ? 34 : 29) + bob * 0.35;
      ctx.save();
      ctx.font = '700 10.5px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(8, 12, 18, 0.94)';
      ctx.strokeText(label, d.x, labelY);
      ctx.fillStyle = palette.color;
      ctx.fillText(label, d.x, labelY);
      ctx.restore();
    }
  }

  private drawSlashes(ctx: CanvasRenderingContext2D) {
    if (this.slashes.length === 0) return;
    for (const s of this.slashes) {
      if (!this.isInCullRect(s.x, s.y, s.radius + 95)) continue;
      const t = 1 - s.life / Math.max(0.01, s.maxLife);
      const { scale, alpha } = popHoldFade(t);
      const halfSpread = Math.max(0.65, Math.min(Math.PI * 0.72, (s.spread || 2.15) * 0.5));
      const sweepLead = Math.min(1, t * 2.2);
      const sweepTail = Math.max(0, (t - 0.16) * 1.15);
      const startAng = -halfSpread + sweepTail * halfSpread * 1.35;
      const endAng = -halfSpread + Math.max(0.25, sweepLead) * halfSpread * 2;
      const r = s.radius * (0.9 + 0.16 * scale);

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      if (s.flip) ctx.scale(1, -1);

      ctx.globalCompositeOperation = 'lighter';
      // Outer radiant golden aura
      ctx.globalAlpha = alpha * 0.6;
      ctx.strokeStyle = s.color === '#fde047' || s.color === '#fef08a' ? '#f59e0b' : s.color;
      ctx.lineWidth = s.heavy ? 24 : 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r, startAng, endAng);
      ctx.stroke();

      // Main vivid golden slash crescent
      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.heavy ? 12 : 8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, startAng, endAng);
      ctx.stroke();

      // Secondary accent streak (e.g. blue energy core flash)
      if (s.secondary) {
        ctx.globalAlpha = alpha * 0.72;
        ctx.strokeStyle = s.secondary;
        ctx.lineWidth = s.heavy ? 5.5 : 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r - 6, startAng + 0.08, endAng);
        ctx.stroke();
      }

      // Razor-sharp white-gold leading edge
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = s.heavy ? 3.5 : 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, Math.max(startAng, endAng - halfSpread * 0.95), endAng);
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawGroundAngelSword(ctx: CanvasRenderingContext2D) {
    const x = ANGEL_SWORD_GROUND_X;
    const y = ANGEL_SWORD_GROUND_Y;
    const t = this.elapsed;
    // Slow, gentle breathing rhythm matching the 10s Angel Sword sky beam
    const pulse = 0.88 + 0.12 * Math.sin(t * 1.15);
    const bob = Math.sin(t * 1.2) * 3.2;

    ctx.save();
    // 1. Wide, soft, slow-breathing vertical heavenly light pillar
    ctx.globalCompositeOperation = 'lighter';
    const pillarTop = y - 700;
    const beamOuter = ctx.createLinearGradient(x - 135, y, x + 135, y);
    beamOuter.addColorStop(0, 'rgba(186, 230, 253, 0)');
    beamOuter.addColorStop(0.22, `rgba(186, 230, 253, ${0.06 * pulse})`);
    beamOuter.addColorStop(0.38, `rgba(254, 249, 195, ${0.14 * pulse})`);
    beamOuter.addColorStop(0.5, `rgba(254, 249, 195, ${0.24 * pulse})`);
    beamOuter.addColorStop(0.62, `rgba(254, 249, 195, ${0.14 * pulse})`);
    beamOuter.addColorStop(0.78, `rgba(186, 230, 253, ${0.06 * pulse})`);
    beamOuter.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beamOuter;
    ctx.fillRect(x - 135, pillarTop, 270, y - pillarTop + 26);

    const beamCore = ctx.createLinearGradient(x - 48, y, x + 48, y);
    beamCore.addColorStop(0, 'rgba(255, 255, 255, 0)');
    beamCore.addColorStop(0.35, `rgba(255, 255, 255, ${0.14 * pulse})`);
    beamCore.addColorStop(0.5, `rgba(255, 255, 255, ${0.3 * pulse})`);
    beamCore.addColorStop(0.65, `rgba(255, 255, 255, ${0.14 * pulse})`);
    beamCore.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = beamCore;
    ctx.fillRect(x - 48, pillarTop, 96, y - pillarTop + 18);

    // 2. Wide soft radiant ground light pool
    ctx.save();
    ctx.translate(x, y + 2);
    ctx.scale(1, 0.44);
    const groundGlow = ctx.createRadialGradient(0, 0, 12, 0, 0, 108 * pulse);
    groundGlow.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
    groundGlow.addColorStop(0.4, 'rgba(254, 249, 195, 0.24)');
    groundGlow.addColorStop(0.72, 'rgba(186, 230, 253, 0.1)');
    groundGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = groundGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 108 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(t * 0.35);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Gentle glowing halo orb around the sword body
    const swordGlow = ctx.createRadialGradient(x, y - 34 + bob, 6, x, y - 34 + bob, 62 * pulse);
    swordGlow.addColorStop(0, 'rgba(255,255,255,0.52)');
    swordGlow.addColorStop(0.48, 'rgba(254,249,195,0.28)');
    swordGlow.addColorStop(1, 'rgba(186,230,253,0)');
    ctx.fillStyle = swordGlow;
    ctx.beginPath();
    ctx.arc(x, y - 34 + bob, 62 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Planted / gently hovering upright Angel Sword sprite
    ctx.save();
    ctx.translate(x, y - 8 + bob);
    // Pointed blade pointing down into the light seal
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-5.5, -10);
    ctx.lineTo(-6, -42);
    ctx.lineTo(6, -42);
    ctx.lineTo(5.5, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cyan-white divine core
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -38);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -38);
    ctx.stroke();

    // Angelic wing crossguard
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(-22, -52);
    ctx.lineTo(-16, -40);
    ctx.lineTo(-7, -36);
    ctx.lineTo(0, -35);
    ctx.lineTo(7, -36);
    ctx.lineTo(16, -40);
    ctx.lineTo(22, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing feather highlight tips
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-18, -48, 3, 0, Math.PI * 2);
    ctx.arc(18, -48, 3, 0, Math.PI * 2);
    ctx.fill();

    // Center gem
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -45);
    ctx.lineTo(4, -40);
    ctx.lineTo(0, -35);
    ctx.lineTo(-4, -40);
    ctx.closePath();
    ctx.fill();

    // Grip & glowing pommel
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-3, -57, 6, 13);
    ctx.strokeRect(-3, -57, 6, 13);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -65);
    ctx.lineTo(4.5, -60);
    ctx.lineTo(0, -55);
    ctx.lineTo(-4.5, -60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5. Floating name label above the sword
    ctx.save();
    ctx.font = '700 12px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = this.nearAngelSword ? `${ANGEL_SWORD_NAME} [E]` : ANGEL_SWORD_NAME;
    ctx.strokeStyle = 'rgba(10, 14, 20, 0.92)';
    ctx.lineWidth = 4;
    ctx.strokeText(label, x, y - 82 + bob * 0.5);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(label, x, y - 82 + bob * 0.5);
    ctx.restore();
  }

  private drawAngelSkyBeams(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.angelSkyBeams) {
      // p goes 0 -> 1 over beam lifetime
      const p = Math.max(0, Math.min(1, 1 - b.life / Math.max(0.01, b.maxLife)));
      // Smoothstep velvety ease-in (0->0.3), gentle plateau (0.3->0.55), silky long fade-out (0.55->1.0)
      let env: number;
      if (p < 0.3) {
        const u = p / 0.3;
        env = u * u * (3 - 2 * u);
      } else if (p < 0.55) {
        env = 1 - 0.08 * Math.sin(((p - 0.3) / 0.25) * Math.PI);
      } else {
        const u = (p - 0.55) / 0.45;
        env = 1 - u * u * (3 - 2 * u);
      }
      // Slowly blooms outward as the light descends and disperses
      const w = b.width * (0.78 + 0.52 * (p * p * (3 - 2 * p)));
      const topY = b.y - 820;

      // Wide multi-stop atmospheric outer wash (zero harsh edges)
      const outerGrad = ctx.createLinearGradient(b.x - w, b.y, b.x + w, b.y);
      outerGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
      outerGrad.addColorStop(0.22, `rgba(186, 230, 253, ${0.09 * env})`);
      outerGrad.addColorStop(0.38, `rgba(254, 249, 195, ${0.2 * env})`);
      outerGrad.addColorStop(0.5, `rgba(254, 249, 195, ${0.32 * env})`);
      outerGrad.addColorStop(0.62, `rgba(254, 249, 195, ${0.2 * env})`);
      outerGrad.addColorStop(0.78, `rgba(186, 230, 253, ${0.09 * env})`);
      outerGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = outerGrad;
      ctx.fillRect(b.x - w, topY, w * 2, b.y - topY + 34);

      // Soft ivory inner glow column
      const coreW = w * 0.42;
      const coreGrad = ctx.createLinearGradient(b.x - coreW, b.y, b.x + coreW, b.y);
      coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      coreGrad.addColorStop(0.32, `rgba(255, 255, 255, ${0.18 * env})`);
      coreGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.42 * env})`);
      coreGrad.addColorStop(0.68, `rgba(255, 255, 255, ${0.18 * env})`);
      coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = coreGrad;
      ctx.fillRect(b.x - coreW, topY, coreW * 2, b.y - topY + 22);

      // Wide gentle light pool on the ground
      ctx.save();
      ctx.translate(b.x, b.y + 4);
      ctx.scale(1, 0.42);
      const r = w * 1.02;
      const ringGrad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
      ringGrad.addColorStop(0, `rgba(255, 255, 255, ${0.42 * env})`);
      ringGrad.addColorStop(0.45, `rgba(254, 249, 195, ${0.24 * env})`);
      ringGrad.addColorStop(0.75, `rgba(186, 230, 253, ${0.1 * env})`);
      ringGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D) {
    if (this.projectiles.length === 0) return;
    const bladeImg = vfxSprites.get('crimson');
    for (const pr of this.projectiles) {
      if (!this.isInCullRect(pr.x, pr.y, Math.max(80, (pr.radius || 30) + 90))) continue;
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
      } else if (pr.kind === 'angel_wave') {
        ctx.rotate(pr.angle);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const r = pr.radius;

        // Sweeping golden-sky energy ribbon behind the crescent
        const trailGrad = ctx.createLinearGradient(-r * 1.4, 0, r * 0.45, 0);
        trailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        trailGrad.addColorStop(0.55, 'rgba(254, 240, 138, 0.28)');
        trailGrad.addColorStop(1, 'rgba(255, 255, 255, 0.58)');
        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.arc(-r * 0.15, 0, r * 1.04, -1.12, 1.12);
        ctx.lineTo(-r * 1.35, r * 0.72);
        ctx.lineTo(-r * 1.35, -r * 0.72);
        ctx.closePath();
        ctx.fill();

        // Outer divine sky-blue shockwave arc
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = 28;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-r * 0.28, 0, r, -1.08, 1.08);
        ctx.stroke();

        // Middle radiant gold crescent
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.96)';
        ctx.lineWidth = 17;
        ctx.beginPath();
        ctx.arc(-r * 0.22, 0, r * 0.98, -1.04, 1.04);
        ctx.stroke();

        // Blinding white razor-sharp leading edge
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.arc(-r * 0.16, 0, r * 0.96, -0.96, 0.96);
        ctx.stroke();

        // Winged sparkle flares on both tips
        for (const sign of [-1, 1]) {
          const tx = -r * 0.22 + Math.cos(sign * 1.0) * r * 0.98;
          const ty = Math.sin(sign * 1.0) * r * 0.98;
          const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, 24);
          g.addColorStop(0, 'rgba(255,255,255,0.95)');
          g.addColorStop(0.5, 'rgba(254,240,138,0.55)');
          g.addColorStop(1, 'rgba(56,189,248,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(tx, ty, 24, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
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
      } else if (pr.kind === 'keyword_vfx' && pr.vfxProfile) {
        drawKeywordProjectileVfx(ctx, pr.vfxProfile, pr.angle, pr.radius, this.elapsed);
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
      if (!this.isInCullRect(a.x, a.y, a.radius + (a.kind === 'meteor' ? 460 : 80))) continue;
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
      const areaPad = a.radius + 140;
      const endVisible =
        a.x2 !== undefined && a.y2 !== undefined && this.isInCullRect(a.x2, a.y2, 140);
      if (!this.isInCullRect(a.x, a.y, areaPad) && !endVisible) continue;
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
      } else if (a.kind === 'keyword_vfx' && a.vfxProfile) {
        if (a.isFanBurst) {
          const fanAngle = a.angle ?? 0;
          const fanLen = a.length ?? 350;
          const halfSpread = (58 * Math.PI) / 180;
          ctx.save();
          ctx.translate(a.x, a.y);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = alpha * 0.62;
          const g = ctx.createRadialGradient(0, 0, 16, 0, 0, fanLen);
          g.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
          g.addColorStop(0.55, 'rgba(245, 158, 11, 0.42)');
          g.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, fanLen * (0.45 + prog * 0.6), fanAngle - halfSpread, fanAngle + halfSpread);
          ctx.closePath();
          ctx.fill();
          // Lattice energy grid ribs
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.6;
          for (let ri = 0; ri < 5; ri++) {
            const ang = fanAngle - halfSpread + (ri / 4) * (halfSpread * 2);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang) * fanLen * (0.55 + prog * 0.5), Math.sin(ang) * fanLen * (0.55 + prog * 0.5));
            ctx.stroke();
          }
          for (let arcI = 1; arcI <= 3; arcI++) {
            const rr = fanLen * (arcI / 3) * (0.45 + prog * 0.55);
            ctx.beginPath();
            ctx.arc(0, 0, rr, fanAngle - halfSpread, fanAngle + halfSpread);
            ctx.stroke();
          }
          ctx.restore();
        } else if (a.isMagnet || a.persistent) {
          ctx.save();
          ctx.translate(a.x, a.y);
          const pulse = 0.88 + Math.sin(this.elapsed * 4.2) * 0.12;
          const ringR = a.radius * pulse;
          const g = ctx.createRadialGradient(0, 0, 12, 0, 0, a.radius);
          g.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
          g.addColorStop(0.75, 'rgba(56, 189, 248, 0.14)');
          g.addColorStop(1, 'rgba(192, 132, 252, 0.0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, a.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.rotate(this.elapsed * 1.4);
          ctx.strokeStyle = a.color || '#38bdf8';
          ctx.globalAlpha = 0.68;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([18, 12]);
          ctx.beginPath();
          ctx.arc(0, 0, ringR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(-this.elapsed * 2.8);
          ctx.strokeStyle = a.vfxProfile.secondaryColor || '#c084fc';
          ctx.globalAlpha = 0.52;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([10, 14]);
          ctx.beginPath();
          ctx.arc(0, 0, ringR * 0.68, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else {
          drawKeywordAreaVfx(
            ctx,
            a.vfxProfile,
            a.x,
            a.y,
            a.radius,
            prog,
            this.elapsed,
            a.seed ?? 1
          );
        }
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
      if (!this.isInCullRect(pt.x, pt.y, pt.size + 24)) continue;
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
      if (!this.isInCullRect(ft.x, ft.y, 120)) continue;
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

  // ==================== MAP EDITOR ====================
  private updateCustomNpcs(dt: number) {
    const list = this.customNpcsByZone[this.zone];
    if (!list || list.length === 0) return;
    const p = this.player;
    for (const npc of list) {
      npc.dialogueShowTimer = Math.max(0, npc.dialogueShowTimer - dt);
      const dist = Math.hypot(p.x - npc.x, p.y - npc.y);
      if (dist < 220) {
        npc.facing = p.x >= npc.x ? 1 : -1;
      }
      if (dist < 88) {
        if (!npc.wasPlayerNear) {
          npc.wasPlayerNear = true;
          if (npc.dialogues.length > 0) {
            npc.dialogueIndex = (npc.dialogueIndex + 1) % npc.dialogues.length;
            npc.dialogueShowTimer = 4.6;
            this.activeWorkerNoticeId = npc.id;
            this.farmGateNotice = this.makeNpcDialogueNotice(
              npc,
              npc.dialogues[npc.dialogueIndex]
            );
            this.emitHud();
          }
        }
      } else if (npc.wasPlayerNear && dist > 145) {
        npc.wasPlayerNear = false;
        if (this.activeWorkerNoticeId === npc.id) {
          this.activeWorkerNoticeId = null;
          this.farmGateNotice = null;
          this.emitHud();
        }
      }
    }
  }

  private createCustomMonsterFromItem(item: EditorPlacedItem, overrideId?: number): MonsterState {
    const cs = this.getActiveCellSize();
    const pos = cellToWorldCenter(item.c, item.r, cs);
    const id = overrideId ?? 80000 + this.nextId++;
    let tier: MonsterTier = 'normal';
    let kind: MonsterState['kind'] = 'raider';
    let name = 'Ma Xương';
    let maxHp = 135;
    let speed = 132;
    let damage = 18;
    let radius = 17;
    let scale = 0.88;
    let tint = '#e2e8f0';
    let attackRange = 66;

    if (item.k === 'archer') {
      name = 'Xương Cung';
      maxHp = 115;
      speed = 142;
      damage = 20;
      radius = 17;
      scale = 0.88;
      tint = '#38bdf8';
      attackRange = 135;
    } else if (item.k === 'elite') {
      tier = 'elite';
      kind = 'captain';
      name = 'Ma Xương Tinh Anh';
      maxHp = 340;
      speed = 122;
      damage = 34;
      radius = 23;
      scale = 1.24;
      tint = 'rgba(96, 165, 250, 0.9)';
      attackRange = 80;
    } else if (item.k === 'sub_boss') {
      tier = 'sub_boss';
      kind = 'captain';
      name = 'Boss Vàng';
      maxHp = 900;
      speed = 112;
      damage = 60;
      radius = cs <= 56 ? 32 : 46;
      scale = cs <= 56 ? 1.85 : 2.64;
      tint = 'rgba(250, 204, 21, 0.92)';
      attackRange = cs <= 56 ? 135 : 175;
    } else if (item.k === 'boss_red') {
      tier = 'boss';
      kind = 'captain';
      name = 'Boss Đỏ';
      maxHp = 2200;
      speed = 108;
      damage = 85;
      radius = cs <= 56 ? 34 : 56;
      scale = cs <= 56 ? 2.15 : 3.05;
      tint = 'rgba(239, 68, 68, 0.94)';
      attackRange = cs <= 56 ? 150 : 225;
    }

    if (item.name && item.name.trim()) {
      name = item.name.trim();
    }

    const m = this.spawnMonster({
      id,
      name,
      tier,
      kind,
      x: pos.x,
      y: pos.y,
      maxHp,
      speed,
      damage,
      radius,
      scale,
      tint,
    });
    m.attackRange = attackRange;
    m.isCustomPlaced = true;
    m.customCellKey = cellKey(item.c, item.r);
    if (item.drops && item.drops.length > 0) {
      m.drops = item.drops.map((d) => ({ ...d }));
    }
    if (item.visual) {
      m.visual = item.visual;
      preloadDynamicVisual(item.visual);
    }
    return m;
  }

  private getCachedItemImage(src: string): HTMLImageElement | null {
    if (!src || typeof Image === 'undefined') return null;
    let img = this.itemImageCache.get(src);
    if (!img) {
      img = requestQueuedImage(src, 3, (ok) => {
        if (ok) this.itemImageReady.set(src, true);
      });
      this.itemImageCache.set(src, img);
    }
    if (this.itemImageReady.get(src) || (img.complete && img.naturalWidth > 0)) {
      return img;
    }
    return null;
  }

  private rebuildCustomZoneEntities(zone: GameZone) {
    const map = this.customMapsByZone[zone];
    const cs = zone === 'custom' ? this.customCellSize : EDITOR_CELL_SIZE;
    const propsList: { prop: GraveProp; item: EditorPlacedItem }[] = [];
    const portalList: {
      id: number;
      c: number;
      r: number;
      x: number;
      y: number;
      to: GameZone;
      targetMapRaw?: string;
      targetX?: number;
      targetY?: number;
      label?: string;
    }[] = [];
    const npcList: WorldNpc[] = [];

    if (map) {
      for (const item of map.values()) {
        const pos = cellToWorldCenter(item.c, item.r, cs);
        if (item.visual) preloadDynamicVisual(item.visual);
        if (item.npcAppearance?.visual) preloadDynamicVisual(item.npcAppearance.visual);
        if (item.t === 'tree' || item.t === 'wall') {
          const vDef = getVariantDef(item.t, item.k);
          propsList.push({
            prop: {
              id: 700000 + item.c * 1000 + item.r,
              kind: item.t === 'tree' ? 'dead_tree' : 'tombstone',
              x: pos.x,
              y: pos.y,
              radius: vDef.radius,
              scale: 1,
              variant: (item.c + item.r) % 3,
            },
            item,
          });
        } else if (item.t === 'portal') {
          const resolved = resolvePortalTargetZone(item.targetMapRaw ?? item.to);
          portalList.push({
            id: 750000 + item.c * 1000 + item.r,
            c: item.c,
            r: item.r,
            x: pos.x,
            y: pos.y,
            to: resolved.zone ?? item.to ?? 'citadel',
            targetMapRaw: item.targetMapRaw,
            targetX: item.targetX,
            targetY: item.targetY,
            label: resolved.displayLabel,
          });
        } else if (item.t === 'npc') {
          const npc = createCustomEditorNpc(780000 + item.c * 1000 + item.r, item.k, pos.x, pos.y);
          if (item.npcId) npc.npcId = item.npcId;
          if (item.shopId) npc.shopId = item.shopId;
          if (item.svgAppearance) npc.svgAppearance = item.svgAppearance;
          if (item.customParts && item.customParts.length > 0) {
            npc.customParts = item.customParts;
          }
          if (item.name && item.name.trim()) {
            npc.name = item.name.trim();
          }
          if (item.dialogues && item.dialogues.length > 0) {
            npc.dialogues = [...item.dialogues];
          }
          const resolvedLegacyApp =
            item.npcAppearance ??
            (item.svgAppearance
              ? npcAppearanceToLegacyCustomAppearance(item.svgAppearance, item.customParts)
              : undefined);
          if (resolvedLegacyApp) {
            const app = resolvedLegacyApp;
            npc.customAppearance = app;
            npc.customGender = app.gender ?? 'male';
            if (app.outfitColor) npc.primaryColor = app.outfitColor;
            if (app.accentColor) npc.accentColor = app.accentColor;
            if (typeof app.scale === 'number' && Number.isFinite(app.scale)) {
              npc.scale = app.scale;
            }
            if (app.bodyBuild === 'fat' || app.bodyBuild === 'belly') {
              npc.archetype = 'fat';
              npc.radius = app.bodyBuild === 'fat' ? 22 : 20;
            } else if (app.bodyBuild === 'chubby') {
              npc.archetype = 'fat';
              npc.radius = 19;
            } else if (app.bodyBuild === 'slim') {
              npc.archetype = 'thin';
              npc.radius = 15;
            } else if (app.bodyBuild === 'elder') {
              npc.archetype = 'elder';
            } else if (app.bodyBuild === 'child') {
              npc.archetype = 'child';
              npc.radius = 14;
            } else if (app.gender === 'female') {
              npc.archetype = 'woman';
            }
          }
          npcList.push(npc);
        }
      }
    }

    this.customPropsByZone[zone] = propsList;
    this.customPortalsByZone[zone] = portalList;
    this.customNpcsByZone[zone] = npcList;
  }

  private syncCustomMonstersInCurrentZone() {
    const map = this.customMapsByZone[this.zone];
    // Remove custom monsters whose grid cells were deleted or overwritten
    this.monsters = this.monsters.filter((m) => {
      if (!m.isCustomPlaced) return true;
      if (!map || !m.customCellKey) return false;
      const item = map.get(m.customCellKey);
      return Boolean(item && item.t === 'monster');
    });

    if (!map) return;
    const existingKeys = new Set<string>();
    for (const m of this.monsters) {
      if (m.isCustomPlaced && m.customCellKey) {
        existingKeys.add(m.customCellKey);
      }
    }
    for (const [k, item] of map.entries()) {
      if (item.t !== 'monster') continue;
      if (!existingKeys.has(k)) {
        this.monsters.push(this.createCustomMonsterFromItem(item));
      }
    }
  }

  public setMapEditorActive(active: boolean) {
    if (this.editorActive === active) return;
    this.editorActive = active;
    if (active) {
      if (this.viewMode === 'firstperson') {
        this.viewMode = 'topdown';
      }
      this.clearKeys();
      this.attackingHold = false;
      this.skillDragTarget = null;
      this.editorMode = this.zone === 'custom' ? 'blank' : 'overlay';
      if (this.zone !== 'custom') {
        this.editorReturnZone = this.zone;
      }
      this.rebuildCustomZoneEntities(this.zone);
      this.syncCustomMonstersInCurrentZone();
      this.updateMinZoom();
      this.clampCamera();
    } else {
      this.editorHoverCell = null;
      this.cameraFreePan = false;
      this.updateMinZoom();
      this.clampCamera();
      this.resolveCircleObstacles(this.player);
    }
    this.emitHud();
  }

  public setEditorBrush(patch: Partial<EditorBrush>) {
    this.editorBrush = { ...this.editorBrush, ...patch };
  }

  public updateEditorHoverAtScreen(screenX: number, screenY: number) {
    if (!this.editorActive) return;
    const wx = this.camX + (screenX - this.viewW / 2) / this.zoom;
    const wy = this.camY + (screenY - this.viewH / 2) / this.zoom;
    this.editorHoverCell = worldToCell(
      wx,
      wy,
      this.getWorldW(),
      this.getWorldH(),
      this.getActiveCellSize()
    );
  }

  public clearEditorHover() {
    this.editorHoverCell = null;
  }

  public applyEditorBrushAtScreen(screenX: number, screenY: number): boolean {
    if (!this.editorActive) return false;
    const wx = this.camX + (screenX - this.viewW / 2) / this.zoom;
    const wy = this.camY + (screenY - this.viewH / 2) / this.zoom;
    const cell = worldToCell(
      wx,
      wy,
      this.getWorldW(),
      this.getWorldH(),
      this.getActiveCellSize()
    );
    this.editorHoverCell = cell;
    if (!cell) return false;

    const key = cellKey(cell.c, cell.r);
    let map = this.customMapsByZone[this.zone];
    if (!map) {
      map = new Map<string, EditorPlacedItem>();
      this.customMapsByZone[this.zone] = map;
    }

    if (this.editorBrush.tool === 'erase') {
      if (!map.has(key)) return false;
      map.delete(key);
      this.rebuildCustomZoneEntities(this.zone);
      this.syncCustomMonstersInCurrentZone();
      this.emitHud();
      return true;
    }

    const cat = this.editorBrush.tool;
    const vDef = getVariantDef(cat, this.editorBrush.variant);
    const nextItem: EditorPlacedItem = {
      c: cell.c,
      r: cell.r,
      t: cat,
      k: vDef.key,
      ...(cat === 'portal' ? { to: this.editorBrush.portalTarget } : {}),
    };

    const prev = map.get(key);
    if (
      prev &&
      prev.t === nextItem.t &&
      prev.k === nextItem.k &&
      prev.to === nextItem.to
    ) {
      return false;
    }

    // If replacing an existing monster cell with a different monster type, remove old monster first
    if (prev && prev.t === 'monster') {
      this.monsters = this.monsters.filter((m) => !(m.isCustomPlaced && m.customCellKey === key));
    }

    map.set(key, nextItem);
    this.rebuildCustomZoneEntities(this.zone);
    this.syncCustomMonstersInCurrentZone();
    this.emitHud();
    return true;
  }

  private movePlayerToSafeZoneSpawn(targetZone: GameZone) {
    if (targetZone === 'custom') {
      if (this.customSpawnCell) {
        const sp = cellToWorldCenter(this.customSpawnCell.c, this.customSpawnCell.r, this.customCellSize);
        this.player.x = sp.x;
        this.player.y = sp.y;
      } else {
        this.player.x = this.customWorldW / 2;
        this.player.y = this.customWorldH / 2;
      }
    } else if (targetZone === 'citadel') {
      this.player.x = CITADEL_W / 2;
      this.player.y = CITADEL_H / 2 + 80;
    } else if (targetZone === 'farm') {
      this.player.x = FARM_EXIT_GATE_X;
      this.player.y = FARM_EXIT_GATE_Y + 95;
    } else if (targetZone === 'smithy') {
      this.player.x = SMITHY_EXIT_GATE_X;
      this.player.y = SMITHY_EXIT_GATE_Y - 76;
    } else if (targetZone === 'training') {
      this.player.x = TRAINING_EXIT_GATE_X - 115;
      this.player.y = TRAINING_EXIT_GATE_Y;
    } else {
      this.player.x = 148;
      this.player.y = GRAVEYARD_GATE_Y;
    }
    this.player.vx = 0;
    this.player.vy = 0;
    this.resolveCircleObstacles(this.player);
    this.updateMinZoom();
    if (targetZone === 'custom' && (this.customWorldW < 1000 || this.customWorldH < 1000)) {
      const fitZoom = Math.min(this.viewW / this.customWorldW, this.viewH / this.customWorldH) * 0.92;
      this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, fitZoom));
    }
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.clampCamera();
  }

  public setEditorMapMode(mode: EditorMode) {
    if (mode === 'blank') {
      if (this.zone !== 'custom') {
        this.editorReturnZone = this.zone;
      }
      this.editorMode = 'blank';
      this.zone = 'custom';
      this.slashes = [];
      this.clearProjectilesPooled();
      this.areas = [];
      this.modularStructures = [];
      this.playerHiddenInShelter = false;
      this.corpses = [];
      this.drops = [];
      this.dropConvergeEffects = [];
      this.resetDropCameraState();
      this.initMonstersForZone();
      this.movePlayerToSafeZoneSpawn('custom');
    } else {
      this.editorMode = 'overlay';
      if (this.zone === 'custom') {
        const dest = this.editorReturnZone === 'custom' ? 'citadel' : this.editorReturnZone;
        this.zone = dest;
        this.slashes = [];
        this.clearProjectilesPooled();
        this.areas = [];
        this.modularStructures = [];
        this.playerHiddenInShelter = false;
        this.corpses = [];
        this.drops = [];
        this.dropConvergeEffects = [];
        this.resetDropCameraState();
        this.initMonstersForZone();
        this.movePlayerToSafeZoneSpawn(dest);
      }
    }
    this.emitHud();
  }

  public clearCurrentEditorMap() {
    const map = this.customMapsByZone[this.zone];
    if (map) {
      map.clear();
    }
    this.rebuildCustomZoneEntities(this.zone);
    this.syncCustomMonstersInCurrentZone();
    this.emitHud();
  }

  public exportEditorMapJson(): string {
    const mode: EditorMode = this.zone === 'custom' ? 'blank' : 'overlay';
    const extraParts = sanitizeCustomPartsList([
      ...(this.customNpcPartsByZone[this.zone] ?? []),
      ...(this.customNpcsByZone[this.zone] ?? []).flatMap((n) => n.customParts ?? []),
    ]);
    return serializeEditorMapJson(
      this.zone,
      mode,
      this.getWorldW(),
      this.getWorldH(),
      this.customMapsByZone[this.zone],
      this.getActiveCellSize(),
      this.zone === 'custom' ? this.customSpawnCell ?? undefined : undefined,
      extraParts
    );
  }

  public importEditorMapJson(rawText: string): {
    ok: boolean;
    message: string;
    itemCount: number;
  } {
    const parsed = parseEditorMapJson(rawText);
    if (!parsed.ok) {
      return { ok: false, message: parsed.error, itemCount: 0 };
    }
    const data: EditorMapJson = parsed.data;
    const targetZone: GameZone = data.m === 'blank' ? 'custom' : data.z;
    if (targetZone !== 'custom' && this.zone !== 'custom') {
      this.editorReturnZone = targetZone;
    }

    if (targetZone === 'custom') {
      this.customWorldW = data.w;
      this.customWorldH = data.h;
      this.customCellSize = data.cs;
      this.customSpawnCell = data.spawn ?? null;
      this.customMapName = data.name ?? null;
    }

    const nextMap = new Map<string, EditorPlacedItem>();
    for (const item of data.items) {
      nextMap.set(cellKey(item.c, item.r), item);
    }
    this.customMapsByZone[targetZone] = nextMap;
    this.customTilesByZone[targetZone] = data.tiles ?? [];
    this.customNpcPartsByZone[targetZone] = sanitizeCustomPartsList(data.npcCustomParts ?? []);
    if (data.tiles) {
      for (const t of data.tiles) {
        if (t.visual) preloadDynamicVisual(t.visual, false);
      }
    }

    this.zone = targetZone;
    this.editorMode = targetZone === 'custom' ? 'blank' : 'overlay';
    this.slashes = [];
    this.clearProjectilesPooled();
    this.areas = [];
    this.modularStructures = [];
    this.playerHiddenInShelter = false;
    this.corpses = [];
    this.drops = [];
    this.dropConvergeEffects = [];
    this.resetDropCameraState();
    this.initMonstersForZone();
    this.movePlayerToSafeZoneSpawn(targetZone);
    this.emitHud();

    const colsCount = Math.max(1, Math.round(data.w / data.cs));
    const rowsCount = Math.max(1, Math.round(data.h / data.cs));
    const mapLabel = data.name ? ` "${data.name}"` : '';
    return {
      ok: true,
      message: `Đã nhập${mapLabel} (${colsCount}×${rowsCount} ô · ${data.cs}px · ${data.items.length} vật thể).`,
      itemCount: data.items.length,
    };
  }

  public async loadPublicMapByFile(file: string): Promise<{
    ok: boolean;
    message: string;
    itemCount: number;
  }> {
    await loadItemsCatalog();
    const raw = await fetchPublicMapJson(file);
    if (!raw) {
      return { ok: false, message: `Không thể tải bản đồ "${file}".`, itemCount: 0 };
    }
    const matchingPortal = this.autoCitadelPortals.find(
      (pt) => pt.file.toLowerCase() === file.replace(/^\/+/, '').toLowerCase()
    );
    if (matchingPortal && !this.lastEnteredCitadelPortal) {
      this.lastEnteredCitadelPortal = {
        file: matchingPortal.file,
        citadelX: matchingPortal.x,
        citadelY: matchingPortal.y,
        name: matchingPortal.name,
      };
    }
    return this.importEditorMapJson(raw);
  }

  public toggleCoordGrid() {
    this.showCoordGrid = !this.showCoordGrid;
    this.emitHud();
  }

  public setCoordGrid(enabled: boolean) {
    if (this.showCoordGrid === enabled) return;
    this.showCoordGrid = enabled;
    this.emitHud();
  }

  private isCitadelAutoPortalTileClear(c: number, r: number, occupied: Set<string>): boolean {
    const cs = EDITOR_CELL_SIZE;
    const maxCols = Math.floor(CITADEL_W / cs);
    const maxRows = Math.floor(CITADEL_H / cs);
    if (c < 1 || c > maxCols - 2 || r < 1 || r > maxRows - 1) return false;
    if (occupied.has(cellKey(c, r))) return false;
    const pos = cellToWorldCenter(c, r, cs);
    // Keep away from East Graveyard gate corridor & return spawn
    if (pos.x > CITADEL_W - 180 && Math.abs(pos.y - CITADEL_GATE_Y) < 110) return false;
    // Keep clear of Goddess Statue
    if (Math.hypot(pos.x - GODDESS_STATUE_X, pos.y - GODDESS_STATUE_Y) < GODDESS_STATUE_RADIUS + 46) {
      return false;
    }
    // Keep clear of Blacksmith building & door trigger
    if (
      pos.x > BLACKSMITH_X - BLACKSMITH_HALF_W - 38 &&
      pos.x < BLACKSMITH_X + BLACKSMITH_HALF_W + 38 &&
      pos.y > BLACKSMITH_Y - BLACKSMITH_HALF_H - 36 &&
      pos.y < BLACKSMITH_DOOR_Y + 62
    ) {
      return false;
    }
    // Keep clear of Farm & Smithy gates
    if (Math.hypot(pos.x - FARM_GATE_CITADEL_X, pos.y - FARM_GATE_CITADEL_Y) < 110) return false;
    if (Math.hypot(pos.x - SMITHY_GATE_CITADEL_X, pos.y - SMITHY_GATE_CITADEL_Y) < 110) return false;
    // Keep clear of static props
    for (const prop of CITADEL_PROPS) {
      if (Math.hypot(pos.x - prop.x, pos.y - prop.y) < prop.radius + 42) {
        return false;
      }
    }
    return true;
  }

  public async refreshAutoCitadelPortals(forceReload = false): Promise<void> {
    const entries = await loadPublicMapsIndex(forceReload);
    if (!entries || entries.length === 0) return;

    const cs = EDITOR_CELL_SIZE;
    const maxCols = Math.floor(CITADEL_W / cs);
    const maxRows = Math.floor(CITADEL_H / cs);
    const occupied = new Set<string>();
    const placed: typeof this.autoCitadelPortals = [];

    // Reserve any user-placed Map Editor portals in Citadel so auto portals never collide
    const citadelCustom = this.customMapsByZone.citadel;
    if (citadelCustom) {
      for (const item of citadelCustom.values()) {
        if (item.t === 'portal') occupied.add(cellKey(item.c, item.r));
      }
    }

    // Only place portals for entries that explicitly declare portalX / portalY or portal_pos
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const explicitX = entry.portalX ?? entry.portal_pos?.x;
      const explicitY = entry.portalY ?? entry.portal_pos?.y;
      if (explicitX !== undefined && explicitY !== undefined && Number.isFinite(explicitX) && Number.isFinite(explicitY)) {
        let c = Math.max(0, Math.min(maxCols - 1, Math.round(explicitX)));
        let r = Math.max(0, Math.min(maxRows - 1, Math.round(explicitY)));
        if (occupied.has(cellKey(c, r))) {
          let found = false;
          for (let rad = 1; rad <= 4 && !found; rad++) {
            for (let dr = -rad; dr <= rad && !found; dr++) {
              for (let dc = -rad; dc <= rad && !found; dc++) {
                const nc = c + dc;
                const nr = r + dr;
                if (this.isCitadelAutoPortalTileClear(nc, nr, occupied)) {
                  c = nc;
                  r = nr;
                  found = true;
                }
              }
            }
          }
        }
        occupied.add(cellKey(c, r));
        const pos = cellToWorldCenter(c, r, cs);
        placed.push({
          id: 900000 + i,
          mapId: entry.id,
          file: entry.file,
          name: entry.name || entry.id,
          c,
          r,
          x: pos.x,
          y: pos.y,
          isExplicitPos: true,
        });
      }
    }

    this.autoCitadelPortals = placed;
    this.emitHud();
  }
}
