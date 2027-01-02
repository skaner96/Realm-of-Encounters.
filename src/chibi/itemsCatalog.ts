import { sanitizeDynamicImageSrc } from './dynamicRenderer.ts';
import { registerDynamicSkillTemplate, unregisterDynamicSkillTemplate, RARITY_INFO } from './skills.ts';
import { readCustomManualStore, type CustomManualJson } from './customManuals.ts';
import type {
  DotEffectKind,
  DropVfxProfile,
  DynamicVisualSpec,
  EquipSlotKey,
  EquipmentIcon,
  EquipmentItem,
  Handedness,
  KeywordVfxDelivery,
  KeywordVfxProfile,
  KeywordVfxTag,
  ModularElementKind,
  ModularShapeKind,
  ModularTrajectoryKind,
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

const WORD_RE_CACHE = new Map<string, RegExp>();

function hasPhrase(norm: string, phrase: string): boolean {
  let re = WORD_RE_CACHE.get(phrase);
  if (!re) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    re = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`);
    WORD_RE_CACHE.set(phrase, re);
  }
  return re.test(norm);
}

const ELEMENT_PALETTES: Record<
  ModularElementKind,
  { primary: string; secondary: string; glow: string }
> = {
  fire: { primary: '#f97316', secondary: '#ef4444', glow: '#fed7aa' },
  ice: { primary: '#38bdf8', secondary: '#bae6fd', glow: '#e0f2fe' },
  thunder: { primary: '#facc15', secondary: '#a855f7', glow: '#fef9c3' },
  poison: { primary: '#22c55e', secondary: '#84cc16', glow: '#bbf7d0' },
  earth: { primary: '#a1887f', secondary: '#78716c', glow: '#e7e5e4' },
  water: { primary: '#2563eb', secondary: '#60a5fa', glow: '#dbeafe' },
  wind: { primary: '#2dd4bf', secondary: '#99f6e4', glow: '#ecfeff' },
  heal: { primary: '#10b981', secondary: '#6ee7b7', glow: '#d1fae5' },
  arcane: { primary: '#a78bfa', secondary: '#c4b5fd', glow: '#f1f5f9' },
};

const MODULAR_SHAPE_RULES: { shape: ModularShapeKind; patterns: string[] }[] = [
  // 1. Structures & Shelters
  { shape: 'house', patterns: ['ngoi nha', 'nha o', 'can nha', 'nha go', 'nha da', 'nha'] },
  { shape: 'tent', patterns: ['leu trai', 'cai leu', 'leu vai', 'leu'] },
  { shape: 'tower', patterns: ['thap canh', 'thap phap', 'toa thap', 'thap da', 'thap'] },
  { shape: 'pillar', patterns: ['tru da', 'tru cot', 'cot tru', 'bia da', 'tru'] },
  // 2. Barriers & Traps
  { shape: 'cage', patterns: ['long giam', 'long nang luong', 'khung long', 'long sat', 'giam cam', 'nhot', 'long'] },
  { shape: 'fence', patterns: ['hang rao', 'rao chan', 'rao gai', 'rao'] },
  { shape: 'wall', patterns: ['buc tuong', 'tuong chan', 'tuong thanh', 'tuong lua', 'tuong bang', 'tuong da', 'tuong'] },
  { shape: 'trap', patterns: ['bay chong', 'bay gai', 'bay lua', 'bay bang', 'bay doc', 'dat bay', 'cai bay'] },
  // 3. Summoned Weapons
  { shape: 'sword', patterns: ['kiem khi', 'kiem bang', 'kiem lua', 'thanh kiem', 'mua kiem', 'van kiem', 'kiem'] },
  { shape: 'blade', patterns: ['dao khi', 'thanh dao', 'dai dao', 'dao'] },
  { shape: 'spear', patterns: ['ngon thuong', 'thuong dai', 'truong thuong', 'giao', 'mau thuong', 'thuong'] },
  { shape: 'hammer', patterns: ['bua ta', 'cay bua', 'bua set', 'bua'] },
  { shape: 'arrow', patterns: ['mui ten', 'mua ten', 'ten bang', 'ten lua', 'cung ten', 'ten'] },
  { shape: 'bow', patterns: ['cay cung', 'cung'] },
  // 4. Nature
  { shape: 'thorn', patterns: ['gai nhon', 'bui gai', 'gai'] },
  { shape: 'tree', patterns: ['rung cay', 'dai thu', 'co thu', 'rung', 'cay'] },
  { shape: 'rock', patterns: ['tang da', 'khoi da', 'thien thach', 'da tang', 'hon da', 'da'] },
  { shape: 'flower', patterns: ['hoa sen', 'canh hoa', 'bong hoa', 'hoa'] },
  // 5. Beasts (Dragon ONLY on explicit 'rong' / 'long' dragon compounds — never substring 'trong'!)
  {
    shape: 'dragon',
    patterns: [
      'rong',
      'rong vang',
      'rong lua',
      'rong bang',
      'rong den',
      'rong trang',
      'giang long',
      'khang long',
      'phi long',
      'hoa long',
      'than long',
      'tiem long',
      'kien long',
      'long chien',
      'song long',
      'ngu long',
      'nhat long',
      'xich long',
      'doc long',
      'thanh long',
      'bach long',
      'hac long',
      'kim long',
      'bang long',
      'loi long',
      'cuu long',
      'bat long',
      'that long',
      'luc long',
      'tu long',
      'tam long',
      'thang long',
      'long quyen',
      'long chuong',
      'long tram',
      'long trau',
      'long hon',
      'thap bat chuong',
    ],
  },
  { shape: 'phoenix', patterns: ['phuong hoang', 'chu tuoc', 'hoa phuong', 'phuong'] },
  { shape: 'tiger', patterns: ['bach ho', 'ho trang', 'ho lua', 'manh ho', 'con ho', 'ho'] },
  { shape: 'wolf', patterns: ['soi tuyet', 'soi hoang', 'lang vuong', 'bay soi', 'con soi', 'soi'] },
  { shape: 'snake', patterns: ['ran doc', 'xa vuong', 'con ran', 'mang xa', 'ran'] },
  { shape: 'spirit', patterns: ['linh hon', 'linh thu', 'oanh hon', 'linh the', 'hon ma', 'linh anh'] },
];

const KEYWORD_RULES: { tag: KeywordVfxTag; patterns: string[] }[] = [
  {
    tag: 'dragon',
    patterns: [
      'rong',
      'rong vang',
      'rong lua',
      'rong bang',
      'giang long',
      'khang long',
      'phi long',
      'hoa long',
      'than long',
      'tiem long',
      'kien long',
      'long chien',
      'song long',
      'ngu long',
      'nhat long',
      'xich long',
      'doc long',
      'thanh long',
      'bach long',
      'hac long',
      'kim long',
      'bang long',
      'loi long',
      'cuu long',
      'bat long',
      'that long',
      'luc long',
      'tu long',
      'tam long',
      'thang long',
      'long quyen',
      'long chuong',
      'long tram',
      'long hon',
      'thap bat chuong',
    ],
  },
  { tag: 'fire', patterns: ['lua', 'hoa diem', 'hoa cau', 'hoa long', 'hoa phuong', 'ngon lua', 'chay', 'thieu dot', 'nham thach', 'no tung', 'hoa'] },
  { tag: 'ice', patterns: ['bang', 'tuyet', 'han bang', 'han khi', 'dong cung', 'suong gia', 'lanh'] },
  { tag: 'thunder', patterns: ['sam', 'set', 'loi', 'thien loi', 'sam set', 'tia dien', 'dien giat', 'dong dien'] },
  { tag: 'sword_qi', patterns: ['kiem khi', 'kiem', 'tram', 'dao khi', 'dao', 'cuong phong tram', 'xuyen pha'] },
  { tag: 'palm', patterns: ['chuong luc', 'chuong', 'noi cong', 'xung kich', 'day lui', 'quyen'] },
  { tag: 'heal', patterns: ['hoi mau', 'tri thuong', 'hoi xuan', 'sinh luc', 'hoi phuc', 'hoa sen', 'chua lanh'] },
  { tag: 'poison', patterns: ['doc', 'chuong khi', 'suong doc', 'rut mau', 'an mon', 'nhiem doc', 'trung doc'] },
  { tag: 'wind', patterns: ['gio', 'phong', 'loc', 'cuong phong', 'bao'] },
];

const TAG_COLORS: Record<KeywordVfxTag, { primary: string; secondary: string; glow: string }> = {
  dragon: { primary: '#fbbf24', secondary: '#ef4444', glow: '#fef08a' },
  fire: { primary: '#f97316', secondary: '#ef4444', glow: '#fed7aa' },
  ice: { primary: '#38bdf8', secondary: '#67e8f9', glow: '#e0f2fe' },
  thunder: { primary: '#facc15', secondary: '#a855f7', glow: '#fef9c3' },
  sword_qi: { primary: '#fb7185', secondary: '#f8fafc', glow: '#fecdd3' },
  palm: { primary: '#a78bfa', secondary: '#c4b5fd', glow: '#f1f5f9' },
  heal: { primary: '#10b981', secondary: '#6ee7b7', glow: '#d1fae5' },
  poison: { primary: '#22c55e', secondary: '#84cc16', glow: '#bbf7d0' },
  wind: { primary: '#2dd4bf', secondary: '#99f6e4', glow: '#ecfeff' },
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
    if (Number.isFinite(val) && val >= 0.8 && val <= 60) return val;
  }
  return undefined;
}

function extractPercentAfterKeywords(
  norm: string,
  keywords: string[],
  fallback: number,
  maxCap = 500
): number {
  for (const kw of keywords) {
    const idx = norm.indexOf(kw);
    if (idx === -1) continue;
    // Check right after the keyword first (e.g. "HP 150%", "hoi 10% mau", "do ben 180%")
    const afterStr = norm.slice(idx, Math.min(norm.length, idx + 32));
    const afterM = afterStr.match(/(\d+)\s*%/);
    if (afterM) {
      const n = parseInt(afterM[1], 10);
      if (Number.isFinite(n) && n > 0) return Math.min(maxCap, n);
    }
    const beforeStr = norm.slice(Math.max(0, idx - 12), idx);
    const beforeM = beforeStr.match(/(\d+)\s*%/);
    if (beforeM) {
      const n = parseInt(beforeM[1], 10);
      if (Number.isFinite(n) && n > 0) return Math.min(maxCap, n);
    }
    return fallback;
  }
  return 0;
}

export function parseVfxFromVietnameseDesc(description: string, _title = ''): KeywordVfxProfile {
  const sourceText = description || '';
  const norm = normalizeVietnamese(sourceText);
  const tags: KeywordVfxTag[] = [];

  const cleanForElem = norm
    .replace(/\bvo hieu hoa\b/g, ' ')
    .replace(/\bhoa sen\b/g, ' ')
    .replace(/\bhoa bang\b/g, ' ')
    .replace(/\bvong tron hoa\b/g, ' ')
    .replace(/\bhoa\s+(?:ra|thanh|than|hinh|khi|linh)\b/g, ' ');

  // Detect standalone 'long' when NOT meaning 'lồng' (cage) or 'trong lòng' (inside)
  const rawDescLower = sourceText.toLowerCase();
  const hasExplicitLongTone =
    /\blong\b/.test(rawDescLower) && !/\blồng\b/.test(rawDescLower);
  const hasExplicitRongTone = /\brồng\b/.test(rawDescLower);

  for (const rule of KEYWORD_RULES) {
    if (rule.tag === 'dragon') {
      const matched =
        hasExplicitRongTone ||
        hasExplicitLongTone ||
        rule.patterns.some((pat) => hasPhrase(norm, pat));
      if (matched) tags.push('dragon');
      continue;
    }
    const targetStr = rule.tag === 'fire' ? cleanForElem : norm;
    if (rule.patterns.some((pat) => hasPhrase(targetStr, pat))) {
      // Avoid classifying 'hoa' (flower) as fire when raw Vietnamese explicitly wrote 'hoa' (flower) not 'hỏa'
      if (rule.tag === 'fire') {
        const onlyFlowerHoa =
          !hasPhrase(cleanForElem, 'lua') &&
          !hasPhrase(cleanForElem, 'chay') &&
          !hasPhrase(cleanForElem, 'thieu dot') &&
          !hasPhrase(cleanForElem, 'nham thach') &&
          !hasPhrase(cleanForElem, 'no tung') &&
          !rawDescLower.includes('hỏa') &&
          !rawDescLower.includes('hoả') &&
          !rawDescLower.includes('lửa') &&
          !hasPhrase(cleanForElem, 'hoa diem') &&
          !hasPhrase(cleanForElem, 'hoa cau') &&
          !hasPhrase(cleanForElem, 'hoa long') &&
          !hasPhrase(cleanForElem, 'hoa phuong');
        if (onlyFlowerHoa) continue;
      }
      tags.push(rule.tag);
    }
  }

  // Modular Shape detection (strict word boundaries + raw Vietnamese tone disambiguation for lồng vs long)
  let shape: ModularShapeKind = 'orb';
  let shapeMatched = false;
  const hasCageTone =
    rawDescLower.includes('lồng') ||
    rawDescLower.includes('nhốt') ||
    rawDescLower.includes('giam cầm') ||
    hasPhrase(norm, 'nhot') ||
    hasPhrase(norm, 'giam cam');

  if (hasCageTone) {
    shape = 'cage';
    shapeMatched = true;
  } else {
    for (const rule of MODULAR_SHAPE_RULES) {
      if (rule.shape === 'cage') {
        // Avoid matching 'long' (dragon) as cage! Only match cage when explicit cage phrases exist
        const cageOnly = ['long giam', 'long nang luong', 'khung long', 'long sat', 'giam cam', 'nhot'];
        if (cageOnly.some((p) => hasPhrase(norm, p)) || rawDescLower.includes('lồng')) {
          shape = 'cage';
          shapeMatched = true;
          break;
        }
        continue;
      }
      if (rule.shape === 'spear') {
        const normNoDmg = norm
          .replace(/\bsat thuong\b/g, ' ')
          .replace(/\bton thuong\b/g, ' ')
          .replace(/\bnoi thuong\b/g, ' ')
          .replace(/\btri thuong\b/g, ' ');
        if (rule.patterns.some((pat) => hasPhrase(normNoDmg, pat))) {
          shape = 'spear';
          shapeMatched = true;
          break;
        }
        continue;
      }
      if (rule.shape === 'dragon') {
        if (tags.includes('dragon')) {
          shape = 'dragon';
          shapeMatched = true;
          break;
        }
        continue;
      }
      if (rule.shape === 'trap') {
        if (
          rawDescLower.includes('bẫy') ||
          rule.patterns.some((pat) => hasPhrase(norm, pat))
        ) {
          shape = 'trap';
          shapeMatched = true;
          break;
        }
        continue;
      }
      if (rule.patterns.some((pat) => hasPhrase(norm, pat))) {
        shape = rule.shape;
        shapeMatched = true;
        break;
      }
    }
  }

  // Modular Element detection (for color palette & elemental particles)
  let element: ModularElementKind = 'arcane';
  let elementMatched = false;
  if (tags.includes('fire') || hasPhrase(rawDescLower, 'lửa') || rawDescLower.includes('hỏa')) {
    element = 'fire';
    elementMatched = true;
  } else if (tags.includes('ice') || rawDescLower.includes('băng') || rawDescLower.includes('tuyết')) {
    element = 'ice';
    elementMatched = true;
  } else if (tags.includes('thunder') || rawDescLower.includes('sét') || rawDescLower.includes('sấm') || hasPhrase(norm, 'loi')) {
    element = 'thunder';
    elementMatched = true;
  } else if (tags.includes('poison') || rawDescLower.includes('độc')) {
    element = 'poison';
    elementMatched = true;
  } else if (
    hasPhrase(norm, 'tang da') ||
    hasPhrase(norm, 'dat') ||
    /(?:^|[^\p{L}])(?:đất|đá)(?:$|[^\p{L}])/u.test(rawDescLower) ||
    shape === 'rock' ||
    shape === 'wall' ||
    shape === 'pillar' ||
    shape === 'tower'
  ) {
    element = 'earth';
    elementMatched = true;
  } else if (
    rawDescLower.includes('nước') ||
    hasPhrase(norm, 'thuy') ||
    hasPhrase(norm, 'nuoc') ||
    hasPhrase(norm, 'song nuoc')
  ) {
    element = 'water';
    elementMatched = true;
  } else if (tags.includes('wind') || rawDescLower.includes('gió')) {
    element = 'wind';
    elementMatched = true;
  } else if (tags.includes('heal')) {
    element = 'heal';
    elementMatched = true;
  } else if (shape === 'tree' || shape === 'thorn') {
    element = 'poison';
    elementMatched = true;
  }

  const isStructureShape =
    shape === 'house' || shape === 'tent' || shape === 'tower' || shape === 'pillar';
  const isBarrierShape =
    shape === 'wall' || shape === 'fence' || shape === 'cage' || shape === 'trap';
  const isCage = shape === 'cage';
  const isTrap = shape === 'trap';
  const isShelter =
    isStructureShape &&
    (hasPhrase(norm, 'vao trong') ||
      hasPhrase(norm, 'an nap') ||
      hasPhrase(norm, 'tru an') ||
      hasPhrase(norm, 'an than') ||
      hasPhrase(norm, 'o trong') ||
      hasPhrase(norm, 'ben trong') ||
      rawDescLower.includes('vào trong') ||
      rawDescLower.includes('ẩn nấp') ||
      rawDescLower.includes('trú ẩn'));

  const defaultStructHpPct = shape === 'tent' ? 85 : isBarrierShape ? 100 : 120;
  // Strip "hoi X% mau/hp" clauses before reading structure durability HP% so regen% doesn't overwrite structure HP%!
  const normForStructHp = norm.replace(/\bhoi\s+(?:\d+\s*%\s*)?(?:mau|hp|sinh luc)\s*(?:\d+\s*%)?/g, ' ');
  const parsedStructHp =
    isStructureShape || isBarrierShape
      ? extractPercentAfterKeywords(
          normForStructHp,
          ['hp cong trinh', 'mau cong trinh', 'do ben', 'hp', 'mau', 'sinh luc'],
          defaultStructHpPct,
          500
        )
      : 0;
  const structureHpPct =
    isStructureShape || isBarrierShape
      ? Math.max(30, Math.min(500, parsedStructHp > 0 ? parsedStructHp : defaultStructHpPct))
      : undefined;

  const parsedRegenHp = isShelter
    ? extractPercentAfterKeywords(norm, ['hoi mau', 'hoi hp', 'hoi sinh luc', 'hoi'], 6, 30)
    : 0;
  const regenHpPctPerSec = isShelter
    ? Math.max(2, Math.min(20, parsedRegenHp > 0 ? parsedRegenHp : 6))
    : undefined;
  const parsedRegenMp = isShelter
    ? extractPercentAfterKeywords(norm, ['hoi mp', 'hoi mana', 'hoi noi luc'], 8, 30)
    : 0;
  const regenMpPctPerSec = isShelter
    ? Math.max(2, Math.min(20, parsedRegenMp > 0 ? parsedRegenMp : 8))
    : undefined;

  // Modular Trajectory detection
  const hasSkyFallKw =
    hasPhrase(norm, 'roi') ||
    hasPhrase(norm, 'giang xuong') ||
    hasPhrase(norm, 'mua') ||
    hasPhrase(norm, 'tu tren troi') ||
    hasPhrase(norm, 'tu tren cao') ||
    hasPhrase(norm, 'thien thach');
  const hasOrbitKw =
    hasPhrase(norm, 'xoay') ||
    hasPhrase(norm, 'ho the') ||
    hasPhrase(norm, 'quanh nguoi') ||
    hasPhrase(norm, 'vong tron') ||
    hasPhrase(norm, 'xoay quanh');
  const hasEruptKw =
    hasPhrase(norm, 'moc len') ||
    hasPhrase(norm, 'troi len') ||
    hasPhrase(norm, 'dam len') ||
    hasPhrase(norm, 'tu duoi dat') ||
    hasPhrase(norm, 'moc tu dat');
  const normNoBasic = norm.replace(/\bco ban\b/g, ' ').replace(/\bvan ban\b/g, ' ').replace(/\bban than\b/g, ' ').replace(/\bban sao\b/g, ' ');
  const hasShootKw =
    hasPhrase(normNoBasic, 'ban') ||
    hasPhrase(normNoBasic, 'phong') ||
    hasPhrase(normNoBasic, 'nem') ||
    hasPhrase(normNoBasic, 'lao toi') ||
    hasPhrase(normNoBasic, 'lao thang') ||
    hasPhrase(normNoBasic, 'chuong') ||
    hasPhrase(normNoBasic, 'ban ra') ||
    hasPhrase(normNoBasic, 'phong ra');
  const hasPlaceKw =
    hasPhrase(norm, 'dat') ||
    hasPhrase(norm, 'dung') ||
    hasPhrase(norm, 'tao ra') ||
    hasPhrase(norm, 'bien ra') ||
    hasPhrase(norm, 'trieu hoi') ||
    isStructureShape ||
    isBarrierShape;

  let trajectory: ModularTrajectoryKind = 'place';
  let trajectoryMatched = false;
  if (isStructureShape || isBarrierShape) {
    trajectory = 'place';
    trajectoryMatched = true;
  } else if (hasSkyFallKw) {
    trajectory = 'sky_fall';
    trajectoryMatched = true;
  } else if (hasOrbitKw) {
    trajectory = 'orbit';
    trajectoryMatched = true;
  } else if (hasEruptKw) {
    trajectory = 'erupt';
    trajectoryMatched = true;
  } else if (hasShootKw) {
    trajectory = 'shoot';
    trajectoryMatched = true;
  } else if (hasPlaceKw) {
    trajectory = 'place';
    trajectoryMatched = true;
  }

  const hasDragonRide =
    norm.includes('cuoi rong') ||
    norm.includes('rong bay theo') ||
    norm.includes('luot theo huong rong') ||
    norm.includes('cuoi hoa long') ||
    norm.includes('phi long cuoi') ||
    norm.includes('cuoi rong bay');

  if (hasDragonRide && !tags.includes('dragon')) {
    tags.unshift('dragon');
    shape = 'dragon';
    shapeMatched = true;
  }

  const hasExplicitVisual = shapeMatched || elementMatched || trajectoryMatched || tags.length > 0;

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

  const hasMagnetKw =
    norm.includes('nam cham') ||
    norm.includes('tu truong') ||
    norm.includes('luc hut') ||
    norm.includes('hut hap dan') ||
    norm.includes('xoay hut');

  const hasToggleAuraKw =
    norm.includes('vo tan') ||
    norm.includes('vinh vien') ||
    norm.includes('khong gioi han') ||
    norm.includes('bat tat') ||
    norm.includes('bat/tat') ||
    norm.includes('duy tri mai') ||
    norm.includes('luon bat') ||
    norm.includes('khong tat') ||
    norm.includes('mai mai');

  const hasFollowPlayerKw =
    hasMagnetKw ||
    hasToggleAuraKw ||
    norm.includes('quanh nhan vat') ||
    norm.includes('theo nhan vat') ||
    norm.includes('quanh ban than') ||
    norm.includes('xung quanh ban than') ||
    norm.includes('xung quanh minh') ||
    norm.includes('xung quanh nhan vat') ||
    norm.includes('quanh nguoi') ||
    norm.includes('bam theo') ||
    norm.includes('ve phia minh') ||
    norm.includes('ve phia nhan vat') ||
    norm.includes('theo nguoi choi');

  const isAreaWording =
    norm.includes('vung') ||
    norm.includes('mat dat') ||
    norm.includes('bao') ||
    norm.includes('xung quanh') ||
    norm.includes('quanh nhan vat') ||
    norm.includes('quanh ban than') ||
    norm.includes('mu mit') ||
    norm.includes('lien tuc') ||
    hasMagnetKw ||
    hasToggleAuraKw;

  let delivery: KeywordVfxDelivery = 'area_burst';
  if (hasHeal && !hasSwordQi && !hasThunder) {
    delivery = 'heal_nova';
  } else if (
    hasSwordQi ||
    (hasDragon && !isAreaWording && !hasPoison) ||
    norm.includes('lao thang') ||
    norm.includes('phong ra') ||
    norm.includes('ban ra') ||
    norm.includes('truy duoi')
  ) {
    delivery = 'projectile';
  } else if (hasThunder) {
    delivery = 'strike';
  } else if (
    hasPoison ||
    hasMagnetKw ||
    hasToggleAuraKw ||
    (hasIce && isAreaWording) ||
    (hasFire && isAreaWording) ||
    (hasWind && isAreaWording) ||
    (hasFollowPlayerKw && isAreaWording)
  ) {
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

  const pPalette = elementMatched ? ELEMENT_PALETTES[element] : TAG_COLORS[primaryTag];
  const sPalette = TAG_COLORS[secondaryTag];
  const parsedColors = extractVietnameseColors(norm);

  const magnetDefault = hasMagnetKw && !elementMatched && tags.length === 1 && tags[0] === 'palm';
  const primaryColor = parsedColors[0] ?? (magnetDefault ? '#38bdf8' : pPalette.primary);
  const secondaryColor =
    parsedColors[1] ??
    (magnetDefault
      ? '#c084fc'
      : elementMatched
        ? pPalette.secondary
        : secondaryTag !== primaryTag
          ? sPalette.primary
          : pPalette.secondary);
  const glowColor = parsedColors[0]
    ? `${parsedColors[0]}`
    : magnetDefault
      ? '#e0f2fe'
      : pPalette.glow;

  const atkPct = extractPercentAfterKeywords(
    norm,
    ['sat thuong', 'cong kich', 'atk', 'uy luc'],
    22
  );
  const atkSpdPct = extractPercentAfterKeywords(
    norm,
    ['toc danh', 'xuat chieu', 'nhanh hon', 'cuong phong'],
    25
  );
  const hastePct = extractPercentAfterKeywords(
    norm,
    ['but toc', 'tang toc', 'toc chay', 'toc do di chuyen', 'than hanh'],
    45
  );
  const hasHaste = hastePct > 0;
  const spdPct = hasHaste ? hastePct : 0;

  const lifestealPct = extractPercentAfterKeywords(
    norm,
    ['hut mau', 'hut sinh luc', 'hoi sinh luc', 'hap thu sinh luc'],
    15
  );
  const manaStealPct = extractPercentAfterKeywords(
    norm,
    ['hoi noi luc', 'hut noi luc', 'hoi mana', 'hoi mp', 'hap thu noi luc'],
    12
  );

  const summonKind: 'clone' | 'spirit' =
    norm.includes('phan than') || norm.includes('ban sao') || norm.includes('hinh bong')
      ? 'clone'
      : 'spirit';

  const hasKnockbackKw =
    norm.includes('day lui') ||
    norm.includes('hat vang') ||
    norm.includes('hat tung') ||
    norm.includes('xung kich');
  const hasPullKw =
    hasMagnetKw ||
    /\bhut\b(?!\s*(?:mau|sinh luc|huyet|noi luc|mp|hp|mana))/.test(norm) ||
    norm.includes('hut vao') ||
    norm.includes('hut quai') ||
    norm.includes('cuon hut') ||
    norm.includes('hap dan') ||
    norm.includes('gom quai') ||
    /\bkeo\b/.test(norm) ||
    norm.includes('keo lai') ||
    norm.includes('keo ve') ||
    norm.includes('keo tat ca');

  const normNoSky = norm.replace(/\btren troi\b/g, ' ').replace(/\btroi dat\b/g, ' ').replace(/\btroi len\b/g, ' ');
  const stunKind: 'stun' | 'freeze' | 'bind' | undefined =
    norm.includes('dong bang') || norm.includes('hoa bang')
      ? 'freeze'
      : rawDescLower.includes('trói') || hasPhrase(normNoSky, 'troi chan') || hasPhrase(normNoSky, 'troi chat') || hasPhrase(normNoSky, 'giam chan')
        ? 'bind'
        : norm.includes('choang') ||
            norm.includes('lam choang') ||
            norm.includes('dung yen') ||
            norm.includes('bat dong')
          ? 'stun'
          : undefined;
  const parsedDur = extractDurationSeconds(norm);
  const stunDuration = stunKind
    ? Math.max(1.5, Math.min(5.0, parsedDur ?? 2.5))
    : undefined;

  const hasSilence =
    norm.includes('cam lang') ||
    norm.includes('phong an') ||
    norm.includes('khoa chieu') ||
    norm.includes('khoa ky nang');
  const silenceDuration = hasSilence
    ? Math.max(2.0, Math.min(6.0, parsedDur ?? 3.5))
    : undefined;

  const hasExplicitSlow = norm.includes('lam cham') || norm.includes('giam toc');
  const appliesSlow = hasExplicitSlow || hasIce || hasWind || stunKind === 'freeze';
  const explicitSlowPct = extractPercentAfterKeywords(norm, ['lam cham', 'giam toc'], 50);
  const slowPct = hasExplicitSlow ? Math.max(25, Math.min(75, explicitSlowPct)) : appliesSlow ? 35 : 0;
  const slowDuration = appliesSlow
    ? Math.max(2.5, Math.min(6.0, parsedDur ?? 3.5))
    : undefined;

  const hasBlind =
    norm.includes('lam mu') ||
    norm.includes('gay mu') ||
    norm.includes('quang mat') ||
    /\bmu\b(?!\s*mit)/.test(norm);
  const blindMissPct = hasBlind
    ? Math.max(25, Math.min(85, extractPercentAfterKeywords(norm, ['lam mu', 'gay mu', 'ty le truot', 'mu'], 45)))
    : 0;
  const blindDuration = hasBlind
    ? Math.max(2.5, Math.min(6.0, parsedDur ?? 4.0))
    : undefined;

  const hasBurnDot =
    norm.includes('thieu dot') || norm.includes('dot chay') || norm.includes('thieu rui');
  const hasInternalInjury =
    norm.includes('noi thuong') || norm.includes('ton thuong noi tai');
  const hasPoisonDot =
    norm.includes('nhiem doc') ||
    norm.includes('trung doc') ||
    /\bdoc\b/.test(norm) ||
    hasPoison;
  const hasBleedDot = norm.includes('chay mau') || norm.includes('xuat huyet');
  const dotKinds: DotEffectKind[] = [];
  if (hasBurnDot) dotKinds.push('burn');
  if (hasInternalInjury) dotKinds.push('internal_injury');
  if (hasPoisonDot) dotKinds.push('poison');
  if (hasBleedDot) dotKinds.push('bleed');
  const dotDuration =
    dotKinds.length > 0 ? Math.max(3, Math.min(5, parsedDur ?? 4)) : undefined;

  const hasArmorBreak =
    norm.includes('pha giap') ||
    norm.includes('giam thu') ||
    norm.includes('giam giap') ||
    norm.includes('xuyen giap') ||
    norm.includes('vo giap');
  const armorBreakPct = hasArmorBreak
    ? Math.max(20, Math.min(70, extractPercentAfterKeywords(norm, ['pha giap', 'giam thu', 'giam giap', 'xuyen giap'], 35)))
    : 0;
  const armorBreakDuration = hasArmorBreak
    ? Math.max(3.0, Math.min(8.0, parsedDur ?? 5.0))
    : undefined;

  const hasDashKw =
    /\bluot\b/.test(norm) ||
    norm.includes('lao toi') ||
    norm.includes('lao thang') ||
    norm.includes('xong toi') ||
    norm.includes('luot toi');

  // Defense & Buff Group
  const hasCounterStance =
    norm.includes('phan don dac biet') ||
    norm.includes('ho the phan kich') ||
    norm.includes('phan kich dac biet') ||
    norm.includes('phan cong tuc thi') ||
    norm.includes('danh len') ||
    norm.includes('tap kich') ||
    (norm.includes('ho the') && norm.includes('phan')) ||
    (norm.includes('bao ve') && norm.includes('phan don'));
  const counterReducePct = hasCounterStance
    ? Math.max(
        65,
        Math.min(85, extractPercentAfterKeywords(norm, ['phan don dac biet', 'ho the phan kich', 'giam sat thuong'], 75))
      )
    : 0;
  const counterDuration = hasCounterStance
    ? Math.max(2.5, Math.min(6.0, parsedDur ?? 4.0))
    : undefined;

  const hasSummon =
    norm.includes('trieu hoi linh') ||
    norm.includes('phan than') ||
    norm.includes('linh thu') ||
    norm.includes('ban sao') ||
    norm.includes('hinh bong') ||
    norm.includes('goi linh') ||
    norm.includes('con roi') ||
    (norm.includes('trieu hoi') &&
      !norm.includes('rong') &&
      !shapeMatched &&
      trajectory !== 'sky_fall' &&
      trajectory !== 'orbit' &&
      trajectory !== 'erupt');

  const hasProtectVortex =
    norm.includes('vong xoay nang luong bao ve') ||
    norm.includes('vong xoay bao ve') ||
    norm.includes('tu luc tai cho') ||
    (norm.includes('vong xoay') && norm.includes('bao ve')) ||
    (norm.includes('quanh nhan vat') && (norm.includes('phan don') || norm.includes('hat tung')));

  const hasFanBurst =
    norm.includes('hinh quat') ||
    norm.includes('luoi nang luong') ||
    norm.includes('toa hinh quat') ||
    norm.includes('chuong quat') ||
    norm.includes('toa rong phia truoc');

  const hasBackSweep =
    norm.includes('phia sau lung') ||
    norm.includes('quet nguoc') ||
    norm.includes('bi danh len') ||
    norm.includes('tap kich') ||
    norm.includes('phan cong tuc thi');

  const hasDragonRain =
    norm.includes('mua chuong') ||
    norm.includes('rong nho can quet') ||
    norm.includes('nhieu rong nho') ||
    norm.includes('can quet lien tuc');

  const hasPullItems =
    (hasMagnetKw && !norm.includes('chi hut quai')) ||
    ((norm.includes('vat pham') ||
      norm.includes('trang bi') ||
      norm.includes('do roi') ||
      norm.includes('vang') ||
      norm.includes('gom do') ||
      norm.includes('hut do') ||
      norm.includes('nhat do')) &&
      (hasPullKw || norm.includes('gom') || norm.includes('nhat')));
  const hasPullToFront =
    norm.includes('truoc mat') && (hasPullKw || norm.includes('gom'));
  const hasBindAfterPull =
    hasPullKw &&
    (norm.includes('troi chat') || norm.includes('troi') || norm.includes('khong che'));

  const hasGiantDragonTrail =
    norm.includes('rong vang khong lo') ||
    norm.includes('rong khong lo') ||
    (norm.includes('vet sang vang') && norm.includes('toc do'));

  const strippedCounterNorm = norm
    .replace(/phan don dac biet/g, '')
    .replace(/ho the phan kich/g, '')
    .replace(/phan kich dac biet/g, '')
    .replace(/phan cong tuc thi/g, '');
  const hasReflect =
    strippedCounterNorm.includes('phan don') ||
    strippedCounterNorm.includes('phan sat thuong');
  const reflectPct = hasReflect
    ? Math.max(20, Math.min(100, extractPercentAfterKeywords(strippedCounterNorm, ['phan don', 'phan sat thuong'], 40)))
    : 0;
  const reflectDuration = hasReflect
    ? Math.max(3.0, Math.min(8.0, parsedDur ?? 5.0))
    : undefined;

  const hasShield =
    norm.includes('giap ao') ||
    norm.includes('la chan') ||
    norm.includes('ho thuan') ||
    norm.includes('khien ao') ||
    /\bkhien\b/.test(norm);
  const shieldPctMaxHp = hasShield
    ? Math.max(15, Math.min(60, extractPercentAfterKeywords(norm, ['giap ao', 'la chan', 'khien'], 25)))
    : 0;
  const shieldDuration = hasShield
    ? Math.max(3.5, Math.min(10.0, parsedDur ?? 6.0))
    : undefined;

  const hasBlock =
    norm.includes('chan don') ||
    norm.includes('do don') ||
    norm.includes('vo hieu hoa don');
  const isFullNullifyBlock = norm.includes('vo hieu hoa');
  const blockPct = hasBlock
    ? isFullNullifyBlock
      ? 100
      : Math.max(50, Math.min(100, extractPercentAfterKeywords(norm, ['chan don', 'do don'], 75)))
    : 0;
  const blockDuration = hasBlock
    ? Math.max(2.5, Math.min(7.0, parsedDur ?? 4.5))
    : undefined;

  const hasteDuration = hasHaste
    ? Math.max(2.5, Math.min(7.0, parsedDur ?? 4.0))
    : undefined;

  const hasUnstoppable =
    norm.includes('mien nhiem khong che') ||
    norm.includes('ba the') ||
    norm.includes('khang khong che') ||
    norm.includes('mien khong che');
  const unstoppableDuration = hasUnstoppable
    ? Math.max(2.5, Math.min(7.0, parsedDur ?? 4.0))
    : undefined;

  // Strike mechanics
  const hasPierce =
    norm.includes('xuyen thau') ||
    norm.includes('xuyen qua nhieu') ||
    norm.includes('xuyen muc tieu') ||
    norm.includes('dam xuyen');
  const hasExecute =
    norm.includes('ket lieu') ||
    norm.includes('hanh quyet') ||
    norm.includes('tram sat');

  const visualPriority: KeywordVfxTag[] = [
    'dragon',
    'sword_qi',
    'thunder',
    'heal',
    'wind',
    'fire',
    'ice',
    'poison',
    'palm',
  ];
  const primaryVisual: KeywordVfxTag =
    visualPriority.find((t) => tags.includes(t)) ?? tags[0];

  return {
    tags,
    primaryVisual,
    delivery,
    primaryColor,
    secondaryColor,
    glowColor,
    colors: parsedColors.length > 0 ? parsedColors : [primaryColor, secondaryColor],
    projectileCount: extractProjectileCount(norm),
    durationSec: parsedDur,
    summonKind,
    shape,
    element,
    trajectory,
    isShelter,
    isBarrier: isBarrierShape,
    isCage,
    isTrap,
    structureHpPct,
    regenHpPctPerSec,
    regenMpPctPerSec,
    hasExplicitVisual,
    buffStats: {
      atkPct: atkPct || (atkSpdPct === 0 && spdPct === 0 && lifestealPct === 0 && manaStealPct === 0 ? 20 : 0),
      atkSpdPct,
      spdPct,
      lifestealPct,
      manaStealPct,
    },
    appliesSlow,
    slowPct,
    slowDuration,
    appliesSilence: hasSilence,
    silenceDuration,
    appliesBlind: hasBlind,
    blindMissPct,
    blindDuration,
    appliesArmorBreak: hasArmorBreak,
    armorBreakPct,
    armorBreakDuration,
    appliesPoison: hasPoisonDot,
    appliesKnockback: hasKnockbackKw || hasPalm || hasDragon,
    knockbackDist: hasKnockbackKw ? 115 : hasPalm || hasDragon ? 80 : 0,
    appliesPull: hasPullKw,
    pullStrength: hasPullKw ? (hasMagnetKw ? 310 : 245) : 0,
    appliesStun: Boolean(stunKind),
    stunKind,
    stunDuration,
    dotKind: dotKinds[0],
    dotKinds: dotKinds.length > 0 ? dotKinds : undefined,
    dotDuration,
    appliesDash: hasDashKw,
    dashDistance: hasDashKw ? 175 : 0,
    appliesDragonRide: hasDragonRide,
    dragonRideDuration: hasDragonRide
      ? Math.max(2.0, Math.min(5.0, parsedDur ?? 3.0))
      : undefined,
    appliesShield: hasShield,
    shieldPctMaxHp,
    shieldDuration,
    appliesReflect: hasReflect,
    reflectPct,
    reflectDuration,
    appliesBlock: hasBlock,
    blockPct,
    blockStacks: hasBlock ? 1 : 0,
    blockDuration,
    appliesCounterStance: hasCounterStance,
    counterReducePct,
    counterDuration,
    counterRadius: hasCounterStance ? 240 : 0,
    counterKnockback: hasCounterStance ? 220 : 0,
    appliesHaste: hasHaste,
    hastePct,
    hasteDuration,
    appliesUnstoppable: hasUnstoppable,
    unstoppableDuration,
    lifestealPct,
    manaStealPct,
    appliesPierce: hasPierce,
    appliesExecute: hasExecute,
    executeThresholdPct: hasExecute ? 30 : 0,
    hasSummon,
    appliesProtectVortex: hasProtectVortex,
    appliesFanBurst: hasFanBurst,
    appliesBackSweep: hasBackSweep,
    appliesDragonRain: hasDragonRain,
    appliesPullItems: hasPullItems,
    pullToFront: hasPullToFront,
    bindAfterPull: hasBindAfterPull,
    appliesGiantDragonTrail: hasGiantDragonTrail,
    followPlayer: hasFollowPlayerKw && !hasPullToFront,
    isToggleAura: hasToggleAuraKw,
    isMagnet: hasMagnetKw,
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

export type DescTokenStatus = 'matched' | 'inferred' | 'unknown' | 'neutral';

export interface DescTokenSegment {
  text: string;
  status: DescTokenStatus;
  hint?: string;
}

export interface DescTokenAnalysis {
  segments: DescTokenSegment[];
  matchedCount: number;
  inferredCount: number;
  unknownTerms: string[];
}

const MATCHED_PARSER_PHRASES: {
  phrase: string;
  hint: string;
  rawTone?: 'rong_long' | 'bay' | 'troi' | 'hoa' | 'ho_tiger' | 'da_rock' | 'den_color' | 'roi_fall' | 'mua_rain' | 'ban_shoot' | 'dat_place' | 'dat_earth';
}[] = (() => {
  const list: {
    phrase: string;
    hint: string;
    rawTone?: 'rong_long' | 'bay' | 'troi' | 'hoa' | 'ho_tiger' | 'da_rock' | 'den_color' | 'roi_fall' | 'mua_rain' | 'ban_shoot' | 'dat_place' | 'dat_earth';
  }[] = [];
  for (const r of MODULAR_SHAPE_RULES) {
    for (const p of r.patterns) {
      if (r.shape === 'dragon' && p === 'long') {
        list.push({ phrase: p, hint: 'Hình khối: Rồng', rawTone: 'rong_long' });
      } else if (r.shape === 'trap' && p === 'bay') {
        list.push({ phrase: p, hint: 'Hình khối: Bẫy', rawTone: 'bay' });
      } else if (r.shape === 'tiger' && p === 'ho') {
        list.push({ phrase: p, hint: 'Hình khối: Hổ', rawTone: 'ho_tiger' });
      } else if (r.shape === 'rock' && p === 'da') {
        list.push({ phrase: p, hint: 'Hình khối: Đá', rawTone: 'da_rock' });
      } else {
        list.push({ phrase: p, hint: `Hình khối: ${r.shape}` });
      }
    }
  }
  for (const r of KEYWORD_RULES) {
    for (const p of r.patterns) {
      if (r.tag === 'dragon' && p === 'long') continue;
      if (r.tag === 'fire' && p === 'hoa') {
        list.push({ phrase: p, hint: 'Nguyên tố: Hỏa/Hoa', rawTone: 'hoa' });
      } else {
        list.push({ phrase: p, hint: `Hiệu ứng: ${r.tag}` });
      }
    }
  }
  const extraMatched: [string, string][] = [
    // Trajectories
    ['roi tu tren troi xuong', 'Quỹ đạo: Rơi từ trên cao'],
    ['roi tu tren troi', 'Quỹ đạo: Rơi từ trên cao'],
    ['roi tu tren cao', 'Quỹ đạo: Rơi từ trên cao'],
    ['giang xuong', 'Quỹ đạo: Rơi từ trên cao'],
    ['thien thach', 'Quỹ đạo: Thiên thạch rơi'],
    ['xoay quanh nguoi', 'Quỹ đạo: Xoay quanh bản thân'],
    ['xoay quanh', 'Quỹ đạo: Xoay quanh bản thân'],
    ['quanh nguoi', 'Quỹ đạo: Xoay quanh bản thân'],
    ['vong tron', 'Quỹ đạo: Xoay vòng tròn'],
    ['ho the', 'Quỹ đạo: Hộ thể'],
    ['xoay', 'Quỹ đạo: Xoay quanh'],
    ['moc len tu duoi dat', 'Quỹ đạo: Mọc từ dưới đất'],
    ['tu duoi dat', 'Quỹ đạo: Mọc từ dưới đất'],
    ['moc tu dat', 'Quỹ đạo: Mọc từ dưới đất'],
    ['moc len', 'Quỹ đạo: Mọc từ đất'],
    ['troi len', 'Quỹ đạo: Mọc từ đất'],
    ['dam len', 'Quỹ đạo: Đâm lên từ đất'],
    ['ban ra', 'Quỹ đạo: Bắn/Phóng'],
    ['phong ra', 'Quỹ đạo: Bắn/Phóng'],
    ['lao toi', 'Quỹ đạo: Lao tới'],
    ['lao thang', 'Quỹ đạo: Lao thẳng'],
    ['phong', 'Quỹ đạo: Phóng'],
    ['nem', 'Quỹ đạo: Ném'],
    ['chuong', 'Quỹ đạo: Chưởng'],
    ['trieu hoi', 'Đặt / Triệu hồi'],
    ['tao ra', 'Đặt tại chỗ'],
    ['bien ra', 'Đặt tại chỗ'],
    ['dung', 'Dựng công trình'],
    // Shelter & Barrier
    ['vao trong', 'Trú ẩn: Vào trong'],
    ['an nap', 'Trú ẩn: Ẩn nấp'],
    ['tru an', 'Trú ẩn: Miễn sát thương'],
    ['an than', 'Trú ẩn: Ẩn thân'],
    ['ben trong', 'Trú ẩn'],
    ['chan quai vat', 'Chặn quái vật'],
    ['chan quai', 'Chặn quái vật'],
    ['do ben', 'HP công trình'],
    // Elements & Nature
    ['nuoc', 'Nguyên tố: Nước'],
    ['thuy', 'Nguyên tố: Thủy'],
    ['song nuoc', 'Nguyên tố: Nước'],
    // Colors
    ['xanh duong', 'Màu: Xanh dương'],
    ['xanh lam', 'Màu: Xanh lam'],
    ['xanh luc', 'Màu: Xanh lục'],
    ['xanh la', 'Màu: Xanh lá'],
    ['do cam', 'Màu: Đỏ cam'],
    ['do vang', 'Màu: Đỏ vàng'],
    ['do ruc', 'Màu: Đỏ'],
    ['vang xanh', 'Màu: Vàng xanh'],
    ['vang cam', 'Màu: Vàng cam'],
    ['xanh bang', 'Màu: Xanh băng'],
    ['xanh ngoc', 'Màu: Xanh ngọc'],
    ['vang', 'Màu: Vàng'],
    ['do', 'Màu: Đỏ'],
    ['cam', 'Màu: Cam'],
    ['tim', 'Màu: Tím'],
    ['trang', 'Màu: Trắng'],
    ['huyet', 'Màu: Đỏ huyết'],
    // Status, Buffs, Special Mechanics
    ['nam cham', 'Cơ chế: Nam châm'],
    ['tu truong', 'Cơ chế: Từ trường'],
    ['vo tan', 'Cơ chế: Bật/tắt vĩnh viễn'],
    ['vinh vien', 'Cơ chế: Bật/tắt vĩnh viễn'],
    ['khong gioi han', 'Cơ chế: Vô hạn'],
    ['bat tat', 'Cơ chế: Bật/tắt'],
    ['cuoi rong', 'Cơ chế: Cưỡi rồng'],
    ['vong xoay bao ve', 'Vòng xoáy bảo vệ'],
    ['hinh quat', 'Quạt năng lượng'],
    ['phan than', 'Triệu hồi phân thân'],
    ['linh thu', 'Triệu hồi linh thú'],
    ['dong bang', 'Khống chế: Đóng băng'],
    ['lam choang', 'Khống chế: Choáng'],
    ['choang', 'Khống chế: Choáng'],
    ['troi chan', 'Khống chế: Trói chân'],
    ['troi chat', 'Khống chế: Trói chặt'],
    ['giam chan', 'Khống chế: Giam chân'],
    ['lam cham', 'Hiệu ứng: Làm chậm'],
    ['giam toc', 'Hiệu ứng: Giảm tốc'],
    ['cam lang', 'Hiệu ứng: Câm lặng'],
    ['khoa chieu', 'Hiệu ứng: Khóa chiêu'],
    ['lam mu', 'Hiệu ứng: Gây mù'],
    ['gay mu', 'Hiệu ứng: Gây mù'],
    ['pha giap', 'Hiệu ứng: Phá giáp'],
    ['xuyen giap', 'Hiệu ứng: Xuyên giáp'],
    ['thieu dot', 'DoT: Thiêu đốt'],
    ['noi thuong', 'DoT: Nội thương'],
    ['nhiem doc', 'DoT: Nhiễm độc'],
    ['chay mau', 'DoT: Chảy máu'],
    ['xuyen thau', 'Xuyên thấu'],
    ['xuyen qua', 'Xuyên qua vật cản'],
    ['ket lieu', 'Kết liễu'],
    ['hoi phuc', 'Hồi phục'],
    ['hoi mau', 'Hồi HP'],
    ['hoi hp', 'Hồi HP'],
    ['hoi mp', 'Hồi MP'],
    ['hut mau', 'Hút máu'],
    ['hut noi luc', 'Hút MP'],
    ['giap ao', 'Giáp ảo'],
    ['la chan', 'Lá chắn'],
    ['khien', 'Khiên chắn'],
    ['phan don', 'Phản đòn'],
    ['chan don', 'Chặn đòn'],
    ['ba the', 'Miễn khống chế'],
    ['but toc', 'Tăng tốc'],
    ['tang toc', 'Tăng tốc'],
    ['day lui', 'Đẩy lùi'],
    ['hat tung', 'Hất tung'],
    ['hut quai', 'Hút quái'],
    ['hut vat pham', 'Hút vật phẩm'],
    ['hut', 'Hút'],
    ['keo', 'Kéo'],
    ['luot', 'Lướt'],
  ];
  for (const [phrase, hint] of extraMatched) {
    list.push({ phrase, hint });
  }
  list.push({ phrase: 'den', hint: 'Màu: Đen', rawTone: 'den_color' });
  list.push({ phrase: 'roi', hint: 'Quỹ đạo: Rơi từ trên cao', rawTone: 'roi_fall' });
  list.push({ phrase: 'mua', hint: 'Quỹ đạo: Mưa rơi từ trên cao', rawTone: 'mua_rain' });
  list.push({ phrase: 'ban', hint: 'Quỹ đạo: Bắn', rawTone: 'ban_shoot' });
  list.push({ phrase: 'dat', hint: 'Đặt tại chỗ', rawTone: 'dat_place' });
  list.push({ phrase: 'dat', hint: 'Nguyên tố: Đất/Đá', rawTone: 'dat_earth' });
  // Dedupe & sort longest phrases first
  const seen = new Set<string>();
  return list
    .filter((it) => {
      const k = `${it.phrase}|${it.rawTone ?? ''}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => b.phrase.split(' ').length - a.phrase.split(' ').length || b.phrase.length - a.phrase.length);
})();

