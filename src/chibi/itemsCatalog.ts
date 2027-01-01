import { sanitizeDynamicImageSrc } from './dynamicRenderer.ts';
import { registerDynamicSkillTemplate, unregisterDynamicSkillTemplate, RARITY_INFO } from './skills.ts';
import { readCustomManualStore, type CustomManualJson } from './customManuals.ts';
import type {
  DropVfxProfile,
  DynamicVisualSpec,
  EquipSlotKey,
  EquipmentIcon,
  EquipmentItem,
  Handedness,
  KeywordVfxDelivery,
  KeywordVfxProfile,
  KeywordVfxTag,
  PublicMapSummary,
  SkillId,
  SkillRarity,
  SkillTemplate,
  SubSkillBehaviorType,
  SubSkillDef,
  SubSkillUnlockCondition,
  WeaponKind,
} from './types.ts';

export interface CatalogItemStats {
  hp?: number;
  mp?: number;
  atk?: number;
  int?: number;
  def?: number;
  spd?: number;
  healHp?: number;
  healMp?: number;
  mpCost?: number;
  cooldown?: number;
  baseDamage?: number;
  healAmount?: number;
  range?: number;
}

export interface CatalogItemDef {
  id: string;
  name: string;
  type: string;
  slot?: EquipSlotKey;
  weaponKind?: WeaponKind;
  handedness?: Handedness;
  rarity: SkillRarity;
  image?: string;
  groundImage?: string;
  visual?: DynamicVisualSpec;
  stats?: CatalogItemStats;
  description: string;
  dropVfx?: string;
  subSkills?: SubSkillDef[];
}

const baseCatalogMap = new Map<string, CatalogItemDef>();
const catalogMap = new Map<string, CatalogItemDef>();
let catalogLoaded = false;
let catalogPromise: Promise<CatalogItemDef[]> | null = null;
let mapsIndexCache: PublicMapSummary[] | null = null;
let catalogUidCounter = 1;

export function normalizeVietnamese(text: string): string {
  return text
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const KEYWORD_RULES: { tag: KeywordVfxTag; patterns: string[] }[] = [
  {
    tag: 'dragon',
    patterns: [
      'rong',
      'giang long',
      'hoa long',
      'doc long',
      'thanh long',
      'bach long',
      'hac long',
      'kim long',
      'cuu long',
      'thang long',
      'long quyen',
      'long chuong',
      'long tram',
    ],
  },
  { tag: 'fire', patterns: ['lua', 'hoa', 'chay', 'thieu dot', 'nham thach', 'phuong hoang', 'no tung'] },
  { tag: 'ice', patterns: ['bang', 'tuyet', 'han', 'dong cung', 'suong gia', 'lanh'] },
  { tag: 'thunder', patterns: ['sam', 'set', 'loi', 'dien', 'thien loi', 'sam set'] },
  { tag: 'sword_qi', patterns: ['kiem khi', 'kiem', 'tram', 'dao khi', 'cuong phong tram', 'xuyen pha'] },
  { tag: 'palm', patterns: ['chuong luc', 'chuong', 'noi cong', 'xung kich', 'day lui', 'quyen'] },
  { tag: 'heal', patterns: ['hoi mau', 'tri thuong', 'hoi xuan', 'sinh luc', 'hoi phuc', 'hoa sen', 'chua lanh'] },
  { tag: 'poison', patterns: ['doc', 'chuong khi', 'suong doc', 'rut mau', 'an mon', 'nhiem doc'] },
  { tag: 'wind', patterns: ['gio', 'phong', 'loc', 'cuong phong', 'bao'] },
];

const TAG_COLORS: Record<KeywordVfxTag, { primary: string; secondary: string; glow: string }> = {
  dragon: { primary: '#fbbf24', secondary: '#ef4444', glow: '#fef08a' },
  fire: { primary: '#f97316', secondary: '#ef4444', glow: '#fed7aa' },
  ice: { primary: '#38bdf8', secondary: '#67e8f9', glow: '#e0f2fe' },
  thunder: { primary: '#facc15', secondary: '#60a5fa', glow: '#fef9c3' },
  sword_qi: { primary: '#fb7185', secondary: '#f8fafc', glow: '#fecdd3' },
  palm: { primary: '#c084fc', secondary: '#f472b6', glow: '#f3e8ff' },
  heal: { primary: '#10b981', secondary: '#6ee7b7', glow: '#d1fae5' },
  poison: { primary: '#22c55e', secondary: '#a855f7', glow: '#bbf7d0' },
  wind: { primary: '#22d3ee', secondary: '#a5f3fc', glow: '#ecfeff' },
};

const COLOR_KEYWORDS_VI: { pattern: RegExp; color: string }[] = [
  { pattern: /\b(vang|kim|hoang)\b/, color: '#facc15' },
  { pattern: /\b(xanh duong|xanh lam|lam|bang|thien thanh|thien)\b/, color: '#38bdf8' },
  { pattern: /\b(xanh luc|xanh la|luc|ngoc|doc)\b/, color: '#22c55e' },
  { pattern: /\b(xanh)\b/, color: '#38bdf8' },
  { pattern: /\b(do|huyet|hoa|lua|hong lien)\b/, color: '#ef4444' },
  { pattern: /\b(cam|nham thach)\b/, color: '#f97316' },
  { pattern: /\b(tim|tu|huyen|am)\b/, color: '#c084fc' },
  { pattern: /\b(trang|bach|tuyet|ngan)\b/, color: '#f8fafc' },
  { pattern: /\b(den|hac)\b/, color: '#94a3b8' },
];

function extractVietnameseColors(norm: string): string[] {
  const found: string[] = [];
  for (const rule of COLOR_KEYWORDS_VI) {
    if (rule.pattern.test(norm) && !found.includes(rule.color)) {
      found.push(rule.color);
    }
  }
  return found;
}

function extractProjectileCount(norm: string): number | undefined {
  const dragonCount = parseDragonCountFromVietnamese(norm);
  if (dragonCount > 0) return dragonCount;
  const m = norm.match(
    /(\d+)\s*(?:luong|tia|mui|kiem khi|kiem|chuong|linh thu|qua cau|vien|con|dao|phong|luot)/
  );
  if (m) {
    const n = parseInt(m[1], 10);
    if (Number.isFinite(n) && n >= 1) return Math.min(8, n);
  }
  return undefined;
}

function extractDurationSeconds(norm: string): number | undefined {
  const m = norm.match(/(\d+(?:[.,]\d+)?)\s*(?:giay|s\b)/);
  if (m) {
    const val = parseFloat(m[1].replace(',', '.'));
    if (Number.isFinite(val) && val >= 0.8 && val <= 30) return val;
  }
  return undefined;
}

function extractPercentAfterKeywords(norm: string, keywords: string[], fallback: number): number {
  for (const kw of keywords) {
    const idx = norm.indexOf(kw);
    if (idx === -1) continue;
    const windowStr = norm.slice(Math.max(0, idx - 18), Math.min(norm.length, idx + 32));
    const m = windowStr.match(/(\d+)\s*%/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > 0) return Math.min(120, n);
    }
    return fallback;
  }
  return 0;
}

