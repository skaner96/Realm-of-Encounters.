import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import NpcAvatarSvg, {
  type CustomNpcPart,
  type CustomPartCategory,
  type CustomSvgShape,
  type IconGradientDef,
  type NpcAppearance,
  resolveFaceTraits,
  sanitizeCustomPartsList,
  sanitizeNpcAppearance,
} from '../components/NpcAvatarSvg.tsx';
import type {
  CharacterAppearance,
  CharacterGender,
  EquipmentItem,
  EquipSlotKey,
  NpcAccessoryId,
  NpcBeardStyleId,
  NpcBodyBuildId,
  NpcCustomAppearance,
  NpcFaceStyleId,
  NpcHairStyleId,
  NpcHatStyleId,
  NpcHeldItemId,
  OutfitStyleId,
  WorldNpc,
} from './types.ts';

const OUTLINE = '#1b1929';
const PATH2D_CACHE = new Map<string, Path2D>();

function getCachedPath2D(d: string): Path2D | null {
  if (typeof Path2D === 'undefined' || !d) return null;
  let path = PATH2D_CACHE.get(d);
  if (!path) {
    try {
      path = new Path2D(d);
      if (PATH2D_CACHE.size > 512) {
        const firstKey = PATH2D_CACHE.keys().next().value;
        if (firstKey !== undefined) PATH2D_CACHE.delete(firstKey);
      }
      PATH2D_CACHE.set(d, path);
    } catch {
      return null;
    }
  }
  return path;
}

function hasPart(
  customParts: CustomNpcPart[] | undefined,
  category: CustomPartCategory,
  id: string
): CustomNpcPart | undefined {
  if (!customParts || !id.startsWith('custom_')) return undefined;
  return customParts.find((p) => p.category === category && p.id === id);
}

/**
 * Converts a full Anime Chibi 2D `NpcAppearance` (from Map Maker / NpcAvatarSvg)
 * into the canvas rig's `NpcCustomAppearance` so in-world sprites stay synchronized
 * with the dialogue card portrait.
 */
export function npcAppearanceToLegacyCustomAppearance(
  app: NpcAppearance,
  customParts?: CustomNpcPart[]
): NpcCustomAppearance {
  const gender: CharacterGender = app.genderAge === 'female' ? 'female' : 'male';
  const hasCustomHair = Boolean(hasPart(customParts, 'hairStyle', app.hairStyle));
  const hasCustomBeard = Boolean(hasPart(customParts, 'beardStyle', app.beardStyle));
  const hasCustomHat = Boolean(hasPart(customParts, 'hatStyle', app.hatStyle));
  const hasCustomHeld = Boolean(hasPart(customParts, 'heldItem', app.heldItem));

  let bodyBuild: NpcBodyBuildId = 'normal';
  if (app.bodyShape === 'potbelly') bodyBuild = 'belly';
  else if (app.bodyShape === 'heavy') bodyBuild = 'fat';
  else if (app.bodyShape === 'muscular') bodyBuild = 'athletic';
  else if (app.bodyShape === 'slim') bodyBuild = 'slim';
  else if (app.genderAge === 'young') bodyBuild = 'child';
  else if (app.genderAge === 'elder') bodyBuild = 'elder';

  if (app.genderAge === 'young' && app.bodyShape === 'balanced') bodyBuild = 'child';
  if (app.genderAge === 'elder' && app.bodyShape === 'balanced') bodyBuild = 'elder';

  let bald = false;
  let hairStyle: NpcHairStyleId = 'classic';
  if (hasCustomHair || app.hairStyle === 'bald') {
    bald = true;
  } else if (app.hairStyle === 'side_balding') {
    hairStyle = 'side_balding';
  } else if (app.hairStyle === 'spiky' || app.hairStyle === 'mohawk') {
    hairStyle = 'spiky';
  } else if (
    app.hairStyle === 'ponytail' ||
    app.hairStyle === 'twintails' ||
    app.hairStyle === 'braid'
  ) {
    hairStyle = 'ponytail';
  } else if (
    app.hairStyle === 'long_straight' ||
    app.hairStyle === 'long_wavy' ||
    app.hairStyle === 'hime_cut' ||
    app.hairStyle === 'bob' ||
    app.hairStyle === 'cover_one_eye' ||
    app.hairStyle === 'emo_bangs'
  ) {
    hairStyle = 'long';
  } else if (
    app.hairStyle === 'topknot' ||
    app.hairStyle === 'ancient_bun' ||
    app.hairStyle === 'double_bun'
  ) {
    hairStyle = 'bun';
  }

  let beardStyle: NpcBeardStyleId = 'none';
  if (!hasCustomBeard) {
    if (app.beardStyle === 'long_elder') beardStyle = 'long_elder';
    else if (
      app.beardStyle === 'thin_mustache' ||
      app.beardStyle === 'thick_mustache' ||
      app.beardStyle === 'curl_mustache'
    ) {
      beardStyle = 'mustache';
    } else if (app.beardStyle === 'goatee' || app.beardStyle === 'pointed_chin') {
      beardStyle = 'goatee';
    } else if (app.beardStyle !== 'none') {
      beardStyle = 'full';
    }
  }

  let faceStyle: NpcFaceStyleId = 'calm';
  if (app.faceStyle === 'wrinkles' || app.genderAge === 'elder') {
    faceStyle = 'wrinkles';
  } else if (
    app.faceStyle === 'fierce' ||
    app.faceStyle === 'grumpy' ||
    app.faceStyle === 'sharp_upturned'
  ) {
    faceStyle = 'fierce';
  } else if (app.faceStyle === 'stoic') {
    faceStyle = 'sharp';
  } else if (app.faceStyle === 'magic_glow' || app.faceStyle === 'glowing_eyes') {
    faceStyle = 'mystic';
  }

  let outfitStyle: OutfitStyleId = 'novice';
  if (
    app.outfitStyle === 'merchant_noble' ||
    app.outfitStyle === 'royal_cape' ||
    app.outfitStyle === 'town_dress'
  ) {
    outfitStyle = 'noble';
  } else if (
    app.outfitStyle === 'guard_armor' ||
    app.outfitStyle === 'knight_plate' ||
    app.outfitStyle === 'samurai_armor' ||
    app.outfitStyle === 'wanderer_martial'
  ) {
    outfitStyle = 'ronin';
  } else if (
    app.outfitStyle === 'blacksmith_apron' ||
    app.outfitStyle === 'hunter_leather' ||
    app.outfitStyle === 'alchemist_coat'
  ) {
    outfitStyle = 'hunter';
  } else if (
    app.outfitStyle === 'mage_robe' ||
    app.outfitStyle === 'cleric_robe' ||
    app.outfitStyle === 'shadow_cloak' ||
    app.outfitStyle === 'gravekeeper_coat' ||
    app.outfitStyle === 'tattered'
  ) {
    outfitStyle = 'wanderer';
  }

  let hatStyle: NpcHatStyleId = 'none';
  if (!hasCustomHat) {
    if (app.hatStyle === 'conical_hat' || app.hatStyle === 'straw_hat') hatStyle = 'conical_hat';
    else if (app.hatStyle === 'merchant_cap' || app.hatStyle === 'wizard_hat') hatStyle = 'merchant_cap';
    else if (app.hatStyle === 'small_crown') hatStyle = 'crown';
    else if (app.hatStyle === 'headband') hatStyle = 'headband';
    else if (app.hatStyle === 'hairpin_ribbon') hatStyle = 'ribbon';
    else if (app.hatStyle !== 'none') hatStyle = 'hat';
  }

  let heldItem: NpcHeldItemId = 'none';
  if (!hasCustomHeld) {
    if (app.heldItem === 'smith_hammer') heldItem = 'hammer';
    else if (app.heldItem === 'pickaxe' || app.heldItem === 'shovel') heldItem = 'hoe';
    else if (app.heldItem === 'short_sword' || app.heldItem === 'long_sword') heldItem = 'sword';
    else if (app.heldItem === 'magic_staff') heldItem = 'staff';
    else if (app.heldItem === 'spellbook') heldItem = 'book';
    else if (app.heldItem === 'lantern') heldItem = 'lantern';
  }

  const accessories: NpcAccessoryId[] = [];
  const { faceAccessory } = resolveFaceTraits(app);
  if (
    faceAccessory === 'round_glasses' ||
    faceAccessory === 'square_glasses' ||
    faceAccessory === 'monocle'
  ) {
    accessories.push('glasses');
  }
  if (app.outfitStyle === 'blacksmith_apron' || app.outfitStyle === 'alchemist_coat') {
    accessories.push('apron');
  }
  if (app.outfitStyle === 'royal_cape' || app.outfitStyle === 'shadow_cloak') {
    accessories.push('cape');
  }
  if (hatStyle === 'conical_hat') accessories.push('conical_hat');
  else if (hatStyle === 'crown') accessories.push('crown');
  else if (hatStyle === 'headband') accessories.push('headband');
  else if (hatStyle === 'ribbon') accessories.push('ribbon');
  else if (hatStyle === 'hat') accessories.push('hat');

  const scale = Math.max(0.65, Math.min(1.5, Number((app.heightPercent / 100).toFixed(2))));

  return {
    gender,
    genderAge: app.genderAge,
    hairStyle,
    hairColor: app.hairColor,
    bald,
    beardStyle,
    faceStyle,
    outfitStyle,
    outfitColor: app.outfitColor,
    accentColor: app.outfitAccentColor,
    skinColor: app.skinColor,
    bodyBuild,
    hatStyle,
    heldItem,
    ...(accessories.length > 0 ? { accessory: accessories[0], accessories } : {}),
    heightPercent: app.heightPercent,
    scale,
  };
}

