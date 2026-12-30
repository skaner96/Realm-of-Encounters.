import React from 'react';
import { getSkillTemplate } from '../chibi/skills.ts';
import { parseVfxFromVietnameseDesc } from '../chibi/itemsCatalog.ts';
import type { SkillId } from '../chibi/types.ts';

export type SkillArchetype = 'aoe' | 'single' | 'projectile' | 'dash';

export function getSkillArchetype(skillId: SkillId): SkillArchetype {
  switch (skillId) {
    case 'necromancy_summon':
    case 'condensed_wind':
    case 'shadow_clone':
      return 'aoe';
    default: {
      const tpl = getSkillTemplate(skillId);
      const profile = parseVfxFromVietnameseDesc(tpl.vfxDescription || tpl.shortDesc, tpl.name);
      if (profile.delivery === 'projectile') return 'projectile';
      if (profile.delivery === 'strike') return 'single';
      return 'aoe';
    }
  }
}

export interface SkillTypeBadgeProps {
  skillId: SkillId;
  className?: string;
  size?: 'sm' | 'md';
}

export const SkillTypeBadge: React.FC<SkillTypeBadgeProps> = ({
  skillId,
  className = '',
  size = 'md',
}) => {
  const archetype = getSkillArchetype(skillId);

  const containerClasses =
    size === 'sm'
      ? 'absolute top-0.5 right-0.5 z-20 flex items-center justify-center pointer-events-none rounded px-0.5 py-0.5 bg-slate-950/80 backdrop-blur-xs shadow-xs'
      : 'absolute top-1 right-1 z-20 flex items-center justify-center pointer-events-none rounded px-1 py-0.5 bg-slate-950/80 backdrop-blur-xs shadow-xs';

  const label =
    archetype === 'projectile'
      ? 'BAY'
      : archetype === 'single'
        ? 'LÔI'
        : 'AOE';
  const colorClasses =
    archetype === 'projectile'
      ? 'border-cyan-400/45 text-cyan-300'
      : archetype === 'single'
        ? 'border-yellow-400/45 text-yellow-300'
        : 'border-amber-500/40 text-amber-300';

  return (
    <div
      className={`${containerClasses} border ${colorClasses} ${className}`}
      title={
        archetype === 'projectile'
          ? 'Kỹ năng phóng chưởng / kiếm khí'
          : archetype === 'single'
            ? 'Kỹ năng giáng sấm sét'
            : 'Kỹ năng diện rộng (AOE)'
      }
    >
      <span
        className={
          size === 'sm'
            ? 'text-[7.5px] font-black tracking-tight leading-none uppercase'
            : 'text-[9px] font-black tracking-tight leading-none uppercase'
        }
      >
        {label}
      </span>
    </div>
  );
};