export function parseVfxFromVietnameseDesc(description: string, title = ''): KeywordVfxProfile {
  const norm = normalizeVietnamese(`${title} ${description}`);
  const tags: KeywordVfxTag[] = [];

  for (const rule of KEYWORD_RULES) {
    if (rule.patterns.some((pat) => norm.includes(pat))) {
      tags.push(rule.tag);
    }
  }

  if (tags.length === 0) {
    tags.push('palm');
  }

  const hasHeal = tags.includes('heal');
  const hasPoison = tags.includes('poison');
  const hasIce = tags.includes('ice');
  const hasThunder = tags.includes('thunder');
  const hasSwordQi = tags.includes('sword_qi');
  const hasDragon = tags.includes('dragon');
  const hasFire = tags.includes('fire');
  const hasWind = tags.includes('wind');
  const hasPalm = tags.includes('palm');

  const isAreaWording =
    norm.includes('vung') ||
    norm.includes('mat dat') ||
    norm.includes('bao') ||
    norm.includes('xung quanh') ||
    norm.includes('mu mit') ||
    norm.includes('lien tuc');

  let delivery: KeywordVfxDelivery = 'area_burst';
  if (hasHeal && !hasSwordQi && !hasThunder) {
    delivery = 'heal_nova';
  } else if (hasSwordQi || (hasDragon && !isAreaWording && !hasPoison) || norm.includes('lao thang') || norm.includes('phong ra') || norm.includes('ban ra') || norm.includes('truy duoi')) {
    delivery = 'projectile';
  } else if (hasThunder) {
    delivery = 'strike';
  } else if (hasPoison || (hasIce && isAreaWording) || (hasFire && isAreaWording) || (hasWind && isAreaWording)) {
    delivery = 'area_dot';
  } else if (hasPalm || hasFire || hasDragon) {
    delivery = 'area_burst';
  }

  // Pick visual colors prioritizing elemental/distinctive tags
  const colorPriority: KeywordVfxTag[] = [
    'thunder',
    'ice',
    'poison',
    'heal',
    'fire',
    'dragon',
    'sword_qi',
    'wind',
    'palm',
  ];
  const primaryTag =
    tags.find((t) => t !== 'dragon' && t !== 'palm') ??
    colorPriority.find((t) => tags.includes(t)) ??
    tags[0];
  const secondaryTag = tags.find((t) => t !== primaryTag) ?? primaryTag;

  const pPalette = TAG_COLORS[primaryTag];
  const sPalette = TAG_COLORS[secondaryTag];
  const parsedColors = extractVietnameseColors(norm);

  const primaryColor = parsedColors[0] ?? pPalette.primary;
  const secondaryColor =
    parsedColors[1] ?? (secondaryTag !== primaryTag ? sPalette.primary : pPalette.secondary);
  const glowColor = parsedColors[0] ? `${parsedColors[0]}` : pPalette.glow;

  const atkPct = extractPercentAfterKeywords(
    norm,
    ['sat thuong', 'cong kich', 'atk', 'uy luc', 'chi mang'],
    22
  );
  const atkSpdPct = extractPercentAfterKeywords(
    norm,
    ['toc danh', 'xuat chieu', 'nhanh hon', 'cuong phong'],
    25
  );
  const spdPct = extractPercentAfterKeywords(
    norm,
    ['toc chay', 'toc do di chuyen', 'than phap', 'nhe nhang'],
    20
  );
  const lifestealPct = extractPercentAfterKeywords(
    norm,
    ['hut mau', 'hut sinh luc', 'huyet', 'hoi sinh luc'],
    12
  );

  const summonKind: 'clone' | 'spirit' =
    norm.includes('phan than') || norm.includes('ban sao') || norm.includes('hinh bong')
      ? 'clone'
      : 'spirit';

  return {
    tags,
    delivery,
    primaryColor,
    secondaryColor,
    glowColor,
    colors: parsedColors.length > 0 ? parsedColors : [primaryColor, secondaryColor],
    projectileCount: extractProjectileCount(norm),
    durationSec: extractDurationSeconds(norm),
    summonKind,
    buffStats: {
      atkPct: atkPct || (atkSpdPct === 0 && spdPct === 0 && lifestealPct === 0 ? 20 : 0),
      atkSpdPct,
      spdPct,
      lifestealPct,
    },
    appliesSlow: hasIce || hasWind || norm.includes('lam cham') || norm.includes('dong bang'),
    appliesPoison: hasPoison,
    appliesKnockback: hasPalm || hasDragon || norm.includes('day lui') || norm.includes('xung kich'),
    healsPlayer: hasHeal,
  };
}

