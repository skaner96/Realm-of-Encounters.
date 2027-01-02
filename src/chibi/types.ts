import type { CustomNpcPart, NpcAppearance } from '../components/NpcAvatarSvg.tsx';

export type GamePhase = 'title' | 'playing';
export type CharacterGender = 'male' | 'female';

export type HairStyleId = 'classic' | 'ponytail' | 'long' | 'spiky' | 'bun';
export type FaceStyleId = 'resolute' | 'calm' | 'sharp' | 'mystic' | 'fierce';
export type OutfitStyleId = 'novice' | 'wanderer' | 'ronin' | 'hunter' | 'noble';

export interface CharacterAppearance {
  hairStyle: HairStyleId | string;
  hairColor: string;
  faceStyle: FaceStyleId | string;
  outfitStyle: OutfitStyleId | string;
  outfitColor: string;
  skinColor?: string;
  outfitAccentColor?: string;
  hatStyle?: string;
  heldItem?: string;
  faceShape?: string;
  browStyle?: string;
  mouthStyle?: string;
  eyeColor?: string;
  faceAccessory?: string;
  heightPercent?: number;
  bodyShape?: string;
  beardStyle?: string;
  svgAppearance?: NpcAppearance;
}

export type NpcBodyBuildId =
  | 'normal'
  | 'slim'
  | 'athletic'
  | 'chubby'
  | 'belly'
  | 'fat'
  | 'elder'
  | 'child';

export type NpcAccessoryId =
  | 'none'
  | 'hat'
  | 'conical_hat'
  | 'glasses'
  | 'scarf'
  | 'beard'
  | 'mustache'
  | 'cape'
  | 'ribbon'
  | 'crown'
  | 'headband'
  | 'apron'
  | 'backpack'
  | 'staff';

export type NpcHairStyleId = HairStyleId | 'side_balding';
export type NpcFaceStyleId = FaceStyleId | 'wrinkles';
export type NpcBeardStyleId = 'none' | 'mustache' | 'goatee' | 'full' | 'long_elder';
export type NpcHatStyleId =
  | 'none'
  | 'merchant_cap'
  | 'hat'
  | 'conical_hat'
  | 'crown'
  | 'headband'
  | 'ribbon';
export type NpcHeldItemId =
  | 'none'
  | 'lantern'
  | 'staff'
  | 'cane'
  | 'book'
  | 'scroll'
  | 'hoe'
  | 'hammer'
  | 'sword';

export interface DynamicVisualSpec {
  imageBase64?: string;
  spriteUrl?: string;
  removeBg?: boolean;
  color?: string;
  secondaryColor?: string;
  glowColor?: string;
  shape?: string;
  style?: string;
  pattern?: string;
  size?: number;
  scale?: number;
  accessories?: string[];
  rawId?: string;
}

export interface DynamicTileSpec {
  c: number;
  r: number;
  w?: number;
  h?: number;
  kind?: string;
  visual?: DynamicVisualSpec;
}

export interface NpcCustomAppearance {
  gender?: CharacterGender;
  genderAge?: string;
  hairStyle?: NpcHairStyleId;
  hairColor?: string;
  bald?: boolean;
  beardStyle?: NpcBeardStyleId;
  faceStyle?: NpcFaceStyleId;
  outfitStyle?: OutfitStyleId;
  outfitColor?: string;
  accentColor?: string;
  skinColor?: string;
  bodyBuild?: NpcBodyBuildId;
  hatStyle?: NpcHatStyleId;
  heldItem?: NpcHeldItemId;
  accessory?: NpcAccessoryId;
  accessories?: NpcAccessoryId[];
  scale?: number;
  heightPercent?: number;
  visual?: DynamicVisualSpec;
  imageBase64?: string;
  spriteUrl?: string;
}

export const DEFAULT_APPEARANCE_MALE: CharacterAppearance = {
  hairStyle: 'spiky',
  hairColor: '#1f2937',
  faceStyle: 'bright_gentle',
  faceShape: 'round',
  browStyle: 'gentle',
  mouthStyle: 'soft_smile',
  eyeColor: '#2563eb',
  faceAccessory: 'none',
  outfitStyle: 'wanderer_martial',
  outfitColor: '#334155',
  outfitAccentColor: '#d97706',
  skinColor: '#fde2cf',
  hatStyle: 'none',
  heldItem: 'short_sword',
  heightPercent: 100,
  bodyShape: 'balanced',
  beardStyle: 'none',
};