const INFERRED_PARSER_PHRASES: Record<string, string> = {
  'vong sang': 'Suy luận: Vòng sáng cơ bản',
  'hao quang': 'Suy luận: Hào quang bao quanh',
  'nang luong': 'Suy luận: Năng lượng Arcane',
  'luong khi': 'Suy luận: Luồng khí công kích',
  'tu luc': 'Suy luận: Tụ lực tại chỗ',
  'bung no': 'Suy luận: Bùng nổ diện rộng',
  'can quet': 'Suy luận: Đánh càn quét',
  'truy duoi': 'Suy luận: Đạn truy đuổi',
  'xung quanh nhan vat': 'Suy luận: Bám quanh nhân vật',
  'quanh nhan vat': 'Suy luận: Bám quanh nhân vật',
  'quanh ban than': 'Suy luận: Bám quanh nhân vật',
  'xung quanh': 'Suy luận: Vùng xung quanh',
  'dien rong': 'Suy luận: Phạm vi diện rộng',
  'lien tuc': 'Suy luận: Gây sát thương theo nhịp',
  'truoc mat': 'Suy luận: Hướng trước mặt',
  'sau lung': 'Suy luận: Quét phía sau',
  'cuong hoa': 'Suy luận: Buff chỉ số',
  'sat thuong': 'Suy luận: Sát thương chiêu',
  'cong kich': 'Suy luận: Tăng công kích',
  'toc danh': 'Suy luận: Tăng tốc đánh',
  'toc do': 'Suy luận: Tốc độ',
  'sinh luc': 'Suy luận: HP',
  'noi luc': 'Suy luận: MP',
  'vat pham': 'Suy luận: Vật phẩm rơi',
  'chong do': 'Suy luận: Giảm sát thương',
  'bao ve': 'Suy luận: Phòng hộ',
  'tan cong': 'Suy luận: Đánh trúng địch',
  'tinh the': 'Suy luận: Tinh thể',
  'canh hoa': 'Suy luận: Hoa',
  'go': 'Suy luận: Vật liệu tự nhiên',
  'sat': 'Suy luận: Vật liệu kim loại',
  'vai': 'Suy luận: Vải lều',
};

