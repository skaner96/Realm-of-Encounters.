/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Single-file standalone Anime Chibi 2D NPC Avatar component.
 * Bundles all types, palettes, 16+ outfit/hair/beard/face/hat/item catalogs,
 * sanitizers, AI custom-part gradient helpers, and SVG renderer.
 * External dependency: React only (`react`).
 */

import React, { useId } from 'react';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

export type NpcGenderAge = 'male' | 'female' | 'elder' | 'young';
export type NpcBodyShape = 'slim' | 'balanced' | 'muscular' | 'potbelly' | 'heavy';

export type NpcHairStyle =
  | 'bald'
  | 'short'
  | 'parted'
  | 'spiky'
  | 'long_straight'
  | 'long_wavy'
  | 'topknot'
  | 'double_bun'
  | 'braid'
  | 'ponytail'
  | 'messy'
  | 'side_balding'
  | 'emo_bangs'
  | 'bob'
  | 'mohawk'
  | 'twintails'
  | 'ancient_bun'
  | 'cover_one_eye'
  | 'curly_fluffy'
  | 'hime_cut'
  | 'side_swept';

export type NpcBeardStyle =
  | 'none'
  | 'full_beard'
  | 'goatee'
  | 'thin_mustache'
  | 'thick_mustache'
  | 'curl_mustache'
  | 'long_elder'
  | 'pointed_chin'
  | 'stubble'
  | 'braided_beard'
  | 'blacksmith_wide'
  | 'forked_beard';

export type NpcFaceStyle =
  | 'kind'
  | 'fierce'
  | 'sleepy'
  | 'wide_round'
  | 'scar_horizontal'
  | 'scar_cross'
  | 'eyepatch'
  | 'wrinkles'
  | 'dark_circles'
  | 'happy_smile'
  | 'grumpy'
  | 'stoic'
  | 'glowing_eyes'
  | 'freckles_blush'
  | 'bright_gentle'
  | 'sharp_upturned'
  | 'happy_closed'
  | 'sad_droopy'
  | 'wink'
  | 'magic_glow';

export type NpcFaceShape =
  | 'round'
  | 'oval'
  | 'angular'
  | 'small_child'
  | 'sharp_cool';

export type NpcBrowStyle =
  | 'gentle'
  | 'angry'
  | 'raised'
  | 'thick_straight'
  | 'sad'
  | 'thin';

export type NpcMouthStyle =
  | 'soft_smile'
  | 'big_smile'
  | 'serious'
  | 'yawn'
  | 'smirk'
  | 'pout'
  | 'frown';

export type NpcFaceAccessory =
  | 'none'
  | 'round_glasses'
  | 'square_glasses'
  | 'monocle'
  | 'alchemist_goggles'
  | 'scar_horizontal'
  | 'scar_cross'
  | 'eyepatch'
  | 'freckles_blush'
  | 'magic_mark'
  | 'bandage';

export type NpcOutfitStyle =
  | 'peasant'
  | 'blacksmith_apron'
  | 'guard_armor'
  | 'knight_plate'
  | 'mage_robe'
  | 'cleric_robe'
  | 'tattered'
  | 'merchant_noble'
  | 'hunter_leather'
  | 'wanderer_martial'
  | 'town_dress'
  | 'shadow_cloak'
  | 'gravekeeper_coat'
  | 'alchemist_coat'
  | 'samurai_armor'
  | 'royal_cape';

export type NpcHatStyle =
  | 'none'
  | 'straw_hat'
  | 'conical_hat'
  | 'iron_helm'
  | 'horned_helm'
  | 'wizard_hat'
  | 'hood'
  | 'headband'
  | 'merchant_cap'
  | 'small_crown'
  | 'face_wrap'
  | 'goggles'
  | 'hairpin_ribbon'
  | 'animal_ears';

export type NpcHeldItem =
  | 'none'
  | 'smith_hammer'
  | 'pickaxe'
  | 'shovel'
  | 'short_sword'
  | 'long_sword'
  | 'angel_sword'
  | 'iron_shield'
  | 'magic_staff'
  | 'spellbook'
  | 'gold_pouch'
  | 'lantern'
  | 'potion_flask';

export type CustomPartCategory =
  | 'hairStyle'
  | 'beardStyle'
  | 'faceStyle'
  | 'outfitStyle'
  | 'hatStyle'
  | 'heldItem';

export type CustomSvgShapeTag =
  | 'path'
  | 'circle'
  | 'ellipse'
  | 'rect'
  | 'line'
  | 'polygon'
  | 'polyline';

export interface IconGradientStop {
  offset: number; // 0..100
  color: string;
  opacity?: number; // 0..1
}

export interface IconGradientDef {
  id: string;
  type: 'linear' | 'radial';
  x1?: number; // 0..100 (%)
  y1?: number;
  x2?: number;
  y2?: number;
  cx?: number;
  cy?: number;
  r?: number;
  stops: IconGradientStop[];
}

export interface CustomSvgShape {
  tag: CustomSvgShapeTag;
  d?: string;
  cx?: number;
  cy?: number;
  r?: number;
  rx?: number;
  ry?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: 'butt' | 'round' | 'square';
  strokeLinejoin?: 'miter' | 'round' | 'bevel';
  strokeDasharray?: string;
  opacity?: number;
  transform?: string;
  glow?: boolean;
}

export interface CustomNpcPart {
  id: string;
  category: CustomPartCategory;
  label: string;
  layer?: 'back' | 'front';
  createdByAi?: boolean;
  sourceItemId?: string;
  iconViewBoxSize?: number;
  iconGradients?: IconGradientDef[];
  shapes: CustomSvgShape[];
  backShapes?: CustomSvgShape[];
}

export interface NpcAppearance {
  genderAge: NpcGenderAge;
  bodyShape: NpcBodyShape;
  heightPercent: number; // 75..125
  skinColor: string;
  hairStyle: NpcHairStyle | (string & {});
  hairColor: string;
  beardStyle: NpcBeardStyle | (string & {});
  faceStyle: NpcFaceStyle | (string & {});
  faceShape?: NpcFaceShape;
  browStyle?: NpcBrowStyle;
  mouthStyle?: NpcMouthStyle;
  eyeColor?: string;
  faceAccessory?: NpcFaceAccessory;
  outfitStyle: NpcOutfitStyle | (string & {});
  outfitColor: string;
  outfitAccentColor: string;
  hatStyle: NpcHatStyle | (string & {});
  heldItem: NpcHeldItem | (string & {});
}

export interface GameNpc {
  id: string;
  name: string;
  dialogue: string;
  shopId?: string;
  appearance: NpcAppearance;
  customParts?: CustomNpcPart[];
}

// ============================================================================
// 2. CATALOGS, PALETTES & STARTER DATA
// ============================================================================

export const NPCS_STORAGE_KEY = 'map_maker_npcs_v1';
export const CUSTOM_NPC_PARTS_STORAGE_KEY = 'map_maker_npc_custom_parts_v1';

export const CUSTOM_PART_CATEGORIES: CustomPartCategory[] = [
  'hairStyle',
  'beardStyle',
  'faceStyle',
  'outfitStyle',
  'hatStyle',
  'heldItem',
];

export const CUSTOM_PART_CATEGORY_LABELS: Record<CustomPartCategory, string> = {
  hairStyle: 'Kiểu tóc',
  beardStyle: 'Kiểu râu',
  faceStyle: 'Khuôn mặt',
  outfitStyle: 'Trang phục',
  hatStyle: 'Mũ / Phụ kiện đầu',
  heldItem: 'Đồ cầm tay',
};

export const GENDER_AGE_OPTIONS: { value: NpcGenderAge; label: string }[] = [
  { value: 'male', label: 'Nam' },
  { value: 'female', label: 'Nữ' },
  { value: 'elder', label: 'Già' },
  { value: 'young', label: 'Trẻ' },
];

export const BODY_SHAPE_OPTIONS: {
  value: NpcBodyShape;
  label: string;
  description: string;
}[] = [
  { value: 'slim', label: 'Gầy gò', description: 'Mảnh khảnh, vai nhỏ' },
  { value: 'balanced', label: 'Cân đối', description: 'Tỷ lệ chuẩn hài hòa' },
  { value: 'muscular', label: 'Cơ bắp vạm vỡ', description: 'Vai rộng, ngực nở' },
  { value: 'potbelly', label: 'Béo bụng', description: 'Chỉ phình to phần bụng' },
  { value: 'heavy', label: 'Béo toàn thân', description: 'Mập mạp, tròn trịa' },
];

export const SKIN_COLOR_OPTIONS: { color: string; label: string }[] = [
  { color: '#fde2cf', label: 'Trắng sáng' },
  { color: '#f7d0bc', label: 'Trắng hồng' },
  { color: '#f3d29b', label: 'Vàng nhạt' },
  { color: '#e5b887', label: 'Vàng ấm' },
  { color: '#d49a6a', label: 'Ngăm nhẹ' },
  { color: '#a87048', label: 'Nâu đồng' },
  { color: '#7a4b2a', label: 'Ngăm đen' },
  { color: '#4f311c', label: 'Nâu sẫm' },
  { color: '#a9b5a0', label: 'Xanh xám xác sống' },
  { color: '#9ca3af', label: 'Xám ma quái' },
  { color: '#8f849c', label: 'Tím u ám' },
  { color: '#7f8c72', label: 'Rêu cổ' },
  { color: '#e5e0d3', label: 'Ngà xương' },
  { color: '#b4c9d6', label: 'Xanh băng' },
];

export const HAIR_COLOR_OPTIONS: { color: string; label: string }[] = [
  { color: '#1f2937', label: 'Đen tuyền' },
  { color: '#3b261a', label: 'Nâu sẫm' },
  { color: '#6b4226', label: 'Nâu hạt dẻ' },
  { color: '#a16207', label: 'Vàng mật' },
  { color: '#d97706', label: 'Cam đồng' },
  { color: '#991b1b', label: 'Đỏ rượu' },
  { color: '#e5e7eb', label: 'Bạc trắng' },
  { color: '#94a3b8', label: 'Xám tro' },
  { color: '#1e3a8a', label: 'Xanh lam đậm' },
  { color: '#38bdf8', label: 'Xanh băng' },
  { color: '#581c87', label: 'Tím huyền' },
  { color: '#166534', label: 'Lục rêu' },
  { color: '#be185d', label: 'Hồng mận' },
  { color: '#d4b483', label: 'Vàng rơm' },
];

export const OUTFIT_COLOR_OPTIONS: { color: string; label: string }[] = [
  { color: '#475569', label: 'Xám đá' },
  { color: '#334155', label: 'Xanh than' },
  { color: '#7c2d12', label: 'Nâu đất' },
  { color: '#5c4033', label: 'Nâu da' },
  { color: '#991b1b', label: 'Đỏ thẫm' },
  { color: '#b45309', label: 'Hổ phách' },
  { color: '#1e40af', label: 'Lam hoàng gia' },
  { color: '#0f766e', label: 'Xanh ngọc' },
  { color: '#166534', label: 'Lục rừng' },
  { color: '#5b21b6', label: 'Tím pháp sư' },
  { color: '#9d174d', label: 'Đỏ mận' },
  { color: '#6b7280', label: 'Tro bạc' },
  { color: '#18181b', label: 'Hắc ám' },
  { color: '#cbd5e1', label: 'Trắng vải' },
];

export const HAIR_STYLE_OPTIONS: { value: NpcHairStyle; label: string }[] = [
  { value: 'bald', label: 'Đầu trọc' },
  { value: 'short', label: 'Ngắn gọn' },
  { value: 'spiky', label: 'Ngắn vuốt nhọn' },
  { value: 'parted', label: 'Rẽ ngôi' },
  { value: 'side_swept', label: 'Mái lệch' },
  { value: 'long_straight', label: 'Dài thướt tha' },
  { value: 'long_wavy', label: 'Dài uốn sóng' },
  { value: 'twintails', label: 'Buộc hai bên' },
  { value: 'ponytail', label: 'Đuôi ngựa' },
  { value: 'braid', label: 'Tết bím' },
  { value: 'topknot', label: 'Búi cao' },
  { value: 'ancient_bun', label: 'Búi cổ trang' },
  { value: 'double_bun', label: 'Búi đôi' },
  { value: 'bob', label: 'Tóc bob' },
  { value: 'hime_cut', label: 'Mái bằng Hime' },
  { value: 'cover_one_eye', label: 'Che một mắt' },
  { value: 'emo_bangs', label: 'Phủ mắt' },
  { value: 'curly_fluffy', label: 'Xoăn xù' },
  { value: 'messy', label: 'Bù xù' },
  { value: 'side_balding', label: 'Hói viền' },
  { value: 'mohawk', label: 'Mohawk' },
];

export const BEARD_STYLE_OPTIONS: { value: NpcBeardStyle; label: string }[] = [
  { value: 'none', label: 'Không râu' },
  { value: 'full_beard', label: 'Râu quai nón' },
  { value: 'goatee', label: 'Râu dê' },
  { value: 'thin_mustache', label: 'Ria mép mỏng' },
  { value: 'thick_mustache', label: 'Ria mép rậm' },
  { value: 'curl_mustache', label: 'Ria mép xoắn' },
  { value: 'long_elder', label: 'Râu dài bạc trắng' },
  { value: 'pointed_chin', label: 'Râu cằm nhọn' },
  { value: 'stubble', label: 'Râu ngắn lởm chởm' },
  { value: 'braided_beard', label: 'Râu tết bím' },
  { value: 'blacksmith_wide', label: 'Râu rộng thợ rèn' },
  { value: 'forked_beard', label: 'Râu hai nhánh' },
];

export const FACE_SHAPE_OPTIONS: { value: NpcFaceShape; label: string }[] = [
  { value: 'round', label: 'Tròn bầu bĩnh' },
  { value: 'oval', label: 'Trái xoan thanh tú' },
  { value: 'angular', label: 'Góc cạnh nam tính' },
  { value: 'small_child', label: 'Nhỏ nhắn trẻ con' },
  { value: 'sharp_cool', label: 'Sắc sảo lạnh lùng' },
];

export const EYE_COLOR_OPTIONS: { color: string; label: string }[] = [
  { color: '#272038', label: 'Đen tím' },
  { color: '#5c3a21', label: 'Nâu hổ phách' },
  { color: '#b45309', label: 'Vàng mật' },
  { color: '#eab308', label: 'Vàng kim' },
  { color: '#2563eb', label: 'Xanh lam ngọc' },
  { color: '#06b6d4', label: 'Xanh băng lơ' },
  { color: '#10b981', label: 'Xanh lục bảo' },
  { color: '#84cc16', label: 'Lục ma thuật' },
  { color: '#dc2626', label: 'Đỏ ruby' },
  { color: '#ec4899', label: 'Hồng đào' },
  { color: '#7c3aed', label: 'Tím huyền' },
  { color: '#94a3b8', label: 'Bạc sương' },
];

export const BROW_STYLE_OPTIONS: { value: NpcBrowStyle; label: string }[] = [
  { value: 'gentle', label: 'Hiền dịu' },
  { value: 'angry', label: 'Nhíu giận dữ' },
  { value: 'raised', label: 'Nhướn tinh nghịch' },
  { value: 'thick_straight', label: 'Rậm mạnh mẽ' },
  { value: 'sad', label: 'Buồn rũ' },
  { value: 'thin', label: 'Mảnh thanh tú' },
];

export const MOUTH_STYLE_OPTIONS: { value: NpcMouthStyle; label: string }[] = [
  { value: 'soft_smile', label: 'Cười mỉm' },
  { value: 'big_smile', label: 'Cười tươi' },
  { value: 'serious', label: 'Nghiêm nghị' },
  { value: 'yawn', label: 'Ngáp / Há tròn' },
  { value: 'smirk', label: 'Nhếch mép' },
  { value: 'pout', label: 'Chu môi' },
  { value: 'frown', label: 'Cau có' },
];

export const FACE_ACCESSORY_OPTIONS: { value: NpcFaceAccessory; label: string }[] = [
  { value: 'none', label: 'Không có' },
  { value: 'round_glasses', label: 'Kính tròn' },
  { value: 'square_glasses', label: 'Kính vuông' },
  { value: 'monocle', label: 'Kính một mắt' },
  { value: 'alchemist_goggles', label: 'Kính giả kim' },
  { value: 'scar_horizontal', label: 'Sẹo ngang mặt' },
  { value: 'scar_cross', label: 'Sẹo chữ X' },
  { value: 'eyepatch', label: 'Băng mắt' },
  { value: 'freckles_blush', label: 'Tàn nhang & má' },
  { value: 'magic_mark', label: 'Ấn ký ma thuật' },
  { value: 'bandage', label: 'Băng dán gạc' },
];

export const FACE_STYLE_OPTIONS: { value: NpcFaceStyle; label: string }[] = [
  { value: 'bright_gentle', label: 'To tròn hiền lành' },
  { value: 'sharp_upturned', label: 'Mắt xếch sắc bén' },
  { value: 'happy_closed', label: 'Cười híp mí' },
  { value: 'sad_droopy', label: 'Mắt buồn rũ' },
  { value: 'wink', label: 'Nháy mắt' },
  { value: 'magic_glow', label: 'Rực sáng ma thuật' },
  { value: 'kind', label: 'Mắt hiền' },
  { value: 'fierce', label: 'Mắt dữ' },
  { value: 'sleepy', label: 'Mắt lim dim' },
  { value: 'wide_round', label: 'Mắt to tròn' },
  { value: 'stoic', label: 'Nghiêm nghị' },
  { value: 'grumpy', label: 'Cau có' },
  { value: 'happy_smile', label: 'Cười tươi' },
  { value: 'dark_circles', label: 'Quầng thâm' },
  { value: 'wrinkles', label: 'Nếp nhăn tuổi già' },
  { value: 'glowing_eyes', label: 'Mắt phát sáng' },
  { value: 'scar_horizontal', label: 'Sẹo ngang (cũ)' },
  { value: 'scar_cross', label: 'Sẹo chữ X (cũ)' },
  { value: 'eyepatch', label: 'Băng mắt (cũ)' },
  { value: 'freckles_blush', label: 'Má hồng (cũ)' },
];

export const OUTFIT_STYLE_OPTIONS: { value: NpcOutfitStyle; label: string }[] = [
  { value: 'peasant', label: 'Áo vải nông dân' },
  { value: 'blacksmith_apron', label: 'Tạp dề thợ rèn' },
  { value: 'guard_armor', label: 'Áo giáp lính gác' },
  { value: 'knight_plate', label: 'Giáp hiệp sĩ nặng' },
  { value: 'samurai_armor', label: 'Giáp võ tướng' },
  { value: 'mage_robe', label: 'Áo choàng pháp sư' },
  { value: 'cleric_robe', label: 'Áo choàng thầy tu' },
  { value: 'royal_cape', label: 'Áo choàng hoàng gia' },
  { value: 'tattered', label: 'Đồ rách rưới' },
  { value: 'merchant_noble', label: 'Thương nhân sang trọng' },
  { value: 'hunter_leather', label: 'Áo da thợ săn' },
  { value: 'wanderer_martial', label: 'Võ phục hiệp khách' },
  { value: 'town_dress', label: 'Váy dài thị trấn' },
  { value: 'shadow_cloak', label: 'Áo choàng bóng tối' },
  { value: 'gravekeeper_coat', label: 'Áo gác nghĩa trang' },
  { value: 'alchemist_coat', label: 'Bộ đồ giả kim' },
];

