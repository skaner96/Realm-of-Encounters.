import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Plus,
  RotateCcw,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  BONE_CRAFT_RECIPES,
  BONE_TIER_META,
  BONE_TIER_ORDER,
  computeItemTotalBonuses,
  formatGold,
  GEM_DEFS,
  GEM_ORDER,
  getEnhanceCost,
  getEnhanceSuccessRate,
  getItemSocketSlots,
  matchBoneCraftingGrid,
  MAX_ENHANCE_LEVEL,
} from '../chibi/forge.ts';
import { RARITY_INFO } from '../chibi/skills.ts';

const getRarityInfo = (rarity: unknown) =>
  RARITY_INFO[rarity as keyof typeof RARITY_INFO] ?? RARITY_INFO.common;
import type {
  BoneMaterials,
  BoneMaterialType,
  EquipSlotKey,
  EquipmentItem,
  ForgeActionResult,
  ForgeResources,
  ForgeTab,
  GemType,
} from '../chibi/types.ts';
import { BlacksmithCanvas } from './BlacksmithCanvas.tsx';
import {
  AnvilTabIcon,
  BoneShardIcon,
  EnhanceStoneIcon,
  GemFacetIcon,
  GoldCoinIcon,
  RecipeBookIcon,
  RecipeOrItemIcon,
} from './BlacksmithIcons.tsx';
import { NpcAvatarSvg, STARTER_NPCS } from './NpcAvatarSvg.tsx';

const GARAN_BLACKSMITH_NPC =
  STARTER_NPCS.find((n) => n.id === 'npc_tho_ren') ?? STARTER_NPCS[0];

interface SelectableEquipRef {
  uid: string;
  source: 'bag' | 'equip';
  item: EquipmentItem;
}

interface BlacksmithModalProps {
  open: boolean;
  onClose: () => void;
  resources: ForgeResources;
  boneMaterials: BoneMaterials;
  equippedGear: Record<EquipSlotKey, EquipmentItem | null>;
  equipBag: EquipmentItem[];
  onCraftBoneGrid: (grid: (BoneMaterialType | null)[]) => ForgeActionResult;
  onEnhance: (uid: string, source: 'bag' | 'equip') => ForgeActionResult;
  onSocketGem: (
    uid: string,
    source: 'bag' | 'equip',
    socketIndex: number,
    gemType: GemType
  ) => ForgeActionResult;
  onUnsocketGem: (
    uid: string,
    source: 'bag' | 'equip',
    socketIndex: number
  ) => ForgeActionResult;
  onAddTestResource: (kind: 'gold' | 'stones') => void;
}

const EQUIP_SLOT_ORDER: EquipSlotKey[] = [
  'rightHand',
  'leftHand',
  'armor',
  'helmet',
  'cape',
  'ring',
];

const EMPTY_CRAFT_GRID: (BoneMaterialType | null)[] = Array<BoneMaterialType | null>(25).fill(
  null
);

const FORGE_MENU_ITEMS: {
  id: ForgeTab;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'craft',
    title: 'Chế Tạo',
    subtitle: 'Bàn rèn 5×5 từ nguyên liệu Xương',
    icon: <AnvilTabIcon className="w-5 h-5 shrink-0" />,
  },
  {
    id: 'enhance',
    title: 'Cường Hóa',
    subtitle: 'Tăng cấp & chỉ số trang bị',
    icon: <Swords className="w-5 h-5 shrink-0" />,
  },
  {
    id: 'socket',
    title: 'Khảm Đá',
    subtitle: 'Gắn đá quý tăng thuộc tính',
    icon: <Sparkles className="w-5 h-5 shrink-0" />,
  },
];

const ForgeActionButton: React.FC<{
  label: string;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}> = ({ label, disabled = false, onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`relative min-h-[44px] h-[44px] px-6 rounded-lg border font-bold text-sm tracking-wide transition-all cursor-pointer select-none whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${
      disabled
        ? 'border-[#6b563b] bg-[#241b13] text-[#a08d72]'
        : 'border-[#fbbf24] bg-gradient-to-b from-[#a85f17] via-[#78390e] to-[#4a2007] text-[#fef3c7] shadow-[0_0_20px_rgba(245,158,11,0.38)] hover:brightness-110 active:scale-[0.98]'
    } ${className}`}
  >
    {label}
  </button>
);

const SectionDivider: React.FC<{ title: string }> = ({ title }) => (
  <div className="flex items-center gap-2 text-[#e8ce97] text-xs font-semibold tracking-wide">
    <span className="flex-1 h-px bg-[#9c7842]/50" />
    <span className="whitespace-nowrap">{title}</span>
    <span className="flex-1 h-px bg-[#9c7842]/50" />
  </div>
);

