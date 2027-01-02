import { normalizeVietnamese, parseDropVfxFromVietnameseText, parseVfxFromVietnameseDesc, type CatalogItemDef } from './itemsCatalog.ts';
import type { SkillRarity, SubSkillBehaviorType, SubSkillHotkey } from './types.ts';

export const CUSTOM_MANUALS_STORAGE_KEY = 'roe_custom_mat_tich_v1';

export interface CustomManualUnlockJson {
  skill_level?: number;
  casts?: number;
  label?: string;
}

export interface CustomManualSubSkillJson {
  id: string;
  name: string;
  unlock_condition: CustomManualUnlockJson;
  behavior_type: SubSkillBehaviorType;
  cooldown: number;
  mp_cost: number;
  damage_multiplier: number;
  vfx_description: string;
}

export interface CustomManualJson {
  id: string;
  name: string;
  type: 'skill_book';
  rarity: SkillRarity;
  image?: string;
  stats: {
    mpCost: number;
    cooldown: number;
    baseDamage: number;
    range: number;
    healAmount?: number;
  };
  description: string;
  drop_vfx_description: string;
  sub_skills: CustomManualSubSkillJson[];
}

export interface CustomManualSkillProgress {
  level: number;
  rarity: SkillRarity;
  castCount: number;
}

export interface CustomManualPlayerState {
  unlockedSkillIds: string[];
  subSkillBindings: Partial<Record<SubSkillHotkey, string>>;
  subSkillAutoCombo: Record<string, boolean>;
  skillProgress: Record<string, CustomManualSkillProgress>;
  giangLongUsedSubIds?: string[];
}

export interface CustomManualBackupPayload {
  version: 1;
  updatedAt: string;
  items: CustomManualJson[];
  playerState: CustomManualPlayerState;
}

export const DROP_VFX_PRESETS: { label: string; text: string }[] = [
  {
    label: 'Rồng lửa hội tụ',
    text: 'Mặt đất rung lắc, 4 con rồng đỏ vàng bay hội tụ vào cuốn bí kíp rồi phát ánh sáng bùng nổ.',
  },
  {
    label: 'Thiên lôi giáng',
    text: 'Không gian rung chuyển mạnh, 5 tia sấm sét vàng xanh giáng xuống rồi bừng sáng chói lòa.',
  },
  {
    label: 'Hàn băng tụ linh',
    text: 'Băng tuyết xoay vòng xanh băng hội tụ vào bí kíp kèm ánh sáng tinh thể lạnh giá.',
  },
  {
    label: 'Thanh liên tỏa sáng',
    text: 'Vòng sáng xanh ngọc tỏa rộng nhẹ nhàng, cánh hoa sen hồi phục bay quanh bí kíp.',
  },
];

export const MAIN_VFX_PRESETS: { label: string; text: string }[] = [
  {
    label: 'Hỏa Long Chưởng',
    text: 'Thi triển chưởng lực hóa thành rồng lửa đỏ vàng lao thẳng về phía trước, thiêu đốt và đẩy lùi kẻ địch.',
  },
  {
    label: 'Lôi Kiếm Xuyên Phá',
    text: 'Phóng ra 3 luồng kiếm khí sấm sét vàng xanh lao xuyên mục tiêu và phát nổ tia chớp.',
  },
  {
    label: 'Hàn Băng Diện Rộng',
    text: 'Triệu hồi bão tuyết xanh băng xoay tròn diện rộng làm chậm và đóng băng kẻ địch.',
  },
  {
    label: 'Thanh Liên Hồi Xuân',
    text: 'Tỏa vòng sáng hoa sen xanh ngọc hồi phục máu cho bản thân và xua tan sát thương quanh vùng.',
  },
];