export const HAT_STYLE_OPTIONS: { value: NpcHatStyle; label: string }[] = [
  { value: 'none', label: 'Không đội' },
  { value: 'straw_hat', label: 'Mũ rơm' },
  { value: 'conical_hat', label: 'Nón lá' },
  { value: 'iron_helm', label: 'Mũ sắt lính gác' },
  { value: 'horned_helm', label: 'Mũ có sừng' },
  { value: 'wizard_hat', label: 'Mũ chóp pháp sư' },
  { value: 'hood', label: 'Khăn trùm đầu' },
  { value: 'headband', label: 'Băng đô trán' },
  { value: 'merchant_cap', label: 'Mũ vải thương nhân' },
  { value: 'small_crown', label: 'Vương miện nhỏ' },
  { value: 'face_wrap', label: 'Khăn bịt mặt' },
  { value: 'goggles', label: 'Kính tròn giả kim' },
  { value: 'hairpin_ribbon', label: 'Trâm cài / Kẹp nơ' },
  { value: 'animal_ears', label: 'Tai mèo / cáo' },
];

export const HELD_ITEM_OPTIONS: { value: NpcHeldItem; label: string }[] = [
  { value: 'none', label: 'Không cầm' },
  { value: 'smith_hammer', label: 'Búa rèn' },
  { value: 'pickaxe', label: 'Cuốc chim' },
  { value: 'shovel', label: 'Xẻng đào mộ' },
  { value: 'short_sword', label: 'Kiếm ngắn' },
  { value: 'long_sword', label: 'Trường kiếm' },
  { value: 'iron_shield', label: 'Khiên sắt' },
  { value: 'magic_staff', label: 'Gậy phép' },
  { value: 'spellbook', label: 'Sách phép' },
  { value: 'gold_pouch', label: 'Túi tiền vàng' },
  { value: 'lantern', label: 'Đèn lồng' },
  { value: 'potion_flask', label: 'Bình thuốc' },
];

// ============================================================================
// 3. SANITIZERS, GRADIENT HELPERS & TRAIT RESOLVERS
// ============================================================================

const VALID_SHAPE_TAGS = new Set<CustomSvgShapeTag>([
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polygon',
  'polyline',
]);

const COLOR_TOKENS = new Set(['none', '$skin', '$hair', '$outfit', '$accent', '$outline']);
const SAFE_HEX_RE = /^#[0-9a-fA-F]{3,8}$/;
const SAFE_GRAD_ID_RE = /^[a-zA-Z][a-zA-Z0-9_-]{0,36}$/;
const SAFE_URL_REF_RE = /^url\(#[a-zA-Z][a-zA-Z0-9_-]{0,36}\)$/;
const SAFE_PATH_RE = /^[mMlLhHvVcCsSqQtTaAzZ0-9.,+\-\s]+$/;
const SAFE_POINTS_RE = /^[0-9.,+\-\s]+$/;
const SAFE_DASH_RE = /^[0-9.,\s]+$/;
const SAFE_TRANSFORM_RE =
  /^(?:(?:translate|rotate|scale|skewX|skewY)\(\s*[0-9.,+\-\s]+\)\s*)+$/;

export function normalizeCustomPartId(raw: string): string {
  const slug = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!slug) return '';
  return slug.startsWith('custom_') ? slug : `custom_${slug}`;
}

function sanitizeSafeNumber(raw: unknown, min = -200, max = 300): number | undefined {
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  const clamped = Math.max(min, Math.min(max, n));
  return Math.round(clamped * 100) / 100;
}

function sanitizeSafeColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (COLOR_TOKENS.has(trimmed)) return trimmed;
  if (SAFE_HEX_RE.test(trimmed)) return trimmed;
  if (SAFE_URL_REF_RE.test(trimmed)) return trimmed;
  return undefined;
}

const clampPct = (v: unknown, fallback: number): number => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  // Support either 0..1 decimals or 0..100 percentages cleanly
  const pct = n > 0 && n <= 1 ? n * 100 : n;
  return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
};

export function sanitizeIconGradientDef(raw: unknown): IconGradientDef | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const id = typeof o.id === 'string' ? o.id.trim() : '';
  if (!id || !SAFE_GRAD_ID_RE.test(id)) return null;
  const type = o.type === 'radial' ? 'radial' : o.type === 'linear' ? 'linear' : null;
  if (!type) return null;

  const rawStops = Array.isArray(o.stops) ? o.stops : [];
  const stops: IconGradientStop[] = [];
  rawStops.slice(0, 6).forEach((st) => {
    if (!st || typeof st !== 'object') return;
    const s = st as Record<string, unknown>;
    const color = typeof s.color === 'string' ? s.color.trim() : '';
    if (!SAFE_HEX_RE.test(color)) return;
    const offset = clampPct(s.offset, stops.length === 0 ? 0 : 100);
    const opRaw = Number(s.opacity);
    const opacity =
      Number.isFinite(opRaw) ? Math.max(0, Math.min(1, Math.round(opRaw * 100) / 100)) : undefined;
    stops.push({ offset, color, ...(opacity !== undefined ? { opacity } : {}) });
  });
  if (stops.length < 2) return null;

  if (type === 'radial') {
    return {
      id,
      type,
      cx: clampPct(o.cx, 50),
      cy: clampPct(o.cy, 50),
      r: clampPct(o.r, 50),
      stops,
    };
  }
  return {
    id,
    type,
    x1: clampPct(o.x1, 0),
    y1: clampPct(o.y1, 100),
    x2: clampPct(o.x2, 100),
    y2: clampPct(o.y2, 0),
    stops,
  };
}

export function sanitizeIconGradientsList(raw: unknown): IconGradientDef[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<string, IconGradientDef>();
  raw.slice(0, 8).forEach((entry) => {
    const clean = sanitizeIconGradientDef(entry);
    if (clean) map.set(clean.id, clean);
  });
  return Array.from(map.values());
}

/** Rewrites url(#gradId) references to use a unique prefix per SVG instance */
export function remapShapeUrlRef(value: string | undefined, prefix: string): string | undefined {
  if (!value) return undefined;
  if (!value.startsWith('url(#') || !value.endsWith(')')) return value;
  const rawId = value.slice(5, -1);
  if (!SAFE_GRAD_ID_RE.test(rawId)) return undefined;
  return `url(#${prefix}-${rawId})`;
}

export function sanitizeCustomSvgShape(raw: unknown): CustomSvgShape | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const tag = typeof o.tag === 'string' ? (o.tag.trim() as CustomSvgShapeTag) : null;
  if (!tag || !VALID_SHAPE_TAGS.has(tag)) return null;

  const shape: CustomSvgShape = { tag };

  if (tag === 'path') {
    if (typeof o.d !== 'string') return null;
    const d = o.d.trim();
    if (!d || d.length > 2500 || !SAFE_PATH_RE.test(d)) return null;
    shape.d = d;
  } else if (tag === 'circle') {
    const cx = sanitizeSafeNumber(o.cx);
    const cy = sanitizeSafeNumber(o.cy);
    const r = sanitizeSafeNumber(o.r, 0, 120);
    if (cx === undefined || cy === undefined || r === undefined) return null;
    shape.cx = cx;
    shape.cy = cy;
    shape.r = r;
  } else if (tag === 'ellipse') {
    const cx = sanitizeSafeNumber(o.cx);
    const cy = sanitizeSafeNumber(o.cy);
    const rx = sanitizeSafeNumber(o.rx, 0, 120);
    const ry = sanitizeSafeNumber(o.ry, 0, 120);
    if (cx === undefined || cy === undefined || rx === undefined || ry === undefined) return null;
    shape.cx = cx;
    shape.cy = cy;
    shape.rx = rx;
    shape.ry = ry;
  } else if (tag === 'rect') {
    const x = sanitizeSafeNumber(o.x);
    const y = sanitizeSafeNumber(o.y);
    const width = sanitizeSafeNumber(o.width, 0, 200);
    const height = sanitizeSafeNumber(o.height, 0, 200);
    if (x === undefined || y === undefined || width === undefined || height === undefined) {
      return null;
    }
    shape.x = x;
    shape.y = y;
    shape.width = width;
    shape.height = height;
    const rx = sanitizeSafeNumber(o.rx, 0, 80);
    const ry = sanitizeSafeNumber(o.ry, 0, 80);
    if (rx !== undefined) shape.rx = rx;
    if (ry !== undefined) shape.ry = ry;
  } else if (tag === 'line') {
    const x1 = sanitizeSafeNumber(o.x1);
    const y1 = sanitizeSafeNumber(o.y1);
    const x2 = sanitizeSafeNumber(o.x2);
    const y2 = sanitizeSafeNumber(o.y2);
    if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) {
      return null;
    }
    shape.x1 = x1;
    shape.y1 = y1;
    shape.x2 = x2;
    shape.y2 = y2;
  } else if (tag === 'polygon' || tag === 'polyline') {
    if (typeof o.points !== 'string') return null;
    const pts = o.points.trim();
    if (!pts || pts.length > 1000 || !SAFE_POINTS_RE.test(pts)) return null;
    shape.points = pts;
  }

  const fill = sanitizeSafeColor(o.fill);
  if (fill) shape.fill = fill;
  const stroke = sanitizeSafeColor(o.stroke);
  if (stroke) shape.stroke = stroke;
  const strokeWidth = sanitizeSafeNumber(o.strokeWidth, 0, 14);
  if (strokeWidth !== undefined) shape.strokeWidth = strokeWidth;
  if (o.strokeLinecap === 'butt' || o.strokeLinecap === 'round' || o.strokeLinecap === 'square') {
    shape.strokeLinecap = o.strokeLinecap;
  }
  if (o.strokeLinejoin === 'miter' || o.strokeLinejoin === 'round' || o.strokeLinejoin === 'bevel') {
    shape.strokeLinejoin = o.strokeLinejoin;
  }
  if (typeof o.strokeDasharray === 'string' && SAFE_DASH_RE.test(o.strokeDasharray.trim())) {
    shape.strokeDasharray = o.strokeDasharray.trim().slice(0, 40);
  }
  const opacity = sanitizeSafeNumber(o.opacity, 0, 1);
  if (opacity !== undefined) shape.opacity = opacity;
  if (typeof o.transform === 'string') {
    const tr = o.transform.trim();
    if (tr && tr.length <= 120 && SAFE_TRANSFORM_RE.test(tr)) {
      shape.transform = tr;
    }
  }
  if (o.glow === true) {
    shape.glow = true;
  }

  return shape;
}

export function sanitizeCustomNpcPart(raw: unknown): CustomNpcPart | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const category =
    typeof o.category === 'string' && CUSTOM_PART_CATEGORIES.includes(o.category as CustomPartCategory)
      ? (o.category as CustomPartCategory)
      : null;
  const id = typeof o.id === 'string' ? normalizeCustomPartId(o.id) : '';
  const label = typeof o.label === 'string' ? o.label.trim().slice(0, 40) : '';
  if (!category || !id || !label) return null;

  const rawShapes = Array.isArray(o.shapes) ? o.shapes : [];
  const shapes = rawShapes
    .slice(0, 40)
    .map(sanitizeCustomSvgShape)
    .filter((s): s is CustomSvgShape => s !== null);

  const rawBackShapes = Array.isArray(o.backShapes) ? o.backShapes : [];
  const backShapes = rawBackShapes
    .slice(0, 24)
    .map(sanitizeCustomSvgShape)
    .filter((s): s is CustomSvgShape => s !== null);

  if (shapes.length === 0 && backShapes.length === 0) return null;

  const sourceItemId =
    typeof o.sourceItemId === 'string' && o.sourceItemId.trim()
      ? o.sourceItemId.trim().slice(0, 60)
      : undefined;
  const iconViewBoxSize =
    typeof o.iconViewBoxSize === 'number' && o.iconViewBoxSize >= 16 && o.iconViewBoxSize <= 256
      ? o.iconViewBoxSize
      : undefined;
  const iconGradients = sanitizeIconGradientsList(o.iconGradients);

  return {
    id,
    category,
    label,
    ...(o.layer === 'back' || o.layer === 'front' ? { layer: o.layer } : {}),
    createdByAi: o.createdByAi !== false,
    ...(sourceItemId ? { sourceItemId } : {}),
    ...(iconViewBoxSize ? { iconViewBoxSize } : {}),
    ...(iconGradients.length > 0 ? { iconGradients } : {}),
    shapes,
    ...(backShapes.length > 0 ? { backShapes } : {}),
  };
}

export function sanitizeCustomPartsList(raw: unknown): CustomNpcPart[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<string, CustomNpcPart>();
  raw.forEach((entry) => {
    const clean = sanitizeCustomNpcPart(entry);
    if (clean) {
      map.set(`${clean.category}:${clean.id}`, clean);
    }
  });
  return Array.from(map.values());
}

export function extractUsedCustomParts(
  appearance: NpcAppearance,
  catalogParts: CustomNpcPart[],
  fallbackParts?: CustomNpcPart[]
): CustomNpcPart[] {
  const pool = new Map<string, CustomNpcPart>();
  (fallbackParts || []).forEach((p) => pool.set(`${p.category}:${p.id}`, p));
  catalogParts.forEach((p) => pool.set(`${p.category}:${p.id}`, p));

  const used: CustomNpcPart[] = [];
  CUSTOM_PART_CATEGORIES.forEach((cat) => {
    const value = appearance[cat];
    if (!value || !value.startsWith('custom_')) return;
    const found = pool.get(`${cat}:${value}`);
    if (found) used.push(found);
  });
  return used;
}

export function getLabel<T extends string>(
  options: { value: T; label: string }[],
  value: string,
  customParts?: CustomNpcPart[],
  category?: CustomPartCategory
): string {
  const builtIn = options.find((o) => o.value === value);
  if (builtIn) return builtIn.label;
  if (customParts && value.startsWith('custom_')) {
    const custom = customParts.find(
      (p) => p.id === value && (!category || p.category === category)
    );
    if (custom) return custom.label;
  }
  return value;
}

export function resolveFaceTraits(appearance: NpcAppearance): {
  faceShape: NpcFaceShape;
  browStyle: NpcBrowStyle;
  mouthStyle: NpcMouthStyle;
  eyeColor: string;
  faceAccessory: NpcFaceAccessory;
} {
  const { genderAge, bodyShape, faceStyle } = appearance;

  const faceShape: NpcFaceShape =
    appearance.faceShape ??
    (genderAge === 'young'
      ? 'small_child'
      : genderAge === 'female'
      ? 'oval'
      : bodyShape === 'muscular'
      ? 'angular'
      : faceStyle === 'sharp_upturned' || faceStyle === 'stoic'
      ? 'sharp_cool'
      : 'round');

  const browStyle: NpcBrowStyle =
    appearance.browStyle ??
    (faceStyle === 'fierce' || faceStyle === 'grumpy' || faceStyle === 'sharp_upturned'
      ? 'angry'
      : faceStyle === 'sad_droopy'
      ? 'sad'
      : faceStyle === 'wink'
      ? 'raised'
      : genderAge === 'male' && bodyShape === 'muscular'
      ? 'thick_straight'
      : genderAge === 'female'
      ? 'thin'
      : 'gentle');

  const mouthStyle: NpcMouthStyle =
    appearance.mouthStyle ??
    (faceStyle === 'happy_smile' || faceStyle === 'happy_closed'
      ? 'big_smile'
      : faceStyle === 'grumpy'
      ? 'frown'
      : faceStyle === 'fierce' || faceStyle === 'stoic' || faceStyle === 'sharp_upturned'
      ? 'serious'
      : faceStyle === 'wink'
      ? 'smirk'
      : faceStyle === 'sleepy'
      ? 'yawn'
      : 'soft_smile');

  const eyeColor =
    appearance.eyeColor && SAFE_HEX_RE.test(appearance.eyeColor.trim())
      ? appearance.eyeColor.trim()
      : faceStyle === 'magic_glow' || faceStyle === 'glowing_eyes'
      ? '#06b6d4'
      : genderAge === 'female'
      ? '#2563eb'
      : genderAge === 'elder'
      ? '#5c3a21'
      : '#272038';

  const faceAccessory: NpcFaceAccessory =
    appearance.faceAccessory ??
    (faceStyle === 'scar_horizontal'
      ? 'scar_horizontal'
      : faceStyle === 'scar_cross'
      ? 'scar_cross'
      : faceStyle === 'eyepatch'
      ? 'eyepatch'
      : faceStyle === 'freckles_blush'
      ? 'freckles_blush'
      : 'none');

  return { faceShape, browStyle, mouthStyle, eyeColor, faceAccessory };
}

export function createDefaultAppearance(): NpcAppearance {
  return {
    genderAge: 'male',
    bodyShape: 'balanced',
    heightPercent: 100,
    skinColor: '#fde2cf',
    hairStyle: 'spiky',
    hairColor: '#3b261a',
    beardStyle: 'none',
    faceStyle: 'bright_gentle',
    faceShape: 'round',
    browStyle: 'gentle',
    mouthStyle: 'soft_smile',
    eyeColor: '#2563eb',
    faceAccessory: 'none',
    outfitStyle: 'peasant',
    outfitColor: '#475569',
    outfitAccentColor: '#d97706',
    hatStyle: 'none',
    heldItem: 'none',
  };
}

export function sanitizeNpcAppearance(
  raw: unknown,
  customParts?: CustomNpcPart[]
): NpcAppearance {
  const def = createDefaultAppearance();
  if (!raw || typeof raw !== 'object') return def;
  const o = raw as Record<string, unknown>;

  const isHex = (v: unknown): v is string =>
    typeof v === 'string' && SAFE_HEX_RE.test(v.trim());
  const pickEnum = <T extends string>(
    options: { value: T }[],
    value: unknown,
    fallback: T
  ): T => (options.some((opt) => opt.value === value) ? (value as T) : fallback);
  const pickOptionalEnum = <T extends string>(
    options: { value: T }[],
    value: unknown
  ): T | undefined =>
    typeof value === 'string' && options.some((opt) => opt.value === value)
      ? (value as T)
      : undefined;

  const pickWithCustom = (
    cat: CustomPartCategory,
    options: { value: string }[],
    value: unknown,
    fallback: string
  ): string => {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    if (options.some((opt) => opt.value === trimmed)) return trimmed;
    if (trimmed.startsWith('custom_')) {
      const normalized = normalizeCustomPartId(trimmed);
      if (
        !customParts ||
        customParts.some((p) => p.category === cat && p.id === normalized)
      ) {
        return normalized;
      }
    }
    return fallback;
  };

  const heightRaw = Number(o.heightPercent);
  const heightPercent = Number.isFinite(heightRaw)
    ? Math.max(75, Math.min(125, Math.round(heightRaw)))
    : def.heightPercent;

  const faceShape = pickOptionalEnum(FACE_SHAPE_OPTIONS, o.faceShape);
  const browStyle = pickOptionalEnum(BROW_STYLE_OPTIONS, o.browStyle);
  const mouthStyle = pickOptionalEnum(MOUTH_STYLE_OPTIONS, o.mouthStyle);
  const eyeColor = isHex(o.eyeColor) ? o.eyeColor.trim() : undefined;
  const faceAccessory = pickOptionalEnum(FACE_ACCESSORY_OPTIONS, o.faceAccessory);

  return {
    genderAge: pickEnum(GENDER_AGE_OPTIONS, o.genderAge, def.genderAge),
    bodyShape: pickEnum(BODY_SHAPE_OPTIONS, o.bodyShape, def.bodyShape),
    heightPercent,
    skinColor: isHex(o.skinColor) ? o.skinColor.trim() : def.skinColor,
    hairStyle: pickWithCustom('hairStyle', HAIR_STYLE_OPTIONS, o.hairStyle, def.hairStyle),
    hairColor: isHex(o.hairColor) ? o.hairColor.trim() : def.hairColor,
    beardStyle: pickWithCustom('beardStyle', BEARD_STYLE_OPTIONS, o.beardStyle, def.beardStyle),
    faceStyle: pickWithCustom('faceStyle', FACE_STYLE_OPTIONS, o.faceStyle, def.faceStyle),
    ...(faceShape ? { faceShape } : {}),
    ...(browStyle ? { browStyle } : {}),
    ...(mouthStyle ? { mouthStyle } : {}),
    ...(eyeColor ? { eyeColor } : {}),
    ...(faceAccessory ? { faceAccessory } : {}),
    outfitStyle: pickWithCustom('outfitStyle', OUTFIT_STYLE_OPTIONS, o.outfitStyle, def.outfitStyle),
    outfitColor: isHex(o.outfitColor) ? o.outfitColor.trim() : def.outfitColor,
    outfitAccentColor: isHex(o.outfitAccentColor)
      ? o.outfitAccentColor.trim()
      : def.outfitAccentColor,
    hatStyle: pickWithCustom('hatStyle', HAT_STYLE_OPTIONS, o.hatStyle, def.hatStyle),
    heldItem:
      o.heldItem === 'angel_sword'
        ? 'angel_sword'
        : pickWithCustom('heldItem', HELD_ITEM_OPTIONS, o.heldItem, def.heldItem),
  };
}