export const DEFAULT_APPEARANCE_FEMALE: CharacterAppearance = {
  hairStyle: 'long_straight',
  hairColor: '#3b261a',
  faceStyle: 'bright_gentle',
  faceShape: 'oval',
  browStyle: 'thin',
  mouthStyle: 'soft_smile',
  eyeColor: '#2563eb',
  faceAccessory: 'none',
  outfitStyle: 'town_dress',
  outfitColor: '#9d174d',
  outfitAccentColor: '#d97706',
  skinColor: '#f7d0bc',
  hatStyle: 'none',
  heldItem: 'short_sword',
  heightPercent: 96,
  bodyShape: 'balanced',
  beardStyle: 'none',
};

export type CharacterProfession = 'adventurer' | 'farmer' | 'blacksmith';

export interface CharacterProfile {
  characterName: string;
  gender: CharacterGender;
  appearance?: CharacterAppearance;
  profession?: CharacterProfession;
}

export type SkillRarity = 'common' | 'rare' | 'epic' | 'mythic';

export type CoreSkillId =
  | 'shadow_clone'
  | 'necromancy_summon'
  | 'condensed_wind';

export type SkillId = CoreSkillId | (string & {});

export type KeywordVfxTag =
  | 'dragon'
  | 'fire'
  | 'ice'
  | 'thunder'
  | 'sword_qi'
  | 'palm'
  | 'heal'
  | 'poison'
  | 'wind';

export type KeywordVfxDelivery =
  | 'projectile'
  | 'area_burst'
  | 'area_dot'
  | 'strike'
  | 'heal_nova';

export type ModularShapeKind =
  | 'orb'
  | 'house'
  | 'tent'
  | 'tower'
  | 'pillar'
  | 'wall'
  | 'fence'
  | 'cage'
  | 'trap'
  | 'sword'
  | 'blade'
  | 'spear'
  | 'hammer'
  | 'bow'
  | 'arrow'
  | 'tree'
  | 'thorn'
  | 'rock'
  | 'flower'
  | 'dragon'
  | 'phoenix'
  | 'tiger'
  | 'wolf'
  | 'snake'
  | 'spirit';

export type ModularElementKind =
  | 'fire'
  | 'ice'
  | 'thunder'
  | 'poison'
  | 'earth'
  | 'water'
  | 'wind'
  | 'heal'
  | 'arcane';

export type ModularTrajectoryKind =
  | 'shoot'
  | 'sky_fall'
  | 'orbit'
  | 'erupt'
  | 'place';

export interface ModularStructureEntity {
  id: number;
  shape: ModularShapeKind;
  element: ModularElementKind;
  x: number;
  y: number;
  angle: number;
  width: number;
  radius: number;
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  isShelter: boolean;
  isBarrier: boolean;
  isCage: boolean;
  isTrap: boolean;
  regenHpPctPerSec: number;
  regenMpPctPerSec: number;
  damage: number;
  tickTimer: number;
  color: string;
  secondaryColor: string;
  glowColor: string;
  hitFlash: number;
  seed: number;
  trappedMonsterIds?: Set<number>;
}

export type SubSkillBehaviorType =
  | 'homing_projectiles'
  | 'flight_dash'
  | 'aoe_summon'
  | 'buff';

export type SubSkillHotkey = 'Z' | 'X' | 'V';

export interface SubSkillUnlockCondition {
  skillLevel?: number;
  casts?: number;
  label?: string;
}

export interface SubSkillDef {
  id: string;
  name: string;
  unlockCondition: SubSkillUnlockCondition;
  behaviorType: SubSkillBehaviorType;
  cooldown: number;
  mpCost: number;
  damageMultiplier: number;
  vfxDescription: string;
}

export type PlayerBuffKind =
  | 'stat'
  | 'shield'
  | 'reflect'
  | 'block'
  | 'counter'
  | 'haste'
  | 'unstoppable';

export interface ActivePlayerBuff {
  id: string;
  skillId: SkillId;
  name: string;
  life: number;
  maxLife: number;
  atkPct: number;
  atkSpdPct: number;
  spdPct: number;
  lifestealPct: number;
  manaStealPct?: number;
  buffKind?: PlayerBuffKind;
  shieldHp?: number;
  shieldMaxHp?: number;
  reflectPct?: number;
  blockPct?: number;
  blockStacks?: number;
  counterReducePct?: number;
  counterRadius?: number;
  counterDamage?: number;
  counterKnockback?: number;
  unstoppable?: boolean;
  color: string;
  glow: string;
}