function parseDragonCountFromVietnamese(norm: string): number {
  const digitMatch = norm.match(/(\d+)\s*(?:con\s+|luong\s+|than\s+|dai\s+)?rong/);
  if (digitMatch) {
    const n = parseInt(digitMatch[1], 10);
    if (Number.isFinite(n) && n >= 1) {
      return Math.min(12, n);
    }
  }
  const wordPairs: [RegExp, number][] = [
    [/\b(?:cuu long|chin\s+(?:con\s+)?rong|9\s*long)\b/, 9],
    [/\b(?:thap long|muoi\s+(?:con\s+)?rong)\b/, 10],
    [/\b(?:bat long|tam\s+(?:con\s+)?rong)\b/, 8],
    [/\b(?:that long|bay\s+(?:con\s+)?rong)\b/, 7],
    [/\b(?:luc long|sau\s+(?:con\s+)?rong)\b/, 6],
    [/\b(?:ngu long|nam\s+(?:con\s+)?rong)\b/, 5],
    [/\b(?:tu long|bon\s+(?:con\s+)?rong)\b/, 4],
    [/\b(?:tam long|ba\s+(?:con\s+)?rong)\b/, 3],
    [/\b(?:song long|nhi long|hai\s+(?:con\s+)?rong|cap\s+rong)\b/, 2],
    [/\b(?:doc long|nhat long|mot\s+(?:con\s+)?rong)\b/, 1],
  ];
  for (const [re, count] of wordPairs) {
    if (re.test(norm)) return count;
  }
  return 0;
}

export function parseDropVfxFromVietnameseText(
  dropVfxText: string | undefined,
  rarity: SkillRarity = 'common'
): DropVfxProfile | null {
  if (!dropVfxText || typeof dropVfxText !== 'string' || !dropVfxText.trim()) {
    return null;
  }
  const norm = normalizeVietnamese(dropVfxText);
  const shake =
    norm.includes('rung chuyen') ||
    norm.includes('rung lac') ||
    norm.includes('dia chan');
  const parsedCount = parseDragonCountFromVietnamese(norm);
  const convergeDragons =
    parsedCount > 0 ||
    norm.includes('rong bay') ||
    norm.includes('hoi tu') ||
    norm.includes('rong vang') ||
    norm.includes('rong do') ||
    norm.includes('rong lua') ||
    norm.includes('cuu long');
  const flash =
    norm.includes('loe sang') ||
    norm.includes('anh sang') ||
    norm.includes('chop sang') ||
    norm.includes('bung no');
  const lightPillar =
    flash ||
    norm.includes('cot sang') ||
    norm.includes('cot anh sang') ||
    norm.includes('chieu xuong');

  if (!shake && !convergeDragons && !flash && !lightPillar) {
    return null;
  }

  const dragonCount = convergeDragons
    ? parsedCount > 0
      ? parsedCount
      : rarity === 'mythic'
        ? 6
        : rarity === 'epic'
          ? 4
          : 3
    : 0;

  let dragonScale = 1.05;
  if (norm.includes('khong lo') || norm.includes('vi dai') || norm.includes('thien menh')) {
    dragonScale = 1.55;
  } else if (norm.includes('co lon') || norm.includes('sieu lon') || norm.includes('dai long') || norm.includes('to lon')) {
    dragonScale = 1.38;
  } else if (dragonCount >= 9) {
    dragonScale = 1.28;
  }

  const dragonColors: string[] = [];
  if (norm.includes('vang') || norm.includes('kim')) dragonColors.push('#facc15');
  if (norm.includes('do') || norm.includes('huyet') || norm.includes('hoa') || norm.includes('lua')) {
    dragonColors.push('#ef4444');
  }
  if (norm.includes('xanh') || norm.includes('bang') || norm.includes('loi')) dragonColors.push('#38bdf8');
  if (dragonColors.length === 0) {
    if (rarity === 'mythic') dragonColors.push('#ef4444', '#facc15');
    else if (rarity === 'epic') dragonColors.push('#facc15', '#ef4444');
    else if (rarity === 'rare') dragonColors.push('#38bdf8', '#facc15');
    else dragonColors.push('#f8fafc', '#facc15');
  } else if (dragonColors.length === 1) {
    dragonColors.push(dragonColors[0] === '#facc15' ? '#ef4444' : '#facc15');
  }

  const pillarColor =
    rarity === 'mythic'
      ? '#ef4444'
      : rarity === 'epic'
        ? '#facc15'
        : rarity === 'rare'
          ? '#60a5fa'
          : '#f8fafc';

  const cameraZoomOut = convergeDragons || (shake && flash);

  return {
    shake,
    shakeDuration: shake ? (norm.includes('du doi') || norm.includes('manh') ? 2.0 : 1.75) : 0,
    convergeDragons,
    dragonColors,
    dragonCount,
    dragonScale,
    artStyle: 'ink_flame',
    cameraZoomOut,
    targetZoomFactor: 0.65,
    flash,
    lightPillar,
    pillarColor,
  };
}

function chooseSkillIcon(profile: KeywordVfxProfile): SkillTemplate['icon'] {
  if (profile.tags.includes('thunder')) return 'bolt';
  if (profile.tags.includes('ice')) return 'snow';
  if (profile.tags.includes('fire') || profile.tags.includes('dragon')) return 'meteor';
  if (profile.tags.includes('sword_qi')) return 'wave';
  if (profile.tags.includes('wind')) return 'wind';
  if (profile.tags.includes('poison')) return 'vortex';
  if (profile.tags.includes('heal')) return 'burst';
  return 'burst';
}

export function isSkillBookId(itemId: string): boolean {
  return itemId.startsWith('mat_tich_');
}

