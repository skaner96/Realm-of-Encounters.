export type UnitClass = 'infantry' | 'lancer' | 'cavalry' | 'mage' | 'cleric' | 'boss';
export type TerrainType = 'grass' | 'forest' | 'hill' | 'fort' | 'water' | 'bridge';
export type SkillRarity = 'common' | 'rare' | 'epic' | 'ssr';
export type SkillCategory = 'attack' | 'magic' | 'support' | 'passive';
export type SkillAoe = 'single' | 'cross' | 'square3' | 'ally_aoe' | 'self';

export interface SkillAffix {
  key: 'atkPct' | 'defPct' | 'lifesteal' | 'crit' | 'range' | 'cdReduce' | 'advantagePct';
  label: string;
  value: number;
}

export interface SkillTemplate {
  id: string;
  name: string;
  rarity: SkillRarity;
  category: SkillCategory;
  description: string;
  power: number; // multiplier for attack/magic, or flat % heal for support
  range: number; // 0 = self, 1 = melee, 2-3 = ranged
  cooldown: number;
  aoe: SkillAoe;
  effectTag?:
    | 'armor_break'
    | 'double_hit'
    | 'slow'
    | 'lifesteal_40'
    | 'heal'
    | 'buff_atk'
    | 'buff_def'
    | 'buff_move'
    | 'counter_plus'
    | 'soul_siphon'
    | 'solo_fury'
    | 'fort_wall'
    | 'hunter'
    | 'quick_charge'
    | 'loot_luck';
  color: string;
}

export interface SkillInstance {
  uid: string;
  templateId: string;
  level: number;
  affix: SkillAffix | null;
  source: 'starter' | 'drop' | 'gacha';
  obtainedAt: number;
}

export interface HeroSave {
  id: string;
  name: string;
  title: string;
  unitClass: UnitClass;
  level: number;
  xp: number;
  portraitUrl: string | null; // null renders custom SVG crest
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseMove: number;
  baseRange: number;
  equippedSkillUids: (string | null)[]; // 4 completely free slots
}

export interface BattleUnit {
  id: string;
  templateId: string;
  name: string;
  faction: 'player' | 'enemy';
  unitClass: UnitClass;
  isBoss?: boolean;
  portraitUrl: string | null;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  move: number;
  range: number;
  level: number;
  skills: SkillInstance[];
  cooldowns: Record<string, number>;
  acted: boolean;
  moved: boolean;
  buffs: {
    atkTurns: number;
    defTurns: number;
    moveTurns: number;
    slowTurns: number;
    armorBreakTurns: number;
  };
  dropRarityBoost?: number;
}

export interface StageDefinition {
  id: number;
  name: string;
  subtitle: string;
  recommendedPower: number;
  grid: TerrainType[][];
  playerSpawns: [number, number][];
  enemies: {
    id: string;
    name: string;
    unitClass: UnitClass;
    level: number;
    hp: number;
    atk: number;
    def: number;
    move: number;
    range: number;
    row: number;
    col: number;
    isBoss?: boolean;
    skillTemplateIds: string[];
  }[];
  rewards: {
    gold: number;
    gems: number;
    tickets: number;
    guaranteedDropRarity?: SkillRarity;
  };
}

export interface LootItem {
  id: string;
  row: number;
  col: number;
  kind: 'skill' | 'gems' | 'ticket';
  skill?: SkillInstance;
  amount?: number;
  collected: boolean;
}

export interface FloatingText {
  id: string;
  row: number;
  col: number;
  text: string;
  color: string;
}

export interface CombatForecast {
  attackerName: string;
  defenderName: string;
  skillName: string | null;
  damage: number;
  counterDamage: number;
  canCounter: boolean;
  advantage: 'up' | 'down' | 'neutral';
  terrainDefPct: number;
  isHeal: boolean;
  healAmount: number;
  aoeCount: number;
}

export interface PlayerSave {
  schemaVersion?: number;
  playerId: string;
  playerName: string;
  gold: number;
  gems: number;
  tickets: number;
  pityCounter: number; // hits SSR at 30
  totalPulls: number;
  clearedStageIds: number[];
  bestEndlessFloor: number;
  heroes: HeroSave[];
  vault: SkillInstance[];
}

export interface SrpgLeaderboardEntry {
  playerId: string;
  playerName: string;
  power: number;
  bestFloor: number;
  ssrCount: number;
  clearedStages: number;
  updatedAt: number;
}