export interface SubSkillHudEntry {
  subSkill: SubSkillDef;
  parentSkillId: SkillId;
  parentSkillName: string;
  unlocked: boolean;
  unlockReason: string;
  cooldownLeft: number;
  maxCooldown: number;
  boundHotkey: SubSkillHotkey | null;
  autoCombo: boolean;
}

export type DotEffectKind = 'burn' | 'poison' | 'bleed' | 'internal_injury';

export interface KeywordVfxProfile {
  tags: KeywordVfxTag[];
  primaryVisual?: KeywordVfxTag;
  delivery: KeywordVfxDelivery;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  colors?: string[];
  projectileCount?: number;
  durationSec?: number;
  summonKind?: 'clone' | 'spirit';
  buffStats?: {
    atkPct: number;
    atkSpdPct: number;
    spdPct: number;
    lifestealPct: number;
    manaStealPct?: number;
  };
  appliesSlow: boolean;
  slowPct?: number;
  slowDuration?: number;
  appliesSilence?: boolean;
  silenceDuration?: number;
  appliesBlind?: boolean;
  blindMissPct?: number;
  blindDuration?: number;
  appliesArmorBreak?: boolean;
  armorBreakPct?: number;
  armorBreakDuration?: number;
  appliesPoison: boolean;
  appliesKnockback: boolean;
  knockbackDist?: number;
  appliesPull?: boolean;
  pullStrength?: number;
  appliesStun?: boolean;
  stunKind?: 'stun' | 'freeze' | 'bind';
  stunDuration?: number;
  dotKind?: DotEffectKind;
  dotKinds?: DotEffectKind[];
  dotDuration?: number;
  appliesDash?: boolean;
  dashDistance?: number;
  appliesDragonRide?: boolean;
  dragonRideDuration?: number;
  appliesShield?: boolean;
  shieldPctMaxHp?: number;
  shieldDuration?: number;
  appliesReflect?: boolean;
  reflectPct?: number;
  reflectDuration?: number;
  appliesBlock?: boolean;
  blockPct?: number;
  blockStacks?: number;
  blockDuration?: number;
  appliesCounterStance?: boolean;
  counterReducePct?: number;
  counterDuration?: number;
  counterRadius?: number;
  counterKnockback?: number;
  appliesHaste?: boolean;
  hastePct?: number;
  hasteDuration?: number;
  appliesUnstoppable?: boolean;
  unstoppableDuration?: number;
  lifestealPct?: number;
  manaStealPct?: number;
  appliesPierce?: boolean;
  appliesExecute?: boolean;
  executeThresholdPct?: number;
  hasSummon?: boolean;
  appliesProtectVortex?: boolean;
  appliesFanBurst?: boolean;
  appliesBackSweep?: boolean;
  appliesDragonRain?: boolean;
  appliesPullItems?: boolean;
  pullToFront?: boolean;
  bindAfterPull?: boolean;
  appliesGiantDragonTrail?: boolean;
  followPlayer?: boolean;
  isToggleAura?: boolean;
  isMagnet?: boolean;
  shape?: ModularShapeKind;
  element?: ModularElementKind;
  trajectory?: ModularTrajectoryKind;
  isShelter?: boolean;
  isBarrier?: boolean;
  isCage?: boolean;
  isTrap?: boolean;
  structureHpPct?: number;
  regenHpPctPerSec?: number;
  regenMpPctPerSec?: number;
  hasExplicitVisual?: boolean;
  healsPlayer: boolean;
}

export interface MonsterDropEntry {
  itemId: string;
  chance: number;
}

export interface PublicMapSummary {
  id: string;
  name: string;
  file: string;
  description?: string;
  portal_pos?: { x: number; y: number };
  portalX?: number;
  portalY?: number;
}

export interface SkillTemplate {
  id: SkillId;
  name: string;
  shortDesc: string;
  vfxDescription?: string;
  fromItemId?: string;
  healAmount?: number;
  image?: string;
  color: string;
  glow: string;
  cooldown: number; // seconds
  mpCost: number;
  baseDamage: number;
  range: number;
  subSkills?: SubSkillDef[];
  icon:
    | 'wave'
    | 'burst'
    | 'bolt'
    | 'snow'
    | 'dagger'
    | 'vortex'
    | 'blink'
    | 'meteor'
    | 'clone'
    | 'skull'
    | 'wind';
}

