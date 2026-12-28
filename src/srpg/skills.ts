import type { SkillAffix, SkillInstance, SkillRarity, SkillTemplate } from './types.ts';

export const RARITY_META: Record<
  SkillRarity,
  { label: string; color: string; bg: string; border: string; ring: string; rank: number; salvageGems: number; upgradeGold: number }
> = {
  common: {
    label: 'Thường',
    color: 'text-slate-200',
    bg: 'bg-slate-700/45',
    border: 'border-slate-400/40',
    ring: 'ring-slate-400/50',
    rank: 1,
    salvageGems: 15,
    upgradeGold: 120,
  },
  rare: {
    label: 'Hiếm',
    color: 'text-sky-200',
    bg: 'bg-sky-900/55',
    border: 'border-sky-400/50',
    ring: 'ring-sky-400/60',
    rank: 2,
    salvageGems: 35,
    upgradeGold: 220,
  },
  epic: {
    label: 'Sử Thi',
    color: 'text-violet-200',
    bg: 'bg-violet-900/55',
    border: 'border-violet-400/55',
    ring: 'ring-violet-400/70',
    rank: 3,
    salvageGems: 80,
    upgradeGold: 380,
  },
  ssr: {
    label: 'Thần Thoại',
    color: 'text-amber-200',
    bg: 'bg-amber-900/50',
    border: 'border-amber-400/75',
    ring: 'ring-amber-400/90',
    rank: 4,
    salvageGems: 200,
    upgradeGold: 600,
  },
};