/**
 * Resolves a full `NpcAppearance` + `CustomNpcPart[]` for ANY world NPC
 * (custom Map Maker JSON NPCs and built-in Citadel/Smithy/Graveyard NPCs alike).
 */
export function worldNpcToSvgAppearance(npc: WorldNpc): {
  appearance: NpcAppearance;
  customParts?: CustomNpcPart[];
} {
  if (npc.svgAppearance) {
    return {
      appearance: npc.svgAppearance,
      customParts: npc.customParts,
    };
  }

  if (npc.customAppearance) {
    const raw = npc.customAppearance;
    const genderAge =
      raw.genderAge === 'female' ||
      raw.genderAge === 'male' ||
      raw.genderAge === 'elder' ||
      raw.genderAge === 'young'
        ? raw.genderAge
        : raw.bodyBuild === 'child'
          ? 'young'
          : raw.bodyBuild === 'elder'
            ? 'elder'
            : (npc.customGender ?? raw.gender) === 'female'
              ? 'female'
              : 'male';

    const bodyShape =
      raw.bodyBuild === 'slim'
        ? 'slim'
        : raw.bodyBuild === 'athletic'
          ? 'muscular'
          : raw.bodyBuild === 'belly' || raw.bodyBuild === 'chubby'
            ? 'potbelly'
            : raw.bodyBuild === 'fat'
              ? 'heavy'
              : 'balanced';

    const hairMap: Record<string, string> = {
      classic: 'short',
      spiky: 'spiky',
      ponytail: 'ponytail',
      long: 'long_straight',
      bun: 'ancient_bun',
      side_balding: 'side_balding',
    };
    const beardMap: Record<string, string> = {
      none: 'none',
      mustache: 'thick_mustache',
      goatee: 'goatee',
      full: 'full_beard',
      long_elder: 'long_elder',
    };
    const faceMap: Record<string, string> = {
      resolute: 'stoic',
      calm: 'bright_gentle',
      sharp: 'sharp_upturned',
      mystic: 'magic_glow',
      fierce: 'fierce',
      wrinkles: 'wrinkles',
    };
    const outfitMap: Record<string, string> = {
      novice: 'peasant',
      wanderer: 'mage_robe',
      ronin: 'wanderer_martial',
      hunter: 'hunter_leather',
      noble: 'merchant_noble',
    };
    const hatMap: Record<string, string> = {
      none: 'none',
      merchant_cap: 'merchant_cap',
      hat: 'straw_hat',
      conical_hat: 'conical_hat',
      crown: 'small_crown',
      headband: 'headband',
      ribbon: 'hairpin_ribbon',
    };
    const heldMap: Record<string, string> = {
      none: 'none',
      lantern: 'lantern',
      staff: 'magic_staff',
      cane: 'magic_staff',
      book: 'spellbook',
      scroll: 'spellbook',
      hoe: 'pickaxe',
      hammer: 'smith_hammer',
      sword: 'short_sword',
    };

    const accList = new Set<string>([
      ...(raw.accessories ?? []),
      ...(raw.accessory ? [raw.accessory] : []),
    ]);

    const appearance = sanitizeNpcAppearance(
      {
        genderAge,
        bodyShape,
        heightPercent:
          typeof raw.heightPercent === 'number'
            ? raw.heightPercent
            : Math.round((npc.scale ?? 1) * 100),
        skinColor: raw.skinColor ?? '#fde2cf',
        hairStyle: raw.bald ? 'bald' : hairMap[raw.hairStyle ?? 'classic'] ?? 'short',
        hairColor: raw.hairColor ?? '#3b261a',
        beardStyle: beardMap[raw.beardStyle ?? 'none'] ?? 'none',
        faceStyle: faceMap[raw.faceStyle ?? 'calm'] ?? 'bright_gentle',
        faceAccessory: accList.has('glasses') ? 'round_glasses' : 'none',
        outfitStyle: accList.has('apron')
          ? 'blacksmith_apron'
          : outfitMap[raw.outfitStyle ?? 'novice'] ?? 'peasant',
        outfitColor: raw.outfitColor ?? npc.primaryColor ?? '#475569',
        outfitAccentColor: raw.accentColor ?? npc.accentColor ?? '#d97706',
        hatStyle: hatMap[raw.hatStyle ?? 'none'] ?? 'none',
        heldItem: heldMap[raw.heldItem ?? 'none'] ?? 'none',
      },
      npc.customParts
    );

    return { appearance, customParts: npc.customParts };
  }

  const n = npc.name || '';

  if (n.includes('Bà Lão Tâm') || (npc.archetype === 'elder' && npc.id % 2 === 1)) {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'elder',
        bodyShape: 'slim',
        heightPercent: 94,
        skinColor: '#f2dfd0',
        hairStyle: 'ancient_bun',
        hairColor: '#e2e8f0',
        beardStyle: 'none',
        faceStyle: 'wrinkles',
        faceShape: 'oval',
        mouthStyle: 'soft_smile',
        outfitStyle: 'town_dress',
        outfitColor: npc.primaryColor || '#7f1d1d',
        outfitAccentColor: npc.accentColor || '#fca5a5',
        hatStyle: 'none',
        heldItem: 'lantern',
      }),
    };
  }

  if (n.includes('Cụ Trương') || npc.archetype === 'elder') {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'elder',
        bodyShape: 'balanced',
        heightPercent: 96,
        skinColor: '#edd7c4',
        hairStyle: 'side_balding',
        hairColor: '#e5e7eb',
        beardStyle: 'long_elder',
        faceStyle: 'wrinkles',
        faceShape: 'round',
        mouthStyle: 'soft_smile',
        faceAccessory: 'round_glasses',
        outfitStyle: 'merchant_noble',
        outfitColor: npc.primaryColor || '#334155',
        outfitAccentColor: npc.accentColor || '#e2e8f0',
        hatStyle: 'none',
        heldItem: 'magic_staff',
      }),
    };
  }

  if (n.includes('Bé Bo')) {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'young',
        bodyShape: 'balanced',
        heightPercent: 80,
        skinColor: '#fde4d2',
        hairStyle: 'spiky',
        hairColor: '#4a2e1b',
        beardStyle: 'none',
        faceStyle: 'happy_smile',
        faceShape: 'small_child',
        mouthStyle: 'big_smile',
        outfitStyle: 'peasant',
        outfitColor: npc.primaryColor || '#0284c7',
        outfitAccentColor: npc.accentColor || '#fef08a',
        hatStyle: 'headband',
        heldItem: 'none',
      }),
    };
  }

  if (n.includes('Bé An') || npc.archetype === 'child') {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'young',
        bodyShape: 'slim',
        heightPercent: 78,
        skinColor: '#fde4d2',
        hairStyle: 'twintails',
        hairColor: '#5c3317',
        beardStyle: 'none',
        faceStyle: 'bright_gentle',
        faceShape: 'small_child',
        mouthStyle: 'big_smile',
        faceAccessory: 'freckles_blush',
        outfitStyle: 'town_dress',
        outfitColor: npc.primaryColor || '#f59e0b',
        outfitAccentColor: npc.accentColor || '#fed7aa',
        hatStyle: 'hairpin_ribbon',
        heldItem: 'none',
      }),
    };
  }

  if (n.includes('Bác Sơn Mộc')) {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'male',
        bodyShape: 'muscular',
        heightPercent: 105,
        skinColor: '#dfa980',
        hairStyle: 'short',
        hairColor: '#292524',
        beardStyle: 'thick_mustache',
        faceStyle: 'kind',
        faceShape: 'angular',
        outfitStyle: 'blacksmith_apron',
        outfitColor: npc.primaryColor || '#78350f',
        outfitAccentColor: npc.accentColor || '#fde68a',
        hatStyle: 'headband',
        heldItem: 'smith_hammer',
      }),
    };
  }

  if (n.includes('Chị Mai Hoa') || npc.archetype === 'woman') {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'female',
        bodyShape: 'slim',
        heightPercent: 98,
        skinColor: '#fce4d6',
        hairStyle: 'long_straight',
        hairColor: '#3b1d0c',
        beardStyle: 'none',
        faceStyle: 'bright_gentle',
        faceShape: 'oval',
        mouthStyle: 'soft_smile',
        outfitStyle: 'town_dress',
        outfitColor: npc.primaryColor || '#db2777',
        outfitAccentColor: npc.accentColor || '#fbcfe8',
        hatStyle: 'hairpin_ribbon',
        heldItem: 'none',
      }),
    };
  }

  if (n.includes('Thầy Đồ Triết') || npc.archetype === 'thin') {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'male',
        bodyShape: 'slim',
        heightPercent: 103,
        skinColor: '#f5dcc8',
        hairStyle: 'parted',
        hairColor: '#1e1b4b',
        beardStyle: 'goatee',
        faceStyle: 'stoic',
        faceShape: 'sharp_cool',
        faceAccessory: 'round_glasses',
        outfitStyle: 'merchant_noble',
        outfitColor: npc.primaryColor || '#312e81',
        outfitAccentColor: npc.accentColor || '#a5b4fc',
        hatStyle: 'none',
        heldItem: 'spellbook',
      }),
    };
  }

  if (n.includes('Đầu Bếp Bảo') || npc.archetype === 'fat') {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'male',
        bodyShape: 'heavy',
        heightPercent: 108,
        skinColor: '#f3cfb2',
        hairStyle: 'short',
        hairColor: '#44403c',
        beardStyle: 'curl_mustache',
        faceStyle: 'happy_smile',
        faceShape: 'round',
        mouthStyle: 'big_smile',
        outfitStyle: 'blacksmith_apron',
        outfitColor: npc.primaryColor || '#c2410c',
        outfitAccentColor: npc.accentColor || '#fef08a',
        hatStyle: 'merchant_cap',
        heldItem: 'none',
      }),
    };
  }

  if (npc.kind === 'gate_guard') {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'male',
        bodyShape: 'muscular',
        heightPercent: 108,
        skinColor: '#f3cfb6',
        hairStyle: 'short',
        hairColor: '#27272a',
        beardStyle: 'none',
        faceStyle: 'stoic',
        faceShape: 'angular',
        outfitStyle: 'knight_plate',
        outfitColor: '#475569',
        outfitAccentColor: '#dc2626',
        hatStyle: 'iron_helm',
        heldItem: 'long_sword',
      }),
    };
  }

  if (npc.kind === 'patrol_soldier') {
    const isSpearman = npc.id % 2 === 1;
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'male',
        bodyShape: 'muscular',
        heightPercent: 105,
        skinColor: '#f5d2bc',
        hairStyle: npc.id % 2 === 0 ? 'spiky' : 'short',
        hairColor: npc.id === 955 ? '#1e293b' : '#3b2b20',
        beardStyle: npc.id === 952 ? 'thick_mustache' : 'none',
        faceStyle: 'stoic',
        faceShape: 'angular',
        outfitStyle: 'guard_armor',
        outfitColor: npc.primaryColor || '#475569',
        outfitAccentColor: npc.accentColor || '#ef4444',
        hatStyle: 'iron_helm',
        heldItem: isSpearman ? 'iron_shield' : 'short_sword',
      }),
    };
  }

  if (npc.kind === 'farm_gatekeeper' || npc.archetype === 'farmer') {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'male',
        bodyShape: 'muscular',
        heightPercent: 106,
        skinColor: '#c98e63',
        hairStyle: 'short',
        hairColor: '#1f1610',
        beardStyle: 'thick_mustache',
        faceStyle: 'stoic',
        faceShape: 'angular',
        outfitStyle: 'peasant',
        outfitColor: npc.primaryColor || '#e7dcc8',
        outfitAccentColor: npc.accentColor || '#4a5d42',
        hatStyle: 'conical_hat',
        heldItem: 'pickaxe',
      }),
    };
  }

  if (npc.kind === 'smithy_gatekeeper') {
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'male',
        bodyShape: 'muscular',
        heightPercent: 112,
        skinColor: '#d09468',
        hairStyle: 'spiky',
        hairColor: '#292524',
        beardStyle: 'blacksmith_wide',
        faceStyle: 'fierce',
        faceShape: 'angular',
        outfitStyle: 'blacksmith_apron',
        outfitColor: npc.primaryColor || '#7c2d12',
        outfitAccentColor: npc.accentColor || '#f59e0b',
        hatStyle: 'headband',
        heldItem: 'smith_hammer',
      }),
    };
  }

  if (npc.kind === 'smithy_worker' || npc.archetype === 'miner') {
    const isLeader = n.includes('Đội Trưởng');
    const isSmith = n.includes('Thợ Rèn') || n.includes('Thợ Đúc');
    return {
      appearance: sanitizeNpcAppearance({
        genderAge: 'male',
        bodyShape: isLeader ? 'muscular' : 'balanced',
        heightPercent: isLeader ? 108 : 100,
        skinColor: '#dba57f',
        hairStyle: isLeader ? 'spiky' : npc.id % 2 === 0 ? 'short' : 'ponytail',
        hairColor: isLeader ? '#1c1917' : '#3a2b22',
        beardStyle: isLeader ? 'full_beard' : npc.id % 3 === 0 ? 'thin_mustache' : 'none',
        faceStyle: isLeader ? 'fierce' : 'stoic',
        outfitStyle: isSmith ? 'blacksmith_apron' : 'hunter_leather',
        outfitColor: npc.primaryColor || '#57534e',
        outfitAccentColor: npc.accentColor || '#f59e0b',
        hatStyle: isLeader ? 'small_crown' : npc.id % 2 === 1 ? 'goggles' : 'headband',
        heldItem: isSmith ? 'smith_hammer' : 'pickaxe',
      }),
    };
  }

  return {
    appearance: sanitizeNpcAppearance({
      genderAge: 'male',
      bodyShape: 'balanced',
      heightPercent: 100,
      skinColor: '#f2d4be',
      hairStyle: 'short',
      hairColor: '#33261d',
      beardStyle: 'none',
      faceStyle: 'bright_gentle',
      outfitStyle: 'wanderer_martial',
      outfitColor: npc.primaryColor || '#38bdf8',
      outfitAccentColor: npc.accentColor || '#e2e8f0',
      hatStyle: 'none',
      heldItem: 'none',
    }),
  };
}

