import React from 'react';
import { Crown, Heart, Shield, Sparkles, Sword, Zap } from 'lucide-react';
import type { UnitClass } from '../../srpg/types.ts';

export const ClassIcon: React.FC<{ unitClass: UnitClass; className?: string }> = ({
  unitClass,
  className = 'w-4 h-4',
}) => {
  switch (unitClass) {
    case 'infantry':
      return <Sword className={className} />;
    case 'lancer':
      return <Shield className={className} />;
    case 'cavalry':
      return <Zap className={className} />;
    case 'mage':
      return <Sparkles className={className} />;
    case 'cleric':
      return <Heart className={className} />;
    case 'boss':
      return <Crown className={className} />;
  }
};

export const CLASS_ACCENT: Record<UnitClass, string> = {
  infantry: 'bg-rose-700 text-rose-100',
  lancer: 'bg-sky-700 text-sky-100',
  cavalry: 'bg-emerald-700 text-emerald-100',
  mage: 'bg-indigo-700 text-indigo-100',
  cleric: 'bg-teal-700 text-teal-100',
  boss: 'bg-amber-600 text-[#121614]',
};

// Bespoke portrait SVG for the 4th hero (Cavalry) so all 4 heroes look distinct & handcrafted
export const HeroAvatar: React.FC<{
  portraitUrl: string | null;
  name: string;
  unitClass: UnitClass;
  className?: string;
}> = ({ portraitUrl, name, unitClass, className = 'w-14 h-14' }) => {
  if (portraitUrl) {
    return (
      <div
        className={`${className} rounded-xl border border-amber-400/40 bg-[radial-gradient(circle_at_50%_40%,#263759_0%,#111a2e_80%)] flex items-end justify-center shrink-0 overflow-hidden p-0.5`}
      >
        <img
          src={portraitUrl}
          alt={name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain object-bottom drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-xl border border-amber-400/45 bg-[radial-gradient(circle_at_30%_25%,#2d6a56_0%,#14382d_65%,#0a1e18_100%)] flex items-center justify-center shrink-0 overflow-hidden`}
      aria-label={name}
    >
      <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" fill="none" aria-hidden="true">
        <circle cx="32" cy="24" r="11" fill="#e8c89e" />
        <path d="M18 22C18 12 24 7 32 7C40 7 46 12 46 22L44 26L38 20L32 23L26 20L20 26L18 22Z" fill="#2c3540" />
        <path d="M29 7L35 7L34 15L30 15L29 7Z" fill="#d9a441" />
        <path d="M16 54C16 41 23 36 32 36C41 36 48 41 48 54" fill="#1e4b3d" stroke="#d9a441" strokeWidth="2.5" />
        <path d="M22 39L32 49L42 39" stroke="#f3d284" strokeWidth="2.5" strokeLinecap="round" />
        <text x="32" y="59" textAnchor="middle" fill="#f7e3ab" fontSize="8" fontWeight="700">
          {unitClass === 'cavalry' ? 'KỴ' : ''}
        </text>
      </svg>
    </div>
  );
};
