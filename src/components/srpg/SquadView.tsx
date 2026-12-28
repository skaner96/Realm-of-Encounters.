import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Check, Trash2, X } from 'lucide-react';
import { CLASS_LABEL } from '../../srpg/engine.ts';
import { getSkillTemplate, RARITY_META } from '../../srpg/skills.ts';
import { calculateHeroPower, heroLevelStats, heroUpgradeCost } from '../../srpg/storage.ts';
import type { PlayerSave, SkillCategory, SkillRarity } from '../../srpg/types.ts';
import { HeroAvatar } from './UnitVisuals.tsx';

interface SquadViewProps {
  save: PlayerSave;
  onUpgradeHero: (heroId: string) => void;
  onEquipSkill: (heroId: string, slotIndex: number, skillUid: string | null) => void;
  onUpgradeSkill: (skillUid: string) => void;
  onSalvageSkill: (skillUid: string) => void;
}

export const SquadView: React.FC<SquadViewProps> = ({
  save,
  onUpgradeHero,
  onEquipSkill,
  onUpgradeSkill,
  onSalvageSkill,
}) => {
  const [selectedHeroId, setSelectedHeroId] = useState(save.heroes[0].id);
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [rarityFilter, setRarityFilter] = useState<SkillRarity | 'all'>('all');
  const [catFilter, setCatFilter] = useState<SkillCategory | 'all'>('all');

  const hero = save.heroes.find((h) => h.id === selectedHeroId) || save.heroes[0];
  const st = heroLevelStats(hero);
  const heroPower = calculateHeroPower(hero, save.vault);
  const upCost = heroUpgradeCost(hero.level);

  const equippedMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const h of save.heroes) {
      for (const uid of h.equippedSkillUids) {
        if (uid) m.set(uid, h.name);
      }
    }
    return m;
  }, [save.heroes]);

  const filteredVault = useMemo(() => {
    return save.vault
      .filter((sk) => {
        const tpl = getSkillTemplate(sk.templateId);
        if (rarityFilter !== 'all' && tpl.rarity !== rarityFilter) return false;
        if (catFilter !== 'all' && tpl.category !== catFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const ra = RARITY_META[getSkillTemplate(a.templateId).rarity].rank;
        const rb = RARITY_META[getSkillTemplate(b.templateId).rarity].rank;
        return rb - ra || b.level - a.level || b.obtainedAt - a.obtainedAt;
      });
  }, [save.vault, rarityFilter, catFilter]);

  return (
    <div className="space-y-6">
      {/* Hero Selector Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {save.heroes.map((h) => {
          const active = h.id === hero.id;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => setSelectedHeroId(h.id)}
              className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                active
                  ? 'border-amber-400 bg-amber-500/15'
                  : 'border-[#2f3e5e] bg-[#121a2d]/90 hover:bg-[#19243d]'
              }`}
            >
              <HeroAvatar
                portraitUrl={h.portraitUrl}
                name={h.name}
                unitClass={h.unitClass}
                className="w-16 h-16"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#f7f2e7] truncate">{h.name}</div>
                <div className="text-xs text-[#b4c2d8] tabular-nums">
                  {CLASS_LABEL[h.unitClass]} · Lv.{h.level}
                </div>
                <div className="text-[11px] font-mono text-amber-300 tabular-nums">
                  LC {calculateHeroPower(h, save.vault)}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Hero Detail + 4 Completely Free Skill Slots */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-5 rounded-2xl border border-[#344363] bg-[#121a2d]/94 p-5 space-y-5">
          <div className="flex items-start gap-4 border-b border-[#26334e] pb-4">
            <HeroAvatar
              portraitUrl={hero.portraitUrl}
              name={hero.name}
              unitClass={hero.unitClass}
              className="w-28 h-28"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="text-xl font-bold text-[#f7f2e7]">{hero.name}</h2>
              <p className="text-xs text-[#b4c2d8]">
                {hero.title} · {CLASS_LABEL[hero.unitClass]}
              </p>
              <div className="text-xs font-mono text-amber-300 tabular-nums pt-0.5">
                Lực chiến: {heroPower} · Cấp {hero.level}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
            <div className="rounded-xl bg-[#0c1322] border border-[#24324c] p-2.5">
              <div className="text-[#9cb0ce]">HP</div>
              <div className="font-mono text-base font-bold text-emerald-300">{st.hp}</div>
            </div>
            <div className="rounded-xl bg-[#0c1322] border border-[#24324c] p-2.5">
              <div className="text-[#9cb0ce]">ATK</div>
              <div className="font-mono text-base font-bold text-amber-300">{st.atk}</div>
            </div>
            <div className="rounded-xl bg-[#0c1322] border border-[#24324c] p-2.5">
              <div className="text-[#9cb0ce]">DEF</div>
              <div className="font-mono text-base font-bold text-sky-300">{st.def}</div>
            </div>
          </div>

          <button
            type="button"
            disabled={save.gold < upCost}
            onClick={() => onUpgradeHero(hero.id)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-xs font-bold text-[#151821] hover:bg-amber-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowUpCircle className="w-4 h-4" />
            <span>Thăng cấp Lv.{hero.level + 1} ({upCost.toLocaleString('vi-VN')} Vàng)</span>
          </button>

          {/* 4 Free Random Skill Slots */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#c9d6eb]">
              <span>4 Ô Kỹ Năng Tự Do (chạm để đổi)</span>
            </div>
            <div className="grid gap-2">
              {hero.equippedSkillUids.map((uid, idx) => {
                const sk = uid ? save.vault.find((v) => v.uid === uid) : null;
                const tpl = sk ? getSkillTemplate(sk.templateId) : null;
                const rm = tpl ? RARITY_META[tpl.rarity] : null;
                const isSelectedSlot = activeSlot === idx;

                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors ${
                      isSelectedSlot
                        ? 'border-amber-300 bg-amber-500/15'
                        : rm
                        ? `${rm.border} ${rm.bg}`
                        : 'border-dashed border-[#3e4e70] bg-[#0b1220]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveSlot(idx)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#f7f2e7] truncate">
                        {tpl && sk ? (
                          <>
                            <span className={rm!.color}>{tpl.name}</span>{' '}
                            <span className="font-mono text-[11px] opacity-80">Lv.{sk.level}</span>
                          </>
                        ) : (
                          <span className="text-[#8ea2c2]">Ô trống #{idx + 1} — Chọn từ Kho bên phải</span>
                        )}
                      </div>
                      {sk?.affix && (
                        <div className="text-[11px] text-amber-300 font-medium">{sk.affix.label}</div>
                      )}
                    </button>
                    {sk && (
                      <button
                        type="button"
                        aria-label="Tháo kỹ năng"
                        onClick={() => onEquipSkill(hero.id, idx, null)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#c7d4ea] hover:bg-black/30 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Skill Vault */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#f7f2e7]">
              Kho Kỹ Năng ({save.vault.length}) — Gắn vào Ô #{activeSlot + 1} của {hero.name}
            </h2>
            <span className="text-xs text-[#b4c2d8]">
              Vàng: <strong className="font-mono text-amber-300">{save.gold.toLocaleString('vi-VN')}</strong>
            </span>
          </div>

          {/* Filter Bars */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap rounded-lg bg-[#0a111f] p-1 gap-0.5">
              {(
                [
                  ['all', 'Tất cả'],
                  ['ssr', 'Thần Thoại'],
                  ['epic', 'Sử Thi'],
                  ['rare', 'Hiếm'],
                  ['common', 'Thường'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRarityFilter(id)}
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    rarityFilter === id ? 'bg-amber-500 text-[#151821] font-bold' : 'text-[#b4c2d8] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap rounded-lg bg-[#0a111f] p-1 gap-0.5">
              {(
                [
                  ['all', 'Mọi loại'],
                  ['attack', 'Vật lý'],
                  ['magic', 'Phép'],
                  ['support', 'Hỗ trợ'],
                  ['passive', 'Nội tại'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCatFilter(id)}
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    catFilter === id ? 'bg-[#f5efe2] text-[#151821] font-bold' : 'text-[#b4c2d8] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filteredVault.map((sk) => {
              const tpl = getSkillTemplate(sk.templateId);
              const rm = RARITY_META[tpl.rarity];
              const equippedBy = equippedMap.get(sk.uid);
              const isHere = hero.equippedSkillUids.includes(sk.uid);
              const skillUpCost = rm.upgradeGold * sk.level;

              return (
                <div
                  key={sk.uid}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${rm.border} ${rm.bg}`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-bold ${rm.color}`}>
                        {tpl.name} <span className="font-mono text-[11px] opacity-85">Lv.{sk.level}</span>
                      </span>
                      <span className="text-[11px] text-[#d6e0f0]">
                        {rm.label} · {sk.source === 'drop' ? 'Rớt quái' : sk.source === 'gacha' ? 'Máy quay' : 'Khởi đầu'}
                      </span>
                    </div>
                    <p className="text-xs text-[#e2e8f5] leading-relaxed">{tpl.description}</p>
                    {sk.affix && (
                      <div className="text-xs font-semibold text-amber-300">Phụ: {sk.affix.label}</div>
                    )}
                    {equippedBy && (
                      <div className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
                        <Check className="w-3 h-3" /> Đang gắn cho {equippedBy}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-white/10">
                    <button
                      type="button"
                      disabled={isHere}
                      onClick={() => onEquipSkill(hero.id, activeSlot, sk.uid)}
                      className="flex-1 min-h-[36px] rounded-lg bg-[#f5efe2] text-xs font-bold text-[#141926] hover:bg-white disabled:opacity-45 cursor-pointer"
                    >
                      {isHere ? 'Đã gắn' : `Gắn Ô #${activeSlot + 1}`}
                    </button>
                    <button
                      type="button"
                      disabled={sk.level >= 5 || save.gold < skillUpCost}
                      onClick={() => onUpgradeSkill(sk.uid)}
                      className="min-h-[36px] px-2.5 rounded-lg border border-amber-400/50 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {sk.level >= 5 ? 'Tối đa' : `Cấp +1 (${skillUpCost})`}
                    </button>
                    {!equippedBy && (
                      <button
                        type="button"
                        aria-label={`Phân tách ${tpl.name} lấy ${rm.salvageGems} Linh Thạch`}
                        title={`Phân tách +${rm.salvageGems} Linh Thạch`}
                        onClick={() => onSalvageSkill(sk.uid)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-400/35 text-rose-200 hover:bg-rose-900/40 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
