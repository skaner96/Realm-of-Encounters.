import React from 'react';
import {
  Axe,
  BookOpen,
  Coins,
  Crown,
  Gem,
  Hammer,
  Hand,
  ScrollText,
  Shield,
  Shirt,
  Sword,
  Wand2,
} from 'lucide-react';
import { BONE_TIER_META, GEM_DEFS } from '../chibi/forge.ts';
import type { BoneMaterialType, EquipmentItem, GemType } from '../chibi/types.ts';

/** Crisp backpack-style thin-stroke line icons for the Forge UI */
export const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <Coins className={`text-[#f4c762] ${className}`} strokeWidth={1.9} aria-hidden="true" />
);

export const EnhanceStoneIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <Gem className={`text-[#c084fc] ${className}`} strokeWidth={1.85} aria-hidden="true" />
);

export const CraftScrollIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <ScrollText className={`text-[#f3cf8d] ${className}`} strokeWidth={1.85} aria-hidden="true" />
);

export const RecipeBookIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <BookOpen className={className} strokeWidth={2} aria-hidden="true" />
);

export const AnvilTabIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <Hammer className={className} strokeWidth={1.9} aria-hidden="true" />
);

export const GemFacetIcon: React.FC<{ gem: GemType; className?: string }> = ({
  gem,
  className = 'w-6 h-6',
}) => {
  const color = GEM_DEFS[gem]?.facetColor ?? GEM_DEFS[gem]?.primaryColor ?? '#e2e8f0';
  return (
    <Gem
      className={className}
      strokeWidth={1.9}
      style={{ color }}
      aria-hidden="true"
    />
  );
};

export const BoneShardIcon: React.FC<{
  boneType: BoneMaterialType;
  className?: string;
}> = ({ boneType, className = 'w-6 h-6' }) => {
  const meta = BONE_TIER_META[boneType];
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M17.2 9.8c.75-.75 1.85-.08 2.65-.08a2.35 2.35 0 1 0 0-4.7.5.5 0 0 1-.5-.5 2.35 2.35 0 1 0-4.7 0c0 .8.67 1.9-.08 2.65l-7.4 7.4c-.75.75-1.85.08-2.65.08a2.35 2.35 0 1 0 0 4.7.5.5 0 0 1 .5.5 2.35 2.35 0 1 0 4.7 0c0-.8-.67-1.9.08-2.65l7.4-7.4Z"
        fill={meta.color}
        stroke="#0f172a"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 14.5 14.8 8.2"
        stroke={meta.edgeColor}
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
};

function boneHex(boneType?: BoneMaterialType, fallback = '#e2e8f0'): string {
  return boneType ? BONE_TIER_META[boneType].color : fallback;
}