export interface OwnedSkill {
  uid: string;
  skillId: SkillId;
  rarity: SkillRarity;
  level: number;
  bonusDmgPct: number;
}

export interface EquippedSlot {
  skill: OwnedSkill;
  cooldownLeft: number;
  maxCooldown: number;
}

export interface PickupNotice {
  id: number;
  name: string;
  rarity: SkillRarity;
  action: 'equipped' | 'upgraded' | 'stored' | 'equip_item';
  level: number;
  color: string;
}

export interface PillarObstacle {
  x: number;
  y: number;
  radius: number;
}

export type GravePropKind = 'tombstone' | 'dead_tree' | 'crypt' | 'fence' | 'boulder';

export interface GraveProp {
  id: number;
  kind: GravePropKind;
  x: number;
  y: number;
  radius: number;
  scale: number;
  variant: number;
  hasWisp?: boolean;
  wispColor?: string;
}

export type HeroPose = 'idle' | 'run' | 'windup' | 'strike' | 'cast';

export type StatKey = 'hp' | 'mp' | 'atk' | 'int' | 'def' | 'spd';

export interface PlayerStatsBreakdown {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  int: number;
  def: number;
  spd: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  aimAngle: number;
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
  level: number;
  xp: number;
  xpToNext: number;
  radius: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  invulnTimer: number;
  attackTimer: number;
  attackDuration: number;
  activeAttackStep: 0 | 1 | 2;
  attackCooldown: number;
  comboStep: 0 | 1 | 2;
  comboResetTimer: number;
  hitFlash: number;
  walkPhase: number;
  squashX: number;
  squashY: number;
  tilt: number;
  profession: CharacterProfession;
}

export type MonsterTier = 'normal' | 'elite' | 'sub_boss' | 'boss';
export type MonsterKind = 'raider' | 'captain';

export type MonsterAIState = 'patrol' | 'chase' | 'windup' | 'recover' | 'channel_heal';

export interface MonsterSpawnDef {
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
  isSparringDummy?: boolean;
}

export interface MonsterState {
  id: number;
  name: string;
  tier: MonsterTier;
  kind: MonsterKind;
  isBossSummon?: boolean;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  patrolTargetX: number;
  patrolTargetY: number;
  patrolWait: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  aiState: MonsterAIState;
  stateTimer: number;
  attackAnimTimer: number;
  attackAngle: number;
  attackRange: number;
  attackCooldown: number;
  hitFlash: number;
  slowTimer: number;
  chilledTimer: number;
  necroCursedTimer: number;
  isStunned?: boolean;
  stunTimer?: number;
  stunKind?: 'stun' | 'freeze' | 'bind';
  silenceTimer?: number;
  blindTimer?: number;
  blindMissPct?: number;
  armorBreakTimer?: number;
  armorBreakPct?: number;
  burnTimer?: number;
  poisonTimer?: number;
  bleedTimer?: number;
  internalInjuryTimer?: number;
  dotTickTimer?: number;
  dotDamagePerTick?: number;
  isTrainingDummy?: boolean;
  isSparringDummy?: boolean;
  dummyAttackTimer?: number;
  dummyTotalDamage?: number;
  dummyWindowDamage?: number;
  dummyWindowStart?: number;
  dummyLastHitAt?: number;
  dummyDps?: number;
  dummyIdleResetTimer?: number;
  dummyHealTimer?: number;
  walkPhase: number;
  alive: boolean;
  respawnTimer: number;
  tint: string;
  scale: number;
  hitsTakenSinceDrop: number;
  isCustomPlaced?: boolean;
  customCellKey?: string;
  drops?: MonsterDropEntry[];
  visual?: DynamicVisualSpec;
  // Sub-boss & Boss skill timers
  healCycleTimer: number;
  spinSwordTimer: number;
  summonSwarmTimer: number;
  boneAuraCastTimer: number;
  boneVolleyTimer: number;
}