export function randomizeNpcAppearance(): NpcAppearance {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const genderAge = pick(GENDER_AGE_OPTIONS).value;
  const allowBeard = genderAge === 'male' || genderAge === 'elder';

  const hairColor =
    genderAge === 'elder' && Math.random() < 0.75
      ? pick(['#e5e7eb', '#cbd5e1', '#94a3b8'])
      : pick(HAIR_COLOR_OPTIONS).color;

  const faceShape =
    genderAge === 'young'
      ? pick(['small_child', 'round'] as NpcFaceShape[])
      : genderAge === 'female'
      ? pick(['oval', 'round', 'sharp_cool'] as NpcFaceShape[])
      : pick(FACE_SHAPE_OPTIONS).value;

  const facePool: NpcFaceStyle[] = [
    'bright_gentle',
    'sharp_upturned',
    'happy_closed',
    'sad_droopy',
    'wink',
    'magic_glow',
    'kind',
    'fierce',
    'sleepy',
    'stoic',
  ];

  return {
    genderAge,
    bodyShape: pick(BODY_SHAPE_OPTIONS).value,
    heightPercent:
      genderAge === 'young'
        ? 78 + Math.floor(Math.random() * 18)
        : 88 + Math.floor(Math.random() * 34),
    skinColor: pick(SKIN_COLOR_OPTIONS).color,
    hairStyle:
      genderAge === 'female'
        ? pick([
            'long_straight',
            'long_wavy',
            'double_bun',
            'twintails',
            'hime_cut',
            'ancient_bun',
            'braid',
            'ponytail',
            'bob',
            'side_swept',
          ])
        : pick(HAIR_STYLE_OPTIONS).value,
    hairColor,
    beardStyle: allowBeard
      ? genderAge === 'elder' && Math.random() < 0.55
        ? 'long_elder'
        : pick(BEARD_STYLE_OPTIONS).value
      : 'none',
    faceStyle: genderAge === 'elder' && Math.random() < 0.55 ? 'wrinkles' : pick(facePool),
    faceShape,
    browStyle: pick(BROW_STYLE_OPTIONS).value,
    mouthStyle: pick(MOUTH_STYLE_OPTIONS).value,
    eyeColor: pick(EYE_COLOR_OPTIONS).color,
    faceAccessory: Math.random() < 0.45 ? pick(FACE_ACCESSORY_OPTIONS).value : 'none',
    outfitStyle: pick(OUTFIT_STYLE_OPTIONS).value,
    outfitColor: pick(OUTFIT_COLOR_OPTIONS).color,
    outfitAccentColor: pick(OUTFIT_COLOR_OPTIONS).color,
    hatStyle: Math.random() < 0.65 ? pick(HAT_STYLE_OPTIONS).value : 'none',
    heldItem: Math.random() < 0.75 ? pick(HELD_ITEM_OPTIONS).value : 'none',
  };
}

export const STARTER_NPCS: GameNpc[] = [
  {
    id: 'npc_tho_ren',
    name: 'Thợ rèn Garan',
    dialogue: 'Cần rèn kiếm xương hay nâng cấp khiên? Đưa nguyên liệu đây!',
    shopId: 'shop_tho_ren',
    appearance: {
      genderAge: 'male',
      bodyShape: 'muscular',
      heightPercent: 108,
      skinColor: '#e5b887',
      hairStyle: 'spiky',
      hairColor: '#3b261a',
      beardStyle: 'blacksmith_wide',
      faceStyle: 'sharp_upturned',
      faceShape: 'angular',
      browStyle: 'thick_straight',
      mouthStyle: 'smirk',
      eyeColor: '#b45309',
      faceAccessory: 'scar_horizontal',
      outfitStyle: 'blacksmith_apron',
      outfitColor: '#334155',
      outfitAccentColor: '#b45309',
      hatStyle: 'headband',
      heldItem: 'smith_hammer',
    },
  },
  {
    id: 'npc_truong_lang',
    name: 'Trưởng làng',
    dialogue: 'Xin chào lữ khách! Nghĩa trang phía đông rất nguy hiểm.',
    appearance: {
      genderAge: 'elder',
      bodyShape: 'potbelly',
      heightPercent: 95,
      skinColor: '#f3d29b',
      hairStyle: 'side_balding',
      hairColor: '#e5e7eb',
      beardStyle: 'long_elder',
      faceStyle: 'wrinkles',
      faceShape: 'round',
      browStyle: 'gentle',
      mouthStyle: 'soft_smile',
      eyeColor: '#5c3a21',
      faceAccessory: 'round_glasses',
      outfitStyle: 'merchant_noble',
      outfitColor: '#1e40af',
      outfitAccentColor: '#d97706',
      hatStyle: 'merchant_cap',
      heldItem: 'lantern',
    },
  },
];

// ============================================================================
// 4. ANIME CHIBI 2D SVG AVATAR COMPONENT
// ============================================================================

export interface NpcAvatarSvgProps {
  appearance: NpcAppearance;
  customParts?: CustomNpcPart[];
  npcName?: string;
  dialogue?: string;
  className?: string;
  walkPhase?: number;
  isMoving?: boolean;
  hideHeldWeapon?: boolean;
}

// Soft deep indigo-slate outline typical of modern Anime Chibi 2D sprites
const OUTLINE = '#1b1929';

function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length < 6) return null;
  const num = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(num)) return null;
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

function shiftHex(hex: string, amount: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const [r, g, b] = rgb.map((c) => clamp(c + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
    .toString(16)
    .padStart(2, '0')}`;
}

function blendHex(hexA: string, hexB: string, ratioB: number): string {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b) return hexA;
  const t = Math.max(0, Math.min(1, ratioB));
  const r = Math.round(a[0] * (1 - t) + b[0] * t);
  const g = Math.round(a[1] * (1 - t) + b[1] * t);
  const bl = Math.round(a[2] * (1 - t) + b[2] * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl
    .toString(16)
    .padStart(2, '0')}`;
}

function getLuminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 128;
  return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
}

function hasElderKeyword(npcName?: string, dialogue?: string): boolean {
  const text = `${npcName || ''} ${dialogue || ''}`.toLowerCase();
  if (!text.trim()) return false;
  return /(ông lão|bà lão|lão\s|lão$|người già|\bgià\b|cụ ông|cụ bà|\bcụ\b|trưởng lão|ẩn sĩ|cao niên|bạc đầu|tuổi xế chiều|lão nhân|ông già|bà già|ong lao|ba lao|\blao\b|\bgia\b)/i.test(
    text
  );
}

function buildFacePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  shape: NpcFaceShape,
  isGauntElder: boolean
): string {
  const topY = cy - ry * 1.02;
  const chinY = cy + ry * 0.96;
  const cheekIn = isGauntElder ? 2.4 : 0;

  switch (shape) {
    case 'oval':
      return `M ${cx - rx * 0.96} ${cy - ry * 0.15}
        C ${cx - rx * 0.96} ${topY}, ${cx + rx * 0.96} ${topY}, ${cx + rx * 0.96} ${cy - ry * 0.15}
        C ${cx + rx * 0.97 - cheekIn} ${cy + ry * 0.52}, ${cx + rx * 0.56 - cheekIn * 0.4} ${chinY - 2}, ${cx} ${chinY + 1.2}
        C ${cx - rx * 0.56 + cheekIn * 0.4} ${chinY - 2}, ${cx - rx * 0.97 + cheekIn} ${cy + ry * 0.52}, ${cx - rx * 0.96} ${cy - ry * 0.15} Z`;
    case 'angular':
      return `M ${cx - rx} ${cy - ry * 0.15}
        C ${cx - rx} ${topY}, ${cx + rx} ${topY}, ${cx + rx} ${cy - ry * 0.15}
        L ${cx + rx * 0.94 - cheekIn} ${cy + ry * 0.44}
        L ${cx + rx * 0.52 - cheekIn * 0.3} ${chinY - 0.8}
        Q ${cx} ${chinY + 1.5} ${cx - rx * 0.52 + cheekIn * 0.3} ${chinY - 0.8}
        L ${cx - rx * 0.94 + cheekIn} ${cy + ry * 0.44} Z`;
    case 'small_child':
      return `M ${cx - rx * 0.95} ${cy - ry * 0.08}
        C ${cx - rx * 0.95} ${topY + 1}, ${cx + rx * 0.95} ${topY + 1}, ${cx + rx * 0.95} ${cy - ry * 0.08}
        C ${cx + rx * 1.02} ${cy + ry * 0.56}, ${cx + rx * 0.58} ${chinY - 2}, ${cx} ${chinY - 0.8}
        C ${cx - rx * 0.58} ${chinY - 2}, ${cx - rx * 1.02} ${cy + ry * 0.56}, ${cx - rx * 0.95} ${cy - ry * 0.08} Z`;
    case 'sharp_cool':
      return `M ${cx - rx * 0.96} ${cy - ry * 0.18}
        C ${cx - rx * 0.96} ${topY}, ${cx + rx * 0.96} ${topY}, ${cx + rx * 0.96} ${cy - ry * 0.18}
        C ${cx + rx * 0.92 - cheekIn} ${cy + ry * 0.48}, ${cx + rx * 0.44 - cheekIn * 0.3} ${chinY - 1.4}, ${cx} ${chinY + 2.2}
        C ${cx - rx * 0.44 + cheekIn * 0.3} ${chinY - 1.4}, ${cx - rx * 0.92 + cheekIn} ${cy + ry * 0.48}, ${cx - rx * 0.96} ${cy - ry * 0.18} Z`;
    case 'round':
    default:
      return `M ${cx - rx} ${cy - ry * 0.1}
        C ${cx - rx} ${topY}, ${cx + rx} ${topY}, ${cx + rx} ${cy - ry * 0.1}
        C ${cx + rx * 1.08 - cheekIn} ${cy + ry * 0.58}, ${cx + rx * 0.62 - cheekIn * 0.35} ${chinY - 0.4}, ${cx} ${chinY + 0.6}
        C ${cx - rx * 0.62 + cheekIn * 0.35} ${chinY - 0.4}, ${cx - rx * 1.08 + cheekIn} ${cy + ry * 0.58}, ${cx - rx} ${cy - ry * 0.1} Z`;
  }
}