const NEUTRAL_VI_WORDS = new Set([
  'va', 'cua', 'voi', 'cho', 'tu', 'tai', 'vao', 'ra', 'len', 'xuong', 'trong', 'ngoai',
  'tren', 'duoi', 'sau', 'truoc', 'khi', 'moi', 'neu', 'thi', 'ma', 'bi', 'duoc', 'lam',
  'gay', 'tao', 'thanh', 'mot', 'hai', 'ba', 'bon', 'nam', 'sau', 'bay', 'tam', 'chin',
  'muoi', 'nhieu', 'cac', 'nhung', 'moi', 'tat', 'ca', 'ban', 'than', 'nhan', 'vat', 'nguoi',
  'choi', 'muc', 'tieu', 'ke', 'dich', 'quai', 'ben', 'phia', 'vi', 'tri', 'vung', 'huong',
  'di', 'chuyen', 'den', 've', 'lai', 'them', 'nhe', 'manh', 'lon', 'nho', 'nhanh', 'cham',
  'cao', 'rong', 'xa', 'gan', 'ngan', 'dai', 'suot', 'cung', 'dong', 'thoi', 'do', 'ngay',
  'lap', 'tuc', 'tu', 'chinh', 'bang', 'nhu', 'giong', 'co', 'khong', 'chi', 'con', 'dang',
  'se', 'da', 'nay', 'kia', 'noi', 'loai', 'hinh', 'dang', 'chan', 'tay', 'troi', 'chi',
  'dinh', 'the', 'qua', 'theo', 'giay', 'hp', 'mp', 'mana', 'mau', 'o', 'de', 'co', 'giup',
  'nhay', 'buoc', 'chan', 'chay', 'bay', 'nhat', 'toan', 'bo', 'phan', 'hoi', 'mat', 'luot',
  'dot', 'lan', 'con', 'cay', 'ngoai', 'can', 'luon', 'het', 'rat', 'cuc', 'sieu', 'bi', 'kip',
  'mat', 'tich', 'vo', 'cong', 'chieu', 'thuc', 'ky', 'nang', 'tu', 'dong', 'viec', 'xem', 'thu',
  'xoa', 'huy', 'nang', 'do', 'vua', 'du', 'cac', 'con', 'luong', 'tia', 'mui', 'vien', 'qua',
  'cai', 'chiec', 'ngoi', 'buc', 'toa', 'hang', 'khung', 'khoi', 'tang', 'hon', 'bong', 'hoa', 'roi',
]);

