import React from 'react';
import { Trophy } from 'lucide-react';
import type { LeaderboardEntry } from '../game/types.ts';

const TROPHY_URL = '/src/assets/images/trophy_crest_1798289662205.jpg';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  currentPlayerId: string;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  entries,
  currentPlayerId,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 border-b border-[#245242] pb-6">
        <img
          src={TROPHY_URL}
          alt="Huy hiệu bảng xếp hạng Elo"
          referrerPolicy="no-referrer"
          className="h-20 w-20 rounded-full object-cover border border-amber-400/40 shadow-lg shrink-0"
        />
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#f7f2e7] tracking-tight">
            Bảng xếp hạng Elo
          </h1>
          <p className="text-sm text-[#c7d6ce]">
            Điểm Elo được máy chủ tính tự động sau mỗi trận đấu trực tuyến (hệ số K=32, khởi đầu 1000).
          </p>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-[#224e3e] bg-[#0e2d23]/80 p-10 text-center space-y-3">
          <Trophy className="w-10 h-10 mx-auto text-amber-400/80" />
          <p className="text-base font-semibold text-[#f4efe4]">
            Chưa có kỳ thủ nào trên bảng xếp hạng
          </p>
          <p className="text-sm text-[#b7c9be]">
            Hãy vào Sảnh chơi, tìm trận nhanh hoặc mời bạn bè qua mã phòng để ghi tên lên vị trí dẫn đầu.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#224e3e] bg-[#0e2d23]/85">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#204c3d] text-xs font-semibold text-[#9cb5a7]">
                <th className="py-3.5 pl-5 pr-3 w-16">Hạng</th>
                <th className="py-3.5 px-3">Kỳ thủ</th>
                <th className="py-3.5 px-3 text-right">Elo</th>
                <th className="py-3.5 px-3 text-right hidden sm:table-cell">Thắng / Thua / Hòa</th>
                <th className="py-3.5 pl-3 pr-5 text-right hidden md:table-cell">Tỉ lệ thắng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a3f32]">
              {entries.map((entry, idx) => {
                const total = entry.wins + entry.losses + entry.draws;
                const winRate = total > 0 ? Math.round((entry.wins / total) * 100) : 0;
                const isMe = entry.id === currentPlayerId;
                return (
                  <tr
                    key={entry.id}
                    className={`transition-colors ${
                      isMe ? 'bg-amber-500/12' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-3.5 pl-5 pr-3 font-mono text-sm tabular-nums font-semibold">
                      <span
                        className={
                          idx === 0
                            ? 'text-amber-300'
                            : idx === 1
                            ? 'text-[#dce3e8]'
                            : idx === 2
                            ? 'text-amber-600'
                            : 'text-[#9cb5a7]'
                        }
                      >
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-inner"
                          style={{ backgroundColor: entry.avatarColor }}
                        >
                          {entry.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#f4efe4] truncate">
                            <span className="truncate">{entry.name}</span>
                            {isMe && <span className="text-xs font-normal text-amber-300">(Bạn)</span>}
                          </div>
                          <div className="text-xs text-[#9eb4a8] sm:hidden tabular-nums">
                            {entry.wins}T · {entry.losses}B · {entry.draws}H
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-base font-bold tabular-nums text-amber-300">
                      {entry.elo}
                    </td>
                    <td className="py-3.5 px-3 text-right text-sm tabular-nums text-[#cfe0d6] hidden sm:table-cell">
                      {entry.wins} / {entry.losses} / {entry.draws}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right font-mono text-sm tabular-nums text-[#cfe0d6] hidden md:table-cell">
                      {winRate}%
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