function buildCanvasGradient(
  ctx: CanvasRenderingContext2D,
  grad: IconGradientDef,
  refSize: number
): CanvasGradient {
  const g =
    grad.type === 'radial'
      ? ctx.createRadialGradient(
          ((grad.cx ?? 50) / 100) * refSize,
          ((grad.cy ?? 50) / 100) * refSize,
          0,
          ((grad.cx ?? 50) / 100) * refSize,
          ((grad.cy ?? 50) / 100) * refSize,
          Math.max(1, ((grad.r ?? 50) / 100) * refSize)
        )
      : ctx.createLinearGradient(
          ((grad.x1 ?? 0) / 100) * refSize,
          ((grad.y1 ?? 100) / 100) * refSize,
          ((grad.x2 ?? 100) / 100) * refSize,
          ((grad.y2 ?? 0) / 100) * refSize
        );
  for (const st of grad.stops) {
    const pos = Math.max(0, Math.min(1, st.offset / 100));
    if (st.opacity !== undefined && st.opacity < 1 && /^#[0-9a-fA-F]{6}$/.test(st.color)) {
      const r = parseInt(st.color.slice(1, 3), 16);
      const gr = parseInt(st.color.slice(3, 5), 16);
      const b = parseInt(st.color.slice(5, 7), 16);
      g.addColorStop(pos, `rgba(${r},${gr},${b},${st.opacity})`);
    } else {
      g.addColorStop(pos, st.color);
    }
  }
  return g;
}