export function analyzeDescriptionTokens(description: string): DescTokenAnalysis {
  const raw = description || '';
  if (!raw.trim()) {
    return { segments: [], matchedCount: 0, inferredCount: 0, unknownTerms: [] };
  }

  // Split into alternating word/number tokens vs separators (preserving exact original text)
  const pieces = raw.match(/[\p{L}\p{N}%]+|[^\p{L}\p{N}%]+/gu) ?? [raw];
  const wordIndices: number[] = [];
  const wordNorms: string[] = [];
  const wordLowers: string[] = [];

  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (/^[\p{L}\p{N}%]+$/u.test(p)) {
      wordIndices.push(i);
      wordNorms.push(normalizeVietnamese(p));
      wordLowers.push(p.toLowerCase());
    }
  }

  const wordStatus: DescTokenStatus[] = new Array(wordIndices.length).fill('neutral');
  const wordHint: (string | undefined)[] = new Array(wordIndices.length).fill(undefined);
  const consumed = new Array(wordIndices.length).fill(false);

  const canSpanMatch = (wIdx: number, phraseWords: string[], rawTone?: string): boolean => {
    if (wIdx + phraseWords.length > wordNorms.length) return false;
    for (let k = 0; k < phraseWords.length; k++) {
      if (consumed[wIdx + k]) return false;
      // Ensure adjacent words are only separated by spaces (not punctuation like comma/period)
      if (k > 0) {
        const prevPieceIdx = wordIndices[wIdx + k - 1];
        const curPieceIdx = wordIndices[wIdx + k];
        for (let s = prevPieceIdx + 1; s < curPieceIdx; s++) {
          if (!/^\s+$/.test(pieces[s])) return false;
        }
      }
      if (wordNorms[wIdx + k] !== phraseWords[k]) return false;
    }
    if (rawTone === 'rong_long') {
      const r = wordLowers[wIdx];
      if (r === 'lồng' || r === 'lòng') return false;
    } else if (rawTone === 'bay') {
      if (wordLowers[wIdx] !== 'bẫy') return false;
    } else if (rawTone === 'hoa') {
      const r = wordLowers[wIdx];
      if (r === 'hóa' || r === 'hoá' || r === 'hòa' || r === 'hoà' || r === 'họa') return false;
    } else if (rawTone === 'ho_tiger') {
      if (wordLowers[wIdx] !== 'hổ') return false;
    } else if (rawTone === 'da_rock') {
      if (wordLowers[wIdx] !== 'đá') return false;
    } else if (rawTone === 'den_color') {
      if (wordLowers[wIdx] !== 'đen') return false;
    } else if (rawTone === 'roi_fall') {
      if (wordLowers[wIdx] !== 'rơi') return false;
    } else if (rawTone === 'mua_rain') {
      if (wordLowers[wIdx] !== 'mưa') return false;
    } else if (rawTone === 'ban_shoot') {
      if (wordLowers[wIdx] !== 'bắn') return false;
    } else if (rawTone === 'dat_place') {
      if (wordLowers[wIdx] !== 'đặt') return false;
    } else if (rawTone === 'dat_earth') {
      if (wordLowers[wIdx] !== 'đất') return false;
    }
    return true;
  };

  let matchedCount = 0;
  let inferredCount = 0;

  // Pass 1: Match exact parser dictionary phrases (longest first)
  for (let w = 0; w < wordIndices.length; w++) {
    if (consumed[w]) continue;

    // Numeric parameters like 150%, 6s, 30giay
    if (/^\d+(?:%|s)?$/.test(wordNorms[w])) {
      consumed[w] = true;
      wordStatus[w] = 'matched';
      wordHint[w] = 'Thông số số lượng / % / thời gian';
      matchedCount++;
      continue;
    }

    let foundMatch = false;
    for (const entry of MATCHED_PARSER_PHRASES) {
      const pw = entry.phrase.split(' ');
      if (canSpanMatch(w, pw, entry.rawTone)) {
        for (let k = 0; k < pw.length; k++) {
          consumed[w + k] = true;
          wordStatus[w + k] = 'matched';
          wordHint[w + k] = entry.hint;
        }
        matchedCount++;
        w += pw.length - 1;
        foundMatch = true;
        break;
      }
    }
    if (foundMatch) continue;

    // Pass 2: Check near-synonym / inferred phrases
    for (const len of [4, 3, 2, 1]) {
      if (w + len > wordIndices.length) continue;
      const sliceWords: string[] = [];
      let validSeq = true;
      for (let k = 0; k < len; k++) {
        if (consumed[w + k]) {
          validSeq = false;
          break;
        }
        if (k > 0) {
          for (let s = wordIndices[w + k - 1] + 1; s < wordIndices[w + k]; s++) {
            if (!/^\s+$/.test(pieces[s])) validSeq = false;
          }
        }
        sliceWords.push(wordNorms[w + k]);
      }
      if (!validSeq) continue;
      const key = sliceWords.join(' ');
      if (INFERRED_PARSER_PHRASES[key]) {
        for (let k = 0; k < len; k++) {
          consumed[w + k] = true;
          wordStatus[w + k] = 'inferred';
          wordHint[w + k] = INFERRED_PARSER_PHRASES[key];
        }
        inferredCount++;
        w += len - 1;
        foundMatch = true;
        break;
      }
    }
    if (foundMatch) continue;

    // Pass 3: Neutral connector words vs unknown gameplay words
    const normW = wordNorms[w];
    if (NEUTRAL_VI_WORDS.has(normW) || normW.length <= 1) {
      consumed[w] = true;
      wordStatus[w] = 'neutral';
    } else {
      consumed[w] = true;
      wordStatus[w] = 'unknown';
      wordHint[w] = 'Chưa có trong từ điển Skill Parser (sẽ bỏ qua hoặc dùng hiệu ứng mặc định)';
    }
  }

  // Merge adjacent pieces with same status (preserving whitespace inside matching runs!)
  const pieceToWordIdx = new Map<number, number>();
  wordIndices.forEach((pi, wi) => pieceToWordIdx.set(pi, wi));

  const segments: DescTokenSegment[] = [];
  const unknownTerms: string[] = [];
  const seenUnknown = new Set<string>();

  let i = 0;
  while (i < pieces.length) {
    const wi = pieceToWordIdx.get(i);
    if (wi === undefined) {
      segments.push({ text: pieces[i], status: 'neutral' });
      i++;
      continue;
    }
    const status = wordStatus[wi];
    const hint = wordHint[wi];
    let combined = pieces[i];
    let j = i + 1;
    // Coalesce consecutive space + same non-neutral status tokens into readable phrases
    while (j + 1 < pieces.length && /^\s+$/.test(pieces[j])) {
      const nextWi = pieceToWordIdx.get(j + 1);
      if (nextWi !== undefined && wordStatus[nextWi] === status && (status !== 'matched' || wordHint[nextWi] === hint)) {
        combined += pieces[j] + pieces[j + 1];
        j += 2;
      } else {
        break;
      }
    }
    segments.push({ text: combined, status, hint });
    if (status === 'unknown') {
      const cleaned = combined.trim();
      if (cleaned && !seenUnknown.has(cleaned.toLowerCase())) {
        seenUnknown.add(cleaned.toLowerCase());
        unknownTerms.push(cleaned);
      }
    }
    i = j;
  }

  return { segments, matchedCount, inferredCount, unknownTerms };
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
  if (
    norm.includes('bay len') ||
    norm.includes('khong trung') ||
    norm.includes('luot nhanh') ||
    norm.includes('xuyen dia hinh') ||
    norm.includes('cuoi rong') ||
    norm.includes('rong bay theo') ||
    norm.includes('luot theo huong rong')
  ) {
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
        const baseDef = baseCatalogMap.get(manual.id);
        if (
          manual.id === 'mat_tich_giang_long_thap_bat_chuong' &&
          baseDef?.subSkills &&
          baseDef.subSkills.length >= 8 &&
          manual.sub_skills.length < 8
        ) {
          continue;
        }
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
