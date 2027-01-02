import type { OwnedSkill, SkillId, SkillRarity, SkillTemplate } from './types.ts';

export const RARITY_INFO: Record<
  SkillRarity,
  {
    label: string;
    color: string;
    border: string;
    bg: string;
    mult: number;
    weight: number;
    bonusRange: [number, number];
  }
> = {
  common: {
    label: 'Thường',
    color: '#cbd5e1',
    border: 'rgba(203, 213, 225, 0.5)',
    bg: 'rgba(51, 65, 85, 0.65)',
    mult: 1.0,
    weight: 42,
    bonusRange: [0, 8],
  },
  rare: {
    label: 'Hiếm',
    color: '#60a5fa',
    border: 'rgba(96, 165, 250, 0.72)',
    bg: 'rgba(30, 58, 138, 0.55)',
    mult: 1.25,
    weight: 33,
    bonusRange: [8, 18],
  },
  epic: {
    label: 'Sử Thi',
    color: '#c084fc',
    border: 'rgba(192, 132, 252, 0.8)',
    bg: 'rgba(88, 28, 135, 0.55)',
    mult: 1.55,
    weight: 18,
    bonusRange: [16, 30],
  },
  mythic: {
    label: 'Thần Thoại',
    color: '#fb7185',
    border: 'rgba(251, 113, 133, 0.9)',
    bg: 'rgba(136, 19, 55, 0.62)',
    mult: 1.9,
    weight: 7,
    bonusRange: [28, 45],
  },
};

export const SKILL_TEMPLATES: Record<string, SkillTemplate> = {
  shadow_clone: {
    id: 'shadow_clone',
    name: 'Phân Thân',
    shortDesc: 'Tạo bản sao 50% máu chịu sát thương & di chuyển (10s)',
    color: '#818cf8',
    glow: '#c7d2fe',
    cooldown: 30,
    mpCost: 40,
    baseDamage: 0,
    range: 140,
    icon: 'clone',
  },
  necromancy_summon: {
    id: 'necromancy_summon',
    name: 'Triệu Hồi Cõi Chết',
    shortDesc: 'AOE nhỏ triệu hồi vĩnh viễn xác quái (Tối đa 20 điểm Linh hồn)',
    color: '#10b981',
    glow: '#a7f3d0',
    cooldown: 6.0,
    mpCost: 35,
    baseDamage: 48,
    range: 120,
    icon: 'skull',
  },
  condensed_wind: {
    id: 'condensed_wind',
    name: 'Gió Cô Đặc',
    shortDesc: 'Chưởng vùng lạnh chữ nhật rút 5% HP/s & làm chậm 30%',
    color: '#22d3ee',
    glow: '#cffafe',
    cooldown: 7.0,
    mpCost: 40,
    baseDamage: 5,
    range: 280,
    icon: 'wind',
  },
};

export const CORE_SKILL_IDS: SkillId[] = [
  'shadow_clone',
  'necromancy_summon',
  'condensed_wind',
];

export function registerDynamicSkillTemplate(tpl: SkillTemplate) {
  SKILL_TEMPLATES[tpl.id] = tpl;
}

export function unregisterDynamicSkillTemplate(skillId: SkillId) {
  if (!CORE_SKILL_IDS.includes(skillId)) {
    delete SKILL_TEMPLATES[skillId];
  }
}

export function getAllSkillTemplates(): SkillTemplate[] {
  return Object.values(SKILL_TEMPLATES);
}

export function getSkillTemplate(skillId: SkillId): SkillTemplate {
  return (
    SKILL_TEMPLATES[skillId] ?? {
      id: skillId,
      name: skillId,
      shortDesc: 'Kỹ năng võ công đặc biệt',
      color: '#38bdf8',
      glow: '#bae6fd',
      cooldown: 6.0,
      mpCost: 35,
      baseDamage: 55,
      range: 240,
      icon: 'burst',
    }
  );
}

let skillUidCounter = 1;

export function rollRarity(guaranteedMin?: SkillRarity): SkillRarity {
  const order: SkillRarity[] = ['common', 'rare', 'epic', 'mythic'];
  const minIndex = guaranteedMin ? order.indexOf(guaranteedMin) : 0;
  const pool = order.slice(minIndex).map((r) => ({ r, w: RARITY_INFO[r].weight }));
  const total = pool.reduce((sum, item) => sum + item.w, 0);
  let pick = Math.random() * total;
  for (const item of pool) {
    pick -= item.w;
    if (pick <= 0) return item.r;
  }
  return pool[pool.length - 1].r;
}

export function generateRandomSkill(guaranteedMin?: SkillRarity): OwnedSkill {
  const skillId = CORE_SKILL_IDS[Math.floor(Math.random() * CORE_SKILL_IDS.length)];
  const rarity = rollRarity(guaranteedMin);
  const [minB, maxB] = RARITY_INFO[rarity].bonusRange;
  const bonusDmgPct = Math.round(minB + Math.random() * (maxB - minB));
  return {
    uid: `sk_${Date.now().toString(36)}_${skillUidCounter++}`,
    skillId,
    rarity,
    level: 1,
    bonusDmgPct,
  };
}

export function computeSkillDamage(skill: OwnedSkill, heroInt = 30): number {
  const tpl = getSkillTemplate(skill.skillId);
  if (tpl.baseDamage <= 0) return 0;
  const rMult = RARITY_INFO[skill.rarity].mult;
  const lvMult = 1 + (skill.level - 1) * 0.28;
  const bonusMult = 1 + skill.bonusDmgPct / 100;
  const intMult = 1 + Math.max(0, heroInt - 30) * 0.025;
  return Math.round(tpl.baseDamage * rMult * lvMult * bonusMult * intMult);
}

export function computeSkillCooldown(skill: OwnedSkill): number {
  const tpl = getSkillTemplate(skill.skillId);
  const reduction = Math.min(0.32, (skill.level - 1) * 0.06);
  return Math.max(0.8, Number((tpl.cooldown * (1 - reduction)).toFixed(2)));
}
