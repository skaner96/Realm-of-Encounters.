import React, { useEffect, useRef, useState } from 'react';
import { Cloud, CloudOff, Download, GitCompare, Loader2, LogIn, LogOut, RefreshCw, Save, Trash2, X } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext.tsx';
import { DEV_DISABLE_CLOUD_SAVE } from '../services/cloudSave.ts';

interface CloudAccountBarProps {
  variant: 'title' | 'hud';
  onManualSave: () => Promise<boolean>;
  onManualLoad: () => Promise<boolean>;
  onDeleteSave?: () => Promise<boolean>;
  onOpenGitHubSync?: () => void;
}

function formatSavedTime(date: Date | null): string {
  if (!date) return 'Chưa lưu';
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const CloudAccountBar: React.FC<CloudAccountBarProps> = ({
  variant,
  onManualSave,
  onManualLoad,
  onDeleteSave,
  onOpenGitHubSync,
}) => {
  const {
    authReady,
    user,
    syncStatus,
    lastSavedAt,
    cloudError,
    quotaLimited,
    signInWithGoogle,
    signOutAccount,
    clearError,
  } = useFirebase();
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmDelete(false);
      return;
    }
    const onPointerDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleSave = async () => {
    if (DEV_DISABLE_CLOUD_SAVE) {
      setNotice('Chế độ thử nghiệm: Đã tắt lưu đám mây (Dữ liệu tạm trong RAM).');
      return;
    }
    const ok = await onManualSave();
    setNotice(ok ? 'Đã lưu dữ liệu lên đám mây.' : 'Không thể lưu lúc này.');
  };

  const handleLoad = async () => {
    if (DEV_DISABLE_CLOUD_SAVE) {
      setNotice('Chế độ thử nghiệm: Đã tắt nạp đám mây.');
      return;
    }
    const ok = await onManualLoad();
    setNotice(ok ? 'Đã tải dữ liệu từ đám mây.' : 'Chưa có bản lưu trên đám mây.');
  };

  const handleDelete = async () => {
    if (!onDeleteSave) return;
    const ok = await onDeleteSave();
    setConfirmDelete(false);
    setNotice(ok ? 'Đã xóa bản lưu.' : 'Không thể xóa bản lưu lúc này.');
  };

  if (variant === 'title') {
    if (!authReady) {
      return null;
    }
    if (!user) {
      return (
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1b242d]/90 px-4 text-sm font-medium text-slate-100 hover:bg-[#24303c] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogIn className="w-4 h-4 text-sky-300 shrink-0" />
          <span>Đăng nhập Google (Tùy chọn)</span>
        </button>
      );
    }

    return (
      <div className="inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-sky-400/25 bg-[#14202b]/90 px-3 text-xs text-slate-100">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'Google'}
            className="h-7 w-7 rounded-full border border-white/15 object-cover shrink-0"
            referrerPolicy="no-referrer"
          />
        ) : (
          <Cloud className="w-4 h-4 text-sky-300 shrink-0" />
        )}
        <div className="flex flex-col text-left leading-tight min-w-0">
          <span className="max-w-[130px] truncate font-semibold text-slate-100">
            {user.displayName || 'Tài khoản Google'}
          </span>
          <span className={`text-[10px] ${DEV_DISABLE_CLOUD_SAVE ? 'text-amber-300' : quotaLimited || syncStatus === 'offline' ? 'text-amber-300' : 'text-sky-300'}`}>
            {DEV_DISABLE_CLOUD_SAVE
              ? 'Chế độ thử nghiệm (Session only)'
              : syncStatus === 'loading'
                ? 'Đang tải bản lưu...'
                : syncStatus === 'saving'
                  ? 'Đang đồng bộ...'
                  : quotaLimited || syncStatus === 'offline'
                    ? 'Đang ngoại tuyến - Không thể lưu lên đám mây'
                    : 'Đã kết nối đám mây'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void signOutAccount()}
          title="Đăng xuất"
          aria-label="Đăng xuất"
          className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-slate-100 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // In-game compact top-right utility toggle matching the Eye button
  const isBusy = syncStatus === 'saving' || syncStatus === 'loading';
  const isOfflineOrErr = syncStatus === 'offline' || syncStatus === 'error';

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          clearError();
        }}
        aria-label="Tài khoản & Lưu đám mây"
        title={user ? `Đám mây (${user.displayName || 'Google'})` : 'Đăng nhập lưu đám mây'}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border backdrop-blur-md transition-colors shrink-0 cursor-pointer overflow-hidden ${
          open
            ? 'border-sky-400/70 bg-sky-500/25 text-sky-100'
            : user
              ? 'border-sky-400/35 bg-[#121c26]/88 text-sky-200 hover:bg-[#1a2736]'
              : 'border-white/14 bg-[#121820]/88 text-slate-100 hover:bg-[#1e2733]'
        }`}
      >
        {isBusy ? (
          <Loader2 className="w-4 h-4 animate-spin text-sky-300" />
        ) : user?.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'Google'}
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : isOfflineOrErr ? (
          <CloudOff className="w-4 h-4 text-amber-300" />
        ) : (
          <Cloud className="w-4 h-4" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-64 rounded-xl border border-white/14 bg-[#121820]/96 p-3.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md z-40">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <span className="font-semibold text-[#f8f5ee]">Lưu Trữ Đám Mây</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {!user ? (
            <div className="pt-3 space-y-2.5">
              <p className="text-[11px] leading-relaxed text-slate-300">
                Đăng nhập Google để đồng bộ chỉ số, trang bị, nguyên liệu và đội quân linh hồn lên đám mây.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="flex w-full min-h-[38px] items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Đăng nhập Google</span>
              </button>
            </div>
          ) : (
            <div className="pt-3 space-y-2.5">
              <div className="flex items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Google'}
                    className="h-8 w-8 rounded-full border border-white/15 object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/20 text-sky-200 shrink-0">
                    <Cloud className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#f8f5ee]">
                    {user.displayName || 'Người chơi'}
                  </div>
                  <div className="text-[10px] text-slate-400 tabular-nums">
                    {DEV_DISABLE_CLOUD_SAVE
                      ? 'Chế độ thử nghiệm (Tắt lưu đám mây)'
                      : syncStatus === 'saving'
                        ? 'Đang lưu...'
                        : syncStatus === 'loading'
                          ? 'Đang tải...'
                          : quotaLimited
                            ? 'Đang ngoại tuyến - Không thể lưu lên đám mây'
                            : `Lưu gần nhất: ${formatSavedTime(lastSavedAt)}`}
                  </div>
                </div>
              </div>

              {DEV_DISABLE_CLOUD_SAVE ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] leading-snug text-amber-200">
                  Đang bật Chế độ Thử Nghiệm — Tiến trình chỉ lưu tạm trong phiên chơi (RAM), không gửi lên Firestore.
                </div>
              ) : quotaLimited ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] leading-snug text-amber-200">
                  Đang ngoại tuyến - Không thể lưu lên đám mây
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleSave()}
                  className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 text-[11px] font-semibold text-sky-100 hover:bg-sky-500/25 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Lưu ngay</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleLoad()}
                  className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-white/14 bg-white/5 px-2.5 text-[11px] font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải bản lưu</span>
                </button>
              </div>

              {onDeleteSave && (
                confirmDelete ? (
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete()}
                      className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg bg-rose-600 px-2 text-[11px] font-semibold text-white hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xác nhận xóa</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDelete(false)}
                      className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-white/14 bg-white/5 px-2 text-[11px] text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                    >
                      <span>Hủy</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmDelete(true)}
                    className="flex w-full min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-rose-400/25 bg-rose-500/10 px-2.5 text-[11px] text-rose-200 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa bản lưu đám mây</span>
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  void signOutAccount();
                }}
                className="flex w-full min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-transparent px-2.5 text-[11px] text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}

          {onOpenGitHubSync && (
            <div className="mt-2.5 pt-2.5 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenGitHubSync();
                }}
                className="flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 text-[11px] font-semibold text-sky-100 hover:bg-sky-500/20 hover:border-sky-300/50 whitespace-nowrap transition-colors cursor-pointer"
              >
                <GitCompare className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>Kiểm tra đồng bộ GitHub</span>
              </button>
            </div>
          )}

          <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[10px] text-slate-400">
            <a
              href="/privacy"
              target="_blank"
              rel="noreferrer"
              className="hover:text-sky-300 whitespace-nowrap"
            >
              Chính sách bảo mật
            </a>
            <a
              href="/delete-account"
              target="_blank"
              rel="noreferrer"
              className="hover:text-sky-300 whitespace-nowrap"
            >
              Xóa dữ liệu
            </a>
          </div>

          {(notice || cloudError) && (
            <p
              className={`mt-2.5 rounded-lg px-2.5 py-1.5 text-[10px] leading-snug ${
                cloudError
                  ? 'bg-rose-500/15 text-rose-200 border border-rose-400/25'
                  : 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/25'
              }`}
            >
              {cloudError || notice}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
