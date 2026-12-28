import type { CellValue, Coord, Mark, RuleMode } from './types.ts';

export const BOARD_SIZE = 15;
export const WIN_COUNT = 5;

const DIRECTIONS: readonly [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function createEmptyBoard(): CellValue[][] {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

export function isInside(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function checkWinFromMove(
  board: CellValue[][],
  row: number,
  col: number,
  ruleMode: RuleMode
): { won: boolean; line: Coord[] } {
  const mark = board[row]?.[col];
  if (!mark) return { won: false, line: [] };
  const opponent: Mark = mark === 'X' ? 'O' : 'X';

  for (const [dr, dc] of DIRECTIONS) {
    const line: Coord[] = [{ row, col }];

    // Extend forward
    let r = row + dr;
    let c = col + dc;
    while (isInside(r, c) && board[r][c] === mark) {
      line.push({ row: r, col: c });
      r += dr;
      c += dc;
    }
    const endForwardBlocked = !isInside(r, c) || board[r][c] === opponent;

    // Extend backward
    r = row - dr;
    c = col - dc;
    while (isInside(r, c) && board[r][c] === mark) {
      line.unshift({ row: r, col: c });
      r -= dr;
      c -= dc;
    }
    const endBackwardBlocked = !isInside(r, c) || board[r][c] === opponent;

    if (line.length >= WIN_COUNT) {
      if (ruleMode === 'vietnamese') {
        // Luật Việt Nam: đúng 5 quân (hoặc >=5) nhưng không bị chặn cả 2 đầu bởi quân đối thủ
        const fwdOpp =
          isInside(line[line.length - 1].row + dr, line[line.length - 1].col + dc) &&
          board[line[line.length - 1].row + dr][line[line.length - 1].col + dc] === opponent;
        const bwdOpp =
          isInside(line[0].row - dr, line[0].col - dc) &&
          board[line[0].row - dr][line[0].col - dc] === opponent;
        if (fwdOpp && bwdOpp) {
          continue;
        }
        // Standard Vietnamese Caro also counts exact >=5 when not blocked by two opponent stones
        void endForwardBlocked;
        void endBackwardBlocked;
      }
      return { won: true, line };
    }
  }

  return { won: false, line: [] };
}

export function isBoardFull(board: CellValue[][]): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === null) return false;
    }
  }
  return true;
}

export function calculateEloDelta(
  playerElo: number,
  opponentElo: number,
  score: 1 | 0.5 | 0
): number {
  const k = 32;
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  return Math.round(k * (score - expected));
}
