import React from 'react';
import { Crown, RefreshCw, Trophy } from 'lucide-react';
import type { SrpgLeaderboardEntry } from '../../srpg/types.ts';

interface LeaderboardSRPGProps {
  entries: SrpgLeaderboardEntry[];
  playerId: string;
  loading: boolean;
  onRefresh: () => void;
  onSubmitCurrent: () => void;
}

export const LeaderboardSRPG: React.FC<LeaderboardSRPGProps> = ({
  entries,
  playerId,
  loading,
  onRefresh,
  onSubmitCurrent,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2c3b59] pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#f7f2e7] tracking-tight">
            Bảng Vinh Danh Chiến Ký
          </h1>
          <p className="text-sm text-[#c1cfe4]">
            Xếp hạng chỉ huy trực tuyến dựa trên tổng lực chiến đội hình, tầng Tháp Luyện Kỹ và số kỹ năng Thần Thoại.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#3d4f73] bg-[#131d31] px-3.5 text-xs font-medium text-[#e2e9f5] hover:bg-[#1b2944] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={onSubmitCurrent}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-bold text-[#151821] hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Cập nhật điểm</span>
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-[#2f3e5e] bg-[#121a2d]/90 p-10 text-center space-y-2.5">
          <Crown className="w-9 h-9 mx-auto text-amber-300" />
          <p className="text-base font-bold text-[#f7f2e7]">Chưa có chỉ huy nào ghi danh</p>
          <p className="text-sm text-[#b4c2d8]">
            Nhấn <strong>Cập nhật điểm</strong> hoặc hoàn thành 1 trận để lưu lực chiến lên máy chủ.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#2f3e5e] bg-[#121a2d]/92">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#25324d] text-xs font-semibold text-[#9cb0ce]">
                <th className="py-3.5 pl-5 pr-3 w-16">Hạng</th>
                <th className="py-3.5 px-3">Chỉ huy</th>
                <th className="py-3.5 px-3 text-right">Lực chiến</th>
                <th className="py-3.5 px-3 text-right hidden sm:table-cell">Tầng Tháp</th>
                <th className="py-3.5 px-3 text-right hidden sm:table-cell">Ải qua</th>
                <th className="py-3.5 pl-3 pr-5 text-right">SSR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1d2942]">
              {entries.map((entry, idx) => {
                const isMe = entry.playerId === playerId;
                return (
                  <tr
                    key={entry.playerId}
                    className={isMe ? 'bg-amber-500/12' : 'hover:bg-white/[0.03]'}
                  >
                    <td className="py-3.5 pl-5 pr-3 font-mono text-sm font-bold tabular-nums">
                      <span
                        className={
                          idx === 0
                            ? 'text-amber-300'
                            : idx === 1
                            ? 'text-slate-200'
                            : idx === 2
                            ? 'text-amber-600'
                            : 'text-[#9cb0ce]'
                        }
                      >
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-sm font-semibold text-[#f7f2e7]">
                      {entry.playerName}{' '}
                      {isMe && <span className="text-xs font-normal text-amber-300">(Bạn)</span>}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-sm font-bold text-amber-300 tabular-nums">
                      {entry.power.toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-sm text-[#d6e0f0] tabular-nums hidden sm:table-cell">
                      {entry.bestFloor}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-sm text-[#d6e0f0] tabular-nums hidden sm:table-cell">
                      {entry.clearedStages}/5
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right font-mono text-sm font-bold text-violet-300 tabular-nums">
                      {entry.ssrCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