export const BlacksmithModal: React.FC<BlacksmithModalProps> = ({
  open,
  onClose,
  resources,
  boneMaterials,
  equippedGear,
  equipBag,
  onCraftBoneGrid,
  onEnhance,
  onSocketGem,
  onUnsocketGem,
  onAddTestResource,
}) => {
  // Start on hub view (null) showing clear Blacksmith background + 3 menu options
  const [activeTab, setActiveTab] = useState<ForgeTab | null>(null);

  // 3x3 Bone Crafting Bench state
  const [craftGrid, setCraftGrid] = useState<(BoneMaterialType | null)[]>(() => [
    ...EMPTY_CRAFT_GRID,
  ]);
  const [heldBone, setHeldBone] = useState<BoneMaterialType | null>(null);
  const [recipeBookOpen, setRecipeBookOpen] = useState(false);
  const [boneDrag, setBoneDrag] = useState<{
    boneType: BoneMaterialType;
    sourceCell: number | null;
    x: number;
    y: number;
    overCell: number | null;
  } | null>(null);
  const dragSessionRef = useRef<{
    pointerId: number;
    boneType: BoneMaterialType;
    sourceCell: number | null;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const [selectedItemRef, setSelectedItemRef] = useState<{
    uid: string;
    source: 'bag' | 'equip';
  } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [selectedSocketIdx, setSelectedSocketIdx] = useState<number>(0);
  const [selectedGem, setSelectedGem] = useState<GemType>('ruby');

  const [strikeTrigger, setStrikeTrigger] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const allEquipItems = useMemo<SelectableEquipRef[]>(() => {
    const out: SelectableEquipRef[] = [];
    for (const slot of EQUIP_SLOT_ORDER) {
      const it = equippedGear[slot];
      if (it) out.push({ uid: it.uid, source: 'equip', item: it });
    }
    for (const it of equipBag) {
      out.push({ uid: it.uid, source: 'bag', item: it });
    }
    return out;
  }, [equippedGear, equipBag]);

  const activeEquip = useMemo<SelectableEquipRef | null>(() => {
    if (selectedItemRef) {
      const found = allEquipItems.find(
        (r) => r.uid === selectedItemRef.uid && r.source === selectedItemRef.source
      );
      if (found) return found;
      const byUid = allEquipItems.find((r) => r.uid === selectedItemRef.uid);
      if (byUid) return byUid;
    }
    return allEquipItems.find((r) => r.item.slot === 'rightHand') ?? allEquipItems[0] ?? null;
  }, [allEquipItems, selectedItemRef]);

  useEffect(() => {
    if (!open) {
      setActiveTab(null);
      setFeedback(null);
      setPickerOpen(false);
      setCraftGrid([...EMPTY_CRAFT_GRID]);
      setHeldBone(null);
      setRecipeBookOpen(false);
      setBoneDrag(null);
      dragSessionRef.current = null;
    }
  }, [open]);

  const placedCounts = useMemo<BoneMaterials>(() => {
    const counts: BoneMaterials = { white: 0, blue: 0, gold: 0, red: 0 };
    for (const b of craftGrid) {
      if (b) counts[b] += 1;
    }
    return counts;
  }, [craftGrid]);

  const remainingBones = useMemo<BoneMaterials>(
    () => ({
      white: Math.max(0, (boneMaterials?.white ?? 0) - placedCounts.white),
      blue: Math.max(0, (boneMaterials?.blue ?? 0) - placedCounts.blue),
      gold: Math.max(0, (boneMaterials?.gold ?? 0) - placedCounts.gold),
      red: Math.max(0, (boneMaterials?.red ?? 0) - placedCounts.red),
    }),
    [boneMaterials, placedCounts]
  );

  const craftPreview = useMemo(() => matchBoneCraftingGrid(craftGrid), [craftGrid]);
  const hasAnyGridBone = useMemo(() => craftGrid.some((b) => b !== null), [craftGrid]);

  // Global pointer drag handlers for 5x5 Bone Bench (works smoothly on mouse & Android touch)
  useEffect(() => {
    if (!open || activeTab !== 'craft') return;

    const findCellAt = (cx: number, cy: number): number | null => {
      if (typeof document === 'undefined') return null;
      const els = document.elementsFromPoint(cx, cy);
      for (const el of els) {
        const attr = el.getAttribute('data-craft-cell');
        if (attr !== null) {
          const parsed = Number(attr);
          if (!Number.isNaN(parsed) && parsed >= 0 && parsed < 25) return parsed;
        }
      }
      return null;
    };

    const handleMove = (e: PointerEvent) => {
      const sess = dragSessionRef.current;
      if (!sess || sess.pointerId !== e.pointerId) return;
      const dist = Math.hypot(e.clientX - sess.startX, e.clientY - sess.startY);
      if (!sess.moved && dist >= 6) {
        sess.moved = true;
      }
      if (sess.moved) {
        const overCell = findCellAt(e.clientX, e.clientY);
        setBoneDrag({
          boneType: sess.boneType,
          sourceCell: sess.sourceCell,
          x: e.clientX,
          y: e.clientY,
          overCell,
        });
      }
    };

    const handleUp = (e: PointerEvent) => {
      const sess = dragSessionRef.current;
      if (!sess || sess.pointerId !== e.pointerId) return;
      dragSessionRef.current = null;
      setBoneDrag(null);

      if (sess.moved) {
        const dropCell = findCellAt(e.clientX, e.clientY);
        if (dropCell !== null) {
          setCraftGrid((prev) => {
            const next = [...prev];
            if (sess.sourceCell !== null) {
              if (sess.sourceCell !== dropCell) {
                const tmp = next[dropCell];
                next[dropCell] = sess.boneType;
                next[sess.sourceCell] = tmp;
              }
            } else {
              next[dropCell] = sess.boneType;
            }
            return next;
          });
          setFeedback(null);
        } else if (sess.sourceCell !== null) {
          // Dragged bone off grid back to Backpack
          setCraftGrid((prev) => {
            const next = [...prev];
            next[sess.sourceCell!] = null;
            return next;
          });
          setFeedback(null);
        }
        return;
      }

      // Short tap/click interaction
      if (sess.sourceCell !== null) {
        // Tap occupied cell -> return 1 bone to Backpack
        setCraftGrid((prev) => {
          const next = [...prev];
          next[sess.sourceCell!] = null;
          return next;
        });
        setFeedback(null);
      } else {
        // Tap bone in tray -> select / deselect as held bone for quick-place
        setHeldBone((prev) => (prev === sess.boneType ? null : sess.boneType));
        setFeedback(null);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [open, activeTab]);

  if (!open) return null;

  const pushFeedback = (res: ForgeActionResult) => {
    setFeedback({ ok: res.ok && res.success, text: res.message });
    if (res.ok) setStrikeTrigger((n) => n + 1);
  };

  const handleForgeCraft = () => {
    if (!craftPreview) return;
    const res = onCraftBoneGrid(craftGrid);
    pushFeedback(res);
    if (res.ok && res.success) {
      setCraftGrid([...EMPTY_CRAFT_GRID]);
      setHeldBone(null);
    }
  };

  const handleCellTapEmpty = (cellIdx: number) => {
    if (!heldBone) {
      setFeedback({
        ok: false,
        text: 'Hãy chọn hoặc kéo 1 thanh Xương từ khay bên dưới đặt vào ô.',
      });
      return;
    }
    if ((remainingBones[heldBone] ?? 0) <= 0) {
      setHeldBone(null);
      setFeedback({
        ok: false,
        text: `Đã dùng hết ${BONE_TIER_META[heldBone].label} trong Balo.`,
      });
      return;
    }
    setCraftGrid((prev) => {
      if (prev[cellIdx] !== null) return prev;
      const next = [...prev];
      next[cellIdx] = heldBone;
      return next;
    });
    if ((remainingBones[heldBone] ?? 0) <= 1) {
      setHeldBone(null);
    }
    setFeedback(null);
  };

  const headerTitle =
    activeTab === 'craft'
      ? 'Bàn Chế Tạo'
      : activeTab === 'enhance'
      ? 'Cường Hóa'
      : activeTab === 'socket'
      ? 'Khảm Đá'
      : 'Lò Rèn';

  const enhanceLevel = activeEquip?.item.enhanceLevel ?? 0;
  const isMaxEnhance = enhanceLevel >= MAX_ENHANCE_LEVEL;
  const enhanceCost = getEnhanceCost(enhanceLevel);
  const enhanceRate = getEnhanceSuccessRate(enhanceLevel);
  const curBonus = activeEquip
    ? computeItemTotalBonuses(activeEquip.item, enhanceLevel)
    : null;
  const nextBonus = activeEquip
    ? computeItemTotalBonuses(activeEquip.item, Math.min(MAX_ENHANCE_LEVEL, enhanceLevel + 1))
    : null;

  const activeSockets = activeEquip
    ? getItemSocketSlots(activeEquip.item)
    : [null, null, null];
  const socketTotals = activeSockets.reduce(
    (acc, gId) => {
      if (!gId) return acc;
      const g = GEM_DEFS[gId];
      if (!g) return acc;
      acc.hp += g.bonusHp ?? 0;
      acc.mp += g.bonusMp ?? 0;
      acc.atk += g.bonusAtk ?? 0;
      acc.int += g.bonusInt ?? 0;
      acc.def += g.bonusDef ?? 0;
      acc.spd += g.bonusSpd ?? 0;
      acc.crit += g.bonusCritPct ?? 0;
      return acc;
    },
    { hp: 0, mp: 0, atk: 0, int: 0, def: 0, spd: 0, crit: 0 }
  );

  const canCraft = !!craftPreview && equipBag.length < 20;

  const canEnhance =
    !!activeEquip &&
    !isMaxEnhance &&
    resources.gold >= enhanceCost.gold &&
    resources.enhanceStones >= enhanceCost.stones;

  const canSocket = !!activeEquip && (resources.gems[selectedGem] ?? 0) > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Lò Rèn Thợ Rèn"
    >
      {/* Compact mobile-safe container: fits cleanly inside portrait phone viewport */}
      <div className="relative w-[94vw] max-w-[94vw] sm:w-[90vw] sm:max-w-[900px] h-[88dvh] sm:h-[85dvh] max-h-[88dvh] rounded-2xl overflow-hidden border border-[#9d7741] bg-[#0b0705] text-[#f5e7ce] shadow-[0_24px_72px_rgba(0,0,0,0.92)] flex flex-col">
        {/* === SINGLE BACKGROUND ASSET: Blacksmith painting + gentle animated embers === */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/forge/blacksmith_bg.png"
            alt="Thợ rèn rèn vũ khí"
            className={`w-full h-full object-cover transition-opacity duration-200 ${
              activeTab === null
                ? 'object-[center_22%] sm:object-[25%_22%] opacity-95'
                : 'object-[center_22%] opacity-40'
            }`}
            draggable={false}
          />
          <div className="absolute inset-0">
            <BlacksmithCanvas strikeTrigger={strikeTrigger} />
          </div>
          {activeTab === null ? (
            <>
              <div className="absolute inset-0 bg-gradient-to-t from-[#090604]/92 via-[#090604]/18 to-[#090604]/70" />
              <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-black/15 via-transparent to-[#090604]/88" />
            </>
          ) : (
            <div className="absolute inset-0 bg-[#0b0705]/72 backdrop-blur-[2px]" />
          )}
        </div>

        {/* === FIXED TOP HEADER: Back/Title | Compact Currencies | Always-visible Close X === */}
        <header className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-[#8f6d3c]/45 bg-[#0e0906]/82 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {activeTab !== null ? (
              <button
                type="button"
                onClick={() => {
                  setActiveTab(null);
                  setFeedback(null);
                  setPickerOpen(false);
                  setCraftGrid([...EMPTY_CRAFT_GRID]);
                  setHeldBone(null);
                  setRecipeBookOpen(false);
                }}
                aria-label="Quay lại sảnh Lò Rèn"
                className="flex items-center gap-1 min-h-[40px] px-2.5 rounded-lg border border-[#8f6d3c]/75 bg-[#1b120c]/90 text-[#f4d799] hover:border-[#fbbf24] hover:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Quay lại</span>
              </button>
            ) : (
              <span className="text-[#f59e0b] shrink-0">
                <AnvilTabIcon className="w-5 h-5" />
              </span>
            )}
            <h2 className="text-base sm:text-lg font-bold tracking-wide text-[#f4d799] truncate whitespace-nowrap">
              {headerTitle}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Compact Gold counter + test add button */}
            <div className="hidden min-[390px]:flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg border border-[#8d6b3c]/55 bg-[#140e0a]/90">
              <GoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono tabular-nums text-[11px] sm:text-xs font-semibold text-[#f7e7c0]">
                {formatGold(resources.gold)}
              </span>
              <button
                type="button"
                onClick={() => onAddTestResource('gold')}
                title="Thêm +100,000 Vàng thử nghiệm"
                className="w-5 h-5 rounded flex items-center justify-center text-[#f4d799] hover:bg-[#f59e0b]/25 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            {/* Compact Enhance Stone counter + test add button */}
            <div className="hidden min-[390px]:flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg border border-[#8d6b3c]/55 bg-[#140e0a]/90">
              <EnhanceStoneIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono tabular-nums text-[11px] sm:text-xs font-semibold text-[#efe4ff]">
                {formatGold(resources.enhanceStones)}
              </span>
              <button
                type="button"
                onClick={() => onAddTestResource('stones')}
                title="Thêm +20 Đá Cường Hóa thử nghiệm"
                className="w-5 h-5 rounded flex items-center justify-center text-[#e9d5ff] hover:bg-purple-500/30 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            {/* Always-pinned Close X Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng Lò Rèn"
              className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-full border-2 border-[#c89b52] bg-[#1e140d] text-[#fde68a] hover:border-[#fde047] hover:bg-[#3a2313] hover:text-white flex items-center justify-center shadow-lg transition-all cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Compact currency row shown on very narrow phones (<390px) */}
        <div className="relative z-20 flex min-[390px]:hidden items-center justify-between gap-2 px-3 py-1.5 border-b border-[#8f6d3c]/30 bg-[#100a07]/85 shrink-0">
          <div className="flex items-center gap-1.5">
            <GoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono tabular-nums text-xs font-semibold text-[#f7e7c0]">
              {formatGold(resources.gold)}
            </span>
            <button
              type="button"
              onClick={() => onAddTestResource('gold')}
              aria-label="Thêm vàng"
              className="w-6 h-6 rounded border border-[#8d6b3c]/50 flex items-center justify-center text-[#f4d799]"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <EnhanceStoneIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono tabular-nums text-xs font-semibold text-[#efe4ff]">
              {formatGold(resources.enhanceStones)}
            </span>
            <button
              type="button"
              onClick={() => onAddTestResource('stones')}
              aria-label="Thêm đá cường hóa"
              className="w-6 h-6 rounded border border-[#8d6b3c]/50 flex items-center justify-center text-[#e9d5ff]"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* ==================== HUB STATE: Forge Master Garan + 3 Menu Options ==================== */}
        {activeTab === null && (
          <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-end sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-6 p-4 sm:p-8 overflow-y-auto">
            <div className="w-full sm:max-w-[340px] rounded-2xl border border-[#b48a4a]/65 bg-[#120b07]/90 p-3 sm:p-4 shadow-[0_14px_36px_rgba(0,0,0,0.68)] backdrop-blur-sm">
              <div className="flex items-center gap-3.5">
                <div className="w-20 sm:w-24 aspect-[100/128] shrink-0 rounded-xl border border-amber-400/35 bg-[#0b0e14]/95 p-1 flex items-center justify-center overflow-hidden shadow-inner">
                  <NpcAvatarSvg
                    appearance={GARAN_BLACKSMITH_NPC.appearance}
                    customParts={GARAN_BLACKSMITH_NPC.customParts}
                    npcName={GARAN_BLACKSMITH_NPC.name}
                    dialogue={GARAN_BLACKSMITH_NPC.dialogue}
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-sm sm:text-base font-bold text-[#fde68a] leading-tight">
                    {GARAN_BLACKSMITH_NPC.name}
                  </div>
                  <div className="text-[11px] font-medium text-[#c89b52]">
                    Chủ Lò Rèn Tòa Thành
                  </div>
                  <p className="text-xs text-[#e7d6ba] leading-relaxed">
                    “{GARAN_BLACKSMITH_NPC.dialogue}”
                  </p>
                </div>
              </div>
            </div>

            <div className="w-full sm:w-[270px] flex flex-col gap-2.5 shrink-0">
              {FORGE_MENU_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setFeedback(null);
                    setPickerOpen(false);
                  }}
                  className="group w-full min-h-[56px] flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[#b48a4a]/80 bg-[#140d08]/88 hover:border-[#fde047] hover:bg-[#2a190d]/92 text-left shadow-[0_8px_24px_rgba(0,0,0,0.55)] transition-all cursor-pointer active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg border border-[#8f6d3c]/65 bg-[#1e140c] text-[#fbbf24] flex items-center justify-center shrink-0">
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-bold text-[#f7e7c0] leading-tight whitespace-nowrap">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#cbb692] truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#c89b52] group-hover:text-[#fde047] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ==================== SUB-PANEL CONTENT ==================== */}
        {activeTab !== null && (
          <main
            className={`relative z-10 flex-1 min-h-0 flex flex-col ${
              activeTab === 'craft'
                ? 'overflow-hidden p-2 sm:p-3.5 gap-2 sm:gap-2.5'
                : 'overflow-y-auto p-3 sm:p-4 gap-3'
            }`}
          >
            {/* Inline action feedback */}
            {feedback && (
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] sm:text-xs font-medium shrink-0 ${
                  feedback.ok
                    ? 'border-emerald-400/60 bg-emerald-950/75 text-emerald-100'
                    : 'border-rose-400/60 bg-rose-950/75 text-rose-100'
                }`}
              >
                {feedback.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                )}
                <span className="truncate">{feedback.text}</span>
              </div>
            )}

            {/* ==================== TAB 1: CHẾ TẠO (5x5 COMPACT MOBILE BENCH) ==================== */}
            {activeTab === 'craft' && (
              <div className="flex flex-col gap-2 sm:gap-2.5 flex-1 min-h-0">
                {/* Top Bench Utility Bar + Sổ Công Thức */}
                <div className="shrink-0 flex items-center justify-between gap-2 rounded-xl border border-[#7d5f36]/55 bg-[#120d09]/82 px-2.5 py-1.5">
                  <span className="text-[10px] sm:text-xs text-[#cbb58d] leading-tight line-clamp-2">
                    {heldBone
                      ? `Đang chọn ${BONE_TIER_META[heldBone].label}: chạm ô trống để đặt · chạm ô có xương để thu hồi`
                      : 'Kéo Xương từ khay thả vào lưới 5×5 hoặc chạm để đặt nhanh'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasAnyGridBone && (
                      <button
                        type="button"
                        onClick={() => {
                          setCraftGrid([...EMPTY_CRAFT_GRID]);
                          setFeedback(null);
                        }}
                        className="flex items-center gap-1 min-h-[32px] px-2 rounded-lg border border-[#7c5e35]/70 bg-[#1a120c] text-[#e5cfb0] hover:border-[#fbbf24] hover:text-white text-[10px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap"
                        title="Thu hồi toàn bộ xương về Balo"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Thu hồi</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setRecipeBookOpen(true)}
                      className="flex items-center gap-1 min-h-[32px] px-2 sm:px-2.5 rounded-lg border border-[#b48a4a] bg-[#2a1a0e] text-[#fde68a] hover:border-[#fde047] hover:bg-[#3a2313] text-[10px] sm:text-xs font-bold shadow cursor-pointer whitespace-nowrap"
                    >
                      <RecipeBookIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Sổ Công Thức</span>
                    </button>
                  </div>
                </div>

                {/* Main Crafting Row: Left 5x5 Grid | Right Expected Output + Rèn Button */}
                <div className="shrink-0 rounded-xl border border-[#7d5f36]/65 bg-[#120d09]/85 p-2 sm:p-3 grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-2 sm:gap-4">
                  {/* Left: 5x5 Crafting Grid (25 compact squares) */}
                  <div className="flex items-center justify-center shrink-0">
                    <div className="grid grid-cols-5 gap-1 sm:gap-1.5 p-1.5 sm:p-2 rounded-xl border border-[#8f6d3c]/75 bg-[#0c0806]/95 shadow-inner">
                      {craftGrid.map((cellBone, idx) => {
                        const meta = cellBone ? BONE_TIER_META[cellBone] : null;
                        const isOver = boneDrag?.overCell === idx;
                        const isDraggingSource =
                          boneDrag?.sourceCell === idx && boneDrag !== null;

                        return (
                          <button
                            key={idx}
                            type="button"
                            data-craft-cell={idx}
                            onPointerDown={(e) => {
                              if (cellBone) {
                                e.stopPropagation();
                                dragSessionRef.current = {
                                  pointerId: e.pointerId,
                                  boneType: cellBone,
                                  sourceCell: idx,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  moved: false,
                                };
                              }
                            }}
                            onClick={() => {
                              if (!cellBone) {
                                handleCellTapEmpty(idx);
                              }
                            }}
                            aria-label={
                              meta
                                ? `Ô ${idx + 1}: ${meta.label} (bấm để thu hồi)`
                                : `Ô trống ${idx + 1}`
                            }
                            style={
                              isOver
                                ? {
                                    borderColor: '#fde047',
                                    backgroundColor: 'rgba(250, 204, 21, 0.22)',
                                  }
                                : meta
                                ? {
                                    borderColor: meta.borderColor,
                                    backgroundColor: meta.bgColor,
                                    boxShadow: meta.glowCss,
                                  }
                                : undefined
                            }
                            className={`w-[28px] h-[28px] min-[360px]:w-[32px] min-[360px]:h-[32px] min-[390px]:w-[36px] min-[390px]:h-[36px] sm:w-[44px] sm:h-[44px] rounded-md sm:rounded-lg border flex items-center justify-center transition-all touch-none ${
                              cellBone
                                ? 'cursor-grab active:cursor-grabbing'
                                : heldBone
                                ? 'border-dashed border-[#c89b52]/70 bg-[#140e09] hover:border-[#fde047] cursor-pointer'
                                : 'border-[#5a4326]/70 bg-[#140e09] hover:border-[#9e7742] cursor-pointer'
                            } ${isDraggingSource ? 'opacity-30 scale-95' : ''}`}
                          >
                            {cellBone ? (
                              <BoneShardIcon
                                boneType={cellBone}
                                className="w-5 h-5 sm:w-6 sm:h-6 pointer-events-none"
                              />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#3f2f1c] pointer-events-none" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Compact Expected Output Preview + Rèn Button */}
                  <div className="flex flex-col justify-between gap-2 min-w-0">
                    <div
                      className={`flex-1 min-h-0 rounded-xl border p-2 sm:p-2.5 flex flex-col items-center justify-center text-center gap-1.5 transition-all bg-[#0e0906]/95 ${
                        craftPreview?.redGlow
                          ? 'border-[#ef4444] shadow-[0_0_20px_rgba(239,68,68,0.62)]'
                          : craftPreview
                          ? 'border-[#c89b52]'
                          : 'border-dashed border-[#5c4529]/75'
                      }`}
                      style={
                        craftPreview && !craftPreview.redGlow
                          ? { borderColor: getRarityInfo(craftPreview.rarity).color }
                          : undefined
                      }
                    >
                      <div className="text-[10px] sm:text-[11px] font-semibold text-[#d4bc94] leading-none">
                        Thành Phẩm Dự Kiến
                      </div>

                      <div
                        className={`w-11 h-11 sm:w-14 sm:h-14 rounded-xl border flex items-center justify-center bg-[#150e0a] shrink-0 ${
                          craftPreview?.redGlow
                            ? 'border-[#ef4444] shadow-[0_0_16px_rgba(239,68,68,0.55)]'
                            : 'border-[#6d512d]/70'
                        }`}
                        style={
                          craftPreview && !craftPreview.redGlow
                            ? {
                                borderColor: getRarityInfo(craftPreview.rarity).color,
                                backgroundColor: getRarityInfo(craftPreview.rarity).bg,
                              }
                            : undefined
                        }
                      >
                        {craftPreview ? (
                          <RecipeOrItemIcon
                            kind={craftPreview.recipe.icon}
                            boneColors={craftPreview.boneColors}
                            accentColor={craftPreview.accentColor}
                            className="w-7 h-7 sm:w-9 sm:h-9"
                          />
                        ) : (
                          <span className="text-xs text-[#7c6544]">?</span>
                        )}
                      </div>

                      {craftPreview ? (
                        <div className="w-full space-y-0.5 min-w-0">
                          <div
                            className="text-[11px] sm:text-sm font-bold leading-tight truncate"
                            style={{
                              color: craftPreview.redGlow
                                ? '#fca5a5'
                                : getRarityInfo(craftPreview.rarity).color,
                            }}
                          >
                            {craftPreview.name}
                          </div>
                          <div className="text-[9px] sm:text-[10px] text-[#cbb58d] leading-tight truncate">
                            {craftPreview.recipe.slot === 'armor'
                              ? 'Ô Giáp · Tay còn lại'
                              : 'Ô Vũ khí · Tay phải'}
                          </div>
                          <div className="pt-0.5 border-t border-[#7c5e35]/35 font-mono tabular-nums text-[10px] sm:text-xs font-bold text-emerald-300 leading-tight line-clamp-2">
                            {craftPreview.statLabel}
                          </div>
                        </div>
                      ) : (
                        <div className="text-[10px] sm:text-[11px] text-[#8f7753] leading-tight line-clamp-3">
                          Xếp Kiếm, Đại Đao, Trượng hoặc Khiên lên lưới 5×5
                        </div>
                      )}
                    </div>

                    <ForgeActionButton
                      label="Rèn"
                      disabled={!canCraft}
                      onClick={handleForgeCraft}
                      className="w-full !min-h-[38px] !h-[38px] sm:!min-h-[42px] sm:!h-[42px] !px-4 !text-xs sm:!text-sm"
                    />
                  </div>
                </div>

                {/* Bottom: Compact 4-Column Square Bone Tray matching Balo Grid */}
                <section className="flex-1 min-h-0 rounded-xl border border-[#7d5f36]/65 bg-[#120d09]/85 p-2 sm:p-2.5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[10px] sm:text-xs font-semibold text-[#e8ce97] shrink-0">
                    <span>Nguyên Liệu Xương</span>
                    <span className="text-[10px] text-[#b59c72]">
                      {heldBone
                        ? `Đang giữ: ${BONE_TIER_META[heldBone].label}`
                        : 'Chạm hoặc kéo vào lưới'}
                    </span>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                    <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                      {BONE_TIER_ORDER.map((boneKey) => {
                        const meta = BONE_TIER_META[boneKey];
                        const qty = remainingBones[boneKey] ?? 0;
                        const isHeld = heldBone === boneKey;
                        const canDrag = qty > 0;

                        return (
                          <button
                            key={boneKey}
                            type="button"
                            onPointerDown={(e) => {
                              if (!canDrag) {
                                setFeedback({
                                  ok: false,
                                  text: `Bạn đã hết ${meta.label}!`,
                                });
                                return;
                              }
                              dragSessionRef.current = {
                                pointerId: e.pointerId,
                                boneType: boneKey,
                                sourceCell: null,
                                startX: e.clientX,
                                startY: e.clientY,
                                moved: false,
                              };
                            }}
                            title={`${meta.label} (${meta.tierDesc})`}
                            style={{
                              borderColor: isHeld ? '#fde047' : meta.borderColor,
                              backgroundColor: isHeld
                                ? 'rgba(250, 204, 21, 0.16)'
                                : meta.bgColor,
                              boxShadow: boneKey === 'red' && qty > 0 ? meta.glowCss : undefined,
                            }}
                            className={`relative aspect-square min-h-[52px] flex items-center justify-center rounded-xl border-2 p-1.5 transition-all touch-none ${
                              canDrag
                                ? 'cursor-grab active:cursor-grabbing hover:brightness-110'
                                : 'opacity-40 cursor-not-allowed'
                            } ${isHeld ? 'ring-2 ring-[#fde047]/75' : ''}`}
                          >
                            <BoneShardIcon
                              boneType={boneKey}
                              className="w-6 h-6 sm:w-8 sm:h-8 pointer-events-none"
                            />
                            <span className="pointer-events-none absolute bottom-1 right-1.5 font-mono tabular-nums text-[10px] sm:text-xs font-bold text-[#f8f5ee] drop-shadow">
                              ×{qty}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ==================== TAB 2: CƯỜNG HÓA ==================== */}
            {activeTab === 'enhance' && (
              <div className="flex flex-col gap-3 flex-1 min-h-0 justify-between">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 rounded-xl border border-[#7d5f36]/60 bg-[#120d09]/76 p-4">
                  {/* Target Item Slot + Level */}
                  <div className="flex flex-col items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPickerOpen((prev) => !prev)}
                      className={`w-24 h-24 rounded-xl border-2 bg-[#160f0a] flex items-center justify-center hover:brightness-110 transition-all cursor-pointer ${
                        activeEquip?.item.redGlow
                          ? 'border-[#ef4444] shadow-[0_0_22px_rgba(239,68,68,0.6)]'
                          : 'border-[#fde047] shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                      }`}
                    >
                      {activeEquip ? (
                        <RecipeOrItemIcon
                          kind={activeEquip.item.icon}
                          boneColors={activeEquip.item.boneColors}
                          accentColor={getRarityInfo(activeEquip.item.rarity).color}
                          className="w-11 h-11"
                        />
                      ) : (
                        <span className="text-xs text-[#cbb58d] px-2 text-center">
                          Chọn đồ
                        </span>
                      )}
                    </button>

                    <div className="flex items-center gap-2 font-mono tabular-nums text-xl font-bold">
                      <span className="text-[#f7e7c0]">+{enhanceLevel}</span>
                      <ArrowRight className="w-4 h-4 text-[#f59e0b]" />
                      <span className="text-[#fde047]">
                        +{isMaxEnhance ? MAX_ENHANCE_LEVEL : enhanceLevel + 1}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPickerOpen((prev) => !prev)}
                      className="text-xs text-[#e8c682] underline underline-offset-4 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      {pickerOpen ? 'Ẩn danh sách' : 'Đổi trang bị'}
                    </button>
                  </div>

                  {/* Stat Rows */}
                  {activeEquip && curBonus && nextBonus && (
                    <div className="w-full sm:w-[250px] flex flex-col gap-2">
                      <div
                        className="text-sm font-bold border-b border-[#8f6d3c]/40 pb-1 truncate"
                        style={{ color: getRarityInfo(activeEquip.item.rarity).color }}
                      >
                        {activeEquip.item.name}
                      </div>
                      <div className="flex flex-col gap-1.5 text-xs sm:text-sm font-mono tabular-nums">
                        {curBonus.atk > 0 && (
                          <StatDeltaRow label="Công" cur={curBonus.atk} next={nextBonus.atk} />
                        )}
                        {curBonus.int > 0 && (
                          <StatDeltaRow label="Phép" cur={curBonus.int} next={nextBonus.int} />
                        )}
                        {curBonus.def > 0 && (
                          <StatDeltaRow label="Thủ" cur={curBonus.def} next={nextBonus.def} />
                        )}
                        {curBonus.hp > 0 && (
                          <StatDeltaRow label="HP" cur={curBonus.hp} next={nextBonus.hp} />
                        )}
                        <div className="flex items-center justify-between">
                          <span className="font-sans text-[#e0cca8]">Chí Mạng</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[#f5e7ce]">+{curBonus.critPct.toFixed(1)}%</span>
                            <ArrowRight className="w-3 h-3 text-[#f59e0b]" />
                            <span className="text-emerald-400 font-bold">
                              +{nextBonus.critPct.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-sans text-[#e0cca8]">Tốc Đánh</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[#f5e7ce]">+{curBonus.atkSpdPct.toFixed(1)}%</span>
                            <ArrowRight className="w-3 h-3 text-[#f59e0b]" />
                            <span className="text-emerald-400 font-bold">
                              +{nextBonus.atkSpdPct.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {pickerOpen && (
                  <EquipmentPickerStrip
                    items={allEquipItems}
                    selectedUid={activeEquip?.uid ?? null}
                    onSelect={(ref) => {
                      setSelectedItemRef({ uid: ref.uid, source: ref.source });
                      setPickerOpen(false);
                      setFeedback(null);
                    }}
                  />
                )}

                {/* Cost & CTA */}
                <div className="rounded-xl border border-[#7d5f36]/60 bg-[#120d09]/82 p-3 flex flex-col items-center gap-2.5">
                  <div className="flex items-center justify-center gap-6 text-xs sm:text-sm font-mono tabular-nums">
                    <span
                      className={`flex items-center gap-1.5 font-bold ${
                        resources.enhanceStones >= enhanceCost.stones
                          ? 'text-[#f5e7ce]'
                          : 'text-rose-400'
                      }`}
                    >
                      <EnhanceStoneIcon className="w-4 h-4" />
                      {resources.enhanceStones}/{enhanceCost.stones}
                    </span>
                    <span
                      className={`flex items-center gap-1.5 font-bold ${
                        resources.gold >= enhanceCost.gold ? 'text-[#fde68a]' : 'text-rose-400'
                      }`}
                    >
                      <GoldCoinIcon className="w-4 h-4" />
                      {formatGold(enhanceCost.gold)}
                    </span>
                    <span className="font-sans text-[#c9b38c]">
                      Tỷ lệ:{' '}
                      <strong className="font-mono text-emerald-400">
                        {isMaxEnhance ? 'Max' : `${enhanceRate}%`}
                      </strong>
                    </span>
                  </div>
                  <ForgeActionButton
                    label={isMaxEnhance ? 'Đã Đạt Tối Đa' : 'Cường Hóa'}
                    disabled={!canEnhance}
                    onClick={() => {
                      if (!activeEquip) return;
                      pushFeedback(onEnhance(activeEquip.uid, activeEquip.source));
                    }}
                    className="w-full sm:w-[240px]"
                  />
                </div>
              </div>
            )}

            {/* ==================== TAB 3: KHẢM ĐÁ ==================== */}
            {activeTab === 'socket' && (
              <div className="flex flex-col md:flex-row gap-3 flex-1 min-h-0">
                {/* Lightweight SVG 3-Socket Ring */}
                <section className="flex-1 min-w-0 rounded-xl border border-[#7d5f36]/60 bg-[#120d09]/76 p-3 flex flex-col items-center justify-center gap-2">
                  <div className="relative w-[228px] h-[214px] flex items-center justify-center shrink-0">
                    {/* Minimal geometric ring SVG */}
                    <svg
                      viewBox="0 0 228 214"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle
                        cx="114"
                        cy="112"
                        r="76"
                        stroke="#8f6d3c"
                        strokeOpacity="0.65"
                        strokeWidth="1.8"
                        strokeDasharray="6 4"
                      />
                      <circle
                        cx="114"
                        cy="112"
                        r="62"
                        stroke="#c89b52"
                        strokeOpacity="0.35"
                        strokeWidth="1"
                      />
                    </svg>

                    {/* Center Equipment Slot */}
                    <button
                      type="button"
                      onClick={() => setPickerOpen((prev) => !prev)}
                      title="Bấm để đổi trang bị"
                      className="relative z-10 w-20 h-20 rounded-xl border border-[#fde047]/75 bg-[#0e0906] flex items-center justify-center hover:border-[#fde047] transition-colors cursor-pointer"
                    >
                      {activeEquip && (
                        <>
                          <RecipeOrItemIcon
                            kind={activeEquip.item.icon}
                            boneColors={activeEquip.item.boneColors}
                            accentColor={getRarityInfo(activeEquip.item.rarity).color}
                            className="w-10 h-10"
                          />
                          {(activeEquip.item.enhanceLevel ?? 0) > 0 && (
                            <span className="absolute top-1 right-1.5 font-mono tabular-nums text-[10px] font-bold text-[#fde047]">
                              +{activeEquip.item.enhanceLevel}
                            </span>
                          )}
                        </>
                      )}
                    </button>

                    {/* 3 Interactive Circular Gem Sockets */}
                    {(
                      [
                        { idx: 0, pos: 'top-[4px] left-1/2 -translate-x-1/2' },
                        { idx: 1, pos: 'left-[10px] top-[52%] -translate-y-1/2' },
                        { idx: 2, pos: 'right-[10px] top-[52%] -translate-y-1/2' },
                      ] as const
                    ).map(({ idx, pos }) => {
                      const gemId = activeSockets[idx];
                      const active = selectedSocketIdx === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedSocketIdx(idx);
                            if (gemId && activeEquip) {
                              pushFeedback(
                                onUnsocketGem(activeEquip.uid, activeEquip.source, idx)
                              );
                            }
                          }}
                          title={
                            gemId
                              ? `Bấm để gỡ ${GEM_DEFS[gemId].name}`
                              : `Chọn lỗ khảm #${idx + 1}`
                          }
                          className={`absolute ${pos} z-20 w-12 h-12 rounded-full border-2 bg-[#140e0a] flex items-center justify-center transition-all cursor-pointer ${
                            active
                              ? 'border-[#fde047] shadow-[0_0_14px_rgba(250,204,21,0.55)]'
                              : 'border-[#8f6d3c] hover:border-[#d4a259]'
                          }`}
                        >
                          {gemId ? (
                            <GemFacetIcon gem={gemId} className="w-6 h-6" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-[#7c6544]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {activeEquip && (
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className="font-bold truncate max-w-[150px]"
                        style={{ color: getRarityInfo(activeEquip.item.rarity).color }}
                      >
                        {activeEquip.item.name}
                      </span>
                      <span className="text-[#7a6343]">·</span>
                      <button
                        type="button"
                        onClick={() => setPickerOpen((prev) => !prev)}
                        className="text-[#e8c682] underline underline-offset-4 hover:text-white cursor-pointer whitespace-nowrap"
                      >
                        {pickerOpen ? 'Ẩn' : 'Đổi đồ'}
                      </button>
                    </div>
                  )}

                  {pickerOpen && (
                    <div className="w-full">
                      <EquipmentPickerStrip
                        items={allEquipItems}
                        selectedUid={activeEquip?.uid ?? null}
                        onSelect={(ref) => {
                          setSelectedItemRef({ uid: ref.uid, source: ref.source });
                          setPickerOpen(false);
                          setFeedback(null);
                        }}
                      />
                    </div>
                  )}
                </section>

                {/* Right Gem Picker + Totals + Action */}
                <section className="md:w-[258px] shrink-0 rounded-xl border border-[#7d5f36]/65 bg-[#120d09]/82 p-3 flex flex-col justify-between gap-3">
                  <div className="flex flex-col gap-2.5">
                    <SectionDivider title="Đá Quý Hiện Có" />
                    <div className="grid grid-cols-3 gap-2">
                      {GEM_ORDER.map((gemId) => {
                        const def = GEM_DEFS[gemId];
                        const count = resources.gems[gemId] ?? 0;
                        const active = selectedGem === gemId;
                        return (
                          <button
                            key={gemId}
                            type="button"
                            onClick={() => setSelectedGem(gemId)}
                            title={`${def.name}: ${def.shortDesc}`}
                            className={`flex flex-col items-center justify-center gap-0.5 py-2 rounded-lg border bg-[#0e0906] transition-all cursor-pointer ${
                              active
                                ? 'border-2 border-[#fde047] shadow-[0_0_12px_rgba(250,204,21,0.4)]'
                                : 'border-[#6f5330] hover:border-[#c99b52]'
                            }`}
                          >
                            <GemFacetIcon gem={gemId} className="w-5 h-5" />
                            <span
                              className={`font-mono tabular-nums text-[11px] font-bold ${
                                count > 0 ? 'text-[#f7e7c0]' : 'text-rose-400'
                              }`}
                            >
                              x{count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-[11px] text-center text-[#f1d598]">
                      {GEM_DEFS[selectedGem].name} · {GEM_DEFS[selectedGem].shortDesc}
                    </div>

                    <SectionDivider title="Thuộc tính cộng thêm" />
                    <div className="flex flex-col gap-1 text-xs font-mono tabular-nums px-1">
                      {socketTotals.atk > 0 && (
                        <div className="flex justify-between">
                          <span className="font-sans text-[#e0cca8]">Công</span>
                          <span className="text-emerald-400 font-bold">+{socketTotals.atk}</span>
                        </div>
                      )}
                      {socketTotals.int > 0 && (
                        <div className="flex justify-between">
                          <span className="font-sans text-[#e0cca8]">Phép</span>
                          <span className="text-sky-300 font-bold">+{socketTotals.int}</span>
                        </div>
                      )}
                      {socketTotals.hp > 0 && (
                        <div className="flex justify-between">
                          <span className="font-sans text-[#e0cca8]">HP</span>
                          <span className="text-emerald-400 font-bold">+{socketTotals.hp}</span>
                        </div>
                      )}
                      {socketTotals.mp > 0 && (
                        <div className="flex justify-between">
                          <span className="font-sans text-[#e0cca8]">MP</span>
                          <span className="text-sky-300 font-bold">+{socketTotals.mp}</span>
                        </div>
                      )}
                      {socketTotals.def > 0 && (
                        <div className="flex justify-between">
                          <span className="font-sans text-[#e0cca8]">Thủ</span>
                          <span className="text-emerald-400 font-bold">+{socketTotals.def}</span>
                        </div>
                      )}
                      {socketTotals.spd > 0 && (
                        <div className="flex justify-between">
                          <span className="font-sans text-[#e0cca8]">Tốc</span>
                          <span className="text-amber-300 font-bold">+{socketTotals.spd}</span>
                        </div>
                      )}
                      {socketTotals.crit > 0 && (
                        <div className="flex justify-between">
                          <span className="font-sans text-[#e0cca8]">Chí Mạng</span>
                          <span className="text-emerald-400 font-bold">
                            +{socketTotals.crit.toFixed(1)}%
                          </span>
                        </div>
                      )}
                      {socketTotals.atk === 0 &&
                        socketTotals.int === 0 &&
                        socketTotals.hp === 0 &&
                        socketTotals.mp === 0 &&
                        socketTotals.def === 0 &&
                        socketTotals.spd === 0 &&
                        socketTotals.crit === 0 && (
                          <div className="text-center font-sans text-[#9e8661] py-0.5">
                            Chưa khảm đá quý nào
                          </div>
                        )}
                    </div>
                  </div>

                  <ForgeActionButton
                    label="Khảm Đá"
                    disabled={!canSocket}
                    onClick={() => {
                      if (!activeEquip) return;
                      pushFeedback(
                        onSocketGem(
                          activeEquip.uid,
                          activeEquip.source,
                          selectedSocketIdx,
                          selectedGem
                        )
                      );
                    }}
                    className="w-full"
                  />
                </section>
              </div>
            )}
          </main>
        )}
        {/* ==================== SỔ CÔNG THỨC OVERLAY ==================== */}
        {recipeBookOpen && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5">
            <div className="w-full max-w-2xl max-h-full rounded-2xl border border-[#b48a4a] bg-[#120c08] text-[#f5e7ce] shadow-2xl flex flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#8f6d3c]/50 bg-[#1a110b] shrink-0">
                <div className="flex items-center gap-2 text-[#fde68a]">
                  <RecipeBookIcon className="w-5 h-5" />
                  <h3 className="text-sm sm:text-base font-bold tracking-wide">
                    Sổ Công Thức Rèn Xương 5×5
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRecipeBookOpen(false)}
                  aria-label="Đóng Sổ Công Thức"
                  className="w-9 h-9 rounded-full border border-[#8f6d3c] bg-[#24170e] text-[#fde68a] hover:border-[#fde047] hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto p-3 sm:p-4 space-y-3">
                <div className="rounded-lg border border-[#7d5f36]/45 bg-[#1a110a] px-3 py-2 text-[11px] text-[#e2cba2] leading-snug">
                  Các hình dáng mẫu dưới đây có thể đặt tại <strong>bất kỳ vị trí nào</strong> trên lưới 5×5 miễn giữ đúng khoảng cách giữa các ô xương.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  {BONE_CRAFT_RECIPES.map((rcp) => {
                    const idxSet = new Set(rcp.previewIndices5x5);
                    return (
                      <div
                        key={rcp.id}
                        className="rounded-xl border border-[#7d5f36]/70 bg-[#18100b] p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3"
                      >
                        {/* Mini 5x5 pattern grid */}
                        <div className="grid grid-cols-5 gap-0.5 p-1 rounded-lg border border-[#6b502d] bg-[#0b0705] shrink-0">
                          {Array.from({ length: 25 }).map((_, cellIdx) => {
                            const filled = idxSet.has(cellIdx);
                            return (
                              <div
                                key={cellIdx}
                                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[3px] flex items-center justify-center border ${
                                  filled
                                    ? 'border-[#fbbf24] bg-[#78390e]/80'
                                    : 'border-[#3d2d1b]/55 bg-[#130d09]'
                                }`}
                              >
                                {filled && (
                                  <span className="w-1.5 h-1.5 rounded-xs bg-[#fde68a]" />
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <RecipeOrItemIcon
                              kind={rcp.icon}
                              accentColor="#fde68a"
                              className="w-4 h-4 shrink-0"
                            />
                            <span className="text-sm font-bold text-[#fde68a] truncate">
                              {rcp.baseName}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#e2cba2]">
                            {rcp.shapeLabel}
                          </div>
                          <div className="text-[11px] text-[#baa27a] leading-snug">
                            {rcp.desc}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 4 Bone Tiers Guide */}
                <div className="rounded-xl border border-[#7d5f36]/60 bg-[#160e09] p-3 space-y-2.5">
                  <SectionDivider title="4 Bậc Sức Mạnh Nguyên Liệu Xương" />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {BONE_TIER_ORDER.map((boneKey) => {
                      const meta = BONE_TIER_META[boneKey];
                      return (
                        <div
                          key={boneKey}
                          style={{ borderColor: meta.borderColor, backgroundColor: meta.bgColor }}
                          className="rounded-lg border p-2 flex items-center gap-2"
                        >
                          <BoneShardIcon boneType={boneKey} className="w-5 h-5 shrink-0" />
                          <div className="min-w-0">
                            <div
                              className="text-xs font-bold truncate"
                              style={{ color: meta.color }}
                            >
                              {meta.label}
                            </div>
                            <div className="text-[10px] text-[#d6c29d] truncate">
                              {meta.tierDesc}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-[11px] text-[#cbb58d] leading-relaxed">
                    Thứ tự sức mạnh: <strong className="text-[#f1f5f9]">Trắng</strong> &lt;{' '}
                    <strong className="text-[#60a5fa]">Xanh</strong> &lt;{' '}
                    <strong className="text-[#facc15]">Vàng</strong> &lt;{' '}
                    <strong className="text-[#ef4444]">Đỏ (viền phát sáng đỏ)</strong>. Nếu xếp lẫn
                    nhiều màu xương trong cùng 1 hình dáng, trang bị giữ đúng từng đoạn màu bạn đã
                    đặt và tính sức mạnh theo trung bình cộng!
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Floating Drag Ghost for 3x3 Bone Crafting */}
        {boneDrag && (
          <div
            className="pointer-events-none fixed z-50 w-12 h-12 -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 flex items-center justify-center shadow-2xl"
            style={{
              left: boneDrag.x,
              top: boneDrag.y,
              borderColor: BONE_TIER_META[boneDrag.boneType].borderColor,
              backgroundColor: 'rgba(18, 12, 8, 0.92)',
              boxShadow: BONE_TIER_META[boneDrag.boneType].glowCss,
            }}
          >
            <BoneShardIcon boneType={boneDrag.boneType} className="w-7 h-7" />
          </div>
        )}
      </div>
    </div>
  );
};

function StatDeltaRow({
  label,
  cur,
  next,
}: {
  label: string;
  cur: number;
  next: number;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-sans text-[#e0cca8]">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className="text-[#f5e7ce]">+{cur}</span>
        <ArrowRight className="w-3 h-3 text-[#f59e0b]" />
        <span className="text-emerald-400 font-bold">+{next}</span>
      </div>
    </div>
  );
}

function EquipmentPickerStrip({
  items,
  selectedUid,
  onSelect,
}: {
  items: SelectableEquipRef[];
  selectedUid: string | null;
  onSelect: (ref: SelectableEquipRef) => void;
}) {
  return (
    <div className="rounded-lg border border-[#8d6b3c]/65 bg-[#0d0906]/95 p-2 max-h-[120px] overflow-y-auto">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {items.map((ref) => {
          const active = ref.uid === selectedUid;
          const enh = ref.item.enhanceLevel ?? 0;
          return (
            <button
              key={`${ref.source}_${ref.uid}`}
              type="button"
              onClick={() => onSelect(ref)}
              className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#fde047] bg-[#362312]'
                  : ref.item.redGlow
                  ? 'border-[#ef4444]/85 bg-[#200d0d] hover:border-[#fca5a5]'
                  : 'border-[#5a4326] bg-[#18110c] hover:border-[#b3894c]'
              }`}
            >
              <RecipeOrItemIcon
                kind={ref.item.icon}
                boneColors={ref.item.boneColors}
                accentColor={getRarityInfo(ref.item.rarity).color}
                className="w-5 h-5 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div
                  className="text-[11px] font-semibold truncate"
                  style={{ color: getRarityInfo(ref.item.rarity).color }}
                >
                  {enh > 0 ? `+${enh} ` : ''}
                  {ref.item.name}
                </div>
                <div className="text-[10px] text-[#b59c72]">
                  {ref.source === 'equip' ? 'Đang mặc' : 'Balo'}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
