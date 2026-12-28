import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  Axe,
  BookOpen,
  Check,
  Copy,
  Crosshair,
  Crown,
  Eye,
  Flame,
  Gem,
  Orbit,
  Play,
  Plus,
  Shield,
  Shirt,
  Skull,
  Snowflake,
  Sparkles,
  Sword,
  Swords,
  Trash2,
  Wand2,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ChibiGameEngine, MAX_EQUIP_BAG, MAX_SKILL_SLOTS } from './chibi/engine.ts';
import {
  drawHeroPortraitCanvas,
  EQUIP_SLOT_LABELS,
  subscribeHeroSpritesLoaded,
} from './chibi/gear.ts';
import {
  computeSkillCooldown,
  computeSkillDamage,
  RARITY_INFO,
  SKILL_TEMPLATES,
} from './chibi/skills.ts';
import type {
  BoneMaterialType,
  EquipSlotKey,
  EquipmentItem,
  GamePhase,
  HudSnapshot,
  OwnedSkill,
  SkillId,
  SkillRarity,
  SkillTemplate,
  StatKey,
} from './chibi/types.ts';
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
import { useFirebase } from './contexts/FirebaseContext.tsx';
import { computeSaveSignature } from './services/cloudSave.ts';
import { SkillPreviewCanvas } from './components/SkillPreviewCanvas.tsx';
import { SkillTypeBadge } from './components/SkillTypeBadge.tsx';
import { MultiColorBoneEquipSvg } from './components/BlacksmithIcons.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import {
  attachAndroidAppStateListener,
  attachAndroidBackButton,
} from './utils/androidBridge.ts';

const BlacksmithModal = lazy(() =>
  import('./components/BlacksmithModal.tsx').then((m) => ({ default: m.BlacksmithModal }))
);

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
  size = 52,
  className = '',
}: {
  equippedGear: Record<EquipSlotKey, EquipmentItem | null>;
  size?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const redraw = () => {
      if (canvasRef.current) {
        drawHeroPortraitCanvas(canvasRef.current, equippedGear, 0);
      }
    };
    redraw();
    return subscribeHeroSpritesLoaded(redraw);
  }, [equippedGear]);
  return (
    <canvas
      ref={canvasRef}
      width={size * 2}
      height={size * 2}
      className={className}
    />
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
  minions: [],
  zone: 'citadel',
  isSafeZone: true,
  cameraFreePan: false,
  forgeResources: createInitialForgeResources(),
  boneMaterials: { white: 10, blue: 10, gold: 10, red: 10 },
  nearBlacksmith: false,
  forgeOpenSeq: 0,
};