export function getSkillIdForBook(itemId: string): SkillId {
  return itemId.startsWith('mat_tich_') ? itemId.slice('mat_tich_'.length) : itemId;
}

function stripBookPrefix(name: string): string {
  return name.replace(/^Bí\s*kíp\s*[:\-–]\s*/i, '').trim() || name;
}

const VALID_BEHAVIOR_TYPES = new Set<SubSkillBehaviorType>([
  'homing_projectiles',
  'flight_dash',
  'aoe_summon',
  'buff',
]);

function normalizeBehaviorType(raw: unknown, vfxDesc: string): SubSkillBehaviorType {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase() as SubSkillBehaviorType;
    if (VALID_BEHAVIOR_TYPES.has(clean)) return clean;
  }
  const norm = normalizeVietnamese(vfxDesc);
  if (norm.includes('bay len') || norm.includes('khong trung') || norm.includes('luot nhanh') || norm.includes('xuyen dia hinh')) {
    return 'flight_dash';
  }
  if (norm.includes('trieu hoi') || norm.includes('phan than') || norm.includes('linh thu') || norm.includes('dien rong')) {
    return 'aoe_summon';
  }
  if (norm.includes('toc danh') || norm.includes('hut mau') || norm.includes('cuong hoa') || norm.includes('vong sang')) {
    return 'buff';
  }
  return 'homing_projectiles';
}

function parseUnlockCondition(raw: unknown, fallbackIndex: number): SubSkillUnlockCondition {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    const lvlRaw = obj.skill_level ?? obj.skillLevel ?? obj.level;
    const castsRaw = obj.casts ?? obj.cast_count ?? obj.castCount ?? obj.uses;
    const labelRaw = typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : undefined;
    const skillLevel =
      typeof lvlRaw === 'number' && Number.isFinite(lvlRaw) && lvlRaw >= 1
        ? Math.floor(lvlRaw)
        : undefined;
    const casts =
      typeof castsRaw === 'number' && Number.isFinite(castsRaw) && castsRaw >= 1
        ? Math.floor(castsRaw)
        : undefined;
    if (skillLevel !== undefined || casts !== undefined) {
      return { skillLevel, casts, label: labelRaw };
    }
  }
  if (typeof raw === 'string' && raw.trim()) {
    const label = raw.trim();
    const norm = normalizeVietnamese(label);
    const lvMatch = norm.match(/(?:cap|lv\.?|level)\s*(\d+)/);
    const castMatch = norm.match(/(\d+)\s*(?:lan|thi trien|chieu|cast)/);
    const skillLevel = lvMatch ? Math.max(1, parseInt(lvMatch[1], 10)) : undefined;
    const casts = castMatch ? Math.max(1, parseInt(castMatch[1], 10)) : undefined;
    return {
      ...(skillLevel !== undefined ? { skillLevel } : {}),
      ...(casts !== undefined ? { casts } : {}),
      label,
    };
  }
  // Sensible progressive fallback if omitted
  return fallbackIndex === 0 ? { skillLevel: 1 } : { casts: fallbackIndex * 3 };
}

export function formatSubSkillUnlockCondition(cond: SubSkillUnlockCondition): string {
  if (cond.label) return cond.label;
  const parts: string[] = [];
  if (cond.skillLevel && cond.skillLevel > 1) parts.push(`Đạt Lv.${cond.skillLevel}`);
  if (cond.casts && cond.casts > 0) parts.push(`Thi triển ${cond.casts} lần`);
  if (parts.length === 0) return 'Mở khóa ngay ở Lv.1';
  return parts.join(' hoặc ');
}

export function evaluateSubSkillUnlock(
  cond: SubSkillUnlockCondition,
  skillLevel: number,
  castCount: number
): { unlocked: boolean; progressText: string } {
  const reqLevel = cond.skillLevel ?? null;
  const reqCasts = cond.casts ?? null;
  if (reqLevel === null && reqCasts === null) {
    return { unlocked: true, progressText: 'Đã mở khóa' };
  }
  if (reqLevel === 1 && reqCasts === null) {
    return { unlocked: true, progressText: 'Đã mở khóa' };
  }
  const byLevel = reqLevel !== null && skillLevel >= reqLevel;
  const byCasts = reqCasts !== null && castCount >= reqCasts;
  const unlocked = byLevel || byCasts;
  if (unlocked) {
    return { unlocked: true, progressText: 'Đã mở khóa' };
  }
  const progressParts: string[] = [];
  if (reqLevel !== null && reqLevel > 1) progressParts.push(`Lv.${skillLevel}/${reqLevel}`);
  if (reqCasts !== null) progressParts.push(`${Math.min(castCount, reqCasts)}/${reqCasts} lần`);
  return {
    unlocked: false,
    progressText: `${formatSubSkillUnlockCondition(cond)} (${progressParts.join(' · ')})`,
  };
}

function parseSubSkillsList(raw: unknown, parentId: string): SubSkillDef[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const result: SubSkillDef[] = [];
  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const obj = entry as Record<string, unknown>;
    const rawId = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `${parentId}_sub_${idx + 1}`;
    const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : `Chiêu phụ ${idx + 1}`;
    const vfxDescription =
      typeof (obj.vfx_description ?? obj.vfxDescription ?? obj.description) === 'string'
        ? String(obj.vfx_description ?? obj.vfxDescription ?? obj.description).trim()
        : name;
    const behaviorType = normalizeBehaviorType(obj.behavior_type ?? obj.behaviorType, vfxDescription);
    const cooldownRaw = Number(obj.cooldown ?? obj.cd);
    const mpRaw = Number(obj.mp_cost ?? obj.mpCost ?? obj.mp);
    const dmgMultRaw = Number(obj.damage_multiplier ?? obj.damageMultiplier ?? obj.dmgMult);
    const cooldown = Number.isFinite(cooldownRaw) && cooldownRaw > 0 ? Math.min(60, cooldownRaw) : 8.0;
    const mpCost = Number.isFinite(mpRaw) && mpRaw >= 0 ? Math.round(mpRaw) : 25;
    const damageMultiplier =
      Number.isFinite(dmgMultRaw) && dmgMultRaw >= 0
        ? dmgMultRaw
        : behaviorType === 'buff' || behaviorType === 'flight_dash'
          ? 0.4
          : 1.25;
    result.push({
      id: rawId,
      name,
      unlockCondition: parseUnlockCondition(obj.unlock_condition ?? obj.unlockCondition, idx),
      behaviorType,
      cooldown,
      mpCost,
      damageMultiplier,
      vfxDescription,
    });
  });
  return result.length > 0 ? result : undefined;
}