export const SUB_VFX_PRESETS: Record<SubSkillBehaviorType, { label: string; text: string }[]> = {
  homing_projectiles: [
    {
      label: '3 Rồng lửa truy đuổi',
      text: 'Phóng ra 3 con rồng vàng đỏ bay uốn lượn tự động truy đuổi mục tiêu gần nhất và phát nổ lửa rực rỡ.',
    },
    {
      label: '4 Kiếm khí sấm sét',
      text: 'Bắn ra 4 luồng kiếm khí sấm sét vàng xanh tự động tìm kẻ địch và phát nổ thiên lôi.',
    },
    {
      label: '5 Phi băng truy kích',
      text: 'Phóng ra 5 tinh thể băng xanh lam xoay vòng truy đuổi mục tiêu và làm chậm kẻ địch.',
    },
  ],
  flight_dash: [
    {
      label: 'Hỏa Long Đằng Không',
      text: 'Nhân vật bay lên không trung trong 3 giây, xuyên địa hình kèm hào quang lửa đỏ rực và bóng mờ rực cháy.',
    },
    {
      label: 'Ngự Lôi Phi Hành',
      text: 'Lướt bay lên cao trên tia chớp vàng xanh trong 3.2 giây, lướt xuyên địa hình kèm hào quang sấm sét.',
    },
    {
      label: 'Ngự Phong Băng Vụ',
      text: 'Bay lướt xuyên chướng ngại vật trong 2.8 giây kèm luồng gió xanh băng mát lạnh.',
    },
  ],
  aoe_summon: [
    {
      label: 'Thiên Lôi & Phân thân',
      text: 'Giáng thiên lôi diện rộng màu vàng xanh và triệu hồi 2 phân thân sấm sét hỗ trợ chiến đấu trong 8 giây.',
    },
    {
      label: 'Hỏa Trận Triệu Hồi',
      text: 'Bùng nổ vòng lửa đỏ cam diện rộng và triệu hồi 2 linh thú rồng lửa hỗ trợ tấn công.',
    },
    {
      label: 'Bão Tuyết Cực Hàn',
      text: 'Tạo vùng bão tuyết xanh băng diện rộng gây sát thương liên tục và làm chậm mạnh quái vật.',
    },
  ],
  buff: [
    {
      label: 'Long Hồn Cuồng Nộ',
      text: 'Kích hoạt vòng sáng lửa vàng cam trong 7 giây, tăng 28% sát thương, 25% tốc đánh và 12% hút máu.',
    },
    {
      label: 'Hộ Thể Sấm Sét',
      text: 'Bao bọc cơ thể bằng hào quang sấm sét xanh vàng trong 8 giây, tăng 25% tốc độ đánh và cường hóa sát thương.',
    },
    {
      label: 'Sinh Lực Thanh Liên',
      text: 'Mở vòng sáng xanh ngọc hồi phục máu trong 6 giây, tăng hút máu và giảm hồi chiêu kỹ năng.',
    },
  ],
};

export const BEHAVIOR_TYPE_OPTIONS: {
  value: SubSkillBehaviorType;
  label: string;
  hint: string;
}[] = [
  {
    value: 'homing_projectiles',
    label: 'Đạn truy đuổi',
    hint: 'Phóng vật thể uốn lượn tự tìm quái',
  },
  {
    value: 'flight_dash',
    label: 'Bay lướt',
    hint: 'Bay xuyên địa hình kèm hào quang',
  },
  {
    value: 'aoe_summon',
    label: 'Diện rộng / Triệu hồi',
    hint: 'Nổ vùng rộng hoặc gọi phân thân',
  },
  {
    value: 'buff',
    label: 'Cường hóa (Buff)',
    hint: 'Tăng sát thương, tốc đánh, hút máu',
  },
];

export const RARITY_OPTIONS: { value: SkillRarity; label: string }[] = [
  { value: 'common', label: 'Phổ thông' },
  { value: 'rare', label: 'Hiếm' },
  { value: 'epic', label: 'Sử thi' },
  { value: 'mythic', label: 'Thần thoại' },
];

function emptyPlayerState(): CustomManualPlayerState {
  return {
    unlockedSkillIds: [],
    subSkillBindings: {},
    subSkillAutoCombo: {},
    skillProgress: {},
  };
}

function emptyPayload(): CustomManualBackupPayload {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: [],
    playerState: emptyPlayerState(),
  };
}

export function slugifyManualId(name: string): string {
  const cleanName = name.replace(/^Bí\s*kíp\s*[:\-–]\s*/i, '').trim();
  const slug = normalizeVietnamese(cleanName)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (slug) return `mat_tich_${slug}`;
  return `mat_tich_${Date.now().toString(36)}`;
}

export function ensureSubSkillId(parentId: string, name: string, index: number): string {
  const parentSlug = parentId.startsWith('mat_tich_') ? parentId.slice('mat_tich_'.length) : parentId;
  const subSlug = normalizeVietnamese(name)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return `${parentSlug}_${subSlug || `sub_${index + 1}`}`;
}

export function formatUnlockLabel(cond: CustomManualUnlockJson): string {
  const parts: string[] = [];
  if (cond.skill_level && cond.skill_level > 1) parts.push(`Đạt Lv.${cond.skill_level}`);
  if (cond.casts && cond.casts > 0) parts.push(`Thi triển ${cond.casts} lần`);
  if (parts.length === 0) return 'Mở khóa ngay ở Lv.1';
  return parts.join(' hoặc ');
}