export function NpcAvatarSvg({
  appearance,
  customParts,
  npcName,
  dialogue,
  className = 'w-full h-full',
  walkPhase = 0,
  isMoving = false,
  hideHeldWeapon = false,
}: NpcAvatarSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const headClipId = `chibi-head-${uid}`;

  const isWalking = Boolean(isMoving);
  const phase = Number.isFinite(walkPhase) ? walkPhase : 0;
  // Alternating step cycles (180 degrees apart)
  const leftCycle = isWalking ? Math.sin(phase) : 0;
  const rightCycle = isWalking ? Math.sin(phase + Math.PI) : 0;
  // Gentle natural upper-body bobbing: dips slightly on footstep contact
  const torsoBobY = isWalking ? Math.abs(Math.sin(phase)) * 2.0 : 0;

  const {
    genderAge,
    bodyShape,
    heightPercent,
    skinColor,
    hairStyle,
    hairColor,
    beardStyle,
    faceStyle,
    outfitStyle,
    outfitColor,
    outfitAccentColor,
    hatStyle,
    heldItem,
  } = appearance;

  const { faceShape, browStyle, mouthStyle, eyeColor, faceAccessory } =
    resolveFaceTraits(appearance);

  // Two-tone Anime cel-shading palette
  const skinShade = blendHex(skinColor, '#b06c6e', 0.24);
  const skinLight = shiftHex(skinColor, 14);
  const skinLum = getLuminance(skinColor);
  const blushColor = skinLum > 140 ? '#f48ea2' : '#c06c7a';

  const hairLum = getLuminance(hairColor);
  const hairShade = blendHex(hairColor, '#1e1b4b', 0.32);
  const hairDeep = blendHex(hairColor, '#0f172a', 0.48);
  const hairHighlight =
    hairLum > 205
      ? '#ffffff'
      : hairLum < 45
      ? blendHex(hairColor, '#818cf8', 0.42)
      : shiftHex(hairColor, 48);

  const outfitShade = blendHex(outfitColor, '#0f172a', 0.28);
  const outfitLight = shiftHex(outfitColor, 26);
  const accentShade = blendHex(outfitAccentColor, '#0f172a', 0.26);
  const accentLight = shiftHex(outfitAccentColor, 34);

  const eyeBase = eyeColor;
  const eyeDark = blendHex(eyeBase, '#0f172a', 0.56);
  const eyeGlow = shiftHex(eyeBase, 58);

  const isFemale = genderAge === 'female';
  const isYoung = genderAge === 'young';
  const isElderLook =
    genderAge === 'elder' ||
    faceStyle === 'wrinkles' ||
    beardStyle === 'long_elder' ||
    hasElderKeyword(npcName, dialogue);
  const isGauntElder = isElderLook && bodyShape === 'slim';

  // Elder wrinkle & eye-bag colors
  const wrinkleColor =
    skinLum > 145
      ? blendHex(skinColor, '#5a3a2a', 0.58)
      : blendHex(skinColor, '#1f2937', 0.52);
  const eyeBagColor =
    skinLum > 140
      ? blendHex(skinColor, '#6e4e46', 0.42)
      : blendHex(skinColor, '#0f172a', 0.42);

  // Sync beard & eyebrow color with hairColor; auto-silver for elder/long_elder with dark hair
  const shouldAutoSilver = (genderAge === 'elder' || beardStyle === 'long_elder') && hairLum < 120;
  const beardColor = shouldAutoSilver ? blendHex(hairColor, '#e5e7eb', 0.78) : hairColor;
  const beardLum = getLuminance(beardColor);
  const beardShade = beardLum > 180 ? '#94a3b8' : blendHex(beardColor, '#1e1b4b', 0.28);
  const beardHighlight = beardLum > 205 ? '#ffffff' : shiftHex(beardColor, 24);
  const beardStrandColor = beardLum > 175 ? '#64748b' : shiftHex(beardColor, -34);
  const stubbleStrokeColor =
    isElderLook || beardLum > 165
      ? skinLum > 165
        ? '#64748b'
        : '#e2e8f0'
      : beardLum < 95 && skinLum < 100
      ? '#94a3b8'
      : shiftHex(beardColor, -20);

  const browColor = isElderLook
    ? shouldAutoSilver || hairLum > 170
      ? '#cbd5e1'
      : hairColor
    : blendHex(hairColor, OUTLINE, 0.45);
  const browOutline = getLuminance(browColor) > 150 ? '#334155' : OUTLINE;

  // Anime Chibi 2D Proportions: Head : Body ≈ 1 : 1.3 inside 100x128 viewBox
  const bodyGeomMap = {
    slim: {
      shoulderW: 13.5,
      chestW: 11.5,
      waistW: 10,
      hipW: 12,
      bellyRx: 0,
      armW: 6,
      legSpread: 5.5,
      legW: 6.5,
      torsoH: 26,
      headScale: isYoung ? 1.04 : 0.99,
    },
    balanced: {
      shoulderW: 16.5,
      chestW: 14.5,
      waistW: 13,
      hipW: 14.5,
      bellyRx: 0,
      armW: 7.2,
      legSpread: 6.8,
      legW: 7.6,
      torsoH: 26.5,
      headScale: isYoung ? 1.05 : 1,
    },
    muscular: {
      shoulderW: 22.5,
      chestW: 19,
      waistW: 14.5,
      hipW: 15.5,
      bellyRx: 0,
      armW: 9.2,
      legSpread: 8,
      legW: 8.6,
      torsoH: 28,
      headScale: 0.96,
    },
    potbelly: {
      shoulderW: 16,
      chestW: 14,
      waistW: 19.5,
      hipW: 17.5,
      bellyRx: 18,
      armW: 7.2,
      legSpread: 7.2,
      legW: 7.6,
      torsoH: 27.5,
      headScale: 0.99,
    },
    heavy: {
      shoulderW: 21.5,
      chestW: 21,
      waistW: 23,
      hipW: 21.5,
      bellyRx: 21.5,
      armW: 9.8,
      legSpread: 9,
      legW: 9.6,
      torsoH: 28.5,
      headScale: 1,
    },
  };
  const bodyGeom = bodyGeomMap[bodyShape] ?? bodyGeomMap.balanced;

  const heightScale = Math.max(0.75, Math.min(1.25, heightPercent / 100));
  const widthScale = bodyShape === 'heavy' ? 1.04 : bodyShape === 'slim' ? 0.95 : 1;

  // Anchors: Ground Y = 116, Feet bottom ≈ 114
  const groundY = 116;
  const footY = 113;
  const legTopY = 96;
  const torsoBottomY = 98;
  const torsoTopY = torsoBottomY - bodyGeom.torsoH;

  const shapeScaleX =
    faceShape === 'small_child'
      ? 0.94
      : faceShape === 'oval'
      ? 0.96
      : faceShape === 'sharp_cool'
      ? 0.94
      : 1.02;
  const shapeScaleY =
    faceShape === 'small_child' ? 0.93 : faceShape === 'oval' ? 1.02 : faceShape === 'sharp_cool' ? 1.03 : 1;

  const headRx = (isFemale ? 21 : isYoung ? 21.5 : 22) * bodyGeom.headScale * shapeScaleX;
  const headRy = (isFemale ? 19.8 : isYoung ? 19.8 : 20.2) * bodyGeom.headScale * shapeScaleY;
  const headCy = torsoTopY - headRy + 3.5;
  const adjustedHeadCy = Math.min(headCy, 48.5);
  const chinY = adjustedHeadCy + headRy * 0.96;
  const eyeY = adjustedHeadCy + headRy * 0.14;
  const eyeSpread = Math.min(9.6, headRx * 0.42);
  const browY = eyeY - 6.8;
  const mouthY = adjustedHeadCy + headRy * 0.56;

  const facePathD = buildFacePath(50, adjustedHeadCy, headRx, headRy, faceShape, isGauntElder);

  const leftArmX = 50 - bodyGeom.shoulderW - bodyGeom.armW * 0.16;
  const rightArmX = 50 + bodyGeom.shoulderW + bodyGeom.armW * 0.16;
  const armTopY = torsoTopY + 3.5;
  const armBottomY = torsoBottomY - 1.5;

  const isRobe =
    outfitStyle === 'mage_robe' ||
    outfitStyle === 'cleric_robe' ||
    outfitStyle === 'town_dress' ||
    outfitStyle === 'shadow_cloak' ||
    outfitStyle === 'gravekeeper_coat' ||
    outfitStyle === 'royal_cape';

  const resolveTokenColor = (token?: string, gradPrefix?: string): string | undefined => {
    if (!token) return undefined;
    switch (token) {
      case '$skin':
        return skinColor;
      case '$hair':
        return hairColor;
      case '$outfit':
        return outfitColor;
      case '$accent':
        return outfitAccentColor;
      case '$outline':
        return OUTLINE;
      default:
        return gradPrefix ? remapShapeUrlRef(token, gradPrefix) : token;
    }
  };

  const findCustomPart = (
    category: CustomPartCategory,
    id: string
  ): CustomNpcPart | undefined => {
    if (!customParts || !id.startsWith('custom_')) return undefined;
    return customParts.find((p) => p.category === category && p.id === id);
  };

  const renderCustomShapes = (
    shapes: CustomSvgShape[] | undefined,
    keyPrefix: string,
    gradPrefix?: string
  ) => {
    if (!shapes || shapes.length === 0) return null;
    return shapes.map((s, idx) => {
      const common = {
        fill: resolveTokenColor(s.fill, gradPrefix) ?? 'none',
        stroke: resolveTokenColor(s.stroke, gradPrefix),
        strokeWidth: s.strokeWidth,
        strokeLinecap: s.strokeLinecap,
        strokeLinejoin: s.strokeLinejoin,
        strokeDasharray: s.strokeDasharray,
        opacity: s.opacity,
        transform: s.transform,
      };
      const k = `${keyPrefix}-${idx}`;
      switch (s.tag) {
        case 'path':
          return s.d ? <path key={k} d={s.d} {...common} /> : null;
        case 'circle':
          return <circle key={k} cx={s.cx ?? 0} cy={s.cy ?? 0} r={s.r ?? 0} {...common} />;
        case 'ellipse':
          return (
            <ellipse
              key={k}
              cx={s.cx ?? 0}
              cy={s.cy ?? 0}
              rx={s.rx ?? 0}
              ry={s.ry ?? 0}
              {...common}
            />
          );
        case 'rect':
          return (
            <rect
              key={k}
              x={s.x ?? 0}
              y={s.y ?? 0}
              width={s.width ?? 0}
              height={s.height ?? 0}
              rx={s.rx}
              ry={s.ry}
              {...common}
            />
          );
        case 'line':
          return (
            <line
              key={k}
              x1={s.x1 ?? 0}
              y1={s.y1 ?? 0}
              x2={s.x2 ?? 0}
              y2={s.y2 ?? 0}
              {...common}
            />
          );
        case 'polygon':
          return s.points ? <polygon key={k} points={s.points} {...common} /> : null;
        case 'polyline':
          return s.points ? <polyline key={k} points={s.points} {...common} /> : null;
        default:
          return null;
      }
    });
  };

  // Offsets from balanced reference body for AI-drawn custom vector parts
  const customHeadDy = adjustedHeadCy - 45;
  const customTorsoDy = torsoTopY - 70;
  const customHandDx = rightArmX + 2 - 70;
  const customHandDy = armBottomY - 1 - 96;

  const customHair = findCustomPart('hairStyle', hairStyle);
  const customOutfit = findCustomPart('outfitStyle', outfitStyle);
  const customFace = findCustomPart('faceStyle', faceStyle);
  const customBeard = findCustomPart('beardStyle', beardStyle);
  const customHat = findCustomPart('hatStyle', hatStyle);
  const customHeld = findCustomPart('heldItem', heldItem);

  const renderBackCapeOrHair = () => {
    const cape =
      outfitStyle === 'royal_cape' ? (
        <path
          d={`M ${50 - bodyGeom.shoulderW - 4} ${torsoTopY + 3} Q 50 ${torsoTopY - 1} ${
            50 + bodyGeom.shoulderW + 4
          } ${torsoTopY + 3} L ${50 + bodyGeom.hipW + 13} ${footY - 2} Q 50 ${footY + 3} ${
            50 - bodyGeom.hipW - 13
          } ${footY - 2} Z`}
          fill={blendHex(outfitAccentColor, '#7f1d1d', 0.35)}
          stroke={OUTLINE}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      ) : null;

    if (customHair) {
      const backNodes =
        customHair.backShapes && customHair.backShapes.length > 0
          ? customHair.backShapes
          : customHair.layer === 'back'
          ? customHair.shapes
          : undefined;
      return (
        <g>
          {cape}
          {backNodes && (
            <g transform={`translate(0 ${customHeadDy.toFixed(2)})`}>
              {renderCustomShapes(backNodes, `bh-${customHair.id}`)}
            </g>
          )}
        </g>
      );
    }

    const hc = adjustedHeadCy;
    let backHair: React.ReactNode = null;
    switch (hairStyle) {
      case 'long_straight':
      case 'hime_cut':
        backHair = (
          <g>
            <path
              d={`M ${50 - headRx - 2.5} ${hc - 2} Q ${50 - headRx - 6} ${hc + 24} ${
                50 - headRx - 4
              } ${torsoTopY + 26} Q 50 ${torsoTopY + 32} ${50 + headRx + 4} ${torsoTopY + 26} Q ${
                50 + headRx + 6
              } ${hc + 24} ${50 + headRx + 2.5} ${hc - 2} Z`}
              fill={hairShade}
              stroke={OUTLINE}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path
              d={`M ${50 - headRx - 1} ${hc + 2} Q 50 ${torsoTopY + 28} ${50 + headRx + 1} ${
                hc + 2
              }`}
              fill="none"
              stroke={hairDeep}
              strokeWidth="2"
              opacity="0.45"
            />
          </g>
        );
        break;
      case 'long_wavy':
        backHair = (
          <path
            d={`M ${50 - headRx - 1} ${hc - 4} Q ${50 - headRx - 9} ${hc + 10} ${
              50 - headRx - 3
            } ${hc + 26} Q ${50 - headRx - 8} ${torsoTopY + 24} ${50 - headRx + 2} ${
              torsoTopY + 29
            } L ${50 + headRx - 2} ${torsoTopY + 29} Q ${50 + headRx + 8} ${torsoTopY + 24} ${
              50 + headRx + 3
            } ${hc + 26} Q ${50 + headRx + 9} ${hc + 10} ${50 + headRx + 1} ${hc - 4} Z`}
            fill={hairShade}
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        );
        break;
      case 'twintails':
        backHair = (
          <g>
            <path
              d={`M ${50 - headRx + 1} ${hc - 5} C ${50 - headRx - 16} ${hc - 12}, ${
                50 - headRx - 18
              } ${hc + 16}, ${50 - headRx - 10} ${torsoTopY + 20} Q ${50 - headRx - 3} ${
                torsoTopY + 14
              } ${50 - headRx - 4} ${hc + 4} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2.0"
              strokeLinejoin="round"
            />
            <path
              d={`M ${50 + headRx - 1} ${hc - 5} C ${50 + headRx + 16} ${hc - 12}, ${
                50 + headRx + 18
              } ${hc + 16}, ${50 + headRx + 10} ${torsoTopY + 20} Q ${50 + headRx + 3} ${
                torsoTopY + 14
              } ${50 + headRx + 4} ${hc + 4} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2.0"
              strokeLinejoin="round"
            />
            <path
              d={`M ${50 - headRx - 12} ${hc + 10} Q ${50 - headRx - 11} ${hc + 22} ${
                50 - headRx - 7
              } ${torsoTopY + 13}`}
              fill="none"
              stroke={hairHighlight}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d={`M ${50 + headRx + 12} ${hc + 10} Q ${50 + headRx + 11} ${hc + 22} ${
                50 + headRx + 7
              } ${torsoTopY + 13}`}
              fill="none"
              stroke={hairHighlight}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle
              cx={50 - headRx - 1.5}
              cy={hc - 5}
              r="3.2"
              fill={outfitAccentColor}
              stroke={OUTLINE}
              strokeWidth="1.5"
            />
            <circle
              cx={50 + headRx + 1.5}
              cy={hc - 5}
              r="3.2"
              fill={outfitAccentColor}
              stroke={OUTLINE}
              strokeWidth="1.5"
            />
          </g>
        );
        break;
      case 'ponytail':
        backHair = (
          <g>
            <path
              d={`M ${50 + headRx - 5} ${hc - 8} C ${50 + headRx + 16} ${hc - 15}, ${
                50 + headRx + 19
              } ${hc + 10}, ${50 + headRx + 11} ${hc + 26} Q ${50 + headRx + 5} ${hc + 18} ${
                50 + headRx + 3
              } ${hc + 4} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2.0"
              strokeLinejoin="round"
            />
            <ellipse
              cx={50 + headRx - 1}
              cy={hc - 6}
              rx="3.4"
              ry="4.2"
              fill={outfitAccentColor}
              stroke={OUTLINE}
              strokeWidth="1.4"
            />
          </g>
        );
        break;
      case 'braid':
        backHair = (
          <g>
            <ellipse cx={50 + headRx - 1} cy={hc + 12} rx="4.6" ry="5.6" fill={hairColor} stroke={OUTLINE} strokeWidth="1.8" />
            <ellipse cx={50 + headRx + 1} cy={hc + 20.5} rx="4.1" ry="5.2" fill={hairShade} stroke={OUTLINE} strokeWidth="1.8" />
            <ellipse cx={50 + headRx + 2} cy={hc + 28.5} rx="3.4" ry="4.4" fill={hairColor} stroke={OUTLINE} strokeWidth="1.8" />
            <rect x={50 + headRx - 1.5} y={hc + 31.5} width="7" height="3" rx="1.5" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.2" />
          </g>
        );
        break;
      case 'ancient_bun':
        backHair = (
          <g>
            <path
              d={`M ${50 - headRx - 2} ${hc} Q ${50 - headRx - 5} ${hc + 24} ${
                50 - headRx + 4
              } ${torsoTopY + 23} L ${50 + headRx - 4} ${torsoTopY + 23} Q ${50 + headRx + 5} ${
                hc + 24
              } ${50 + headRx + 2} ${hc} Z`}
              fill={hairShade}
              stroke={OUTLINE}
              strokeWidth="2.0"
            />
            <line
              x1={50 - 17}
              y1={hc - headRy - 4}
              x2={50 + 19}
              y2={hc - headRy - 12}
              stroke={outfitAccentColor}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <circle cx={50 + 19.5} cy={hc - headRy - 12} r="2.6" fill="#fde68a" stroke={OUTLINE} strokeWidth="1.2" />
          </g>
        );
        break;
      case 'bob':
      case 'cover_one_eye':
        backHair = (
          <path
            d={`M ${50 - headRx - 3} ${hc - 2} Q ${50 - headRx - 6} ${hc + 17} ${
              50 - headRx + 6
            } ${hc + 21} L ${50 + headRx - 6} ${hc + 21} Q ${50 + headRx + 6} ${hc + 17} ${
              50 + headRx + 3
            } ${hc - 2} Z`}
            fill={hairShade}
            stroke={OUTLINE}
            strokeWidth="2.0"
            strokeLinejoin="round"
          />
        );
        break;
      case 'curly_fluffy':
        backHair = (
          <g fill={hairShade} stroke={OUTLINE} strokeWidth="1.9">
            <circle cx={50 - headRx - 2} cy={hc + 4} r="7.5" />
            <circle cx={50 + headRx + 2} cy={hc + 4} r="7.5" />
            <circle cx={50 - headRx + 1} cy={hc + 14} r="6.5" />
            <circle cx={50 + headRx - 1} cy={hc + 14} r="6.5" />
          </g>
        );
        break;
      default:
        break;
    }

    return (
      <g>
        {cape}
        {backHair}
      </g>
    );
  };

  const renderLegs = () => {
    const lx = 50 - bodyGeom.legSpread;
    const rx = 50 + bodyGeom.legSpread;
    const legW = bodyGeom.legW;
    const shoeColor =
      outfitStyle === 'knight_plate' || outfitStyle === 'guard_armor' || outfitStyle === 'samurai_armor'
        ? '#64748b'
        : '#3b261a';
    const pantColor =
      outfitStyle === 'tattered'
        ? blendHex(outfitColor, '#4b5563', 0.45)
        : blendHex(outfitColor, '#1e293b', 0.45);

    const renderSingleLeg = (
      centerX: number,
      cycle: number,
      isLeft: boolean
    ) => {
      const rotDeg = cycle * 18;
      const liftY = Math.max(0, cycle) * -3.6;
      const scaleY = 1 - Math.max(0, cycle) * 0.12;
      const isBackSwing = cycle < -0.15;
      const legPant = isBackSwing ? blendHex(pantColor, '#0a0d14', 0.22) : pantColor;
      const legShoe = isBackSwing ? blendHex(shoeColor, '#0a0d14', 0.25) : shoeColor;

      const transform = isWalking
        ? `translate(${centerX} ${legTopY}) rotate(${rotDeg.toFixed(2)}) translate(0 ${liftY.toFixed(2)}) scale(1 ${scaleY.toFixed(3)}) translate(${-centerX} ${-legTopY})`
        : undefined;

      return (
        <g transform={transform}>
          <rect
            x={centerX - legW / 2}
            y={legTopY - 2}
            width={legW}
            height={footY - legTopY + 1}
            rx={legW / 2.2}
            fill={legPant}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          <ellipse
            cx={centerX + (isLeft ? -0.5 : 0.5)}
            cy={footY}
            rx={legW * 0.72}
            ry={3.8}
            fill={legShoe}
            stroke={OUTLINE}
            strokeWidth="2"
          />
          {!isBackSwing && (
            <ellipse
              cx={centerX + (isLeft ? -1.6 : -0.4)}
              cy={footY - 1.1}
              rx={legW * 0.25}
              ry={1.1}
              fill="#ffffff"
              opacity="0.28"
            />
          )}
        </g>
      );
    };

    // Draw rear leg first so the front leg naturally overlaps in front
    if (leftCycle <= rightCycle) {
      return (
        <g>
          {renderSingleLeg(lx, leftCycle, true)}
          {renderSingleLeg(rx, rightCycle, false)}
        </g>
      );
    }
    return (
      <g>
        {renderSingleLeg(rx, rightCycle, false)}
        {renderSingleLeg(lx, leftCycle, true)}
      </g>
    );
  };

  const renderTorsoAndOutfit = () => {
    const sw = bodyGeom.shoulderW;
    const hw = bodyGeom.hipW;
    const ww = bodyGeom.waistW;

    const torsoPath = isRobe
      ? `M ${50 - sw * 0.8} ${torsoTopY} Q 50 ${torsoTopY - 2.5} ${50 + sw * 0.8} ${torsoTopY} L ${
          50 + sw + 1
        } ${torsoTopY + 6} L ${50 + Math.max(hw, ww) + 6.5} ${legTopY + 13} Q 50 ${
          legTopY + 16.5
        } ${50 - Math.max(hw, ww) - 6.5} ${legTopY + 13} L ${50 - sw - 1} ${torsoTopY + 6} Z`
      : bodyShape === 'potbelly'
      ? `M ${50 - sw * 0.8} ${torsoTopY} Q 50 ${torsoTopY - 2.5} ${50 + sw * 0.8} ${torsoTopY} L ${
          50 + sw + 0.5
        } ${torsoTopY + 6} Q ${50 + ww + 5} ${torsoBottomY - 9} ${50 + hw} ${
          torsoBottomY + 2
        } Q 50 ${torsoBottomY + 5.5} ${50 - hw} ${torsoBottomY + 2} Q ${50 - ww - 5} ${
          torsoBottomY - 9
        } ${50 - sw - 0.5} ${torsoTopY + 6} Z`
      : bodyShape === 'heavy'
      ? `M ${50 - sw * 0.78} ${torsoTopY} Q 50 ${torsoTopY - 3} ${50 + sw * 0.78} ${torsoTopY} Q ${
          50 + sw + 4.5
        } ${torsoTopY + 13} ${50 + hw + 1.5} ${torsoBottomY + 2.5} Q 50 ${torsoBottomY + 6} ${
          50 - hw - 1.5
        } ${torsoBottomY + 2.5} Q ${50 - sw - 4.5} ${torsoTopY + 13} ${50 - sw * 0.78} ${torsoTopY} Z`
      : `M ${50 - sw * 0.8} ${torsoTopY} Q 50 ${torsoTopY - 2.5} ${50 + sw * 0.8} ${torsoTopY} L ${
          50 + sw + 0.5
        } ${torsoTopY + 6} L ${50 + hw} ${torsoBottomY + 1.5} Q 50 ${torsoBottomY + 4.5} ${
          50 - hw
        } ${torsoBottomY + 1.5} L ${50 - sw - 0.5} ${torsoTopY + 6} Z`;

    return (
      <g>
        {/* Neck with cel shadow under chin */}
        <rect
          x="45.5"
          y={chinY - 4}
          width="9"
          height="8"
          rx="2"
          fill={skinColor}
          stroke={OUTLINE}
          strokeWidth="1.6"
        />
        <rect x="45.8" y={chinY - 3} width="8.4" height="3.8" fill={skinShade} opacity="0.65" />

        {/* Base garment */}
        <path
          d={torsoPath}
          fill={outfitColor}
          stroke={OUTLINE}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />

        {/* Cel-shading left/bottom shadow band */}
        <path
          d={
            isRobe
              ? `M ${50 - sw * 0.8} ${torsoTopY + 2} L ${50 - Math.max(hw, ww) - 5.5} ${
                  legTopY + 12
                } Q ${50 - 3} ${legTopY + 15} ${50 + 2} ${legTopY + 14.5} Q ${50 - 5} ${
                  torsoBottomY
                } ${50 - 3} ${torsoTopY + 2} Z`
              : `M ${50 - sw * 0.72} ${torsoTopY + 2} L ${50 - hw + 1} ${
                  torsoBottomY + 1
                } Q ${50 - 4} ${torsoBottomY + 3.5} ${50 + 1} ${torsoBottomY + 2.5} Q ${
                  50 - 6
                } ${torsoBottomY - 6} ${50 - 4} ${torsoTopY + 2} Z`
          }
          fill={outfitShade}
          opacity="0.45"
        />
        {/* Crisp right-shoulder cel highlight */}
        <path
          d={`M ${50 + 2} ${torsoTopY + 2} Q ${50 + sw * 0.55} ${torsoTopY + 2.5} ${
            50 + sw * 0.72
          } ${torsoTopY + 8}`}
          fill="none"
          stroke={outfitLight}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.42"
        />

        {/* Outfit-specific Anime Chibi details (16 styles) */}
        {outfitStyle === 'peasant' && (
          <g>
            <path
              d={`M 44 ${torsoTopY} L 50 ${torsoTopY + 8} L 56 ${torsoTopY}`}
              fill={skinShade}
              stroke={OUTLINE}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <line x1="47.5" y1={torsoTopY + 3.5} x2="52.5" y2={torsoTopY + 5.5} stroke={outfitAccentColor} strokeWidth="1.2" strokeLinecap="round" />
            <line x1="52.5" y1={torsoTopY + 3.5} x2="47.5" y2={torsoTopY + 5.5} stroke={outfitAccentColor} strokeWidth="1.2" strokeLinecap="round" />
            <line x1={50 - hw + 2.5} y1={torsoBottomY - 2} x2={50 + hw - 2.5} y2={torsoBottomY - 2} stroke={outfitShade} strokeWidth="1.1" strokeDasharray="2.5 2" opacity="0.7" />
            <rect x={50 - hw + 1} y={torsoBottomY - 10} width={(hw - 1) * 2} height="4.4" rx="1.4" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.4" />
            <rect x="47.5" y={torsoBottomY - 10.5} width="5" height="5.4" rx="1" fill="#fde68a" stroke={OUTLINE} strokeWidth="1.2" />
          </g>
        )}

        {outfitStyle === 'blacksmith_apron' && (
          <g>
            <line x1={50 - 8.5} y1={torsoTopY + 1} x2={50 - 9.5} y2={torsoTopY + 7} stroke={accentShade} strokeWidth="2.8" strokeLinecap="round" />
            <line x1={50 + 8.5} y1={torsoTopY + 1} x2={50 + 9.5} y2={torsoTopY + 7} stroke={accentShade} strokeWidth="2.8" strokeLinecap="round" />
            <path
              d={`M ${50 - 8.5} ${torsoTopY + 2} L ${50 - 11} ${torsoBottomY + 3.5} L ${50 + 11} ${torsoBottomY + 3.5} L ${50 + 8.5} ${torsoTopY + 2} Z`}
              fill={outfitAccentColor}
              stroke={OUTLINE}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${50 - 6.8} ${torsoTopY + 4.5} L ${50 - 8.5} ${torsoBottomY + 1} L ${50 + 8.5} ${torsoBottomY + 1} L ${50 + 6.8} ${torsoTopY + 4.5}`}
              fill="none"
              stroke={accentLight}
              strokeWidth="0.9"
              strokeDasharray="2 2"
              opacity="0.7"
            />
            <rect x={50 - hw + 1} y={torsoBottomY - 12} width={(hw - 1) * 2} height="3" rx="1" fill={accentShade} stroke={OUTLINE} strokeWidth="1.2" />
            <rect x={50 - 6} y={torsoBottomY - 8.5} width="12" height="7.5" rx="1.4" fill={accentShade} stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx={50 - 6} cy={torsoTopY + 3.6} r="1.4" fill="#e2e8f0" stroke={OUTLINE} strokeWidth="0.8" />
            <circle cx={50 + 6} cy={torsoTopY + 3.6} r="1.4" fill="#e2e8f0" stroke={OUTLINE} strokeWidth="0.8" />
          </g>
        )}

        {(outfitStyle === 'guard_armor' || outfitStyle === 'knight_plate') && (
          <g>
            <path
              d={`M ${50 - sw * 0.72} ${torsoTopY + 3} L ${50 + sw * 0.72} ${torsoTopY + 3} L ${50 + hw * 0.72} ${torsoBottomY - 4} Q 50 ${torsoBottomY + 1} ${50 - hw * 0.72} ${torsoBottomY - 4} Z`}
              fill={outfitStyle === 'knight_plate' ? '#e2e8f0' : '#94a3b8'}
              stroke={OUTLINE}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d={`M ${50 - sw * 0.4} ${torsoTopY + 5} L ${50 - sw * 0.15} ${torsoTopY + 12}`} stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" opacity="0.75" />
            <path d={`M 50 ${torsoTopY + 3} L 50 ${torsoBottomY - 2}`} stroke={OUTLINE} strokeWidth="1.3" />
            <path d={`M ${50 - hw * 0.65} ${torsoTopY + 11} L ${50 + hw * 0.65} ${torsoTopY + 11}`} stroke={outfitAccentColor} strokeWidth="2.6" />
            <ellipse cx={50 - sw + 1} cy={torsoTopY + 4} rx={outfitStyle === 'knight_plate' ? 7.8 : 6} ry="5" fill={outfitStyle === 'knight_plate' ? '#e2e8f0' : outfitAccentColor} stroke={OUTLINE} strokeWidth="1.8" />
            <ellipse cx={50 + sw - 1} cy={torsoTopY + 4} rx={outfitStyle === 'knight_plate' ? 7.8 : 6} ry="5" fill={outfitStyle === 'knight_plate' ? '#e2e8f0' : outfitAccentColor} stroke={OUTLINE} strokeWidth="1.8" />
            <path d={`M ${50 + sw - 4} ${torsoTopY + 2} Q ${50 + sw} ${torsoTopY + 0.5} ${50 + sw + 2.5} ${torsoTopY + 3}`} fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
          </g>
        )}

        {outfitStyle === 'samurai_armor' && (
          <g>
            <path d={`M ${50 - 6} ${torsoTopY} L ${50 + 5} ${torsoTopY + 9}`} stroke="#f8fafc" strokeWidth="2.2" />
            <path d={`M ${50 + 6} ${torsoTopY} L ${50 - 5} ${torsoTopY + 9}`} stroke="#f8fafc" strokeWidth="2.2" />
            <rect x={50 - hw * 0.85} y={torsoTopY + 8} width={hw * 1.7} height="5" rx="1" fill={outfitColor} stroke={OUTLINE} strokeWidth="1.5" />
            <rect x={50 - hw * 0.82} y={torsoTopY + 13} width={hw * 1.64} height="5" rx="1" fill={outfitShade} stroke={OUTLINE} strokeWidth="1.5" />
            <line x1={50 - 5} y1={torsoTopY + 10.5} x2={50 + 5} y2={torsoTopY + 10.5} stroke={outfitAccentColor} strokeWidth="1.4" />
            <line x1={50 - 5} y1={torsoTopY + 15.5} x2={50 + 5} y2={torsoTopY + 15.5} stroke={outfitAccentColor} strokeWidth="1.4" />
            <rect x={50 - hw} y={torsoBottomY - 8.5} width={hw * 2} height="4.2" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.4" />
            <rect x={50 - sw - 3} y={torsoTopY + 1} width="7" height="10" rx="1.5" fill={outfitColor} stroke={OUTLINE} strokeWidth="1.6" />
            <line x1={50 - sw - 2} y1={torsoTopY + 4.5} x2={50 - sw + 3} y2={torsoTopY + 4.5} stroke={outfitAccentColor} strokeWidth="1.3" />
            <line x1={50 - sw - 2} y1={torsoTopY + 8} x2={50 - sw + 3} y2={torsoTopY + 8} stroke={outfitAccentColor} strokeWidth="1.3" />
            <rect x={50 + sw - 4} y={torsoTopY + 1} width="7" height="10" rx="1.5" fill={outfitColor} stroke={OUTLINE} strokeWidth="1.6" />
            <line x1={50 + sw - 3} y1={torsoTopY + 4.5} x2={50 + sw + 2} y2={torsoTopY + 4.5} stroke={outfitAccentColor} strokeWidth="1.3" />
            <line x1={50 + sw - 3} y1={torsoTopY + 8} x2={50 + sw + 2} y2={torsoTopY + 8} stroke={outfitAccentColor} strokeWidth="1.3" />
            <circle cx="50" cy={torsoTopY + 6} r="2.2" fill="#fde047" stroke={OUTLINE} strokeWidth="1" />
          </g>
        )}

        {outfitStyle === 'royal_cape' && (
          <g>
            <path
              d={`M ${50 - sw - 2} ${torsoTopY + 3} Q 50 ${torsoTopY + 9} ${50 + sw + 2} ${torsoTopY + 3} Q ${50 + sw + 1} ${torsoTopY - 2} ${50 + sw * 0.6} ${torsoTopY - 1} L ${50 - sw * 0.6} ${torsoTopY - 1} Q ${50 - sw - 1} ${torsoTopY - 2} ${50 - sw - 2} ${torsoTopY + 3} Z`}
              fill="#f8fafc"
              stroke={OUTLINE}
              strokeWidth="1.6"
            />
            <circle cx={50 - 7} cy={torsoTopY + 2.5} r="0.9" fill={OUTLINE} />
            <circle cx={50 + 7} cy={torsoTopY + 2.5} r="0.9" fill={OUTLINE} />
            <rect x="46.5" y={torsoTopY + 5} width="7" height={legTopY + 9 - torsoTopY} fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.4" />
            <circle cx="50" cy={torsoTopY + 6.5} r="3" fill="#fde047" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="50" cy={torsoTopY + 6.5} r="1.4" fill="#ef4444" />
          </g>
        )}

        {(outfitStyle === 'mage_robe' || outfitStyle === 'cleric_robe') && (
          <g>
            <path d={`M 46.5 ${torsoTopY} L 46.5 ${legTopY + 14} L 53.5 ${legTopY + 14} L 53.5 ${torsoTopY} Z`} fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.4" />
            <line x1="48.2" y1={torsoTopY + 2} x2="48.2" y2={legTopY + 12} stroke="#fde68a" strokeWidth="0.7" strokeDasharray="2.5 2" opacity="0.75" />
            <line x1="51.8" y1={torsoTopY + 2} x2="51.8" y2={legTopY + 12} stroke="#fde68a" strokeWidth="0.7" strokeDasharray="2.5 2" opacity="0.75" />
            <path d={`M ${50 - 8} ${torsoTopY + 14} Q ${50 - 10} ${torsoBottomY + 4} ${50 - 12} ${legTopY + 12}`} fill="none" stroke={outfitShade} strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
            <path d={`M ${50 + 8} ${torsoTopY + 14} Q ${50 + 10} ${torsoBottomY + 4} ${50 + 12} ${legTopY + 12}`} fill="none" stroke={outfitShade} strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
            <path d={`M ${50 - Math.max(hw, ww) - 3} ${legTopY + 10.5} Q 50 ${legTopY + 13.5} ${50 + Math.max(hw, ww) + 3} ${legTopY + 10.5}`} fill="none" stroke="#fde68a" strokeWidth="1.2" strokeDasharray="3 2" opacity="0.8" />
            {outfitStyle === 'cleric_robe' ? (
              <g>
                <rect x="48.5" y={torsoTopY + 7} width="3" height="10" fill="#f8fafc" stroke={OUTLINE} strokeWidth="0.6" />
                <rect x="45.5" y={torsoTopY + 9.5} width="9" height="3" fill="#f8fafc" stroke={OUTLINE} strokeWidth="0.6" />
              </g>
            ) : (
              <circle cx="50" cy={torsoTopY + 9} r="3" fill="#fde047" stroke={OUTLINE} strokeWidth="1.3" />
            )}
          </g>
        )}

        {outfitStyle === 'tattered' && (
          <g>
            <path d={`M 43.5 ${torsoTopY + 1} L 48.5 ${torsoTopY + 7.5} L 50.5 ${torsoTopY + 5} L 56 ${torsoTopY + 1}`} fill={skinShade} stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
            <g stroke={outfitShade} strokeWidth="1.2" strokeLinecap="round" opacity="0.85">
              <line x1={50 - sw * 0.6} y1={torsoTopY + 5} x2={50 - sw * 0.55} y2={torsoTopY + 15} />
              <line x1={50 - sw * 0.22} y1={torsoTopY + 9} x2={50 - sw * 0.25} y2={torsoBottomY - 8} />
              <line x1={50 + 2} y1={torsoTopY + 7} x2={50 + 1} y2={torsoTopY + 19} />
              <line x1={50 + sw * 0.55} y1={torsoTopY + 6} x2={50 + sw * 0.48} y2={torsoBottomY - 8} />
            </g>
            <path d={`M ${50 + 3} ${torsoTopY + 11} L ${50 + 9} ${torsoTopY + 14.5} L ${50 + 6} ${torsoTopY + 16}`} fill={outfitShade} stroke={OUTLINE} strokeWidth="1" strokeLinejoin="round" />
            <g transform={`translate(${50 - hw * 0.55}, ${torsoTopY + 11}) rotate(-9)`}>
              <rect x="-4" y="-3.6" width="8" height="7.2" rx="1" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.2" />
              <line x1="-3.2" y1="-1" x2="3.2" y2="-1" stroke={accentShade} strokeWidth="0.9" />
              <line x1="-3.2" y1="1.6" x2="3.2" y2="1.6" stroke={accentShade} strokeWidth="0.9" />
              <path d="M -4.8 -2 L -2.8 -2 M -4.8 2 L -2.8 2 M 2.8 -2 L 4.8 -2 M 2.8 2 L 4.8 2" stroke={OUTLINE} strokeWidth="0.95" strokeLinecap="round" />
            </g>
            <g transform={`translate(${50 + hw * 0.46}, ${torsoBottomY - 8}) rotate(10)`}>
              <rect x="-4" y="-3.4" width="8" height="6.8" rx="0.9" fill={blendHex(outfitColor, outfitAccentColor, 0.55)} stroke={OUTLINE} strokeWidth="1.2" />
              <line x1="-1.5" y1="-3" x2="-1.5" y2="3" stroke={outfitShade} strokeWidth="0.95" />
              <line x1="1.4" y1="-3" x2="1.4" y2="3" stroke={outfitShade} strokeWidth="0.95" />
              <path d="M -2.2 -4.2 L -2.2 -2.6 M 1.6 -4.2 L 1.6 -2.6 M -2 2.6 L -2 4.2 M 1.8 2.6 L 1.8 4.2" stroke={OUTLINE} strokeWidth="0.95" strokeLinecap="round" />
            </g>
            <path d={`M ${50 - hw + 0.5} ${torsoBottomY - 10.5} Q 50 ${torsoBottomY - 8} ${50 + hw - 0.5} ${torsoBottomY - 10.5}`} fill="none" stroke="#b59d70" strokeWidth="2.6" strokeLinecap="round" />
            <path d={`M ${50 - hw + 0.5} ${torsoBottomY - 10.5} Q 50 ${torsoBottomY - 8} ${50 + hw - 0.5} ${torsoBottomY - 10.5}`} fill="none" stroke={OUTLINE} strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.7" />
            <path d={`M ${50 - hw} ${torsoBottomY - 3.5} L ${50 - hw + 3} ${torsoBottomY + 4} L ${50 - 7} ${torsoBottomY - 2} L ${50 - 2.5} ${torsoBottomY + 4.5} L ${50 + 2} ${torsoBottomY - 2.5} L ${50 + 6.5} ${torsoBottomY + 4} L ${50 + hw - 3} ${torsoBottomY - 3} L ${50 + hw} ${torsoBottomY + 2.5} L ${50 + hw} ${torsoBottomY - 4.5}`} fill={outfitShade} stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />
          </g>
        )}

        {outfitStyle === 'merchant_noble' && (
          <g>
            <path d={`M 45 ${torsoTopY} L 50 ${torsoTopY + 10} L 55 ${torsoTopY}`} fill="#f8fafc" stroke={OUTLINE} strokeWidth="1.5" />
            <path d={`M ${50 - 5.5} ${torsoTopY + 2} L ${50 - 8} ${torsoBottomY + 1.5}`} stroke={outfitAccentColor} strokeWidth="3" />
            <path d={`M ${50 + 5.5} ${torsoTopY + 2} L ${50 + 8} ${torsoBottomY + 1.5}`} stroke={outfitAccentColor} strokeWidth="3" />
            <circle cx="50" cy={torsoTopY + 12.5} r="1.7" fill="#fde047" stroke={OUTLINE} strokeWidth="0.8" />
            <circle cx="50" cy={torsoTopY + 18} r="1.7" fill="#fde047" stroke={OUTLINE} strokeWidth="0.8" />
            <circle cx="50" cy={torsoTopY + 23.5} r="1.7" fill="#fde047" stroke={OUTLINE} strokeWidth="0.8" />
          </g>
        )}

        {outfitStyle === 'hunter_leather' && (
          <g>
            <path d={`M ${50 - sw * 0.65} ${torsoTopY + 2} L ${50 + hw * 0.65} ${torsoBottomY - 3}`} stroke={outfitAccentColor} strokeWidth="4.6" />
            <path d={`M ${50 - sw * 0.65} ${torsoTopY + 2} L ${50 + hw * 0.65} ${torsoBottomY - 3}`} stroke={OUTLINE} strokeWidth="1.3" fill="none" />
            <rect x={50 - 2.4} y={torsoTopY + 11} width="4.8" height="4.8" rx="1" fill="#e2e8f0" stroke={OUTLINE} strokeWidth="1.1" />
          </g>
        )}

        {outfitStyle === 'wanderer_martial' && (
          <g>
            <path d={`M ${50 - 7} ${torsoTopY} L ${50 + 7} ${torsoBottomY - 7}`} stroke={OUTLINE} strokeWidth="1.9" />
            <path d={`M ${50 + 7} ${torsoTopY} L ${50 - 3.5} ${torsoTopY + 12}`} stroke={OUTLINE} strokeWidth="1.9" />
            <rect x={50 - hw} y={torsoBottomY - 10} width={hw * 2} height="4.5" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.4" />
            <path d={`M ${50 - 3} ${torsoBottomY - 6} L ${50 - 6} ${torsoBottomY + 2} M ${50 + 2} ${torsoBottomY - 6} L ${50 + 5} ${torsoBottomY + 2}`} stroke={outfitAccentColor} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )}

        {outfitStyle === 'town_dress' && (
          <g>
            <path d={`M ${50 - hw * 0.6} ${torsoTopY + 12} L ${50 + hw * 0.6} ${torsoTopY + 12}`} stroke={outfitAccentColor} strokeWidth="3.6" />
            <path d={`M ${50 - 5.5} ${torsoTopY + 14} L ${50 - 8.5} ${legTopY + 12} L ${50 + 8.5} ${legTopY + 12} L ${50 + 5.5} ${torsoTopY + 14} Z`} fill="#f8fafc" opacity="0.55" stroke={OUTLINE} strokeWidth="1" />
            <path d={`M 48 ${torsoTopY + 12} Q 50 ${torsoTopY + 15} 52 ${torsoTopY + 12}`} fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1" />
          </g>
        )}

        {(outfitStyle === 'shadow_cloak' || outfitStyle === 'gravekeeper_coat') && (
          <g>
            <path d={`M ${50 - sw * 0.85} ${torsoTopY + 2} Q 50 ${torsoTopY + 9} ${50 + sw * 0.85} ${torsoTopY + 2}`} fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.8" />
            <circle cx="50" cy={torsoTopY + 5.5} r="2.5" fill="#e2e8f0" stroke={OUTLINE} strokeWidth="1.2" />
            {outfitStyle === 'gravekeeper_coat' && (
              <path d={`M 50 ${torsoTopY + 8} L 50 ${legTopY + 13}`} stroke={OUTLINE} strokeWidth="1.6" />
            )}
          </g>
        )}

        {outfitStyle === 'alchemist_coat' && (
          <g>
            <rect x={50 - hw + 2} y={torsoBottomY - 10.5} width={(hw - 2) * 2} height="4" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.4" />
            <circle cx={50 - 6} cy={torsoBottomY - 8.5} r="2.4" fill="#22d3ee" stroke={OUTLINE} strokeWidth="1" />
            <circle cx={50 + 6} cy={torsoBottomY - 8.5} r="2.4" fill="#a855f7" stroke={OUTLINE} strokeWidth="1" />
          </g>
        )}

        {customOutfit && (
          <g transform={`translate(0 ${customTorsoDy.toFixed(2)})`}>
            {renderCustomShapes(customOutfit.shapes, `of-${customOutfit.id}`)}
          </g>
        )}
      </g>
    );
  };

  const renderArms = () => {
    const sleeveColor =
      outfitStyle === 'blacksmith_apron' || outfitStyle === 'wanderer_martial'
        ? skinColor
        : outfitColor;
    const w = bodyGeom.armW;

    const leftArmRot = isWalking ? (-leftCycle * 14).toFixed(1) : undefined;
    const rightArmRot = isWalking ? (-rightCycle * 14).toFixed(1) : undefined;

    return (
      <g>
        <g transform={leftArmRot ? `rotate(${leftArmRot} ${leftArmX + 2} ${armTopY})` : undefined}>
          <path
            d={`M ${leftArmX + 2} ${armTopY} Q ${leftArmX - 2.5} ${(armTopY + armBottomY) / 2} ${leftArmX - 1.5} ${armBottomY - 2}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth={w + 3.4}
            strokeLinecap="round"
          />
          <path
            d={`M ${leftArmX + 2} ${armTopY} Q ${leftArmX - 2.5} ${(armTopY + armBottomY) / 2} ${leftArmX - 1.5} ${armBottomY - 2}`}
            fill="none"
            stroke={sleeveColor}
            strokeWidth={w}
            strokeLinecap="round"
          />
          <circle cx={leftArmX - 1.5} cy={armBottomY - 1} r={w * 0.56} fill={skinColor} stroke={OUTLINE} strokeWidth="1.7" />
        </g>

        <g transform={rightArmRot ? `rotate(${rightArmRot} ${rightArmX - 2} ${armTopY})` : undefined}>
          <path
            d={`M ${rightArmX - 2} ${armTopY} Q ${rightArmX + 2.5} ${(armTopY + armBottomY) / 2} ${rightArmX + 1.5} ${armBottomY - 2}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth={w + 3.4}
            strokeLinecap="round"
          />
          <path
            d={`M ${rightArmX - 2} ${armTopY} Q ${rightArmX + 2.5} ${(armTopY + armBottomY) / 2} ${rightArmX + 1.5} ${armBottomY - 2}`}
            fill="none"
            stroke={sleeveColor}
            strokeWidth={w}
            strokeLinecap="round"
          />
          <circle cx={rightArmX + 1.5} cy={armBottomY - 1} r={w * 0.56} fill={skinColor} stroke={OUTLINE} strokeWidth="1.7" />
        </g>
      </g>
    );
  };

  const renderAnimeEye = (
    cx: number,
    isLeft: boolean,
    style:
      | 'round_gentle'
      | 'sharp'
      | 'closed_happy'
      | 'closed_calm'
      | 'sad'
      | 'glowing'
      | 'dark_circles'
      | 'elder'
  ) => {
    const dir = isLeft ? -1 : 1;

    if (style === 'closed_happy') {
      return (
        <g>
          <path
            d={`M ${cx - 4.4} ${eyeY + 1.2} Q ${cx} ${eyeY - 4.2} ${cx + 4.4} ${eyeY + 1.2}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          {isFemale && (
            <line
              x1={cx + dir * 3.8}
              y1={eyeY + 0.5}
              x2={cx + dir * 5.4}
              y2={eyeY - 0.8}
              stroke={OUTLINE}
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          )}
        </g>
      );
    }

    if (style === 'closed_calm') {
      return (
        <g>
          <path
            d={`M ${cx - 4.2} ${eyeY} Q ${cx} ${eyeY + 3.4} ${cx + 4.2} ${eyeY}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {isElderLook && (
            <g stroke={wrinkleColor} strokeWidth="0.95" strokeLinecap="round" opacity="0.8">
              <path d={`M ${cx - 3.4} ${eyeY + 3.1} Q ${cx} ${eyeY + 4.8} ${cx + 3.4} ${eyeY + 3.1}`} fill="none" />
              <line x1={cx + dir * 4.5} y1={eyeY + 0.2} x2={cx + dir * 7.6} y2={eyeY - 1.2} />
            </g>
          )}
        </g>
      );
    }

    if (style === 'elder') {
      return (
        <g>
          <path
            d={`M ${cx - 3.8} ${eyeY + 2.8} Q ${cx} ${eyeY + 5.1} ${cx + 3.8} ${eyeY + 2.8}`}
            fill="none"
            stroke={eyeBagColor}
            strokeWidth="1.15"
            strokeLinecap="round"
            opacity="0.82"
          />
          <path
            d={`M ${cx - 3.8} ${eyeY + 0.4} Q ${cx} ${eyeY - 2.2} ${cx + 3.8} ${eyeY + 0.4} Q ${cx} ${eyeY + 2.8} ${cx - 3.8} ${eyeY + 0.4} Z`}
            fill="#f8fafc"
            stroke={OUTLINE}
            strokeWidth="1"
          />
          <circle cx={cx} cy={eyeY + 0.6} r="1.85" fill={eyeDark} />
          <circle cx={cx} cy={eyeY + 0.9} r="1.05" fill={eyeBase} opacity="0.8" />
          <circle cx={cx - 0.6} cy={eyeY - 0.2} r="0.65" fill="#ffffff" />
          <path
            d={`M ${cx - 4.3} ${eyeY + (isLeft ? 0.7 : -0.6)} Q ${cx} ${eyeY - 2.6} ${cx + 4.3} ${eyeY + (isLeft ? -0.6 : 0.7)}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <g stroke={wrinkleColor} strokeWidth="1" strokeLinecap="round" opacity="0.85">
            <line x1={cx + dir * 4.6} y1={eyeY - 0.2} x2={cx + dir * 8} y2={eyeY - 2} />
            <line x1={cx + dir * 4.8} y1={eyeY + 0.9} x2={cx + dir * 8.2} y2={eyeY + 1.2} />
            <line x1={cx + dir * 4.2} y1={eyeY + 2} x2={cx + dir * 7} y2={eyeY + 3.3} />
          </g>
        </g>
      );
    }

    if (style === 'glowing') {
      return (
        <g>
          <ellipse cx={cx} cy={eyeY} rx="6.2" ry="5.4" fill={eyeBase} opacity="0.28" />
          <ellipse cx={cx} cy={eyeY} rx="4.4" ry="4.2" fill={eyeDark} stroke={OUTLINE} strokeWidth="1.6" />
          <ellipse cx={cx} cy={eyeY + 0.2} rx="3.2" ry="3.1" fill={eyeBase} />
          <ellipse cx={cx} cy={eyeY + 0.3} rx="1.9" ry="1.9" fill={eyeGlow} />
          <circle cx={cx} cy={eyeY + 0.3} r="0.9" fill="#ffffff" />
          <path
            d={`M ${cx - 4.8} ${eyeY - 1.2} Q ${cx} ${eyeY - 4.6} ${cx + 4.8} ${eyeY - 0.4}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      );
    }

    const rx = style === 'sharp' ? 4.3 : 4.2;
    const ry = style === 'sharp' ? 3.5 : style === 'sad' ? 4.4 : 4.6;
    const tilt = style === 'sharp' ? dir * 1.1 : style === 'sad' ? -dir * 1.0 : 0;

    return (
      <g>
        {style === 'dark_circles' && (
          <path
            d={`M ${cx - 4.2} ${eyeY + 3.4} Q ${cx} ${eyeY + 6.4} ${cx + 4.2} ${eyeY + 3.4}`}
            fill="none"
            stroke="#5b4668"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.52"
          />
        )}
        <ellipse
          cx={cx}
          cy={eyeY + 0.2}
          rx={rx}
          ry={ry}
          fill="#ffffff"
          stroke={OUTLINE}
          strokeWidth="1.1"
        />
        <ellipse cx={cx} cy={eyeY + 0.5} rx={rx * 0.72} ry={ry * 0.8} fill={eyeDark} />
        <ellipse cx={cx} cy={eyeY + 0.85} rx={rx * 0.62} ry={ry * 0.66} fill={eyeBase} />
        <ellipse
          cx={cx}
          cy={eyeY + ry * 0.46}
          rx={rx * 0.46}
          ry={ry * 0.28}
          fill={eyeGlow}
          opacity="0.88"
        />
        <ellipse cx={cx} cy={eyeY + 0.6} rx={rx * 0.28} ry={ry * 0.34} fill="#0f0b1a" />
        <circle cx={cx - 1.35} cy={eyeY - 1.15} r="1.45" fill="#ffffff" />
        <circle cx={cx + 1.3} cy={eyeY + 1.6} r="0.72" fill="#ffffff" opacity="0.92" />
        <path
          d={`M ${cx - rx - 0.8} ${eyeY - 0.6 + tilt * 0.5} Q ${cx} ${eyeY - ry - 0.8} ${cx + rx + 0.8} ${eyeY - 0.6 - tilt * 0.5}`}
          fill="none"
          stroke={OUTLINE}
          strokeWidth={isFemale ? '2.6' : '2.3'}
          strokeLinecap="round"
        />
        {(isFemale || style === 'sharp') && (
          <line
            x1={cx + dir * (rx + 0.2)}
            y1={eyeY - 1.1}
            x2={cx + dir * (rx + 2)}
            y2={eyeY - 2.4}
            stroke={OUTLINE}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        )}
      </g>
    );
  };

  const renderEyebrow = (cx: number, isLeft: boolean) => {
    const dir = isLeft ? -1 : 1;
    const width = isElderLook ? 2.9 : browStyle === 'thick_straight' ? 2.8 : browStyle === 'thin' ? 1.4 : 2;
    const strokeC = browColor;

    let d = '';
    switch (browStyle) {
      case 'angry':
        d = `M ${cx - dir * 4.5} ${browY + 1.6} Q ${cx} ${browY - 0.2} ${cx + dir * 4.5} ${browY - 2.2}`;
        break;
      case 'raised':
        d = `M ${cx - 4.2} ${browY - 0.4} Q ${cx} ${browY - 3.6} ${cx + 4.2} ${browY - 0.4}`;
        break;
      case 'thick_straight':
        d = `M ${cx - 4.6} ${browY} L ${cx + 4.6} ${browY}`;
        break;
      case 'sad':
        d = `M ${cx - dir * 4.2} ${browY - 1.6} Q ${cx} ${browY - 0.5} ${cx + dir * 4.4} ${browY + 1.8}`;
        break;
      case 'thin':
        d = `M ${cx - 3.8} ${browY + 0.4} Q ${cx} ${browY - 1.9} ${cx + 3.8} ${browY + 0.6}`;
        break;
      case 'gentle':
      default:
        d = `M ${cx - 4.1} ${browY + 0.3} Q ${cx} ${browY - 2.1} ${cx + 4.1} ${browY + 0.3}`;
        break;
    }

    return (
      <g>
        {isElderLook && (
          <path d={d} fill="none" stroke={browOutline} strokeWidth={width + 1.4} strokeLinecap="round" opacity="0.55" />
        )}
        <path d={d} fill="none" stroke={strokeC} strokeWidth={width} strokeLinecap="round" />
      </g>
    );
  };

  const renderMouth = () => {
    switch (mouthStyle) {
      case 'big_smile':
        return (
          <g>
            <path
              d={`M 45.2 ${mouthY - 1} Q 50 ${mouthY + 5.8} 54.8 ${mouthY - 1} Z`}
              fill="#dc5d6e"
              stroke={OUTLINE}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d={`M 46.2 ${mouthY - 0.6} Q 50 ${mouthY + 1.1} 53.8 ${mouthY - 0.6} L 53.6 ${mouthY + 0.4} L 46.4 ${mouthY + 0.4} Z`}
              fill="#ffffff"
            />
            <ellipse cx="50" cy={mouthY + 2.8} rx="2.6" ry="1.4" fill="#f87171" />
          </g>
        );
      case 'serious':
        return (
          <line
            x1="46.5"
            y1={mouthY}
            x2="53.5"
            y2={mouthY}
            stroke={OUTLINE}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        );
      case 'yawn':
        return (
          <ellipse
            cx="50"
            cy={mouthY + 0.8}
            rx="2.6"
            ry="3.1"
            fill="#d95367"
            stroke={OUTLINE}
            strokeWidth="1.5"
          />
        );
      case 'smirk':
        return (
          <path
            d={`M 46.2 ${mouthY + 0.6} Q 50.8 ${mouthY + 2.2} 54.6 ${mouthY - 1.5}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        );
      case 'pout':
        return (
          <path
            d={`M 47.2 ${mouthY + 0.4} Q 50 ${mouthY - 1.4} 52.8 ${mouthY + 0.4}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        );
      case 'frown':
        return (
          <path
            d={`M 46.2 ${mouthY + 2} Q 50 ${mouthY - 1.8} 53.8 ${mouthY + 2}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        );
      case 'soft_smile':
      default:
        return (
          <path
            d={`M 46.4 ${mouthY - 0.5} Q 50 ${mouthY + 3.2} 53.6 ${mouthY - 0.5}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        );
    }
  };

  const renderFaceAccessory = () => {
    switch (faceAccessory) {
      case 'round_glasses':
        return (
          <g fill="none" stroke={OUTLINE} strokeWidth="1.5">
            <circle cx={50 - eyeSpread} cy={eyeY + 0.2} r="5.6" fill="#e0f2fe" fillOpacity="0.22" />
            <circle cx={50 + eyeSpread} cy={eyeY + 0.2} r="5.6" fill="#e0f2fe" fillOpacity="0.22" />
            <line x1={50 - eyeSpread + 5.6} y1={eyeY} x2={50 + eyeSpread - 5.6} y2={eyeY} />
            <line x1={50 - eyeSpread - 5.6} y1={eyeY} x2={50 - headRx + 1} y2={eyeY - 1.5} />
            <line x1={50 + eyeSpread + 5.6} y1={eyeY} x2={50 + headRx - 1} y2={eyeY - 1.5} />
            <line x1={50 - eyeSpread - 2.6} y1={eyeY - 2.2} x2={50 - eyeSpread - 1} y2={eyeY - 3.6} stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
            <line x1={50 + eyeSpread - 2.6} y1={eyeY - 2.2} x2={50 + eyeSpread - 1} y2={eyeY - 3.6} stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
          </g>
        );
      case 'square_glasses':
        return (
          <g fill="none" stroke={OUTLINE} strokeWidth="1.6">
            <rect x={50 - eyeSpread - 5.5} y={eyeY - 4.2} width="11" height="8.6" rx="1.6" fill="#e0f2fe" fillOpacity="0.18" />
            <rect x={50 + eyeSpread - 5.5} y={eyeY - 4.2} width="11" height="8.6" rx="1.6" fill="#e0f2fe" fillOpacity="0.18" />
            <line x1={50 - eyeSpread + 5.5} y1={eyeY - 0.5} x2={50 + eyeSpread - 5.5} y2={eyeY - 0.5} />
          </g>
        );
      case 'monocle':
        return (
          <g>
            <circle cx={50 + eyeSpread} cy={eyeY + 0.2} r="5.6" fill="#fef08a" fillOpacity="0.2" stroke="#eab308" strokeWidth="1.7" />
            <path d={`M ${50 + eyeSpread + 5.2} ${eyeY + 2} Q ${50 + eyeSpread + 8} ${eyeY + 11} ${50 + eyeSpread + 5} ${chinY - 2}`} fill="none" stroke="#eab308" strokeWidth="1.1" strokeDasharray="1.8 1.5" />
          </g>
        );
      case 'alchemist_goggles':
        return (
          <g>
            <line x1={50 - headRx} y1={eyeY} x2={50 + headRx} y2={eyeY} stroke="#78350f" strokeWidth="3.2" />
            <circle cx={50 - eyeSpread} cy={eyeY} r="6.2" fill="#38bdf8" fillOpacity="0.35" stroke="#b45309" strokeWidth="2.2" />
            <circle cx={50 + eyeSpread} cy={eyeY} r="6.2" fill="#38bdf8" fillOpacity="0.35" stroke="#b45309" strokeWidth="2.2" />
            <circle cx={50 - eyeSpread - 2} cy={eyeY - 2} r="1.5" fill="#ffffff" opacity="0.7" />
            <circle cx={50 + eyeSpread - 2} cy={eyeY - 2} r="1.5" fill="#ffffff" opacity="0.7" />
          </g>
        );
      case 'scar_horizontal':
        return (
          <g stroke="#b91c1c" strokeLinecap="round" opacity="0.88">
            <line x1="36" y1={eyeY + 4.8} x2="64" y2={eyeY + 2.6} strokeWidth="1.8" />
            <line x1="42" y1={eyeY + 2.9} x2="42.4" y2={eyeY + 5.8} strokeWidth="1" />
            <line x1="56" y1={eyeY + 1.8} x2="56.4" y2={eyeY + 4.6} strokeWidth="1" />
          </g>
        );
      case 'scar_cross':
        return (
          <g stroke="#b91c1c" strokeWidth="1.7" strokeLinecap="round" opacity="0.88">
            <line x1={50 + eyeSpread - 4} y1={eyeY - 1} x2={50 + eyeSpread + 4} y2={eyeY + 7} />
            <line x1={50 + eyeSpread + 3.5} y1={eyeY - 1} x2={50 + eyeSpread - 3.5} y2={eyeY + 7} />
          </g>
        );
      case 'eyepatch':
        return (
          <g>
            <line x1={50 - headRx + 1} y1={eyeY - 5} x2={50 + headRx - 1} y2={eyeY + 3.5} stroke={OUTLINE} strokeWidth="2" />
            <ellipse cx={50 - eyeSpread} cy={eyeY + 0.2} rx="5.2" ry="4.5" fill="#1e293b" stroke={OUTLINE} strokeWidth="1.6" />
          </g>
        );
      case 'freckles_blush':
        return (
          <g>
            <ellipse cx={50 - eyeSpread - 3.5} cy={eyeY + 6.2} rx="4.2" ry="2.2" fill={blushColor} opacity="0.48" />
            <ellipse cx={50 + eyeSpread + 3.5} cy={eyeY + 6.2} rx="4.2" ry="2.2" fill={blushColor} opacity="0.48" />
            <g fill="#9a5b3c" opacity="0.8">
              <circle cx={50 - eyeSpread - 4.5} cy={eyeY + 5.8} r="0.7" />
              <circle cx={50 - eyeSpread - 2.3} cy={eyeY + 6.7} r="0.7" />
              <circle cx={50 + eyeSpread + 4.5} cy={eyeY + 5.8} r="0.7" />
              <circle cx={50 + eyeSpread + 2.3} cy={eyeY + 6.7} r="0.7" />
            </g>
          </g>
        );
      case 'magic_mark':
        return (
          <g stroke={eyeBase} fill="none" strokeWidth="1.4" strokeLinecap="round" opacity="0.9">
            <path d={`M 50 ${browY - 5.5} L 48.2 ${browY - 2} L 50 ${browY + 0.6} L 51.8 ${browY - 2} Z`} fill={eyeGlow} fillOpacity="0.65" />
            <circle cx={50 - eyeSpread - 4.2} cy={eyeY + 6.4} r="1.2" fill={eyeGlow} stroke="none" />
            <circle cx={50 + eyeSpread + 4.2} cy={eyeY + 6.4} r="1.2" fill={eyeGlow} stroke="none" />
          </g>
        );
      case 'bandage':
        return (
          <g transform={`translate(${50 + eyeSpread + 1.5}, ${eyeY + 5.8}) rotate(-14)`}>
            <rect x="-4.5" y="-2" width="9" height="4" rx="1" fill="#f8fafc" stroke={OUTLINE} strokeWidth="1.1" />
            <rect x="-1.6" y="-1.7" width="3.2" height="3.4" fill="#fca5a5" opacity="0.65" />
          </g>
        );
      default:
        return null;
    }
  };

  const renderFace = () => {
    if (customFace) {
      return (
        <g transform={`translate(0 ${customHeadDy.toFixed(2)})`}>
          {renderCustomShapes(customFace.shapes, `fc-${customFace.id}`)}
        </g>
      );
    }

    const showBlush = !isElderLook && (isFemale || isYoung || faceStyle === 'happy_closed' || faceStyle === 'wink');
    const leftEyeStyle = (() => {
      if (isElderLook && (faceStyle === 'wrinkles' || faceStyle === 'kind' || faceStyle === 'bright_gentle' || faceStyle === 'wide_round' || faceStyle === 'fierce')) return 'elder';
      if (faceStyle === 'happy_closed' || faceStyle === 'happy_smile') return 'closed_happy';
      if (faceStyle === 'sleepy') return 'closed_calm';
      if (faceStyle === 'sharp_upturned' || faceStyle === 'fierce' || faceStyle === 'stoic' || faceStyle === 'grumpy') return 'sharp';
      if (faceStyle === 'sad_droopy') return 'sad';
      if (faceStyle === 'magic_glow' || faceStyle === 'glowing_eyes') return 'glowing';
      if (faceStyle === 'dark_circles') return 'dark_circles';
      return 'round_gentle';
    })();

    const rightEyeStyle = faceStyle === 'wink' ? 'closed_happy' : leftEyeStyle;

    return (
      <g>
        {isElderLook && (
          <g fill="none" stroke={wrinkleColor} strokeLinecap="round" opacity="0.82">
            <path d={`M ${50 - 9.5} ${browY - 5.2} Q 50 ${browY - 6.8} ${50 + 9.5} ${browY - 5.2}`} strokeWidth="1.05" />
            <path d={`M ${50 - 6.5} ${browY - 8} Q 50 ${browY - 9.2} ${50 + 6.5} ${browY - 8}`} strokeWidth="0.95" opacity="0.7" />
            <path d={`M ${50 - 4.8} ${eyeY + 5.6} Q ${50 - 7.8} ${mouthY - 0.5} ${50 - 7.2} ${mouthY + 3.2}`} strokeWidth="1.05" />
            <path d={`M ${50 + 4.8} ${eyeY + 5.6} Q ${50 + 7.8} ${mouthY - 0.5} ${50 + 7.2} ${mouthY + 3.2}`} strokeWidth="1.05" />
            <path d={`M 47.2 ${mouthY + 4.8} Q 50 ${mouthY + 5.9} 52.8 ${mouthY + 4.8}`} strokeWidth="0.95" opacity="0.75" />
          </g>
        )}

        {showBlush && faceAccessory !== 'freckles_blush' && (
          <g opacity="0.42">
            <ellipse cx={50 - eyeSpread - 3.6} cy={eyeY + 5.8} rx="4.2" ry="2.1" fill={blushColor} />
            <ellipse cx={50 + eyeSpread + 3.6} cy={eyeY + 5.8} rx="4.2" ry="2.1" fill={blushColor} />
          </g>
        )}

        <path
          d={`M 49.4 ${eyeY + 5} Q 50 ${eyeY + 6.1} 50.6 ${eyeY + 5}`}
          fill="none"
          stroke={blendHex(skinColor, '#6d4c41', 0.52)}
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {renderAnimeEye(50 - eyeSpread, true, leftEyeStyle)}
        {renderAnimeEye(50 + eyeSpread, false, rightEyeStyle)}
        {renderEyebrow(50 - eyeSpread, true)}
        {renderEyebrow(50 + eyeSpread, false)}
        {renderMouth()}
        {renderFaceAccessory()}
      </g>
    );
  };

  const renderBeard = () => {
    if (customBeard) {
      return (
        <g transform={`translate(0 ${customHeadDy.toFixed(2)})`}>
          {renderCustomShapes(customBeard.shapes, `bd-${customBeard.id}`)}
        </g>
      );
    }
    if (beardStyle === 'none') return null;

    const cy = chinY - 2.5;
    switch (beardStyle) {
      case 'stubble':
        return (
          <g stroke={stubbleStrokeColor} strokeWidth="1.45" strokeLinecap="round" opacity="0.92">
            <line x1="40" y1={cy - 1} x2="39.2" y2={cy + 1.5} />
            <line x1="43" y1={cy + 1} x2="42.4" y2={cy + 3.6} />
            <line x1="46.2" y1={cy + 2.2} x2="46" y2={cy + 4.8} />
            <line x1="50" y1={cy + 2.6} x2="50" y2={cy + 5.4} />
            <line x1="53.8" y1={cy + 2.2} x2="54" y2={cy + 4.8} />
            <line x1="57" y1={cy + 1} x2="57.6" y2={cy + 3.6} />
            <line x1="60" y1={cy - 1} x2="60.8" y2={cy + 1.5} />
            <line x1="45" y1={mouthY - 2.6} x2="44.2" y2={mouthY - 1.3} />
            <line x1="48" y1={mouthY - 2.8} x2="47.8" y2={mouthY - 1.4} />
            <line x1="52" y1={mouthY - 2.8} x2="52.2" y2={mouthY - 1.4} />
            <line x1="55" y1={mouthY - 2.6} x2="55.8" y2={mouthY - 1.3} />
          </g>
        );
      case 'thin_mustache':
        return (
          <path d={`M 43.5 ${mouthY - 1.4} Q 47 ${mouthY - 4} 50 ${mouthY - 2} Q 53 ${mouthY - 4} 56.5 ${mouthY - 1.4}`} fill="none" stroke={beardColor} strokeWidth="2.4" strokeLinecap="round" />
        );
      case 'thick_mustache':
        return (
          <path d={`M 41.5 ${mouthY - 0.6} Q 46 ${mouthY - 5.4} 50 ${mouthY - 2.5} Q 54 ${mouthY - 5.4} 58.5 ${mouthY - 0.6} Q 54 ${mouthY + 1} 50 ${mouthY - 0.4} Q 46 ${mouthY + 1} 41.5 ${mouthY - 0.6} Z`} fill={beardColor} stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
        );
      case 'curl_mustache':
        return (
          <path d={`M 39.5 ${mouthY - 2.4} Q 42 ${mouthY + 0.8} 45.5 ${mouthY - 1.4} Q 48.5 ${mouthY - 3.6} 50 ${mouthY - 1.8} Q 51.5 ${mouthY - 3.6} 54.5 ${mouthY - 1.4} Q 58 ${mouthY + 0.8} 60.5 ${mouthY - 2.4}`} fill="none" stroke={beardColor} strokeWidth="2.8" strokeLinecap="round" />
        );
      case 'goatee':
        return (
          <path d={`M 44 ${mouthY + 2} Q 50 ${mouthY + 4} 56 ${mouthY + 2} L 53.5 ${cy + 9} Q 50 ${cy + 12} 46.5 ${cy + 9} Z`} fill={beardColor} stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
        );
      case 'pointed_chin':
        return (
          <path d={`M 41 ${cy - 3} Q 50 ${cy + 2} 59 ${cy - 3} L 50 ${cy + 15} Z`} fill={beardColor} stroke={OUTLINE} strokeWidth="1.7" strokeLinejoin="round" />
        );
      case 'long_elder':
        return (
          <g>
            <path d={`M 40 ${mouthY - 0.6} Q 46 ${mouthY - 4.8} 50 ${mouthY - 2} Q 54 ${mouthY - 4.8} 60 ${mouthY - 0.6} Q 55 ${mouthY + 2} 50 ${mouthY + 0.2} Q 45 ${mouthY + 2} 40 ${mouthY - 0.6} Z`} fill={beardHighlight} stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />
            <path d={`M 36 ${cy - 7} Q 34 ${cy + 12} 50 ${cy + 25} Q 66 ${cy + 12} 64 ${cy - 7} Q 56 ${mouthY + 3.5} 50 ${mouthY + 1.5} Q 44 ${mouthY + 3.5} 36 ${cy - 7} Z`} fill={beardColor} stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
            <path d={`M 38 ${cy - 2} Q 39 ${cy + 12} 50 ${cy + 23.5} Q 44 ${cy + 12} 44 ${cy + 1} Z`} fill={beardShade} opacity="0.5" />
            <path d={`M 44 ${cy + 2} Q 44 ${cy + 11} 47 ${cy + 18} M 56 ${cy + 2} Q 56 ${cy + 11} 53 ${cy + 18} M 50 ${cy + 4} L 50 ${cy + 21}`} fill="none" stroke={beardStrandColor} strokeWidth="1.15" strokeLinecap="round" opacity="0.7" />
          </g>
        );
      case 'full_beard':
      case 'blacksmith_wide':
      case 'braided_beard':
      case 'forked_beard':
      default: {
        const isWide = beardStyle === 'blacksmith_wide';
        const isForked = beardStyle === 'forked_beard';
        const w = isWide ? 18 : 15;
        return (
          <g>
            <path
              d={
                isForked
                  ? `M ${50 - w} ${cy - 7} Q ${50 - w} ${cy + 6} ${50 - 7} ${cy + 17} L 50 ${cy + 8} L ${50 + 7} ${cy + 17} Q ${50 + w} ${cy + 6} ${50 + w} ${cy - 7} Q 50 ${mouthY + 2} ${50 - w} ${cy - 7} Z`
                  : `M ${50 - w} ${cy - 7} Q ${50 - w - 1} ${cy + 10} 50 ${cy + (isWide ? 14 : 12)} Q ${50 + w + 1} ${cy + 10} ${50 + w} ${cy - 7} Q 50 ${mouthY + 2} ${50 - w} ${cy - 7} Z`
              }
              fill={beardColor}
              stroke={OUTLINE}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d={`M ${50 - w + 2} ${cy - 3} Q ${50 - w + 3} ${cy + 8} 49 ${cy + 11} Q ${50 - 7} ${cy + 6} ${50 - 7} ${cy - 2} Z`} fill={beardShade} opacity="0.45" />
            {beardStyle === 'braided_beard' && (
              <rect x="46.5" y={cy + 9} width="7" height="3.2" rx="1.2" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.1" />
            )}
          </g>
        );
      }
    }
  };

  const renderFrontHair = () => {
    if (customHair) {
      if (customHair.layer === 'back' && (!customHair.backShapes || customHair.backShapes.length === 0)) {
        return null;
      }
      return (
        <g transform={`translate(0 ${customHeadDy.toFixed(2)})`}>
          {renderCustomShapes(customHair.shapes, `fh-${customHair.id}`)}
        </g>
      );
    }

    if (hairStyle === 'bald') return null;

    const hc = adjustedHeadCy;
    const topY = hc - headRy - 2.5;
    const sideL = 50 - headRx - 1.5;
    const sideR = 50 + headRx + 1.5;

    const renderHalo = (yOffset = 0, opacity = 0.72) => (
      <g opacity={opacity} pointerEvents="none">
        <path
          d={`M ${50 - headRx * 0.58} ${hc - headRy * 0.42 + yOffset} Q ${50 - headRx * 0.28} ${hc - headRy * 0.62 + yOffset} ${50 - 2} ${hc - headRy * 0.48 + yOffset}`}
          fill="none"
          stroke={hairHighlight}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d={`M ${50 + 3} ${hc - headRy * 0.48 + yOffset} Q ${50 + headRx * 0.3} ${hc - headRy * 0.62 + yOffset} ${50 + headRx * 0.58} ${hc - headRy * 0.4 + yOffset}`}
          fill="none"
          stroke={hairHighlight}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </g>
    );

    if (hairStyle === 'side_balding') {
      return (
        <g fill={hairColor} stroke={OUTLINE} strokeWidth="1.9">
          <path d={`M ${sideL + 1} ${hc - 7} Q ${sideL - 4} ${hc + 2} ${sideL + 3} ${hc + 10} Q ${sideL + 6} ${hc + 2} ${sideL + 5} ${hc - 7} Z`} />
          <path d={`M ${sideR - 1} ${hc - 7} Q ${sideR + 4} ${hc + 2} ${sideR - 3} ${hc + 10} Q ${sideR - 6} ${hc + 2} ${sideR - 5} ${hc - 7} Z`} />
        </g>
      );
    }

    if (hairStyle === 'mohawk') {
      return (
        <g>
          <path d={`M 44 ${topY + 4} L 47 ${topY - 12} L 50 ${topY - 7} L 53 ${topY - 14} L 56 ${topY + 4} Z`} fill={hairColor} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
          <path d={`M 48 ${topY - 1} L 50 ${topY - 8} L 52 ${topY - 3}`} fill="none" stroke={hairHighlight} strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    }

    const crownPath = `M ${sideL} ${hc + 2}
      C ${sideL - 2} ${hc - headRy - 3}, ${50 - 8} ${topY - 3.5}, 50 ${topY - 3}
      C ${50 + 8} ${topY - 3.5}, ${sideR + 2} ${hc - headRy - 3}, ${sideR} ${hc + 2}`;

    switch (hairStyle) {
      case 'spiky':
        return (
          <g>
            <path
              d={`M ${sideL} ${hc + 2}
                L ${sideL - 5} ${hc - 8} L ${sideL + 2} ${hc - 12}
                L ${50 - 15} ${topY - 4} L ${50 - 8} ${topY + 1}
                L 50 ${topY - 10} L ${50 + 6} ${topY + 1}
                L ${50 + 15} ${topY - 6} L ${sideR - 2} ${hc - 11}
                L ${sideR + 5} ${hc - 6} L ${sideR} ${hc + 2}
                L ${sideR - 6} ${hc - 6} L ${50 + 8} ${hc - 1}
                L 50 ${hc - 8} L ${50 - 7} ${hc}
                L ${sideL + 6} ${hc - 6} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {renderHalo(1)}
          </g>
        );
      case 'cover_one_eye':
        return (
          <g>
            <path
              d={`${crownPath}
                L ${sideR - 2} ${hc + 10} L ${50 + 9} ${eyeY - 1} L ${50 + 3} ${eyeY + 7.5}
                L ${50 - 2} ${hc - 4} L ${50 - 10} ${eyeY - 2} L ${sideL + 2} ${hc + 10} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {renderHalo(0)}
          </g>
        );
      case 'emo_bangs':
        return (
          <g>
            <path
              d={`${crownPath}
                L ${sideR - 2} ${hc + 8} L ${50 + 8} ${eyeY + 4} L 50 ${eyeY + 6}
                L ${50 - 9} ${eyeY + 3} L ${sideL + 2} ${hc + 8} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {renderHalo(0)}
          </g>
        );
      case 'hime_cut':
        return (
          <g>
            <path
              d={`${crownPath}
                L ${sideR + 2} ${chinY + 2} L ${sideR - 5.5} ${chinY + 2} L ${sideR - 6.5} ${eyeY - 3}
                L ${50 + 6} ${eyeY - 3.8} L 50 ${eyeY - 4.2} L ${50 - 6} ${eyeY - 3.8}
                L ${sideL + 6.5} ${eyeY - 3} L ${sideL + 5.5} ${chinY + 2} L ${sideL - 2} ${chinY + 2} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {renderHalo(-0.5, 0.8)}
          </g>
        );
      case 'side_swept':
        return (
          <g>
            <path
              d={`${crownPath}
                L ${sideR - 1} ${hc + 6} Q ${50 + 10} ${hc - 1} ${50 + 2} ${eyeY - 3}
                L ${50 - 4} ${hc - 10} Q ${50 - 11} ${hc - 1} ${sideL + 2} ${hc + 7} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {renderHalo(0)}
          </g>
        );
      case 'parted':
        return (
          <g>
            <path
              d={`${crownPath}
                L ${sideR - 2} ${hc + 6} Q ${50 + 12} ${hc - 6} 50 ${hc - 12}
                Q ${50 - 12} ${hc - 6} ${sideL + 2} ${hc + 6} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {renderHalo(0)}
          </g>
        );
      case 'topknot':
      case 'ancient_bun':
        return (
          <g>
            <circle cx="50" cy={topY - 7} r={hairStyle === 'ancient_bun' ? 7.6 : 6.8} fill={hairColor} stroke={OUTLINE} strokeWidth="2" />
            <path
              d={`${crownPath}
                L ${sideR - 2} ${hc + 5} L ${50 + 11} ${hc - 4} L ${50 + 3} ${hc - 2}
                L 50 ${hc - 9} L ${50 - 6} ${hc - 2} L ${50 - 12} ${hc - 4} L ${sideL + 2} ${hc + 5} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <rect x="44" y={topY - 3} width="12" height="3.2" rx="1.4" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.2" />
            {renderHalo(0)}
          </g>
        );
      case 'double_bun':
        return (
          <g>
            <circle cx={50 - 16} cy={topY + 1} r="7" fill={hairColor} stroke={OUTLINE} strokeWidth="2" />
            <circle cx={50 + 16} cy={topY + 1} r="7" fill={hairColor} stroke={OUTLINE} strokeWidth="2" />
            <rect x={50 - 18.5} y={topY + 5} width="5.5" height="2.6" rx="1.2" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1" />
            <rect x={50 + 13} y={topY + 5} width="5.5" height="2.6" rx="1.2" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1" />
            <path
              d={`${crownPath}
                L ${sideR - 3} ${hc + 4} L ${50 + 10} ${hc - 4} L 50 ${hc - 7} L ${50 - 10} ${hc - 4} L ${sideL + 3} ${hc + 4} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {renderHalo(0)}
          </g>
        );
      case 'curly_fluffy':
      case 'messy':
        return (
          <g>
            <path
              d={`M ${sideL - 1} ${hc + 4}
                Q ${sideL - 7} ${hc - 8} ${50 - 18} ${topY + 4}
                Q ${50 - 12} ${topY - 7} ${50 - 2} ${topY - 4}
                Q ${50 + 6} ${topY - 10} ${50 + 16} ${topY}
                Q ${sideR + 6} ${hc - 8} ${sideR + 1} ${hc + 4}
                L ${sideR - 5} ${hc - 4} L ${50 + 9} ${hc} L 50 ${hc - 5}
                L ${50 - 8} ${hc} L ${sideL + 5} ${hc - 4} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {renderHalo(0.5)}
          </g>
        );
      case 'short':
      case 'bob':
      case 'twintails':
      case 'long_straight':
      case 'long_wavy':
      case 'ponytail':
      case 'braid':
      default:
        return (
          <g>
            <path
              d={`${crownPath}
                L ${sideR - 1} ${hc + 7} L ${sideR - 6} ${hc - 2} L ${50 + 9} ${hc - 5}
                L ${50 + 4} ${hc + 1} L 50 ${hc - 7} L ${50 - 6} ${hc}
                L ${50 - 11} ${hc - 5} L ${sideL + 6} ${hc - 2} L ${sideL + 1} ${hc + 7} Z`}
              fill={hairColor}
              stroke={OUTLINE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {(isYoung || hairStyle === 'twintails') && (
              <path
                d={`M 49 ${topY - 2} Q 52 ${topY - 11} 57 ${topY - 7}`}
                fill="none"
                stroke={hairColor}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}
            {renderHalo(0)}
          </g>
        );
    }
  };

  const renderHat = () => {
    if (customHat) {
      return (
        <g transform={`translate(0 ${customHeadDy.toFixed(2)})`}>
          {renderCustomShapes(customHat.shapes, `ht-${customHat.id}`)}
        </g>
      );
    }
    if (hatStyle === 'none') return null;

    const topY = adjustedHeadCy - headRy;
    switch (hatStyle) {
      case 'hairpin_ribbon':
        return (
          <g transform={`translate(${50 + headRx * 0.62}, ${topY + 6}) rotate(18)`}>
            <path d="M 0 0 L -7 -4 L -6 4 Z" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M 0 0 L 7 -4 L 6 4 Z" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="0" cy="0" r="2.2" fill="#fde047" stroke={OUTLINE} strokeWidth="1.2" />
          </g>
        );
      case 'animal_ears':
        return (
          <g>
            <path d={`M ${50 - 19} ${topY + 7} L ${50 - 23} ${topY - 11} L ${50 - 8} ${topY + 1} Z`} fill={hairColor} stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
            <path d={`M ${50 - 17} ${topY + 5} L ${50 - 20} ${topY - 6} L ${50 - 11} ${topY + 1.5} Z`} fill="#fda4af" />
            <path d={`M ${50 + 19} ${topY + 7} L ${50 + 23} ${topY - 11} L ${50 + 8} ${topY + 1} Z`} fill={hairColor} stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
            <path d={`M ${50 + 17} ${topY + 5} L ${50 + 20} ${topY - 6} L ${50 + 11} ${topY + 1.5} Z`} fill="#fda4af" />
          </g>
        );
      case 'straw_hat':
        return (
          <g>
            <ellipse cx="50" cy={topY + 4} rx="31" ry="6.5" fill="#eab308" stroke={OUTLINE} strokeWidth="2" />
            <path d={`M 33 ${topY + 3} Q 50 ${topY - 16} 67 ${topY + 3} Z`} fill="#facc15" stroke={OUTLINE} strokeWidth="2" />
            <rect x="33.5" y={topY - 2} width="33" height="3.8" rx="1" fill="#dc2626" stroke={OUTLINE} strokeWidth="1.1" />
          </g>
        );
      case 'conical_hat':
        return (
          <g>
            <path d={`M 16 ${topY + 8} L 50 ${topY - 16} L 84 ${topY + 8} Q 50 ${topY + 13} 16 ${topY + 8} Z`} fill="#f3d29b" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
            <path d={`M 26 ${topY + 6} L 50 ${topY - 12} L 74 ${topY + 6}`} fill="none" stroke="#b45309" strokeWidth="1" opacity="0.55" />
          </g>
        );
      case 'iron_helm':
      case 'horned_helm':
        return (
          <g>
            {hatStyle === 'horned_helm' && (
              <>
                <path d={`M 30 ${topY + 5} Q 18 ${topY - 10} 26 ${topY - 16} Q 29 ${topY - 6} 35 ${topY + 1} Z`} fill="#fef3c7" stroke={OUTLINE} strokeWidth="1.7" />
                <path d={`M 70 ${topY + 5} Q 82 ${topY - 10} 74 ${topY - 16} Q 71 ${topY - 6} 65 ${topY + 1} Z`} fill="#fef3c7" stroke={OUTLINE} strokeWidth="1.7" />
              </>
            )}
            <path d={`M ${50 - headRx - 1} ${topY + 12} C ${50 - headRx - 1} ${topY - 12}, ${50 + headRx + 1} ${topY - 12}, ${50 + headRx + 1} ${topY + 12} Z`} fill="#94a3b8" stroke={OUTLINE} strokeWidth="2.1" />
            <path d={`M 47 ${topY - 7} L 53 ${topY - 7} L 52 ${topY + 12} L 48 ${topY + 12} Z`} fill="#cbd5e1" stroke={OUTLINE} strokeWidth="1.2" />
            <path d={`M 36 ${topY - 2} Q 42 ${topY - 6} 46 ${topY - 4}`} fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
          </g>
        );
      case 'wizard_hat':
        return (
          <g>
            <ellipse cx="50" cy={topY + 5} rx="30" ry="6.2" fill={outfitColor} stroke={OUTLINE} strokeWidth="2" />
            <path d={`M 32 ${topY + 4} L 54 ${topY - 26} L 68 ${topY + 4} Z`} fill={outfitColor} stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
            <rect x="34" y={topY - 1} width="32" height="4" rx="1" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="54" cy={topY - 24} r="2.6" fill="#fde047" stroke={OUTLINE} strokeWidth="1.1" />
          </g>
        );
      case 'hood':
        return (
          <path d={`M ${50 - headRx - 4} ${adjustedHeadCy + 10} C ${50 - headRx - 5} ${topY - 10}, ${50 + headRx + 5} ${topY - 10}, ${50 + headRx + 4} ${adjustedHeadCy + 10} L ${50 + headRx - 1} ${adjustedHeadCy - 4} Q 50 ${topY + 4} ${50 - headRx + 1} ${adjustedHeadCy - 4} Z`} fill={outfitColor} stroke={OUTLINE} strokeWidth="2.1" strokeLinejoin="round" />
        );
      case 'headband':
        return (
          <g>
            <rect x={50 - headRx - 0.5} y={topY + 8} width={(headRx + 0.5) * 2} height="5" rx="2" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.6" />
            <path d={`M ${50 + headRx - 1} ${topY + 10.5} L ${50 + headRx + 8} ${topY + 14} L ${50 + headRx + 5} ${topY + 18}`} fill="none" stroke={outfitAccentColor} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'merchant_cap':
        return (
          <g>
            <path d={`M 29 ${topY + 7} Q 50 ${topY - 13} 71 ${topY + 7} Z`} fill={outfitColor} stroke={OUTLINE} strokeWidth="2" />
            <rect x="27" y={topY + 4} width="46" height="5" rx="2" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.5" />
          </g>
        );
      case 'small_crown':
        return (
          <path d={`M 37 ${topY + 3} L 35 ${topY - 9} L 44 ${topY - 2} L 50 ${topY - 12} L 56 ${topY - 2} L 65 ${topY - 9} L 63 ${topY + 3} Z`} fill="#fde047" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
        );
      case 'face_wrap':
        return (
          <path d={`M ${50 - headRx + 2} ${mouthY - 4} Q 50 ${mouthY + 1} ${50 + headRx - 2} ${mouthY - 4} L ${50 + headRx - 5} ${chinY + 2} Q 50 ${chinY + 5} ${50 - headRx + 5} ${chinY + 2} Z`} fill={outfitColor} stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round" />
        );
      case 'goggles':
        return (
          <g>
            <line x1={50 - headRx} y1={topY + 9} x2={50 + headRx} y2={topY + 9} stroke="#78350f" strokeWidth="3" />
            <circle cx="42" cy={topY + 9} r="5.5" fill="#38bdf8" stroke="#b45309" strokeWidth="2" />
            <circle cx="58" cy={topY + 9} r="5.5" fill="#38bdf8" stroke="#b45309" strokeWidth="2" />
          </g>
        );
      default:
        return null;
    }
  };

  const heldGradPrefix = `npchi-${uid}`;
  const customHeldGradients = sanitizeIconGradientsList(customHeld?.iconGradients);

  const renderHeldItem = () => {
    if (hideHeldWeapon) return null;
    if (customHeld) {
      if (customHeld.iconViewBoxSize) {
        const vb = customHeld.iconViewBoxSize;
        const targetPx = 42;
        const s = targetPx / vb;
        const hx = rightArmX + 5;
        const hy = armBottomY - 10;
        return (
          <g transform={`translate(${hx.toFixed(2)} ${hy.toFixed(2)}) scale(${s.toFixed(4)}) translate(${(-vb / 2).toFixed(2)} ${(-vb / 2).toFixed(2)})`}>
            {renderCustomShapes(customHeld.shapes, `hi-${customHeld.id}`, heldGradPrefix)}
          </g>
        );
      }
      return (
        <g transform={`translate(${customHandDx.toFixed(2)} ${customHandDy.toFixed(2)})`}>
          {renderCustomShapes(customHeld.shapes, `hi-${customHeld.id}`, heldGradPrefix)}
        </g>
      );
    }

    if (heldItem === 'none') return null;
    const hx = rightArmX + 3;
    const hy = armBottomY - 1;

    switch (heldItem) {
      case 'smith_hammer':
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(18)`}>
            <rect x="-2" y="-22" width="4" height="24" rx="1.5" fill="#92400e" stroke={OUTLINE} strokeWidth="1.5" />
            <rect x="-8" y="-29" width="16" height="9" rx="2" fill="#94a3b8" stroke={OUTLINE} strokeWidth="1.7" />
          </g>
        );
      case 'pickaxe':
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(16)`}>
            <rect x="-1.8" y="-22" width="3.6" height="24" rx="1.4" fill="#92400e" stroke={OUTLINE} strokeWidth="1.5" />
            <path d="M -11 -20 Q 0 -28 11 -20 L 8 -18 Q 0 -23 -8 -18 Z" fill="#94a3b8" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        );
      case 'shovel':
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(14)`}>
            <rect x="-1.6" y="-22" width="3.2" height="25" rx="1.4" fill="#78350f" stroke={OUTLINE} strokeWidth="1.4" />
            <path d="M -5 -28 L 5 -28 L 4 -19 Q 0 -16 -4 -19 Z" fill="#cbd5e1" stroke={OUTLINE} strokeWidth="1.6" />
          </g>
        );
      case 'angel_sword': {
        const goldGradId = `${heldGradPrefix}-angel-gold`;
        const goldDarkGradId = `${heldGradPrefix}-angel-gold-dark`;
        const blueCoreGradId = `${heldGradPrefix}-angel-blue`;
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(22)`}>
            {/* Subtle shimmering golden-blue aura hugging the greatsword */}
            <ellipse cx="0" cy="-54" rx="19" ry="62" fill="#38bdf8" opacity="0.2" />
            <ellipse cx="0" cy="-54" rx="13.5" ry="56" fill="#fde047" opacity="0.26" />
            {/* Wrapped grip & glowing gold-cyan pommel */}
            <rect x="-2.8" y="-3" width="5.6" height="13" rx="1.6" fill="#78350f" stroke="#451a03" strokeWidth="1.4" />
            <line x1="-2.5" y1="1.5" x2="2.5" y2="1.5" stroke="#fde047" strokeWidth="1.2" />
            <line x1="-2.5" y1="5.5" x2="2.5" y2="5.5" stroke="#fde047" strokeWidth="1.2" />
            <path d="M 0 16 L 4.6 10.5 L 0 6.5 L -4.6 10.5 Z" fill={`url(#${goldGradId})`} stroke="#451a03" strokeWidth="1.3" />
            <circle cx="0" cy="11" r="1.7" fill="#38bdf8" />
            {/* 2x Broad Radiant Metallic Gold Greatsword Blade (split bevel for metallic shine) */}
            <path
              d="M -8.6 -10 L -7.4 -84 L 0 -106 L 7.4 -84 L 8.6 -10 Z"
              fill={`url(#${goldGradId})`}
              stroke="#451a03"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M 0 -10 L 0 -105 L 7.1 -84 L 8.2 -10 Z"
              fill={`url(#${goldDarkGradId})`}
              opacity="0.7"
            />
            {/* Glowing blue energy core + bright inner plasma vein */}
            <line x1="0" y1="-15" x2="0" y2="-91" stroke="#38bdf8" strokeWidth="6.2" strokeLinecap="round" opacity="0.48" />
            <line x1="0" y1="-15" x2="0" y2="-92" stroke={`url(#${blueCoreGradId})`} strokeWidth="3.4" strokeLinecap="round" />
            <line x1="0" y1="-16" x2="0" y2="-96" stroke="#ffffff" strokeWidth="1.35" strokeLinecap="round" />
            {/* Ornate metallic gold winged crossguard */}
            <path
              d="M 0 -13.5 L -18.5 -19 L -14.5 -9 L -8.2 -5 L 0 -4.2 L 8.2 -5 L 14.5 -9 L 18.5 -19 Z"
              fill={`url(#${goldGradId})`}
              stroke="#451a03"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Radiant crossguard accents & blue energy gem */}
            <circle cx="-15.5" cy="-15.5" r="2.2" fill="#e0f2fe" />
            <circle cx="15.5" cy="-15.5" r="2.2" fill="#e0f2fe" />
            <path d="M 0 -16 L 3.8 -10.5 L 0 -5 L -3.8 -10.5 Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.9" />
            {/* Subtle twinkling edge glints */}
            <path d="M -10 -46 L -8.5 -46 M -9.25 -47.5 L -9.25 -44.5" stroke="#fef08a" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M 8.5 -72 L 10 -72 M 9.25 -73.5 L 9.25 -70.5" stroke="#e0f2fe" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        );
      }
      case 'short_sword':
      case 'long_sword': {
        const len = heldItem === 'long_sword' ? 32 : 22;
        return (
          <g transform={`translate(${hx}, ${hy}) rotate(22)`}>
            <rect x="-1.6" y="-3" width="3.2" height="8" rx="1" fill="#78350f" stroke={OUTLINE} strokeWidth="1.3" />
            <rect x="-5.5" y="-5.5" width="11" height="3" rx="1" fill="#f59e0b" stroke={OUTLINE} strokeWidth="1.3" />
            <path d={`M -2.6 -5.5 L -2.6 ${-5.5 - len} L 0 ${-11 - len} L 2.6 ${-5.5 - len} L 2.6 -5.5 Z`} fill="#e2e8f0" stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="0" y1="-7" x2="0" y2={-6 - len} stroke="#ffffff" strokeWidth="1.1" opacity="0.8" />
          </g>
        );
      }
      case 'iron_shield':
        return (
          <g transform={`translate(${hx + 2}, ${hy - 4})`}>
            <path d="M -8 -10 L 8 -10 L 8 2 Q 0 11 -8 2 Z" fill="#94a3b8" stroke={OUTLINE} strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M -5 -7 L 5 -7 L 5 1 Q 0 7 -5 1 Z" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.1" />
          </g>
        );
      case 'magic_staff':
        return (
          <g transform={`translate(${hx + 1}, ${hy + 1}) rotate(10)`}>
            <line x1="0" y1="6" x2="0" y2="-32" stroke="#78350f" strokeWidth="3.8" strokeLinecap="round" />
            <circle cx="0" cy="-35" r="5.5" fill={eyeBase} stroke={OUTLINE} strokeWidth="1.6" />
            <circle cx="-1.6" cy="-36.8" r="1.6" fill="#ffffff" />
          </g>
        );
      case 'spellbook':
        return (
          <g transform={`translate(${hx + 2}, ${hy - 4}) rotate(-8)`}>
            <rect x="-7" y="-8" width="14" height="16" rx="2" fill={outfitAccentColor} stroke={OUTLINE} strokeWidth="1.6" />
            <rect x="-4" y="-5" width="8" height="10" rx="1" fill="#fde047" stroke={OUTLINE} strokeWidth="1" />
          </g>
        );
      case 'gold_pouch':
        return (
          <g transform={`translate(${hx + 1}, ${hy - 1})`}>
            <circle cx="0" cy="4" r="6" fill="#f59e0b" stroke={OUTLINE} strokeWidth="1.6" />
            <path d="M -3 -1 L 0 -5 L 3 -1 Z" fill="#d97706" stroke={OUTLINE} strokeWidth="1.2" />
            <circle cx="-2" cy="2.5" r="1.2" fill="#fef08a" />
          </g>
        );
      case 'lantern':
        return (
          <g transform={`translate(${hx + 2}, ${hy - 2})`}>
            <path d="M -3 -2 Q 0 -7 3 -2" fill="none" stroke={OUTLINE} strokeWidth="1.5" />
            <rect x="-5" y="-1" width="10" height="12" rx="2" fill="#fef08a" stroke={OUTLINE} strokeWidth="1.6" />
            <ellipse cx="0" cy="5" rx="3" ry="3.8" fill="#fb923c" />
            <rect x="-6" y="-2.5" width="12" height="2.6" rx="1" fill="#334155" stroke={OUTLINE} strokeWidth="1" />
            <rect x="-6" y="10" width="12" height="2.4" rx="1" fill="#334155" stroke={OUTLINE} strokeWidth="1" />
          </g>
        );
      case 'potion_flask':
        return (
          <g transform={`translate(${hx + 2}, ${hy - 1})`}>
            <circle cx="0" cy="4" r="5.6" fill="#38bdf8" stroke={OUTLINE} strokeWidth="1.6" />
            <rect x="-2.2" y="-5" width="4.4" height="5" rx="1" fill="#e2e8f0" stroke={OUTLINE} strokeWidth="1.3" />
            <circle cx="-1.8" cy="2.4" r="1.4" fill="#ffffff" opacity="0.8" />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <svg
      viewBox="0 0 100 128"
      overflow="visible"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={npcName ? `Nhân vật Chibi ${npcName}` : 'Nhân vật NPC Anime Chibi 2D'}
    >
      <defs>
        <clipPath id={headClipId}>
          <path d={facePathD} />
        </clipPath>
        <linearGradient id={`${heldGradPrefix}-angel-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="35%" stopColor="#fde047" />
          <stop offset="75%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={`${heldGradPrefix}-angel-gold-dark`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${heldGradPrefix}-angel-blue`} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="50%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </linearGradient>
        {customHeldGradients.map((g) => {
          const gid = `${heldGradPrefix}-${g.id}`;
          const stopEls = g.stops.map((st, idx) => (
            <stop
              key={`${gid}-s-${idx}`}
              offset={`${st.offset}%`}
              stopColor={st.color}
              stopOpacity={st.opacity}
            />
          ));
          if (g.type === 'radial') {
            return (
              <radialGradient
                key={gid}
                id={gid}
                cx={`${g.cx ?? 50}%`}
                cy={`${g.cy ?? 50}%`}
                r={`${g.r ?? 50}%`}
              >
                {stopEls}
              </radialGradient>
            );
          }
          return (
            <linearGradient
              key={gid}
              id={gid}
              x1={`${g.x1 ?? 0}%`}
              y1={`${g.y1 ?? 100}%`}
              x2={`${g.x2 ?? 100}%`}
              y2={`${g.y2 ?? 0}%`}
            >
              {stopEls}
            </linearGradient>
          );
        })}
      </defs>

      {/* Soft grounded shadow */}
      <ellipse
        cx="50"
        cy={groundY}
        rx={Math.max(15, bodyGeom.hipW + 5) * widthScale}
        ry="5.2"
        fill="#0b1020"
        opacity="0.45"
      />

      {/* Scale around ground anchor (50, 116) */}
      <g
        transform={`translate(50 ${groundY}) scale(${widthScale.toFixed(3)} ${heightScale.toFixed(
          3
        )}) translate(-50 ${-groundY})`}
      >
        {renderLegs()}

        {/* Upper body bobbing group: dips naturally on footsteps */}
        <g transform={torsoBobY !== 0 ? `translate(0 ${torsoBobY.toFixed(2)})` : undefined}>
          {renderBackCapeOrHair()}
          {renderTorsoAndOutfit()}
          {renderArms()}
          {renderHeldItem()}

          {/* Cute rounded Chibi ears */}
          <circle
            cx={50 - headRx + 0.5}
            cy={adjustedHeadCy + 3}
            r={isFemale ? 3.9 : 4.2}
            fill={skinColor}
            stroke={OUTLINE}
            strokeWidth="1.9"
          />
          <circle cx={50 - headRx + 0.5} cy={adjustedHeadCy + 3.2} r={1.8} fill={skinShade} opacity="0.55" />
          <circle
            cx={50 + headRx - 0.5}
            cy={adjustedHeadCy + 3}
            r={isFemale ? 3.9 : 4.2}
            fill={skinColor}
            stroke={OUTLINE}
            strokeWidth="1.9"
          />
          <circle cx={50 + headRx - 0.5} cy={adjustedHeadCy + 3.2} r={1.8} fill={skinShade} opacity="0.55" />

          {/* Anime Chibi Head with clipped cel-shading */}
          <path d={facePathD} fill={skinColor} />
          <g clipPath={`url(#${headClipId})`}>
            <ellipse cx="50" cy={adjustedHeadCy - headRy * 0.72} rx={headRx * 1.1} ry={headRy * 0.45} fill={skinShade} opacity="0.42" />
            <ellipse cx={50 - headRx * 0.85} cy={adjustedHeadCy + headRy * 0.35} rx={headRx * 0.4} ry={headRy * 0.6} fill={skinShade} opacity="0.22" />
            <ellipse cx={50 + headRx * 0.35} cy={adjustedHeadCy - headRy * 0.1} rx={headRx * 0.35} ry={headRy * 0.25} fill={skinLight} opacity="0.24" />
          </g>
          <path
            d={facePathD}
            fill="none"
            stroke={OUTLINE}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />

          {renderFace()}
          {renderBeard()}
          {renderFrontHair()}
          {renderHat()}
        </g>
      </g>
    </svg>
  );
}

export default NpcAvatarSvg;