function registerSkillFromCatalogItem(def: CatalogItemDef) {
  const skillId = getSkillIdForBook(def.id);
  const cleanName = stripBookPrefix(def.name);
  const vfx = parseVfxFromVietnameseDesc(def.description, cleanName);
  const stats = def.stats ?? {};

  registerDynamicSkillTemplate({
    id: skillId,
    name: cleanName,
    shortDesc: def.description || 'Kỹ năng học từ bí kíp',
    vfxDescription: def.description,
    fromItemId: def.id,
    healAmount: stats.healAmount ?? stats.healHp,
    image: def.image || undefined,
    color: vfx.primaryColor,
    glow: vfx.glowColor,
    cooldown: typeof stats.cooldown === 'number' && stats.cooldown > 0 ? stats.cooldown : 6.0,
    mpCost: typeof stats.mpCost === 'number' && stats.mpCost >= 0 ? stats.mpCost : 40,
    baseDamage:
      typeof stats.baseDamage === 'number'
        ? stats.baseDamage
        : vfx.healsPlayer && vfx.delivery === 'heal_nova'
          ? 0
          : 64,
    range: typeof stats.range === 'number' && stats.range > 0 ? stats.range : 280,
    subSkills: def.subSkills,
    icon: chooseSkillIcon(vfx),
  });
}

function normalizeRarity(raw?: string): SkillRarity {
  if (raw === 'rare' || raw === 'epic' || raw === 'mythic' || raw === 'common') return raw;
  return 'common';
}

export async function loadItemsCatalog(): Promise<CatalogItemDef[]> {
  if (catalogLoaded) {
    return Array.from(catalogMap.values());
  }
  if (catalogPromise) {
    return catalogPromise;
  }

  catalogPromise = (async () => {
    try {
      const res = await fetch('/items.json', { cache: 'no-cache' });
      if (!res.ok) {
        catalogLoaded = true;
        return [];
      }
      const raw = (await res.json()) as { items?: unknown[] } | unknown[];
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
      baseCatalogMap.clear();
      catalogMap.clear();
      for (const entry of list) {
        if (!entry || typeof entry !== 'object') continue;
        const obj = entry as Record<string, unknown>;
        const id = typeof obj.id === 'string' ? obj.id.trim() : '';
        if (!id) continue;
        const imgRaw = sanitizeDynamicImageSrc(
          obj.imageBase64 ?? obj.base64 ?? obj.spriteUrl ?? obj.imageUrl ?? obj.image ?? obj.iconUrl
        );
        const groundRaw = sanitizeDynamicImageSrc(
          obj.groundImageBase64 ?? obj.groundImage ?? obj.dropImage ?? obj.spriteUrl ?? imgRaw
        );
        const nestedVis =
          obj.visual && typeof obj.visual === 'object' && !Array.isArray(obj.visual)
            ? (obj.visual as Record<string, unknown>)
            : undefined;
        const visColor =
          typeof (nestedVis?.color ?? obj.color) === 'string'
            ? String(nestedVis?.color ?? obj.color).trim()
            : undefined;
        const visSecondary =
          typeof (nestedVis?.secondaryColor ?? obj.secondaryColor ?? obj.accentColor) === 'string'
            ? String(nestedVis?.secondaryColor ?? obj.secondaryColor ?? obj.accentColor).trim()
            : undefined;
        const visGlow =
          typeof (nestedVis?.glowColor ?? obj.glowColor ?? obj.glow) === 'string'
            ? String(nestedVis?.glowColor ?? obj.glowColor ?? obj.glow).trim()
            : undefined;
        const visShape =
          typeof (nestedVis?.shape ?? obj.shape) === 'string'
            ? String(nestedVis?.shape ?? obj.shape).trim()
            : undefined;
        const visStyle =
          typeof (nestedVis?.style ?? obj.style) === 'string'
            ? String(nestedVis?.style ?? obj.style).trim()
            : undefined;
        const visPattern =
          typeof (nestedVis?.pattern ?? obj.pattern) === 'string'
            ? String(nestedVis?.pattern ?? obj.pattern).trim()
            : undefined;
        const visSize =
          typeof (nestedVis?.size ?? obj.size ?? obj.scale) === 'number' &&
          Number.isFinite(Number(nestedVis?.size ?? obj.size ?? obj.scale))
            ? Number(nestedVis?.size ?? obj.size ?? obj.scale)
            : undefined;
        const visRemoveBg =
          typeof (nestedVis?.removeBg ?? obj.removeBg) === 'boolean'
            ? Boolean(nestedVis?.removeBg ?? obj.removeBg)
            : undefined;
        const visAccRaw = nestedVis?.accessories ?? obj.accessories;
        const visAcc = Array.isArray(visAccRaw)
          ? visAccRaw.filter((a): a is string => typeof a === 'string' && a.trim().length > 0).map((a) => a.trim())
          : undefined;
        const visual: DynamicVisualSpec = {
          ...(imgRaw ? { spriteUrl: imgRaw } : {}),
          ...(typeof obj.imageBase64 === 'string' ? { imageBase64: sanitizeDynamicImageSrc(obj.imageBase64) } : {}),
          ...(visRemoveBg !== undefined ? { removeBg: visRemoveBg } : {}),
          ...(visColor ? { color: visColor } : {}),
          ...(visSecondary ? { secondaryColor: visSecondary } : {}),
          ...(visGlow ? { glowColor: visGlow } : {}),
          ...(visShape ? { shape: visShape } : {}),
          ...(visStyle ? { style: visStyle } : {}),
          ...(visPattern ? { pattern: visPattern } : {}),
          ...(visSize !== undefined ? { size: visSize } : {}),
          ...(visAcc && visAcc.length > 0 ? { accessories: visAcc } : {}),
          rawId: id,
        };
        const def: CatalogItemDef = {
          id,
          name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : id,
          type: typeof obj.type === 'string' ? obj.type.trim() : 'misc',
          slot: typeof obj.slot === 'string' ? (obj.slot as EquipSlotKey) : undefined,
          weaponKind:
            typeof obj.weaponKind === 'string' ? (obj.weaponKind as WeaponKind) : undefined,
          handedness:
            obj.handedness === '2h' ? '2h' : obj.handedness === '1h' ? '1h' : undefined,
          rarity: normalizeRarity(typeof obj.rarity === 'string' ? obj.rarity : undefined),
          image: imgRaw,
          groundImage: groundRaw,
          visual,
          stats:
            obj.stats && typeof obj.stats === 'object'
              ? (obj.stats as CatalogItemStats)
              : undefined,
          description: typeof obj.description === 'string' ? obj.description : '',
          dropVfx: (() => {
            const candidate =
              obj.drop_vfx_description ??
              obj.dropVfxDescription ??
              obj.dropVfx ??
              obj['Drop VFX'] ??
              obj['drop_vfx'] ??
              obj['dropVFX'];
            return typeof candidate === 'string' && candidate.trim()
              ? candidate.trim()
              : undefined;
          })(),
          subSkills: parseSubSkillsList(obj.sub_skills ?? obj.subSkills, id),
        };
        baseCatalogMap.set(id, def);
        catalogMap.set(id, def);
        if (isSkillBookId(id) || def.type === 'skill_book') {
          registerSkillFromCatalogItem(def);
        }
      }
    } catch {
      // Ignore fetch errors cleanly so base game still runs offline
    } finally {
      // Apply locally persisted custom/edited Mật tịch manuals on top of base catalog
      const stored = readCustomManualStore();
      for (const manual of stored.items) {
        registerOrUpdateCatalogManual(manual);
      }
      catalogLoaded = true;
    }
    return Array.from(catalogMap.values());
  })();

  return catalogPromise;
}