export function createDefaultSubSkill(parentId: string, index: number): CustomManualSubSkillJson {
  return {
    id: `${parentId}_sub_${Date.now().toString(36)}_${index + 1}`,
    name: index === 0 ? 'Tam Long Truy Kích' : `Chiêu phụ ${index + 1}`,
    unlock_condition:
      index === 0
        ? { skill_level: 1, label: 'Mở khóa ngay ở Lv.1' }
        : { skill_level: index + 1, casts: index * 4, label: `Đạt Lv.${index + 1} hoặc thi triển ${index * 4} lần` },
    behavior_type: 'homing_projectiles',
    cooldown: 8,
    mp_cost: 28,
    damage_multiplier: 1.3,
    vfx_description: SUB_VFX_PRESETS.homing_projectiles[0].text,
  };
}

export function createEmptyManualDraft(): CustomManualJson {
  return {
    id: '',
    name: '',
    type: 'skill_book',
    rarity: 'epic',
    stats: {
      mpCost: 40,
      cooldown: 5.5,
      baseDamage: 78,
      range: 320,
    },
    description: MAIN_VFX_PRESETS[0].text,
    drop_vfx_description: DROP_VFX_PRESETS[0].text,
    sub_skills: [],
  };
}

export function catalogDefToCustomManualJson(def: CatalogItemDef): CustomManualJson {
  const s = def.stats ?? {};
  return {
    id: def.id.startsWith('mat_tich_') ? def.id : `mat_tich_${def.id}`,
    name: def.name,
    type: 'skill_book',
    rarity: def.rarity || 'epic',
    ...(def.image ? { image: def.image } : {}),
    stats: {
      mpCost: typeof s.mpCost === 'number' && Number.isFinite(s.mpCost) ? s.mpCost : 40,
      cooldown: typeof s.cooldown === 'number' && Number.isFinite(s.cooldown) && s.cooldown > 0 ? s.cooldown : 5.5,
      baseDamage: typeof s.baseDamage === 'number' && Number.isFinite(s.baseDamage) ? s.baseDamage : 72,
      range: typeof s.range === 'number' && Number.isFinite(s.range) && s.range > 0 ? s.range : 320,
      ...(typeof s.healAmount === 'number' && Number.isFinite(s.healAmount) && s.healAmount > 0
        ? { healAmount: s.healAmount }
        : {}),
    },
    description: def.description || '',
    drop_vfx_description: def.dropVfx || DROP_VFX_PRESETS[0].text,
    sub_skills: (def.subSkills ?? []).map((sub, idx) => ({
      id: sub.id || `${def.id}_sub_${idx + 1}`,
      name: sub.name,
      unlock_condition: {
        ...(sub.unlockCondition.skillLevel !== undefined
          ? { skill_level: sub.unlockCondition.skillLevel }
          : {}),
        ...(sub.unlockCondition.casts !== undefined ? { casts: sub.unlockCondition.casts } : {}),
        ...(sub.unlockCondition.label ? { label: sub.unlockCondition.label } : {}),
      },
      behavior_type: sub.behaviorType,
      cooldown: sub.cooldown,
      mp_cost: sub.mpCost,
      damage_multiplier: sub.damageMultiplier,
      vfx_description: sub.vfxDescription,
    })),
  };
}

const SHAPE_LABEL_VI: Record<string, string> = {
  orb: 'Vòng sáng cơ bản',
  house: 'Ngôi nhà',
  tent: 'Lều trú ẩn',
  tower: 'Tháp',
  pillar: 'Trụ đá',
  wall: 'Bức tường',
  fence: 'Hàng rào',
  cage: 'Lồng giam',
  trap: 'Bẫy',
  sword: 'Kiếm',
  blade: 'Đao',
  spear: 'Thương',
  hammer: 'Búa',
  bow: 'Cung',
  arrow: 'Tên',
  tree: 'Cây/Rừng',
  thorn: 'Gai',
  rock: 'Tảng đá',
  flower: 'Hoa',
  dragon: 'Rồng',
  phoenix: 'Phượng hoàng',
  tiger: 'Hổ',
  wolf: 'Sói',
  snake: 'Rắn',
  spirit: 'Linh hồn',
};