const ALL_SKILL_IDS = Object.keys(SKILL_TEMPLATES) as SkillId[];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ChibiGameEngine | null>(null);
  const { authReady, profileReady, user, fetchSave, pushSave, removeSave } = useFirebase();
  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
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

  // Debounced quota-efficient cloud save on meaningful gameplay progression (never per frame/drag)
  useEffect(() => {
    if (phase !== 'playing' || !user || !user.emailVerified || !profileReady || !engineRef.current) return;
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
    isCitadel: boolean;
    fading: boolean;
  } | null>(null);

  useEffect(() => {
    if (phase !== 'playing') {
      setZoneBanner(null);
      return;
    }

    const isCitadel = hud.zone === 'citadel';
    setZoneBanner({
      title: isCitadel ? 'Tòa Thành' : 'Nghĩa Trang',
      subtitle: isCitadel ? 'Khu vực an toàn' : 'Khu vực chiến đấu',
      isCitadel,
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
  const lastForgeSeqRef = useRef(0);
  const [previewSkillId, setPreviewSkillId] = useState<SkillId | null>(null);
  const [offerPreviewUid, setOfferPreviewUid] = useState<string | null>(null);
  const [offerReplayToken, setOfferReplayToken] = useState(0);
  const [replaceOfferUid, setReplaceOfferUid] = useState<string | null>(null);
  const [previewReplayToken, setPreviewReplayToken] = useState(0);

  // Touch drag look state (for mobile/tablet first-person camera)
  const lookDragRef = useRef<{ active: boolean; id: number | null }>({ active: false, id: null });

  // Multi-touch Pinch-to-Zoom & 1-Finger Free-Pan camera state (canvas only)
  const touchPointsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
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
    engineRef.current = engine;
    engine.startLoop();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if ((e.code === 'KeyB' || e.code === 'KeyK') && !e.repeat) {
        setSkillsOpen((prev) => !prev);
        setStatsOpen(false);
        setEquipOpen(false);
        setSummonManagerOpen(false);
        return;
      }
      if (e.code === 'KeyC' && !e.repeat) {
        setStatsOpen((prev) => !prev);
        setSkillsOpen(false);
        setEquipOpen(false);
        setSummonManagerOpen(false);
        return;
      }
      if (e.code === 'KeyI' && !e.repeat) {
        setEquipOpen((prev) => !prev);
        setSkillsOpen(false);
        setStatsOpen(false);
        setSummonManagerOpen(false);
        return;
      }
      if (e.code === 'KeyV' && !e.repeat) {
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
    }
  }, [hud.forgeOpenSeq]);

  const anyModalOpen =
    skillsOpen ||
    statsOpen ||
    equipOpen ||
    forgeOpen ||
    summonManagerOpen ||
    bookModalOpen ||
    forgetConfirm !== null;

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
    forgetConfirm,
    skillsOpen,
    summonManagerOpen,
    equipOpen,
    statsOpen,
    forgeOpen,
    anyModalOpen,
  });
  modalStateRef.current = {
    bookModalOpen,
    forgetConfirm,
    skillsOpen,
    summonManagerOpen,
    equipOpen,
    statsOpen,
    forgeOpen,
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

  const handleStart = useCallback(() => {
    setPhase('playing');
    engineRef.current?.startPlay();
  }, []);

  const handleRevive = useCallback(() => {
    engineRef.current?.startPlay();
  }, []);

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing' || anyModalOpen || hud.viewMode === 'firstperson') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    engineRef.current?.zoomBy(factor, e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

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

    if (e.pointerType === 'touch') {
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
      engineRef.current?.setAttackHold(true);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') {
      touchPointsRef.current.delete(e.pointerId);
      if (touchPointsRef.current.size < 2) {
        pinchDistRef.current = null;
      }
    }
    if (e.button === 1) {
      middlePanRef.current.active = false;
    }
    if (lookDragRef.current.id === e.pointerId) {
      lookDragRef.current = { active: false, id: null };
      engineRef.current?.resetPointerDelta();
    }
    engineRef.current?.setAttackHold(false);
  };

  const handleCanvasPointerLeave = () => {
    middlePanRef.current.active = false;
    lookDragRef.current = { active: false, id: null };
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
      className="relative h-screen h-dvh w-screen overflow-hidden bg-[#1b222a] select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Full-Viewport Live 2D / 2.5D First-Person Canvas */}
      <canvas
        ref={canvasRef}
        onWheel={handleCanvasWheel}
        onPointerMove={handleCanvasPointerMove}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onPointerLeave={handleCanvasPointerLeave}
        className={`block h-full w-full touch-none ${isFirstPerson ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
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

              <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={handleStart}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-7 text-sm font-semibold text-white hover:bg-rose-500 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Swords className="w-4 h-4 shrink-0" />
                  <span>Vào Tòa Thành</span>
                </button>
                <PWAInstallButton />
                <CloudAccountBar
                  variant="title"
                  onManualSave={handleManualCloudSave}
                  onManualLoad={handleManualCloudLoad}
                  onDeleteSave={handleManualCloudDelete}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Play Minimal HUD */}
      {phase === 'playing' && (
        <>
          {/* TOP-LEFT: Compact Hero Status Frame (Avatar, Level, HP, MP, EXP, Monsters/Kills) */}
          <div className="fixed top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 flex flex-col items-start">
            <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#121820]/88 p-1.5 sm:px-2 sm:py-1.5 backdrop-blur-md">
              <HeroPortrait
                equippedGear={hud.equippedGear}
                size={40}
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
          </div>

          {/* TOP-CENTER: Boss Vàng (3p) & Boss Đỏ (5p) Countdown + Quick Summon Test Bar */}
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

          {/* TOP-RIGHT: Compact Cloud Account & 1P Camera Toggle */}
          <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-center gap-2">
            <CloudAccountBar
              variant="hud"
              onManualSave={handleManualCloudSave}
              onManualLoad={handleManualCloudLoad}
              onDeleteSave={handleManualCloudDelete}
            />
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

          {/* Auto-Hiding Area Banner (displays for 3s then fades away smoothly to keep top screen clear) */}
          {zoneBanner && (
            <div
              className={`pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md whitespace-nowrap transition-all duration-700 ease-out ${
                zoneBanner.fading
                  ? 'opacity-0 -translate-y-2'
                  : 'opacity-100 translate-y-0'
              } ${
                zoneBanner.isCitadel
                  ? 'border-amber-400/40 bg-[#1e1710]/92 text-amber-200 shadow-amber-950/40'
                  : 'border-rose-500/40 bg-[#181116]/92 text-rose-200 shadow-rose-950/40'
              }`}
            >
              <span className="font-bold tracking-wide">{zoneBanner.title}</span>
              <span className="text-white/30" aria-hidden="true">·</span>
              <span className="text-[11px] font-medium opacity-90">{zoneBanner.subtitle}</span>
            </div>
          )}

          {/* RIGHT-EDGE VERTICAL DOCK: Navigation Icon Buttons (Character, Skills, Backpack, Summon Manager) */}
          <div className="fixed right-3 sm:right-4 top-[44%] sm:top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2.5">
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
                    : 'border-emerald-500/35 bg-[#101b17]/88 text-emerald-300 hover:bg-[#162721]'
                }`}
              >
                <Skull className="w-5.5 h-5.5" />
                {hud.minions.length > 0 && (
                  <span className="pointer-events-none absolute -bottom-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-bold text-black ring-2 ring-[#121820]">
                    {hud.minions.length}
                  </span>
                )}
              </button>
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
                  ? `Đã học (${RARITY_INFO[hud.recentNotice.rarity].label})`
                  : hud.recentNotice.action === 'upgraded'
                  ? `Tăng lên Lv.${hud.recentNotice.level}`
                  : hud.recentNotice.action === 'equip_item'
                  ? 'Đã nhặt vào túi Trang bị'
                  : 'Đã cất vào túi Kỹ năng (!)'}
              </span>
            </div>
          )}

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

            {/* Dedicated 3-Slot Skills Panel */}
            <div className="flex flex-col gap-1.5 rounded-2xl border border-rose-400/25 bg-[#141a22]/88 px-2.5 pt-1.5 pb-2 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.45)]">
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
                  const tpl = SKILL_TEMPLATES[slot.skill.skillId];
                  const rInfo = RARITY_INFO[slot.skill.rarity];
                  const cdPct = Math.max(
                    0,
                    Math.min(100, (slot.cooldownLeft / Math.max(0.01, slot.maxCooldown)) * 100)
                  );
                  const ready = slot.cooldownLeft <= 0.01;
                  const enoughMp = hud.mp >= tpl.mpCost;
                  const canDragAim = !hud.isSafeZone && isDragAimSkill(slot.skill.skillId);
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
                          : isDraggingThis
                          ? '#f8fafc'
                          : rInfo.border,
                        backgroundColor: hud.isSafeZone ? 'rgba(20,26,34,0.55)' : rInfo.bg,
                      }}
                      title={
                        hud.isSafeZone
                          ? 'Đã khóa trong khu vực an toàn'
                          : `${tpl.name} Lv.${slot.skill.level} (${tpl.mpCost} MP) — ${tpl.shortDesc}${
                              canDragAim ? ' · Giữ & kéo để chọn vùng' : ''
                            }`
                      }
                      className={`relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden rounded-xl border transition-transform ${
                        canDragAim ? 'touch-none' : ''
                      } ${isDraggingThis ? 'ring-2 ring-white/80 opacity-85 scale-95' : ''} ${
                        hud.isSafeZone
                          ? 'text-slate-500 opacity-40 cursor-not-allowed grayscale'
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
                      <SkillTypeBadge skillId={slot.skill.skillId} size="md" />
                      <SkillIcon icon={tpl.icon} className="relative w-5 h-5" />
                      <span className="relative mt-0.5 text-[9px] font-mono tabular-nums text-white/90">
                        {ready ? `${idx + 1} · ${tpl.mpCost}` : slot.cooldownLeft.toFixed(1)}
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
                      const tpl = SKILL_TEMPLATES[bSlot.skill.skillId];
                      const rInfo = RARITY_INFO[bSlot.skill.rarity];
                      const cdPct = Math.max(
                        0,
                        Math.min(100, (bSlot.cooldownLeft / Math.max(0.01, bSlot.maxCooldown)) * 100)
                      );
                      const ready = bSlot.cooldownLeft <= 0.01;
                      const enoughMp = hud.mp >= tpl.mpCost;
                      return (
                        <button
                          key={`book_slot_${bIdx}_${bSlot.skill.uid}`}
                          type="button"
                          onClick={() => engineRef.current?.castBookSlot(bIdx)}
                          style={{
                            borderColor: hud.isSafeZone
                              ? 'rgba(148,163,184,0.2)'
                              : rInfo.border,
                            backgroundColor: hud.isSafeZone
                              ? 'rgba(20,26,34,0.55)'
                              : rInfo.bg,
                          }}
                          title={`${tpl.name} (Sách phép Ô ${keyNum} · ${tpl.mpCost} MP)`}
                          className={`relative flex h-14 w-14 flex-col items-center justify-center overflow-hidden rounded-xl border transition-transform ${
                            hud.isSafeZone
                              ? 'text-slate-500 opacity-40 cursor-not-allowed grayscale'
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
                          <SkillTypeBadge skillId={bSlot.skill.skillId} size="md" />
                          <SkillIcon icon={tpl.icon} className="relative w-5 h-5" />
                          <span className="relative mt-0.5 text-[9px] font-mono tabular-nums text-white/90">
                            {ready ? `${keyNum} · ${tpl.mpCost}` : bSlot.cooldownLeft.toFixed(1)}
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

            <div className="pointer-events-auto flex flex-col items-end gap-2">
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
                  const tpl = SKILL_TEMPLATES[slot.skill.skillId];
                  const rInfo = RARITY_INFO[slot.skill.rarity];
                  const ready = slot.cooldownLeft <= 0.01;
                  const canDragAim = !hud.isSafeZone && isDragAimSkill(slot.skill.skillId);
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
                          : isDraggingThis
                          ? '#f8fafc'
                          : rInfo.border,
                        backgroundColor: hud.isSafeZone ? 'rgba(20,26,34,0.55)' : rInfo.bg,
                      }}
                      className={`relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border ${
                        canDragAim ? 'touch-none' : ''
                      } ${isDraggingThis ? 'ring-2 ring-white/80 opacity-85 scale-95' : ''} ${
                        hud.isSafeZone
                          ? 'text-slate-500 opacity-40 grayscale'
                          : 'text-white active:scale-95'
                      }`}
                    >
                      <SkillTypeBadge skillId={slot.skill.skillId} size="sm" />
                      {!hud.isSafeZone && !ready && (
                        <div className="pointer-events-none absolute inset-0 bg-black/65 flex items-center justify-center text-[10px] font-mono tabular-nums">
                          {slot.cooldownLeft.toFixed(1)}
                        </div>
                      )}
                      <SkillIcon icon={tpl.icon} className="w-4 h-4" />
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
                    const tpl = SKILL_TEMPLATES[bSlot.skill.skillId];
                    const rInfo = RARITY_INFO[bSlot.skill.rarity];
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
              <div className="w-full max-w-xl max-h-[92dvh] overflow-hidden flex flex-col gap-3 rounded-2xl border border-white/14 bg-[#171e27] p-3.5 sm:p-4 shadow-2xl">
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
                  const selectedTpl = activeSelectedId ? SKILL_TEMPLATES[activeSelectedId] : null;

                  return (
                    <div className="flex-1 overflow-y-auto space-y-3 pr-1">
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
                              const tpl = SKILL_TEMPLATES[skill.skillId];
                              const isSelected = activeSelectedId === skill.skillId;
                              const rInfo = RARITY_INFO[skill.rarity];
                              return (
                                <button
                                  key={skill.uid || skill.skillId}
                                  type="button"
                                  onClick={() => {
                                    setPreviewSkillId(skill.skillId);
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

                                  {/* Bottom: Skill Name */}
                                  <div className="w-full truncate text-center text-xs font-semibold text-white">
                                    {tpl.name}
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
                                    borderColor: RARITY_INFO[selectedSkillItem.skill.rarity].border,
                                    color: RARITY_INFO[selectedSkillItem.skill.rarity].color,
                                  }}
                                >
                                  {RARITY_INFO[selectedSkillItem.skill.rarity].label}
                                </span>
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
                            <div className="flex items-center justify-between text-[11px] text-slate-400">
                              <span>Mô phỏng chiêu thức</span>
                              <button
                                type="button"
                                onClick={() => setPreviewReplayToken((t) => t + 1)}
                                className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 cursor-pointer"
                              >
                                <Play className="w-3 h-3" />
                                <span>Phát lại</span>
                              </button>
                            </div>
                            <SkillPreviewCanvas
                              skillId={selectedSkillItem.skill.skillId}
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
                                        ? SKILL_TEMPLATES[slot.skill.skillId].name
                                        : 'Trống'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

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
                      {hud.minions.length} đệ tử
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={hud.minions.length === 0}
                    onClick={() => engineRef.current?.dismissWeakestSummon()}
                    className="rounded-lg border border-rose-400/40 bg-rose-950/50 px-2.5 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-900/70 disabled:opacity-35 cursor-pointer transition-colors"
                  >
                    Giải tán đệ yếu nhất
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
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/45 border border-white/10 font-medium">
                                      {tierBadge}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-300 tabular-nums">
                                    Chiếm{' '}
                                    <span className="font-semibold text-emerald-300">
                                      {minion.soulCost}
                                    </span>{' '}
                                    điểm linh hồn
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
                                  className="h-full bg-emerald-500 transition-all duration-300"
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
                        const rInfo = eq ? RARITY_INFO[eq.rarity] : null;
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
                            const rInfo = RARITY_INFO[item.rarity];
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
                                className={`relative aspect-square min-h-[48px] flex items-center justify-center rounded-xl border p-1.5 text-white touch-none cursor-grab active:cursor-grabbing transition-transform hover:brightness-110 ${
                                  isDraggingThis ? 'opacity-35 scale-95' : ''
                                } ${isSelected ? 'ring-2 ring-white/85' : ''}`}
                              >
                                <EquipIcon
                                  icon={item.icon}
                                  boneColors={item.boneColors}
                                  className="w-6 h-6 sm:w-7 sm:h-7 pointer-events-none"
                                />
                                {(item.enhanceLevel ?? 0) > 0 && (
                                  <span className="pointer-events-none absolute top-1 right-1.5 font-mono tabular-nums text-[10px] font-bold text-[#fde047] drop-shadow">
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
                                        borderColor: RARITY_INFO[selectedGear.item.rarity].border,
                                        backgroundColor: RARITY_INFO[selectedGear.item.rarity].bg,
                                      }
                                }
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-white"
                              >
                                <EquipIcon
                                  icon={selectedGear.item.icon}
                                  boneColors={selectedGear.item.boneColors}
                                  className="w-5 h-5"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div
                                  className="text-xs sm:text-sm font-bold truncate"
                                  style={{ color: RARITY_INFO[selectedGear.item.rarity].color }}
                                >
                                  {selectedGear.item.name}
                                </div>
                                <div className="text-[10px] sm:text-[11px] text-slate-300 leading-snug line-clamp-2">
                                  {EQUIP_SLOT_LABELS[selectedGear.item.slot]}
                                  {isTwoHandedItem(selectedGear.item) ? ' (2 tay)' : ''} ·{' '}
                                  {selectedGear.item.statLabel}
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
                                  className="min-h-[34px] rounded-lg bg-sky-600 px-2.5 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer whitespace-nowrap"
                                >
                                  Khảm phép
                                </button>
                              )}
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
                                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold text-white cursor-pointer whitespace-nowrap ${
                                  selectedGear.source === 'bag'
                                    ? 'bg-cyan-600 hover:bg-cyan-500'
                                    : 'bg-rose-600 hover:bg-rose-500'
                                }`}
                              >
                                {selectedGear.source === 'bag' ? 'Mặc' : 'Tháo'}
                              </button>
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
                    const tpl = sk ? SKILL_TEMPLATES[sk.skillId] : null;
                    const rInfo = sk ? RARITY_INFO[sk.rarity] : null;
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
                        const tpl = SKILL_TEMPLATES[sk.skillId];
                        const rInfo = RARITY_INFO[sk.rarity];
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
                borderColor: RARITY_INFO[gearDrag.item.rarity].color,
                backgroundColor: RARITY_INFO[gearDrag.item.rarity].bg,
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

          {/* Full-screen Blacksmith Forge Modal (lazy-loaded to speed up mobile initial boot) */}
          {forgeOpen && (
            <Suspense fallback={null}>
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
            </Suspense>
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
      <OfflineIndicator />
    </div>
  );
}
