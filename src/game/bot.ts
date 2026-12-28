import { BOARD_SIZE, checkWinFromMove, isInside } from './rules.ts';
import type { BotDifficulty, CellValue, Coord, Mark, RuleMode } from './types.ts';

const DIRECTIONS: readonly [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

function evaluatePattern(count: number, openEnds: number, isSelf: boolean): number {
  if (count >= 5) return isSelf ? 1_000_000 : 900_000;
  if (count === 4) {
    if (openEnds === 2) return isSelf ? 120_000 : 100_000;
    if (openEnds === 1) return isSelf ? 12_000 : 9_500;
  }
  if (count === 3) {
    if (openEnds === 2) return isSelf ? 9_000 : 8_000;
    if (openEnds === 1) return isSelf ? 750 : 600;
  }
  if (count === 2) {
    if (openEnds === 2) return isSelf ? 320 : 260;
    if (openEnds === 1) return isSelf ? 40 : 30;
  }
  if (count === 1 && openEnds === 2) {
    return isSelf ? 12 : 8;
  }
  return 0;
}

function scoreCellForMark(board: CellValue[][], row: number, col: number, mark: Mark, isSelf: boolean): number {
  let total = 0;
  for (const [dr, dc] of DIRECTIONS) {
    let count = 1;
    let openEnds = 0;

    let r = row + dr;
    let c = col + dc;
    while (isInside(r, c) && board[r][c] === mark) {
      count++;
      r += dr;
      c += dc;
    }
    if (isInside(r, c) && board[r][c] === null) openEnds++;

    r = row - dr;
    c = col - dc;
    while (isInside(r, c) && board[r][c] === mark) {
      count++;
      r -= dr;
      c -= dc;
    }
    if (isInside(r, c) && board[r][c] === null) openEnds++;

    total += evaluatePattern(count, openEnds, isSelf);
  }
  return total;
}

function getCandidateCells(board: CellValue[][]): Coord[] {
  const candidates: Coord[] = [];
  let hasAny = false;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) {
        hasAny = true;
        break;
      }
    }
    if (hasAny) break;
  }

  if (!hasAny) {
    const center = Math.floor(BOARD_SIZE / 2);
    return [{ row: center, col: center }];
  }

  const visited = new Uint8Array(BOARD_SIZE * BOARD_SIZE);
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === null) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (isInside(nr, nc) && board[nr][nc] === null) {
            const idx = nr * BOARD_SIZE + nc;
            if (!visited[idx]) {
              visited[idx] = 1;
              candidates.push({ row: nr, col: nc });
            }
          }
        }
      }
    }
  }
  return candidates;
}

export function chooseBotMove(
  board: CellValue[][],
  botMark: Mark,
  difficulty: BotDifficulty,
  ruleMode: RuleMode
): Coord | null {
  const candidates = getCandidateCells(board);
  if (candidates.length === 0) return null;

  const humanMark: Mark = botMark === 'X' ? 'O' : 'X';
  const center = (BOARD_SIZE - 1) / 2;

  // Immediate win check
  for (const cell of candidates) {
    board[cell.row][cell.col] = botMark;
    const win = checkWinFromMove(board, cell.row, cell.col, ruleMode).won;
    board[cell.row][cell.col] = null;
    if (win) return cell;
  }

  // Immediate block check
  for (const cell of candidates) {
    board[cell.row][cell.col] = humanMark;
    const threat = checkWinFromMove(board, cell.row, cell.col, ruleMode).won;
    board[cell.row][cell.col] = null;
    if (threat && (difficulty !== 'easy' || Math.random() < 0.72)) {
      return cell;
    }
  }

  const scored = candidates.map((cell) => {
    const attack = scoreCellForMark(board, cell.row, cell.col, botMark, true);
    const defense = scoreCellForMark(board, cell.row, cell.col, humanMark, false);
    const centerBonus = Math.max(0, 12 - (Math.abs(cell.row - center) + Math.abs(cell.col - center)));
    const attackWeight = difficulty === 'hard' ? 1.15 : difficulty === 'medium' ? 1.0 : 0.9;
    const defenseWeight = difficulty === 'hard' ? 1.08 : difficulty === 'medium' ? 0.92 : 0.65;
    const noise = difficulty === 'easy' ? Math.random() * 480 : difficulty === 'medium' ? Math.random() * 80 : Math.random() * 6;
    return {
      cell,
      score: attack * attackWeight + defense * defenseWeight + centerBonus + noise,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  if (difficulty === 'easy' && scored.length > 3) {
    const pick = Math.floor(Math.random() * Math.min(4, scored.length));
    return scored[pick].cell;
  }

  if (difficulty === 'medium') {
    return scored[0].cell;
  }

  // Hard difficulty: 1-ply lookahead among top 6 candidates to avoid opponent counter-win
  const top = scored.slice(0, Math.min(6, scored.length));
  let best = top[0];
  let bestAdjusted = -Infinity;

  for (const item of top) {
    board[item.cell.row][item.cell.col] = botMark;
    const nextCandidates = getCandidateCells(board);
    let worstOpponentReply = 0;
    for (const opp of nextCandidates) {
      board[opp.row][opp.col] = humanMark;
      if (checkWinFromMove(board, opp.row, opp.col, ruleMode).won) {
        worstOpponentReply = Math.max(worstOpponentReply, 500_000);
      } else {
        const replyScore = scoreCellForMark(board, opp.row, opp.col, humanMark, false);
        if (replyScore > worstOpponentReply) worstOpponentReply = replyScore;
      }
      board[opp.row][opp.col] = null;
    }
    board[item.cell.row][item.cell.col] = null;

    const adjusted = item.score - worstOpponentReply * 0.62;
    if (adjusted > bestAdjusted) {
      bestAdjusted = adjusted;
      best = item;
    }
  }

  return best.cell;
}