export const MultiColorBoneEquipSvg: React.FC<{
  kind:
    | 'sword'
    | 'long_sword'
    | 'great_sword'
    | 'spear'
    | 'bow'
    | 'axe'
    | 'staff'
    | 'shield'
    | 'heavy_shield'
    | 'book';
  boneColors: BoneMaterialType[];
  className?: string;
}> = ({ kind, boneColors, className = 'w-8 h-8' }) => {
  if (kind === 'sword') {
    const cTip = boneHex(boneColors[0]);
    const cMid = boneHex(boneColors[1] ?? boneColors[0]);
    const cHilt = boneHex(boneColors[2] ?? boneColors[1] ?? boneColors[0]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M20.2 3.8 18.8 8.6 15.6 10.6 13.4 8.4 15.4 5.2 20.2 3.8Z"
          fill={cTip}
          stroke="#0f172a"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M13.4 8.4 15.6 10.6 11.4 14.8 9.2 12.6 13.4 8.4Z"
          fill={cMid}
          stroke="#0f172a"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M9.2 12.6 11.4 14.8 9.6 16.6 7.4 14.4 9.2 12.6Z"
          fill={cHilt}
          stroke="#0f172a"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M6.4 12.6 11.4 17.6M8.2 15.8 4.4 19.6"
          stroke={cHilt}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M6.4 12.6 11.4 17.6M8.2 15.8 4.4 19.6"
          stroke="#0f172a"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <circle cx="4.2" cy="19.8" r="1.4" fill={cHilt} stroke="#0f172a" strokeWidth="1" />
      </svg>
    );
  }

  if (kind === 'long_sword') {
    const cTip = boneHex(boneColors[0]);
    const cMid = boneHex(boneColors[1] ?? boneColors[0]);
    const cLow = boneHex(boneColors[2] ?? boneColors[1]);
    const cGuard = boneHex(boneColors[3] ?? boneColors[2]);
    const cPommel = boneHex(boneColors[4] ?? boneColors[3]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M21.2 2.8 19.7 7.6 16.6 9.8 14.2 7.4 16.4 4.3 21.2 2.8Z"
          fill={cTip}
          stroke="#0f172a"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M14.2 7.4 16.6 9.8 12.8 13.6 10.4 11.2 14.2 7.4Z"
          fill={cMid}
          stroke="#0f172a"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M10.4 11.2 12.8 13.6 9.6 16.8 7.2 14.4 10.4 11.2Z"
          fill={cLow}
          stroke="#0f172a"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M5.4 12.2 11.8 18.6"
          stroke={cGuard}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path d="M5.4 12.2 11.8 18.6" stroke="#0f172a" strokeWidth="1" strokeLinecap="round" />
        <path d="M7.8 16.2 3.8 20.2" stroke={cPommel} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="3.6" cy="20.4" r="1.45" fill={cPommel} stroke="#0f172a" strokeWidth="1" />
      </svg>
    );
  }

  if (kind === 'great_sword') {
    const cTip = boneHex(boneColors[0]);
    const cBlade1 = boneHex(boneColors[1] ?? boneColors[0]);
    const cBlade2 = boneHex(boneColors[2] ?? boneColors[1]);
    const cGuard = boneHex(boneColors[3] ?? boneColors[2]);
    const cHilt = boneHex(boneColors[6] ?? boneColors[4] ?? boneColors[3]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M21.4 2.6 19.8 8.8 16.2 11.2 12.8 7.8 15.2 4.2 21.4 2.6Z"
          fill={cTip}
          stroke="#0f172a"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M12.8 7.8 16.2 11.2 13 14.4 9.6 11 12.8 7.8Z"
          fill={cBlade1}
          stroke="#0f172a"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M9.6 11 13 14.4 10.2 17.2 6.8 13.8 9.6 11Z"
          fill={cBlade2}
          stroke="#0f172a"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <line x1="17.8" y1="6.2" x2="9.8" y2="14.2" stroke="#0f172a" strokeWidth="0.9" opacity="0.55" />
        <path
          d="M4.8 11.8 12.2 19.2"
          stroke={cGuard}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path d="M4.8 11.8 12.2 19.2" stroke="#0f172a" strokeWidth="1" strokeLinecap="round" />
        <path d="M7.6 16.4 3.4 20.6" stroke={cHilt} strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="3.3" cy="20.7" r="1.65" fill={cHilt} stroke="#0f172a" strokeWidth="1.1" />
      </svg>
    );
  }

  if (kind === 'spear') {
    const cHead = boneHex(boneColors[0]);
    const cCollar = boneHex(boneColors[1] ?? boneColors[0]);
    const cShaft1 = boneHex(boneColors[2] ?? boneColors[1]);
    const cShaft2 = boneHex(boneColors[3] ?? boneColors[2]);
    const cButt = boneHex(boneColors[4] ?? boneColors[3]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M3.5 20.5 9.2 14.8" stroke={cButt} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M9.2 14.8 13.6 10.4" stroke={cShaft2} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M13.6 10.4 16.2 7.8" stroke={cShaft1} strokeWidth="2.2" strokeLinecap="round" />
        <path
          d="M21.4 2.6 18.6 9.8 16.2 7.8 14.2 5.4 21.4 2.6Z"
          fill={cHead}
          stroke="#0f172a"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M14.2 7.4 16.6 9.8"
          stroke={cCollar}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (kind === 'bow') {
    const cTop = boneHex(boneColors[0]);
    const cUpper = boneHex(boneColors[1] ?? boneColors[0]);
    const cGrip = boneHex(boneColors[2] ?? boneColors[1]);
    const cLower = boneHex(boneColors[3] ?? boneColors[2]);
    const cBot = boneHex(boneColors[4] ?? boneColors[3]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        {/* Bowstring */}
        <line
          x1="15.5"
          y1="3.8"
          x2="15.5"
          y2="20.2"
          stroke="#cbd5e1"
          strokeWidth="1.2"
          strokeDasharray="1.5 1.2"
        />
        {/* Bow limbs */}
        <path d="M15.8 3.6 11.4 6.2" stroke={cTop} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M11.4 6.2 8.2 10" stroke={cUpper} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M8.2 10 8.2 14" stroke={cGrip} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M8.2 14 11.4 17.8" stroke={cLower} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M11.4 17.8 15.8 20.4" stroke={cBot} strokeWidth="2.8" strokeLinecap="round" />
        {/* Loaded arrow */}
        <line x1="7.5" y1="12" x2="19.5" y2="12" stroke="#f1f5f9" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M19.8 12 17 9.8v4.4l2.8-2.2Z" fill={cTop} stroke="#0f172a" strokeWidth="0.9" />
      </svg>
    );
  }

  if (kind === 'axe') {
    const cLeft = boneHex(boneColors[0]);
    const cTop = boneHex(boneColors[1] ?? boneColors[0]);
    const cRight = boneHex(boneColors[2] ?? boneColors[0]);
    const cUpperShaft = boneHex(boneColors[3] ?? boneColors[1]);
    const cLowerShaft = boneHex(boneColors[4] ?? boneColors[3]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect
          x="10.4"
          y="14.5"
          width="3.2"
          height="7"
          rx="1.2"
          fill={cLowerShaft}
          stroke="#0f172a"
          strokeWidth="1.25"
        />
        <rect
          x="10.4"
          y="8.4"
          width="3.2"
          height="6.2"
          rx="1"
          fill={cUpperShaft}
          stroke="#0f172a"
          strokeWidth="1.25"
        />
        <path
          d="M9.6 4.2C6.2 4.5 3.6 6.2 3.2 9.4c2 .8 4.2.9 6.4.1V4.2Z"
          fill={cLeft}
          stroke="#0f172a"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M14.4 4.2c3.4.3 6 2 6.4 5.2-2 .8-4.2.9-6.4.1V4.2Z"
          fill={cRight}
          stroke="#0f172a"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <rect
          x="9.3"
          y="3.3"
          width="5.4"
          height="5.8"
          rx="1.4"
          fill={cTop}
          stroke="#0f172a"
          strokeWidth="1.35"
        />
      </svg>
    );
  }

  if (kind === 'staff') {
    const cLeft = boneHex(boneColors[0]);
    const cRight = boneHex(boneColors[1] ?? boneColors[0]);
    const cUpper = boneHex(boneColors[2] ?? boneColors[0]);
    const cLower = boneHex(boneColors[3] ?? boneColors[2]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect
          x="10.6"
          y="15"
          width="2.8"
          height="6.8"
          rx="1.1"
          fill={cLower}
          stroke="#0f172a"
          strokeWidth="1.25"
        />
        <path
          d="M10.4 9.5h3.2l-.2 5.6h-2.8l-.2-5.6Z"
          fill={cUpper}
          stroke="#0f172a"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M10.4 10.6 5.2 4.6c-.6-.7.4-1.8 1.5-1.4L11.6 8.2"
          fill={cLeft}
          stroke="#0f172a"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M13.6 10.6 18.8 4.6c.6-.7-.4-1.8-1.5-1.4L12.4 8.2"
          fill={cRight}
          stroke="#0f172a"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="5.2" r="1.4" fill="#e0f2fe" opacity="0.85" />
      </svg>
    );
  }

  if (kind === 'heavy_shield') {
    const c0 = boneHex(boneColors[0]);
    const c1 = boneHex(boneColors[1] ?? boneColors[0]);
    const c2 = boneHex(boneColors[2] ?? boneColors[0]);
    const c4 = boneHex(boneColors[4] ?? boneColors[1]);
    const c6 = boneHex(boneColors[6] ?? boneColors[2]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect
          x="3.2"
          y="2.4"
          width="17.6"
          height="19.2"
          rx="2.6"
          fill={c0}
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        <rect
          x="5.6"
          y="4.8"
          width="12.8"
          height="14.4"
          rx="1.2"
          fill={c4}
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        <line x1="12" y1="2.4" x2="12" y2="21.6" stroke={c1} strokeWidth="2.4" />
        <line x1="3.2" y1="12" x2="20.8" y2="12" stroke={c2} strokeWidth="2.4" />
        <circle cx="12" cy="12" r="2.7" fill={c6} stroke="#0f172a" strokeWidth="1.2" />
      </svg>
    );
  }

  if (kind === 'book') {
    const cCover = boneHex(boneColors[0]);
    const cTrim = boneHex(boneColors[1] ?? boneColors[0]);
    const cMid = boneHex(boneColors[2] ?? boneColors[0]);
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect
          x="4.6"
          y="2.8"
          width="14.8"
          height="18.4"
          rx="2"
          fill={cCover}
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <rect x="4.6" y="2.8" width="3.5" height="18.4" rx="1" fill="#1e293b" stroke="#0f172a" strokeWidth="1.1" />
        <rect x="9.6" y="6.2" width="7.2" height="11.6" rx="1" fill="#0f172a" opacity="0.28" />
        <path d="M13.2 8.6 15.2 12l-2 3.4-2-3.4 2-3.4Z" fill={cTrim} stroke="#0f172a" strokeWidth="1" />
        <line x1="9.8" y1="18.2" x2="17" y2="18.2" stroke={cMid} strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  // Small Shield: 6 ribs (left column 0,1,2 & right column 3,4,5)
  const l0 = boneHex(boneColors[0]);
  const l1 = boneHex(boneColors[1] ?? boneColors[0]);
  const l2 = boneHex(boneColors[2] ?? boneColors[1]);
  const r0 = boneHex(boneColors[3] ?? boneColors[0]);
  const r1 = boneHex(boneColors[4] ?? boneColors[3]);
  const r2 = boneHex(boneColors[5] ?? boneColors[4]);
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="10.7" y="3.2" width="2.6" height="17.6" rx="1.1" fill="#334155" stroke="#0f172a" strokeWidth="1.1" />
      <path d="M4.2 4.2h6.3v4.4H4.8L4.2 4.2Z" fill={l0} stroke="#0f172a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M4.8 9.2h5.7v4.6H5.5l-.7-4.6Z" fill={l1} stroke="#0f172a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M5.6 14.4h4.9v5.4L7.4 18.2 5.6 14.4Z" fill={l2} stroke="#0f172a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M13.5 4.2h6.3l-.6 4.4h-5.7V4.2Z" fill={r0} stroke="#0f172a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M13.5 9.2h5.7l-.7 4.6h-5V9.2Z" fill={r1} stroke="#0f172a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M13.5 14.4h4.9l-1.8 3.8-3.1 1.6v-5.4Z" fill={r2} stroke="#0f172a" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
};

export const RecipeOrItemIcon: React.FC<{
  kind: EquipmentItem['icon'] | 'stone' | 'scroll' | 'armor';
  accentColor?: string;
  boneColors?: BoneMaterialType[];
  className?: string;
}> = ({ kind, accentColor, boneColors, className = 'w-6 h-6' }) => {
  if (
    kind === 'sword' ||
    kind === 'long_sword' ||
    kind === 'great_sword' ||
    kind === 'spear' ||
    kind === 'bow' ||
    kind === 'axe' ||
    kind === 'staff' ||
    kind === 'shield' ||
    kind === 'heavy_shield' ||
    kind === 'book'
  ) {
    if (
      (boneColors && boneColors.length > 0) ||
      kind === 'long_sword' ||
      kind === 'great_sword' ||
      kind === 'spear' ||
      kind === 'bow' ||
      kind === 'heavy_shield' ||
      kind === 'book'
    ) {
      const fallback: BoneMaterialType[] =
        boneColors && boneColors.length > 0 ? boneColors : ['white'];
      return (
        <MultiColorBoneEquipSvg kind={kind} boneColors={fallback} className={className} />
      );
    }
  }

  const style = accentColor ? { color: accentColor } : undefined;
  switch (kind) {
    case 'sword':
      return <Sword className={className} strokeWidth={1.85} style={style} aria-hidden="true" />;
    case 'axe':
      return <Axe className={className} strokeWidth={1.85} style={style} aria-hidden="true" />;
    case 'staff':
      return <Wand2 className={className} strokeWidth={1.85} style={style} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} strokeWidth={1.85} style={style} aria-hidden="true" />;
    case 'helmet':
      return <Crown className={className} strokeWidth={1.85} style={style} aria-hidden="true" />;
    case 'armor':
    case 'cape':
      return <Shirt className={className} strokeWidth={1.85} style={style} aria-hidden="true" />;
    case 'ring':
      return <Gem className={className} strokeWidth={1.85} style={style} aria-hidden="true" />;
    case 'stone':
      return <EnhanceStoneIcon className={className} />;
    case 'scroll':
      return <CraftScrollIcon className={className} />;
    default:
      return <Hand className={className} strokeWidth={1.85} style={style} aria-hidden="true" />;
  }
};
