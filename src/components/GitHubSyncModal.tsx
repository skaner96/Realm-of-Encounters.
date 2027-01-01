import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, GitCompare, Loader2, RefreshCw, X } from 'lucide-react';
import {
  applyGitHubMapsSync,
  runGitHubMapSyncCheck,
  type GitHubMapDiffReport,
} from '../chibi/githubMapSync.ts';

interface GitHubSyncModalProps {
  open: boolean;
  onClose: () => void;
  onSynced?: () => Promise<void> | void;
}

function formatCoord(x: number | null, y: number | null): string {
  if (x === null || y === null) return 'Chưa đặt';
  return `(${x}, ${y})`;
}

export const GitHubSyncModal: React.FC<GitHubSyncModalProps> = ({
  open,
  onClose,
  onSynced,
}) => {
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<GitHubMapDiffReport | null>(null);
  const [syncDoneNotice, setSyncDoneNotice] = useState<string | null>(null);

  const runCheck = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSyncDoneNotice(null);
    try {
      const next = await runGitHubMapSyncCheck();
      setReport(next);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải dữ liệu từ GitHub. Vui lòng kiểm tra kết nối mạng.'
      );
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void runCheck();
  }, [open, runCheck]);

  const handleSyncFromGitHub = async () => {
    if (syncing) return;
    setSyncing(true);
    setError(null);
    try {
      const updatedReport = await applyGitHubMapsSync(report?.githubMaps);
      if (onSynced) {
        await onSynced();
      }
      setReport(updatedReport);
      setSyncDoneNotice('Đã xóa cache bản đồ cũ và cập nhật cổng dịch chuyển theo GitHub.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể đồng bộ bản đồ từ GitHub lúc này.'
      );
    } finally {
      setSyncing(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-3 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#171e27] shadow-2xl">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/10 bg-[#121820] px-4 py-3">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/35 bg-sky-500/15 text-sky-300">
              <GitCompare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#f8f5ee] leading-tight truncate">
                Kiểm tra đồng bộ GitHub
              </h2>
              <p className="text-[11px] font-mono text-slate-400 truncate">
                skaner96/Realm-of-Encounters · main
              </p>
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

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-sm">
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2.5 text-slate-300">
              <Loader2 className="w-6 h-6 animate-spin text-sky-300" />
              <p className="text-xs">Đang tải public/maps/index.json từ GitHub...</p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/35 p-3.5 space-y-1.5 text-rose-200">
              <div className="flex items-center gap-2 font-semibold text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Kiểm tra thất bại</span>
              </div>
              <p className="text-xs leading-relaxed">{error}</p>
            </div>
          ) : report ? (
            <>
              {/* Summary Status */}
              {report.synced ? (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/35 p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-bold text-emerald-200 text-sm">
                      Đã đồng bộ 100%
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5 font-mono tabular-nums">
                      {report.matchedCount}/{report.totalGitHub} bản đồ khớp tên file & tọa độ cổng · {report.checkedAt}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3.5 flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-bold text-amber-200 text-sm">
                      Phát hiện sai lệch dữ liệu bản đồ
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5 font-mono tabular-nums">
                      Game: {report.totalLocal} map · GitHub: {report.totalGitHub} map · Khớp: {report.matchedCount}
                    </p>
                  </div>
                </div>
              )}

              {syncDoneNotice && (
                <p className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3 py-2 text-xs text-emerald-200">
                  {syncDoneNotice}
                </p>
              )}

              {/* Portal Mismatches */}
              {report.portalMismatches.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold text-amber-200 border-b border-white/10 pb-1">
                    Lệch tọa độ cổng ({report.portalMismatches.length})
                  </h3>
                  <div className="space-y-1.5">
                    {report.portalMismatches.map((item) => (
                      <div
                        key={`portal-${item.id}`}
                        className="rounded-lg border border-white/10 bg-[#121820] px-3 py-2 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{item.name}</div>
                          <div className="font-mono text-[11px] text-slate-400 truncate">
                            {item.file}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0 text-[11px]">
                          <div className="text-rose-300">
                            Hiện tại: {formatCoord(item.localX, item.localY)}
                          </div>
                          <div className="text-emerald-300">
                            GitHub: {formatCoord(item.githubX, item.githubY)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Filename Mismatches */}
              {report.fileMismatches.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold text-amber-200 border-b border-white/10 pb-1">
                    Lệch tên tệp .json ({report.fileMismatches.length})
                  </h3>
                  <div className="space-y-1.5">
                    {report.fileMismatches.map((item) => (
                      <div
                        key={`file-${item.id}`}
                        className="rounded-lg border border-white/10 bg-[#121820] px-3 py-2 text-xs space-y-0.5"
                      >
                        <div className="font-semibold text-white">{item.name}</div>
                        <div className="font-mono text-[11px] text-rose-300">
                          Hiện tại: {item.localFile}
                        </div>
                        <div className="font-mono text-[11px] text-emerald-300">
                          GitHub: {item.githubFile}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Only Local */}
              {report.onlyLocal.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold text-rose-200 border-b border-white/10 pb-1">
                    Chưa đẩy lên GitHub ({report.onlyLocal.length})
                  </h3>
                  <div className="space-y-1.5">
                    {report.onlyLocal.map((m) => (
                      <div
                        key={`loc-${m.id}`}
                        className="rounded-lg border border-white/10 bg-[#121820] px-3 py-2 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{m.name}</div>
                          <div className="font-mono text-[11px] text-slate-400 truncate">
                            {m.file}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-rose-300 shrink-0">
                          Chỉ có cục bộ
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Only GitHub */}
              {report.onlyGitHub.length > 0 && (
                <section className="space-y-1.5">
                  <h3 className="text-xs font-bold text-sky-200 border-b border-white/10 pb-1">
                    Mới có trên GitHub ({report.onlyGitHub.length})
                  </h3>
                  <div className="space-y-1.5">
                    {report.onlyGitHub.map((m) => (
                      <div
                        key={`gh-${m.id}`}
                        className="rounded-lg border border-white/10 bg-[#121820] px-3 py-2 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{m.name}</div>
                          <div className="font-mono text-[11px] text-slate-400 truncate">
                            {m.file}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-sky-300 shrink-0">
                          Chưa nạp về
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#121820] px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-white/14 bg-white/5 px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={loading || syncing}
              onClick={() => void runCheck()}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Kiểm tra lại</span>
            </button>
          </div>

          <button
            type="button"
            disabled={loading || syncing || !report}
            onClick={() => void handleSyncFromGitHub()}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-500 disabled:opacity-45 cursor-pointer whitespace-nowrap transition-colors"
          >
            {syncing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <GitCompare className="w-3.5 h-3.5" />
            )}
            <span>Đồng bộ theo GitHub</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default GitHubSyncModal;
