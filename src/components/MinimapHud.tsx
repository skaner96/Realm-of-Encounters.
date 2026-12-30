import React, { useEffect, useRef, useState } from 'react';
import type { ChibiGameEngine } from '../chibi/engine.ts';

interface MinimapHudProps {
  engineRef: React.RefObject<ChibiGameEngine | null>;
  showMinimap: boolean;
  angelSwordEquipped: boolean;
  onOpenTeleport: () => void;
}

export function MinimapHud({
  engineRef,
  showMinimap,
  angelSwordEquipped,
  onOpenTeleport,
}: MinimapHudProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fps, setFps] = useState(60);
  const [pingMs, setPingMs] = useState<number | null>(null);

  // Redraw square minimap canvas at a light ~12 FPS without triggering React renders
  useEffect(() => {
    if (!showMinimap) return;
    const draw = () => {
      const eng = engineRef.current;
      const cv = canvasRef.current;
      if (eng && cv) {
        eng.renderMinimapToCanvas(cv);
      }
    };
    draw();
    const id = window.setInterval(draw, 85);
    return () => window.clearInterval(id);
  }, [engineRef, showMinimap]);

  // Sample smoothed FPS & real Firestore RTT ping gently every 450ms
  useEffect(() => {
    const sample = () => {
      const eng = engineRef.current;
      if (!eng) return;
      setFps(eng.getFps());
      setPingMs(eng.getNetworkPingMs());
    };
    sample();
    const id = window.setInterval(sample, 450);
    return () => window.clearInterval(id);
  }, [engineRef]);

  const fpsLow = fps < 30;
  const pingHigh = pingMs !== null && pingMs >= 200;
  const hasLag = fpsLow || pingHigh;

  const statusTextColor = hasLag ? 'text-rose-400' : 'text-emerald-400';

  return (
    <div className="flex flex-col items-end gap-1">
      {showMinimap && (
        <button
          type="button"
          onClick={angelSwordEquipped ? onOpenTeleport : undefined}
          disabled={!angelSwordEquipped}
          aria-label={
            angelSwordEquipped
              ? 'Bản đồ nhỏ — bấm để mở Dịch chuyển'
              : 'Bản đồ nhỏ khu vực'
          }
          title={
            angelSwordEquipped
              ? 'Bấm để mở Dịch chuyển (Thánh Kiếm Thiên Thần)'
              : 'Bản đồ nhỏ khu vực'
          }
          className={`relative h-[104px] w-[104px] sm:h-[128px] sm:w-[128px] overflow-hidden rounded-lg bg-[#05070c]/95 shadow-lg transition-colors ${
            angelSwordEquipped
              ? 'border border-sky-300/75 hover:border-amber-200 cursor-pointer'
              : 'border border-white/16 cursor-default'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={160}
            height={160}
            className="block h-full w-full"
          />
          {angelSwordEquipped && (
            <span className="pointer-events-none absolute bottom-1 right-1.5 text-[9px] font-semibold tracking-wide text-amber-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              Dịch chuyển
            </span>
          )}
        </button>
      )}

      {/* Compact single-line FPS & real Firestore Ping readout */}
      <div
        className="pointer-events-none flex items-center gap-1.5 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
        aria-live="off"
      >
        <span className={fpsLow ? 'text-rose-400' : 'text-emerald-400'}>
          {fps} FPS
        </span>
        <span className="text-white/30" aria-hidden="true">
          ·
        </span>
        {pingMs === null ? (
          <span className={fpsLow ? 'text-rose-300/90' : 'text-slate-300/90'}>
            Offline
          </span>
        ) : (
          <span className={statusTextColor}>
            {pingMs} ms{pingHigh ? ' · Chậm' : ''}
          </span>
        )}
        {fpsLow && (
          <>
            <span className="text-white/30" aria-hidden="true">
              ·
            </span>
            <span className="text-rose-400">Lag</span>
          </>
        )}
      </div>
    </div>
  );
}
