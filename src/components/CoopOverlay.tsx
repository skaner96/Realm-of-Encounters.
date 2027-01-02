import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Users, X } from 'lucide-react';
import type { CoopConnectionStatus } from '../chibi/coopClient.ts';
import type { OnlinePlayerSummary, WorldChatMessage } from '../chibi/types.ts';

const QUICK_CHATS = [
  'Ra Mộ săn Boss!',
  'Về Thành hồi máu',
  'Tập trung cổng',
  'Xin chờ chút!',
];

interface CoopOverlayProps {
  status: CoopConnectionStatus;
  players: OnlinePlayerSummary[];
  chat: WorldChatMessage[];
  selfUid: string;
  quotaLimited?: boolean;
  onSendChat: (text: string) => void;
}

export const CoopOverlay: React.FC<CoopOverlayProps> = ({
  status,
  players,
  chat,
  selfUid,
  quotaLimited = false,
  onSendChat,
}) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'online' | 'chat'>('online');
  const [draft, setDraft] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, tab, chat.length]);

  const handleSend = (text?: string) => {
    const clean = (text ?? draft).trim();
    if (!clean) return;
    onSendChat(clean);
    if (text === undefined) setDraft('');
  };

  return (
    <div className="relative z-30">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-slate-700/80 bg-[#121820]/90 hover:border-slate-500 text-slate-100 text-sm font-semibold whitespace-nowrap backdrop-blur-sm transition-colors"
        aria-label="Danh sách người chơi online và chat thế giới"
      >
        <Users className={`w-4 h-4 shrink-0 ${quotaLimited ? 'text-amber-400' : 'text-emerald-400'}`} />
        <span className="font-mono tabular-nums">
          {quotaLimited ? 'Offline' : players.length || (status === 'connected' ? 1 : 0)}
        </span>
        {!quotaLimited && status === 'reconnecting' && (
          <span className="text-xs text-amber-300 font-normal ml-0.5">Đang kết nối...</span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-12 w-[min(320px,calc(100vw-16px))] rounded-xl border border-slate-700/90 bg-[#121820]/95 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col max-h-[68vh]">
          {/* Header tabs */}
          <div className="flex items-center justify-between border-b border-slate-800 px-2 py-1.5 gap-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTab('online')}
                className={`flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === 'online'
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Online ({players.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('chat')}
                className={`flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === 'chat'
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Chat ({chat.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {quotaLimited ? (
            <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/25 text-xs text-amber-200">
              Đang chơi Offline (Hết hạn mức máy chủ). Tiến trình vẫn đang được lưu tạm trên thiết bị.
            </div>
          ) : status === 'reconnecting' && (
            <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/25 text-xs text-amber-300">
              Mất kết nối tạm thời, đang tự động vào lại...
            </div>
          )}

          {tab === 'online' ? (
            <div className="p-2 overflow-y-auto space-y-1.5 max-h-[320px]">
              {players.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  {quotaLimited
                    ? 'Chế độ Offline — Co-op tạm ngưng cho đến khi máy chủ mở lại hạn mức.'
                    : 'Chưa có dữ liệu người chơi online.'}
                </p>
              ) : (
                players.map((pl) => {
                  const isSelf = pl.uid === selfUid;
                  return (
                    <div
                      key={pl.uid}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border ${
                        isSelf
                          ? 'border-emerald-500/35 bg-emerald-500/10'
                          : 'border-slate-800 bg-[#1b222a]/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-sm font-semibold truncate ${
                              pl.gender === 'female' ? 'text-pink-200' : 'text-sky-200'
                            }`}
                          >
                            {pl.name}
                          </span>
                          {isSelf && (
                            <span className="text-[11px] text-emerald-300 shrink-0">(Bạn)</span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {pl.gender === 'female' ? 'Nữ' : 'Nam'} ·{' '}
                          <span className="font-mono tabular-nums">Lv.{pl.level}</span>
                        </p>
                      </div>
                      <span
                        className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                          pl.zone === 'graveyard' ? 'text-rose-300' : 'text-amber-200'
                        }`}
                      >
                        {pl.zone === 'graveyard'
                          ? 'Nghĩa Trang'
                          : pl.zone === 'training'
                            ? 'Phòng Tập'
                            : pl.zone === 'farm'
                              ? 'Farm'
                              : pl.zone === 'smithy'
                                ? 'Thợ Rèn'
                                : pl.zone === 'custom'
                                  ? 'Map Riêng'
                                  : 'Tòa Thành'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="flex flex-col flex-1 min-h-0">
              <div className="p-2.5 overflow-y-auto space-y-2 max-h-[240px] min-h-[140px]">
                {chat.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    Gửi lời chào tới bạn bè trong thế giới chung.
                  </p>
                ) : (
                  chat.map((msg) => (
                    <div key={msg.id} className="text-xs leading-relaxed">
                      <span
                        className={`font-semibold ${
                          msg.gender === 'female' ? 'text-pink-300' : 'text-sky-300'
                        }`}
                      >
                        {msg.name}
                      </span>
                      <span className="text-slate-500 mx-1">
                        [{msg.zone === 'graveyard' ? 'Mộ' : msg.zone === 'training' ? 'Tập' : msg.zone === 'farm' ? 'Farm' : msg.zone === 'smithy' ? 'Rèn' : msg.zone === 'custom' ? 'Map' : 'Thành'}]:
                      </span>
                      <span className="text-slate-100 break-words">{msg.text}</span>
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Quick preset replies */}
              <div className="px-2 pb-1.5 flex flex-wrap gap-1 border-t border-slate-800/80 pt-1.5">
                {QUICK_CHATS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSend(preset)}
                    className="px-2 py-1 rounded border border-slate-700/80 bg-[#1b222a] hover:border-slate-500 text-[11px] text-slate-200 whitespace-nowrap"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {/* Input bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="flex items-center gap-1.5 p-2 border-t border-slate-800"
              >
                <input
                  type="text"
                  maxLength={120}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Nhập tin nhắn..."
                  className="flex-1 min-w-0 h-10 rounded-lg border border-slate-700 bg-[#0d1218] px-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="min-w-[40px] min-h-[40px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center disabled:opacity-40"
                  aria-label="Gửi tin nhắn"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
