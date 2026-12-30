import { requestQueuedImage } from './assetLoader.ts';
import { parseVfxFromVietnameseDesc } from './itemsCatalog.ts';
import { getSkillTemplate } from './skills.ts';
import type { SkillId } from './types.ts';

export type VfxSpriteKey =
  | 'fire'
  | 'water'
  | 'ice'
  | 'thunder'
  | 'crimson'
  | 'shadow';

const VFX_PATHS: Record<VfxSpriteKey, string> = {
  fire: '/sprites/vfx_fire_burst.png',
  water: '/sprites/vfx_water_surge.png',
  ice: '/sprites/vfx_ice_crystal.png',
  thunder: '/sprites/vfx_thunder_strike.png',
  crimson: '/sprites/vfx_crimson_blade.png',
  shadow: '/sprites/vfx_shadow_lotus.png',
};

export type SkillKind = 'aoe' | 'dash' | 'projectile' | 'rect_aoe';

export function getSkillKind(skillId: SkillId): SkillKind {
  switch (skillId) {
    case 'shadow_clone':
    case 'necromancy_summon':
      return 'aoe';
    case 'condensed_wind':
      return 'rect_aoe';
    default: {
      const tpl = getSkillTemplate(skillId);
      const profile = parseVfxFromVietnameseDesc(tpl.vfxDescription || tpl.shortDesc, tpl.name);
      return profile.delivery === 'projectile' ? 'projectile' : 'aoe';
    }
  }
}

export function isDragAimSkill(_skillId: SkillId): boolean {
  return true;
}

export function getSkillDragRadius(skillId: SkillId, level = 1): number {
  switch (skillId) {
    case 'shadow_clone':
      return 42;
    case 'necromancy_summon':
      return 115 + level * 8;
    case 'condensed_wind':
      return 58 + level * 3;
    default:
      return 110 + level * 6;
  }
}

export function getSkillDragRange(skillId: SkillId): number {
  switch (skillId) {
    case 'necromancy_summon':
      return 320;
    case 'condensed_wind':
      return 290;
    case 'shadow_clone':
      return 160;
    default: {
      const tpl = getSkillTemplate(skillId);
      return tpl.range || 280;
    }
  }
}

export function popHoldFade(progress: number): { scale: number; alpha: number } {
  const p = Math.max(0, Math.min(1, progress));
  let scale = 1;
  let alpha = 1;
  if (p < 0.14) {
    const t = p / 0.14;
    scale = 0.68 + t * 0.38;
    alpha = Math.min(1, t * 1.4);
  } else if (p < 0.28) {
    const t = (p - 0.14) / 0.14;
    scale = 1.06 - t * 0.06;
    alpha = 1;
  } else if (p < 0.68) {
    scale = 1.0 + ((p - 0.28) / 0.4) * 0.04;
    alpha = 1;
  } else {
    const t = (p - 0.68) / 0.32;
    scale = 1.04 + t * 0.06;
    alpha = Math.max(0, 1 - t * t);
  }
  return { scale, alpha };
}

class VfxSpriteBank {
  private images: Partial<Record<VfxSpriteKey, HTMLImageElement>> = {};
  private ready: Partial<Record<VfxSpriteKey, boolean>> = {};

  public preload() {
    // Staggered on-demand loading prevents boot-time network bursts
  }

  public get(key: VfxSpriteKey): HTMLImageElement | null {
    if (typeof Image === 'undefined') return null;
    let img = this.images[key];
    if (!img) {
      img = requestQueuedImage(VFX_PATHS[key], 3, (ok) => {
        if (ok) this.ready[key] = true;
      });
      this.images[key] = img;
    }
    if (this.ready[key] || (img.complete && img.naturalWidth > 0)) return img;
    return null;
  }
}

export const vfxSprites = new VfxSpriteBank();