const ELEMENT_LABEL_VI: Record<string, string> = {
  fire: 'Lửa',
  ice: 'Băng',
  thunder: 'Sét',
  poison: 'Độc',
  earth: 'Đá/Đất',
  water: 'Nước',
  wind: 'Gió',
  heal: 'Hồi phục',
  arcane: 'Năng lượng',
};

const TRAJECTORY_LABEL_VI: Record<string, string> = {
  shoot: 'Bắn/Phóng',
  sky_fall: 'Rơi từ trên cao (6–8)',
  orbit: 'Xoay quanh (3–5)',
  erupt: 'Mọc từ đất',
  place: 'Đặt tại chỗ',
};

const DELIVERY_LABEL_VI: Record<string, string> = {
  heal_nova: 'Vòng sáng hồi máu',
  projectile: 'Phóng tia / Đạn bay',
  strike: 'Giáng đòn điểm',
  area_dot: 'Vùng tác động liên tục',
  area_burst: 'Bùng nổ diện rộng',
};

const DOT_LABEL_VI: Record<string, string> = {
  burn: 'thiêu đốt',
  internal_injury: 'nội thương',
  poison: 'nhiễm độc',
  bleed: 'chảy máu',
};

const STUN_LABEL_VI: Record<string, string> = {
  stun: 'choáng',
  freeze: 'đóng băng',
  bind: 'trói chân',
};

export function summarizeVfxProfile(description: string, _title = ''): string {
  const clean = description.trim();
  if (!clean) return 'Chưa có mô tả hiệu ứng';
  const vfx = parseVfxFromVietnameseDesc(clean);
  const norm = normalizeVietnamese(clean);
  const shapeText = SHAPE_LABEL_VI[vfx.shape ?? 'orb'] ?? 'Vòng sáng cơ bản';
  const elemText = ELEMENT_LABEL_VI[vfx.element ?? 'arcane'] ?? 'Năng lượng';
  const trajText = TRAJECTORY_LABEL_VI[vfx.trajectory ?? 'place'] ?? (DELIVERY_LABEL_VI[vfx.delivery] ?? vfx.delivery);
  const extras: string[] = [];

  if (vfx.isShelter) {
    extras.push(`Trú ẩn (ẩn nấp, hồi ${vfx.regenHpPctPerSec ?? 6}% HP / ${vfx.regenMpPctPerSec ?? 8}% MP mỗi giây)`);
  }
  if (vfx.isCage) {
    extras.push(`Lồng giam nhốt quái (HP = ${vfx.structureHpPct ?? 100}% máu nhân vật)`);
  } else if (vfx.isTrap) {
    extras.push(`Bẫy sát thương/làm chậm (HP = ${vfx.structureHpPct ?? 100}% máu nhân vật)`);
  } else if (vfx.isBarrier) {
    extras.push(`Chặn quái vật (nhân vật đi xuyên, HP = ${vfx.structureHpPct ?? 100}% máu nhân vật)`);
  } else if (vfx.isShelter && vfx.structureHpPct) {
    extras.push(`HP công trình = ${vfx.structureHpPct}% máu nhân vật`);
  }

  if (vfx.isToggleAura) {
    extras.push('Bật/tắt vĩnh viễn');
  } else if (vfx.durationSec && vfx.durationSec > 0) {
    extras.push(`kéo dài ${vfx.durationSec}s`);
  }
  if (vfx.followPlayer) extras.push('bám nhân vật');
  if (vfx.isMagnet) extras.push('từ trường nam châm');
  if (vfx.appliesPull) extras.push('hút quái');
  if (vfx.appliesPullItems) extras.push('hút vật phẩm');
  if (vfx.pullToFront) extras.push('kéo trước mặt');
  if (vfx.bindAfterPull) extras.push('trói sau kéo');
  if (vfx.appliesGiantDragonTrail) extras.push('rồng vàng khổng lồ + vệt tốc độ');
  if (vfx.appliesDragonRide) extras.push(`cưỡi rồng ${vfx.dragonRideDuration ?? 3}s`);
  if (vfx.appliesProtectVortex) extras.push('vòng xoáy bảo vệ + phản đòn');
  if (vfx.appliesFanBurst) extras.push('quạt năng lượng');
  if (vfx.appliesDragonRain) extras.push('mưa công kích liên tục');
  if (vfx.appliesBackSweep) extras.push('quét ngược sau lưng');
  if (vfx.projectileCount && vfx.projectileCount > 1) extras.push(`${vfx.projectileCount} tia`);
  if (vfx.hasSummon) {
    extras.push(vfx.summonKind === 'clone' ? 'triệu hồi phân thân' : 'triệu hồi linh thú');
  }
  if (vfx.appliesStun && vfx.stunKind) extras.push(STUN_LABEL_VI[vfx.stunKind] ?? 'khống chế');
  if (vfx.appliesSlow) extras.push(`làm chậm ${vfx.slowPct ?? 35}%`);
  if (vfx.appliesSilence) extras.push('câm lặng');
  if (vfx.appliesBlind) extras.push('gây mù');
  if (vfx.appliesArmorBreak) extras.push(`phá giáp ${vfx.armorBreakPct ?? 35}%`);
  if (vfx.dotKinds && vfx.dotKinds.length > 0) {
    extras.push(vfx.dotKinds.map((d) => DOT_LABEL_VI[d] ?? d).join('/'));
  } else if (vfx.appliesPoison) {
    extras.push('nhiễm độc');
  }
  if (vfx.appliesPierce) extras.push('xuyên thấu');
  if (vfx.appliesExecute) extras.push('kết liễu');
  if (vfx.healsPlayer) extras.push('hồi HP');
  if (vfx.appliesShield) extras.push('giáp ảo');
  if (vfx.appliesReflect) extras.push('phản đòn');
  if (vfx.appliesBlock) extras.push('chặn đòn');
  if (vfx.appliesCounterStance) extras.push('phản kích đặc biệt');
  if (vfx.appliesHaste) extras.push(`tăng tốc ${vfx.hastePct ?? 45}%`);
  if (vfx.appliesUnstoppable) extras.push('miễn khống chế');
  if (vfx.appliesDash && !vfx.appliesDragonRide) extras.push('lướt tới');
  if (vfx.appliesKnockback && !vfx.appliesPull && vfx.hasExplicitVisual) extras.push('đẩy lùi');

  const hasExplicitBuff =
    norm.includes('tang sat thuong') ||
    norm.includes('cong kich') ||
    norm.includes('toc danh') ||
    norm.includes('hut mau') ||
    norm.includes('hoi noi luc') ||
    norm.includes('cuong hoa');
  if (hasExplicitBuff && vfx.buffStats) {
    if (vfx.buffStats.atkPct > 0) extras.push(`+${vfx.buffStats.atkPct}% DMG`);
    if (vfx.buffStats.atkSpdPct > 0) extras.push(`+${vfx.buffStats.atkSpdPct}% tốc đánh`);
    if (vfx.buffStats.lifestealPct > 0) extras.push(`hút máu ${vfx.buffStats.lifestealPct}%`);
  }

  if (!vfx.hasExplicitVisual && extras.length === 0) {
    extras.push('Mặc định: Vòng sáng năng lượng cơ bản (không triệu hồi rồng)');
  }

  return [shapeText, elemText, trajText, ...extras].join(' · ');
}