export function isBuiltInCatalogManual(itemId: string): boolean {
  return baseCatalogMap.has(itemId);
}

export function registerOrUpdateCatalogManual(manual: CustomManualJson): CatalogItemDef {
  const cleanId = manual.id.startsWith('mat_tich_') ? manual.id : `mat_tich_${manual.id}`;
  const def: CatalogItemDef = {
    id: cleanId,
    name: manual.name.trim() || cleanId,
    type: 'skill_book',
    rarity: normalizeRarity(manual.rarity),
    image: sanitizeDynamicImageSrc(manual.image),
    stats: {
      mpCost: manual.stats.mpCost,
      cooldown: manual.stats.cooldown,
      baseDamage: manual.stats.baseDamage,
      range: manual.stats.range,
      ...(manual.stats.healAmount ? { healAmount: manual.stats.healAmount } : {}),
    },
    description: manual.description,
    dropVfx: manual.drop_vfx_description || undefined,
    subSkills: parseSubSkillsList(manual.sub_skills, cleanId),
  };
  catalogMap.set(cleanId, def);
  registerSkillFromCatalogItem(def);
  return def;
}

export function restoreOrRemoveCatalogManual(itemId: string): 'restored' | 'removed' {
  const cleanId = itemId.startsWith('mat_tich_') ? itemId : `mat_tich_${itemId}`;
  const baseDef = baseCatalogMap.get(cleanId);
  if (baseDef) {
    catalogMap.set(cleanId, baseDef);
    registerSkillFromCatalogItem(baseDef);
    return 'restored';
  }
  catalogMap.delete(cleanId);
  unregisterDynamicSkillTemplate(getSkillIdForBook(cleanId));
  return 'removed';
}

export function getCatalogItemById(itemId: string): CatalogItemDef | undefined {
  return catalogMap.get(itemId);
}

export function getAllCatalogItems(): CatalogItemDef[] {
  return Array.from(catalogMap.values());
}

function inferEquipSlot(def: CatalogItemDef): EquipSlotKey {
  if (def.slot) return def.slot;
  const t = def.type.toLowerCase();
  if (t === 'armor' || t === 'giap') return 'armor';
  if (t === 'helmet' || t === 'mu' || t === 'non') return 'helmet';
  if (t === 'cape' || t === 'ao_choang') return 'cape';
  if (t === 'accessory' || t === 'ring' || t === 'nhan') return 'ring';
  if (t === 'shield' || t === 'khien' || t === 'spellbook' || isSkillBookId(def.id)) {
    return 'leftHand';
  }
  return 'rightHand';
}

