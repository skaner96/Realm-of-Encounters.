import React, { useState } from 'react';
import { Check, Copy, Loader2, MapPin, Save, X } from 'lucide-react';
import type { PublicMapSummary } from '../chibi/types.ts';

interface PortalIndexModalProps {
  mapFileName: string;
  defaultMapName: string;
  existingMap?: PublicMapSummary;
  mapContent?: string;
  onClose: () => void;
  onSuccess: (portalX: number, portalY: number) => void;
}

export function PortalIndexModal({
  mapFileName,
  defaultMapName,
  existingMap,
  mapContent,
  onClose,
  onSuccess,
}: PortalIndexModalProps) {
  const [mapId, setMapId] = useState(
    existingMap?.id ||
    mapFileName
      .replace(/\.json$/i, '')
      .toLowerCase()
      .replace(/[\s-]+/g, '_')
  );
  const [mapName, setMapName] = useState(
    existingMap?.name || defaultMapName || 'Bản đồ mới'
  );
  const [portalX, setPortalX] = useState(
    existingMap?.portalX !== undefined ? String(existingMap.portalX) : '10'
  );
  const [portalY, setPortalY] = useState(
    existingMap?.portalY !== undefined ? String(existingMap.portalY) : '11'
  );
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const cleanFile = mapFileName.toLowerCase().endsWith('.json') ? mapFileName : `${mapFileName}.json`;
  const xNum = parseInt(portalX, 10);
  const yNum = parseInt(portalY, 10);
  const validX = Number.isFinite(xNum) && xNum >= 0 && xNum <= 30;
  const validY = Number.isFinite(yNum) && yNum >= 0 && yNum <= 20;

  const jsonSnippet = JSON.stringify(
    {
      id: mapId.trim() || 'map_moi',
      name: mapName.trim() || 'Bản đồ mới',
      file: cleanFile,
      portalX: validX ? xNum : 10,
      portalY: validY ? yNum : 11,
      description: existingMap?.description || 'Bản đồ tùy chỉnh từ Map Editor.',
    },
    null,
    2
  );

  const handleSaveToServer = async () => {
    if (!validX || !validY) return;
    setSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch('/api/maps/update-portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: mapId.trim() || 'map_moi',
          name: mapName.trim() || 'Bản đồ mới',
          file: cleanFile,
          portalX: xNum,
          portalY: yNum,
          description: existingMap?.description || 'Bản đồ tùy chỉnh từ Map Editor.',
          mapContent: mapContent || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Lỗi khi lưu lên máy chủ');
      }
      setSaveStatus({
        ok: true,
        msg: data.message || `Đã tự động lưu cổng (${xNum}, ${yNum}) lên máy chủ AI Studio!`,
      });
      setTimeout(() => {
        onSuccess(xNum, yNum);
      }, 700);
    } catch (err: unknown) {
      setSaveStatus({
        ok: false,
        msg: err instanceof Error ? err.message : 'Không thể kết nối máy chủ để lưu',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(jsonSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
    if (validX && validY) {
      onSuccess(xNum, yNum);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md rounded-2xl border border-white/18 bg-[#121820] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.85)] text-slate-100 space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">Cấu hình Cổng Tòa Thành</h3>
              <p className="text-xs text-slate-400">File: <span className="text-cyan-300 font-mono">{cleanFile}</span></p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {existingMap && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
            <span className="shrink-0 font-bold">⚠️</span>
            <span>Tệp đã tồn tại, vẫn muốn chỉnh sửa. Tọa độ cũ đã được điền sẵn để cập nhật thay vì tạo mới.</span>
          </div>
        )}

        {saveStatus && (
          <div
            className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
              saveStatus.ok
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
            }`}
          >
            <span className="shrink-0 font-bold">{saveStatus.ok ? '✓' : '✗'}</span>
            <span>{saveStatus.msg}</span>
          </div>
        )}

        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-300 mb-1">Mã định danh (id)</label>
              <input
                type="text"
                value={mapId}
                onChange={(e) => setMapId(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#1a222c] px-3 py-2 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-300 mb-1">Tên bản đồ hiển thị</label>
              <input
                type="text"
                value={mapName}
                onChange={(e) => setMapName(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#1a222c] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-300 mb-1">Tọa độ X trên lưới (portalX)</label>
              <input
                type="number"
                min="0"
                max="30"
                value={portalX}
                onChange={(e) => setPortalX(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#1a222c] px-3 py-2 text-xs font-mono text-cyan-200 font-bold focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-300 mb-1">Tọa độ Y trên lưới (portalY)</label>
              <input
                type="number"
                min="0"
                max="20"
                value={portalY}
                onChange={(e) => setPortalY(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#1a222c] px-3 py-2 text-xs font-mono text-cyan-200 font-bold focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Đoạn mã cấu hình trong <code className="text-amber-300 font-mono">public/maps/index.json</code>:</span>
              {copied && <span className="text-emerald-400 font-semibold flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Đã copy!</span>}
            </div>
            <pre className="w-full rounded-xl border border-white/12 bg-[#0a0f14] p-3 font-mono text-[11px] text-emerald-300 overflow-x-auto leading-relaxed select-all">
              {jsonSnippet}
            </pre>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handleCopyCode}
            title="Copy đoạn mã JSON để dán thủ công nếu cần"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/15 transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 shrink-0" />
            <span>Copy mã</span>
          </button>
          <button
            type="button"
            onClick={handleSaveToServer}
            disabled={saving || !validX || !validY}
            title="Lưu tự động trực tiếp vào file trên máy chủ AI Studio"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed shadow-[0_4px_16px_rgba(16,185,129,0.35)]"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
            ) : (
              <Save className="w-4 h-4 shrink-0" />
            )}
            <span>{saving ? 'Đang lưu lên máy chủ...' : 'Lưu lên máy chủ AI Studio'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