export function summarizeDropVfx(description: string): string {
  const clean = description.trim();
  if (!clean) return 'Chưa có mô tả hiệu ứng rơi';
  const dv = parseDropVfxFromVietnameseText(clean);
  if (!dv) return 'Ánh sáng rơi cơ bản';
  const parts: string[] = [];
  if (dv.convergeDragons && dv.dragonCount > 0) parts.push(`${dv.dragonCount} rồng hội tụ`);
  if (dv.shake) parts.push('rung màn hình');
  if (dv.flash) parts.push('lóe sáng');
  if (dv.lightPillar) parts.push('cột sáng');
  if (dv.cameraZoomOut) parts.push('giãn góc nhìn');
  return parts.join(' · ') || 'Ánh sáng rơi cơ bản';
}

function normalizeRarityValue(raw: unknown): SkillRarity {
  if (raw === 'common' || raw === 'rare' || raw === 'epic' || raw === 'mythic') return raw;
  return 'epic';
}

function normalizeBehaviorValue(raw: unknown): SubSkillBehaviorType {
  if (
    raw === 'homing_projectiles' ||
    raw === 'flight_dash' ||
    raw === 'aoe_summon' ||
    raw === 'buff'
  ) {
    return raw;
  }
  return 'homing_projectiles';
}

