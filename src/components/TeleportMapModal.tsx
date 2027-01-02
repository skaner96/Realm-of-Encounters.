import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { TeleportMapData } from '../chibi/types.ts';

function decodeFogBits(hex: string, totalCells: number): Uint8Array {
  const arr = new Uint8Array(totalCells);
  if (!hex) return arr;
  const clean = hex.trim();
  for (let hi = 0; hi < clean.length; hi++) {
    const val = parseInt(clean[hi], 16);
    if (Number.isNaN(val)) continue;
    const base = hi * 4;
    if (base < totalCells && val & 8) arr[base] = 1;
    if (base + 1 < totalCells && val & 4) arr[base + 1] = 1;
    if (base + 2 < totalCells && val & 2) arr[base + 2] = 1;
    if (base + 3 < totalCells && val & 1) arr[base + 3] = 1;
  }
  return arr;
}

export function AngelWingsIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M11 13.5C8.5 11.2 4.8 9.2 2 8.2c.6 2.7 2.2 4.6 4.4 5.7-1.4.2-2.6.1-3.6-.3.9 2.2 2.7 3.7 5.2 4.2-.8.6-1.8 1-2.9 1.1 1.6 1.2 3.8 1.5 5.9.5"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path
        d="M13 13.5c2.5-2.3 6.2-4.3 9-5.3-.6 2.7-2.2 4.6-4.4 5.7 1.4.2 2.6.1 3.6-.3-.9 2.2-2.7 3.7-5.2 4.2.8.6 1.8 1 2.9 1.1-1.6 1.2-3.8 1.5-5.9.5"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path
        d="M12 4.2l1.6 4.2-1.6 7.4-1.6-7.4L12 4.2z"
        fill="#fef08a"
      />
    </svg>
  );
}

interface TeleportMapModalProps {
  data: TeleportMapData;
  onSelectPoint: (worldX: number, worldY: number) => boolean;
  onClose: () => void;
}

