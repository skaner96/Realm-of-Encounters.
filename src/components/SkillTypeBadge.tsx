import React from 'react';
import type { SkillId } from '../chibi/types.ts';

export type SkillArchetype = 'aoe' | 'single' | 'projectile' | 'dash';

export function getSkillArchetype(skillId: SkillId): SkillArchetype {
  switch (skillId) {
    case 'necromancy_summon':
    case 'condensed_wind':
    case 'shadow_clone':
      return 'aoe';
    default:
      return 'aoe';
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

  if (archetype === 'aoe') {
    return (
      <div
        className={`${containerClasses} border border-amber-500/40 text-amber-300 ${className}`}
        title="Kỹ năng diện rộng (AOE)"
      >
        <span
          className={
            size === 'sm'
              ? 'text-[7.5px] font-black tracking-tight leading-none uppercase'
              : 'text-[9px] font-black tracking-tight leading-none uppercase'
          }
        >
          AOE
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${containerClasses} border border-amber-500/40 text-amber-300 ${className}`}
      title="Kỹ năng diện rộng (AOE)"
    >
      <span
        className={
          size === 'sm'
            ? 'text-[7.5px] font-black tracking-tight leading-none uppercase'
            : 'text-[9px] font-black tracking-tight leading-none uppercase'
        }
      >
        AOE
      </span>
    </div>
  );
};