function sanitizeManualObject(raw: unknown): CustomManualJson | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const nameRaw = typeof obj.name === 'string' ? obj.name.trim() : '';
  const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
  if (!nameRaw && !rawId) return null;

  const id = rawId
    ? rawId.startsWith('mat_tich_')
      ? rawId
      : `mat_tich_${rawId}`
    : slugifyManualId(nameRaw);
  const name = nameRaw || id;

  const statsObj =
    obj.stats && typeof obj.stats === 'object' && !Array.isArray(obj.stats)
      ? (obj.stats as Record<string, unknown>)
      : {};
  const mpCost = Number(statsObj.mpCost ?? statsObj.mp_cost ?? 40);
  const cooldown = Number(statsObj.cooldown ?? statsObj.cd ?? 5.5);
  const baseDamage = Number(statsObj.baseDamage ?? statsObj.base_damage ?? 72);
  const range = Number(statsObj.range ?? 320);
  const healAmount = Number(statsObj.healAmount ?? statsObj.heal_amount ?? 0);

  const description =
    typeof obj.description === 'string' ? obj.description.trim() : '';
  const dropVfxDesc =
    typeof (obj.drop_vfx_description ?? obj.dropVfxDescription ?? obj.dropVfx) === 'string'
      ? String(obj.drop_vfx_description ?? obj.dropVfxDescription ?? obj.dropVfx).trim()
      : DROP_VFX_PRESETS[0].text;

  const rawSubs = Array.isArray(obj.sub_skills)
    ? obj.sub_skills
    : Array.isArray(obj.subSkills)
      ? obj.subSkills
      : [];

  const sub_skills: CustomManualSubSkillJson[] = [];
  rawSubs.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
    const s = entry as Record<string, unknown>;
    const subName =
      typeof s.name === 'string' && s.name.trim() ? s.name.trim() : `Chiêu phụ ${idx + 1}`;
    const subId =
      typeof s.id === 'string' && s.id.trim() ? s.id.trim() : ensureSubSkillId(id, subName, idx);
    const condRaw =
      (s.unlock_condition ?? s.unlockCondition) &&
      typeof (s.unlock_condition ?? s.unlockCondition) === 'object'
        ? ((s.unlock_condition ?? s.unlockCondition) as Record<string, unknown>)
        : {};
    const lvlNum = Number(condRaw.skill_level ?? condRaw.skillLevel);
    const castsNum = Number(condRaw.casts ?? condRaw.cast_count ?? condRaw.castCount);
    const unlock_condition: CustomManualUnlockJson = {};
    if (Number.isFinite(lvlNum) && lvlNum >= 1) {
      unlock_condition.skill_level = Math.floor(lvlNum);
    }
    if (Number.isFinite(castsNum) && castsNum >= 1) {
      unlock_condition.casts = Math.floor(castsNum);
    }
    if (typeof condRaw.label === 'string' && condRaw.label.trim()) {
      unlock_condition.label = condRaw.label.trim();
    } else {
      unlock_condition.label = formatUnlockLabel(unlock_condition);
    }

    const sCd = Number(s.cooldown ?? 8);
    const sMp = Number(s.mp_cost ?? s.mpCost ?? 25);
    const sMult = Number(s.damage_multiplier ?? s.damageMultiplier ?? 1.2);
    const vfxDesc =
      typeof (s.vfx_description ?? s.vfxDescription ?? s.description) === 'string'
        ? String(s.vfx_description ?? s.vfxDescription ?? s.description).trim()
        : subName;

    sub_skills.push({
      id: subId,
      name: subName,
      unlock_condition,
      behavior_type: normalizeBehaviorValue(s.behavior_type ?? s.behaviorType),
      cooldown: Number.isFinite(sCd) && sCd > 0 ? Math.min(60, Number(sCd.toFixed(2))) : 8,
      mp_cost: Number.isFinite(sMp) && sMp >= 0 ? Math.round(sMp) : 25,
      damage_multiplier: Number.isFinite(sMult) && sMult >= 0 ? Number(sMult.toFixed(2)) : 1.2,
      vfx_description: vfxDesc,
    });
  });

  return {
    id,
    name,
    type: 'skill_book',
    rarity: normalizeRarityValue(obj.rarity),
    ...(typeof obj.image === 'string' && obj.image.trim() ? { image: obj.image.trim() } : {}),
    stats: {
      mpCost: Number.isFinite(mpCost) && mpCost >= 0 ? Math.round(mpCost) : 40,
      cooldown: Number.isFinite(cooldown) && cooldown > 0 ? Math.min(60, Number(cooldown.toFixed(2))) : 5.5,
      baseDamage: Number.isFinite(baseDamage) && baseDamage >= 0 ? Math.round(baseDamage) : 72,
      range: Number.isFinite(range) && range >= 60 ? Math.round(range) : 320,
      ...(Number.isFinite(healAmount) && healAmount > 0 ? { healAmount: Math.round(healAmount) } : {}),
    },
    description: description || `Bí kíp võ công ${name}.`,
    drop_vfx_description: dropVfxDesc,
    sub_skills,
  };
}

