import React, { useMemo, useState } from 'react';
import { BookOpen, Play, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import {
  BEHAVIOR_TYPE_OPTIONS,
  DROP_VFX_PRESETS,
  MAIN_VFX_PRESETS,
  RARITY_OPTIONS,
  SUB_VFX_PRESETS,
  createDefaultSubSkill,
  createEmptyManualDraft,
  ensureSubSkillId,
  formatUnlockLabel,
  slugifyManualId,
  summarizeDropVfx,
  summarizeVfxProfile,
  type CustomManualJson,
  type CustomManualSubSkillJson,
} from '../chibi/customManuals.ts';
import type { SkillRarity, SubSkillBehaviorType } from '../chibi/types.ts';
import { analyzeDescriptionTokens } from '../chibi/itemsCatalog.ts';

interface SecretManualEditorModalProps {
  mode: 'create' | 'edit';
  initialManual?: CustomManualJson | null;
  hasLocalOverride?: boolean;
  isBuiltIn?: boolean;
  onApplyAndPreview: (manual: CustomManualJson) => void;
  onRestoreOrDelete?: (itemId: string) => void;
  onClose: () => void;
}

export const SecretManualEditorModal: React.FC<SecretManualEditorModalProps> = ({
  mode,
  initialManual = null,
  hasLocalOverride = false,
  isBuiltIn = false,
  onApplyAndPreview,
  onRestoreOrDelete,
  onClose,
}) => {
  const [draft, setDraft] = useState<CustomManualJson>(() => {
    if (initialManual) {
      return {
        ...initialManual,
        stats: { ...initialManual.stats },
        sub_skills: initialManual.sub_skills.map((s) => ({
          ...s,
          unlock_condition: { ...s.unlock_condition },
        })),
      };
    }
    return createEmptyManualDraft();
  });
  const [error, setError] = useState<string | null>(null);

  const previewId = useMemo(() => {
    if (mode === 'edit' && initialManual?.id) return initialManual.id;
    return draft.name.trim() ? slugifyManualId(draft.name) : 'mat_tich_...';
  }, [mode, initialManual, draft.name]);

  const dropSummary = useMemo(
    () => summarizeDropVfx(draft.drop_vfx_description),
    [draft.drop_vfx_description]
  );

  const mainSummary = useMemo(
    () => summarizeVfxProfile(draft.description, draft.name),
    [draft.description, draft.name]
  );

  const updateSubSkill = (idx: number, patch: Partial<CustomManualSubSkillJson>) => {
    setDraft((prev) => ({
      ...prev,
      sub_skills: prev.sub_skills.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const updateSubUnlock = (idx: number, field: 'skill_level' | 'casts', raw: string) => {
    const parsed = raw.trim() === '' ? undefined : Math.max(1, Math.floor(Number(raw)));
    setDraft((prev) => ({
      ...prev,
      sub_skills: prev.sub_skills.map((s, i) => {
        if (i !== idx) return s;
        const nextCond = {
          ...s.unlock_condition,
          [field]: parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined,
        };
        nextCond.label = formatUnlockLabel(nextCond);
        return { ...s, unlock_condition: nextCond };
      }),
    }));
  };

  const handleAddSubSkill = () => {
    const parentId = mode === 'edit' && initialManual?.id ? initialManual.id : slugifyManualId(draft.name || 'moi');
    setDraft((prev) => ({
      ...prev,
      sub_skills: [...prev.sub_skills, createDefaultSubSkill(parentId, prev.sub_skills.length)],
    }));
  };

  const handleRemoveSubSkill = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      sub_skills: prev.sub_skills.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draft.name.trim();
    if (cleanName.length < 2) {
      setError('Vui lòng nhập Tên Mật tịch (tối thiểu 2 ký tự).');
      return;
    }
    if (!Number.isFinite(draft.stats.mpCost) || draft.stats.mpCost < 0) {
      setError('MP tiêu hao của kỹ năng chính không được âm.');
      return;
    }
    if (!Number.isFinite(draft.stats.cooldown) || draft.stats.cooldown <= 0) {
      setError('Thời gian hồi chiêu phải lớn hơn 0.');
      return;
    }
    if (!Number.isFinite(draft.stats.baseDamage) || draft.stats.baseDamage < 0) {
      setError('Sát thương cơ bản không được âm.');
      return;
    }

    const finalId = mode === 'edit' && initialManual?.id ? initialManual.id : slugifyManualId(cleanName);
    const cleanedSubs: CustomManualSubSkillJson[] = draft.sub_skills.map((s, idx) => {
      const subName = s.name.trim() || `Chiêu phụ ${idx + 1}`;
      const cond = {
        ...(s.unlock_condition.skill_level ? { skill_level: Math.max(1, Math.floor(s.unlock_condition.skill_level)) } : {}),
        ...(s.unlock_condition.casts ? { casts: Math.max(1, Math.floor(s.unlock_condition.casts)) } : {}),
      };
      return {
        id: mode === 'edit' && s.id ? s.id : ensureSubSkillId(finalId, subName, idx),
        name: subName,
        unlock_condition: {
          ...cond,
          label: formatUnlockLabel(cond),
        },
        behavior_type: s.behavior_type,
        cooldown: Number.isFinite(s.cooldown) && s.cooldown > 0 ? Math.min(60, Number(s.cooldown)) : 8,
        mp_cost: Number.isFinite(s.mp_cost) && s.mp_cost >= 0 ? Math.round(s.mp_cost) : 25,
        damage_multiplier:
          Number.isFinite(s.damage_multiplier) && s.damage_multiplier >= 0
            ? Number(s.damage_multiplier)
            : 1.2,
        vfx_description: s.vfx_description.trim() || subName,
      };
    });

    setError(null);
    onApplyAndPreview({
      id: finalId,
      name: cleanName.startsWith('Bí Kíp') || cleanName.startsWith('Bí kíp')
        ? cleanName
        : `Bí Kíp: ${cleanName}`,
      type: 'skill_book',
      rarity: draft.rarity,
      ...(draft.image ? { image: draft.image } : {}),
      stats: {
        mpCost: Math.round(draft.stats.mpCost),
        cooldown: Number(draft.stats.cooldown),
        baseDamage: Math.round(draft.stats.baseDamage),
        range: Math.max(80, Math.round(draft.stats.range || 320)),
      },
      description: draft.description.trim() || `Bí kíp võ công ${cleanName}.`,
      drop_vfx_description: draft.drop_vfx_description.trim() || DROP_VFX_PRESETS[0].text,
      sub_skills: cleanedSubs,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[94dvh] flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#141b24] shadow-2xl">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/10 bg-[#10161f] px-3.5 py-2.5 sm:px-4">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#f8f5ee] leading-tight truncate">
                {mode === 'edit' ? 'Sửa Mật tịch đa tầng' : 'Tạo Mật tịch mới'}
              </h3>
              <p className="text-[11px] font-mono text-slate-400 truncate">{previewId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Vertical-First Form */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 sm:px-4 sm:py-4 space-y-5">
            {/* Section 1: Thông tin Mật tịch */}
            <section className="space-y-3">
              <h4 className="text-xs font-bold text-amber-300 border-b border-white/10 pb-1.5">
                1. Thông tin Mật tịch & Hiệu ứng rơi
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2.5">
                <label className="space-y-1 block">
                  <span className="text-xs font-medium text-slate-300">Tên Mật tịch</span>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, name: e.target.value }));
                      if (error) setError(null);
                    }}
                    placeholder="VD: Hỏa Long Thần Chưởng"
                    className="w-full min-h-[42px] rounded-lg border border-white/15 bg-[#0d131c] px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-xs font-medium text-slate-300">Phẩm chất</span>
                  <select
                    value={draft.rarity}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, rarity: e.target.value as SkillRarity }))
                    }
                    className="w-full min-h-[42px] rounded-lg border border-white/15 bg-[#0d131c] px-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    {RARITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-300">
                    Mô tả hiệu ứng rơi (tiếng Việt)
                  </span>
                  <textarea
                    rows={3}
                    value={draft.drop_vfx_description}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, drop_vfx_description: e.target.value }))
                    }
                    placeholder="Mô tả ánh sáng, rồng bay, rung lắc khi bí kíp rơi ra..."
                    className="w-full rounded-lg border border-white/15 bg-[#0d131c] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-none"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DROP_VFX_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, drop_vfx_description: p.text }))
                      }
                      className="min-h-[32px] rounded-md border border-white/12 bg-white/5 px-2.5 text-[11px] font-medium text-slate-300 hover:border-amber-400/50 hover:text-amber-200 cursor-pointer whitespace-nowrap"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">
                  Nhận diện: <span className="text-emerald-300">{dropSummary}</span>
                </p>
              </div>
            </section>

            {/* Section 2: Kỹ năng chính */}
            <section className="space-y-3">
              <h4 className="text-xs font-bold text-amber-300 border-b border-white/10 pb-1.5">
                2. Kỹ năng chính
              </h4>

              <div className="space-y-1.5">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-300">
                    Mô tả chiêu thức chính (tiếng Việt)
                  </span>
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="VD: Phóng 3 con rồng lửa đỏ vàng thiêu đốt và đẩy lùi kẻ địch..."
                    className="w-full rounded-lg border border-white/15 bg-[#0d131c] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-none"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MAIN_VFX_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, description: p.text }))}
                      className="min-h-[32px] rounded-md border border-white/12 bg-white/5 px-2.5 text-[11px] font-medium text-slate-300 hover:border-amber-400/50 hover:text-amber-200 cursor-pointer whitespace-nowrap"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <DescriptionParserPreview
                  description={draft.description}
                  summary={mainSummary}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <NumberField
                  label="MP tiêu hao"
                  value={draft.stats.mpCost}
                  min={0}
                  step={1}
                  onChange={(v) =>
                    setDraft((prev) => ({ ...prev, stats: { ...prev.stats, mpCost: v } }))
                  }
                />
                <NumberField
                  label="Hồi chiêu (s)"
                  value={draft.stats.cooldown}
                  min={0.5}
                  step={0.5}
                  onChange={(v) =>
                    setDraft((prev) => ({ ...prev, stats: { ...prev.stats, cooldown: v } }))
                  }
                />
                <NumberField
                  label="Sát thương"
                  value={draft.stats.baseDamage}
                  min={0}
                  step={5}
                  onChange={(v) =>
                    setDraft((prev) => ({ ...prev, stats: { ...prev.stats, baseDamage: v } }))
                  }
                />
                <NumberField
                  label="Tầm chiêu"
                  value={draft.stats.range}
                  min={80}
                  step={20}
                  onChange={(v) =>
                    setDraft((prev) => ({ ...prev, stats: { ...prev.stats, range: v } }))
                  }
                />
              </div>
            </section>

            {/* Section 3: Danh sách chiêu phụ */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                <h4 className="text-xs font-bold text-amber-300">
                  3. Kỹ năng phụ đa tầng ({draft.sub_skills.length})
                </h4>
                <button
                  type="button"
                  onClick={handleAddSubSkill}
                  className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-950/50 px-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/60 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm kỹ năng phụ
                </button>
              </div>

              {draft.sub_skills.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4 border border-dashed border-white/12 rounded-xl">
                  Chỉ có 1 kỹ năng chính. Bấm “Thêm kỹ năng phụ” nếu muốn bổ sung tầng chiêu thức.
                </p>
              ) : (
                <div className="space-y-3">
                  {draft.sub_skills.map((sub, idx) => {
                    const presets = SUB_VFX_PRESETS[sub.behavior_type] ?? [];
                    const subSummary = summarizeVfxProfile(sub.vfx_description, sub.name);
                    return (
                      <div
                        key={sub.id || idx}
                        className="rounded-xl border border-white/12 bg-[#10161e] p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">
                            Tầng {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSubSkill(idx)}
                            className="min-h-[32px] inline-flex items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-rose-300 hover:bg-rose-950/50 cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <label className="space-y-1 block">
                            <span className="text-[11px] font-medium text-slate-300">Tên chiêu</span>
                            <input
                              type="text"
                              value={sub.name}
                              onChange={(e) => updateSubSkill(idx, { name: e.target.value })}
                              placeholder="VD: Hỏa Long Đằng Không"
                              className="w-full min-h-[40px] rounded-lg border border-white/15 bg-[#0b1017] px-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                            />
                          </label>

                          <label className="space-y-1 block">
                            <span className="text-[11px] font-medium text-slate-300">
                              Loại hành vi
                            </span>
                            <select
                              value={sub.behavior_type}
                              onChange={(e) => {
                                const nextType = e.target.value as SubSkillBehaviorType;
                                updateSubSkill(idx, { behavior_type: nextType });
                              }}
                              className="w-full min-h-[40px] rounded-lg border border-white/15 bg-[#0b1017] px-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                            >
                              {BEHAVIOR_TYPE_OPTIONS.map((b) => (
                                <option key={b.value} value={b.value}>
                                  {b.label} ({b.value})
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1 block">
                            <span className="text-[11px] font-medium text-slate-300">
                              Mở ở cấp kỹ năng
                            </span>
                            <input
                              type="number"
                              min={1}
                              value={sub.unlock_condition.skill_level ?? ''}
                              onChange={(e) => updateSubUnlock(idx, 'skill_level', e.target.value)}
                              placeholder="VD: 1, 2, 3"
                              className="w-full min-h-[40px] rounded-lg border border-white/15 bg-[#0b1017] px-2.5 text-sm font-mono tabular-nums text-white focus:border-amber-400 focus:outline-none"
                            />
                          </label>
                          <label className="space-y-1 block">
                            <span className="text-[11px] font-medium text-slate-300">
                              Hoặc số lần đánh
                            </span>
                            <input
                              type="number"
                              min={1}
                              value={sub.unlock_condition.casts ?? ''}
                              onChange={(e) => updateSubUnlock(idx, 'casts', e.target.value)}
                              placeholder="VD: 5, 10"
                              className="w-full min-h-[40px] rounded-lg border border-white/15 bg-[#0b1017] px-2.5 text-sm font-mono tabular-nums text-white focus:border-amber-400 focus:outline-none"
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <NumberField
                            label="Cooldown (s)"
                            value={sub.cooldown}
                            min={0.5}
                            step={0.5}
                            onChange={(v) => updateSubSkill(idx, { cooldown: v })}
                          />
                          <NumberField
                            label="MP"
                            value={sub.mp_cost}
                            min={0}
                            step={1}
                            onChange={(v) => updateSubSkill(idx, { mp_cost: v })}
                          />
                          <NumberField
                            label="Hệ số DMG"
                            value={sub.damage_multiplier}
                            min={0}
                            step={0.1}
                            onChange={(v) => updateSubSkill(idx, { damage_multiplier: v })}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-slate-300">
                              Mô tả hiệu ứng tiếng Việt
                            </span>
                            <textarea
                              rows={3}
                              value={sub.vfx_description}
                              onChange={(e) =>
                                updateSubSkill(idx, { vfx_description: e.target.value })
                              }
                              placeholder="Mô tả màu sắc, số lượng rồng/kiếm khí, hiệu ứng phụ..."
                              className="w-full rounded-lg border border-white/15 bg-[#0b1017] px-2.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none resize-none"
                            />
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {presets.map((p) => (
                              <button
                                key={p.label}
                                type="button"
                                onClick={() =>
                                  updateSubSkill(idx, { vfx_description: p.text })
                                }
                                className="min-h-[30px] rounded-md border border-white/12 bg-white/5 px-2 text-[11px] font-medium text-slate-300 hover:border-amber-400/50 hover:text-amber-200 cursor-pointer whitespace-nowrap"
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                          <DescriptionParserPreview
                            description={sub.vfx_description}
                            summary={subSummary}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {error && (
              <p className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#10161f] px-3.5 py-3 sm:px-4">
            <div className="flex items-center gap-2">
              {mode === 'edit' && hasLocalOverride && initialManual?.id && onRestoreOrDelete && (
                <button
                  type="button"
                  onClick={() => onRestoreOrDelete(initialManual.id)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-900/55 cursor-pointer whitespace-nowrap"
                >
                  {isBuiltIn ? <RotateCcw className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
                  <span>{isBuiltIn ? 'Khôi phục gốc' : 'Xóa Mật tịch'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
              >
                Hủy
              </button>
            </div>

            <button
              type="submit"
              className="flex-1 sm:flex-none min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Áp dụng & Xem thử</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

function NumberField({
  label,
  value,
  min,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="space-y-1 block">
      <span className="text-[11px] font-medium text-slate-300 truncate block">{label}</span>
      <input
        type="number"
        min={min}
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
        className="w-full min-h-[40px] rounded-lg border border-white/15 bg-[#0b1017] px-2.5 text-sm font-mono tabular-nums text-white focus:border-amber-400 focus:outline-none"
      />
    </label>
  );
}

function DescriptionParserPreview({
  description,
  summary,
}: {
  description: string;
  summary: string;
}) {
  const analysis = useMemo(() => analyzeDescriptionTokens(description), [description]);

  return (
    <div className="rounded-lg border border-white/10 bg-[#0a0f16]/90 px-2.5 py-2 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-slate-400 border-b border-white/8 pb-1">
        <span className="font-semibold text-slate-300">Kiểm tra từ khóa Skill Parser</span>
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-emerald-300">Xanh lá: Khớp từ điển</span>
          <span className="text-sky-300">Xanh dương: Suy luận</span>
          <span className="text-rose-300">Đỏ: Chưa nhận diện</span>
        </span>
      </div>

      {analysis.segments.length > 0 ? (
        <div className="text-xs sm:text-[13px] leading-relaxed break-words">
          {analysis.segments.map((seg, idx) => {
            if (seg.status === 'matched') {
              return (
                <span
                  key={idx}
                  title={seg.hint}
                  className="text-emerald-300 bg-emerald-500/12 rounded px-0.5 border-b border-emerald-400/50"
                >
                  {seg.text}
                </span>
              );
            }
            if (seg.status === 'inferred') {
              return (
                <span
                  key={idx}
                  title={seg.hint}
                  className="text-sky-300 bg-sky-500/12 rounded px-0.5 border-b border-sky-400/50"
                >
                  {seg.text}
                </span>
              );
            }
            if (seg.status === 'unknown') {
              return (
                <span
                  key={idx}
                  title={seg.hint}
                  className="text-rose-300 bg-rose-500/15 rounded px-0.5 border-b border-rose-400/75 font-medium"
                >
                  {seg.text}
                </span>
              );
            }
            return (
              <span key={idx} className="text-slate-300">
                {seg.text}
              </span>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-slate-500 italic">
          Nhập mô tả tiếng Việt để kiểm tra từ khóa...
        </p>
      )}

      <p className="text-[11px] text-slate-400">
        Nhận diện: <span className="text-cyan-300">{summary}</span>
      </p>

      {analysis.unknownTerms.length > 0 && (
        <p className="text-[11px] text-rose-300 leading-snug">
          Từ chưa có trong hệ thống (sẽ bỏ qua hoặc dùng hiệu ứng mặc định):{' '}
          <span className="font-semibold text-rose-200">
            {analysis.unknownTerms.join(', ')}
          </span>
        </p>
      )}
    </div>
  );
}

export default SecretManualEditorModal;
