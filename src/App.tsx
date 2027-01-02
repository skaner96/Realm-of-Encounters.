import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  getDynamicSprite,
  getDynamicVisualImageSrc,
  onDynamicAssetLoaded,
  shouldRemoveBgForVisual,
} from './chibi/dynamicRenderer.ts';
import {
  Axe,
  BookOpen,
  Check,
  Copy,
  Crosshair,
  Crown,
  Download,
  Eye,
  Flame,
  Gem,
  Grid3X3,
  Lock,
  LogIn,
  Map as MapIcon,
  Orbit,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Shirt,
  Skull,
  Snowflake,
  Sparkles,
  Sword,
  Swords,
  Trash2,
  Upload,
  Wand2,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ChibiGameEngine, MAX_EQUIP_BAG, MAX_SKILL_SLOTS } from './chibi/engine.ts';
import { EQUIP_SLOT_LABELS } from './chibi/gear.ts';
import { playerAppearanceToSvgAppearance } from './chibi/npcBridge.ts';
import {
  computeSkillCooldown,
  computeSkillDamage,
  getSkillTemplate,
  RARITY_INFO,
} from './chibi/skills.ts';
import {
  evaluateSubSkillUnlock,
  getCatalogItemById,
  getSkillIdForBook,
  isBuiltInCatalogManual,
  isSkillBookId,
  loadItemsCatalog,
  registerOrUpdateCatalogManual,
  restoreOrRemoveCatalogManual,
} from './chibi/itemsCatalog.ts';
import {
  catalogDefToCustomManualJson,
  downloadCustomManualsBackup,
  hasCustomManualOverride,
  mergeImportedManuals,
  readCustomManualStore,
  removeCustomManual,
  upsertCustomManual,
  validateAndParseManualJson,
  type CustomManualJson,
} from './chibi/customManuals.ts';
import { SecretManualEditorModal } from './components/SecretManualEditorModal.tsx';
import { GitHubSyncModal } from './components/GitHubSyncModal.tsx';
import { DEFAULT_APPEARANCE_MALE } from './chibi/types.ts';
import type {
  BoneMaterialType,
  CharacterAppearance,
  CharacterGender,
  CharacterProfession,
  EditorBrush,
  EditorMode,
  EquipSlotKey,
  EquipmentItem,
  GamePhase,
  HudSnapshot,
  OnlinePlayerSummary,
  OwnedSkill,
  SkillId,
  SkillRarity,
  SkillTemplate,
  StatKey,
  SubSkillBehaviorType,
  SubSkillHotkey,
  WorldChatMessage,
} from './chibi/types.ts';
import type { CoopConnectionStatus } from './chibi/coopClient.ts';
import {
  canInscribeSkillInBook,
  createInitialForgeResources,
  getBookAllowedRarityLabel,
  isHeavyShieldItem,
  isSpellbookItem,
  isTwoHandedItem,
} from './chibi/forge.ts';
import { isDragAimSkill } from './chibi/vfxAssets.ts';
import { CloudAccountBar } from './components/CloudAccountBar.tsx';
import { CharacterCreatorModal } from './components/CharacterCreatorModal.tsx';
import { CoopOverlay } from './components/CoopOverlay.tsx';
import { useFirebase } from './contexts/FirebaseContext.tsx';
import { computeSaveSignature, DEV_DISABLE_CLOUD_SAVE } from './services/cloudSave.ts';
import { SkillPreviewCanvas } from './components/SkillPreviewCanvas.tsx';
import { SkillTypeBadge } from './components/SkillTypeBadge.tsx';
import { AngelWingsIcon, TeleportMapModal } from './components/TeleportMapModal.tsx';
import { MinimapHud } from './components/MinimapHud.tsx';
import { MapEditorHud } from './components/MapEditorHud.tsx';
import { MultiColorBoneEquipSvg } from './components/BlacksmithIcons.tsx';
import { NpcAvatarSvg, createDefaultAppearance } from './components/NpcAvatarSvg.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import {
  attachAndroidAppStateListener,
  attachAndroidBackButton,
} from './utils/androidBridge.ts';
import {
  clearCachesAndUnregisterSw,
  clearLocalGameCacheOnly,
  consumeBootStorageAuditNotice,
  reloadGameClean,
} from './utils/localStorageGuard.ts';

import { BlacksmithModal } from './components/BlacksmithModal.tsx';

const getRarityInfo = (rarity: unknown) =>
  RARITY_INFO[rarity as SkillRarity] ?? RARITY_INFO.common;

function getSubSkillBehaviorLabel(behavior: SubSkillBehaviorType): string {
  switch (behavior) {
    case 'homing_projectiles':
      return 'Truy đuổi';
    case 'flight_dash':
      return 'Phi hành';
    case 'aoe_summon':
      return 'Triệu hồi & AOE';
    case 'buff':
      return 'Cường hóa';
    default:
      return 'Chiêu phụ';
  }
}

function SkillIcon({ icon, className }: { icon: SkillTemplate['icon']; className?: string }) {
  switch (icon) {
    case 'wave':
      return <Swords className={className} />;
    case 'burst':
      return <Sparkles className={className} />;
    case 'bolt':
      return <Zap className={className} />;
    case 'snow':
      return <Snowflake className={className} />;
    case 'dagger':
      return <Sword className={className} />;
    case 'vortex':
      return <Orbit className={className} />;
    case 'blink':
      return <Crosshair className={className} />;
    case 'meteor':
      return <Flame className={className} />;
    case 'clone':
      return <Copy className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'wind':
      return <Wind className={className} />;
  }
}

function DragonHeadIcon({ className, active }: { className?: string; active?: boolean }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Swept-back dragon horns */}
      <path
        d="M11 10L6 4L14 7.5L18.5 3.5L17.5 9"
        stroke={active ? '#fde047' : '#fcd34d'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Main dragon head & snout silhouette */}
      <path
        d="M8.5 14C8.5 10.2 12 7.5 16.5 7.5C20.5 7.5 23.2 9.8 24.5 12.2L27.5 13.8L25.5 16.5L21 16.5L23.5 19.5L19.5 22.5L14 21.5L11.5 25.5L8 23.5L9.5 18.5C8.8 17 8.5 15.5 8.5 14Z"
        fill={active ? 'rgba(251, 191, 36, 0.34)' : 'rgba(251, 191, 36, 0.2)'}
        stroke={active ? '#fef08a' : '#fbbf24'}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Glowing dragon eye */}
      <circle cx="17.8" cy="12.5" r="1.45" fill="#fef08a" />
      {/* Jaw fang accent */}
      <path
        d="M22.2 16.5L21 18.5L19.5 16.5"
        stroke="#fef9c3"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SubSkillIcon({
  name,
  desc,
  behaviorType,
  className,
}: {
  name: string;
  desc: string;
  behaviorType: string;
  className?: string;
}) {
  const txt = `${name} ${desc}`.toLowerCase();
  if (txt.includes('băng') || txt.includes('sương') || txt.includes('tuyết') || txt.includes('lạnh')) {
    return <Snowflake className={`${className ?? ''} text-sky-300`} />;
  }
  if (
    behaviorType === 'flight_dash' ||
    txt.includes('cưỡi rồng') ||
    txt.includes('phi long') ||
    txt.includes('bay')
  ) {
    return <Wind className={`${className ?? ''} text-cyan-200`} />;
  }
  if (
    txt.includes('khống hạc') ||
    txt.includes('nam châm') ||
    txt.includes('hút') ||
    txt.includes('kéo') ||
    txt.includes('xoáy')
  ) {
    if (txt.includes('bảo vệ') || txt.includes('phản đòn') || txt.includes('tụ lực')) {
      return <Shield className={`${className ?? ''} text-amber-200`} />;
    }
    return <Orbit className={`${className ?? ''} text-violet-300`} />;
  }
  if (
    behaviorType === 'buff' ||
    txt.includes('tiềm long') ||
    txt.includes('bảo vệ') ||
    txt.includes('hộ thể')
  ) {
    return <Shield className={`${className ?? ''} text-emerald-300`} />;
  }
  if (
    txt.includes('kiến long') ||
    txt.includes('hình quạt') ||
    txt.includes('quét ngược') ||
    txt.includes('sau lưng') ||
    txt.includes('bái vĩ')
  ) {
    return <Swords className={`${className ?? ''} text-amber-300`} />;
  }
  if (
    behaviorType === 'homing_projectiles' ||
    txt.includes('song long') ||
    txt.includes('truy đuổi') ||
    txt.includes('truy kích')
  ) {
    return <Crosshair className={`${className ?? ''} text-orange-300`} />;
  }
  if (txt.includes('mưa') || txt.includes('long chiến') || txt.includes('sấm') || txt.includes('sét')) {
    return <Zap className={`${className ?? ''} text-yellow-300`} />;
  }
  return <Flame className={`${className ?? ''} text-amber-300`} />;
}

function EquipIcon({
  icon,
  boneColors,
  className,
}: {
  icon: EquipmentItem['icon'];
  boneColors?: BoneMaterialType[];
  className?: string;
}) {
  const boneKinds = [
    'sword',
    'long_sword',
    'great_sword',
    'spear',
    'bow',
    'axe',
    'staff',
    'shield',
    'heavy_shield',
    'book',
  ];
  if (boneColors && boneColors.length > 0 && boneKinds.includes(icon)) {
    return (
      <MultiColorBoneEquipSvg
        kind={icon as Parameters<typeof MultiColorBoneEquipSvg>[0]['kind']}
        boneColors={boneColors}
        className={className}
      />
    );
  }
  switch (icon) {
    case 'sword':
    case 'long_sword':
    case 'great_sword':
      return <Sword className={className} />;
    case 'spear':
      return <Crosshair className={className} />;
    case 'bow':
      return <Orbit className={className} />;
    case 'axe':
      return <Axe className={className} />;
    case 'staff':
      return <Wand2 className={className} />;
    case 'shield':
    case 'heavy_shield':
      return <Shield className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'armor':
      return <Shirt className={className} />;
    case 'helmet':
      return <Crown className={className} />;
    case 'cape':
      return <Shirt className={className} />;
    case 'ring':
      return <Gem className={className} />;
  }
}

function ItemVisualIcon({
  item,
  className,
  imageClassName,
}: {
  item: EquipmentItem;
  className?: string;
  imageClassName?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [assetTick, setAssetTick] = useState(0);
  const rawSrc = item.image ?? getDynamicVisualImageSrc(item.visual);
  const removeBg = shouldRemoveBgForVisual(item.visual);

  useEffect(() => {
    setImgFailed(false);
    if (!rawSrc) return;
    return onDynamicAssetLoaded(() => setAssetTick((t) => t + 1));
  }, [rawSrc]);

  if (rawSrc && !imgFailed) {
    const processed = assetTick >= 0 ? getDynamicSprite(rawSrc, removeBg) : null;
    const displaySrc = processed && processed.dataUrl ? processed.dataUrl : rawSrc;
    return (
      <img
        src={displaySrc}
        alt={item.name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`object-contain ${imageClassName ?? className ?? 'w-6 h-6'}`}
      />
    );
  }
  return (
    <span
      className="flex items-center justify-center w-full h-full"
      style={{ color: item.visual?.color ?? item.primaryColor }}
    >
      <EquipIcon icon={item.icon} boneColors={item.boneColors} className={className} />
    </span>
  );
}

function SimpleHeadIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="8.5" r="4.2" />
      <path d="M5.2 19.5c0-3.3 3-5.6 6.8-5.6s6.8 2.3 6.8 5.6" />
    </svg>
  );
}

function SimpleBackpackIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6" />
      <rect x="5" y="6" width="14" height="14.5" rx="3.2" />
      <path d="M5 11.2h14" />
      <rect x="9.5" y="13.5" width="5" height="3.5" rx="1" />
    </svg>
  );
}

function BoneIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z" />
    </svg>
  );
}

const BONE_META: {
  key: BoneMaterialType;
  label: string;
  color: string;
  border: string;
  bg: string;
  source: string;
}[] = [
  {
    key: 'white',
    label: 'Xương Trắng',
    color: '#f1f5f9',
    border: 'rgba(226, 232, 240, 0.36)',
    bg: 'rgba(241, 245, 249, 0.08)',
    source: 'Quái thường 10% · Tinh anh 20% · Boss Vàng/Đỏ 30%',
  },
  {
    key: 'blue',
    label: 'Xương Xanh',
    color: '#60a5fa',
    border: 'rgba(96, 165, 250, 0.45)',
    bg: 'rgba(59, 130, 246, 0.11)',
    source: 'Tinh anh 5% · Boss Vàng/Đỏ 30%',
  },
  {
    key: 'gold',
    label: 'Xương Vàng',
    color: '#facc15',
    border: 'rgba(250, 204, 21, 0.5)',
    bg: 'rgba(234, 179, 8, 0.12)',
    source: 'Boss Vàng 5% · Boss Đỏ 10%',
  },
  {
    key: 'red',
    label: 'Xương Đỏ',
    color: '#f87171',
    border: 'rgba(248, 113, 113, 0.52)',
    bg: 'rgba(239, 68, 68, 0.13)',
    source: 'Boss Đỏ 5% (rớt 10 phần/lần hạ)',
  },
];

function HeroPortrait({
  equippedGear,
  gender = 'male',
  appearance,
  framing = 'full',
  className = '',
}: {
  equippedGear: Record<EquipSlotKey, EquipmentItem | null>;
  gender?: CharacterGender;
  appearance?: CharacterAppearance;
  size?: number;
  framing?: 'full' | 'bust';
  className?: string;
}) {
  const svgApp = React.useMemo(
    () =>
      playerAppearanceToSvgAppearance(appearance, gender, equippedGear, {
        applyEquipment: true,
      }),
    [appearance, gender, equippedGear]
  );

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center bg-[#0d131c] ${className}`}
    >
      <NpcAvatarSvg
        appearance={svgApp}
        npcName=""
        dialogue=""
        className={
          framing === 'bust'
            ? 'w-full h-full object-contain scale-[1.68] translate-y-[26%] pointer-events-none select-none'
            : 'w-full h-full object-contain p-0.5 pointer-events-none select-none'
        }
      />
    </div>
  );
}

function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const EQUIP_SLOTS_ORDER: EquipSlotKey[] = [
  'leftHand',
  'rightHand',
  'armor',
  'helmet',
  'cape',
  'ring',
];

const STAT_META: { key: StatKey; label: string; desc: string; perPoint: string }[] = [
  { key: 'hp', label: 'HP', desc: 'Sinh lực tối đa', perPoint: '+120 HP' },
  { key: 'mp', label: 'MP', desc: 'Năng lượng tung kỹ năng', perPoint: '+25 MP' },
  { key: 'atk', label: 'ATK', desc: 'Sát thương đánh thường bằng kiếm', perPoint: '+6 ATK' },
  { key: 'int', label: 'INT', desc: 'Sức mạnh kỹ năng phép thuật', perPoint: '+6 INT' },
  { key: 'def', label: 'DEF', desc: 'Giảm sát thương nhận vào', perPoint: '+18 DEF' },
  { key: 'spd', label: 'SPD', desc: 'Tốc độ di chuyển', perPoint: '+18 SPD' },
];

const EMPTY_BONE_MATERIALS: Record<BoneMaterialType, number> = {
  white: 0,
  blue: 0,
  gold: 0,
  red: 0,
};

const EMPTY_GEAR_RECORD: Record<EquipSlotKey, EquipmentItem | null> = {
  leftHand: null,
  rightHand: null,
  armor: null,
  helmet: null,
  cape: null,
  ring: null,
};

