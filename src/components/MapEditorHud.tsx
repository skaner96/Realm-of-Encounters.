import React, { useEffect, useRef, useState } from 'react';
import {
  BrickWall,
  Download,
  Eraser,
  FolderOpen,
  Hand,
  LocateFixed,
  MapPin,
  Minus,
  Paintbrush,
  Play,
  Plus,
  Skull,
  Sparkles,
  Trash2,
  Trees,
  Upload,
  Users,
} from 'lucide-react';
import {
  EDITOR_CATEGORIES,
  EDITOR_ZONE_OPTIONS,
  getCategoryDef,
  getZoneDisplayName,
} from '../chibi/mapEditor.ts';
import { loadPublicMapsIndex } from '../chibi/itemsCatalog.ts';
import type {
  EditorBrush,
  EditorCategory,
  EditorMode,
  GameZone,
  PublicMapSummary,
} from '../chibi/types.ts';
import { PortalIndexModal } from './PortalIndexModal.tsx';

interface MapEditorHudProps {
  editorMode: EditorMode;
  currentZone: GameZone;
  itemCount: number;
  brush: EditorBrush;
  touchMode: 'draw' | 'pan';
  onChangeTouchMode: (mode: 'draw' | 'pan') => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onChangeBrush: (next: EditorBrush) => void;
  onChangeMode: (mode: EditorMode) => void;
  onClearGrid: () => void;
  onExportJson: () => string;
  onImportJson: (rawText: string) => { ok: boolean; message: string };
  onLoadPublicMap?: (file: string) => Promise<{ ok: boolean; message: string }>;
  onRefreshPortals?: () => void;
  onExit: () => void;
}

function CategoryIcon({ cat, className }: { cat: EditorCategory; className?: string }) {
  switch (cat) {
    case 'tree':
      return <Trees className={className} />;
    case 'wall':
      return <BrickWall className={className} />;
    case 'npc':
      return <Users className={className} />;
    case 'monster':
      return <Skull className={className} />;
    case 'portal':
      return <Sparkles className={className} />;
  }
}