function sanitizePlayerState(raw: unknown): CustomManualPlayerState {
  const out = emptyPlayerState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;

  if (Array.isArray(obj.unlockedSkillIds)) {
    const uniq = new Set<string>();
    for (const id of obj.unlockedSkillIds) {
      if (typeof id === 'string' && id.trim()) uniq.add(id.trim());
    }
    out.unlockedSkillIds = Array.from(uniq);
  }

  if (obj.subSkillBindings && typeof obj.subSkillBindings === 'object') {
    const b = obj.subSkillBindings as Record<string, unknown>;
    (['Z', 'X', 'V'] as SubSkillHotkey[]).forEach((hk) => {
      const v = b[hk];
      if (typeof v === 'string' && v.trim()) {
        out.subSkillBindings[hk] = v.trim();
      }
    });
  }

  if (obj.subSkillAutoCombo && typeof obj.subSkillAutoCombo === 'object') {
    for (const [k, v] of Object.entries(obj.subSkillAutoCombo as Record<string, unknown>)) {
      if (typeof k === 'string' && typeof v === 'boolean') {
        out.subSkillAutoCombo[k] = v;
      }
    }
  }

  if (obj.skillProgress && typeof obj.skillProgress === 'object') {
    for (const [k, v] of Object.entries(obj.skillProgress as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const pv = v as Record<string, unknown>;
      const level = Number(pv.level);
      const castCount = Number(pv.castCount);
      out.skillProgress[k] = {
        level: Number.isFinite(level) && level >= 1 ? Math.floor(level) : 1,
        rarity: normalizeRarityValue(pv.rarity),
        castCount: Number.isFinite(castCount) && castCount >= 0 ? Math.floor(castCount) : 0,
      };
    }
  }

  if (Array.isArray(obj.giangLongUsedSubIds)) {
    const uniq = new Set<string>();
    for (const id of obj.giangLongUsedSubIds) {
      if (typeof id === 'string' && id.trim()) uniq.add(id.trim());
    }
    out.giangLongUsedSubIds = Array.from(uniq).slice(0, 8);
  }

  return out;
}

export function readCustomManualStore(): CustomManualBackupPayload {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return emptyPayload();
    const raw = window.localStorage.getItem(CUSTOM_MANUALS_STORAGE_KEY);
    if (!raw) return emptyPayload();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const itemsRaw = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.items)
        ? parsed.items
        : [];
    const items = itemsRaw
      .map((entry) => sanitizeManualObject(entry))
      .filter((entry): entry is CustomManualJson => entry !== null);
    return {
      version: 1,
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      items,
      playerState: sanitizePlayerState(parsed?.playerState),
    };
  } catch {
    return emptyPayload();
  }
}

export function writeCustomManualStore(payload: CustomManualBackupPayload): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const next: CustomManualBackupPayload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      items: payload.items,
      playerState: payload.playerState,
    };
    window.localStorage.setItem(CUSTOM_MANUALS_STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('Không thể lưu Mật tịch vào localStorage:', err);
  }
}

export function hasCustomManualOverride(itemId: string): boolean {
  const store = readCustomManualStore();
  return store.items.some((m) => m.id === itemId);
}

export function upsertCustomManual(
  manual: CustomManualJson,
  options?: { unlockSkillId?: string }
): CustomManualBackupPayload {
  const store = readCustomManualStore();
  const clean = sanitizeManualObject(manual);
  if (!clean) return store;
  const idx = store.items.findIndex((it) => it.id === clean.id);
  const nextItems = [...store.items];
  if (idx >= 0) {
    nextItems[idx] = clean;
  } else {
    nextItems.push(clean);
  }
  const unlocked = new Set(store.playerState.unlockedSkillIds);
  if (options?.unlockSkillId) unlocked.add(options.unlockSkillId);
  const nextPayload: CustomManualBackupPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: nextItems,
    playerState: {
      ...store.playerState,
      unlockedSkillIds: Array.from(unlocked),
    },
  };
  writeCustomManualStore(nextPayload);
  return nextPayload;
}