export const SKILL_TEMPLATES: SkillTemplate[] = [
  // === COMMON ===
  {
    id: 'heavy_slash',
    name: 'Trọng Trảm',
    rarity: 'common',
    category: 'attack',
    description: 'Chém mạnh gây 125% sát thương cận chiến.',
    power: 1.25,
    range: 1,
    cooldown: 1,
    aoe: 'single',
    color: '#94a3b8',
  },
  {
    id: 'pierce_thrust',
    name: 'Xuyên Kích',
    rarity: 'common',
    category: 'attack',
    description: 'Đâm xuyên phá 20% phòng thủ mục tiêu trong 2 lượt.',
    power: 1.15,
    range: 1,
    cooldown: 2,
    aoe: 'single',
    effectTag: 'armor_break',
    color: '#94a3b8',
  },
  {
    id: 'spark_bolt',
    name: 'Tia Lửa',
    rarity: 'common',
    category: 'magic',
    description: 'Bắn tia lửa phép tầm 2 gây 115% sát thương.',
    power: 1.15,
    range: 2,
    cooldown: 1,
    aoe: 'single',
    color: '#fb923c',
  },
  {
    id: 'first_aid',
    name: 'Sơ Cứu',
    rarity: 'common',
    category: 'support',
    description: 'Hồi phục 32% HP tối đa cho đồng minh tầm 2.',
    power: 0.32,
    range: 2,
    cooldown: 2,
    aoe: 'single',
    effectTag: 'heal',
    color: '#34d399',
  },
  {
    id: 'iron_guard',
    name: 'Bức Tường Đồng',
    rarity: 'common',
    category: 'passive',
    description: 'Nội tại: Tăng 16% phòng thủ khi đứng trên rừng hoặc pháo đài.',
    power: 0.16,
    range: 0,
    cooldown: 0,
    aoe: 'self',
    effectTag: 'fort_wall',
    color: '#64748b',
  },
  {
    id: 'wind_stride',
    name: 'Tật Phong',
    rarity: 'common',
    category: 'support',
    description: 'Tăng +2 ô di chuyển cho bản thân hoặc đồng minh trong 2 lượt.',
    power: 2,
    range: 2,
    cooldown: 3,
    aoe: 'single',
    effectTag: 'buff_move',
    color: '#38bdf8',
  },

  // === RARE ===
  {
    id: 'frost_arrow',
    name: 'Băng Tiễn',
    rarity: 'rare',
    category: 'magic',
    description: 'Gây 135% sát thương tầm 2 và làm chậm địch 2 lượt.',
    power: 1.35,
    range: 2,
    cooldown: 2,
    aoe: 'single',
    effectTag: 'slow',
    color: '#38bdf8',
  },
  {
    id: 'cross_fire',
    name: 'Hỏa Cầu Chữ Thập',
    rarity: 'rare',
    category: 'magic',
    description: 'Nổ hỏa cầu tầm 3 gây 110% sát thương vùng chữ thập.',
    power: 1.1,
    range: 3,
    cooldown: 3,
    aoe: 'cross',
    color: '#f97316',
  },
  {
    id: 'shield_wall',
    name: 'Hộ Thuẫn Sắt',
    rarity: 'rare',
    category: 'support',
    description: 'Tăng +35% DEF trong 2 lượt cho bản thân hoặc đồng minh.',
    power: 0.35,
    range: 2,
    cooldown: 3,
    aoe: 'single',
    effectTag: 'buff_def',
    color: '#60a5fa',
  },
  {
    id: 'war_cry',
    name: 'Cuồng Chiến Khí',
    rarity: 'rare',
    category: 'support',
    description: 'Tăng +30% ATK trong 2 lượt cho bản thân hoặc đồng minh.',
    power: 0.3,
    range: 2,
    cooldown: 3,
    aoe: 'single',
    effectTag: 'buff_atk',
    color: '#f43f5e',
  },
  {
    id: 'thorns_counter',
    name: 'Phản Kích Chết Chóc',
    rarity: 'rare',
    category: 'passive',
    description: 'Nội tại: Sát thương phản đòn tăng thêm +32%.',
    power: 0.32,
    range: 0,
    cooldown: 0,
    aoe: 'self',
    effectTag: 'counter_plus',
    color: '#38bdf8',
  },
  {
    id: 'lucky_hunter',
    name: 'Thợ Săn Bảo Vật',
    rarity: 'rare',
    category: 'passive',
    description: 'Nội tại: Tăng +25% tỉ lệ quái rớt kỹ năng hiếm khi hạ gục.',
    power: 0.25,
    range: 0,
    cooldown: 0,
    aoe: 'self',
    effectTag: 'loot_luck',
    color: '#2dd4bf',
  },
  {
    id: 'class_breaker',
    name: 'Thợ Săn Khắc Chế',
    rarity: 'rare',
    category: 'passive',
    description: 'Nội tại: Gây thêm +22% sát thương khi đánh binh chủng bị khắc.',
    power: 0.22,
    range: 0,
    cooldown: 0,
    aoe: 'self',
    effectTag: 'hunter',
    color: '#0ea5e9',
  },

  // === EPIC ===
  {
    id: 'twin_blade',
    name: 'Liên Hoàn Trảm',
    rarity: 'epic',
    category: 'attack',
    description: 'Vung 2 nhát chém liên tiếp gây tổng 168% sát thương.',
    power: 1.68,
    range: 1,
    cooldown: 2,
    aoe: 'single',
    effectTag: 'double_hit',
    color: '#a855f7',
  },
  {
    id: 'blood_lance',
    name: 'Huyết Thương Phá Trận',
    rarity: 'epic',
    category: 'attack',
    description: 'Đâm mạnh gây 148% sát thương và hút 40% lượng máu gây ra.',
    power: 1.48,
    range: 1,
    cooldown: 2,
    aoe: 'single',
    effectTag: 'lifesteal_40',
    color: '#c026d3',
  },
  {
    id: 'holy_nova',
    name: 'Thánh Quang Toàn Đội',
    rarity: 'epic',
    category: 'support',
    description: 'Hồi phục 30% HP tối đa cho đồng minh trong vùng 3×3.',
    power: 0.3,
    range: 2,
    cooldown: 3,
    aoe: 'ally_aoe',
    effectTag: 'heal',
    color: '#34d399',
  },
  {
    id: 'thunder_arc',
    name: 'Lôi Đình Phá Giáp',
    rarity: 'epic',
    category: 'magic',
    description: 'Gọi sét tầm 3 gây 135% sát thương chữ thập và phá giáp địch.',
    power: 1.35,
    range: 3,
    cooldown: 3,
    aoe: 'cross',
    effectTag: 'armor_break',
    color: '#8b5cf6',
  },
  {
    id: 'soul_siphon',
    name: 'Huyết Hồn',
    rarity: 'epic',
    category: 'passive',
    description: 'Nội tại: Hồi 18% HP tối đa mỗi khi hạ gục một kẻ địch.',
    power: 0.18,
    range: 0,
    cooldown: 0,
    aoe: 'self',
    effectTag: 'soul_siphon',
    color: '#c084fc',
  },
  {
    id: 'lone_wolf',
    name: 'Dũng Sĩ Đơn Độc',
    rarity: 'epic',
    category: 'passive',
    description: 'Nội tại: Tăng +22% ATK khi không có đồng minh đứng sát cạnh.',
    power: 0.22,
    range: 0,
    cooldown: 0,
    aoe: 'self',
    effectTag: 'solo_fury',
    color: '#9333ea',
  },

  // === SSR / MYTHIC ===
  {
    id: 'sky_judgment',
    name: 'Thiên Phạt Lôi Kích',
    rarity: 'ssr',
    category: 'magic',
    description: 'Tuyệt kỹ: Giáng sét diện rộng 3×3 tầm 3, gây 148% sát thương & làm chậm.',
    power: 1.48,
    range: 3,
    cooldown: 4,
    aoe: 'square3',
    effectTag: 'slow',
    color: '#f59e0b',
  },
  {
    id: 'sovereign_cleave',
    name: 'Bá Vương Trảm',
    rarity: 'ssr',
    category: 'attack',
    description: 'Tuyệt kỹ: Chém hủy diệt gây 195% sát thương, phá giáp & hút 40% máu.',
    power: 1.95,
    range: 1,
    cooldown: 3,
    aoe: 'single',
    effectTag: 'lifesteal_40',
    color: '#fbbf24',
  },
  {
    id: 'eternal_blessing',
    name: 'Ân Điển Vĩnh Hằng',
    rarity: 'ssr',
    category: 'support',
    description: 'Tuyệt kỹ: Hồi 45% HP và tăng +30% ATK vùng 3×3 đồng minh.',
    power: 0.45,
    range: 2,
    cooldown: 4,
    aoe: 'ally_aoe',
    effectTag: 'heal',
    color: '#facc15',
  },
  {
    id: 'astral_tempo',
    name: 'Tinh Hà Tụ Năng',
    rarity: 'ssr',
    category: 'passive',
    description: 'Nội tại Thần Thoại: Mọi kỹ năng chủ động giảm 1 lượt hồi chiêu tối đa.',
    power: 1,
    range: 0,
    cooldown: 0,
    aoe: 'self',
    effectTag: 'quick_charge',
    color: '#f59e0b',
  },
  {
    id: 'dragon_meteor',
    name: 'Hắc Long Thiên Hỏa',
    rarity: 'ssr',
    category: 'magic',
    description: 'Tuyệt kỹ: Triệu hồi thiên thạch nổ 3×3 tầm 3, gây 160% sát thương phá giáp.',
    power: 1.6,
    range: 3,
    cooldown: 4,
    aoe: 'square3',
    effectTag: 'armor_break',
    color: '#f97316',
  },
];