export function MapEditorHud({
  editorMode,
  currentZone,
  itemCount,
  brush,
  touchMode,
  onChangeTouchMode,
  onZoomIn,
  onZoomOut,
  onResetView,
  onChangeBrush,
  onChangeMode,
  onClearGrid,
  onExportJson,
  onImportJson,
  onLoadPublicMap,
  onRefreshPortals,
  onExit,
}: MapEditorHudProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [sampleMaps, setSampleMaps] = useState<PublicMapSummary[]>([]);
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [lastLoadedFile, setLastLoadedFile] = useState<string>('map_test.json');
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    loadPublicMapsIndex().then((list) => {
      if (alive) setSampleMaps(list);
    });
    return () => {
      alive = false;
    };
  }, []);

  const showNotice = (ok: boolean, text: string) => {
    setNotice({ ok, text });
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 3200);
  };

  const handleExport = () => {
    try {
      const jsonStr = onExportJson();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `map-${editorMode === 'blank' ? 'trong' : currentZone}-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      const kb = (blob.size / 1024).toFixed(1);
      showNotice(true, `Đã xuất file JSON (${kb} KB · ${itemCount} vật thể).`);
    } catch {
      showNotice(false, 'Không thể xuất file JSON.');
    }
  };

  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    mapName: string;
    existingMap?: PublicMapSummary;
    mapContent?: string;
  } | null>(null);

  const handleOpenPortalConfig = () => {
    const existing =
      sampleMaps.find((m) => m.file.toLowerCase() === lastLoadedFile.toLowerCase()) ||
      sampleMaps.find((m) => m.id === 'map_test') ||
      sampleMaps[0];
    const fileName = existing ? existing.file : lastLoadedFile;
    const mapName = existing ? existing.name : 'Bản Đồ Thử Nghiệm';
    setPendingImport({
      fileName,
      mapName,
      existingMap: existing,
    });
  };

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const fileName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportJson(text);
      if (res.ok) {
        setLastLoadedFile(fileName);
        let defaultName = 'Bản đồ mới';
        let parsedId = '';
        try {
          const parsed = JSON.parse(text) as { name?: unknown; id?: unknown };
          if (typeof parsed.name === 'string' && parsed.name.trim()) {
            defaultName = parsed.name.trim();
          }
          if (typeof parsed.id === 'string' && parsed.id.trim()) {
            parsedId = parsed.id.trim();
          }
        } catch {
          // ignore
        }

        const existing = sampleMaps.find(
          (m) =>
            m.file.toLowerCase() === fileName.toLowerCase() ||
            (parsedId && m.id === parsedId)
        );

        if (existing) {
          showNotice(true, 'Tệp đã tồn tại, vẫn muốn chỉnh sửa');
          setPendingImport({
            fileName,
            mapName: existing.name || defaultName,
            existingMap: existing,
            mapContent: text,
          });
        } else {
          showNotice(true, res.message);
          setPendingImport({
            fileName,
            mapName: defaultName,
            mapContent: text,
          });
        }
      } else {
        showNotice(false, res.message);
      }
    };
    reader.onerror = () => {
      showNotice(false, 'Không thể đọc file từ máy.');
    };
    reader.readAsText(file);
  };

  const activeCategoryDef =
    brush.tool !== 'erase' ? getCategoryDef(brush.tool) : null;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportChange}
      />

      {/* TOP CONTROL BAR */}
      <div className="fixed top-2.5 inset-x-2.5 sm:top-3 sm:inset-x-3 z-30 flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto flex max-w-full items-center gap-1.5 sm:gap-2 overflow-x-auto touch-pan-x rounded-xl border border-white/14 bg-[#121820]/92 px-2 py-1.5 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.52)]">
          {/* Mode Switch */}
          <div className="flex items-center rounded-lg border border-white/10 bg-[#0c1117]/80 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeMode('overlay')}
              className={`min-h-[38px] rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                editorMode === 'overlay'
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              Sửa map hiện tại
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('blank')}
              className={`min-h-[38px] rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                editorMode === 'blank'
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              Tạo map trống
            </button>
          </div>

          <span className="h-6 w-px bg-white/12 shrink-0" aria-hidden="true" />

          {/* Active zone + item count */}
          <div className="hidden md:flex items-center gap-2 px-1.5 text-xs text-slate-300 whitespace-nowrap shrink-0">
            <span className="font-semibold text-slate-100">{getZoneDisplayName(currentZone)}</span>
            <span className="font-mono tabular-nums text-emerald-300">{itemCount} vật thể</span>
          </div>

          {/* Clear Grid */}
          <button
            type="button"
            onClick={onClearGrid}
            disabled={itemCount === 0}
            title="Xóa toàn bộ vật thể tự đặt trên map này"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/12 bg-[#1a222c] px-2.5 text-xs font-medium text-slate-200 hover:bg-[#24303e] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4 text-rose-300 shrink-0" />
            <span className="hidden sm:inline">Xóa lưới</span>
          </button>

          {/* Export JSON */}
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Xuất Map (JSON)</span>
          </button>

          {/* Import JSON */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Nhập Map (JSON)</span>
          </button>

          {/* Quick Portal X,Y Config & Server Auto-Save */}
          <button
            type="button"
            onClick={handleOpenPortalConfig}
            title="Cấu hình tọa độ cổng Tòa Thành (X, Y) và tự động lưu lên máy chủ AI Studio"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/18 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/28 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-cyan-300 shrink-0" />
            <span>Cổng Tòa Thành (X,Y)</span>
          </button>

          {/* Load Sample Maps from public/maps/ */}
          {onLoadPublicMap && sampleMaps.length > 0 && (
            <button
              type="button"
              onClick={() => setSamplesOpen((v) => !v)}
              aria-expanded={samplesOpen}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                samplesOpen
                  ? 'border-indigo-400/70 bg-indigo-500/25 text-indigo-100'
                  : 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25'
              }`}
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              <span>Bản đồ mẫu</span>
            </button>
          )}

          {/* Exit / Play Test */}
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-600/85 px-3.5 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>Chơi thử</span>
          </button>
        </div>
      </div>

      {/* SAMPLE MAPS POPOVER */}
      {samplesOpen && onLoadPublicMap && sampleMaps.length > 0 && (
        <div className="fixed top-16 right-3 z-40 w-72 max-w-[90vw] rounded-xl border border-white/14 bg-[#121820]/95 p-2.5 backdrop-blur-md shadow-[0_18px_46px_rgba(0,0,0,0.62)] space-y-1.5">
          <div className="px-1 text-xs font-semibold text-slate-200">
            Chọn bản đồ có sẵn
          </div>
          {sampleMaps.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={loadingSample}
              onClick={async () => {
                setLoadingSample(true);
                const res = await onLoadPublicMap(m.file);
                setLoadingSample(false);
                setSamplesOpen(false);
                setLastLoadedFile(m.file);
                showNotice(res.ok, res.message);
              }}
              className="w-full rounded-lg border border-white/10 bg-[#1a222c]/85 px-2.5 py-2 text-left hover:border-indigo-400/55 hover:bg-indigo-950/35 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <div className="text-xs font-semibold text-slate-100 truncate">
                {m.name}
              </div>
              {m.description && (
                <div className="text-[10.5px] text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                  {m.description}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* LEFT SIDE TOOLBAR (Compact vertical rail + active sub-options) */}
      <div className="fixed left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-30 flex items-start gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-col gap-1.5 rounded-xl border border-white/14 bg-[#121820]/92 p-1.5 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.52)]">
          {/* Eraser */}
          <button
            type="button"
            onClick={() => onChangeBrush({ ...brush, tool: 'erase' })}
            title="Tẩy — Chạm hoặc kéo để xóa vật thể tại ô"
            aria-pressed={brush.tool === 'erase'}
            className={`flex min-h-[44px] min-w-[44px] sm:min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-lg border px-1.5 py-1 text-[10px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              brush.tool === 'erase'
                ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                : 'border-white/10 bg-[#1a222c]/80 text-slate-300 hover:bg-[#24303e] hover:text-white'
            }`}
          >
            <Eraser className="w-4 h-4 shrink-0" />
            <span>Tẩy</span>
          </button>

          <div className="h-px w-full bg-white/10" aria-hidden="true" />

          {/* 5 Object Categories */}
          {EDITOR_CATEGORIES.map((cat) => {
            const active = brush.tool === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  onChangeBrush({
                    ...brush,
                    tool: cat.id,
                    variant:
                      brush.tool === cat.id
                        ? brush.variant
                        : cat.variants[0].key,
                  })
                }
                title={cat.label}
                aria-pressed={active}
                className={`flex min-h-[44px] min-w-[44px] sm:min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-lg border px-1.5 py-1 text-[10px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-emerald-400/80 bg-emerald-500/20 text-white'
                    : 'border-white/10 bg-[#1a222c]/70 text-slate-300 hover:bg-[#24303e] hover:text-white'
                }`}
                style={active ? { borderColor: cat.accent } : undefined}
              >
                <CategoryIcon
                  cat={cat.id}
                  className="w-4 h-4 shrink-0"
                />
                <span className="max-w-[52px] truncate">
                  {cat.id === 'portal'
                    ? 'Cổng'
                    : cat.id === 'wall'
                      ? 'Đá'
                      : cat.id === 'tree'
                        ? 'Cây'
                        : cat.id === 'monster'
                          ? 'Quái'
                          : 'NPC'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sub-picker for variants or Portal target zone */}
        {activeCategoryDef && (
          <div className="pointer-events-auto flex flex-col gap-1.5 rounded-xl border border-white/14 bg-[#121820]/92 p-2 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.5)] max-w-[152px]">
            <div className="px-1 text-[11px] font-semibold text-slate-200 whitespace-nowrap">
              {activeCategoryDef.id === 'portal' ? 'Đích dịch chuyển' : activeCategoryDef.label}
            </div>

            {activeCategoryDef.id === 'portal' ? (
              <div className="flex flex-col gap-1">
                {EDITOR_ZONE_OPTIONS.map((opt) => {
                  const selected = brush.portalTarget === opt.zone;
                  return (
                    <button
                      key={opt.zone}
                      type="button"
                      onClick={() =>
                        onChangeBrush({
                          ...brush,
                          tool: 'portal',
                          variant: 'portal',
                          portalTarget: opt.zone,
                        })
                      }
                      className={`flex min-h-[38px] items-center justify-between rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        selected
                          ? 'border-cyan-400/80 bg-cyan-500/20 text-cyan-100'
                          : 'border-white/10 bg-[#1a222c]/70 text-slate-300 hover:bg-[#24303e] hover:text-white'
                      }`}
                    >
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {activeCategoryDef.variants.map((v) => {
                  const selected = brush.variant === v.key;
                  return (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() =>
                        onChangeBrush({
                          ...brush,
                          tool: activeCategoryDef.id,
                          variant: v.key,
                        })
                      }
                      className={`flex min-h-[38px] items-center gap-2 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-400/80 bg-emerald-500/20 text-white'
                          : 'border-white/10 bg-[#1a222c]/70 text-slate-300 hover:bg-[#24303e] hover:text-white'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: v.color }}
                        aria-hidden="true"
                      />
                      <span>{v.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* EXPORT / IMPORT FEEDBACK NOTICE */}
      {notice && (
        <div
          className={`pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-40 rounded-lg border px-3.5 py-2 text-xs font-semibold backdrop-blur-md shadow-xl whitespace-nowrap ${
            notice.ok
              ? 'border-emerald-400/50 bg-[#0f1d18]/94 text-emerald-200'
              : 'border-rose-400/50 bg-[#221216]/94 text-rose-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* BOTTOM-RIGHT FALLBACK PAN/DRAW & ZOOM CONTROLS */}
      <div className="fixed bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 z-30 flex items-center gap-1 rounded-xl border border-white/14 bg-[#121820]/92 p-1.5 backdrop-blur-md shadow-[0_14px_38px_rgba(0,0,0,0.52)]">
        <button
          type="button"
          onClick={() => onChangeTouchMode(touchMode === 'pan' ? 'draw' : 'pan')}
          aria-pressed={touchMode === 'pan'}
          title={
            touchMode === 'pan'
              ? 'Đang ở chế độ Kéo Map (1 ngón) — Bấm để chuyển sang Vẽ (Cọ)'
              : 'Đang ở chế độ Vẽ (Cọ) — Bấm để chuyển sang Kéo Map (1 ngón)'
          }
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            touchMode === 'pan'
              ? 'border-amber-400/75 bg-amber-500/22 text-amber-100 hover:bg-amber-500/30'
              : 'border-emerald-400/65 bg-emerald-500/18 text-emerald-100 hover:bg-emerald-500/26'
          }`}
        >
          {touchMode === 'pan' ? (
            <>
              <Hand className="w-4 h-4 shrink-0" />
              <span>Kéo map</span>
            </>
          ) : (
            <>
              <Paintbrush className="w-4 h-4 shrink-0" />
              <span>Vẽ (Cọ)</span>
            </>
          )}
        </button>

        <span className="h-6 w-px bg-white/12 mx-0.5 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Phóng to"
          title="Phóng to (+)"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/12 bg-[#1a222c]/90 text-slate-100 hover:bg-[#24303e] active:scale-95 cursor-pointer transition-transform"
        >
          <Plus className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Thu nhỏ"
          title="Thu nhỏ (-)"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/12 bg-[#1a222c]/90 text-slate-100 hover:bg-[#24303e] active:scale-95 cursor-pointer transition-transform"
        >
          <Minus className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onResetView}
          aria-label="Về giữa"
          title="Về giữa (Reset view)"
          className="inline-flex min-h-[44px] min-w-[44px] sm:px-2.5 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#1a222c]/90 text-xs font-semibold text-slate-100 hover:bg-[#24303e] active:scale-95 whitespace-nowrap cursor-pointer transition-transform"
        >
          <LocateFixed className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Về giữa</span>
        </button>
      </div>

      {/* BOTTOM CONTROL HINT (Desktop / Tablet) */}
      <div className="pointer-events-none hidden md:block fixed bottom-3 left-3 z-30 rounded-lg border border-white/12 bg-[#121820]/88 px-3 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-md whitespace-nowrap">
        {touchMode === 'pan'
          ? '1 ngón / Chuột trái: Kéo bản đồ · 2 ngón: Kéo & Thu phóng'
          : `1 ngón chạm/kéo: ${brush.tool === 'erase' ? 'Tẩy vật thể' : 'Đặt vật thể'} · 2 ngón: Di chuyển & Thu phóng`}
      </div>

      {pendingImport && (
        <PortalIndexModal
          mapFileName={pendingImport.fileName}
          defaultMapName={pendingImport.mapName}
          existingMap={pendingImport.existingMap}
          mapContent={pendingImport.mapContent}
          onClose={() => setPendingImport(null)}
          onSuccess={async () => {
            setPendingImport(null);
            const list = await loadPublicMapsIndex(true);
            setSampleMaps(list);
            onRefreshPortals?.();
            showNotice(true, 'Đã lưu cổng lên máy chủ AI Studio & làm mới Tòa Thành!');
          }}
        />
      )}
    </>
  );
}