function resolveCanvasPaint(
  ctx: CanvasRenderingContext2D,
  token: string | undefined,
  app: NpcAppearance,
  gradients: IconGradientDef[] | undefined,
  refSize: number
): string | CanvasGradient | undefined {
  if (!token || token === 'none') return undefined;
  switch (token) {
    case '$skin':
      return app.skinColor;
    case '$hair':
      return app.hairColor;
    case '$outfit':
      return app.outfitColor;
    case '$accent':
      return app.outfitAccentColor;
    case '$outline':
      return OUTLINE;
    default:
      if (token.startsWith('url(#') && token.endsWith(')') && gradients) {
        const gid = token.slice(5, -1);
        const found = gradients.find((g) => g.id === gid);
        if (found) return buildCanvasGradient(ctx, found, refSize);
      }
      return token;
  }
}

function applySvgTransformString(ctx: CanvasRenderingContext2D, transform: string | undefined) {
  if (!transform) return;
  const re = /(translate|rotate|scale|skewX|skewY)\(\s*([^)]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(transform)) !== null) {
    const fn = m[1];
    const nums = m[2]
      .split(/[\s,]+/)
      .map((s) => Number(s))
      .filter((n) => Number.isFinite(n));
    if (fn === 'translate' && nums.length >= 1) {
      ctx.translate(nums[0], nums[1] ?? 0);
    } else if (fn === 'rotate' && nums.length >= 1) {
      const deg = (nums[0] * Math.PI) / 180;
      if (nums.length >= 3) {
        ctx.translate(nums[1], nums[2]);
        ctx.rotate(deg);
        ctx.translate(-nums[1], -nums[2]);
      } else {
        ctx.rotate(deg);
      }
    } else if (fn === 'scale' && nums.length >= 1) {
      ctx.scale(nums[0], nums[1] ?? nums[0]);
    } else if (fn === 'skewX' && nums.length >= 1) {
      ctx.transform(1, 0, Math.tan((nums[0] * Math.PI) / 180), 1, 0, 0);
    } else if (fn === 'skewY' && nums.length >= 1) {
      ctx.transform(1, Math.tan((nums[0] * Math.PI) / 180), 0, 1, 0, 0);
    }
  }
}