export interface MonsterCorpse {
  id: number;
  tier: MonsterTier;
  kind: MonsterKind;
  name: string;
  x: number;
  y: number;
  facing: 1 | -1;
  scale: number;
  tint: string;
  radius: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackRange: number;
  life: number;
  maxLife: number;
  fallProg: number;
  killedByPlayer: boolean;
  summonTried: boolean;
}

export interface PlayerClone {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  radius: number;
  life: number;
  maxLife: number;
  walkPhase: number;
  hitFlash: number;
  tilt: number;
  squashX: number;
  squashY: number;
  isTemporary?: boolean;
  customTint?: string;
}

export interface SummonedMinion {
  id: number;
  tier: MonsterTier;
  kind: MonsterKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  attackRange: number;
  attackCooldown: number;
  attackAnimTimer: number;
  attackAngle: number;
  hitFlash: number;
  walkPhase: number;
  life: number;
  maxLife: number;
  scale: number;
  tint: string;
  soulCost: number;
  skills: string[];
  isTemporary?: boolean;
  isDead?: boolean;
  recalled?: boolean;
  healTimer?: number;
  specialTimer?: number;
  auraTimer?: number;
  auraBuffTimer?: number;
}

export type BoneMaterialType = 'white' | 'blue' | 'gold' | 'red';
export type BoneMaterials = Record<BoneMaterialType, number>;

export interface BossTelegraph {
  id: number;
  kind: 'line' | 'circle';
  x: number;
  y: number;
  angle: number;
  radius: number;
  length: number;
  width: number;
  elapsed: number;
  duration: number;
  color: string;
  damage: number;
  payload: 'spin_sword' | 'blood_bone_drop';
}

export interface DropVfxProfile {
  shake: boolean;
  shakeDuration: number;
  convergeDragons: boolean;
  dragonColors: string[];
  dragonCount: number;
  dragonScale: number;
  artStyle: 'ink_flame';
  cameraZoomOut: boolean;
  targetZoomFactor: number;
  flash: boolean;
  lightPillar: boolean;
  pillarColor: string;
}

export interface DroppedSkillOrb {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  skill?: OwnedSkill;
  equip?: EquipmentItem;
  boneType?: BoneMaterialType;
  hasLightPillar?: boolean;
  pillarActive?: boolean;
  pillarColor?: string;
  pillarBurstTimer?: number;
  age: number;
  life: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  tilt: number;
  scaleX: number;
  scaleY: number;
  alpha: number;
  tint: string;
  pose: HeroPose;
}

export interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  spread: number;
  life: number;
  maxLife: number;
  color: string;
  secondary: string;
  flip: boolean;
  heavy?: boolean;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spinAngle?: number;
  radius: number;
  damage: number;
  color: string;
  glow: string;
  life: number;
  maxLife: number;
  pierce: boolean;
  homing: boolean;
  isEnemy?: boolean;
  sourceMonsterId?: number;
  isAlly?: boolean;
  appliesExecute?: boolean;
  kind:
    | 'wave'
    | 'dagger'
    | 'enemy_spin_sword'
    | 'enemy_bone_shard'
    | 'ally_spin_sword'
    | 'arrow'
    | 'magic_bolt'
    | 'angel_wave'
    | 'keyword_vfx';
  vfxProfile?: KeywordVfxProfile;
  explodeRadius?: number;
  explodeDamage?: number;
  weaveAmp?: number;
  weaveFreq?: number;
  weavePhase?: number;
  hitIds: Set<number>;
  trail: { x: number; y: number }[];
}

export interface AreaEffect {
  id: number;
  kind:
    | 'burst'
    | 'thunder'
    | 'frost'
    | 'vortex'
    | 'meteor'
    | 'respawn'
    | 'blink_line'
    | 'necromancy'
    | 'cold_wind'
    | 'bone_aura_pulse'
    | 'blood_rain_burst'
    | 'ally_bone_spikes'
    | 'keyword_vfx';
  vfxProfile?: KeywordVfxProfile;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  angle?: number;
  length?: number;
  width?: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  delay: number;
  maxDelay?: number;
  triggered: boolean;
  color: string;
  tickTimer: number;
  seed?: number;
  appliesPull?: boolean;
  pullStrength?: number;
  appliesPullItems?: boolean;
  pullToFront?: boolean;
  bindAfterPull?: boolean;
  bindTriggered?: boolean;
  appliesDragonRain?: boolean;
  rainSpawnTimer?: number;
  isSpeedTrail?: boolean;
  isFanBurst?: boolean;
  followPlayer?: boolean;
  persistent?: boolean;
  toggleKey?: string;
  isMagnet?: boolean;
  appliesStun?: boolean;
  stunKind?: 'stun' | 'freeze' | 'bind';
  stunDuration?: number;
  appliesSilence?: boolean;
  silenceDuration?: number;
  appliesBlind?: boolean;
  blindMissPct?: number;
  blindDuration?: number;
  appliesArmorBreak?: boolean;
  armorBreakPct?: number;
  armorBreakDuration?: number;
  appliesExecute?: boolean;
  dotKind?: DotEffectKind;
  dotKinds?: DotEffectKind[];
  dotDuration?: number;
}