export function TeleportMapModal({ data, onSelectPoint, onClose }: TeleportMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{
    wx: number;
    wy: number;
    valid: boolean;
  } | null>(null);
  const [feedback, setFeedback] = useState<string>('');

  const aspect = data.worldW / data.worldH;
  const mapW = 700;
  const mapH = Math.round(mapW / aspect);

  const fogMask = useMemo(() => {
    if (data.conquered || data.zone !== 'graveyard' || data.fogCols <= 0) return null;
    return decodeFogBits(data.fogBits, data.fogCols * data.fogRows);
  }, [data]);

  const isWorldPointRevealed = (wx: number, wy: number) => {
    if (data.conquered || data.zone !== 'graveyard' || !fogMask) return true;
    const c = Math.max(0, Math.min(data.fogCols - 1, Math.floor(wx / data.fogCellSize)));
    const r = Math.max(0, Math.min(data.fogRows - 1, Math.floor(wy / data.fogCellSize)));
    return fogMask[r * data.fogCols + c] === 1;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sx = mapW / data.worldW;
    const sy = mapH / data.worldH;

    // 1. Base terrain
    ctx.clearRect(0, 0, mapW, mapH);
    ctx.fillStyle =
      data.zone === 'citadel'
        ? '#3a322b'
        : data.zone === 'training'
          ? '#3b2817'
          : data.zone === 'farm'
            ? '#274428'
            : data.zone === 'smithy'
              ? '#1c1718'
              : data.zone === 'custom'
                ? '#212c26'
                : '#1d2722';
    ctx.fillRect(0, 0, mapW, mapH);

    if (data.zone === 'farm') {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
      ctx.fillRect(3260 * sx, 0, 620 * sx, mapH);
    } else if (data.zone === 'smithy') {
      ctx.fillStyle = 'rgba(120, 82, 54, 0.35)';
      ctx.fillRect(884 * sx, 90 * sy, 32 * sx, (data.worldH - 130) * sy);
    }

    // Subtle terrain grid lines
    ctx.strokeStyle =
      data.zone === 'citadel' || data.zone === 'training'
        ? 'rgba(255,244,214,0.06)'
        : data.zone === 'farm'
          ? 'rgba(134,239,172,0.08)'
          : data.zone === 'smithy'
            ? 'rgba(251,146,60,0.07)'
            : 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    const step =
      data.zone === 'citadel'
        ? 160
        : data.zone === 'training'
          ? 140
          : data.zone === 'farm'
            ? 420
            : data.zone === 'smithy'
              ? 180
              : data.zone === 'custom'
                ? 240
                : 280;
    for (let x = step; x < data.worldW; x += step) {
      ctx.beginPath();
      ctx.moveTo(x * sx, 0);
      ctx.lineTo(x * sx, mapH);
      ctx.stroke();
    }
    for (let y = step; y < data.worldH; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y * sy);
      ctx.lineTo(mapW, y * sy);
      ctx.stroke();
    }

    // 2. Revealed terrain highlight when Graveyard is unconquered
    if (fogMask) {
      const cw = data.fogCellSize * sx;
      const ch = data.fogCellSize * sy;
      for (let r = 0; r < data.fogRows; r++) {
        for (let c = 0; c < data.fogCols; c++) {
          if (fogMask[r * data.fogCols + c] === 1) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
            ctx.fillRect(c * cw, r * ch, cw + 0.6, ch + 0.6);
          }
        }
      }
    }

    // 3. Obstacles / Maze walls
    for (const ob of data.obstacles) {
      const ox = ob.x * sx;
      const oy = ob.y * sy;
      const rr = Math.max(2.6, ob.r * sx);
      if (fogMask && !isWorldPointRevealed(ob.x, ob.y)) continue;
      ctx.fillStyle = data.zone === 'citadel' ? '#6d5e50' : '#4b5563';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ox, oy, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 4. Fog of War dark shroud over unrevealed cells
    if (fogMask) {
      const cw = data.fogCellSize * sx;
      const ch = data.fogCellSize * sy;
      ctx.fillStyle = 'rgba(6, 9, 14, 0.88)';
      for (let r = 0; r < data.fogRows; r++) {
        for (let c = 0; c < data.fogCols; c++) {
          if (fogMask[r * data.fogCols + c] !== 1) {
            ctx.fillRect(c * cw - 0.5, r * ch - 0.5, cw + 1, ch + 1);
          }
        }
      }
    }

    // 5. Zone Gate marker
    const gx = data.gateX * sx;
    const gy = data.gateY * sy;
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(gx - 6, gy - 12, 12, 24, 3);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 10px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = data.zone === 'citadel' ? 'right' : 'left';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText(
      data.zone === 'citadel' ? 'Ra Nghĩa Trang' : 'Về Tòa Thành',
      data.zone === 'citadel' ? gx - 10 : gx + 10,
      gy + 4
    );

    // 6. Landmark / Boss markers
    for (const mk of data.markers) {
      const mx = mk.x * sx;
      const my = mk.y * sy;
      const color =
        mk.kind === 'boss'
          ? '#fb7185'
          : mk.kind === 'sub_boss'
            ? '#facc15'
            : mk.kind === 'statue'
              ? '#34d399'
              : mk.kind === 'portal'
                ? '#38bdf8'
                : '#fb923c';
      ctx.fillStyle = color;
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(mx, my, mk.kind === 'boss' || mk.kind === 'sub_boss' ? 7 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 10px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.fillText(mk.label, mx, my - 10);
    }

    // 7. Player current position marker
    const px = data.playerX * sx;
    const py = data.playerY * sy;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();

    // 8. Hover target reticle
    if (hoverInfo) {
      const hx = hoverInfo.wx * sx;
      const hy = hoverInfo.wy * sy;
      ctx.save();
      ctx.strokeStyle = hoverInfo.valid ? '#fef08a' : '#f87171';
      ctx.fillStyle = hoverInfo.valid
        ? 'rgba(254, 240, 138, 0.22)'
        : 'rgba(248, 113, 113, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx - 15, hy);
      ctx.lineTo(hx - 7, hy);
      ctx.moveTo(hx + 7, hy);
      ctx.lineTo(hx + 15, hy);
      ctx.moveTo(hx, hy - 15);
      ctx.lineTo(hx, hy - 7);
      ctx.moveTo(hx, hy + 7);
      ctx.lineTo(hx, hy + 15);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp outer border
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, mapW - 2, mapH - 2);
  }, [data, fogMask, hoverInfo, mapH, mapW]);

  const eventToWorld = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    const wx = Math.max(0, Math.min(data.worldW, nx * data.worldW));
    const wy = Math.max(0, Math.min(data.worldH, ny * data.worldH));
    return { wx, wy, valid: isWorldPointRevealed(wx, wy) };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[760px] rounded-2xl border border-amber-300/35 bg-[#121821]/96 shadow-[0_24px_70px_rgba(0,0,0,0.68)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/50 bg-amber-400/12 text-amber-200">
              <AngelWingsIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-amber-100 truncate">
                Đôi Cánh Thiên Thần — Bản Đồ Dịch Chuyển
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                {data.zone === 'citadel'
                  ? 'Tòa Thành · Chọn bất kỳ vị trí nào để dịch chuyển tức thì (Hồi chiêu 1s)'
                  : data.zone === 'training'
                    ? 'Phòng Tập Luyện · Chọn vị trí để dịch chuyển tức thì (Hồi chiêu 1s)'
                    : data.zone === 'farm'
                      ? 'Nông Trại (Farm) · Chọn vị trí trên bờ để dịch chuyển tức thì (Hồi chiêu 1s)'
                      : data.zone === 'smithy'
                        ? 'Hang Thợ Rèn · Chọn vị trí trong hang để dịch chuyển tức thì (Hồi chiêu 1s)'
                        : data.zone === 'custom'
                          ? 'Bản Đồ Tự Thiết Kế · Chọn vị trí để dịch chuyển tức thì (Hồi chiêu 1s)'
                          : data.conquered
                            ? 'Nghĩa Trang đã soi sáng toàn bộ · Chọn điểm bất kỳ để dịch chuyển (Hồi chiêu 1s)'
                            : 'Chỉ dịch chuyển được vào vùng đã soi sáng · Hồi chiêu 1s'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Đóng bản đồ dịch chuyển"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Map Canvas */}
        <div className="p-3 sm:p-4">
          <div className="relative mx-auto overflow-hidden rounded-xl border border-white/12 bg-[#080c12]">
            <canvas
              ref={canvasRef}
              width={mapW}
              height={mapH}
              onPointerMove={(e) => {
                const pt = eventToWorld(e);
                setHoverInfo(pt);
              }}
              onPointerLeave={() => setHoverInfo(null)}
              onPointerDown={(e) => {
                const pt = eventToWorld(e);
                if (!pt.valid) {
                  setFeedback('Khu vực này chưa được soi sáng — hãy phóng kiếm khí để mở đường.');
                  return;
                }
                const ok = onSelectPoint(pt.wx, pt.wy);
                if (ok) {
                  onClose();
                } else {
                  setFeedback('Không thể dịch chuyển tới vị trí này lúc này.');
                }
              }}
              className={`block w-full h-auto touch-none ${
                hoverInfo && !hoverInfo.valid ? 'cursor-not-allowed' : 'cursor-crosshair'
              }`}
            />
          </div>

          {/* Footer hint + legend */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-white ring-2 ring-amber-300" />
                Bạn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-400" />
                Cổng
              </span>
              {fogMask && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#090d14] border border-white/25" />
                  Chưa soi sáng (khóa)
                </span>
              )}
              {hoverInfo && (
                <span
                  className={
                    hoverInfo.valid
                      ? 'font-semibold text-amber-200'
                      : 'font-semibold text-rose-300'
                  }
                >
                  {hoverInfo.valid ? 'Bấm để dịch chuyển' : 'Chưa soi sáng'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              Đóng
            </button>
          </div>

          {feedback && (
            <p className="mt-2 rounded-lg border border-rose-400/30 bg-rose-950/45 px-3 py-1.5 text-xs text-rose-200">
              {feedback}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