function parsePointsList(raw: string | undefined): [number, number][] {
  if (!raw) return [];
  const nums = raw
    .trim()
    .split(/[\s,]+/)
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n));
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    pts.push([nums[i], nums[i + 1]]);
  }
  return pts;
}

function drawCustomShapesList(
  ctx: CanvasRenderingContext2D,
  shapes: CustomSvgShape[],
  app: NpcAppearance,
  gradients: IconGradientDef[] | undefined,
  refSize: number
) {
  for (const s of shapes) {
    ctx.save();
    try {
      if (s.opacity !== undefined) ctx.globalAlpha *= Math.max(0, Math.min(1, s.opacity));
      if (s.transform) applySvgTransformString(ctx, s.transform);

      const fillPaint = resolveCanvasPaint(ctx, s.fill, app, gradients, refSize);
      const strokePaint = resolveCanvasPaint(ctx, s.stroke, app, gradients, refSize);

      if (s.strokeLinecap) ctx.lineCap = s.strokeLinecap;
      if (s.strokeLinejoin) ctx.lineJoin = s.strokeLinejoin;
      ctx.lineWidth = s.strokeWidth ?? 1.8;
      if (s.strokeDasharray) {
        const dash = s.strokeDasharray
          .split(/[\s,]+/)
          .map((n) => Number(n))
          .filter((n) => Number.isFinite(n) && n >= 0);
        if (dash.length > 0) ctx.setLineDash(dash);
      }

      if (s.tag === 'path' && s.d) {
        const p2d = getCachedPath2D(s.d);
        if (p2d) {
          if (fillPaint) {
            ctx.fillStyle = fillPaint;
            ctx.fill(p2d);
          }
          if (strokePaint && (s.strokeWidth ?? 1) > 0) {
            ctx.strokeStyle = strokePaint;
            ctx.stroke(p2d);
          }
        }
      } else {
        ctx.beginPath();
        let drawable = false;
        if (s.tag === 'circle') {
          ctx.arc(s.cx ?? 0, s.cy ?? 0, Math.max(0, s.r ?? 0), 0, Math.PI * 2);
          drawable = true;
        } else if (s.tag === 'ellipse') {
          ctx.ellipse(
            s.cx ?? 0,
            s.cy ?? 0,
            Math.max(0, s.rx ?? 0),
            Math.max(0, s.ry ?? 0),
            0,
            0,
            Math.PI * 2
          );
          drawable = true;
        } else if (s.tag === 'rect') {
          const rx = s.rx ?? s.ry ?? 0;
          if (rx > 0 && typeof ctx.roundRect === 'function') {
            ctx.roundRect(s.x ?? 0, s.y ?? 0, s.width ?? 0, s.height ?? 0, rx);
          } else {
            ctx.rect(s.x ?? 0, s.y ?? 0, s.width ?? 0, s.height ?? 0);
          }
          drawable = true;
        } else if (s.tag === 'line') {
          ctx.moveTo(s.x1 ?? 0, s.y1 ?? 0);
          ctx.lineTo(s.x2 ?? 0, s.y2 ?? 0);
          drawable = true;
        } else if (s.tag === 'polygon' || s.tag === 'polyline') {
          const pts = parsePointsList(s.points);
          if (pts.length >= 2) {
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            if (s.tag === 'polygon') ctx.closePath();
            drawable = true;
          }
        }

        if (drawable) {
          if (fillPaint && s.tag !== 'line' && s.tag !== 'polyline') {
            ctx.fillStyle = fillPaint;
            ctx.fill();
          }
          if (strokePaint && (s.strokeWidth ?? 1) > 0) {
            ctx.strokeStyle = strokePaint;
            ctx.stroke();
          }
        }
      }
    } finally {
      ctx.restore();
    }
  }
}

/**
 * Renders AI-drawn `CustomNpcPart[]` (including `iconGradients` and `$skin/$hair/$outfit/$accent` tokens)
 * directly on top of or behind the animated Canvas 2D Chibi rig.
 * Always balances ctx.save() / ctx.restore() safely.
 */