export function getSkillTemplate(id: string): SkillTemplate {
  return SKILL_TEMPLATES.find((s) => s.id === id) || SKILL_TEMPLATES[0];
}

function rollRandomAffix(rarity: SkillRarity): SkillAffix | null {
  const chance = rarity === 'ssr' ? 1 : rarity === 'epic' ? 0.85 : rarity === 'rare' ? 0.65 : 0.35;
  if (Math.random() > chance) return null;

  const mult = rarity === 'ssr' ? 1.8 : rarity === 'epic' ? 1.4 : rarity === 'rare' ? 1.1 : 0.8;
  const pool: SkillAffix[] = [
    { key: 'atkPct', label: `+${Math.round(6 * mult)}% ATK`, value: Math.round(6 * mult) },
    { key: 'defPct', label: `+${Math.round(7 * mult)}% DEF`, value: Math.round(7 * mult) },
    { key: 'lifesteal', label: `Hút máu +${Math.round(8 * mult)}%`, value: Math.round(8 * mult) },
    { key: 'advantagePct', label: `Khắc chế +${Math.round(9 * mult)}%`, value: Math.round(9 * mult) },
  ];
  if (rarity === 'epic' || rarity === 'ssr') {
    pool.push({ key: 'range', label: '+1 Tầm thi triển', value: 1 });
    pool.push({ key: 'cdReduce', label: '-1 Hồi chiêu', value: 1 });
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createSkillInstance(
  templateId: string,
  source: SkillInstance['source'],
  forceAffix = false
): SkillInstance {
  const tpl = getSkillTemplate(templateId);
  let affix = rollRandomAffix(tpl.rarity);
  if (forceAffix && !affix) {
    affix = { key: 'atkPct', label: '+8% ATK', value: 8 };
  }
  return {
    uid: `sk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    templateId: tpl.id,
    level: 1,
    affix,
    source,
    obtainedAt: Date.now(),
  };
}

export function rollRarity(
  pityCounter: number,
  guaranteedMin?: SkillRarity,
  rarityBoost = 0
): SkillRarity {
  if (pityCounter >= 29) return 'ssr';
  const r = Math.random();
  const ssrChance = Math.min(0.18, 0.045 + rarityBoost * 0.08);
  const epicChance = Math.min(0.35, 0.14 + rarityBoost * 0.12);
  const rareChance = 0.34;

  let picked: SkillRarity;
  if (r < ssrChance) picked = 'ssr';
  else if (r < ssrChance + epicChance) picked = 'epic';
  else if (r < ssrChance + epicChance + rareChance) picked = 'rare';
  else picked = 'common';

  if (guaranteedMin) {
    if (RARITY_META[picked].rank < RARITY_META[guaranteedMin].rank) {
      return guaranteedMin;
    }
  }
  return picked;
}

export function rollRandomSkill(
  source: SkillInstance['source'],
  pityCounter: number,
  guaranteedMin?: SkillRarity,
  rarityBoost = 0
): { skill: SkillInstance; nextPity: number } {
  const rarity = rollRarity(pityCounter, guaranteedMin, rarityBoost);
  const pool = SKILL_TEMPLATES.filter((s) => s.rarity === rarity);
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  const skill = createSkillInstance(tpl.id, source);
  const nextPity = rarity === 'ssr' ? 0 : pityCounter + 1;
  return { skill, nextPity };
}

export function getEffectiveCooldown(inst: SkillInstance, allHeroSkills: SkillInstance[]): number {
  const tpl = getSkillTemplate(inst.templateId);
  if (tpl.category === 'passive') return 0;
  let cd = tpl.cooldown;
  if (inst.affix?.key === 'cdReduce') cd -= inst.affix.value;
  const hasQuickCharge = allHeroSkills.some(
    (s) => getSkillTemplate(s.templateId).effectTag === 'quick_charge'
  );
  if (hasQuickCharge) cd -= 1;
  return Math.max(1, cd);
}

export function getEffectiveRange(inst: SkillInstance): number {
  const tpl = getSkillTemplate(inst.templateId);
  let r = tpl.range;
  if (inst.affix?.key === 'range' && tpl.range > 0) r += inst.affix.value;
  return r;
}

export function getEffectivePower(inst: SkillInstance): number {
  const tpl = getSkillTemplate(inst.templateId);
  return tpl.power * (1 + (inst.level - 1) * 0.14);
}