function inferEquipIcon(def: CatalogItemDef, slot: EquipSlotKey): EquipmentIcon {
  if (isSkillBookId(def.id) || def.type === 'skill_book') return 'book';
  if (def.weaponKind === 'great_sword') return 'great_sword';
  if (def.weaponKind === 'long_sword') return 'long_sword';
  if (def.weaponKind === 'spear') return 'spear';
  if (def.weaponKind === 'bow') return 'bow';
  if (def.weaponKind === 'greataxe') return 'axe';
  if (def.weaponKind === 'staff') return 'staff';
  if (def.weaponKind === 'heavy_shield') return 'heavy_shield';
  if (def.weaponKind === 'small_shield') return 'shield';
  if (slot === 'armor') return 'armor';
  if (slot === 'helmet') return 'helmet';
  if (slot === 'cape') return 'cape';
  if (slot === 'ring') return 'ring';
  if (slot === 'leftHand') return 'book';
  return 'sword';
}

function buildStatLabel(def: CatalogItemDef, isBook: boolean, isConsumable: boolean): string {
  const s = def.stats ?? {};
  const parts: string[] = [];
  if (isBook) {
    if (s.baseDamage && s.baseDamage > 0) parts.push(`DMG ${s.baseDamage}`);
    if (s.healAmount && s.healAmount > 0) parts.push(`Hồi ${s.healAmount} HP`);
    if (s.mpCost !== undefined) parts.push(`${s.mpCost} MP`);
    if (s.cooldown !== undefined) parts.push(`CD ${s.cooldown}s`);
    return parts.join(' · ') || 'Bí kíp võ công';
  }
  if (isConsumable) {
    if (s.healHp) parts.push(`+${s.healHp} HP`);
    if (s.healMp) parts.push(`+${s.healMp} MP`);
    return parts.join(' · ') || 'Vật phẩm tiêu hao';
  }
  if (s.atk) parts.push(`+${s.atk} ATK`);
  if (s.int) parts.push(`+${s.int} INT`);
  if (s.hp) parts.push(`+${s.hp} HP`);
  if (s.mp) parts.push(`+${s.mp} MP`);
  if (s.def) parts.push(`+${s.def} DEF`);
  if (s.spd) parts.push(`+${s.spd} SPD`);
  return parts.join(' · ') || def.description || 'Vật phẩm đặc biệt';
}

const VI_SLUG_TOKEN_MAP: Record<string, string> = {
  giang: 'Giáng',
  long: 'Long',
  thap: 'Thập',
  bat: 'Bát',
  chuong: 'Chưởng',
  hoa: 'Hỏa',
  lua: 'Lửa',
  bang: 'Băng',
  tuyet: 'Tuyết',
  han: 'Hàn',
  tinh: 'Tinh',
  the: 'Thể',
  cuu: 'Cửu',
  thien: 'Thiên',
  loi: 'Lôi',
  sam: 'Sấm',
  set: 'Sét',
  kiem: 'Kiếm',
  dao: 'Đao',
  khi: 'Khí',
  doc: 'Độc',
  thanh: 'Thanh',
  lien: 'Liên',
  hoi: 'Hồi',
  xuan: 'Xuân',
  huyet: 'Huyết',
  dan: 'Đan',
  nhan: 'Nhẫn',
  giap: 'Giáp',
  hac: 'Hắc',
  bach: 'Bạch',
  kim: 'Kim',
  than: 'Thần',
  quyen: 'Quyền',
  phong: 'Phong',
  gio: 'Gió',
  quang: 'Quang',
  ma: 'Ma',
  anh: 'Ảnh',
  cuong: 'Cuồng',
  vuong: 'Vương',
  bao: 'Bão',
  minh: 'Minh',
  nguyet: 'Nguyệt',
  nhat: 'Nhật',
  vo: 'Vô',
  cuc: 'Cực',
  thai: 'Thái',
  tram: 'Trảm',
};