export type NpcKind =
  | 'gate_guard'
  | 'resident'
  | 'patrol_soldier'
  | 'farm_gatekeeper'
  | 'smithy_gatekeeper'
  | 'smithy_worker';
export type NpcArchetype =
  | 'elder'
  | 'child'
  | 'man'
  | 'woman'
  | 'thin'
  | 'fat'
  | 'soldier'
  | 'farmer'
  | 'smithy_guard'
  | 'miner';

export interface WorldNpc {
  id: number;
  kind: NpcKind;
  archetype?: NpcArchetype;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  radius: number;
  facing: 1 | -1;
  walkPhase: number;
  primaryColor: string;
  accentColor: string;
  scale?: number;
  // Gate guard combat fields
  attackCooldown: number;
  attackAnimTimer: number;
  attackAngle: number;
  // Resident patrol & proximity dialogue fields
  patrolTargetX: number;
  patrolTargetY: number;
  patrolWait: number;
  patrolRadius: number;
  speed: number;
  dialogues: string[];
  dialogueIndex: number;
  dialogueShowTimer: number;
  wasPlayerNear: boolean;
  // Patrol soldier fixed route
  patrolPath?: { x: number; y: number }[];
  patrolPathIndex?: number;
  // Inter-NPC interaction fields
  interChatCooldown?: number;
  interChatPartnerId?: number | null;
  // Custom Map Maker layered character appearance
  customGender?: CharacterGender;
  customAppearance?: NpcCustomAppearance;
  npcId?: string;
  shopId?: string;
  svgAppearance?: NpcAppearance;
  customParts?: CustomNpcPart[];
}