export function drawCustomNpcPartsCanvasLayer(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  layer: 'back' | 'front',
  breatheOffset: number
) {
  const app = npc.svgAppearance;
  const parts = npc.customParts;
  if (!app || !parts || parts.length === 0) return;

  const customHair = hasPart(parts, 'hairStyle', app.hairStyle);
  const customOutfit = hasPart(parts, 'outfitStyle', app.outfitStyle);
  const customFace = hasPart(parts, 'faceStyle', app.faceStyle);
  const customBeard = hasPart(parts, 'beardStyle', app.beardStyle);
  const customHat = hasPart(parts, 'hatStyle', app.hatStyle);
  const customHeld = hasPart(parts, 'heldItem', app.heldItem);

  if (
    !customHair &&
    !customOutfit &&
    !customFace &&
    !customBeard &&
    !customHat &&
    !customHeld
  ) {
    return;
  }

  // Align SVG 100x128 viewBox (groundY=116, center=50) to drawLayeredHero local coordinates
  const svgToCanvasScale = 0.88;
  const bodyAdj = app.bodyShape === 'heavy' ? 1.04 : app.bodyShape === 'slim' ? 0.95 : 1;

  ctx.save();
  try {
    ctx.scale(svgToCanvasScale * bodyAdj, svgToCanvasScale);
    ctx.translate(-50, -116 + breatheOffset * 0.45);

    if (layer === 'back') {
      if (customHair) {
        const backNodes =
          customHair.backShapes && customHair.backShapes.length > 0
            ? customHair.backShapes
            : customHair.layer === 'back'
              ? customHair.shapes
              : undefined;
        if (backNodes && backNodes.length > 0) {
          drawCustomShapesList(ctx, backNodes, app, customHair.iconGradients, 100);
        }
      }
      return;
    }

    if (customOutfit) {
      drawCustomShapesList(ctx, customOutfit.shapes, app, customOutfit.iconGradients, 100);
    }
    if (customFace) {
      drawCustomShapesList(ctx, customFace.shapes, app, customFace.iconGradients, 100);
    }
    if (customBeard) {
      drawCustomShapesList(ctx, customBeard.shapes, app, customBeard.iconGradients, 100);
    }
    if (
      customHair &&
      !(customHair.layer === 'back' && (!customHair.backShapes || customHair.backShapes.length === 0))
    ) {
      drawCustomShapesList(ctx, customHair.shapes, app, customHair.iconGradients, 100);
    }
    if (customHat) {
      drawCustomShapesList(ctx, customHat.shapes, app, customHat.iconGradients, 100);
    }
    if (customHeld) {
      if (customHeld.iconViewBoxSize) {
        const vb = customHeld.iconViewBoxSize;
        const targetPx = 42;
        const s = targetPx / vb;
        ctx.save();
        try {
          ctx.translate(71, 86);
          ctx.scale(s, s);
          ctx.translate(-vb / 2, -vb / 2);
          drawCustomShapesList(ctx, customHeld.shapes, app, customHeld.iconGradients, vb);
        } finally {
          ctx.restore();
        }
      } else {
        drawCustomShapesList(ctx, customHeld.shapes, app, customHeld.iconGradients, 100);
      }
    }
  } finally {
    ctx.restore();
  }
}

export function sanitizeImportedCustomParts(raw: unknown): CustomNpcPart[] {
  return sanitizeCustomPartsList(raw);
}

export interface CachedNpcSvgSprite {
  img: CanvasImageSource;
  ready: boolean;
  appearance: NpcAppearance;
}

interface InternalSvgCacheEntry {
  img: HTMLImageElement;
  canvas: HTMLCanvasElement | null;
  ready: boolean;
  failed: boolean;
  appearance: NpcAppearance;
}

function rasterizeSvgToOffscreen(img: HTMLImageElement, targetW = 200, targetH = 256): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || !img.naturalWidth || !img.naturalHeight) return null;
  try {
    const off = document.createElement('canvas');
    off.width = targetW;
    off.height = targetH;
    const octx = off.getContext('2d');
    if (!octx) return null;
    octx.drawImage(img, 0, 0, targetW, targetH);
    return off;
  } catch {
    return null;
  }
}

function touchLru<V>(map: Map<string, V>, key: string, value: V, maxSize: number) {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= maxSize) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, value);
}

const NPC_SVG_SPRITE_CACHE = new Map<string, InternalSvgCacheEntry>();
const NPC_SVG_CACHE_MAX = 220;
const PLAYER_SVG_CACHE_MAX = 160;

/**
 * Renders `<NpcAvatarSvg />` via `renderToStaticMarkup` and rasterizes it ONCE into an offscreen
 * 200×256 bitmap `<canvas>` so every world NPC draws with a fast GPU texture blit on mobile.
 * Supports smooth 8-frame walk cycles with independent alternating legs and natural torso bobbing.
 */