function formatHumanTitleFromId(rawSlug: string): string {
  const words = rawSlug
    .split(/[_-]+/)
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);
  if (words.length === 0) return 'Vật Phẩm Bí Ẩn';
  return words
    .map((w) => VI_SLUG_TOKEN_MAP[w] ?? w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function synthesizeFallbackCatalogDef(itemId: string): CatalogItemDef {
  const isBook = isSkillBookId(itemId);
  const rawSlug = isBook ? itemId.slice('mat_tich_'.length) : itemId;
  const title = formatHumanTitleFromId(rawSlug);
  const norm = normalizeVietnamese(title);

  if (isBook) {
    const isHeal = norm.includes('hoi') || norm.includes('tri') || norm.includes('xuan');
    const def: CatalogItemDef = {
      id: itemId,
      name: `Bí Kíp: ${title}`,
      type: 'skill_book',
      rarity: 'epic',
      stats: {
        mpCost: 42,
        cooldown: 6.0,
        baseDamage: isHeal ? 0 : 88,
        healAmount: isHeal ? 120 : undefined,
        range: 320,
      },
      description: `Bí kíp thất truyền ${title}, vận nội công thi triển chiêu thức uy lực theo đặc tính ${title.toLowerCase()}.`,
    };
    catalogMap.set(itemId, def);
    registerSkillFromCatalogItem(def);
    return def;
  }

  let type = 'weapon';
  let slot: EquipSlotKey = 'rightHand';
  let stats: CatalogItemStats = { atk: 24, spd: 8 };
  let description = `Trang bị quý ${title} rơi ra từ chiến trường.`;

  if (norm.includes('giap') || norm.includes('armor')) {
    type = 'armor';
    slot = 'armor';
    stats = { hp: 110, def: 15 };
  } else if (norm.includes('nhan') || norm.includes('ring')) {
    type = 'accessory';
    slot = 'ring';
    stats = { int: 18, mp: 45 };
  } else if (norm.includes('mu') || norm.includes('non') || norm.includes('helm')) {
    type = 'helmet';
    slot = 'helmet';
    stats = { hp: 80, def: 10 };
  } else if (norm.includes('dan') || norm.includes('thuoc') || norm.includes('binh')) {
    type = 'consumable';
    slot = 'leftHand';
    stats = { healHp: 120, healMp: 40 };
    description = `Linh đan ${title} giúp hồi phục 120 HP và 40 MP tức thì.`;
  }

  const def: CatalogItemDef = {
    id: itemId,
    name: title,
    type,
    slot,
    rarity: 'rare',
    stats,
    description,
  };
  catalogMap.set(itemId, def);
  return def;
}

export function createEquipmentFromCatalog(itemId: string): EquipmentItem | null {
  const cleanId = itemId.trim();
  if (!cleanId) return null;
  const def = catalogMap.get(cleanId) ?? synthesizeFallbackCatalogDef(cleanId);

  const isBook = isSkillBookId(def.id) || def.type === 'skill_book';
  const isConsumable = !isBook && (def.type === 'consumable' || def.type === 'potion');
  const slot = inferEquipSlot(def);
  const icon = inferEquipIcon(def, slot);
  const rInfo = RARITY_INFO[def.rarity];
  const vfx = parseVfxFromVietnameseDesc(def.description, def.name);
  const s = def.stats ?? {};

  return {
    uid: `cat_${def.id}_${Date.now().toString(36)}_${catalogUidCounter++}`,
    slot,
    name: def.name,
    rarity: def.rarity,
    statLabel: buildStatLabel(def, isBook, isConsumable),
    icon,
    visualId: `catalog_${def.id}`,
    primaryColor: def.visual?.color ?? (isBook ? vfx.primaryColor : rInfo.color),
    accentColor: def.visual?.secondaryColor ?? (isBook ? vfx.glowColor : '#f8fafc'),
    catalogItemId: def.id,
    image: def.image,
    groundImage: def.groundImage,
    visual: def.visual,
    description: def.description,
    dropVfx: def.dropVfx,
    itemType: def.type,
    isSkillBook: isBook,
    teachesSkillId: isBook ? getSkillIdForBook(def.id) : undefined,
    isConsumable,
    healHp: isConsumable ? s.healHp ?? s.hp : undefined,
    healMp: isConsumable ? s.healMp ?? s.mp : undefined,
    handedness: def.handedness ?? (slot === 'rightHand' ? '1h' : undefined),
    weaponKind: def.weaponKind ?? (slot === 'rightHand' && !isBook && !isConsumable ? 'long_sword' : undefined),
    bonusHp: !isBook && !isConsumable ? s.hp : undefined,
    bonusMp: !isBook && !isConsumable ? s.mp : undefined,
    bonusAtk: !isBook && !isConsumable ? s.atk : undefined,
    bonusInt: !isBook && !isConsumable ? s.int : undefined,
    bonusDef: !isBook && !isConsumable ? s.def : undefined,
    bonusSpd: !isBook && !isConsumable ? s.spd : undefined,
  };
}

export const MAPS_INDEX_SYNC_CACHE_KEY = 'roe_synced_maps_index_v1';

export function parseMapsIndexPayload(raw: unknown): PublicMapSummary[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { maps?: unknown[] }).maps)
      ? (raw as { maps: unknown[] }).maps
      : [];
  const result: PublicMapSummary[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const file = typeof obj.file === 'string' ? obj.file.trim() : '';
    if (!file) continue;
    const rawPos = obj.portal_pos ?? obj.portalPos;
    let portalPos: { x: number; y: number } | undefined;
    if (rawPos && typeof rawPos === 'object' && !Array.isArray(rawPos)) {
      const p = rawPos as Record<string, unknown>;
      if (
        typeof p.x === 'number' &&
        Number.isFinite(p.x) &&
        typeof p.y === 'number' &&
        Number.isFinite(p.y)
      ) {
        portalPos = { x: Math.round(p.x), y: Math.round(p.y) };
      }
    }
    const pX =
      typeof obj.portalX === 'number' && Number.isFinite(obj.portalX)
        ? Math.round(obj.portalX)
        : undefined;
    const pY =
      typeof obj.portalY === 'number' && Number.isFinite(obj.portalY)
        ? Math.round(obj.portalY)
        : undefined;
    result.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : file,
      name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : file,
      file,
      description: typeof obj.description === 'string' ? obj.description : undefined,
      ...(portalPos ? { portal_pos: portalPos } : {}),
      ...(pX !== undefined ? { portalX: pX } : {}),
      ...(pY !== undefined ? { portalY: pY } : {}),
    });
  }
  return result;
}

export function readSyncedMapsIndexCache(): PublicMapSummary[] | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(MAPS_INDEX_SYNC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    const list = parseMapsIndexPayload(parsed);
    return list.length > 0 ? list : null;
  } catch {
    return null;
  }
}

export function setSyncedMapsIndexCache(maps: PublicMapSummary[]): void {
  mapsIndexCache = maps.map((m) => ({ ...m }));
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      MAPS_INDEX_SYNC_CACHE_KEY,
      JSON.stringify({ maps: mapsIndexCache, syncedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearMapsIndexCache(): void {
  mapsIndexCache = null;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(MAPS_INDEX_SYNC_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function loadPublicMapsIndex(forceReload = false): Promise<PublicMapSummary[]> {
  if (!forceReload) {
    if (mapsIndexCache) return mapsIndexCache;
    const cached = readSyncedMapsIndexCache();
    if (cached) {
      mapsIndexCache = cached;
      return cached;
    }
  }
  try {
    const url = forceReload ? `/maps/index.json?_t=${Date.now()}` : '/maps/index.json';
    const res = await fetch(url, { cache: forceReload ? 'no-store' : 'no-cache' });
    if (!res.ok) return [];
    const raw = (await res.json()) as unknown;
    const result = parseMapsIndexPayload(raw);
    mapsIndexCache = result;
    return result;
  } catch {
    return [];
  }
}

export async function fetchPublicMapJson(file: string): Promise<string | null> {
  try {
    const cleanFile = file.replace(/^\/+/, '');
    const res = await fetch(`/maps/${cleanFile}`, { cache: 'no-cache' });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}