export interface GroundDecal {
  x: number;
  y: number;
  radius: number;
  kind: 'crater' | 'frost_mark' | 'scorch' | 'rune_burst';
  color: string;
  life: number;
  maxLife: number;
  angle: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity?: number;
  shape?: 'dot' | 'spark' | 'petal' | 'ring' | 'diamond';
  rot?: number;
  vrot?: number;
  additive?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export type EquipSlotKey =
  | 'leftHand'
  | 'rightHand'
  | 'armor'
  | 'helmet'
  | 'cape'
  | 'ring';

export type Handedness = '1h' | '2h';

export type WeaponKind =
  | 'short_sword'
  | 'long_sword'
  | 'great_sword'
  | 'greataxe'
  | 'spear'
  | 'bow'
  | 'staff'
  | 'small_shield'
  | 'heavy_shield'
  | 'spellbook';

export type EquipmentIcon =
  | 'sword'
  | 'long_sword'
  | 'great_sword'
  | 'spear'
  | 'bow'
  | 'axe'
  | 'staff'
  | 'shield'
  | 'heavy_shield'
  | 'book'
  | 'armor'
  | 'helmet'
  | 'cape'
  | 'ring';

export type GemType = 'ruby' | 'sapphire' | 'topaz' | 'amethyst' | 'emerald' | 'diamond';

export interface ForgeResources {
  gold: number;
  enhanceStones: number;
  ironIngots: number;
  craftScrolls: number;
  gems: Record<GemType, number>;
}

export type ForgeTab = 'craft' | 'enhance' | 'socket';
export type CraftCategory = 'weapon' | 'armor' | 'accessory' | 'other';

export interface ForgeActionResult {
  ok: boolean;
  kind: 'craft' | 'enhance' | 'socket' | 'unsocket';
  success: boolean;
  message: string;
  item?: EquipmentItem;
}

export interface EquipmentItem {
  uid: string;
  slot: EquipSlotKey;
  name: string;
  rarity: SkillRarity;
  statLabel: string;
  icon: EquipmentIcon;
  visualId: string;
  primaryColor: string;
  accentColor: string;
  catalogItemId?: string;
  image?: string;
  groundImage?: string;
  visual?: DynamicVisualSpec;
  description?: string;
  dropVfx?: string;
  itemType?: string;
  isSkillBook?: boolean;
  teachesSkillId?: SkillId;
  isConsumable?: boolean;
  healHp?: number;
  healMp?: number;
  handedness?: Handedness;
  weaponKind?: WeaponKind;
  bookTier?: BoneMaterialType;
  inscribedSkills?: (OwnedSkill | null)[];
  boneColors?: BoneMaterialType[];
  redGlow?: boolean;
  bonusHp?: number;
  bonusMp?: number;
  bonusAtk?: number;
  bonusInt?: number;
  bonusDef?: number;
  bonusSpd?: number;
  enhanceLevel?: number;
  socketedGems?: (GemType | null)[];
}

export type CameraViewMode = 'topdown' | 'firstperson';
export type GameZone = 'graveyard' | 'citadel' | 'farm' | 'smithy' | 'training' | 'custom';

export type EditorMode = 'overlay' | 'blank';
export type EditorCategory = 'tree' | 'wall' | 'npc' | 'monster' | 'portal';
export type EditorTool = 'erase' | EditorCategory;

export interface EditorBrush {
  tool: EditorTool;
  variant: string;
  portalTarget: GameZone;
}

export interface EditorPlacedItem {
  c: number;
  r: number;
  t: EditorCategory;
  k: string;
  name?: string;
  to?: GameZone;
  targetMapRaw?: string;
  targetX?: number;
  targetY?: number;
  drops?: MonsterDropEntry[];
  dialogues?: string[];
  npcId?: string;
  shopId?: string;
  npcAppearance?: NpcCustomAppearance;
  svgAppearance?: NpcAppearance;
  customParts?: CustomNpcPart[];
  visual?: DynamicVisualSpec;
}

export interface EditorMapJson {
  v: 1;
  m: EditorMode;
  z: GameZone;
  cs: number;
  w: number;
  h: number;
  name?: string;
  spawn?: { c: number; r: number };
  tiles?: DynamicTileSpec[];
  npcCustomParts?: CustomNpcPart[];
  items: EditorPlacedItem[];
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  level: number;
  xp: number;
  xpToNext: number;
  statPoints: number;
  effectiveStats: PlayerStatsBreakdown;
  allocatedStats: Record<StatKey, number>;
  kills: number;
  dropsCollected: number;
  aliveMonsters: number;
  totalMonsters: number;
  dashCooldownLeft: number;
  dashMaxCooldown: number;
  slots: (EquippedSlot | null)[];
  bookSlots: (EquippedSlot | null)[];
  maxSlots: number;
  bag: OwnedSkill[];
  equipment: EquipmentItem[];
  equippedGear: Record<EquipSlotKey, EquipmentItem | null>;
  equipBag: EquipmentItem[];
  pendingOffer: OwnedSkill | null;
  pendingOffers: OwnedSkill[];
  pendingQueueCount: number;
  recentNotice: PickupNotice | null;
  playerDead: boolean;
  viewMode: CameraViewMode;
  matchElapsed: number;
  subBossSpawned: boolean;
  subBossAlive: boolean;
  subBossCountdown: number;
  bossSpawned: boolean;
  bossAlive: boolean;
  bossCountdown: number;
  boneAuraActive: boolean;
  heavyShieldActive: boolean;
  activeToggleSkillIds?: string[];
  soulUsed: number;
  soulMax: number;
  deadMinionsCount: number;
  recalledMinionsCount: number;
  activeMinionsCount: number;
  resurrectMpCost: number;
  minions: SummonedMinion[];
  zone: GameZone;
  isSafeZone: boolean;
  cameraFreePan: boolean;
  forgeResources: ForgeResources;
  boneMaterials: BoneMaterials;
  nearBlacksmith: boolean;
  nearGoddessStatue?: boolean;
  forgeOpenSeq: number;
  onlineCount?: number;
  coopConnected?: boolean;
  coopStatus?: 'disconnected' | 'connecting' | 'connected' | 'reconnecting';
  graveyardConquered?: boolean;
  graveyardKilledCount?: number;
  graveyardTotalTargets?: number;
  graveyardSubBossDefeated?: boolean;
  graveyardBossDefeated?: boolean;
  graveyardFogPct?: number;
  cutscenePhase?: 'none' | 'boss_quake' | 'victory_soldiers' | 'victory_villagers' | 'construction';
  cutsceneBanner?: string;
  angelSwordEquipped?: boolean;
  angelSwordAvailableOnGround?: boolean;
  nearAngelSword?: boolean;
  angelWingsCooldownLeft?: number;
  angelWingsMaxCooldown?: number;
  profession: CharacterProfession;
  farmGateNotice?: {
    id: number;
    npcName: string;
    message: string;
    npcId?: string;
    npcAppearance?: NpcAppearance;
    npcCustomParts?: CustomNpcPart[];
    isPortalNotice?: boolean;
  } | null;
  editorActive?: boolean;
  editorMode?: EditorMode;
  editorItemCount?: number;
  showCoordGrid?: boolean;
  playerTileX?: number;
  playerTileY?: number;
  activeCellSize?: number;
  skillCastCounts?: Record<string, number>;
  subSkillBindings?: Partial<Record<SubSkillHotkey, string>>;
  subSkillAutoCombo?: Record<string, boolean>;
  subSkills?: SubSkillHudEntry[];
  activeBuffs?: ActivePlayerBuff[];
  shieldHp?: number;
  shieldMaxHp?: number;
  isFlying?: boolean;
  nearBookshelf?: boolean;
  bookshelfOpenSeq?: number;
  giangLongOwned?: boolean;
  giangLongUltimateChargedSubs?: string[];
  giangLongUltimateReady?: boolean;
  bookshelfSkills?: {
    skillId: SkillId;
    name: string;
    shortDesc: string;
    color: string;
    rarity: SkillRarity;
    icon: SkillTemplate['icon'];
    image?: string;
    learned: boolean;
    equippedSlotIndex: number | null;
    isManual: boolean;
    subSkillCount: number;
  }[];
}

export interface TeleportMapData {
  zone: GameZone;
  worldW: number;
  worldH: number;
  conquered: boolean;
  fogCols: number;
  fogRows: number;
  fogCellSize: number;
  fogBits: string;
  playerX: number;
  playerY: number;
  gateX: number;
  gateY: number;
  obstacles: { x: number; y: number; r: number }[];
  markers: {
    x: number;
    y: number;
    kind: 'sub_boss' | 'boss' | 'statue' | 'forge' | 'portal';
    label: string;
  }[];
}

export interface CompactEquipVisual {
  slot: EquipSlotKey;
  visualId: string;
  icon: EquipmentIcon;
  primaryColor: string;
  accentColor: string;
  weaponKind?: WeaponKind;
  handedness?: Handedness;
  boneColors?: BoneMaterialType[];
  redGlow?: boolean;
}

export interface RemoteMinionState {
  id: number;
  tier: MonsterTier;
  kind: MonsterKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  radius: number;
  scale: number;
  tint: string;
}

export interface RemotePlayerState {
  uid: string;
  name: string;
  gender: CharacterGender;
  appearance?: CharacterAppearance;
  level: number;
  zone: GameZone;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  pose: HeroPose;
  walkPhase: number;
  hp: number;
  maxHp: number;
  isBusyPanel?: boolean;
  castColor?: string;
  castTimer?: number;
  equipped: Partial<Record<EquipSlotKey, CompactEquipVisual | null>>;
  minions: RemoteMinionState[];
  chatText?: string;
  chatExpiresAt?: number;
}

export interface OnlinePlayerSummary {
  uid: string;
  name: string;
  gender: CharacterGender;
  level: number;
  zone: GameZone;
  hp: number;
  maxHp: number;
}

export interface WorldChatMessage {
  id: string;
  uid: string;
  name: string;
  gender: CharacterGender;
  zone: GameZone;
  text: string;
  timestamp: number;
}

export interface ServerMonsterSnapshot {
  id: number;
  name: string;
  tier: MonsterTier;
  kind: MonsterKind;
  isBossSummon?: boolean;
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
  tint: string;
  scale: number;
}

export interface CoopWorldSnapshot {
  channel: string;
  selfUid: string;
  players: RemotePlayerState[];
  monsters: ServerMonsterSnapshot[];
  subBossCountdown: number;
  bossCountdown: number;
  chatHistory: WorldChatMessage[];
}