export function removeCustomManual(itemId: string): CustomManualBackupPayload {
  const store = readCustomManualStore();
  const skillId = itemId.startsWith('mat_tich_') ? itemId.slice('mat_tich_'.length) : itemId;
  const nextItems = store.items.filter((it) => it.id !== itemId);
  const nextProgress = { ...store.playerState.skillProgress };
  delete nextProgress[skillId];
  const nextPayload: CustomManualBackupPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: nextItems,
    playerState: {
      ...store.playerState,
      skillProgress: nextProgress,
    },
  };
  writeCustomManualStore(nextPayload);
  return nextPayload;
}

export function updateCustomManualPlayerState(
  patch: Partial<CustomManualPlayerState>
): CustomManualBackupPayload {
  const store = readCustomManualStore();
  const nextPayload: CustomManualBackupPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: store.items,
    playerState: {
      unlockedSkillIds: patch.unlockedSkillIds
        ? Array.from(new Set(patch.unlockedSkillIds))
        : store.playerState.unlockedSkillIds,
      subSkillBindings: patch.subSkillBindings
        ? { ...patch.subSkillBindings }
        : store.playerState.subSkillBindings,
      subSkillAutoCombo: patch.subSkillAutoCombo
        ? { ...patch.subSkillAutoCombo }
        : store.playerState.subSkillAutoCombo,
      skillProgress: patch.skillProgress
        ? { ...patch.skillProgress }
        : store.playerState.skillProgress,
    },
  };
  writeCustomManualStore(nextPayload);
  return nextPayload;
}

export function validateAndParseManualJson(
  rawJson: unknown
):
  | { ok: true; items: CustomManualJson[]; playerState?: CustomManualPlayerState }
  | { ok: false; error: string } {
  if (!rawJson || typeof rawJson !== 'object') {
    return { ok: false, error: 'Nội dung tệp JSON không hợp lệ.' };
  }
  const obj = rawJson as Record<string, unknown>;
  const listRaw = Array.isArray(rawJson)
    ? rawJson
    : Array.isArray(obj.items)
      ? obj.items
      : null;

  if (!listRaw) {
    return {
      ok: false,
      error: 'Không tìm thấy danh sách Mật tịch ("items") trong tệp JSON.',
    };
  }

  const items: CustomManualJson[] = [];
  for (const entry of listRaw) {
    const clean = sanitizeManualObject(entry);
    if (!clean) continue;
    items.push(clean);
  }

  if (items.length === 0) {
    return {
      ok: false,
      error: 'Tệp JSON không chứa Mật tịch hợp lệ nào.',
    };
  }

  const hasPlayerState = !Array.isArray(rawJson) && obj.playerState && typeof obj.playerState === 'object';
  return {
    ok: true,
    items,
    ...(hasPlayerState ? { playerState: sanitizePlayerState(obj.playerState) } : {}),
  };
}

export function mergeImportedManuals(
  importedItems: CustomManualJson[],
  importedPlayerState?: CustomManualPlayerState
): CustomManualBackupPayload {
  const store = readCustomManualStore();
  const byId = new Map<string, CustomManualJson>();
  for (const item of store.items) {
    byId.set(item.id, item);
  }
  for (const item of importedItems) {
    byId.set(item.id, item);
  }

  const mergedUnlocked = new Set(store.playerState.unlockedSkillIds);
  if (importedPlayerState?.unlockedSkillIds) {
    for (const id of importedPlayerState.unlockedSkillIds) {
      mergedUnlocked.add(id);
    }
  }

  const mergedBindings: Partial<Record<SubSkillHotkey, string>> = {
    ...store.playerState.subSkillBindings,
    ...(importedPlayerState?.subSkillBindings ?? {}),
  };

  const mergedAutoCombo: Record<string, boolean> = {
    ...store.playerState.subSkillAutoCombo,
    ...(importedPlayerState?.subSkillAutoCombo ?? {}),
  };

  const mergedProgress: Record<string, CustomManualSkillProgress> = {
    ...store.playerState.skillProgress,
    ...(importedPlayerState?.skillProgress ?? {}),
  };

  const nextPayload: CustomManualBackupPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: Array.from(byId.values()),
    playerState: {
      unlockedSkillIds: Array.from(mergedUnlocked),
      subSkillBindings: mergedBindings,
      subSkillAutoCombo: mergedAutoCombo,
      skillProgress: mergedProgress,
    },
  };
  writeCustomManualStore(nextPayload);
  return nextPayload;
}

export function downloadCustomManualsBackup(playerStateOverride?: CustomManualPlayerState): void {
  const store = readCustomManualStore();
  const payload: CustomManualBackupPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: store.items,
    playerState: playerStateOverride ?? store.playerState,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `mat_tich_backup_${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
