import React, { useState } from 'react';
import { Gem, Sparkles, Ticket } from 'lucide-react';
import { sfxGachaSpin, sfxLoot, sfxSSRReveal } from '../../srpg/audio.ts';
import { getSkillTemplate, RARITY_META, rollRandomSkill } from '../../srpg/skills.ts';
import type { PlayerSave, SkillInstance } from '../../srpg/types.ts';

const GACHA_IMAGE = '/src/assets/images/srpg_gacha_machine_1798290294573.jpg';

interface GachaViewProps {
  save: PlayerSave;
  muted: boolean;
  onPullComplete: (results: SkillInstance[], nextPity: number, costGems: number, costTickets: number) => void;
}

export const GachaView: React.FC<GachaViewProps> = ({ save, muted, onPullComplete }) => {
  const [spinning, setSpinning] = useState(false);
  const [lastResults, setLastResults] = useState<SkillInstance[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const performPull = (count: 1 | 10) => {
    if (spinning) return;

    const ticketCost = count === 1 ? 1 : 10;
    const gemCost = count === 1 ? 100 : 900;

    let useTickets = 0;
    let useGems = 0;
    if (save.tickets >= ticketCost) {
      useTickets = ticketCost;
    } else if (save.gems >= gemCost) {
      useGems = gemCost;
    } else {
      setNotice(
        count === 1
          ? 'Cần 1 Vé Quay hoặc 100 Linh Thạch — hãy đánh quái qua màn để nhận thêm!'
          : 'Cần 10 Vé Quay hoặc 900 Linh Thạch — bạn có thể quay lẻ x1 trước.'
      );
      return;
    }

    setNotice(null);
    setSpinning(true);
    sfxGachaSpin(muted);

    window.setTimeout(() => {
      let currentPity = save.pityCounter;
      const pulled: SkillInstance[] = [];
      let hasRareOrHigher = false;

      for (let i = 0; i < count; i++) {
        const forceMin = count === 10 && i === 9 && !hasRareOrHigher ? 'rare' : undefined;
        const { skill, nextPity } = rollRandomSkill('gacha', currentPity, forceMin);
        currentPity = nextPity;
        pulled.push(skill);
        const rank = RARITY_META[getSkillTemplate(skill.templateId).rarity].rank;
        if (rank >= 2) hasRareOrHigher = true;
      }

      const gotSSR = pulled.some((s) => getSkillTemplate(s.templateId).rarity === 'ssr');
      if (gotSSR) sfxSSRReveal(muted);
      else sfxLoot(muted);

      setLastResults(pulled);
      setSpinning(false);
      onPullComplete(pulled, currentPity, useGems, useTickets);
    }, 680);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12 items-center rounded-2xl border border-[#4a5275] bg-[#121a2d]/94 p-6 sm:p-8 shadow-2xl">
        {/* Left: Arcane Gacha Machine */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative">
            <img
              src={GACHA_IMAGE}
              alt="Máy quay linh kỹ cổ đại"
              referrerPolicy="no-referrer"
              className={`w-64 h-64 sm:w-72 sm:h-72 rounded-2xl object-cover border-2 border-amber-400/55 shadow-[0_20px_50px_-10px_rgba(245,158,11,0.35)] transition-transform duration-500 ${
                spinning ? 'scale-105 rotate-2 brightness-125' : ''
              }`}
            />
            {spinning && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/45 backdrop-blur-[2px]">
                <div className="flex items-center gap-2 text-amber-200 text-sm font-bold">
                  <Sparkles className="w-5 h-5 animate-spin" />
                  <span>Đang khai mở linh cầu...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Controls, Pity & Rates */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#f7f2e7] tracking-tight">
              Máy Quay Linh Kỹ
            </h1>
            <p className="text-sm text-[#c1cfe4] leading-relaxed">
              Mỗi lần quay triệu hồi ngẫu nhiên một <strong className="text-[#f7f2e7]">Sách Kỹ Năng kèm chỉ số phụ ngẫu nhiên</strong> có thể gắn tự do cho bất kỳ tướng nào trong đội hình.
            </p>
          </div>

          {/* Resource Strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm tabular-nums border-y border-[#293654] py-3">
            <span className="inline-flex items-center gap-2 text-sky-300 font-semibold">
              <Gem className="w-4 h-4" />
              <span>{save.gems.toLocaleString('vi-VN')} Linh Thạch</span>
            </span>
            <span className="inline-flex items-center gap-2 text-amber-300 font-semibold">
              <Ticket className="w-4 h-4" />
              <span>{save.tickets} Vé Quay</span>
            </span>
            <span className="text-[#b4c2d8]">
              Đã quay: <strong className="text-[#f5efe2] font-mono">{save.totalPulls}</strong> lần
            </span>
          </div>

          {/* Pity Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#c9d6eb] font-medium">Bảo hiểm Thần Thoại (SSR)</span>
              <span className="font-mono font-bold text-amber-300">{save.pityCounter} / 30</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#090f1d] overflow-hidden border border-[#2c3b59]">
              <div
                className="h-full bg-gradient-to-r from-violet-500 via-amber-400 to-amber-300 transition-all duration-300"
                style={{ width: `${Math.min(100, (save.pityCounter / 30) * 100)}%` }}
              />
            </div>
          </div>

          {/* Spin Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={spinning}
              onClick={() => performPull(1)}
              className="flex-1 min-w-[160px] min-h-[52px] rounded-xl border border-[#45567d] bg-[#1a2640] px-5 text-sm font-bold text-[#f7f2e7] hover:bg-[#233252] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <div>Quay 1 lần</div>
              <div className="text-[11px] font-normal text-[#b4c2d8]">
                {save.tickets >= 1 ? 'Dùng 1 Vé Quay' : 'Dùng 100 Linh Thạch'}
              </div>
            </button>
            <button
              type="button"
              disabled={spinning}
              onClick={() => performPull(10)}
              className="flex-1 min-w-[160px] min-h-[52px] rounded-xl bg-amber-500 px-5 text-sm font-bold text-[#151821] hover:bg-amber-400 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <div>Quay 10 lần</div>
              <div className="text-[11px] font-semibold text-[#3a2804]">
                {save.tickets >= 10 ? 'Dùng 10 Vé Quay' : 'Dùng 900 Linh Thạch · Chắc chắn ≥ Hiếm'}
              </div>
            </button>
          </div>

          {notice && <p className="text-xs font-medium text-amber-200">{notice}</p>}

          {/* Transparent Drop Rate Disclosure (Google Play standard) */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#a5b6d1] tabular-nums pt-1">
            <span>Tỉ lệ công khai:</span>
            <span className="text-amber-300">Thần Thoại 4.5%</span>
            <span className="text-violet-300">Sử Thi 14%</span>
            <span className="text-sky-300">Hiếm 34%</span>
            <span className="text-slate-300">Thường 47.5%</span>
          </div>
        </div>
      </div>

      {/* Results Reveal Grid */}
      {lastResults.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[#f7f2e7]">
            Kết quả triệu hồi ({lastResults.length} kỹ năng mới đã vào Kho)
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {lastResults.map((sk, idx) => {
              const tpl = getSkillTemplate(sk.templateId);
              const rm = RARITY_META[tpl.rarity];
              return (
                <div
                  key={`${sk.uid}-${idx}`}
                  className={`animate-stone-pop rounded-2xl border p-4 space-y-2 ${rm.border} ${rm.bg} ${
                    tpl.rarity === 'ssr' ? 'shadow-[0_0_24px_rgba(245,158,11,0.38)]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className={rm.color}>{rm.label}</span>
                    <span className="text-[#c9d6eb]">
                      {tpl.category === 'passive' ? 'Nội tại' : tpl.category === 'support' ? 'Hỗ trợ' : tpl.category === 'magic' ? 'Phép' : 'Vật lý'}
                    </span>
                  </div>
                  <h3 className={`text-sm font-bold ${rm.color}`}>{tpl.name}</h3>
                  <p className="text-[11px] text-[#e2e9f5] leading-snug">{tpl.description}</p>
                  {sk.affix && (
                    <div className="pt-1 border-t border-white/10 text-[11px] font-semibold text-amber-300">
                      Thuộc tính phụ: {sk.affix.label}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