const INITIAL_HUD: HudSnapshot = {
  hp: 2000,
  maxHp: 2000,
  mp: 200,
  maxMp: 200,
  level: 1,
  xp: 0,
  xpToNext: 100,
  statPoints: 0,
  effectiveStats: {
    hp: 2000,
    maxHp: 2000,
    mp: 200,
    maxMp: 200,
    atk: 30,
    int: 30,
    def: 200,
    spd: 320,
  },
  allocatedStats: { hp: 0, mp: 0, atk: 0, int: 0, def: 0, spd: 0 },
  kills: 0,
  dropsCollected: 0,
  aliveMonsters: 6,
  totalMonsters: 6,
  dashCooldownLeft: 0,
  dashMaxCooldown: 0.62,
  slots: [null, null, null, null, null],
  bookSlots: [null, null],
  heavyShieldActive: false,
  activeToggleSkillIds: [],
  maxSlots: MAX_SKILL_SLOTS,
  bag: [],
  equipment: [],
  equippedGear: EMPTY_GEAR_RECORD,
  equipBag: [],
  pendingOffer: null,
  pendingOffers: [],
  pendingQueueCount: 0,
  recentNotice: null,
  playerDead: false,
  viewMode: 'topdown',
  matchElapsed: 0,
  subBossSpawned: false,
  subBossAlive: false,
  subBossCountdown: 180,
  bossSpawned: false,
  bossAlive: false,
  bossCountdown: 300,
  boneAuraActive: false,
  soulUsed: 0,
  soulMax: 20,
  deadMinionsCount: 0,
  recalledMinionsCount: 0,
  activeMinionsCount: 0,
  resurrectMpCost: 0,
  minions: [],
  zone: 'citadel',
  isSafeZone: true,
  cameraFreePan: false,
  forgeResources: createInitialForgeResources(),
  boneMaterials: { white: 10, blue: 10, gold: 10, red: 10 },
  nearBlacksmith: false,
  forgeOpenSeq: 0,
  graveyardConquered: false,
  graveyardKilledCount: 0,
  graveyardTotalTargets: 100,
  graveyardSubBossDefeated: false,
  graveyardBossDefeated: false,
  graveyardFogPct: 0,
  cutscenePhase: 'none',
  cutsceneBanner: '',
  profession: 'adventurer',
  farmGateNotice: null,
  skillCastCounts: {},
  subSkillBindings: {},
  subSkillAutoCombo: {},
  subSkills: [],
  activeBuffs: [],
  shieldHp: 0,
  shieldMaxHp: 0,
  isFlying: false,
  nearBookshelf: false,
  bookshelfOpenSeq: 0,
  giangLongOwned: false,
  giangLongUltimateChargedSubs: [],
  giangLongUltimateReady: false,
  bookshelfSkills: [],
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ChibiGameEngine | null>(null);
  const {
    authReady,
    profileReady,
    user,
    characterProfile,
    signInWithGoogle: signIn,
    signOutAccount: signOut,
    cloudError: authError,
    quotaLimited,
    reportQuotaExceeded,
    updateCharacterProfile,
    fetchSave,
    pushSave,
    removeSave,
  } = useFirebase();
  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [giangLongExpanded, setGiangLongExpanded] = useState(false);
  const [coopState, setCoopState] = useState<{
    status: CoopConnectionStatus;
    players: OnlinePlayerSummary[];
    chat: WorldChatMessage[];
  }>({ status: 'disconnected', players: [], chat: [] });
  const [signingIn, setSigningIn] = useState(false);
  const equippedGearRef = useRef(hud.equippedGear);
  equippedGearRef.current = hud.equippedGear;
  const loadedUidRef = useRef<string | null>(null);
  const lastSavedSigRef = useRef<string>('');
  const saveTimerRef = useRef<number | null>(null);

  const handleManualCloudSave = useCallback(async () => {
    if (!user || !user.emailVerified || !engineRef.current) return false;
    const payload = engineRef.current.exportCloudSave();
    const sig = computeSaveSignature(payload);
    const ok = await pushSave(payload);
    if (ok) {
      lastSavedSigRef.current = sig;
    }
    return ok;
  }, [user, pushSave]);

  const handleManualCloudLoad = useCallback(async () => {
    if (!user || !user.emailVerified || !engineRef.current) return false;
    const remote = await fetchSave();
    if (!remote) return false;
    engineRef.current.applyCloudSave(remote);
    lastSavedSigRef.current = computeSaveSignature(engineRef.current.exportCloudSave());
    return true;
  }, [user, fetchSave]);

  const handleManualCloudDelete = useCallback(async () => {
    if (!user || !user.emailVerified) return false;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const ok = await removeSave();
    if (ok && engineRef.current) {
      lastSavedSigRef.current = computeSaveSignature(engineRef.current.exportCloudSave());
    }
    return ok;
  }, [user, removeSave]);

  useEffect(() => {
    void loadItemsCatalog();
  }, []);

  const [bootRepairNotice, setBootRepairNotice] = useState<string | null>(null);
  const [resetCacheConfirmOpen, setResetCacheConfirmOpen] = useState(false);
  const [resettingCache, setResettingCache] = useState(false);

  useEffect(() => {
    const notice = consumeBootStorageAuditNotice();
    if (!notice) return;
    setBootRepairNotice(notice);
    const timer = window.setTimeout(() => {
      setBootRepairNotice((prev) => (prev === notice ? null : prev));
    }, 5500);
    return () => window.clearTimeout(timer);
  }, []);

  const handleConfirmResetLocalCache = useCallback(async () => {
    if (resettingCache) return;
    setResettingCache(true);
    clearLocalGameCacheOnly();
    await clearCachesAndUnregisterSw();
    await reloadGameClean();
  }, [resettingCache]);

  // Auto-load cloud save once per sign-in session
  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified) {
      loadedUidRef.current = null;
      lastSavedSigRef.current = '';
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      return;
    }
    if (!profileReady) return;
    if (loadedUidRef.current === user.uid) return;
    loadedUidRef.current = user.uid;

    let cancelled = false;
    void (async () => {
      const remote = await fetchSave();
      if (cancelled || !engineRef.current) return;
      if (remote) {
        engineRef.current.applyCloudSave(remote);
        lastSavedSigRef.current = computeSaveSignature(engineRef.current.exportCloudSave());
      } else {
        // Record baseline signature so initial idle state doesn't trigger an unnecessary write
        lastSavedSigRef.current = computeSaveSignature(engineRef.current.exportCloudSave());
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, profileReady, user, fetchSave]);

  // Connect/disconnect real-time Co-op shared world channel based on verified Google profile
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (user && user.emailVerified && profileReady && characterProfile && !quotaLimited && !DEV_DISABLE_CLOUD_SAVE) {
      engine.connectCoop(
        user.uid,
        characterProfile.characterName,
        characterProfile.gender,
        characterProfile.appearance
      );
    } else {
      engine.disconnectCoop();
    }
  }, [user, profileReady, characterProfile, quotaLimited, phase]);

  // Keep conquest-completion save callback bound to latest authenticated pushSave
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setOnConquestComplete(() => {
      if (user && user.emailVerified && profileReady && !DEV_DISABLE_CLOUD_SAVE) {
        void pushSave(engine.exportCloudSave());
      }
    });
  }, [user, profileReady, pushSave]);

  // Debounced quota-efficient cloud save on meaningful gameplay progression (never per frame/drag)
  useEffect(() => {
    if (DEV_DISABLE_CLOUD_SAVE || phase !== 'playing' || !user || !user.emailVerified || !profileReady || !engineRef.current) return;
    if (loadedUidRef.current !== user.uid) return;

    const snapshot = engineRef.current.exportCloudSave();
    const sig = computeSaveSignature(snapshot);
    if (!lastSavedSigRef.current) {
      lastSavedSigRef.current = sig;
      return;
    }
    if (sig === lastSavedSigRef.current) return;

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      if (!engineRef.current) return;
      const latest = engineRef.current.exportCloudSave();
      const latestSig = computeSaveSignature(latest);
      if (latestSig === lastSavedSigRef.current) return;
      void pushSave(latest).then((ok) => {
        if (ok) lastSavedSigRef.current = latestSig;
      });
    }, 4000);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [
    phase,
    profileReady,
    user,
    pushSave,
    hud.level,
    hud.xp,
    hud.statPoints,
    hud.kills,
    hud.dropsCollected,
    hud.zone,
    hud.boneMaterials,
    hud.forgeResources,
    hud.equippedGear,
    hud.equipBag,
    hud.slots,
    hud.bag,
    hud.minions.length,
    hud.soulUsed,
  ]);

  // Area name notification banner (displays for 3s then fades away smoothly)
  const [zoneBanner, setZoneBanner] = useState<{
    title: string;
    subtitle: string;
    zone: 'citadel' | 'farm' | 'smithy' | 'training' | 'graveyard' | 'custom';
    fading: boolean;
  } | null>(null);

  useEffect(() => {
    if (phase !== 'playing') {
      setZoneBanner(null);
      return;
    }

    const currentZone = hud.zone;
    setZoneBanner({
      title:
        currentZone === 'citadel'
          ? 'Tòa Thành'
          : currentZone === 'training'
            ? 'Phòng Tập Luyện'
            : currentZone === 'farm'
              ? 'Farm (Nông Trại)'
              : currentZone === 'smithy'
                ? 'Thợ Rèn'
                : currentZone === 'custom'
                  ? 'Map Trống'
                  : 'Nghĩa Trang',
      subtitle:
        currentZone === 'citadel'
          ? 'Khu vực an toàn'
          : currentZone === 'training'
            ? 'Thử nghiệm kỹ năng & Người rơm bất tử'
            : currentZone === 'farm'
              ? 'Khu vực canh tác & chăn nuôi'
              : currentZone === 'smithy'
                ? 'Hang động cửa ngõ khai thác'
                : currentZone === 'custom'
                  ? 'Bản đồ tự thiết kế'
                  : 'Khu vực chiến đấu',
      zone: currentZone,
      fading: false,
    });

    const fadeTimer = setTimeout(() => {
      setZoneBanner((prev) => (prev ? { ...prev, fading: true } : null));
    }, 3000);

    const hideTimer = setTimeout(() => {
      setZoneBanner(null);
    }, 3700);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [hud.zone, phase]);

  // Separate UI panels
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [equipOpen, setEquipOpen] = useState(false);
  const [summonManagerOpen, setSummonManagerOpen] = useState(false);
  const [forgetConfirm, setForgetConfirm] = useState<{
    skillId: SkillId;
    skillName: string;
    step: 1 | 2;
  } | null>(null);
  const forgetConfirmRef = useRef(forgetConfirm);
  forgetConfirmRef.current = forgetConfirm;
  const [bagTab, setBagTab] = useState<'equip' | 'materials'>('equip');
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookTargetSlot, setBookTargetSlot] = useState<0 | 1 | null>(null);
  const [bookMsg, setBookMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [forgeOpen, setForgeOpen] = useState(false);
  const [bookshelfOpen, setBookshelfOpen] = useState(false);
  const lastBookshelfSeqRef = useRef(0);
  const [appearanceModalOpen, setAppearanceModalOpen] = useState(false);
  const [teleportModalOpen, setTeleportModalOpen] = useState(false);
  const [mapEditorOpen, setMapEditorOpen] = useState(false);
  const [editorTouchMode, setEditorTouchMode] = useState<'draw' | 'pan'>('draw');
  const [editorBrush, setEditorBrush] = useState<EditorBrush>({
    tool: 'tree',
    variant: 'green_tree',
    portalTarget: 'citadel',
  });
  const mapEditorOpenRef = useRef(mapEditorOpen);
  mapEditorOpenRef.current = mapEditorOpen;
  const editorTouchModeRef = useRef(editorTouchMode);
  editorTouchModeRef.current = editorTouchMode;
  const lastForgeSeqRef = useRef(0);
  const [previewSkillId, setPreviewSkillId] = useState<SkillId | null>(null);
  const [selectedSubSkillId, setSelectedSubSkillId] = useState<string | null>(null);
  const [offerPreviewUid, setOfferPreviewUid] = useState<string | null>(null);
  const [offerReplayToken, setOfferReplayToken] = useState(0);
  const [replaceOfferUid, setReplaceOfferUid] = useState<string | null>(null);
  const [previewReplayToken, setPreviewReplayToken] = useState(0);
  const [manualEditorState, setManualEditorState] = useState<{
    mode: 'create' | 'edit';
    initialManual: CustomManualJson | null;
  } | null>(null);
  const [manualNotice, setManualNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const manualImportRef = useRef<HTMLInputElement | null>(null);
  const [githubSyncOpen, setGithubSyncOpen] = useState(false);

  // Touch drag look state (for mobile/tablet first-person camera)
  const lookDragRef = useRef<{ active: boolean; id: number | null }>({ active: false, id: null });

  // Multi-touch Pinch-to-Zoom & 1-Finger Free-Pan camera state (canvas only)
  const touchPointsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const tapCheckRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const pinchDistRef = useRef<number | null>(null);
  const editorPinchMidRef = useRef<{ x: number; y: number } | null>(null);
  const editorHadMultiTouchRef = useRef(false);
  const editorPendingTouchRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    committed: boolean;
  } | null>(null);
  const editorPaintingRef = useRef<{ active: boolean; id: number | null }>({
    active: false,
    id: null,
  });
  const middlePanRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  // Drag-to-aim AoE skill placement state
  const skillDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    slotIndex: number;
    startX: number;
    startY: number;
    dragging: boolean;
    cancelled: boolean;
  }>({
    active: false,
    pointerId: null,
    slotIndex: -1,
    startX: 0,
    startY: 0,
    dragging: false,
    cancelled: false,
  });
  const cancelZoneRef = useRef<HTMLDivElement | null>(null);
  const [dragUi, setDragUi] = useState<{ slotIndex: number; cancelled: boolean } | null>(null);

  // Mobile virtual joystick state
  const joyRef = useRef<{ active: boolean; id: number | null; ox: number; oy: number }>({
    active: false,
    id: null,
    ox: 0,
    oy: 0,
  });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  // Unified mouse/touch Drag & Drop + double-tap state for Backpack & Equipment modal
  const [selectedGear, setSelectedGear] = useState<{
    source: 'bag' | 'equip';
    item: EquipmentItem;
  } | null>(null);
  const [selectedBone, setSelectedBone] = useState<BoneMaterialType | null>(null);
  const [gearDrag, setGearDrag] = useState<{
    source: 'bag' | 'equip';
    item: EquipmentItem;
    x: number;
    y: number;
    overEquipSlot: EquipSlotKey | null;
    overBag: boolean;
  } | null>(null);
  const gearDragRef = useRef<{
    source: 'bag' | 'equip';
    item: EquipmentItem;
    pointerId: number;
    startX: number;
    startY: number;
    dragging: boolean;
    overEquipSlot: EquipSlotKey | null;
    overBag: boolean;
  } | null>(null);
  const lastGearTapRef = useRef<{ uid: string; time: number } | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      __GAME_BOOTED__?: boolean;
      __bootWatchdogTimer?: number;
    };
    win.__GAME_BOOTED__ = true;
    if (typeof win.__bootWatchdogTimer === 'number') {
      window.clearTimeout(win.__bootWatchdogTimer);
      win.__bootWatchdogTimer = undefined;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ChibiGameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engine.setOnOnlineStateChange((state) => {
      setCoopState(state);
    });
    engine.setOnQuotaExceeded(() => {
      reportQuotaExceeded();
    });
    engineRef.current = engine;
    engine.startLoop();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (mapEditorOpenRef.current) {
        if (e.code === 'Escape') {
          setMapEditorOpen(false);
        }
        return;
      }
      if ((e.code === 'KeyB' || e.code === 'KeyK') && !e.repeat) {
        setSkillsOpen((prev) => !prev);
        setStatsOpen(false);
        setEquipOpen(false);
        setSummonManagerOpen(false);
        setTeleportModalOpen(false);
        return;
      }
      if (e.code === 'KeyC' && !e.repeat) {
        setStatsOpen((prev) => !prev);
        setSkillsOpen(false);
        setEquipOpen(false);
        setSummonManagerOpen(false);
        setTeleportModalOpen(false);
        return;
      }
      if (e.code === 'KeyI' && !e.repeat) {
        setEquipOpen((prev) => !prev);
        setSkillsOpen(false);
        setStatsOpen(false);
        setSummonManagerOpen(false);
        setTeleportModalOpen(false);
        return;
      }
      if (e.code === 'KeyV' && !e.repeat) {
        if (engine.hasSubSkillBound('V')) {
          engine.setKey(e.code, true);
          return;
        }
        engine.toggleViewMode();
        return;
      }
      if (e.code === 'KeyR' && !e.repeat) {
        engine.resetWorld(true);
        return;
      }
      if (e.code === 'Escape') {
        if (skillDragRef.current.active) {
          skillDragRef.current.active = false;
          skillDragRef.current.pointerId = null;
          skillDragRef.current.dragging = false;
          engine.clearSkillDragAim();
          setDragUi(null);
          return;
        }
        if (forgetConfirmRef.current !== null) {
          setForgetConfirm(null);
          return;
        }
        setSkillsOpen(false);
        setStatsOpen(false);
        setEquipOpen(false);
        setSummonManagerOpen(false);
        setTeleportModalOpen(false);
        setBookshelfOpen(false);
        setForgeOpen((prev) => {
          if (prev) engine.markBlacksmithClosed();
          return false;
        });
        return;
      }
      engine.setKey(e.code, true);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      engine.setKey(e.code, false);
    };

    const handleBlur = () => {
      engine.clearKeys();
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.setOnOnlineStateChange(undefined);
      engine.disconnectCoop();
      engine.stopLoop();
      engineRef.current = null;
    };
  }, []);

  // Auto-open Blacksmith Forge when the player steps onto the entrance rug in the Citadel
  useEffect(() => {
    if (hud.forgeOpenSeq > lastForgeSeqRef.current) {
      lastForgeSeqRef.current = hud.forgeOpenSeq;
      setSkillsOpen(false);
      setStatsOpen(false);
      setEquipOpen(false);
      setSummonManagerOpen(false);
      setForgeOpen(true);
      setAppearanceModalOpen(false);
    }
  }, [hud.forgeOpenSeq]);

  // Auto-open Kệ Sách Võ Công when player taps the bookshelf prop in Training Room
  useEffect(() => {
    const seq = hud.bookshelfOpenSeq ?? 0;
    if (seq > lastBookshelfSeqRef.current) {
      lastBookshelfSeqRef.current = seq;
      setSkillsOpen(false);
      setStatsOpen(false);
      setEquipOpen(false);
      setSummonManagerOpen(false);
      setForgeOpen(false);
      setAppearanceModalOpen(false);
      setTeleportModalOpen(false);
      setBookshelfOpen(true);
    }
  }, [hud.bookshelfOpenSeq]);

  const anyModalOpen =
    skillsOpen ||
    statsOpen ||
    equipOpen ||
    forgeOpen ||
    bookshelfOpen ||
    appearanceModalOpen ||
    teleportModalOpen ||
    summonManagerOpen ||
    bookModalOpen ||
    manualEditorState !== null ||
    githubSyncOpen ||
    forgetConfirm !== null;

  // Auto-close teleport mini-map if Thánh Kiếm Thiên Thần is unequipped
  useEffect(() => {
    if (!hud.angelSwordEquipped && teleportModalOpen) {
      setTeleportModalOpen(false);
    }
  }, [hud.angelSwordEquipped, teleportModalOpen]);

  // Sync Map Editor active mode to game engine
  useEffect(() => {
    engineRef.current?.setMapEditorActive(mapEditorOpen);
    if (mapEditorOpen) {
      editorPaintingRef.current = { active: false, id: null };
      editorPendingTouchRef.current = null;
      editorHadMultiTouchRef.current = false;
      editorPinchMidRef.current = null;
      touchPointsRef.current.clear();
      pinchDistRef.current = null;
      engineRef.current?.setEditorBrush(editorBrush);
    } else {
      editorPendingTouchRef.current = null;
      editorHadMultiTouchRef.current = false;
      setEditorTouchMode('draw');
    }
  }, [mapEditorOpen]);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const anyModalOpenRef = useRef(anyModalOpen);
  anyModalOpenRef.current = anyModalOpen;

  // Non-passive native touch & gesture guard on the map canvas:
  // Blocks default browser pinch-zoom/scroll and cleanly separates 1-finger vs 2-finger gestures in Map Editor.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getLocal = (t: Touch) => {
      const rect = canvas.getBoundingClientRect();
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (phaseRef.current !== 'playing' || anyModalOpenRef.current) return;
      if (e.touches.length >= 2 || mapEditorOpenRef.current) {
        if (e.cancelable) e.preventDefault();
      }
      if (!mapEditorOpenRef.current) return;

      if (e.touches.length >= 2) {
        editorHadMultiTouchRef.current = true;
        editorPendingTouchRef.current = null;
        editorPaintingRef.current = { active: false, id: null };
        const p0 = getLocal(e.touches[0]);
        const p1 = getLocal(e.touches[1]);
        pinchDistRef.current = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        editorPinchMidRef.current = {
          x: (p0.x + p1.x) * 0.5,
          y: (p0.y + p1.y) * 0.5,
        };
        return;
      }

      if (e.touches.length === 1 && !editorHadMultiTouchRef.current) {
        const p0 = getLocal(e.touches[0]);
        pinchDistRef.current = null;
        editorPinchMidRef.current = null;
        editorPendingTouchRef.current = {
          startX: p0.x,
          startY: p0.y,
          lastX: p0.x,
          lastY: p0.y,
          committed: false,
        };
        engineRef.current?.updateEditorHoverAtScreen(p0.x, p0.y);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (phaseRef.current !== 'playing' || anyModalOpenRef.current) return;
      if (e.touches.length >= 2 || mapEditorOpenRef.current) {
        if (e.cancelable) e.preventDefault();
      }
      if (!mapEditorOpenRef.current) return;

      if (e.touches.length >= 2) {
        editorHadMultiTouchRef.current = true;
        editorPendingTouchRef.current = null;
        editorPaintingRef.current = { active: false, id: null };
        const p0 = getLocal(e.touches[0]);
        const p1 = getLocal(e.touches[1]);
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (p0.y + p1.y) * 0.5;
        if (editorPinchMidRef.current) {
          const mdx = midX - editorPinchMidRef.current.x;
          const mdy = midY - editorPinchMidRef.current.y;
          if (Math.hypot(mdx, mdy) > 0.1) {
            engineRef.current?.panCameraBy(mdx, mdy);
          }
        }
        if (pinchDistRef.current !== null && pinchDistRef.current > 8 && dist > 8) {
          engineRef.current?.zoomBy(dist / pinchDistRef.current, midX, midY);
        }
        editorPinchMidRef.current = { x: midX, y: midY };
        pinchDistRef.current = dist;
        return;
      }

      if (e.touches.length === 1 && !editorHadMultiTouchRef.current) {
        const p = getLocal(e.touches[0]);
        const pending = editorPendingTouchRef.current;
        if (!pending) {
          editorPendingTouchRef.current = {
            startX: p.x,
            startY: p.y,
            lastX: p.x,
            lastY: p.y,
            committed: false,
          };
          return;
        }
        if (editorTouchModeRef.current === 'pan') {
          const dx = p.x - pending.lastX;
          const dy = p.y - pending.lastY;
          pending.lastX = p.x;
          pending.lastY = p.y;
          pending.committed = true;
          if (Math.hypot(dx, dy) > 0.1) {
            engineRef.current?.panCameraBy(dx, dy);
          }
          return;
        }

        if (!pending.committed && Math.hypot(p.x - pending.startX, p.y - pending.startY) > 7) {
          pending.committed = true;
        }
        pending.lastX = p.x;
        pending.lastY = p.y;
        engineRef.current?.updateEditorHoverAtScreen(p.x, p.y);
        if (pending.committed) {
          engineRef.current?.applyEditorBrushAtScreen(p.x, p.y);
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!mapEditorOpenRef.current) return;
      if (e.cancelable) e.preventDefault();

      if (
        e.type === 'touchend' &&
        e.touches.length === 0 &&
        editorTouchModeRef.current === 'draw' &&
        !editorHadMultiTouchRef.current &&
        editorPendingTouchRef.current &&
        !editorPendingTouchRef.current.committed &&
        phaseRef.current === 'playing' &&
        !anyModalOpenRef.current
      ) {
        engineRef.current?.applyEditorBrushAtScreen(
          editorPendingTouchRef.current.lastX,
          editorPendingTouchRef.current.lastY
        );
      }

      if (e.touches.length >= 2) {
        const p0 = getLocal(e.touches[0]);
        const p1 = getLocal(e.touches[1]);
        pinchDistRef.current = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        editorPinchMidRef.current = {
          x: (p0.x + p1.x) * 0.5,
          y: (p0.y + p1.y) * 0.5,
        };
      } else {
        pinchDistRef.current = null;
        editorPinchMidRef.current = null;
      }

      if (e.touches.length === 0) {
        editorHadMultiTouchRef.current = false;
        editorPendingTouchRef.current = null;
        editorPaintingRef.current = { active: false, id: null };
      }
    };

    const preventGesture = (e: Event) => {
      if (phaseRef.current === 'playing') {
        e.preventDefault();
      }
    };

    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });
    canvas.addEventListener('gesturestart', preventGesture, { passive: false });
    canvas.addEventListener('gesturechange', preventGesture, { passive: false });
    canvas.addEventListener('gestureend', preventGesture, { passive: false });

    return () => {
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
      canvas.removeEventListener('touchcancel', handleTouchEnd);
      canvas.removeEventListener('gesturestart', preventGesture);
      canvas.removeEventListener('gesturechange', preventGesture);
      canvas.removeEventListener('gestureend', preventGesture);
    };
  }, []);

  // Pause game safely when any modal is open
  useEffect(() => {
    engineRef.current?.setPaused(anyModalOpen);
    if (anyModalOpen && skillDragRef.current.active) {
      skillDragRef.current.active = false;
      skillDragRef.current.pointerId = null;
      skillDragRef.current.dragging = false;
      engineRef.current?.clearSkillDragAim();
      setDragUi(null);
    }
    if (!skillsOpen) {
      setForgetConfirm(null);
    }
    if (!equipOpen) {
      gearDragRef.current = null;
      setGearDrag(null);
      setSelectedGear(null);
      setSelectedBone(null);
      setBookModalOpen(false);
    }
  }, [anyModalOpen, equipOpen, skillsOpen]);

  const modalStateRef = useRef({
    bookModalOpen,
    bookshelfOpen,
    forgetConfirm,
    skillsOpen,
    summonManagerOpen,
    equipOpen,
    statsOpen,
    forgeOpen,
    teleportModalOpen,
    anyModalOpen,
  });
  modalStateRef.current = {
    bookModalOpen,
    bookshelfOpen,
    forgetConfirm,
    skillsOpen,
    summonManagerOpen,
    equipOpen,
    statsOpen,
    forgeOpen,
    teleportModalOpen,
    anyModalOpen,
  };

  // Android hardware Back button closes topmost modal before minimizing app,
  // and visibility/appState listeners pause gameplay cleanly when sent to background.
  useEffect(() => {
    const detachBack = attachAndroidBackButton(() => {
      const m = modalStateRef.current;
      if (m.bookModalOpen) {
        setBookModalOpen(false);
        return true;
      }
      if (m.bookshelfOpen) {
        setBookshelfOpen(false);
        return true;
      }
      if (m.forgetConfirm) {
        setForgetConfirm(null);
        return true;
      }
      if (m.skillsOpen) {
        setSkillsOpen(false);
        return true;
      }
      if (m.summonManagerOpen) {
        setSummonManagerOpen(false);
        return true;
      }
      if (m.equipOpen) {
        setEquipOpen(false);
        return true;
      }
      if (m.statsOpen) {
        setStatsOpen(false);
        return true;
      }
      if (m.teleportModalOpen) {
        setTeleportModalOpen(false);
        return true;
      }
      if (m.forgeOpen) {
        setForgeOpen(false);
        return true;
      }
      return false;
    });

    const detachAppState = attachAndroidAppStateListener((isActive) => {
      if (!isActive) {
        engineRef.current?.clearKeys();
        engineRef.current?.setPaused(true);
      } else {
        engineRef.current?.setPaused(modalStateRef.current.anyModalOpen);
      }
    });

    const handleVisibility = () => {
      if (document.hidden) {
        engineRef.current?.clearKeys();
        engineRef.current?.setPaused(true);
      } else {
        engineRef.current?.setPaused(modalStateRef.current.anyModalOpen);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      detachBack();
      detachAppState();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Global Pointer tracking for smooth mouse & touch Drag & Drop inside Backpack modal
  useEffect(() => {
    if (!equipOpen) return;

    const hitTestDrop = (clientX: number, clientY: number) => {
      const elements = document.elementsFromPoint(clientX, clientY);
      let overEquipSlot: EquipSlotKey | null = null;
      let overBag = false;
      for (const el of elements) {
        if (!(el instanceof HTMLElement)) continue;
        const slotAttr = el.dataset.dropEquipSlot as EquipSlotKey | undefined;
        if (slotAttr && !overEquipSlot) {
          overEquipSlot = slotAttr;
        }
        if (el.dataset.dropBagZone === 'true') {
          overBag = true;
        }
      }
      return { overEquipSlot, overBag };
    };

    const onMove = (e: PointerEvent) => {
      const d = gearDragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      if (!d.dragging && dist > 8) {
        d.dragging = true;
      }
      if (!d.dragging) return;
      const { overEquipSlot, overBag } = hitTestDrop(e.clientX, e.clientY);
      d.overEquipSlot = overEquipSlot;
      d.overBag = overBag;
      setGearDrag({
        source: d.source,
        item: d.item,
        x: e.clientX,
        y: e.clientY,
        overEquipSlot,
        overBag,
      });
    };

    const onUp = (e: PointerEvent) => {
      const d = gearDragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      gearDragRef.current = null;
      setGearDrag(null);

      if (d.dragging) {
        const isHandItem = d.item.slot === 'leftHand' || d.item.slot === 'rightHand';
        const validDrop =
          d.overEquipSlot !== null &&
          (d.overEquipSlot === d.item.slot ||
            (isHandItem &&
              (d.overEquipSlot === 'leftHand' || d.overEquipSlot === 'rightHand')));
        if (d.source === 'bag' && validDrop && d.overEquipSlot) {
          engineRef.current?.equipGearItem(d.item.uid, d.overEquipSlot);
          setSelectedGear(null);
        } else if (d.source === 'equip' && d.overBag) {
          const placedSlot =
            (EQUIP_SLOTS_ORDER.find(
              (k) => equippedGearRef.current[k]?.uid === d.item.uid
            ) as EquipSlotKey | undefined) ?? d.item.slot;
          engineRef.current?.unequipGearSlot(placedSlot);
          setSelectedGear(null);
          setSelectedBone(null);
          setBagTab('equip');
        }
        return;
      }

      // Tap / double-tap handling
      const now = performance.now();
      const prev = lastGearTapRef.current;
      if (prev && prev.uid === d.item.uid && now - prev.time < 340) {
        lastGearTapRef.current = null;
        if (d.source === 'bag') {
          engineRef.current?.equipGearItem(d.item.uid);
        } else {
          const placedSlot =
            (EQUIP_SLOTS_ORDER.find(
              (k) => equippedGearRef.current[k]?.uid === d.item.uid
            ) as EquipSlotKey | undefined) ?? d.item.slot;
          engineRef.current?.unequipGearSlot(placedSlot);
        }
        setSelectedGear(null);
      } else {
        lastGearTapRef.current = { uid: d.item.uid, time: now };
        setSelectedBone(null);
        setBagTab('equip');
        setSelectedGear({ source: d.source, item: d.item });
      }
    };

    const onCancel = (e: PointerEvent) => {
      const d = gearDragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      gearDragRef.current = null;
      setGearDrag(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [equipOpen]);

  const startGearPointerDown = (
    e: React.PointerEvent<HTMLElement>,
    source: 'bag' | 'equip',
    item: EquipmentItem
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();
    gearDragRef.current = {
      source,
      item,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      dragging: false,
      overEquipSlot: null,
      overBag: false,
    };
  };

  // Global pointer tracking for drag-to-aim AoE skill placement
  useEffect(() => {
    const isOverCancel = (clientX: number, clientY: number) => {
      const el = cancelZoneRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const pad = 16;
      return (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      );
    };

    const handleGlobalMove = (e: PointerEvent) => {
      const d = skillDragRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      if (!d.dragging && moved > 12) {
        d.dragging = true;
      }
      if (!d.dragging) return;
      const cancelled = isOverCancel(e.clientX, e.clientY);
      d.cancelled = cancelled;
      setDragUi((prev) =>
        prev && prev.slotIndex === d.slotIndex && prev.cancelled === cancelled
          ? prev
          : { slotIndex: d.slotIndex, cancelled }
      );
      engineRef.current?.setSkillDragAim(e.clientX, e.clientY, d.slotIndex, cancelled);
    };

    const finishDrag = (e: PointerEvent, commit: boolean) => {
      const d = skillDragRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;
      const wasDragging = d.dragging;
      const slotIndex = d.slotIndex;
      d.active = false;
      d.pointerId = null;
      d.dragging = false;
      d.cancelled = false;
      setDragUi(null);
      if (commit) {
        if (wasDragging) {
          engineRef.current?.commitSkillDragAim();
        } else {
          engineRef.current?.castSlot(slotIndex);
        }
      } else {
        engineRef.current?.clearSkillDragAim();
      }
    };

    const handleGlobalUp = (e: PointerEvent) => finishDrag(e, true);
    const handleGlobalCancel = (e: PointerEvent) => finishDrag(e, false);

    window.addEventListener('pointermove', handleGlobalMove);
    window.addEventListener('pointerup', handleGlobalUp);
    window.addEventListener('pointercancel', handleGlobalCancel);
    return () => {
      window.removeEventListener('pointermove', handleGlobalMove);
      window.removeEventListener('pointerup', handleGlobalUp);
      window.removeEventListener('pointercancel', handleGlobalCancel);
    };
  }, []);

  const handleAoESlotPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, slotIndex: number, ready: boolean) => {
      e.stopPropagation();
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (!ready) return;
      skillDragRef.current = {
        active: true,
        pointerId: e.pointerId,
        slotIndex,
        startX: e.clientX,
        startY: e.clientY,
        dragging: false,
        cancelled: false,
      };
    },
    []
  );

  // Clear replace target if offer disappears
  useEffect(() => {
    if (replaceOfferUid && !hud.pendingOffers.some((s) => s.uid === replaceOfferUid)) {
      setReplaceOfferUid(null);
    }
  }, [hud.pendingOffers, replaceOfferUid]);

  const handleStartGuest = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const name = characterProfile?.characterName || 'Hiệp Sĩ';
    const gender: CharacterGender = characterProfile?.gender || 'male';
    const appearance = characterProfile?.appearance || DEFAULT_APPEARANCE_MALE;
    const profession: CharacterProfession = characterProfile?.profession || 'adventurer';
    engine.setCharacterIdentity(name, gender, appearance, false, profession);
    setPhase('playing');
    engine.startPlay();
  }, [characterProfile]);

  const handleStart = useCallback(() => {
    if (user && user.emailVerified && characterProfile) {
      engineRef.current?.setCharacterIdentity(
        characterProfile.characterName,
        characterProfile.gender,
        characterProfile.appearance,
        false,
        characterProfile.profession || 'adventurer'
      );
      if (!DEV_DISABLE_CLOUD_SAVE) {
        engineRef.current?.connectCoop(
          user.uid,
          characterProfile.characterName,
          characterProfile.gender,
          characterProfile.appearance
        );
      }
      setPhase('playing');
      engineRef.current?.startPlay();
      return;
    }
    handleStartGuest();
  }, [user, characterProfile, handleStartGuest]);

  const handleMandatorySignIn = useCallback(async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signIn();
    } finally {
      setSigningIn(false);
    }
  }, [signIn, signingIn]);

  const handleCreateCharacter = useCallback(
    async (
      name: string,
      gender: CharacterGender,
      appearance: CharacterAppearance,
      profession: CharacterProfession = 'adventurer'
    ) => {
      const ok = await updateCharacterProfile(name, gender, appearance, profession);
      if (!ok) {
        throw new Error('Không thể lưu hồ sơ nhân vật. Vui lòng thử lại.');
      }
      if (engineRef.current) {
        engineRef.current.setCharacterIdentity(name, gender, appearance, true, profession);
        if (user && !DEV_DISABLE_CLOUD_SAVE) {
          engineRef.current.connectCoop(user.uid, name, gender, appearance);
        }
      }
    },
    [updateCharacterProfile, user]
  );

  const handleEditAppearance = useCallback(
    async (
      name: string,
      gender: CharacterGender,
      appearance: CharacterAppearance,
      profession: CharacterProfession = 'adventurer'
    ) => {
      await handleCreateCharacter(name, gender, appearance, profession);
      setAppearanceModalOpen(false);
    },
    [handleCreateCharacter]
  );

  const handleRevive = useCallback(() => {
    engineRef.current?.startPlay();
  }, []);

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing' || anyModalOpen) return;
    if (!mapEditorOpen && hud.viewMode === 'firstperson') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    engineRef.current?.zoomBy(factor, e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    // Map Editor interaction mode: touch handled via non-passive TouchEvents; mouse supports brush or pan mode
    if (mapEditorOpen && phase === 'playing' && !anyModalOpen) {
      if (e.pointerType === 'touch') {
        return;
      }

      if (e.pointerType === 'mouse' && middlePanRef.current.active) {
        const dx = lx - middlePanRef.current.lastX;
        const dy = ly - middlePanRef.current.lastY;
        middlePanRef.current.lastX = lx;
        middlePanRef.current.lastY = ly;
        engineRef.current?.panCameraBy(dx, dy);
        return;
      }

      engineRef.current?.updateEditorHoverAtScreen(lx, ly);
      if (
        editorTouchModeRef.current === 'draw' &&
        editorPaintingRef.current.active &&
        (e.buttons & 1) !== 0
      ) {
        engineRef.current?.applyEditorBrushAtScreen(lx, ly);
      }
      return;
    }

    if (e.pointerType === 'touch' && phase === 'playing' && !anyModalOpen) {
      if (hud.viewMode === 'topdown' && touchPointsRef.current.has(e.pointerId)) {
        const prev = touchPointsRef.current.get(e.pointerId)!;
        const dx = lx - prev.x;
        const dy = ly - prev.y;
        touchPointsRef.current.set(e.pointerId, { x: lx, y: ly });

        if (touchPointsRef.current.size === 2) {
          const pts = Array.from(touchPointsRef.current.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const midX = (pts[0].x + pts[1].x) * 0.5;
          const midY = (pts[0].y + pts[1].y) * 0.5;
          if (pinchDistRef.current !== null && pinchDistRef.current > 8 && dist > 8) {
            engineRef.current?.zoomBy(dist / pinchDistRef.current, midX, midY);
          }
          pinchDistRef.current = dist;
        } else if (touchPointsRef.current.size === 1) {
          pinchDistRef.current = null;
          if (Math.hypot(dx, dy) > 0.2) {
            engineRef.current?.panCameraBy(dx, dy);
          }
        }
        return;
      }
    }

    if (e.pointerType === 'mouse' && middlePanRef.current.active) {
      const dx = lx - middlePanRef.current.lastX;
      const dy = ly - middlePanRef.current.lastY;
      middlePanRef.current.lastX = lx;
      middlePanRef.current.lastY = ly;
      engineRef.current?.panCameraBy(dx, dy);
      return;
    }

    const isDragging = lookDragRef.current.active || (e.buttons & 1) !== 0;
    engineRef.current?.setPointerScreen(lx, ly, isDragging);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing' || anyModalOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    // Map Editor pointer down
    if (mapEditorOpen) {
      if (e.pointerType === 'touch') {
        return;
      }

      if (
        e.button === 1 ||
        e.button === 2 ||
        (e.button === 0 && editorTouchModeRef.current === 'pan')
      ) {
        e.preventDefault();
        middlePanRef.current = { active: true, lastX: lx, lastY: ly };
        return;
      }
      if (e.button === 0) {
        editorPaintingRef.current = { active: true, id: e.pointerId };
        engineRef.current?.applyEditorBrushAtScreen(lx, ly);
      }
      return;
    }

    if (e.pointerType === 'touch') {
      tapCheckRef.current = { id: e.pointerId, x: lx, y: ly };
      if (hud.viewMode === 'firstperson') {
        lookDragRef.current = { active: true, id: e.pointerId };
        engineRef.current?.resetPointerDelta();
        engineRef.current?.setPointerScreen(lx, ly, true);
      } else {
        touchPointsRef.current.set(e.pointerId, { x: lx, y: ly });
        if (touchPointsRef.current.size === 2) {
          const pts = Array.from(touchPointsRef.current.values());
          pinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        } else {
          pinchDistRef.current = null;
        }
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore capture failures on unsupported platforms
        }
      }
      return;
    }

    engineRef.current?.setPointerScreen(lx, ly, true);
    if (e.button === 1) {
      e.preventDefault();
      middlePanRef.current = { active: true, lastX: lx, lastY: ly };
      return;
    }
    if (e.button === 2) {
      engineRef.current?.triggerDash();
    } else if (e.button === 0) {
      if (engineRef.current?.tryInteractNpcAtScreen(lx, ly)) {
        return;
      }
      engineRef.current?.setAttackHold(true);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (editorPaintingRef.current.id === e.pointerId) {
      editorPaintingRef.current = { active: false, id: null };
    }
    if (e.pointerType === 'touch') {
      if (mapEditorOpen) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      if (
        tapCheckRef.current &&
        tapCheckRef.current.id === e.pointerId &&
        touchPointsRef.current.size <= 1 &&
        Math.hypot(lx - tapCheckRef.current.x, ly - tapCheckRef.current.y) < 12 &&
        phase === 'playing' &&
        !anyModalOpen
      ) {
        engineRef.current?.tryInteractNpcAtScreen(lx, ly);
      }
      if (tapCheckRef.current?.id === e.pointerId) {
        tapCheckRef.current = null;
      }
      touchPointsRef.current.delete(e.pointerId);
      if (touchPointsRef.current.size < 2) {
        pinchDistRef.current = null;
        editorPinchMidRef.current = null;
      }
    }
    if (e.button === 0 || e.button === 1 || e.button === 2) {
      middlePanRef.current.active = false;
    }
    if (lookDragRef.current.id === e.pointerId) {
      lookDragRef.current = { active: false, id: null };
      engineRef.current?.resetPointerDelta();
    }
    engineRef.current?.setAttackHold(false);
  };

  const handleCanvasPointerLeave = () => {
    editorPaintingRef.current = { active: false, id: null };
    editorPinchMidRef.current = null;
    middlePanRef.current.active = false;
    lookDragRef.current = { active: false, id: null };
    engineRef.current?.clearEditorHover();
    engineRef.current?.resetPointerDelta();
    engineRef.current?.setAttackHold(false);
  };

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const ox = rect.left + rect.width / 2;
    const oy = rect.top + rect.height / 2;
    joyRef.current = { active: true, id: e.pointerId, ox, oy };
    e.currentTarget.setPointerCapture(e.pointerId);
    const dx = e.clientX - ox;
    const dy = e.clientY - oy;
    const maxR = 40;
    const dist = Math.hypot(dx, dy);
    const clamp = dist > maxR ? maxR / dist : 1;
    setJoyKnob({ x: dx * clamp, y: dy * clamp });
    engineRef.current?.setTouchMove((dx * clamp) / maxR, (dy * clamp) / maxR);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyRef.current.active || joyRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - joyRef.current.ox;
    const dy = e.clientY - joyRef.current.oy;
    const maxR = 40;
    const dist = Math.hypot(dx, dy);
    const clamp = dist > maxR ? maxR / dist : 1;
    setJoyKnob({ x: dx * clamp, y: dy * clamp });
    engineRef.current?.setTouchMove((dx * clamp) / maxR, (dy * clamp) / maxR);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    joyRef.current = { active: false, id: null, ox: 0, oy: 0 };
    setJoyKnob({ x: 0, y: 0 });
    engineRef.current?.setTouchMove(0, 0);
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (hud.mp / Math.max(1, hud.maxMp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const dashPct = Math.max(0, Math.min(100, (hud.dashCooldownLeft / Math.max(0.01, hud.dashMaxCooldown)) * 100));
  const coreSlots = hud.slots.slice(0, 3);
  const learnedCount = coreSlots.filter(Boolean).length;
  const permMinions = hud.minions.filter((m) => !m.isTemporary);
  const boundSubSkills = (['Z', 'X', 'V'] as const)
    .map((hotkey) => {
      const subId = hud.subSkillBindings?.[hotkey];
      if (!subId) return null;
      const entry = hud.subSkills?.find((s) => s.subSkill.id === subId && s.unlocked);
      return entry ? { hotkey, entry } : null;
    })
    .filter((x): x is { hotkey: SubSkillHotkey; entry: NonNullable<HudSnapshot['subSkills']>[number] } => x !== null);
  const giangLongSubEntries = (hud.subSkills ?? [])
    .filter((e) => e.parentSkillId === 'giang_long_thap_bat_chuong')
    .slice(0, 8);
  const giangLongChargedSet = new Set(hud.giangLongUltimateChargedSubs ?? []);
  const giangLongChargedCount = giangLongChargedSet.size;
  const giangLongReady = giangLongChargedCount >= 8;
  const showGiangLongBar = Boolean(hud.giangLongOwned && giangLongSubEntries.length > 0);
  const equippedBook = isSpellbookItem(hud.equippedGear.leftHand)
    ? hud.equippedGear.leftHand
    : isSpellbookItem(hud.equippedGear.rightHand)
      ? hud.equippedGear.rightHand
      : null;
  const hasNecromancy =
    hud.slots.some((s) => s?.skill.skillId === 'necromancy_summon') ||
    hud.bag.some((b) => b.skillId === 'necromancy_summon') ||
    Boolean(
      equippedBook?.inscribedSkills?.some((sk) => sk?.skillId === 'necromancy_summon')
    );
  const allLearnedSkills: OwnedSkill[] = (() => {
    const out: OwnedSkill[] = [];
    const seen = new Set<string>();
    for (const s of hud.slots) {
      if (s && !seen.has(s.skill.skillId)) {
        seen.add(s.skill.skillId);
        out.push(s.skill);
      }
    }
    for (const b of hud.bag) {
      if (!seen.has(b.skillId)) {
        seen.add(b.skillId);
        out.push(b);
      }
    }
    return out;
  })();
  const rightIs2H = isTwoHandedItem(hud.equippedGear.rightHand);
  const liveSelectedBook: { source: 'bag' | 'equip'; item: EquipmentItem } | null = (() => {
    if (!selectedGear || !isSpellbookItem(selectedGear.item)) return null;
    if (selectedGear.source === 'equip') {
      const found = EQUIP_SLOTS_ORDER.map((k) => hud.equippedGear[k]).find(
        (it) => it?.uid === selectedGear.item.uid
      );
      return found ? { source: 'equip', item: found } : null;
    }
    const found = hud.equipBag.find((it) => it.uid === selectedGear.item.uid);
    return found ? { source: 'bag', item: found } : null;
  })();

  const isFirstPerson = hud.viewMode === 'firstperson';

  return (
    <div
      className="relative h-screen h-dvh w-screen overflow-hidden bg-[#1b222a] select-none touch-none"
      style={{ touchAction: 'none' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Full-Viewport Live 2D / 2.5D First-Person Canvas */}
      <canvas
        ref={canvasRef}
        style={{ touchAction: 'none' }}
        onWheel={handleCanvasWheel}
        onPointerMove={handleCanvasPointerMove}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onPointerLeave={handleCanvasPointerLeave}
        className={`block h-full w-full touch-none ${
          isFirstPerson || (mapEditorOpen && editorTouchMode === 'pan')
            ? 'cursor-grab active:cursor-grabbing'
            : 'cursor-crosshair'
        }`}
      />

      {/* Live Title Overlay */}
      {phase === 'title' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d1216]/68 backdrop-blur-[3px] p-4">
          <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-9 max-w-2xl w-full rounded-2xl border border-amber-400/20 bg-[#141c22]/94 p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.68)]">
            <div className="relative shrink-0 w-40 h-40 sm:w-48 sm:h-48 flex items-center justify-center">
              <div className="pointer-events-none absolute inset-4 rounded-2xl bg-amber-500/20 blur-2xl" />
              <img
                src="/pwa-512x512.png"
                alt="Realm of Encounters"
                className="relative h-full w-full rounded-2xl border border-amber-400/35 object-cover shadow-[0_14px_30px_rgba(0,0,0,0.78)]"
              />
            </div>

            <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-3.5 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-slate-300">
                <span>Tòa Thành &amp; Nghĩa Trang</span>
                <span aria-hidden="true">·</span>
                <span>Trang bị 2 tay</span>
                <span aria-hidden="true">·</span>
                <span>Triệu hồi Linh hồn</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#f8f5ee] leading-tight">
                Realm of Encounters
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
                Bắt đầu hành trình tại Tòa Thành an toàn, rèn trang bị 5×5 từ 4 bậc nguyên liệu xương, mở rộng đội quân linh hồn và thách thức Boss Vàng cùng Boss Đỏ tại Ngôi Mộ Lớn.
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs text-slate-400 tabular-nums pt-0.5">
                <span>WASD / Joystick: Di chuyển</span>
                <span aria-hidden="true">·</span>
                <span>J: Chém</span>
                <span aria-hidden="true">·</span>
                <span>1–5: Kỹ năng</span>
                <span aria-hidden="true">·</span>
                <span>I: Balo</span>
              </div>

              <div className="mt-2 flex flex-col items-center sm:items-start gap-2.5 w-full">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <button
                    type="button"
                    onClick={handleStart}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 via-rose-600 to-amber-600 px-7 text-sm font-semibold text-white hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-lg shadow-rose-950/40 cursor-pointer"
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>{user && characterProfile ? 'Vào Tòa Thành' : 'Chơi Thử Nghiệm Ngay'}</span>
                  </button>

                  {user && characterProfile ? (
                    <span className="text-xs text-slate-300 px-1">
                      <strong className={characterProfile.gender === 'female' ? 'text-pink-200' : 'text-sky-200'}>
                        {characterProfile.characterName}
                      </strong>{' '}
                      ({characterProfile.gender === 'female' ? 'Nữ' : 'Nam'})
                    </span>
                  ) : !user || !user.emailVerified ? (
                    <button
                      type="button"
                      onClick={() => void handleMandatorySignIn()}
                      disabled={signingIn}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1b242d]/90 px-4 text-sm font-medium text-slate-200 hover:bg-[#24303c] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="w-4 h-4 text-sky-300 shrink-0" />
                      <span>{signingIn ? 'Đang đăng nhập...' : 'Đăng nhập Google (Tùy chọn)'}</span>
                    </button>
                  ) : null}

                  <PWAInstallButton />
                  {user && (
                    <CloudAccountBar
                      variant="title"
                      onManualSave={handleManualCloudSave}
                      onManualLoad={handleManualCloudLoad}
                      onDeleteSave={handleManualCloudDelete}
                    />
                  )}
                </div>

                <div className="w-full pt-1 flex flex-col items-center sm:items-start gap-1">
                  <div className="inline-flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
                    <span className="inline-block h-2 w-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                    <span>Chế độ thử nghiệm: Đã tắt lưu đám mây Firestore (Dữ liệu tạm trong phiên chơi)</span>
                  </div>
                  {authError && (
                    <p className="text-xs text-rose-400">{authError}</p>
                  )}
                </div>
              </div>
              {quotaLimited && (
                <p className="text-xs font-medium text-amber-300/95">
                  Đang chơi Offline (Hết hạn mức máy chủ) — tiến trình tự động lưu trên máy.
                </p>
              )}
            </div>
          </div>

          {bootRepairNotice && (
            <div
              role="status"
              aria-live="polite"
              className="fixed top-[max(12px,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 max-w-[min(92vw,460px)] rounded-xl border border-amber-400/35 bg-[#161e26]/95 px-3.5 py-2.5 text-xs text-amber-100 shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md"
            >
              <RotateCcw className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="leading-snug">{bootRepairNotice}</span>
              <button
                type="button"
                onClick={() => setBootRepairNotice(null)}
                aria-label="Đóng thông báo"
                className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] right-[max(12px,env(safe-area-inset-right))] z-40 flex flex-col items-end gap-2">
            {resetCacheConfirmOpen && (
              <div
                role="dialog"
                aria-label="Xác nhận làm mới dữ liệu"
                className="w-[264px] rounded-xl border border-white/15 bg-[#141c22]/96 p-3.5 text-left shadow-[0_18px_42px_rgba(0,0,0,0.65)] backdrop-blur-md space-y-2.5"
              >
                <p className="text-xs font-semibold text-[#f8f5ee]">
                  Làm mới bộ nhớ tạm trên máy?
                </p>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Chỉ xóa dữ liệu tạm của game trên trình duyệt này. Tiến trình đã lưu trên Cloud vẫn được giữ nguyên.
                </p>
                <div className="flex items-center justify-end gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={resettingCache}
                    onClick={() => setResetCacheConfirmOpen(false)}
                    className="min-h-[34px] rounded-lg border border-white/14 bg-white/5 px-3 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={resettingCache}
                    onClick={() => void handleConfirmResetLocalCache()}
                    className="min-h-[34px] rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    {resettingCache ? 'Đang làm mới...' : 'Xóa & tải lại'}
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setResetCacheConfirmOpen((prev) => !prev)}
              disabled={resettingCache}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#141c22]/88 px-3 text-xs font-medium text-slate-300 hover:border-amber-400/45 hover:text-[#f8f5ee] hover:bg-[#1a242c]/95 active:scale-[0.98] transition-all backdrop-blur-md shadow-[0_8px_22px_rgba(0,0,0,0.45)] cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RotateCcw className={`w-3.5 h-3.5 text-amber-300 shrink-0 ${resettingCache ? 'animate-spin' : ''}`} />
              <span>{resettingCache ? 'Đang làm mới...' : 'Làm mới dữ liệu'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mandatory Character Creation Screen after Google Sign-In */}
      {user && user.emailVerified && profileReady && !characterProfile && (
        <CharacterCreatorModal
          defaultName={user.displayName ?? ''}
          onConfirm={handleCreateCharacter}
          onSignOut={() => void signOut()}
        />
      )}

      {/* Active Play Minimal HUD */}
      {phase === 'playing' && !mapEditorOpen && (
        <>
          {/* TOP-LEFT: Compact Hero Status Frame (Avatar, Level, HP, MP, EXP, Monsters/Kills) */}
          <div className="fixed top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 flex flex-col items-start">
            <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#121820]/88 p-1.5 sm:px-2 sm:py-1.5 backdrop-blur-md">
              <HeroPortrait
                equippedGear={hud.equippedGear}
                gender={characterProfile?.gender ?? 'male'}
                appearance={characterProfile?.appearance}
                size={40}
                framing="bust"
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-md border border-white/12 shrink-0"
              />
              <div className="min-w-[128px] sm:min-w-[148px] space-y-0.5">
                <div className="flex items-baseline justify-between gap-2 text-[10px] sm:text-[11px] tabular-nums whitespace-nowrap leading-tight">
                  <span className="font-semibold text-[#f8f5ee]">Cấp {hud.level}</span>
                  <span className="font-mono text-rose-200">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full bg-rose-500 transition-[width] duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <div className="flex items-baseline justify-between gap-2 text-[9px] sm:text-[10px] tabular-nums whitespace-nowrap leading-tight">
                  <span className="text-sky-200 font-mono">
                    MP {hud.mp}/{hud.maxMp}
                  </span>
                  <span className="text-slate-400">
                    Q {hud.aliveMonsters} · H {hud.kills}
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-150"
                    style={{ width: `${mpPct}%` }}
                  />
                </div>
                <div className="h-[3px] w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full bg-amber-400 transition-[width] duration-150"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Active Shield HP & Buff Countdown Strip */}
            {((hud.shieldHp ?? 0) > 0 || (hud.activeBuffs?.length ?? 0) > 0 || hud.isFlying) && (
              <div className="mt-1.5 flex flex-col gap-1 w-[198px] sm:w-[218px] pointer-events-none">
                {(hud.shieldHp ?? 0) > 0 && (
                  <div className="rounded-md border border-cyan-400/35 bg-[#0f1722]/86 px-2 py-1 backdrop-blur-md">
                    <div className="flex items-center justify-between text-[10px] font-semibold tabular-nums text-cyan-200 leading-tight">
                      <span>Giáp ảo</span>
                      <span className="font-mono">
                        {Math.round(hud.shieldHp ?? 0)}/{Math.round(Math.max(1, hud.shieldMaxHp ?? 1))}
                      </span>
                    </div>
                    <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
                      <div
                        className="h-full bg-cyan-400 transition-[width] duration-150"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, ((hud.shieldHp ?? 0) / Math.max(1, hud.shieldMaxHp ?? 1)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {hud.isFlying && (
                  <div className="rounded-md border border-sky-400/35 bg-[#0f1722]/86 px-2 py-0.5 text-[10px] font-semibold text-sky-200 backdrop-blur-md">
                    Phi hành · Đang lướt trên không
                  </div>
                )}

                {(hud.activeBuffs ?? []).slice(0, 5).map((buff) => {
                  const pct = Math.min(100, Math.max(0, (buff.life / Math.max(0.1, buff.maxLife)) * 100));
                  const extraTag =
                    buff.buffKind === 'counter'
                      ? 'Phản kích'
                      : buff.buffKind === 'unstoppable' || buff.unstoppable
                        ? 'Bá thể'
                        : buff.buffKind === 'block'
                          ? 'Đỡ đòn'
                          : buff.buffKind === 'reflect'
                            ? `Phản ${Math.round(buff.reflectPct ?? 0)}%`
                            : buff.buffKind === 'haste'
                              ? `Tốc +${Math.round(buff.spdPct ?? 0)}%`
                              : buff.buffKind === 'shield' && (buff.shieldHp ?? 0) > 0
                                ? `${Math.round(buff.shieldHp ?? 0)}`
                                : '';
                  return (
                    <div
                      key={buff.id}
                      className="rounded-md border border-white/12 bg-[#101720]/86 px-2 py-1 backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] tabular-nums leading-tight">
                        <span className="truncate font-semibold" style={{ color: buff.color || '#fde68a' }}>
                          {buff.name}
                          {extraTag ? ` · ${extraTag}` : ''}
                        </span>
                        <span className="shrink-0 font-mono text-slate-200">
                          {buff.life.toFixed(1)}s
                        </span>
                      </div>
                      <div className="mt-0.5 h-[2px] w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className="h-full transition-[width] duration-100"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: buff.color || '#fbbf24',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* TOP-CENTER: Conquest Progress (unconquered Graveyard) OR Boss Respawn Countdown Bar */}
          {hud.zone === 'graveyard' && !hud.graveyardConquered ? (
            <div className="fixed top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 rounded-xl border border-emerald-400/25 bg-[#121820]/90 px-3.5 py-1.5 text-xs backdrop-blur-md tabular-nums whitespace-nowrap">
              <span className="font-semibold text-emerald-300">
                Chinh phục: {hud.graveyardKilledCount ?? 0}/{hud.graveyardTotalTargets ?? 100}
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-sky-200">
                Khám phá {hud.graveyardFogPct ?? 0}%
              </span>
              <span className="text-slate-600">|</span>
              <span className={hud.graveyardSubBossDefeated ? 'text-emerald-300 font-medium' : 'text-amber-300 font-medium'}>
                {hud.graveyardSubBossDefeated
                  ? hud.graveyardBossDefeated
                    ? 'Đã hạ Boss Đỏ'
                    : 'Boss Đỏ đã xuất hiện!'
                  : 'Boss Vàng: Đông Nam'}
              </span>
            </div>
          ) : (
            <div className="fixed top-3 left-1/2 -translate-x-1/2 z-20 hidden lg:flex items-center gap-2 rounded-xl border border-white/10 bg-[#121820]/88 px-3 py-1.5 text-xs backdrop-blur-md tabular-nums whitespace-nowrap">
              <div className="flex items-center gap-1.5">
                <span className="text-amber-300 font-medium">
                  {hud.subBossAlive
                    ? 'Boss Vàng đang sống'
                    : `Boss Vàng ${formatCountdown(hud.subBossCountdown)}`}
                </span>
                {!hud.subBossAlive && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.summonSubBossNow()}
                    className="rounded border border-amber-400/45 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                  >
                    Triệu hồi
                  </button>
                )}
              </div>

              <span className="text-slate-600">|</span>

              <div className="flex items-center gap-1.5">
                <span className="text-red-300 font-medium">
                  {hud.bossAlive
                    ? 'Boss Đỏ đang sống'
                    : `Boss Đỏ ${formatCountdown(hud.bossCountdown)}`}
                </span>
                {!hud.bossAlive && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.summonBossNow()}
                    className="rounded border border-red-400/45 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-200 hover:bg-red-500/30 cursor-pointer"
                  >
                    Triệu hồi
                  </button>
                )}
              </div>

              {hud.boneAuraActive && (
                <>
                  <span className="text-slate-600">|</span>
                  <span className="font-semibold text-emerald-300">Aura +30% TĐ</span>
                </>
              )}
            </div>
          )}



          {/* TOP-RIGHT: Co-op Players & Chat, Cloud Account & 1P Camera Toggle */}
          <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-20 flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-2">
              <CoopOverlay
                status={coopState.status}
                players={coopState.players}
                chat={coopState.chat}
                selfUid={user?.uid ?? ''}
                quotaLimited={quotaLimited}
                onSendChat={(text) => engineRef.current?.sendWorldChat(text)}
              />
              <CloudAccountBar
                variant="hud"
                onManualSave={handleManualCloudSave}
                onManualLoad={handleManualCloudLoad}
                onDeleteSave={handleManualCloudDelete}
                onOpenGitHubSync={() => setGithubSyncOpen(true)}
              />
              <button
                type="button"
                onClick={() => {
                  setSkillsOpen(false);
                  setStatsOpen(false);
                  setEquipOpen(false);
                  setSummonManagerOpen(false);
                  setTeleportModalOpen(false);
                  setMapEditorOpen(true);
                }}
                aria-label="Map Editor"
                title="Mở Chế độ Thiết kế Bản đồ (Map Editor)"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/35 bg-[#121820]/90 px-2.5 text-xs font-semibold text-emerald-200 backdrop-blur-md transition-colors hover:bg-[#1b2c25] hover:border-emerald-300/60 shrink-0 whitespace-nowrap cursor-pointer"
              >
                <MapIcon className="w-4 h-4 shrink-0" />
                <span className="sm:hidden">Editor</span>
                <span className="hidden sm:inline">Map Editor</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleViewMode()}
                aria-label={isFirstPerson ? 'Về góc nhìn 2D' : 'Chuyển góc nhìn thứ 1'}
                title={isFirstPerson ? 'Về góc nhìn 2D (V)' : 'Chuyển góc nhìn thứ 1 (V)'}
                aria-pressed={isFirstPerson}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border backdrop-blur-md transition-colors shrink-0 cursor-pointer ${
                  isFirstPerson
                    ? 'border-rose-400 bg-rose-600/90 text-white shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                    : 'border-white/14 bg-[#121820]/88 text-slate-100 hover:bg-[#1e2733]'
                }`}
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>
            {DEV_DISABLE_CLOUD_SAVE ? (
              <div className="rounded-md border border-amber-500/35 bg-[#121820]/90 px-2 py-0.5 text-[10px] font-medium text-amber-300/90 backdrop-blur-md whitespace-nowrap">
                DEV MODE · TẮT LƯU CLOUD
              </div>
            ) : quotaLimited ? (
              <div className="rounded-md border border-amber-500/35 bg-[#121820]/90 px-2.5 py-1 text-[11px] font-medium text-amber-300 backdrop-blur-md whitespace-nowrap">
                Đang chơi Offline (Hết hạn mức máy chủ)
              </div>
            ) : null}
            <MinimapHud
              engineRef={engineRef}
              showMinimap={hud.zone === 'graveyard' && !hud.graveyardConquered}
              angelSwordEquipped={Boolean(hud.angelSwordEquipped)}
              onOpenTeleport={() => setTeleportModalOpen(true)}
            />
          </div>

          {/* Auto-Hiding Area Banner (displays for 3s then fades away smoothly to keep top screen clear) */}
          {zoneBanner && (
            <div
              className={`pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md whitespace-nowrap transition-all duration-700 ease-out ${
                zoneBanner.fading
                  ? 'opacity-0 -translate-y-2'
                  : 'opacity-100 translate-y-0'
              } ${
                zoneBanner.zone === 'citadel'
                  ? 'border-amber-400/40 bg-[#1e1710]/92 text-amber-200 shadow-amber-950/40'
                  : zoneBanner.zone === 'training'
                    ? 'border-yellow-400/45 bg-[#20180e]/92 text-yellow-200 shadow-yellow-950/40'
                    : zoneBanner.zone === 'farm'
                      ? 'border-emerald-400/40 bg-[#101e14]/92 text-emerald-200 shadow-emerald-950/40'
                      : zoneBanner.zone === 'smithy'
                        ? 'border-orange-400/40 bg-[#1e1511]/92 text-orange-200 shadow-orange-950/40'
                        : zoneBanner.zone === 'custom'
                          ? 'border-cyan-400/40 bg-[#101c22]/92 text-cyan-200 shadow-cyan-950/40'
                          : 'border-rose-500/40 bg-[#181116]/92 text-rose-200 shadow-rose-950/40'
              }`}
            >
              <span className="font-bold tracking-wide">{zoneBanner.title}</span>
              <span className="text-white/30" aria-hidden="true">·</span>
              <span className="text-[11px] font-medium opacity-90">{zoneBanner.subtitle}</span>
            </div>
          )}

          {/* RIGHT-EDGE VERTICAL DOCK: Navigation Icon Buttons (Character, Skills, Backpack, Summon Manager) */}
          <div className="fixed right-3 sm:right-4 top-[44%] sm:top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-2.5">
            {/* 1. Character Head button */}
            <button
              type="button"
              onClick={() => {
                setStatsOpen((v) => !v);
                setEquipOpen(false);
                setSkillsOpen(false);
                setSummonManagerOpen(false);
              }}
              aria-label="Chỉ Số Nhân Vật"
              title={
                hud.statPoints > 0
                  ? `Chỉ Số Nhân Vật (C) — còn ${hud.statPoints} điểm chưa cộng`
                  : 'Chỉ Số Nhân Vật (C)'
              }
              className={`relative flex h-12 w-12 items-center justify-center rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
                statsOpen
                  ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-[#121820]/88 text-slate-100 hover:bg-[#1e2733]'
              }`}
            >
              <SimpleHeadIcon className="w-6 h-6" />
              {hud.statPoints > 0 && (
                <span
                  aria-label="Còn điểm tiềm năng chưa cộng"
                  className="pointer-events-none absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500 ring-2 ring-[#121820]"
                />
              )}
            </button>

            {/* 2. Skills Logo Button (Book / K) */}
            <button
              type="button"
              onClick={() => {
                setSkillsOpen((v) => !v);
                setStatsOpen(false);
                setEquipOpen(false);
                setSummonManagerOpen(false);
              }}
              aria-label="Bảng Kỹ Năng"
              title="Bảng Kỹ Năng (K)"
              className={`relative flex h-12 w-12 items-center justify-center rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
                skillsOpen
                  ? 'border-indigo-400/80 bg-indigo-500/25 text-indigo-200 shadow-[0_0_14px_rgba(99,102,241,0.35)]'
                  : 'border-white/15 bg-[#121820]/88 text-slate-100 hover:bg-[#1e2733]'
              }`}
            >
              <BookOpen className="w-5.5 h-5.5" />
            </button>

            {/* 3. Backpack Button (I) */}
            <button
              type="button"
              onClick={() => {
                setEquipOpen((v) => !v);
                setStatsOpen(false);
                setSkillsOpen(false);
                setSummonManagerOpen(false);
              }}
              aria-label="Balo & Trang Bị"
              title={`Balo & Trang Bị (I) — ${hud.equipBag.length}/${MAX_EQUIP_BAG}`}
              className={`relative flex h-12 w-12 items-center justify-center rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
                equipOpen
                  ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/15 bg-[#121820]/88 text-slate-100 hover:bg-[#1e2733]'
              }`}
            >
              <SimpleBackpackIcon className="w-6 h-6" />
            </button>

            {/* 4. Summon Management Button (Skull — only shown when player owns Triệu Hồi Từ Cõi Chết) */}
            {hasNecromancy && (
              <div className="relative flex items-center">
                {hud.minions.length > 0 && (
                  <div className="pointer-events-auto absolute right-full mr-2 top-1/2 -translate-y-1/2 flex flex-col items-end gap-1">
                    {hud.deadMinionsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => engineRef.current?.resurrectAllDeadMinions()}
                        title={`Hồi sinh toàn bộ đệ tử tử trận (${hud.resurrectMpCost} MP)`}
                        className={`flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold backdrop-blur-md whitespace-nowrap cursor-pointer transition-colors ${
                          hud.mp >= hud.resurrectMpCost
                            ? 'border-emerald-400/70 bg-emerald-600/95 text-slate-950 hover:bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                            : 'border-rose-400/50 bg-[#2a1217]/90 text-rose-200 hover:bg-[#3a1920]'
                        }`}
                      >
                        <span>Trỗi dậy</span>
                        <span className="font-mono tabular-nums opacity-90">
                          {hud.resurrectMpCost}MP
                        </span>
                      </button>
                    )}
                    <div className="flex items-center gap-1">
                      {hud.minions.some((m) => !m.recalled) && (
                        <button
                          type="button"
                          onClick={() => engineRef.current?.recallAllMinions()}
                          title="Thu hồi toàn bộ đệ tử khỏi bản đồ (0 MP)"
                          className="min-h-[28px] rounded-lg border border-white/18 bg-[#121820]/90 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-[#1f2937] whitespace-nowrap cursor-pointer backdrop-blur-md transition-colors"
                        >
                          Thu hồi
                        </button>
                      )}
                      {hud.recalledMinionsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => engineRef.current?.summonRecalledMinions()}
                          title="Triệu tập lại toàn bộ đệ tử đã thu hồi (0 MP)"
                          className="min-h-[28px] rounded-lg border border-amber-400/50 bg-amber-950/90 px-2 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-900/90 whitespace-nowrap cursor-pointer backdrop-blur-md transition-colors"
                        >
                          Triệu tập ({hud.recalledMinionsCount})
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSummonManagerOpen((v) => !v);
                    setStatsOpen(false);
                    setEquipOpen(false);
                    setSkillsOpen(false);
                  }}
                  aria-label="Quản Lý Triệu Hồi"
                  title={`Quản Lý Triệu Hồi (Linh hồn: ${hud.soulUsed}/${hud.soulMax})`}
                  className={`relative flex h-12 w-12 items-center justify-center rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
                    summonManagerOpen
                      ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-200 shadow-[0_0_14px_rgba(16,185,129,0.35)]'
                      : hud.deadMinionsCount > 0
                      ? 'border-rose-400/65 bg-[#231217]/90 text-rose-300 hover:bg-[#31181f]'
                      : 'border-emerald-500/35 bg-[#101b17]/88 text-emerald-300 hover:bg-[#162721]'
                  }`}
                >
                  <Skull className="w-5.5 h-5.5" />
                  {permMinions.length > 0 && (
                    <span
                      className={`pointer-events-none absolute -bottom-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-black ring-2 ring-[#121820] ${
                        hud.deadMinionsCount > 0 ? 'bg-rose-400' : 'bg-emerald-500'
                      }`}
                    >
                      {permMinions.length}
                    </span>
                  )}
                </button>
              </div>
            )}

            {/* 5. Recenter Camera Button */}
            <button
              type="button"
              onClick={() => engineRef.current?.recenterCamera()}
              aria-label="Đưa camera về nhân vật"
              title="Đưa camera về nhân vật"
              className={`relative flex h-11 w-11 self-center items-center justify-center rounded-xl border backdrop-blur-md transition-colors cursor-pointer ${
                hud.cameraFreePan
                  ? 'border-amber-400/80 bg-amber-500/25 text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                  : 'border-white/14 bg-[#121820]/80 text-slate-300 hover:bg-[#1e2733] hover:text-white'
              }`}
            >
              <Crosshair className="w-5 h-5" />
            </button>
          </div>

          {/* Drag-to-Aim Cancel Drop Zone */}
          {dragUi !== null && (
            <div
              ref={cancelZoneRef}
              className={`pointer-events-none fixed top-16 sm:top-5 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold backdrop-blur-md shadow-xl transition-all whitespace-nowrap ${
                dragUi.cancelled
                  ? 'border-red-300 bg-red-600/95 text-white scale-105 shadow-[0_0_24px_rgba(239,68,68,0.55)]'
                  : 'border-white/25 bg-[#141a22]/90 text-slate-100'
              }`}
            >
              <X className="w-4 h-4 shrink-0" />
              <span>{dragUi.cancelled ? 'Thả để hủy chiêu' : 'Kéo vào đây để hủy chiêu'}</span>
            </div>
          )}

          {/* Non-blocking Notice Toast */}
          {hud.recentNotice && !anyModalOpen && dragUi === null && (
            <div
              key={hud.recentNotice.id}
              className="pointer-events-none fixed bottom-28 sm:bottom-28 left-1/2 -translate-x-1/2 z-20 rounded-lg border border-white/15 bg-[#121821]/92 px-3.5 py-1.5 text-xs font-medium text-slate-100 shadow-lg backdrop-blur-md whitespace-nowrap"
            >
              <span style={{ color: hud.recentNotice.color }} className="font-semibold">
                {hud.recentNotice.name}
              </span>
              <span aria-hidden="true" className="mx-1.5 text-slate-500">·</span>
              <span className="text-slate-300">
                {hud.recentNotice.action === 'equipped'
                  ? `Đã học (${getRarityInfo(hud.recentNotice.rarity).label})`
                  : hud.recentNotice.action === 'upgraded'
                  ? `Tăng lên Lv.${hud.recentNotice.level}`
                  : hud.recentNotice.action === 'equip_item'
                  ? 'Đã nhặt vào túi Trang bị'
                  : 'Đã cất vào túi Kỹ năng (!)'}
              </span>
            </div>
          )}

          {/* BOTTOM-LEFT: Debug Coordinate Grid Toggle ('Xem Tọa Độ') visible on all maps */}
          <div className="fixed left-3 bottom-36 sm:bottom-4 sm:left-4 z-20 flex flex-col items-start gap-1.5">
            {hud.showCoordGrid && (
              <div className="pointer-events-none flex items-center gap-2 rounded-lg border border-cyan-400/35 bg-[#101820]/90 px-2.5 py-1 text-[11px] font-mono tabular-nums text-cyan-100 backdrop-blur-md shadow-lg whitespace-nowrap">
                <span>
                  Ô chân: ({hud.playerTileX ?? 0}, {hud.playerTileY ?? 0})
                </span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="text-slate-300">{hud.activeCellSize ?? 80}px</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => engineRef.current?.toggleCoordGrid()}
              aria-pressed={Boolean(hud.showCoordGrid)}
              aria-label="Xem Tọa Độ"
              title="Bật/tắt lưới tọa độ (x, y) để chọn vị trí đặt cổng"
              className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hud.showCoordGrid
                  ? 'border-cyan-400/75 bg-cyan-500/20 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.28)]'
                  : 'border-white/14 bg-[#121820]/88 text-slate-200 hover:bg-[#1e2733] hover:text-white'
              }`}
            >
              <Grid3X3 className="w-4 h-4 shrink-0" />
              <span>Xem Tọa Độ</span>
            </button>
          </div>

          {/* BOTTOM-CENTER (Desktop): Basic Combat Cluster + SEPARATE 5-Slot Skills Panel */}
          <div className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 hidden sm:flex items-end gap-3">
            {/* Combat Actions (Chém & Lướt) */}
            <div className="flex items-center gap-2 rounded-2xl border border-white/12 bg-[#141a22]/86 p-2 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.45)]">
              <button
                type="button"
                onClick={() => engineRef.current?.triggerAttack()}
                className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border transition-transform ${
                  hud.isSafeZone
                    ? 'border-white/10 bg-[#141a22]/55 text-slate-500 opacity-45 cursor-not-allowed'
                    : 'border-rose-400/40 bg-rose-950/55 text-rose-100 hover:bg-rose-900/65 active:scale-95 cursor-pointer'
                }`}
                title={
                  hud.isSafeZone
                    ? 'Đã khóa trong khu vực an toàn'
                    : 'Chém Hắc Kiếm (Click trái / J)'
                }
              >
                <Swords className="w-5 h-5" />
                <span className="mt-0.5 text-[10px] font-mono text-rose-200">J</span>
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.triggerDash()}
                className={`relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden rounded-xl border transition-transform ${
                  hud.isSafeZone
                    ? 'border-white/10 bg-[#141a22]/55 text-slate-500 opacity-45 cursor-not-allowed'
                    : 'border-slate-400/35 bg-slate-800/75 text-slate-100 hover:bg-slate-700/80 active:scale-95 cursor-pointer'
                }`}
                title={
                  hud.isSafeZone
                    ? 'Đã khóa trong khu vực an toàn'
                    : 'Lướt nhanh (Space / Shift)'
                }
              >
                {!hud.isSafeZone && dashPct > 0 && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65"
                    style={{ height: `${dashPct}%` }}
                  />
                )}
                <Wind className="relative w-5 h-5" />
                <span className="relative mt-0.5 text-[10px] font-mono text-slate-300">Space</span>
              </button>
            </div>

            {/* Dedicated 3-Slot Skills Panel + Collapsible Single-Row Sub-Skill Bar Above */}
            <div className="flex flex-col items-end gap-1">
              {showGiangLongBar && (
                <div className="flex flex-col items-end gap-1">
                  {giangLongExpanded && (
                    <div className="flex max-w-[calc(100vw-160px)] flex-col gap-0.5 rounded-xl border border-white/15 bg-[#0c121a]/45 px-1.5 pt-1 pb-1 backdrop-blur-[2px]">
                      <div className="flex items-center justify-between gap-2 px-0.5 text-[9px] leading-none tabular-nums">
                        <span className="font-semibold text-amber-200/95 whitespace-nowrap drop-shadow">
                          Giáng Long
                        </span>
                        <span
                          className={`font-mono font-bold whitespace-nowrap drop-shadow ${
                            giangLongReady ? 'text-amber-300' : 'text-slate-200/90'
                          }`}
                        >
                          {giangLongChargedCount}/8
                        </span>
                      </div>
                      <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {giangLongSubEntries.map((entry) => {
                          const sub = entry.subSkill;
                          const cdLeft = entry.cooldownLeft;
                          const cdMax = Math.max(0.1, entry.maxCooldown);
                          const cdPct = Math.max(0, Math.min(100, (cdLeft / cdMax) * 100));
                          const ready = cdLeft <= 0.01;
                          const usedInCycle = giangLongChargedSet.has(sub.id);
                          const enoughMp = hud.mp >= sub.mpCost;
                          return (
                            <button
                              key={`d_gl_sub_${sub.id}`}
                              type="button"
                              onClick={() => engineRef.current?.castSubSkillById(sub.id)}
                              title={`${sub.name} (${sub.mpCost} MP) — ${sub.vfxDescription}`}
                              className={`relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border transition-all ${
                                hud.isSafeZone
                                  ? 'border-white/10 bg-[#0b1017]/35 opacity-45 cursor-not-allowed'
                                  : usedInCycle
                                    ? 'border-amber-300/80 bg-amber-500/22 shadow-[0_0_8px_rgba(251,191,36,0.35)] active:scale-95 cursor-pointer'
                                    : ready && enoughMp
                                      ? 'border-white/22 bg-[#141c28]/48 hover:border-amber-300/65 hover:bg-[#1c2838]/60 active:scale-95 cursor-pointer'
                                      : 'border-white/12 bg-[#0c1118]/40 opacity-75 cursor-pointer'
                              }`}
                            >
                              {!hud.isSafeZone && cdPct > 0 && (
                                <div
                                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/58"
                                  style={{ height: `${cdPct}%` }}
                                />
                              )}
                              <SubSkillIcon
                                name={sub.name}
                                desc={sub.vfxDescription}
                                behaviorType={sub.behaviorType}
                                className="relative h-4 w-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                              />
                              {!hud.isSafeZone && !ready ? (
                                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 font-mono text-[8.5px] font-bold tabular-nums text-white drop-shadow">
                                  {cdLeft.toFixed(1)}
                                </span>
                              ) : (
                                <span className="pointer-events-none absolute bottom-[1px] right-[2px] font-mono text-[7.5px] font-semibold leading-none tabular-nums text-sky-200/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                                  {sub.mpCost}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setGiangLongExpanded((prev) => !prev)}
                    title={
                      giangLongExpanded
                        ? `Thu gọn Giáng Long (${giangLongChargedCount}/8)`
                        : `Mở rộng 8 chiêu Giáng Long (${giangLongChargedCount}/8)`
                    }
                    className={`relative flex h-11 w-11 items-center justify-center rounded-xl border transition-all backdrop-blur-[2px] cursor-pointer active:scale-95 ${
                      giangLongExpanded || giangLongReady
                        ? 'border-amber-300/80 bg-[#0c121a]/55 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                        : 'border-amber-300/45 bg-[#0c121a]/50 hover:border-amber-300/75 hover:bg-[#141e2b]/60'
                    }`}
                  >
                    <DragonHeadIcon
                      className="h-6 w-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
                      active={giangLongExpanded || giangLongReady}
                    />
                    <span
                      className={`pointer-events-none absolute bottom-[2px] right-[3px] font-mono text-[8.5px] font-bold leading-none tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                        giangLongReady ? 'text-amber-300' : 'text-amber-100/95'
                      }`}
                    >
                      {giangLongChargedCount}/8
                    </span>
                  </button>
                </div>
              )}
              <div className="flex flex-col gap-1.5 rounded-2xl border border-rose-400/25 bg-[#141a22]/88 px-2.5 pt-1.5 pb-2 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.45)]">
              {(boundSubSkills.length > 0 || (hud.activeBuffs && hud.activeBuffs.length > 0) || hud.isFlying) && (
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    {boundSubSkills.map(({ hotkey, entry }) => {
                      const sub = entry.subSkill;
                      const cdLeft = entry.cooldownLeft;
                      const cdMax = Math.max(0.1, entry.maxCooldown);
                      const cdPct = Math.max(0, Math.min(100, (cdLeft / cdMax) * 100));
                      const ready = cdLeft <= 0.01;
                      const enoughMp = hud.mp >= sub.mpCost;
                      return (
                        <button
                          key={`hud_sub_${hotkey}_${sub.id}`}
                          type="button"
                          onClick={() => engineRef.current?.castSubSkillHotkey(hotkey)}
                          title={`${sub.name} (${hotkey} · ${sub.mpCost} MP · ${getSubSkillBehaviorLabel(sub.behaviorType)})`}
                          className={`relative flex h-10 min-w-[78px] max-w-[126px] items-center justify-between gap-1.5 overflow-hidden rounded-lg border px-2 text-left transition-transform whitespace-nowrap ${
                            hud.isSafeZone
                              ? 'border-white/10 bg-[#0f141b]/65 text-slate-500 opacity-50 cursor-not-allowed'
                              : ready && enoughMp
                                ? 'border-amber-400/45 bg-amber-950/35 text-amber-100 hover:bg-amber-900/45 active:scale-95 cursor-pointer'
                                : 'border-white/15 bg-[#10161e] text-slate-300 opacity-80 cursor-pointer'
                          }`}
                        >
                          {!hud.isSafeZone && cdPct > 0 && (
                            <div
                              className="pointer-events-none absolute inset-y-0 left-0 bg-black/55"
                              style={{ width: `${cdPct}%` }}
                            />
                          )}
                          <span className="relative font-mono text-[10px] font-bold text-amber-300">
                            {hotkey}
                          </span>
                          <span className="relative truncate text-[10px] font-semibold">
                            {sub.name}
                          </span>
                          <span className="relative font-mono text-[9.5px] tabular-nums text-cyan-200/90">
                            {ready ? `${sub.mpCost}` : `${cdLeft.toFixed(1)}s`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {(hud.isFlying || (hud.activeBuffs && hud.activeBuffs.length > 0)) && (
                    <div className="text-[10px] font-mono tabular-nums text-amber-200/90 whitespace-nowrap">
                      {[
                        hud.isFlying ? 'Phi hành' : null,
                        ...(hud.activeBuffs ?? []).slice(0, 2).map((b) => `${b.name} ${Math.ceil(b.life)}s`),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </div>
              )}
              <div className="flex items-center justify-between px-0.5 text-[10px] text-slate-300 tabular-nums">
                <span className="font-medium text-rose-200">
                  {hud.isSafeZone ? 'Đã khóa (An toàn)' : 'Ô kỹ năng'}
                </span>
                <span className="font-mono text-slate-400">
                  {learnedCount}/{MAX_SKILL_SLOTS} loại
                </span>
              </div>
              <div className="flex items-center gap-2">
                {coreSlots.map((slot, idx) => {
                  if (!slot) {
                    return (
                      <div
                        key={idx}
                        className="relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border border-dashed border-white/18 bg-[#0f141b]/65 text-slate-500"
                        title="Đánh quái để rớt kỹ năng vào ô này"
                      >
                        <span className="text-xs font-mono">{idx + 1}</span>
                        <span className="text-[9px] text-slate-500">Trống</span>
                      </div>
                    );
                  }
                  const tpl = getSkillTemplate(slot.skill.skillId);
                  const rInfo = getRarityInfo(slot.skill.rarity);
                  const cdPct = Math.max(
                    0,
                    Math.min(100, (slot.cooldownLeft / Math.max(0.01, slot.maxCooldown)) * 100)
                  );
                  const ready = slot.cooldownLeft <= 0.01;
                  const enoughMp = hud.mp >= tpl.mpCost;
                  const isGiangLong = slot.skill.skillId === 'giang_long_thap_bat_chuong';
                  const ultLocked = isGiangLong && !giangLongReady;
                  const ultReady = isGiangLong && giangLongReady;
                  const toggleActive = Boolean(
                    hud.activeToggleSkillIds?.includes(slot.skill.skillId)
                  );
                  const canDragAim = !hud.isSafeZone && !ultLocked && isDragAimSkill(slot.skill.skillId);
                  const isDraggingThis = dragUi?.slotIndex === idx;
                  return (
                    <button
                      key={slot.skill.uid}
                      type="button"
                      onPointerDown={
                        canDragAim
                          ? (e) => handleAoESlotPointerDown(e, idx, ready)
                          : undefined
                      }
                      onClick={
                        canDragAim
                          ? undefined
                          : () => engineRef.current?.castSlot(idx)
                      }
                      style={{
                        borderColor: hud.isSafeZone
                          ? 'rgba(148,163,184,0.2)'
                          : ultReady
                            ? '#fde047'
                            : isDraggingThis
                              ? '#f8fafc'
                              : rInfo.border,
                        backgroundColor: hud.isSafeZone ? 'rgba(20,26,34,0.55)' : rInfo.bg,
                      }}
                      title={
                        hud.isSafeZone
                          ? 'Đã khóa trong khu vực an toàn'
                          : ultLocked
                            ? `Kháng Long Hữu Hối (${giangLongChargedCount}/8) — Thi triển đủ 8 chiêu phụ để mở khóa`
                            : `${tpl.name} Lv.${slot.skill.level} (${tpl.mpCost} MP) — ${tpl.shortDesc}${
                                canDragAim ? ' · Giữ & kéo để chọn vùng' : ''
                              }`
                      }
                      className={`relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden rounded-xl border transition-transform ${
                        canDragAim ? 'touch-none' : ''
                      } ${isDraggingThis ? 'ring-2 ring-white/80 opacity-85 scale-95' : ''} ${
                        ultReady && !hud.isSafeZone
                          ? 'ring-2 ring-amber-300/85 shadow-[0_0_20px_rgba(251,191,36,0.72)]'
                          : toggleActive && !hud.isSafeZone
                            ? 'ring-2 ring-cyan-300/90 shadow-[0_0_18px_rgba(56,189,248,0.72)]'
                            : ''
                      } ${
                        hud.isSafeZone
                          ? 'text-slate-500 opacity-40 cursor-not-allowed grayscale'
                          : ultLocked
                            ? 'text-slate-400 opacity-65 cursor-pointer'
                            : ready && enoughMp
                              ? 'text-white active:scale-95 cursor-pointer'
                              : 'text-slate-300 opacity-75 cursor-pointer'
                      }`}
                    >
                      {!hud.isSafeZone && cdPct > 0 && (
                        <div
                          className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/70"
                          style={{ height: `${cdPct}%` }}
                        />
                      )}
                      {ultLocked && !hud.isSafeZone && (
                        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/68">
                          <Lock className="w-3.5 h-3.5 text-amber-300" />
                          <span className="font-mono text-[9.5px] font-bold tabular-nums text-amber-200">
                            {giangLongChargedCount}/8
                          </span>
                        </div>
                      )}
                      <SkillTypeBadge skillId={slot.skill.skillId} size="md" />
                      <SkillIcon icon={tpl.icon} className="relative w-5 h-5" />
                      <span className="relative mt-0.5 text-[9px] font-mono tabular-nums text-white/90">
                        {toggleActive
                          ? 'BẬT'
                          : ultReady
                            ? '8/8'
                            : ready
                              ? `${idx + 1} · ${tpl.mpCost}`
                              : slot.cooldownLeft.toFixed(1)}
                      </span>
                      <span className="absolute top-1 left-1.5 text-[8.5px] font-mono font-semibold text-white/80 bg-black/55 px-1 py-0.2 rounded">
                        L{slot.skill.level}
                      </span>
                    </button>
                  );
                })}
                {equippedBook && (
                  <>
                    <div className="h-10 w-px bg-white/15 mx-0.5" />
                    {([0, 1] as const).map((bIdx) => {
                      const bSlot = hud.bookSlots?.[bIdx] ?? null;
                      const keyNum = 4 + bIdx;
                      if (!bSlot) {
                        return (
                          <button
                            key={`book_empty_${bIdx}`}
                            type="button"
                            onClick={() => {
                              setEquipOpen(true);
                              setBagTab('equip');
                              setSelectedGear({ source: 'equip', item: equippedBook });
                              setBookModalOpen(true);
                              setBookTargetSlot(bIdx);
                            }}
                            title={`Ô Sách phép ${keyNum} trống — bấm để khảm kỹ năng`}
                            className="relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border border-dashed border-sky-400/35 bg-sky-950/25 text-sky-300/70 hover:bg-sky-950/45 cursor-pointer"
                          >
                            <span className="text-xs font-mono">{keyNum}</span>
                            <span className="text-[9px]">Sách</span>
                          </button>
                        );
                      }
                      const tpl = getSkillTemplate(bSlot.skill.skillId);
                      const rInfo = getRarityInfo(bSlot.skill.rarity);
                      const cdPct = Math.max(
                        0,
                        Math.min(100, (bSlot.cooldownLeft / Math.max(0.01, bSlot.maxCooldown)) * 100)
                      );
                      const ready = bSlot.cooldownLeft <= 0.01;
                      const enoughMp = hud.mp >= tpl.mpCost;
                      const isGiangLong = bSlot.skill.skillId === 'giang_long_thap_bat_chuong';
                      const ultLocked = isGiangLong && !giangLongReady;
                      const ultReady = isGiangLong && giangLongReady;
                      return (
                        <button
                          key={`book_slot_${bIdx}_${bSlot.skill.uid}`}
                          type="button"
                          onClick={() => engineRef.current?.castBookSlot(bIdx)}
                          style={{
                            borderColor: hud.isSafeZone
                              ? 'rgba(148,163,184,0.2)'
                              : ultReady
                                ? '#fde047'
                                : rInfo.border,
                            backgroundColor: hud.isSafeZone
                              ? 'rgba(20,26,34,0.55)'
                              : rInfo.bg,
                          }}
                          title={
                            ultLocked
                              ? `Kháng Long Hữu Hối (${giangLongChargedCount}/8)`
                              : `${tpl.name} (Sách phép Ô ${keyNum} · ${tpl.mpCost} MP)`
                          }
                          className={`relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden rounded-xl border transition-transform ${
                            ultReady && !hud.isSafeZone
                              ? 'ring-2 ring-amber-300/85 shadow-[0_0_20px_rgba(251,191,36,0.72)]'
                              : ''
                          } ${
                            hud.isSafeZone
                              ? 'text-slate-500 opacity-40 cursor-not-allowed grayscale'
                              : ultLocked
                                ? 'text-slate-400 opacity-65 cursor-pointer'
                                : ready && enoughMp
                                  ? 'text-white active:scale-95 cursor-pointer'
                                  : 'text-slate-300 opacity-75 cursor-pointer'
                          }`}
                        >
                          {!hud.isSafeZone && cdPct > 0 && (
                            <div
                              className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/70"
                              style={{ height: `${cdPct}%` }}
                            />
                          )}
                          {ultLocked && !hud.isSafeZone && (
                            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/68">
                              <Lock className="w-3.5 h-3.5 text-amber-300" />
                              <span className="font-mono text-[9.5px] font-bold tabular-nums text-amber-200">
                                {giangLongChargedCount}/8
                              </span>
                            </div>
                          )}
                          <SkillTypeBadge skillId={bSlot.skill.skillId} size="md" />
                          <SkillIcon icon={tpl.icon} className="relative w-5 h-5" />
                          <span className="relative mt-0.5 text-[9px] font-mono tabular-nums text-white/90">
                            {ultReady ? '8/8' : ready ? `${keyNum} · ${tpl.mpCost}` : bSlot.cooldownLeft.toFixed(1)}
                          </span>
                          <span className="absolute top-1 left-1 text-[8px] font-mono font-semibold text-sky-200 bg-sky-950/85 px-1 rounded">
                            S{bIdx + 1}
                          </span>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </div>
            </div>

            {/* Standalone Đôi Cánh Teleport Button — ONLY shown when Thánh Kiếm Thiên Thần is equipped */}
            {hud.angelSwordEquipped && (() => {
              const cdLeft = hud.angelWingsCooldownLeft ?? 0;
              const cdMax = Math.max(0.1, hud.angelWingsMaxCooldown ?? 1);
              const cdPct = Math.max(0, Math.min(100, (cdLeft / cdMax) * 100));
              const ready = cdLeft <= 0.01;
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (ready) {
                      setSkillsOpen(false);
                      setStatsOpen(false);
                      setEquipOpen(false);
                      setSummonManagerOpen(false);
                      setTeleportModalOpen(true);
                    }
                  }}
                  title="Đôi Cánh Thiên Thần — Mở bản đồ nhỏ để dịch chuyển tức thì (Hồi chiêu 1s)"
                  className={`relative flex h-[74px] w-[70px] flex-col items-center justify-center overflow-hidden rounded-2xl border backdrop-blur-md shadow-[0_14px_38px_rgba(251,191,36,0.28)] transition-transform ${
                    ready
                      ? 'border-amber-300/75 bg-gradient-to-b from-amber-500/25 via-[#182230]/92 to-sky-950/88 text-amber-100 hover:brightness-115 active:scale-95 cursor-pointer'
                      : 'border-amber-300/35 bg-[#141a22]/85 text-amber-200/70 cursor-wait'
                  }`}
                >
                  {cdPct > 0 && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/68"
                      style={{ height: `${cdPct}%` }}
                    />
                  )}
                  <AngelWingsIcon className="relative w-7 h-7 text-sky-200 drop-shadow-[0_0_8px_rgba(254,240,138,0.85)]" />
                  <span className="relative mt-0.5 text-[10px] font-bold tracking-tight whitespace-nowrap text-amber-200">
                    Đôi Cánh
                  </span>
                  <span className="relative text-[9.5px] font-mono tabular-nums text-sky-100/90">
                    {ready ? 'Dịch chuyển' : `${cdLeft.toFixed(1)}s`}
                  </span>
                </button>
              );
            })()}
          </div>

          {/* MOBILE / TOUCH Virtual Joystick + Separate 5-Slot Skills */}
          <div className="sm:hidden fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-4 pointer-events-none">
            <div
              onPointerDown={handleJoyStart}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyEnd}
              onPointerCancel={handleJoyEnd}
              className="pointer-events-auto relative h-28 w-28 rounded-full border border-white/18 bg-[#141a22]/55 backdrop-blur-sm touch-none flex items-center justify-center"
            >
              <div
                className="h-12 w-12 rounded-full border border-rose-300/60 bg-rose-500/45 transition-transform duration-75"
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                }}
              />
            </div>

            <div className="pointer-events-auto flex flex-col items-end gap-1.5">
              {showGiangLongBar && (
                <div className="flex flex-col items-end gap-1">
                  {giangLongExpanded && (
                    <div className="flex max-w-[calc(100vw-16px)] flex-col gap-0.5 rounded-lg border border-white/15 bg-[#0c121a]/45 p-1 backdrop-blur-[2px]">
                      <div className="flex items-center justify-between gap-2 px-0.5 text-[8.5px] leading-none tabular-nums">
                        <span className="font-semibold text-amber-200/95 whitespace-nowrap drop-shadow">
                          Giáng Long
                        </span>
                        <span
                          className={`font-mono font-bold whitespace-nowrap drop-shadow ${
                            giangLongReady ? 'text-amber-300' : 'text-slate-200/90'
                          }`}
                        >
                          {giangLongChargedCount}/8
                        </span>
                      </div>
                      <div
                        className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        style={{ WebkitOverflowScrolling: 'touch' }}
                      >
                        {giangLongSubEntries.map((entry) => {
                          const sub = entry.subSkill;
                          const cdLeft = entry.cooldownLeft;
                          const cdMax = Math.max(0.1, entry.maxCooldown);
                          const cdPct = Math.max(0, Math.min(100, (cdLeft / cdMax) * 100));
                          const ready = cdLeft <= 0.01;
                          const usedInCycle = giangLongChargedSet.has(sub.id);
                          const enoughMp = hud.mp >= sub.mpCost;
                          return (
                            <button
                              key={`m_gl_sub_${sub.id}`}
                              type="button"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                engineRef.current?.castSubSkillById(sub.id);
                              }}
                              title={`${sub.name} (${sub.mpCost} MP)`}
                              className={`relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border transition-transform ${
                                hud.isSafeZone
                                  ? 'border-white/10 bg-[#0b1017]/35 opacity-45'
                                  : usedInCycle
                                    ? 'border-amber-300/80 bg-amber-500/22 shadow-[0_0_6px_rgba(251,191,36,0.35)] active:scale-95'
                                    : ready && enoughMp
                                      ? 'border-white/22 bg-[#141c28]/48 active:scale-95'
                                      : 'border-white/12 bg-[#0c1118]/40 opacity-75'
                              }`}
                            >
                              {!hud.isSafeZone && cdPct > 0 && (
                                <div
                                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/58"
                                  style={{ height: `${cdPct}%` }}
                                />
                              )}
                              <SubSkillIcon
                                name={sub.name}
                                desc={sub.vfxDescription}
                                behaviorType={sub.behaviorType}
                                className="relative h-3.5 w-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                              />
                              {!hud.isSafeZone && !ready ? (
                                <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/42 font-mono text-[8px] font-bold tabular-nums text-white drop-shadow">
                                  {cdLeft.toFixed(1)}
                                </span>
                              ) : (
                                <span className="pointer-events-none absolute bottom-[1px] right-[2px] font-mono text-[7px] font-semibold leading-none tabular-nums text-sky-200/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                                  {sub.mpCost}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setGiangLongExpanded((prev) => !prev);
                    }}
                    title={
                      giangLongExpanded
                        ? `Thu gọn Giáng Long (${giangLongChargedCount}/8)`
                        : `Mở rộng Giáng Long (${giangLongChargedCount}/8)`
                    }
                    className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition-transform backdrop-blur-[2px] active:scale-95 ${
                      giangLongExpanded || giangLongReady
                        ? 'border-amber-300/80 bg-[#0c121a]/55 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                        : 'border-amber-300/45 bg-[#0c121a]/50'
                    }`}
                  >
                    <DragonHeadIcon
                      className="h-5 w-5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
                      active={giangLongExpanded || giangLongReady}
                    />
                    <span
                      className={`pointer-events-none absolute bottom-[2px] right-[3px] font-mono text-[8px] font-bold leading-none tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                        giangLongReady ? 'text-amber-300' : 'text-amber-100/95'
                      }`}
                    >
                      {giangLongChargedCount}/8
                    </span>
                  </button>
                </div>
              )}
              {boundSubSkills.length > 0 && (
                <div className="flex items-center gap-1 rounded-xl border border-amber-400/30 bg-[#141a22]/82 p-1 backdrop-blur-sm">
                  {boundSubSkills.map(({ hotkey, entry }) => {
                    const sub = entry.subSkill;
                    const ready = entry.cooldownLeft <= 0.01;
                    return (
                      <button
                        key={`m_sub_${hotkey}_${sub.id}`}
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          engineRef.current?.castSubSkillHotkey(hotkey);
                        }}
                        className={`relative flex h-10 min-w-[44px] flex-col items-center justify-center overflow-hidden rounded-lg border px-1.5 ${
                          hud.isSafeZone
                            ? 'border-white/15 bg-[#0f141b]/65 text-slate-500 opacity-45'
                            : 'border-amber-400/50 bg-amber-950/45 text-amber-100 active:scale-95'
                        }`}
                      >
                        <span className="font-mono text-[9px] font-bold text-amber-300">{hotkey}</span>
                        <span className="max-w-[54px] truncate text-[9px] font-semibold">
                          {ready ? sub.name : `${entry.cooldownLeft.toFixed(1)}s`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="flex items-center gap-1 rounded-xl border border-rose-400/25 bg-[#141a22]/75 p-1 backdrop-blur-sm">
                {coreSlots.map((slot, idx) => {
                  if (!slot) {
                    return (
                      <div
                        key={idx}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-white/20 bg-[#0f141b]/60 text-[10px] font-mono text-slate-400"
                      >
                        {idx + 1}
                      </div>
                    );
                  }
                  const tpl = getSkillTemplate(slot.skill.skillId);
                  const rInfo = getRarityInfo(slot.skill.rarity);
                  const ready = slot.cooldownLeft <= 0.01;
                  const isGiangLong = slot.skill.skillId === 'giang_long_thap_bat_chuong';
                  const ultLocked = isGiangLong && !giangLongReady;
                  const ultReady = isGiangLong && giangLongReady;
                  const toggleActive = Boolean(
                    hud.activeToggleSkillIds?.includes(slot.skill.skillId)
                  );
                  const canDragAim = !hud.isSafeZone && !ultLocked && isDragAimSkill(slot.skill.skillId);
                  const isDraggingThis = dragUi?.slotIndex === idx;
                  return (
                    <button
                      key={slot.skill.uid}
                      type="button"
                      onPointerDown={(e) => {
                        if (canDragAim) {
                          handleAoESlotPointerDown(e, idx, ready);
                        } else {
                          e.stopPropagation();
                          engineRef.current?.castSlot(idx);
                        }
                      }}
                      style={{
                        borderColor: hud.isSafeZone
                          ? 'rgba(148,163,184,0.2)'
                          : ultReady
                            ? '#fde047'
                            : isDraggingThis
                              ? '#f8fafc'
                              : rInfo.border,
                        backgroundColor: hud.isSafeZone ? 'rgba(20,26,34,0.55)' : rInfo.bg,
                      }}
                      className={`relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg border ${
                        canDragAim ? 'touch-none' : ''
                      } ${isDraggingThis ? 'ring-2 ring-white/80 opacity-85 scale-95' : ''} ${
                        ultReady && !hud.isSafeZone
                          ? 'ring-2 ring-amber-300/90 shadow-[0_0_16px_rgba(251,191,36,0.72)]'
                          : toggleActive && !hud.isSafeZone
                            ? 'ring-2 ring-cyan-300/90 shadow-[0_0_16px_rgba(56,189,248,0.72)]'
                            : ''
                      } ${
                        hud.isSafeZone
                          ? 'text-slate-500 opacity-40 grayscale'
                          : ultLocked
                            ? 'text-slate-400 opacity-70'
                            : 'text-white active:scale-95'
                      }`}
                    >
                      <SkillTypeBadge skillId={slot.skill.skillId} size="sm" />
                      {ultLocked && !hud.isSafeZone && (
                        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/72">
                          <Lock className="w-3 h-3 text-amber-300" />
                          <span className="font-mono text-[8.5px] font-bold tabular-nums text-amber-200">
                            {giangLongChargedCount}/8
                          </span>
                        </div>
                      )}
                      {!hud.isSafeZone && !ultLocked && !ready && (
                        <div className="pointer-events-none absolute inset-0 bg-black/65 flex items-center justify-center text-[10px] font-mono tabular-nums">
                          {slot.cooldownLeft.toFixed(1)}
                        </div>
                      )}
                      <SkillIcon icon={tpl.icon} className="w-4 h-4" />
                      {toggleActive && !hud.isSafeZone && (
                        <span className="pointer-events-none absolute bottom-0 inset-x-0 bg-cyan-500/80 text-center text-[7px] font-bold leading-tight text-slate-950">
                          BẬT
                        </span>
                      )}
                    </button>
                  );
                })}
                {equippedBook &&
                  ([0, 1] as const).map((bIdx) => {
                    const bSlot = hud.bookSlots?.[bIdx] ?? null;
                    const keyNum = 4 + bIdx;
                    if (!bSlot) {
                      return (
                        <button
                          key={`m_book_empty_${bIdx}`}
                          type="button"
                          onClick={() => {
                            setEquipOpen(true);
                            setBagTab('equip');
                            setSelectedGear({ source: 'equip', item: equippedBook });
                            setBookModalOpen(true);
                            setBookTargetSlot(bIdx);
                          }}
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-sky-400/40 bg-sky-950/30 text-[10px] font-mono text-sky-300"
                        >
                          {keyNum}
                        </button>
                      );
                    }
                    const tpl = getSkillTemplate(bSlot.skill.skillId);
                    const rInfo = getRarityInfo(bSlot.skill.rarity);
                    const ready = bSlot.cooldownLeft <= 0.01;
                    return (
                      <button
                        key={`m_book_slot_${bIdx}`}
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          engineRef.current?.castBookSlot(bIdx);
                        }}
                        style={{
                          borderColor: hud.isSafeZone
                            ? 'rgba(148,163,184,0.2)'
                            : rInfo.border,
                          backgroundColor: hud.isSafeZone
                            ? 'rgba(20,26,34,0.55)'
                            : rInfo.bg,
                        }}
                        className={`relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border ${
                          hud.isSafeZone
                            ? 'text-slate-500 opacity-40 grayscale'
                            : 'text-white active:scale-95'
                        }`}
                      >
                        <SkillTypeBadge skillId={bSlot.skill.skillId} size="sm" />
                        {!hud.isSafeZone && !ready && (
                          <div className="pointer-events-none absolute inset-0 bg-black/65 flex items-center justify-center text-[10px] font-mono tabular-nums">
                            {bSlot.cooldownLeft.toFixed(1)}
                          </div>
                        )}
                        <SkillIcon icon={tpl.icon} className="w-4 h-4" />
                        <span className="absolute top-0 left-0.5 text-[7px] font-mono font-bold text-sky-200">
                          {keyNum}
                        </span>
                      </button>
                    );
                  })}
              </div>

              <div className="flex items-center gap-2.5">
                {hud.angelSwordEquipped && (() => {
                  const cdLeft = hud.angelWingsCooldownLeft ?? 0;
                  const ready = cdLeft <= 0.01;
                  return (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (ready) {
                          setSkillsOpen(false);
                          setStatsOpen(false);
                          setEquipOpen(false);
                          setSummonManagerOpen(false);
                          setTeleportModalOpen(true);
                        }
                      }}
                      aria-label="Đôi Cánh dịch chuyển"
                      className={`relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden rounded-full border shadow-[0_0_18px_rgba(251,191,36,0.32)] ${
                        ready
                          ? 'border-amber-300/80 bg-gradient-to-b from-amber-500/30 to-sky-950/90 text-sky-100 active:scale-95'
                          : 'border-amber-300/35 bg-[#141a22]/80 text-amber-200/70'
                      }`}
                    >
                      <AngelWingsIcon className="w-6 h-6" />
                      {!ready && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[11px] font-mono font-bold tabular-nums text-amber-100">
                          {cdLeft.toFixed(1)}
                        </span>
                      )}
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engineRef.current?.triggerDash();
                  }}
                  className={`relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border ${
                    hud.isSafeZone
                      ? 'border-white/10 bg-[#141a22]/55 text-slate-500 opacity-40'
                      : 'border-white/25 bg-[#1b2430]/80 text-white active:scale-95'
                  }`}
                >
                  {!hud.isSafeZone && dashPct > 0 && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65"
                      style={{ height: `${dashPct}%` }}
                    />
                  )}
                  <Wind className="relative w-5 h-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engineRef.current?.setAttackHold(true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    engineRef.current?.setAttackHold(false);
                  }}
                  onPointerCancel={() => engineRef.current?.setAttackHold(false)}
                  className={`flex h-16 w-16 items-center justify-center rounded-full border shadow-lg ${
                    hud.isSafeZone
                      ? 'border-white/10 bg-[#141a22]/55 text-slate-500 opacity-40'
                      : 'border-rose-300/60 bg-rose-600/85 text-white active:scale-95'
                  }`}
                >
                  <Swords className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>

          {/* === GRID SKILLS MODAL (K / Book Logo) === */}
          {skillsOpen && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm">
              <div className="w-full max-w-4xl max-h-[92dvh] overflow-hidden flex flex-col gap-3 rounded-2xl border border-white/14 bg-[#171e27] p-3.5 sm:p-5 shadow-2xl">
                {/* Modal Header */}
                <div className="shrink-0 flex items-center justify-between gap-3 border-b border-white/10 pb-2.5">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-950/70 border border-indigo-500/35 text-indigo-300">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#f8f5ee] leading-tight">
                        Bảng Kỹ Năng
                      </h2>
                      <div className="text-[11px] text-slate-400">
                        Quản lý kỹ năng đang sở hữu · Gán phím tắt (1, 2, 3) hoặc hủy kỹ năng
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSkillsOpen(false)}
                    aria-label="Đóng"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {(() => {
                  // Collect all currently owned skills from slots and bag
                  const ownedSkillsMap = new Map<SkillId, { skill: OwnedSkill; slotIndex: number | null }>();
                  hud.slots.forEach((s, idx) => {
                    if (s) {
                      ownedSkillsMap.set(s.skill.skillId, { skill: s.skill, slotIndex: idx });
                    }
                  });
                  hud.bag.forEach((b) => {
                    if (!ownedSkillsMap.has(b.skillId)) {
                      ownedSkillsMap.set(b.skillId, { skill: b, slotIndex: null });
                    }
                  });
                  const ownedSkillsList = Array.from(ownedSkillsMap.values());
                  const activeSelectedId =
                    (previewSkillId && ownedSkillsMap.has(previewSkillId) ? previewSkillId : null) ||
                    ownedSkillsList[0]?.skill.skillId ||
                    null;
                  const selectedSkillItem = activeSelectedId ? ownedSkillsMap.get(activeSelectedId) : null;
                  const selectedTpl = activeSelectedId ? getSkillTemplate(activeSelectedId) : null;
                  const activeSubSkills = selectedTpl?.subSkills ?? [];
                  const selectedSubSkill =
                    activeSubSkills.find((s) => s.id === selectedSubSkillId) ?? null;

                  const openCreateManual = () => {
                    setManualNotice(null);
                    setManualEditorState({ mode: 'create', initialManual: null });
                  };

                  const openEditManual = (skillId: SkillId) => {
                    const tpl = getSkillTemplate(skillId);
                    const itemId =
                      tpl.fromItemId && isSkillBookId(tpl.fromItemId)
                        ? tpl.fromItemId
                        : `mat_tich_${skillId}`;
                    const storedItem = readCustomManualStore().items.find((it) => it.id === itemId);
                    const catalogDef = getCatalogItemById(itemId);
                    const initialManual: CustomManualJson = storedItem
                      ? storedItem
                      : catalogDef
                        ? catalogDefToCustomManualJson(catalogDef)
                        : {
                            id: itemId,
                            name: tpl.name.startsWith('Bí Kíp') ? tpl.name : `Bí Kíp: ${tpl.name}`,
                            type: 'skill_book',
                            rarity: 'epic',
                            stats: {
                              mpCost: tpl.mpCost,
                              cooldown: tpl.cooldown,
                              baseDamage: tpl.baseDamage,
                              range: tpl.range,
                            },
                            description: tpl.vfxDescription || tpl.shortDesc,
                            drop_vfx_description:
                              'Mặt đất rung lắc, 4 con rồng đỏ vàng bay hội tụ vào cuốn bí kíp rồi phát ánh sáng bùng nổ.',
                            sub_skills: (tpl.subSkills ?? []).map((s) => ({
                              id: s.id,
                              name: s.name,
                              unlock_condition: {
                                ...(s.unlockCondition.skillLevel
                                  ? { skill_level: s.unlockCondition.skillLevel }
                                  : {}),
                                ...(s.unlockCondition.casts
                                  ? { casts: s.unlockCondition.casts }
                                  : {}),
                                ...(s.unlockCondition.label ? { label: s.unlockCondition.label } : {}),
                              },
                              behavior_type: s.behaviorType,
                              cooldown: s.cooldown,
                              mp_cost: s.mpCost,
                              damage_multiplier: s.damageMultiplier,
                              vfx_description: s.vfxDescription,
                            })),
                          };
                    setManualNotice(null);
                    setManualEditorState({ mode: 'edit', initialManual });
                  };

                  const handleExportManualsJson = () => {
                    const snap = engineRef.current?.getCustomManualPlayerStateSnapshot();
                    const store = readCustomManualStore();
                    downloadCustomManualsBackup(snap);
                    setManualNotice({
                      type: 'ok',
                      text: `Đã xuất ${store.items.length} Mật tịch cùng phím Z / X / V ra tệp .json.`,
                    });
                  };

                  const handleImportManualsJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      try {
                        const parsed = JSON.parse(String(reader.result ?? ''));
                        const res = validateAndParseManualJson(parsed);
                        if (!res.ok) {
                          setManualNotice({ type: 'err', text: res.error });
                          return;
                        }
                        const merged = mergeImportedManuals(res.items, res.playerState);
                        engineRef.current?.syncManualStateAfterImport(res.items, merged.playerState);
                        const firstSkillId = getSkillIdForBook(res.items[0].id);
                        setPreviewSkillId(firstSkillId);
                        setSelectedSubSkillId(res.items[0].sub_skills[0]?.id ?? null);
                        setPreviewReplayToken((t) => t + 1);
                        setManualNotice({
                          type: 'ok',
                          text: `Đã nạp và gộp ${res.items.length} Mật tịch từ tệp JSON.`,
                        });
                      } catch {
                        setManualNotice({
                          type: 'err',
                          text: 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại định dạng tệp.',
                        });
                      }
                    };
                    reader.readAsText(file);
                  };

                  const isManualSkill = (skillId: SkillId) => {
                    const tpl = getSkillTemplate(skillId);
                    return Boolean(
                      (tpl.fromItemId && isSkillBookId(tpl.fromItemId)) ||
                        hasCustomManualOverride(`mat_tich_${skillId}`) ||
                        getCatalogItemById(`mat_tich_${skillId}`)
                    );
                  };

                  return (
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                      {/* Mật tịch Creator & Backup Toolbar */}
                      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#121820]/90 p-2">
                        <button
                          type="button"
                          onClick={openCreateManual}
                          className="min-h-[38px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Tạo Mật tịch mới</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleExportManualsJson}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Xuất JSON</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => manualImportRef.current?.click()}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Nạp JSON</span>
                        </button>
                        <input
                          ref={manualImportRef}
                          type="file"
                          accept=".json,application/json"
                          onChange={handleImportManualsJsonFile}
                          className="hidden"
                        />
                      </div>

                      {manualNotice && (
                        <div
                          className={`rounded-lg border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                            manualNotice.type === 'ok'
                              ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                              : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                          }`}
                        >
                          <span>{manualNotice.text}</span>
                          <button
                            type="button"
                            onClick={() => setManualNotice(null)}
                            className="text-current opacity-75 hover:opacity-100 cursor-pointer"
                            aria-label="Đóng thông báo"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Grid of Owned Skills (matching Balo's 3-column square box style) */}
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-400 px-1 mb-2">
                          <span>Kỹ năng đang sở hữu ({ownedSkillsList.length})</span>
                          <span className="text-[11px] text-indigo-300">Chạm để chọn xem chi tiết</span>
                        </div>

                        {ownedSkillsList.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-white/15 bg-[#121820]/70 py-8 text-center text-xs text-slate-400 px-4">
                            <BookOpen className="w-8 h-8 mx-auto mb-2 text-indigo-400/50" />
                            <p className="font-semibold text-slate-300">Bạn chưa có kỹ năng nào</p>
                            <p className="text-[11px] text-slate-400 mt-1">Đánh quái trong nghĩa trang để nhặt bí kíp học lại kỹ năng!</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-2.5">
                            {ownedSkillsList.map(({ skill, slotIndex }) => {
                              const tpl = getSkillTemplate(skill.skillId);
                              const isSelected = activeSelectedId === skill.skillId;
                              const rInfo = getRarityInfo(skill.rarity);
                              return (
                                <button
                                  key={skill.uid || skill.skillId}
                                  type="button"
                                  onClick={() => {
                                    setPreviewSkillId(skill.skillId);
                                    setSelectedSubSkillId(null);
                                    setPreviewReplayToken((t) => t + 1);
                                  }}
                                  className={`relative flex flex-col items-center justify-between rounded-xl border p-2 aspect-square cursor-pointer transition-all ${
                                    isSelected
                                      ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_14px_rgba(251,191,36,0.25)] ring-1 ring-amber-400'
                                      : 'border-white/12 bg-[#121820]/88 hover:border-white/25 hover:bg-[#18202c]'
                                  }`}
                                >
                                  {/* Top Row: Level & Equipped Slot */}
                                  <div className="w-full flex items-center justify-between text-[9px] font-mono">
                                    <span className="rounded bg-black/60 px-1 py-0.2 text-amber-200">
                                      Lv.{skill.level}
                                    </span>
                                    <span
                                      className={`rounded px-1 py-0.2 font-semibold ${
                                        slotIndex !== null
                                          ? 'border border-emerald-500/40 bg-emerald-950/70 text-emerald-300'
                                          : 'border border-white/10 bg-black/40 text-slate-400'
                                      }`}
                                    >
                                      {slotIndex !== null ? `Phím ${slotIndex + 1}` : 'Chưa gán'}
                                    </span>
                                  </div>

                                  {/* Center: Skill Icon */}
                                  <div
                                    className="flex h-11 w-11 items-center justify-center rounded-xl border"
                                    style={{
                                      borderColor: rInfo.border,
                                      backgroundColor: rInfo.bg,
                                      color: rInfo.color,
                                    }}
                                  >
                                    <SkillIcon icon={tpl.icon} className="w-6 h-6" />
                                  </div>

                                  {/* Bottom: Skill Name & Edit Action for Mật tịch */}
                                  <div className="w-full flex items-center justify-center gap-1 min-w-0">
                                    <span className="truncate text-center text-xs font-semibold text-white">
                                      {tpl.name}
                                    </span>
                                    {isManualSkill(skill.skillId) && (
                                      <span
                                        role="button"
                                        tabIndex={0}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openEditManual(skill.skillId);
                                        }}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            openEditManual(skill.skillId);
                                          }
                                        }}
                                        title={`Sửa ${tpl.name}`}
                                        className="shrink-0 inline-flex items-center gap-0.5 rounded border border-amber-400/45 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                                      >
                                        <Pencil className="w-2.5 h-2.5" />
                                        Sửa
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Selected Skill Detail Card (Compact fixed view directly below grid, matching Balo style) */}
                      {selectedSkillItem && selectedTpl && (
                        <div className="space-y-3 rounded-xl border border-white/10 bg-[#141b24] p-3">
                          {/* Title & Stats */}
                          <div className="flex items-start justify-between gap-3 border-b border-white/8 pb-2.5">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-display text-sm sm:text-base font-bold text-white">
                                  {selectedTpl.name}
                                </h3>
                                <span className="rounded bg-black/50 px-1.5 py-0.2 text-[10px] font-mono text-amber-200 border border-amber-400/30">
                                  Lv.{selectedSkillItem.skill.level}
                                </span>
                                <span
                                  className="text-[10px] font-semibold px-1.5 py-0.2 rounded border"
                                  style={{
                                    borderColor: getRarityInfo(selectedSkillItem.skill.rarity).border,
                                    color: getRarityInfo(selectedSkillItem.skill.rarity).color,
                                  }}
                                >
                                  {getRarityInfo(selectedSkillItem.skill.rarity).label}
                                </span>
                                {isManualSkill(selectedSkillItem.skill.skillId) && (
                                  <button
                                    type="button"
                                    onClick={() => openEditManual(selectedSkillItem.skill.skillId)}
                                    className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Sửa</span>
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                                {selectedTpl.shortDesc}
                              </p>
                            </div>
                            <div className="text-right text-xs font-mono text-slate-400 shrink-0">
                              <div className="text-cyan-300">{selectedTpl.mpCost} MP</div>
                              <div>Hồi: {selectedTpl.cooldown}s</div>
                            </div>
                          </div>

                          {/* Live Animation Preview */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] text-slate-400 gap-2">
                              <span className="truncate">
                                {selectedSubSkill
                                  ? `Mô phỏng chiêu phụ: ${selectedSubSkill.name}`
                                  : 'Mô phỏng chiêu thức chính'}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                {selectedSubSkill && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSubSkillId(null);
                                      setPreviewReplayToken((t) => t + 1);
                                    }}
                                    className="text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                                  >
                                    Xem chiêu chính
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setPreviewReplayToken((t) => t + 1)}
                                  className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 cursor-pointer whitespace-nowrap"
                                >
                                  <Play className="w-3 h-3" />
                                  <span>Phát lại</span>
                                </button>
                              </div>
                            </div>
                            <SkillPreviewCanvas
                              skillId={selectedSkillItem.skill.skillId}
                              subSkill={selectedSubSkill}
                              replayToken={previewReplayToken}
                            />
                          </div>

                          {/* Assign to Slot Controls (Phím 1, 2, 3) */}
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-300">
                              Gán vào ô chiến đấu (Phím 1, 2, 3):
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              {[0, 1, 2].map((slotIdx) => {
                                const slot = hud.slots[slotIdx];
                                const isThisSkill = slot?.skill.skillId === selectedSkillItem.skill.skillId;
                                return (
                                  <button
                                    key={slotIdx}
                                    type="button"
                                    onClick={() =>
                                      engineRef.current?.assignSkillToSlot(
                                        selectedSkillItem.skill.skillId,
                                        slotIdx
                                      )
                                    }
                                    className={`flex flex-col items-center justify-center rounded-lg border py-1.5 px-1 text-center transition-all cursor-pointer ${
                                      isThisSkill
                                        ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200 font-bold shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                                        : 'border-white/12 bg-[#10151d] text-slate-300 hover:bg-[#18202c]'
                                    }`}
                                  >
                                    <span className="font-mono text-[9px] text-slate-400">
                                      Ô {slotIdx + 1} (Phím {slotIdx + 1})
                                    </span>
                                    <span className="text-[11px] font-semibold truncate w-full">
                                      {isThisSkill
                                        ? 'Đang gán'
                                        : slot
                                        ? getSkillTemplate(slot.skill.skillId).name
                                        : 'Trống'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Sub-Skills List for Mật Tịch Books */}
                          {activeSubSkills.length > 0 && (
                            <div className="space-y-2 border-t border-white/10 pt-2.5">
                              <div className="flex items-center justify-between text-[11px] font-semibold text-amber-200">
                                <span>Chiêu phụ Mật Tịch ({activeSubSkills.length})</span>
                                <span className="font-mono font-normal text-slate-400 tabular-nums">
                                  Đã thi triển: {hud.skillCastCounts?.[selectedSkillItem.skill.skillId] ?? 0} lần
                                </span>
                              </div>
                              <div className="space-y-2">
                                {activeSubSkills.map((sub) => {
                                  const castCount =
                                    hud.skillCastCounts?.[selectedSkillItem.skill.skillId] ?? 0;
                                  const evalRes = evaluateSubSkillUnlock(
                                    sub.unlockCondition,
                                    selectedSkillItem.skill.level,
                                    castCount
                                  );
                                  const hudEntry = hud.subSkills?.find(
                                    (s) => s.subSkill.id === sub.id
                                  );
                                  const unlocked = hudEntry ? hudEntry.unlocked : evalRes.unlocked;
                                  const unlockReason = hudEntry
                                    ? hudEntry.unlockReason
                                    : evalRes.progressText;
                                  const boundHotkey =
                                    hudEntry?.boundHotkey ??
                                    (['Z', 'X', 'V'] as const).find(
                                      (hk) => hud.subSkillBindings?.[hk] === sub.id
                                    ) ??
                                    null;
                                  const autoCombo =
                                    hudEntry?.autoCombo ??
                                    hud.subSkillAutoCombo?.[sub.id] !== false;
                                  const isPreviewingThis = selectedSubSkill?.id === sub.id;

                                  return (
                                    <div
                                      key={sub.id}
                                      className={`rounded-xl border p-2.5 space-y-1.5 transition-colors ${
                                        isPreviewingThis
                                          ? 'border-amber-400/70 bg-amber-950/20'
                                          : unlocked
                                            ? 'border-white/12 bg-[#10161e]'
                                            : 'border-white/8 bg-[#0c1016] opacity-80'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                                            <span>{sub.name}</span>
                                            <span
                                              className={`text-[10px] font-semibold ${
                                                unlocked ? 'text-emerald-300' : 'text-amber-300'
                                              }`}
                                            >
                                              {unlocked ? 'Đã mở khóa' : unlockReason}
                                            </span>
                                          </div>
                                          <div className="text-[10.5px] font-mono tabular-nums text-slate-400 mt-0.5">
                                            {getSubSkillBehaviorLabel(sub.behaviorType)} · ×
                                            {sub.damageMultiplier} sát thương · {sub.mpCost} MP ·
                                            Hồi {sub.cooldown}s
                                          </div>
                                          <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                                            {sub.vfxDescription}
                                          </p>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedSubSkillId(sub.id);
                                            setPreviewReplayToken((t) => t + 1);
                                          }}
                                          className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                          <span>Xem thử</span>
                                        </button>
                                      </div>

                                      {unlocked && (
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-1.5 text-[11px]">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              engineRef.current?.toggleSubSkillAutoCombo(sub.id)
                                            }
                                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                                              autoCombo
                                                ? 'border-emerald-400/50 bg-emerald-950/50 text-emerald-200'
                                                : 'border-white/15 bg-white/5 text-slate-400'
                                            }`}
                                          >
                                            <span>Auto-Combo: {autoCombo ? 'Bật' : 'Tắt'}</span>
                                          </button>

                                          <div className="flex items-center gap-1">
                                            <span className="text-slate-400 mr-1 whitespace-nowrap">
                                              Phím tắt:
                                            </span>
                                            {(['Z', 'X', 'V'] as const).map((hk) => {
                                              const isBoundHere = boundHotkey === hk;
                                              return (
                                                <button
                                                  key={hk}
                                                  type="button"
                                                  onClick={() =>
                                                    engineRef.current?.bindSubSkillHotkey(
                                                      sub.id,
                                                      isBoundHere ? null : hk
                                                    )
                                                  }
                                                  className={`min-w-[30px] rounded-lg border px-2 py-1 font-mono font-bold cursor-pointer whitespace-nowrap transition-colors ${
                                                    isBoundHere
                                                      ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                                                      : 'border-white/12 bg-[#141b24] text-slate-300 hover:bg-white/10'
                                                  }`}
                                                >
                                                  {hk}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Action Buttons: Hủy Kỹ Năng */}
                          <div className="border-t border-white/10 pt-2 flex items-center justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                setForgetConfirm({
                                  skillId: selectedSkillItem.skill.skillId,
                                  skillName: selectedTpl.name,
                                  step: 1,
                                })
                              }
                              className="flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-900/60 hover:border-rose-400 cursor-pointer active:scale-95 transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                              <span>Hủy kỹ năng</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* === SECRET MANUAL (MẬT TỊCH) CREATOR / EDITOR MODAL === */}
          {manualEditorState !== null && (
            <SecretManualEditorModal
              mode={manualEditorState.mode}
              initialManual={manualEditorState.initialManual}
              hasLocalOverride={
                manualEditorState.initialManual
                  ? hasCustomManualOverride(manualEditorState.initialManual.id)
                  : false
              }
              isBuiltIn={
                manualEditorState.initialManual
                  ? isBuiltInCatalogManual(manualEditorState.initialManual.id)
                  : false
              }
              onApplyAndPreview={(manual) => {
                registerOrUpdateCatalogManual(manual);
                const skillId = getSkillIdForBook(manual.id);
                upsertCustomManual(manual, { unlockSkillId: skillId });
                engineRef.current?.grantAndUnlockManualForPreview(skillId, manual.rarity, true);
                setPreviewSkillId(skillId);
                setSelectedSubSkillId(manual.sub_skills[0]?.id ?? null);
                setPreviewReplayToken((t) => t + 1);
                setManualEditorState(null);
                setManualNotice({
                  type: 'ok',
                  text: `Đã lưu & mở khóa thử “${manual.name}” (${manual.sub_skills.length} chiêu phụ).`,
                });
              }}
              onRestoreOrDelete={(itemId) => {
                removeCustomManual(itemId);
                const result = restoreOrRemoveCatalogManual(itemId);
                const skillId = getSkillIdForBook(itemId);
                if (result === 'removed') {
                  engineRef.current?.forgetSkillById(skillId);
                  if (previewSkillId === skillId) setPreviewSkillId(null);
                } else {
                  engineRef.current?.restoreCustomManualState();
                }
                setSelectedSubSkillId(null);
                setPreviewReplayToken((t) => t + 1);
                setManualEditorState(null);
                setManualNotice({
                  type: 'ok',
                  text:
                    result === 'restored'
                      ? 'Đã khôi phục Mật tịch về dữ liệu gốc.'
                      : 'Đã xóa Mật tịch tự tạo khỏi thiết bị.',
                });
              }}
              onClose={() => setManualEditorState(null)}
            />
          )}

          {/* === 2-STEP CONFIRMATION MODAL FOR SKILL DELETION === */}
          {forgetConfirm !== null && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-md">
              <div
                className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-4 ${
                  forgetConfirm.step === 1
                    ? 'border-rose-500/40 bg-[#1c1316]'
                    : 'border-red-500/80 bg-[#250f13] shadow-[0_0_30px_rgba(239,68,68,0.3)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                      forgetConfirm.step === 1
                        ? 'border-rose-500/35 bg-rose-950/80 text-rose-400'
                        : 'border-red-500/60 bg-red-950/90 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.4)]'
                    }`}
                  >
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-white text-base">
                      {forgetConfirm.step === 1 ? 'Xác Nhận Hủy Kỹ Năng' : 'Cảnh Báo Lần Cuối!'}
                    </h3>
                    <div
                      className={`text-xs font-mono font-medium ${
                        forgetConfirm.step === 1 ? 'text-rose-300/80' : 'text-red-300 font-bold'
                      }`}
                    >
                      Bước {forgetConfirm.step} / 2
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                  {forgetConfirm.step === 1 ? (
                    <>
                      <p>
                        Bạn có muốn hủy kỹ năng{' '}
                        <span className="font-bold text-white">"{forgetConfirm.skillName}"</span>?
                      </p>
                      <p className="text-slate-400 text-[11px]">
                        Kỹ năng sẽ bị gỡ khỏi ô phím tắt và xóa khỏi danh sách kỹ năng hiện có.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-red-200 font-medium">
                        Xác nhận lần cuối: Kỹ năng{' '}
                        <span className="font-bold text-white">"{forgetConfirm.skillName}"</span> sẽ bị{' '}
                        <span className="text-red-400 font-bold underline">xóa vĩnh viễn</span>!
                      </p>
                      <p className="text-slate-300 text-[11px]">
                        Bạn sẽ phải đi đánh quái nhặt lại bí kíp rơi ra nếu muốn học lại chiêu này.
                      </p>
                    </>
                  )}
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgetConfirm(null)}
                    className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    {forgetConfirm.step === 1 ? 'Hủy bỏ' : 'Quay lại'}
                  </button>

                  {forgetConfirm.step === 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setForgetConfirm((prev) => (prev ? { ...prev, step: 2 } : null))
                      }
                      className="flex-1 rounded-xl border border-rose-500/60 bg-rose-600/85 py-2 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer active:scale-95 transition-transform"
                    >
                      Tiếp tục (1/2)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = forgetConfirm.skillId;
                        engineRef.current?.forgetSkillById(targetId);
                        if (targetId === 'necromancy_summon') {
                          setSummonManagerOpen(false);
                        }
                        setForgetConfirm(null);
                        setPreviewSkillId(null);
                      }}
                      className="flex-1 rounded-xl border border-red-400 bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] cursor-pointer active:scale-95 transition-transform"
                    >
                      Xóa vĩnh viễn
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* === SUMMON MANAGEMENT MODAL (Skull Logo) === */}
          {summonManagerOpen && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm">
              <div className="w-full max-w-xl max-h-[92dvh] overflow-hidden flex flex-col gap-3 rounded-2xl border border-emerald-500/25 bg-[#171e27] p-3.5 sm:p-4 shadow-2xl">
                {/* Modal Header */}
                <div className="shrink-0 flex items-center justify-between gap-3 border-b border-white/10 pb-2.5">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-950/70 border border-emerald-500/35 text-emerald-300">
                      <Skull className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#f8f5ee] leading-tight">
                        Quản Lý Triệu Hồi
                      </h2>
                      <div className="text-[11px] text-slate-400">
                        Danh sách quái đã thu phục · Đệ tử giữ nguyên kỹ năng lúc còn sống
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSummonManagerOpen(false)}
                    aria-label="Đóng"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Soul Counter & Quick Dismiss Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Skull className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-semibold text-emerald-200">
                      Linh hồn: <span className="font-mono text-emerald-300">{hud.soulUsed} / {hud.soulMax}</span> điểm
                    </span>
                    <span className="text-white/20">|</span>
                    <span className="text-slate-300 text-[11px]">
                      {permMinions.length} đệ tử
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={permMinions.length === 0}
                    onClick={() => engineRef.current?.dismissWeakestSummon()}
                    className="rounded-lg border border-rose-400/40 bg-rose-950/50 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-900/70 disabled:opacity-35 cursor-pointer transition-colors"
                  >
                    Giải tán đệ yếu nhất
                  </button>
                </div>

                {/* Necromancy Actions Bar: Trỗi dậy, Thu hồi, Triệu tập */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={hud.deadMinionsCount === 0}
                    onClick={() => engineRef.current?.resurrectAllDeadMinions()}
                    className={`flex-1 min-w-[140px] min-h-[38px] rounded-xl border px-3 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-40 cursor-pointer transition-colors ${
                      hud.deadMinionsCount > 0 && hud.mp < hud.resurrectMpCost
                        ? 'border-rose-400/60 bg-rose-950/75 text-rose-200 hover:bg-rose-900/80'
                        : 'border-emerald-400/60 bg-emerald-600 text-slate-950 hover:bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                    }`}
                  >
                    Trỗi dậy ({hud.deadMinionsCount} gục · {hud.resurrectMpCost} MP)
                  </button>
                  <button
                    type="button"
                    disabled={hud.minions.every((m) => m.recalled)}
                    onClick={() => engineRef.current?.recallAllMinions()}
                    className="min-h-[38px] rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/20 whitespace-nowrap disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    Thu hồi ({hud.minions.filter((m) => !m.recalled).length})
                  </button>
                  <button
                    type="button"
                    disabled={hud.recalledMinionsCount === 0}
                    onClick={() => engineRef.current?.summonRecalledMinions()}
                    className="min-h-[38px] rounded-xl border border-amber-400/40 bg-amber-950/50 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/70 whitespace-nowrap disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    Triệu tập ({hud.recalledMinionsCount})
                  </button>
                </div>

                {/* Minions Grid / Card List */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {hud.minions.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 bg-[#121820]/70 py-10 text-center text-xs text-slate-400 px-4">
                      <Skull className="w-8 h-8 mx-auto mb-2 text-emerald-400/40" />
                      <p className="font-semibold text-slate-300">Chưa có linh hồn nào được thu phục</p>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                        Dùng kỹ năng "Triệu Hồi Từ Cõi Chết" (phím gắn ô) lại gần xác quái vừa hạ gục để triệu hồi đệ tử vĩnh viễn (tối đa 20 điểm linh hồn).
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {hud.minions.map((minion) => {
                        const tierColor =
                          minion.tier === 'boss'
                            ? 'text-red-400 border-red-500/40 bg-red-950/25'
                            : minion.tier === 'sub_boss'
                            ? 'text-amber-300 border-amber-400/40 bg-amber-950/25'
                            : minion.tier === 'elite'
                            ? 'text-sky-300 border-sky-400/40 bg-sky-950/25'
                            : 'text-slate-200 border-slate-500/30 bg-slate-900/30';

                        const tierBadge =
                          minion.tier === 'boss'
                            ? 'Boss'
                            : minion.tier === 'sub_boss'
                            ? 'Phó Boss'
                            : minion.tier === 'elite'
                            ? 'Tinh Anh'
                            : 'Thường';

                        const hpPercent = Math.max(
                          0,
                          Math.min(100, (minion.hp / Math.max(1, minion.maxHp)) * 100)
                        );

                        return (
                          <div
                            key={minion.id}
                            className={`flex flex-col gap-2 rounded-xl border p-3 transition-colors ${tierColor}`}
                          >
                            {/* Card Top: Info & Dismiss Button */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Skull className="w-4 h-4 shrink-0" />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-white text-xs truncate">
                                      {minion.name}
                                    </span>
                                    <span className="text-[10px] font-medium text-slate-300/90">
                                      · {tierBadge}
                                    </span>
                                    <span
                                      className={`text-[10px] font-semibold ${
                                        minion.isDead
                                          ? 'text-rose-300'
                                          : minion.recalled
                                          ? 'text-amber-300'
                                          : 'text-emerald-300'
                                      }`}
                                    >
                                      ·{' '}
                                      {minion.isDead
                                        ? minion.recalled
                                          ? 'Tử trận (đã thu hồi)'
                                          : 'Tử trận'
                                        : minion.recalled
                                        ? 'Đã thu hồi'
                                        : 'Đang xuất chiến'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-300 tabular-nums">
                                    {minion.isTemporary ? (
                                      <span className="font-semibold text-sky-300">
                                        Linh thú tạm thời · Còn {Math.max(1, Math.ceil(minion.life))}s
                                      </span>
                                    ) : (
                                      <>
                                        Chiếm{' '}
                                        <span className="font-semibold text-emerald-300">
                                          {minion.soulCost}
                                        </span>{' '}
                                        điểm linh hồn
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => engineRef.current?.dismissSummonById(minion.id)}
                                className="shrink-0 flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/60 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-900/80 hover:border-rose-400 cursor-pointer active:scale-95 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hủy bỏ</span>
                              </button>
                            </div>

                            {/* HP Bar */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] text-slate-300 font-mono tabular-nums">
                                <span>HP</span>
                                <span>
                                  {Math.round(minion.hp)} / {minion.maxHp}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/60">
                                <div
                                  className={`h-full transition-all duration-300 ${
                                    minion.isDead
                                      ? 'bg-rose-600/80'
                                      : minion.recalled
                                      ? 'bg-amber-400/80'
                                      : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${hpPercent}%` }}
                                />
                              </div>
                            </div>

                            {/* Retained Skills Section */}
                            <div className="space-y-1 border-t border-white/10 pt-2">
                              <div className="text-[10px] font-medium text-slate-400">
                                Kỹ năng đang sở hữu ({minion.skills?.length || 0}):
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {minion.skills && minion.skills.length > 0 ? (
                                  minion.skills.map((skName, sIdx) => (
                                    <span
                                      key={sIdx}
                                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-950/50 px-2 py-0.5 text-[10px] font-medium text-emerald-200"
                                    >
                                      <Sparkles className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                                      <span>{skName}</span>
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[10px] text-slate-500 italic">
                                    Chém thường
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* === STATS ALLOCATION PANEL (C) === */}
          {statsOpen && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-white/14 bg-[#171e27] p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#f8f5ee]">
                      Bảng Chỉ Số Nhân Vật
                    </h2>
                    <div className="text-xs text-slate-400 tabular-nums">
                      Cấp {hud.level} · Điểm tiềm năng còn lại:{' '}
                      <span className="font-semibold text-amber-300">{hud.statPoints}</span> (+3 điểm/cấp)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStatsOpen(false)}
                    aria-label="Đóng"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#12171f] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400">Nghề nghiệp hiện tại</div>
                    <div
                      className={`text-xs font-bold ${
                        hud.profession === 'farmer'
                          ? 'text-emerald-300'
                          : hud.profession === 'blacksmith'
                            ? 'text-orange-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {hud.profession === 'farmer'
                        ? 'Nông Dân (Được phép vào Farm)'
                        : hud.profession === 'blacksmith'
                          ? 'Thợ Rèn (Được phép vào Hang Thợ Rèn)'
                          : 'Mạo Hiểm Giả'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.setProfession('adventurer')}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        hud.profession === 'adventurer'
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-white/12 bg-[#1a222d] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Mạo Hiểm Giả
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.setProfession('farmer')}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        hud.profession === 'farmer'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/12 bg-[#1a222d] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Nông Dân
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.setProfession('blacksmith')}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        hud.profession === 'blacksmith'
                          ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                          : 'border-white/12 bg-[#1a222d] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Thợ Rèn
                    </button>
                  </div>
                </div>

                {hud.heavyShieldActive && (
                  <div className="rounded-xl border border-amber-400/35 bg-amber-950/30 px-3 py-2 text-[11px] text-amber-200 leading-snug">
                    Đang cầm <span className="font-semibold">Khiên to</span>: giảm{' '}
                    <span className="font-mono">25% SPD</span>,{' '}
                    <span className="font-mono">25% tốc đánh</span> và{' '}
                    <span className="font-mono">30% sát thương ATK</span> (không ảnh hưởng INT phép).
                  </div>
                )}

                <div className="space-y-2">
                  {STAT_META.map((st) => {
                    const effVal =
                      st.key === 'hp'
                        ? hud.effectiveStats.maxHp
                        : st.key === 'mp'
                        ? hud.effectiveStats.maxMp
                        : hud.effectiveStats[st.key];
                    const pts = hud.allocatedStats[st.key] || 0;
                    return (
                      <div
                        key={st.key}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12171f] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-amber-300 w-9">
                              {st.label}
                            </span>
                            <span className="text-sm font-bold text-white tabular-nums">
                              {effVal}
                            </span>
                            {pts > 0 && (
                              <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                                (+{pts} điểm)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {st.desc} · {st.perPoint}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={hud.statPoints <= 0}
                          onClick={() => engineRef.current?.allocateStat(st.key)}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                            hud.statPoints > 0
                              ? 'border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/40 cursor-pointer'
                              : 'border-white/10 bg-white/5 text-slate-600 cursor-not-allowed'
                          }`}
                          title={`Cộng 1 điểm ${st.label}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile quick summon controls inside Stats modal */}
                <div className="md:hidden border-t border-white/10 pt-3 flex items-center justify-between gap-2 text-xs tabular-nums">
                  <button
                    type="button"
                    disabled={hud.subBossAlive}
                    onClick={() => engineRef.current?.summonSubBossNow()}
                    className="flex-1 h-9 rounded-lg border border-amber-400/45 bg-amber-500/15 text-amber-200 font-medium disabled:opacity-45"
                  >
                    {hud.subBossAlive ? 'Boss Vàng sống' : `Boss Vàng (${formatCountdown(hud.subBossCountdown)})`}
                  </button>
                  <button
                    type="button"
                    disabled={hud.bossAlive}
                    onClick={() => engineRef.current?.summonBossNow()}
                    className="flex-1 h-9 rounded-lg border border-red-400/45 bg-red-500/15 text-red-200 font-medium disabled:opacity-45"
                  >
                    {hud.bossAlive ? 'Boss Đỏ sống' : `Boss Đỏ (${formatCountdown(hud.bossCountdown)})`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* === BALO & NGUYÊN LIỆU MODAL (I) — Portrait 2-Column RPG Layout === */}
          {equipOpen && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm">
              <div className="w-full max-w-2xl max-h-[92dvh] overflow-hidden flex flex-col gap-3 rounded-2xl border border-white/14 bg-[#171e27] p-3 sm:p-4 shadow-2xl">
                {/* Modal Header */}
                <div className="shrink-0 flex items-center justify-between gap-3 border-b border-white/10 pb-2.5">
                  <div className="min-w-0">
                    <h2 className="font-display text-base sm:text-lg font-bold text-[#f8f5ee] leading-tight">
                      Balo
                    </h2>
                    <div className="text-[11px] text-slate-400 truncate">
                      Kéo thả sang ô trang bị, chạm xem chỉ số hoặc bấm đúp mặc/tháo
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEquipOpen(false)}
                    aria-label="Đóng"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Parallel 2-Column Body (42% Left Hero & 6 Slots | 58% Right Grid & Quick Tooltip) */}
                <div className="grid grid-cols-[42%_minmax(0,1fr)] gap-2.5 sm:gap-4 flex-1 min-h-0 items-stretch">
                  {/* Left Column (~42%): Hero Preview + 6 Compact Equip Slots (2 cols x 3 rows) */}
                  <div className="flex flex-col items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#12171f] p-2 sm:p-3 min-h-0 overflow-y-auto">
                    <div className="flex flex-col items-center gap-1 shrink-0 w-full">
                      <HeroPortrait
                        equippedGear={hud.equippedGear}
                        gender={characterProfile?.gender ?? 'male'}
                        appearance={characterProfile?.appearance}
                        size={80}
                        className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl border border-white/12 shrink-0"
                      />
                      <span className="text-[10px] sm:text-[11px] text-slate-400 text-center leading-tight truncate max-w-full">
                        {hud.heavyShieldActive
                          ? 'Khiên to (-25% SPD/TĐ, -30% ATK)'
                          : equippedBook
                          ? 'Cầm Sách phép (Ô 4–5)'
                          : rightIs2H
                          ? 'Vũ khí 2 tay'
                          : hud.equippedGear.armor
                          ? 'Đang mặc giáp'
                          : 'Trang phục cơ bản'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-2 gap-y-2.5 w-full place-items-center pt-1">
                      {EQUIP_SLOTS_ORDER.map((slotKey) => {
                        const eq = hud.equippedGear[slotKey];
                        const lockedBy2H = slotKey === 'leftHand' && rightIs2H;
                        const rInfo = eq ? getRarityInfo(eq.rarity) : null;
                        const dragIsHand =
                          gearDrag?.item.slot === 'leftHand' || gearDrag?.item.slot === 'rightHand';
                        const isValidTarget =
                          gearDrag?.source === 'bag' &&
                          (gearDrag.item.slot === slotKey ||
                            (dragIsHand && (slotKey === 'leftHand' || slotKey === 'rightHand')));
                        const isHoveredTarget =
                          isValidTarget && gearDrag?.overEquipSlot === slotKey;
                        const isSelected =
                          selectedGear?.source === 'equip' &&
                          eq !== null &&
                          selectedGear.item.uid === eq.uid;
                        const placeholderIcon: EquipmentItem['icon'] =
                          slotKey === 'rightHand'
                            ? 'sword'
                            : slotKey === 'leftHand'
                            ? 'shield'
                            : slotKey === 'armor'
                            ? 'cape'
                            : slotKey === 'helmet'
                            ? 'helmet'
                            : slotKey === 'cape'
                            ? 'cape'
                            : 'ring';

                        return (
                          <div
                            key={slotKey}
                            className="flex flex-col items-center gap-0.5 w-full min-w-0"
                          >
                            <div
                              data-drop-equip-slot={slotKey}
                              onPointerDown={
                                eq ? (e) => startGearPointerDown(e, 'equip', eq) : undefined
                              }
                              title={
                                lockedBy2H
                                  ? 'Tay trái đang bị vũ khí 2 tay chiếm'
                                  : eq
                                  ? `${eq.name} (${EQUIP_SLOT_LABELS[slotKey]}) · ${eq.statLabel}`
                                  : `${EQUIP_SLOT_LABELS[slotKey]} — kéo đồ vào`
                              }
                              style={
                                isHoveredTarget
                                  ? {
                                      borderColor: '#22d3ee',
                                      backgroundColor: 'rgba(8,145,178,0.32)',
                                    }
                                  : isValidTarget
                                  ? {
                                      borderColor: '#38bdf8',
                                      backgroundColor: 'rgba(14,116,144,0.18)',
                                    }
                                  : eq?.redGlow
                                  ? {
                                      borderColor: '#ef4444',
                                      backgroundColor: 'rgba(127, 29, 29, 0.38)',
                                      boxShadow: '0 0 12px rgba(239,68,68,0.52)',
                                    }
                                  : rInfo
                                  ? { borderColor: rInfo.border, backgroundColor: rInfo.bg }
                                  : undefined
                              }
                              className={`relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl border text-white transition-colors ${
                                eq
                                  ? 'cursor-grab active:cursor-grabbing touch-none hover:brightness-110'
                                  : lockedBy2H
                                  ? 'border-amber-400/25 bg-amber-950/20 opacity-55'
                                  : 'border-dashed border-white/15 bg-[#0d1218]/80'
                              } ${isSelected ? 'ring-2 ring-cyan-400/80' : ''} ${
                                gearDrag?.source === 'equip' && eq && gearDrag.item.uid === eq.uid
                                  ? 'opacity-40 scale-95'
                                  : ''
                              }`}
                            >
                              {lockedBy2H ? (
                                <span className="text-[8px] font-mono font-bold text-amber-300/90 text-center leading-tight px-0.5">
                                  2 tay
                                </span>
                              ) : (
                                <EquipIcon
                                  icon={eq ? eq.icon : placeholderIcon}
                                  boneColors={eq?.boneColors}
                                  className={`w-5 h-5 sm:w-6 sm:h-6 pointer-events-none ${eq ? '' : 'opacity-30'}`}
                                />
                              )}
                              {eq && (eq.enhanceLevel ?? 0) > 0 && (
                                <span className="pointer-events-none absolute top-0.5 right-0.5 font-mono tabular-nums text-[8.5px] font-bold text-[#fde047] drop-shadow">
                                  +{eq.enhanceLevel}
                                </span>
                              )}
                              {eq && isTwoHandedItem(eq) && (
                                <span className="pointer-events-none absolute bottom-0.5 left-0.5 font-mono text-[7px] font-bold text-amber-300 bg-black/65 px-0.5 rounded">
                                  2H
                                </span>
                              )}
                            </div>
                            <span
                              className="text-[9.5px] font-medium leading-none truncate max-w-full"
                              style={
                                eq && rInfo
                                  ? { color: eq.redGlow ? '#fca5a5' : rInfo.color }
                                  : { color: lockedBy2H ? '#fbbf24' : '#94a3b8' }
                              }
                            >
                              {lockedBy2H ? 'Đang chiếm' : EQUIP_SLOT_LABELS[slotKey]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Column (~58%): Compact Tabs + 3-Column Square Grid + Fixed Quick-Inspect Box */}
                  <div
                    data-drop-bag-zone="true"
                    className={`flex flex-col gap-2.5 min-w-0 min-h-0 rounded-xl border p-2.5 sm:p-3.5 transition-colors ${
                      gearDrag?.source === 'equip' && gearDrag.overBag
                        ? 'border-cyan-400 bg-cyan-950/35'
                        : gearDrag?.source === 'equip'
                        ? 'border-cyan-400/50 bg-[#12171f]'
                        : 'border-white/10 bg-[#12171f]'
                    }`}
                  >
                    {/* 2 Compact Tabs on top of Right Column */}
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#0d1218] p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setBagTab('equip');
                          setSelectedBone(null);
                        }}
                        className={`flex min-h-[38px] items-center justify-center gap-1 rounded-lg px-1.5 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          bagTab === 'equip'
                            ? 'bg-[#222d3b] text-[#f8f5ee] border border-cyan-400/35'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        <span>Trang bị</span>
                        <span className="font-mono tabular-nums text-[10px] sm:text-[11px] opacity-85">
                          ({hud.equipBag.length}/{MAX_EQUIP_BAG})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBagTab('materials');
                          setSelectedGear(null);
                        }}
                        className={`flex min-h-[38px] items-center justify-center gap-1 rounded-lg px-1.5 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          bagTab === 'materials'
                            ? 'bg-[#222d3b] text-[#f8f5ee] border border-amber-400/35'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        <span>Nguyên liệu</span>
                      </button>
                    </div>

                    {/* 3-Column Item Grid (locally scrollable if >12 items) */}
                    <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                      {bagTab === 'equip' ? (
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                          {Array.from({ length: MAX_EQUIP_BAG }).map((_, slotIdx) => {
                            const item = hud.equipBag[slotIdx];
                            if (!item) {
                              return (
                                <div
                                  key={`empty-${slotIdx}`}
                                  className="aspect-square min-h-[48px] rounded-xl border border-dashed border-white/12 bg-[#0d1218]/75 touch-pan-y"
                                />
                              );
                            }
                            const rInfo = getRarityInfo(item.rarity);
                            const isDraggingThis =
                              gearDrag?.source === 'bag' && gearDrag.item.uid === item.uid;
                            const isSelected =
                              selectedGear?.source === 'bag' && selectedGear.item.uid === item.uid;

                            return (
                              <button
                                key={item.uid}
                                type="button"
                                onPointerDown={(e) => startGearPointerDown(e, 'bag', item)}
                                title={`${item.name} (${EQUIP_SLOT_LABELS[item.slot]}) · ${item.statLabel}`}
                                style={
                                  item.redGlow
                                    ? {
                                        borderColor: '#ef4444',
                                        backgroundColor: 'rgba(127, 29, 29, 0.35)',
                                        boxShadow: '0 0 12px rgba(239, 68, 68, 0.58)',
                                      }
                                    : { borderColor: rInfo.border, backgroundColor: rInfo.bg }
                                }
                                className={`relative aspect-square min-h-[48px] flex items-center justify-center rounded-xl border p-0.5 overflow-hidden text-white touch-none cursor-grab active:cursor-grabbing transition-transform hover:brightness-110 ${
                                  isDraggingThis ? 'opacity-35 scale-95' : ''
                                } ${isSelected ? 'ring-2 ring-white/85' : ''}`}
                              >
                                <ItemVisualIcon
                                  item={item}
                                  className="w-8 h-8 sm:w-9 sm:h-9 pointer-events-none"
                                  imageClassName="w-full h-full object-contain rounded-[9px] pointer-events-none"
                                />
                                {(item.enhanceLevel ?? 0) > 0 && (
                                  <span className="pointer-events-none absolute top-1 right-1.5 z-10 font-mono tabular-nums text-[10px] font-bold text-[#fde047] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                                    +{item.enhanceLevel}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                          {BONE_META.map((bone) => {
                            const qty = (hud.boneMaterials ?? EMPTY_BONE_MATERIALS)[bone.key] ?? 0;
                            const isSelected = selectedBone === bone.key;
                            return (
                              <button
                                key={bone.key}
                                type="button"
                                onClick={() => setSelectedBone(bone.key)}
                                title={`${bone.label} (×${qty})`}
                                style={{
                                  borderColor: bone.border,
                                  backgroundColor: bone.bg,
                                  color: bone.color,
                                }}
                                className={`relative aspect-square min-h-[52px] flex items-center justify-center rounded-xl border p-1.5 transition-transform hover:brightness-110 cursor-pointer ${
                                  isSelected ? 'ring-2 ring-white/85' : ''
                                }`}
                              >
                                <BoneIcon className="w-6 h-6 sm:w-7 sm:h-7 pointer-events-none" />
                                <span className="pointer-events-none absolute bottom-1 right-1.5 font-mono tabular-nums text-[10px] font-bold text-[#f8f5ee] drop-shadow">
                                  ×{qty}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Fixed Compact Quick-Inspect Box right below Right Column Grid */}
                    <div className="shrink-0 rounded-xl border border-white/10 bg-[#0d1218] p-2.5 min-h-[76px] flex items-center justify-between gap-2">
                      {bagTab === 'equip' ? (
                        selectedGear ? (
                          <>
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <div
                                style={
                                  selectedGear.item.redGlow
                                    ? {
                                        borderColor: '#ef4444',
                                        backgroundColor: 'rgba(127, 29, 29, 0.42)',
                                      }
                                    : {
                                        borderColor: getRarityInfo(selectedGear.item.rarity).border,
                                        backgroundColor: getRarityInfo(selectedGear.item.rarity).bg,
                                      }
                                }
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-white overflow-hidden"
                              >
                                  <ItemVisualIcon
                                    item={selectedGear.item}
                                    className="w-7 h-7"
                                    imageClassName="w-full h-full object-contain rounded-[7px]"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div
                                    className="text-xs sm:text-sm font-bold truncate"
                                    style={{ color: getRarityInfo(selectedGear.item.rarity).color }}
                                  >
                                    {selectedGear.item.name}
                                  </div>
                                  <div className="text-[10px] sm:text-[11px] text-slate-300 leading-snug line-clamp-2">
                                    {selectedGear.item.isSkillBook
                                      ? 'Bí kíp võ công'
                                      : selectedGear.item.isConsumable
                                        ? 'Vật phẩm tiêu hao'
                                        : `${EQUIP_SLOT_LABELS[selectedGear.item.slot]}${isTwoHandedItem(selectedGear.item) ? ' (2 tay)' : ''}`}
                                    {' · '}
                                    {selectedGear.item.statLabel}
                                    {selectedGear.item.description && (
                                      <span className="block text-slate-400">
                                        {selectedGear.item.description}
                                      </span>
                                    )}
                                    {isHeavyShieldItem(selectedGear.item) && (
                                      <span className="block text-amber-300">
                                        -25% SPD · -25% tốc đánh · -30% ATK
                                      </span>
                                    )}
                                    {isSpellbookItem(selectedGear.item) && (
                                      <span className="block text-sky-300">
                                        Ghi tối đa 2 kỹ năng ({getBookAllowedRarityLabel(selectedGear.item.bookTier ?? 'white')})
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 shrink-0">
                                {isSpellbookItem(selectedGear.item) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setBookMsg(null);
                                      setBookTargetSlot(0);
                                      setBookModalOpen(true);
                                    }}
                                    className="min-h-[40px] rounded-lg bg-sky-600 px-3 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer whitespace-nowrap"
                                  >
                                    Khảm phép
                                  </button>
                                )}
                                {selectedGear.source === 'bag' &&
                                (selectedGear.item.isSkillBook || selectedGear.item.isConsumable) ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      engineRef.current?.useInventoryItem(selectedGear.item.uid);
                                      setSelectedGear(null);
                                    }}
                                    className="min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                                  >
                                    Sử dụng
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (selectedGear.source === 'bag') {
                                        engineRef.current?.equipGearItem(selectedGear.item.uid);
                                      } else {
                                        const placedSlot =
                                          (EQUIP_SLOTS_ORDER.find(
                                            (k) => hud.equippedGear[k]?.uid === selectedGear.item.uid
                                          ) as EquipSlotKey | undefined) ?? selectedGear.item.slot;
                                        engineRef.current?.unequipGearSlot(placedSlot);
                                      }
                                      setSelectedGear(null);
                                    }}
                                    className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap ${
                                      selectedGear.source === 'bag'
                                        ? 'bg-cyan-600 hover:bg-cyan-500'
                                        : 'bg-rose-600 hover:bg-rose-500'
                                    }`}
                                  >
                                    {selectedGear.source === 'bag' ? 'Mặc' : 'Tháo'}
                                  </button>
                                )}
                              </div>
                            </>
                        ) : (
                          <div className="text-[11px] text-slate-400 leading-snug">
                            {gearDrag?.source === 'equip'
                              ? 'Thả vào lưới bên phải để tháo trang bị về Balo.'
                              : 'Chạm vào ô vật phẩm để xem tên & chỉ số. Kéo thả hoặc bấm đúp để mặc/tháo.'}
                          </div>
                        )
                      ) : selectedBone ? (
                        (() => {
                          const bone =
                            BONE_META.find((b) => b.key === selectedBone) ?? BONE_META[0];
                          const qty = (hud.boneMaterials ?? EMPTY_BONE_MATERIALS)[bone.key] ?? 0;
                          return (
                            <div className="flex items-center gap-2.5 min-w-0 w-full">
                              <div
                                style={{
                                  borderColor: bone.border,
                                  backgroundColor: bone.bg,
                                  color: bone.color,
                                }}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                              >
                                <BoneIcon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline justify-between gap-2">
                                  <span
                                    className="text-xs sm:text-sm font-bold truncate"
                                    style={{ color: bone.color }}
                                  >
                                    {bone.label}
                                  </span>
                                  <span className="font-mono tabular-nums text-xs font-bold text-[#f8f5ee]">
                                    ×{qty}
                                  </span>
                                </div>
                                <div className="text-[10px] sm:text-[11px] text-slate-300 leading-snug line-clamp-2">
                                  {bone.source}
                                </div>
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="text-[11px] text-slate-400 leading-snug">
                          Chạm vào ô xương để xem tên, số lượng và nguồn rơi từ quái/Boss.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Spellbook Inscription Sub-Modal */}
          {bookModalOpen && liveSelectedBook && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-sky-400/35 bg-[#151c26] p-4 shadow-2xl space-y-3.5 max-h-[88dvh] overflow-y-auto">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#f8f5ee] truncate">
                      {liveSelectedBook.item.name}
                    </h3>
                    <p className="text-[11px] text-sky-300">
                      Cho phép ghi:{' '}
                      <span className="font-semibold">
                        {getBookAllowedRarityLabel(liveSelectedBook.item.bookTier ?? 'white')}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBookModalOpen(false);
                      setBookMsg(null);
                    }}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                    aria-label="Đóng"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* 2 Inscription Slots (Ô 4 & Ô 5) */}
                <div className="grid grid-cols-2 gap-2.5">
                  {([0, 1] as const).map((sIdx) => {
                    const sk = liveSelectedBook.item.inscribedSkills?.[sIdx] ?? null;
                    const tpl = sk ? getSkillTemplate(sk.skillId) : null;
                    const rInfo = sk ? getRarityInfo(sk.rarity) : null;
                    const activeTarget = bookTargetSlot === sIdx;
                    return (
                      <div
                        key={sIdx}
                        onClick={() => setBookTargetSlot(sIdx)}
                        className={`rounded-xl border p-2.5 cursor-pointer transition-colors ${
                          activeTarget
                            ? 'border-sky-400 bg-sky-950/35'
                            : 'border-white/12 bg-[#10161e] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className="font-mono text-[10px] font-bold text-sky-300">
                            Ô phím {4 + sIdx}
                          </span>
                          {sk && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const res = engineRef.current?.removeSkillFromBook(
                                  liveSelectedBook.item.uid,
                                  liveSelectedBook.source,
                                  sIdx
                                );
                                if (res) setBookMsg({ ok: res.ok, text: res.message });
                              }}
                              className="text-[10px] text-rose-300 hover:text-rose-200 cursor-pointer"
                            >
                              Gỡ
                            </button>
                          )}
                        </div>
                        {sk && tpl && rInfo ? (
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              style={{ borderColor: rInfo.border, backgroundColor: rInfo.bg }}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-white"
                            >
                              <SkillIcon icon={tpl.icon} className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">
                                {tpl.name}
                              </div>
                              <div className="text-[10px]" style={{ color: rInfo.color }}>
                                {rInfo.label} · Lv.{sk.level}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="h-9 flex items-center text-[11px] text-slate-400">
                            Chưa ghi kỹ năng
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {bookMsg && (
                  <div
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                      bookMsg.ok
                        ? 'border-emerald-400/35 bg-emerald-950/30 text-emerald-200'
                        : 'border-rose-400/35 bg-rose-950/30 text-rose-200'
                    }`}
                  >
                    {bookMsg.text}
                  </div>
                )}

                {/* Owned Skills Picker */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-300">
                    Chọn kỹ năng để ghi vào Ô phím {bookTargetSlot !== null ? 4 + bookTargetSlot : 4}:
                  </div>
                  {allLearnedSkills.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 p-3 text-center text-xs text-slate-400">
                      Chưa có kỹ năng nào để ghi vào sách.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-1.5">
                      {allLearnedSkills.map((sk) => {
                        const tpl = getSkillTemplate(sk.skillId);
                        const rInfo = getRarityInfo(sk.rarity);
                        const allowed = canInscribeSkillInBook(
                          liveSelectedBook.item.bookTier ?? 'white',
                          sk.rarity
                        );
                        return (
                          <button
                            key={sk.uid}
                            type="button"
                            disabled={!allowed}
                            onClick={() => {
                              const slotIdx = bookTargetSlot ?? 0;
                              const res = engineRef.current?.inscribeSkillToBook(
                                liveSelectedBook.item.uid,
                                liveSelectedBook.source,
                                slotIdx,
                                sk
                              );
                              if (res) setBookMsg({ ok: res.ok, text: res.message });
                            }}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                              allowed
                                ? 'border-white/12 bg-[#10161e] hover:border-sky-400/60 hover:bg-sky-950/25 cursor-pointer'
                                : 'border-white/5 bg-[#0c1016] opacity-45 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                style={{ borderColor: rInfo.border, backgroundColor: rInfo.bg }}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-white"
                              >
                                <SkillIcon icon={tpl.icon} className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-white truncate">
                                  {tpl.name}
                                </div>
                                <div className="text-[10px]" style={{ color: rInfo.color }}>
                                  {rInfo.label} · Lv.{sk.level} · {tpl.mpCost} MP
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-medium shrink-0 whitespace-nowrap text-sky-300">
                              {allowed ? `Ghi vào Ô ${4 + (bookTargetSlot ?? 0)}` : 'Quá cấp sách'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Floating Drag Ghost for Mouse & Touch Drag-and-Drop */}
          {gearDrag && (
            <div
              className="pointer-events-none fixed z-50 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl border-2 text-white shadow-2xl"
              style={{
                left: gearDrag.x,
                top: gearDrag.y,
                borderColor: getRarityInfo(gearDrag.item.rarity).color,
                backgroundColor: getRarityInfo(gearDrag.item.rarity).bg,
              }}
            >
              <EquipIcon
                icon={gearDrag.item.icon}
                boneColors={gearDrag.item.boneColors}
                className="w-6 h-6"
              />
            </div>
          )}

          {/* Quick Reopen Button when standing near the Blacksmith entrance rug */}
          {hud.zone === 'citadel' && hud.nearBlacksmith && !anyModalOpen && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30">
              <button
                type="button"
                onClick={() => engineRef.current?.openBlacksmithManually()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#fbbf24] bg-gradient-to-b from-[#6b3c12]/95 to-[#2b1708]/95 text-[#fef08a] text-sm font-bold shadow-[0_0_24px_rgba(245,158,11,0.45)] hover:brightness-110 cursor-pointer whitespace-nowrap"
              >
                <Flame className="w-4 h-4 text-[#fbbf24]" />
                <span>Mở Lò Rèn</span>
              </button>
            </div>
          )}

          {/* Quick Action Button near Kệ Sách Võ Công in Training Room */}
          {hud.zone === 'training' && hud.nearBookshelf && !anyModalOpen && (
            <div className="fixed bottom-32 sm:bottom-24 left-1/2 -translate-x-1/2 z-30">
              <button
                type="button"
                onClick={() => engineRef.current?.openBookshelfManually()}
                className="flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-amber-300 bg-gradient-to-b from-amber-800/95 to-[#2b1a07]/95 text-amber-100 text-sm font-bold shadow-[0_0_24px_rgba(251,191,36,0.45)] hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-amber-300" />
                <span>Mở Kệ Sách</span>
              </button>
            </div>
          )}

          {/* Kệ Sách Võ Công Modal (Mobile-first scrollable catalog of all skills & manuals) */}
          {bookshelfOpen && (() => {
            const list = hud.bookshelfSkills ?? [];
            const totalLearned = list.filter((e) => e.learned).length;
            return (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-3 backdrop-blur-sm"
                onClick={() => setBookshelfOpen(false)}
              >
                <div
                  className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-amber-400/35 bg-[#121821]/95 text-slate-100 shadow-[0_24px_60px_rgba(0,0,0,0.68)]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                    <div className="min-w-0">
                      <h2 className="flex items-center gap-2 text-base font-bold text-amber-200">
                        <BookOpen className="h-4.5 w-4.5 shrink-0 text-amber-300" />
                        <span className="truncate">Kệ Sách Võ Công</span>
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                        Đã học {totalLearned}/{list.length} kỹ năng · Ô trống 1–3 tự điền
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => engineRef.current?.learnAllSkillsFromBookshelf()}
                        className="min-h-[40px] rounded-xl border border-amber-300/75 bg-amber-600/30 px-3 text-xs font-bold text-amber-100 hover:bg-amber-500/40 active:scale-95 cursor-pointer whitespace-nowrap"
                      >
                        Học Tất Cả
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookshelfOpen(false)}
                        aria-label="Đóng Kệ Sách"
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
                    {list.map((entry) => {
                      const rInfo = getRarityInfo(entry.rarity);
                      const inSlot = entry.equippedSlotIndex !== null;
                      return (
                        <div
                          key={`shelf_${entry.skillId}`}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#171f2b]/90 p-2.5"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <div
                              style={{ borderColor: rInfo.border, backgroundColor: rInfo.bg }}
                              className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
                            >
                              {entry.image ? (
                                <img
                                  src={entry.image}
                                  alt={entry.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <SkillIcon icon={entry.icon} className="h-5 w-5 text-white" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-1.5">
                                <span className="truncate text-sm font-bold text-slate-100">
                                  {entry.name}
                                </span>
                                <span
                                  style={{ color: rInfo.color }}
                                  className="font-mono text-[10px] whitespace-nowrap"
                                >
                                  {rInfo.label}
                                  {entry.subSkillCount > 0 ? ` · ${entry.subSkillCount} chiêu phụ` : ''}
                                </span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-slate-400">
                                {entry.shortDesc}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-1">
                            {!entry.learned ? (
                              <button
                                type="button"
                                onClick={() => engineRef.current?.learnSkillFromBookshelf(entry.skillId)}
                                className="min-h-[40px] rounded-lg border border-amber-300/80 bg-amber-500/25 px-3 text-xs font-bold text-amber-100 hover:bg-amber-500/40 active:scale-95 cursor-pointer whitespace-nowrap"
                              >
                                Học
                              </button>
                            ) : (
                              <>
                                <span className="flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300 whitespace-nowrap">
                                  <Check className="h-3 w-3" />
                                  {inSlot ? `Ô ${entry.equippedSlotIndex! + 1}` : 'Đã học'}
                                </span>
                                {!inSlot && (
                                  <button
                                    type="button"
                                    onClick={() => engineRef.current?.learnSkillFromBookshelf(entry.skillId)}
                                    className="min-h-[34px] rounded-lg border border-sky-400/50 bg-sky-900/35 px-2.5 text-[11px] font-semibold text-sky-100 hover:bg-sky-800/45 active:scale-95 cursor-pointer whitespace-nowrap"
                                  >
                                    Trang bị
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Quick Action Buttons near Goddess Statue / Angel Sword in Citadel */}
          {hud.zone === 'citadel' &&
            (hud.nearGoddessStatue || hud.nearAngelSword) &&
            !anyModalOpen && (
              <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-2.5">
                {hud.nearAngelSword && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.pickupAngelSword()}
                    className="flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-amber-300 bg-gradient-to-b from-amber-600/95 via-amber-800/95 to-[#2b1a07]/95 text-amber-100 text-sm font-bold shadow-[0_0_26px_rgba(254,240,138,0.52)] hover:brightness-110 cursor-pointer whitespace-nowrap"
                  >
                    <Sword className="w-4 h-4 text-amber-200" />
                    <span>Nhặt Thánh Kiếm Thiên Thần [E]</span>
                  </button>
                )}
                {hud.nearGoddessStatue && (
                  <button
                    type="button"
                    onClick={() => setAppearanceModalOpen(true)}
                    className="flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-amber-400/80 bg-gradient-to-b from-[#1e293b]/95 to-[#0f172a]/95 text-amber-200 text-sm font-bold shadow-[0_0_24px_rgba(251,191,36,0.35)] hover:brightness-110 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Đổi Ngoại Hình</span>
                  </button>
                )}
              </div>
            )}

          {/* Angel Wings Teleport Mini-Map Modal */}
          {teleportModalOpen && hud.angelSwordEquipped && engineRef.current && (
            <TeleportMapModal
              data={engineRef.current.getTeleportMapData()}
              onSelectPoint={(wx, wy) =>
                engineRef.current?.teleportToWorldPoint(wx, wy) ?? false
              }
              onClose={() => setTeleportModalOpen(false)}
            />
          )}

          {/* Horizontal RPG NPC Dialogue Card */}
          {hud.farmGateNotice && !anyModalOpen && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 w-[min(94vw,520px)] rounded-2xl border border-amber-400/45 bg-[#111822]/94 p-3 sm:p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.78)] backdrop-blur-md">
              <div className="flex items-center gap-3.5">
                {hud.farmGateNotice.isPortalNotice ? (
                  <div className="w-16 h-20 sm:w-20 sm:h-24 shrink-0 rounded-xl border border-cyan-400/35 bg-[#0b131e]/95 flex items-center justify-center text-cyan-300 shadow-inner">
                    <Orbit className="w-8 h-8" />
                  </div>
                ) : (
                  <div className="w-20 sm:w-24 aspect-[100/128] shrink-0 rounded-xl border border-amber-400/30 bg-[#0b1017]/95 p-1 flex items-center justify-center overflow-hidden shadow-inner">
                    <NpcAvatarSvg
                      appearance={hud.farmGateNotice.npcAppearance ?? createDefaultAppearance()}
                      customParts={hud.farmGateNotice.npcCustomParts}
                      npcName={hud.farmGateNotice.npcName}
                      dialogue={hud.farmGateNotice.message}
                      className="w-full h-full"
                    />
                  </div>
                )}

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2 self-stretch py-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`text-xs sm:text-sm font-bold uppercase tracking-wide truncate ${
                        hud.farmGateNotice.isPortalNotice ? 'text-cyan-300' : 'text-amber-300'
                      }`}
                    >
                      {hud.farmGateNotice.npcName}
                    </div>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.dismissFarmGateNotice()}
                      className="shrink-0 min-h-[38px] rounded-lg border border-white/15 bg-white/8 px-3 text-xs font-semibold text-slate-200 hover:bg-white/15 cursor-pointer whitespace-nowrap"
                    >
                      Đóng
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                    “{hud.farmGateNotice.message}”
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Goddess Statue Character Customization Modal */}
          {appearanceModalOpen && user && characterProfile && (
            <CharacterCreatorModal
              mode="edit"
              defaultName={characterProfile.characterName}
              defaultGender={characterProfile.gender}
              defaultAppearance={characterProfile.appearance}
              defaultProfession={characterProfile.profession ?? 'adventurer'}
              onConfirm={handleEditAppearance}
              onClose={() => setAppearanceModalOpen(false)}
            />
          )}

          {/* Full-screen Blacksmith Forge Modal */}
          {forgeOpen && (
            <BlacksmithModal
              open={forgeOpen}
              onClose={() => {
                setForgeOpen(false);
                engineRef.current?.markBlacksmithClosed();
              }}
              resources={hud.forgeResources}
              boneMaterials={hud.boneMaterials ?? EMPTY_BONE_MATERIALS}
              equippedGear={hud.equippedGear}
              equipBag={hud.equipBag}
              onCraftBoneGrid={(grid) =>
                engineRef.current?.craftBoneGrid(grid) ?? {
                  ok: false,
                  kind: 'craft',
                  success: false,
                  message: 'Chưa sẵn sàng.',
                }
              }
              onEnhance={(uid, source) =>
                engineRef.current?.enhanceEquipmentItem(uid, source) ?? {
                  ok: false,
                  kind: 'enhance',
                  success: false,
                  message: 'Chưa sẵn sàng.',
                }
              }
              onSocketGem={(uid, source, idx, gem) =>
                engineRef.current?.socketGemIntoItem(uid, source, idx, gem) ?? {
                  ok: false,
                  kind: 'socket',
                  success: false,
                  message: 'Chưa sẵn sàng.',
                }
              }
              onUnsocketGem={(uid, source, idx) =>
                engineRef.current?.unsocketGemFromItem(uid, source, idx) ?? {
                  ok: false,
                  kind: 'unsocket',
                  success: false,
                  message: 'Chưa sẵn sàng.',
                }
              }
              onAddTestResource={(kind) => engineRef.current?.addTestForgeResource(kind)}
            />
          )}

          {/* Defeated Overlay */}
          {hud.playerDead && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
              <div className="w-full max-w-xs rounded-2xl border border-white/14 bg-[#171e27] p-6 text-center space-y-4 shadow-2xl">
                <h2 className="font-display text-2xl font-bold text-[#f8f5ee]">Đã gục ngã</h2>
                <div className="text-xs text-slate-300 tabular-nums">
                  Hạ {hud.kills} quái · Cấp {hud.level}
                </div>
                <button
                  type="button"
                  onClick={handleRevive}
                  className="w-full min-h-[44px] rounded-xl bg-rose-600 text-sm font-semibold text-white hover:bg-rose-500 cursor-pointer"
                >
                  Hồi sinh chiến tiếp
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {/* Map Editor Overlay */}
      {phase === 'playing' && mapEditorOpen && (
        <MapEditorHud
          editorMode={(hud.editorMode ?? (hud.zone === 'custom' ? 'blank' : 'overlay')) as EditorMode}
          currentZone={hud.zone}
          itemCount={hud.editorItemCount ?? 0}
          brush={editorBrush}
          touchMode={editorTouchMode}
          onChangeTouchMode={setEditorTouchMode}
          onZoomIn={() => engineRef.current?.zoomBy(1.22)}
          onZoomOut={() => engineRef.current?.zoomBy(0.82)}
          onResetView={() => engineRef.current?.resetEditorView()}
          onChangeBrush={(next) => {
            setEditorBrush(next);
            engineRef.current?.setEditorBrush(next);
          }}
          onChangeMode={(mode) => {
            engineRef.current?.setEditorMapMode(mode);
          }}
          onClearGrid={() => {
            engineRef.current?.clearCurrentEditorMap();
          }}
          onExportJson={() => engineRef.current?.exportEditorMapJson() ?? '{"v":1,"m":"overlay","z":"citadel","cs":80,"w":1600,"h":1200,"items":[]}'}
          onImportJson={(rawText) =>
            engineRef.current?.importEditorMapJson(rawText) ?? {
              ok: false,
              message: 'Bộ máy game chưa sẵn sàng.',
            }
          }
          onLoadPublicMap={(file) =>
            engineRef.current?.loadPublicMapByFile(file) ??
            Promise.resolve({ ok: false, message: 'Bộ máy game chưa sẵn sàng.' })
          }
          onRefreshPortals={() => {
            void engineRef.current?.refreshAutoCitadelPortals(true);
          }}
          onExit={() => setMapEditorOpen(false)}
        />
      )}
      <GitHubSyncModal
        open={githubSyncOpen}
        onClose={() => setGithubSyncOpen(false)}
        onSynced={async () => {
          await engineRef.current?.refreshAutoCitadelPortals(false);
        }}
      />
      <OfflineIndicator />
    </div>
  );
}