export function getNpcSvgCanvasSprite(
  npc: WorldNpc,
  moving = false,
  walkPhase = 0
): CachedNpcSvgSprite | null {
  if (typeof Image === 'undefined') return null;
  const { appearance, customParts } = worldNpcToSvgAppearance(npc);
  const firstLine = npc.dialogues?.[0] ?? '';

  // Discretize walkPhase into 8 distinct walk frames (45° intervals)
  const WALK_FRAMES = 8;
  const TWO_PI = Math.PI * 2;
  const normalizedPhase = ((walkPhase % TWO_PI) + TWO_PI) % TWO_PI;
  const frameIdx = moving ? Math.floor((normalizedPhase / TWO_PI) * WALK_FRAMES) % WALK_FRAMES : -1;
  const framePhase = moving ? (frameIdx / WALK_FRAMES) * TWO_PI : 0;
  const stateKey = moving ? `walk_${frameIdx}` : 'idle';

  const key = JSON.stringify([npc.name, firstLine, appearance, customParts ?? null, stateKey]);

  let entry = NPC_SVG_SPRITE_CACHE.get(key);
  if (entry) {
    touchLru(NPC_SVG_SPRITE_CACHE, key, entry, NPC_SVG_CACHE_MAX + PLAYER_SVG_CACHE_MAX);
  } else {
    try {
      const markup = renderToStaticMarkup(
        React.createElement(NpcAvatarSvg, {
          appearance,
          customParts,
          npcName: npc.name,
          dialogue: firstLine,
          className: '',
          isMoving: moving,
          walkPhase: framePhase,
        })
      );
      const sizedMarkup = markup.includes('width=')
        ? markup
        : markup.replace('<svg ', '<svg width="200" height="256" ');
      const img = new Image();
      const created: InternalSvgCacheEntry = { img, canvas: null, ready: false, failed: false, appearance };
      img.onload = () => {
        if (img.naturalWidth > 0) {
          created.canvas = rasterizeSvgToOffscreen(img, 200, 256);
          created.ready = true;
        }
      };
      img.onerror = () => {
        created.failed = true;
      };
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sizedMarkup)}`;
      if (img.complete && img.naturalWidth > 0) {
        created.canvas = rasterizeSvgToOffscreen(img, 200, 256);
        created.ready = true;
      }
      touchLru(NPC_SVG_SPRITE_CACHE, key, created, NPC_SVG_CACHE_MAX + PLAYER_SVG_CACHE_MAX);
      entry = created;
    } catch {
      return null;
    }
  }

  if (entry.failed) return null;
  if (!entry.ready && entry.img.complete && entry.img.naturalWidth > 0) {
    entry.canvas = rasterizeSvgToOffscreen(entry.img, 200, 256);
    entry.ready = true;
  }
  if (!entry.ready) {
    // Graceful fallback to idle frame so moving sprites never flicker while frames decode
    const idleKey = JSON.stringify([npc.name, firstLine, appearance, customParts ?? null, 'idle']);
    const fallbackIdle = NPC_SVG_SPRITE_CACHE.get(idleKey);
    if (fallbackIdle && fallbackIdle.ready) {
      return {
        img: fallbackIdle.canvas ?? fallbackIdle.img,
        ready: true,
        appearance: fallbackIdle.appearance,
      };
    }
    return null;
  }
  return { img: entry.canvas ?? entry.img, ready: true, appearance: entry.appearance };
}

/**
 * Converts player CharacterAppearance + gender + equipped gear into a strictly sanitized
 * NpcAppearance using the exact catalogs from `NpcAvatarSvg.tsx`.
 */
export function playerAppearanceToSvgAppearance(
  appearance: CharacterAppearance | undefined,
  gender: CharacterGender = 'male',
  equippedGear?: Record<EquipSlotKey, EquipmentItem | null>,
  options?: { applyEquipment?: boolean }
): NpcAppearance {
  const isFemale = gender === 'female';
  const raw = appearance;
  const applyEquipment = options?.applyEquipment !== false;

  // Map legacy & custom hair styles to genuine NpcAvatarSvg hair styles
  const rawHair = raw?.svgAppearance?.hairStyle || raw?.hairStyle || '';
  let hairStyle: string = rawHair || (isFemale ? 'long_straight' : 'spiky');
  const hairLegacyMap: Record<string, string> = {
    classic: isFemale ? 'bob' : 'short',
    messy_adventurer: 'messy',
    short_clean: 'short',
    ponytail_high: 'ponytail',
    long: 'long_straight',
    flowing_long: 'long_straight',
    anime_spiky: 'spiky',
    bun: isFemale ? 'double_bun' : 'topknot',
    twin_tails: 'twintails',
    samurai_topknot: 'topknot',
    bob_cut: 'bob',
  };
  if (hairLegacyMap[hairStyle]) hairStyle = hairLegacyMap[hairStyle];

  // Map legacy & custom face styles to genuine NpcAvatarSvg face styles
  const rawFace = raw?.svgAppearance?.faceStyle || raw?.faceStyle || '';
  let faceStyle: string = rawFace || 'bright_gentle';
  const faceLegacyMap: Record<string, string> = {
    resolute: 'sharp_upturned',
    determined: 'sharp_upturned',
    calm: 'kind',
    gentle: 'bright_gentle',
    sharp: 'sharp_upturned',
    confident: 'wink',
    mystic: 'magic_glow',
    cheerful: 'happy_smile',
    furious: 'fierce',
  };
  if (faceLegacyMap[faceStyle]) faceStyle = faceLegacyMap[faceStyle];

  // Map legacy & custom outfit styles to genuine NpcAvatarSvg outfit styles
  const rawOutfit = raw?.svgAppearance?.outfitStyle || raw?.outfitStyle || '';
  let outfitStyle: string = rawOutfit || (isFemale ? 'town_dress' : 'wanderer_martial');
  const outfitLegacyMap: Record<string, string> = {
    novice: isFemale ? 'town_dress' : 'peasant',
    adventurer_tunic: 'wanderer_martial',
    wanderer: 'wanderer_martial',
    ronin: 'samurai_armor',
    hunter: 'hunter_leather',
    noble: 'merchant_noble',
  };
  if (outfitLegacyMap[outfitStyle]) outfitStyle = outfitLegacyMap[outfitStyle];

  // Map legacy body shape ('normal' -> 'balanced')
  const rawBody = raw?.svgAppearance?.bodyShape || raw?.bodyShape || 'balanced';
  const bodyShape = rawBody === 'normal' ? 'balanced' : rawBody;

  let hatStyle: string = raw?.svgAppearance?.hatStyle || raw?.hatStyle || 'none';
  let heldItem: string = raw?.svgAppearance?.heldItem || raw?.heldItem || 'none';

  // Apply equipped gear overlays on top of base appearance when rendering in-world / HUD
  if (applyEquipment && equippedGear) {
    if (equippedGear.helmet) {
      const hName = (equippedGear.helmet.name || '').toLowerCase();
      const hVid = (equippedGear.helmet.visualId || '').toLowerCase();
      if (hName.includes('phù thủy') || hName.includes('wizard') || hVid.includes('wizard')) hatStyle = 'wizard_hat';
      else if (hName.includes('vương miện') || hName.includes('crown') || hVid.includes('crown')) hatStyle = 'small_crown';
      else if (hName.includes('mũ trùm') || hName.includes('hood') || hVid.includes('hood')) hatStyle = 'hood';
      else if (hName.includes('sừng') || hName.includes('horn') || hVid.includes('horn')) hatStyle = 'horned_helm';
      else if (hName.includes('nón lá') || hName.includes('conical')) hatStyle = 'conical_hat';
      else hatStyle = 'iron_helm';
    }

    if (equippedGear.armor) {
      const aName = (equippedGear.armor.name || '').toLowerCase();
      const aVid = (equippedGear.armor.visualId || '').toLowerCase();
      if (aName.includes('pháp sư') || aName.includes('robe') || aVid.includes('robe')) outfitStyle = 'mage_robe';
      else if (aName.includes('quý tộc') || aName.includes('hoàng gia') || aVid.includes('royal')) outfitStyle = 'royal_cape';
      else if (aName.includes('da') || aName.includes('thợ săn') || aVid.includes('hunter')) outfitStyle = 'hunter_leather';
      else if (aName.includes('võ') || aName.includes('ronin') || aName.includes('samurai')) outfitStyle = 'samurai_armor';
      else outfitStyle = 'knight_plate';
    }

    const weapon = equippedGear.rightHand || equippedGear.leftHand;
    if (weapon) {
      const wName = (weapon.name || '').toLowerCase();
      const wKind: string = weapon.weaponKind || weapon.icon || '';
      const wVid = (weapon.visualId || '').toLowerCase();
      if (wVid === 'angel_sword' || wName.includes('thánh kiếm')) heldItem = 'angel_sword';
      else if (wName.includes('trượng') || wName.includes('gậy') || wKind === 'staff') heldItem = 'magic_staff';
      else if (wName.includes('búa') || wKind === 'hammer') heldItem = 'smith_hammer';
      else if (wName.includes('cuốc') || wKind === 'pickaxe') heldItem = 'pickaxe';
      else if (wName.includes('sách') || wKind === 'spellbook' || wKind === 'book') heldItem = 'spellbook';
      else if (wName.includes('khiên') || wKind === 'small_shield' || wKind === 'heavy_shield' || wKind === 'shield') heldItem = 'iron_shield';
      else if (wName.includes('đại đao') || wName.includes('thần kiếm') || wName.includes('trường kiếm') || wKind === 'long_sword' || wKind === 'great_sword' || wKind === 'greatsword') heldItem = 'long_sword';
      else heldItem = 'short_sword';
    }
  }

  const baseApp: Partial<NpcAppearance> = raw?.svgAppearance ?? {};
  const skinColor = raw?.skinColor || baseApp.skinColor || (isFemale ? '#f7d0bc' : '#fde2cf');
  const hairColor = raw?.hairColor || baseApp.hairColor || (isFemale ? '#3b261a' : '#1f2937');
  const outfitColor = raw?.outfitColor || baseApp.outfitColor || (isFemale ? '#9d174d' : '#334155');
  const outfitAccentColor =
    raw?.outfitAccentColor || baseApp.outfitAccentColor || '#d97706';
  const eyeColor =
    raw?.eyeColor ||
    baseApp.eyeColor ||
    (rawFace === 'resolute' || rawFace === 'determined'
      ? '#dc2626'
      : rawFace === 'calm' || rawFace === 'gentle'
      ? '#2563eb'
      : rawFace === 'sharp' || rawFace === 'confident'
      ? '#eab308'
      : rawFace === 'mystic' || rawFace === 'magic_glow'
      ? '#06b6d4'
      : '#2563eb');

  // Always pass through sanitizeNpcAppearance so every single field is guaranteed valid for NpcAvatarSvg
  return sanitizeNpcAppearance({
    genderAge: isFemale ? 'female' : 'male',
    bodyShape,
    heightPercent: raw?.heightPercent ?? baseApp.heightPercent ?? (isFemale ? 96 : 100),
    skinColor,
    hairStyle,
    hairColor,
    beardStyle: isFemale ? 'none' : raw?.beardStyle || baseApp.beardStyle || 'none',
    faceStyle,
    faceShape: raw?.faceShape || baseApp.faceShape,
    browStyle: raw?.browStyle || baseApp.browStyle,
    mouthStyle: raw?.mouthStyle || baseApp.mouthStyle,
    eyeColor,
    faceAccessory: raw?.faceAccessory || baseApp.faceAccessory || 'none',
    outfitStyle,
    outfitColor,
    outfitAccentColor,
    hatStyle,
    heldItem,
  });
}

/**
 * Renders the main player (hero) via `<NpcAvatarSvg />` into a cached 2x vector sprite
 * with 8-frame discretized walk animation (separated alternating legs & torso bobbing).
 */
export function getPlayerSvgCanvasSprite(
  appearance: CharacterAppearance | undefined,
  gender: CharacterGender = 'male',
  moving = false,
  walkPhase = 0,
  equippedGear?: Record<EquipSlotKey, EquipmentItem | null>,
  playerName = 'Hiệp Sĩ',
  hideHeldWeapon = false
): CachedNpcSvgSprite | null {
  if (typeof Image === 'undefined') return null;
  const svgApp = playerAppearanceToSvgAppearance(appearance, gender, equippedGear, {
    applyEquipment: true,
  });

  // Discretize walkPhase into 8 distinct walk frames (45° intervals)
  const WALK_FRAMES = 8;
  const TWO_PI = Math.PI * 2;
  const normalizedPhase = ((walkPhase % TWO_PI) + TWO_PI) % TWO_PI;
  const frameIdx = moving ? Math.floor((normalizedPhase / TWO_PI) * WALK_FRAMES) % WALK_FRAMES : -1;
  const framePhase = moving ? (frameIdx / WALK_FRAMES) * TWO_PI : 0;
  const stateKey = `${moving ? `hero_walk_${frameIdx}` : 'hero_idle'}_${hideHeldWeapon ? 'nowpn' : 'wpn'}`;

  const key = JSON.stringify(['__player__', playerName, svgApp, stateKey]);

  let entry = NPC_SVG_SPRITE_CACHE.get(key);
  if (entry) {
    touchLru(NPC_SVG_SPRITE_CACHE, key, entry, NPC_SVG_CACHE_MAX + PLAYER_SVG_CACHE_MAX);
  } else {
    try {
      const markup = renderToStaticMarkup(
        React.createElement(NpcAvatarSvg, {
          appearance: svgApp,
          npcName: playerName,
          dialogue: '',
          className: '',
          isMoving: moving,
          walkPhase: framePhase,
          hideHeldWeapon,
        })
      );
      const sizedMarkup = markup.includes('width=')
        ? markup
        : markup.replace('<svg ', '<svg width="200" height="256" ');
      const img = new Image();
      const created: InternalSvgCacheEntry = {
        img,
        canvas: null,
        ready: false,
        failed: false,
        appearance: svgApp,
      };
      img.onload = () => {
        if (img.naturalWidth > 0) {
          created.canvas = rasterizeSvgToOffscreen(img, 200, 256);
          created.ready = true;
        }
      };
      img.onerror = () => {
        created.failed = true;
      };
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sizedMarkup)}`;
      if (img.complete && img.naturalWidth > 0) {
        created.canvas = rasterizeSvgToOffscreen(img, 200, 256);
        created.ready = true;
      }
      touchLru(NPC_SVG_SPRITE_CACHE, key, created, NPC_SVG_CACHE_MAX + PLAYER_SVG_CACHE_MAX);
      entry = created;
    } catch (err) {
      console.warn('getPlayerSvgCanvasSprite render failed:', err);
      return null;
    }
  }

  if (entry.failed) return null;
  if (!entry.ready && entry.img.complete && entry.img.naturalWidth > 0) {
    entry.canvas = rasterizeSvgToOffscreen(entry.img, 200, 256);
    entry.ready = true;
  }
  if (!entry.ready) {
    // Fallback to hero idle frame while walk frame decodes
    const idleKey = JSON.stringify(['__player__', playerName, svgApp, 'hero_idle']);
    const fallbackIdle = NPC_SVG_SPRITE_CACHE.get(idleKey);
    if (fallbackIdle && fallbackIdle.ready) {
      return {
        img: fallbackIdle.canvas ?? fallbackIdle.img,
        ready: true,
        appearance: fallbackIdle.appearance,
      };
    }
    return null;
  }
  return { img: entry.canvas ?? entry.img, ready: true, appearance: entry.appearance };
}

