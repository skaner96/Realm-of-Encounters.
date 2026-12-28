import React, { useMemo, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { BOARD_SIZE } from '../game/rules.ts';
import type { CellValue, Coord, Mark } from '../game/types.ts';

const WOOD_TEXTURE_URL = '/src/assets/images/board_wood_texture_1798289662036.jpg';
const STAR_POINTS = [
  [3, 3],
  [3, 11],
  [7, 7],
  [11, 3],
  [11, 11],
] as const;

interface CaroBoardProps {
  board: CellValue[][];
  lastMove: Coord | null;
  winningLine: Coord[];
  canPlay: boolean;
  myMark: Mark | null;
  onMove: (row: number, col: number) => void;
}

export const CaroBoard: React.FC<CaroBoardProps> = ({
  board,
  lastMove,
  winningLine,
  canPlay,
  myMark,
  onMove,
}) => {
  const [hoverCell, setHoverCell] = useState<Coord | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const winSet = useMemo(() => {
    const s = new Set<string>();
    for (const pt of winningLine) {
      s.add(`${pt.row}:${pt.col}`);
    }
    return s;
  }, [winningLine]);

  const starSet = useMemo(() => {
    const s = new Set<string>();
    for (const [r, c] of STAR_POINTS) {
      s.add(`${r}:${c}`);
    }
    return s;
  }, []);

  const lineSegment = useMemo(() => {
    if (winningLine.length < 2) return null;
    const first = winningLine[0];
    const last = winningLine[winningLine.length - 1];
    const pct = (idx: number) => ((idx + 0.5) / BOARD_SIZE) * 100;
    return {
      x1: pct(first.col),
      y1: pct(first.row),
      x2: pct(last.col),
      y2: pct(last.row),
    };
  }, [winningLine]);

  return (
    <div className="w-full flex flex-col items-center gap-2">
      <div className="w-full flex items-center justify-between sm:hidden px-1">
        <span className="text-xs text-[#c7d6ce]">
          {zoomed ? 'Kéo để di chuyển bàn cờ' : 'Chạm ô để đặt quân'}
        </span>
        <button
          type="button"
          onClick={() => setZoomed((z) => !z)}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg border border-[#2d614f] bg-[#103025] text-xs font-medium text-[#f4efe4] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {zoomed ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span>{zoomed ? 'Vừa màn' : 'Phóng to'}</span>
        </button>
      </div>

      <div
        className={`w-full ${
          zoomed ? 'overflow-auto max-h-[68vh] pb-2 rounded-xl' : 'overflow-visible'
        }`}
      >
        <div
          className={`relative mx-auto rounded-xl p-2 sm:p-3.5 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)] border border-[#734a22]/80 bg-[#5b3818] ${
            zoomed ? 'w-[600px] max-w-none' : 'w-full max-w-[600px]'
          }`}
        >
          <div
            className="relative aspect-square w-full overflow-hidden rounded-md shadow-inner bg-[#e5c38c]"
            style={{
              backgroundImage: `linear-gradient(rgba(232,199,144,0.22), rgba(214,173,108,0.26)), url("${WOOD_TEXTURE_URL}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            onMouseLeave={() => setHoverCell(null)}
          >
            {/* Grid Lines SVG */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 ${BOARD_SIZE * 100} ${BOARD_SIZE * 100}`}
              aria-hidden="true"
            >
              {Array.from({ length: BOARD_SIZE }).map((_, i) => {
                const pos = i * 100 + 50;
                return (
                  <React.Fragment key={i}>
                    <line
                      x1={50}
                      y1={pos}
                      x2={BOARD_SIZE * 100 - 50}
                      y2={pos}
                      stroke="#4b2f15"
                      strokeOpacity="0.56"
                      strokeWidth={i === 0 || i === BOARD_SIZE - 1 ? 3.5 : 2.2}
                    />
                    <line
                      x1={pos}
                      y1={50}
                      x2={pos}
                      y2={BOARD_SIZE * 100 - 50}
                      stroke="#4b2f15"
                      strokeOpacity="0.56"
                      strokeWidth={i === 0 || i === BOARD_SIZE - 1 ? 3.5 : 2.2}
                    />
                  </React.Fragment>
                );
              })}
              {STAR_POINTS.map(([r, c]) => (
                <circle
                  key={`${r}-${c}`}
                  cx={c * 100 + 50}
                  cy={r * 100 + 50}
                  r={10}
                  fill="#4b2f15"
                  fillOpacity="0.72"
                />
              ))}
            </svg>

            {/* Winning Line Overlay */}
            {lineSegment && (
              <svg
                className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <line
                  x1={lineSegment.x1}
                  y1={lineSegment.y1}
                  x2={lineSegment.x2}
                  y2={lineSegment.y2}
                  stroke="#f59e0b"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  opacity="0.92"
                />
              </svg>
            )}

            {/* Interactive 15x15 cells */}
            <div
              className="relative z-10 grid h-full w-full"
              style={{
                gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
              }}
              role="grid"
              aria-label="Bàn cờ Caro 15x15"
            >
              {board.map((rowArr, row) =>
                rowArr.map((cell, col) => {
                  const key = `${row}:${col}`;
                  const isLast = lastMove?.row === row && lastMove?.col === col;
                  const isWin = winSet.has(key);
                  const isHover = hoverCell?.row === row && hoverCell?.col === col;
                  const isStar = starSet.has(key);

                  return (
                    <button
                      key={key}
                      type="button"
                      role="gridcell"
                      aria-label={`Ô hàng ${row + 1} cột ${col + 1}${cell ? ` quân ${cell}` : ''}`}
                      disabled={!canPlay || cell !== null}
                      onMouseEnter={() => {
                        if (canPlay && cell === null) setHoverCell({ row, col });
                      }}
                      onClick={() => {
                        if (canPlay && cell === null) onMove(row, col);
                      }}
                      className={`group relative flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-inset ${
                        canPlay && cell === null ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      {/* Ghost preview */}
                      {!cell && isHover && canPlay && myMark && (
                        <span
                          className={`pointer-events-none flex h-[74%] w-[74%] items-center justify-center rounded-full opacity-45 ${
                            myMark === 'X'
                              ? 'bg-[#1a1f24] border border-[#f5d07a]/60'
                              : 'bg-[#fff7e8] border-2 border-[#c83b2b]'
                          }`}
                        />
                      )}

                      {/* Subtle star hint if empty */}
                      {!cell && isStar && !isHover && (
                        <span className="pointer-events-none h-1 w-1 rounded-full bg-transparent" />
                      )}

                      {/* Placed Ceramic Stone */}
                      {cell && (
                        <span
                          className={`relative flex h-[84%] w-[84%] items-center justify-center rounded-full select-none ${
                            isWin ? 'animate-win-pulse ring-2 ring-amber-300 shadow-[0_0_14px_rgba(245,158,11,0.85)]' : ''
                          } ${isLast ? 'animate-stone-pop' : ''} ${
                            cell === 'X'
                              ? 'bg-[radial-gradient(circle_at_32%_28%,#4b525c_0%,#1c2128_52%,#0a0d10_100%)] shadow-[0_3px_6px_rgba(0,0,0,0.5)]'
                              : 'bg-[radial-gradient(circle_at_32%_26%,#fffdf7_0%,#f7e6c9_58%,#d9b17b_100%)] shadow-[0_3px_6px_rgba(55,30,8,0.38)] border border-[#b9834d]/60'
                          }`}
                        >
                          {cell === 'X' ? (
                            <svg
                              viewBox="0 0 24 24"
                              className="h-[54%] w-[54%]"
                              fill="none"
                              stroke="#f4d078"
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              aria-hidden="true"
                            >
                              <line x1="6" y1="6" x2="18" y2="18" />
                              <line x1="18" y1="6" x2="6" y2="18" />
                            </svg>
                          ) : (
                            <svg
                              viewBox="0 0 24 24"
                              className="h-[58%] w-[58%]"
                              fill="none"
                              stroke="#be2f24"
                              strokeWidth="3.2"
                              aria-hidden="true"
                            >
                              <circle cx="12" cy="12" r="6.5" />
                            </svg>
                          )}

                          {/* Last move corner dot */}
                          {isLast && (
                            <span
                              className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-[#5b3818] ${
                                cell === 'X' ? 'bg-amber-400' : 'bg-[#be2f24]'
                              }`}
                            />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
