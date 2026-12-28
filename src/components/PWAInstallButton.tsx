import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const sizeClass = compact ? 'min-h-[40px] px-3.5 text-xs' : 'min-h-[46px] px-4 text-sm';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex ${sizeClass} items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 font-medium text-amber-200 hover:bg-amber-500/25 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Cài App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex ${sizeClass} items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/8 font-medium text-slate-200 hover:bg-white/14 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Cài trên iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-white/14 bg-[#151c26] p-5 shadow-2xl space-y-3 text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#f8f5ee]">
                  Cài Realm of Encounters
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Đóng"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                1. Nhấn nút <strong className="text-white">Chia sẻ</strong> trên thanh công cụ Safari.
                <br />
                2. Cuộn xuống và chọn <strong className="text-white">Thêm vào MH chính</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[40px] rounded-xl bg-rose-600 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
