import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { SharedWorldChannel } from './src/server/worldChannel.ts';
import {
  BOARD_SIZE,
  calculateEloDelta,
  checkWinFromMove,
  createEmptyBoard,
  isBoardFull,
  isInside,
} from './src/game/rules.ts';
import {
  AVATAR_COLORS,
  QUICK_REACTIONS,
  type CellValue,
  type Coord,
  type LeaderboardEntry,
  type Mark,
  type MoveRecord,
  type PlayerInfo,
  type PresenceStats,
  type PublicRoomSummary,
  type RoomPlayer,
  type RoomSnapshot,
  type RuleMode,
  type ServerMessage,
} from './src/game/types.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');

interface ClientSession {
  ws: WebSocket;
  player: PlayerInfo;
  roomCode: string | null;
  queueMode: RuleMode | null;
}

interface InternalRoom {
  code: string;
  ruleMode: RuleMode;
  turnTime: number;
  isPublic: boolean;
  status: 'waiting' | 'playing' | 'finished';
  board: CellValue[][];
  turn: Mark;
  moves: MoveRecord[];
  lastMove: Coord | null;
  winner: Mark | 'draw' | null;
  winReason: string | null;
  winningLine: Coord[];
  turnDeadline: number | null;
  players: {
    X: RoomPlayer | null;
    O: RoomPlayer | null;
  };
  spectators: Set<string>;
  roundNumber: number;
  eloChanges: { X: number; O: number } | null;
  createdAt: number;
}

const clientsBySocket = new Map<WebSocket, ClientSession>();
const socketsByPlayerId = new Map<string, ClientSession>();
const rooms = new Map<string, InternalRoom>();
const matchmakingQueue: string[] = [];
const leaderboardMap = new Map<string, LeaderboardEntry>();

function loadLeaderboard(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as LeaderboardEntry[];
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (entry && typeof entry.id === 'string' && typeof entry.elo === 'number') {
            leaderboardMap.set(entry.id, entry);
          }
        }
      }
    }
  } catch (err) {
    console.error('Failed to load leaderboard:', err);
  }
}

function saveLeaderboard(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const list = Array.from(leaderboardMap.values())
      .sort((a, b) => b.elo - a.elo || b.wins - a.wins)
      .slice(0, 200);
    const tmp = `${LEADERBOARD_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(list, null, 2), 'utf-8');
    fs.renameSync(tmp, LEADERBOARD_FILE);
  } catch (err) {
    console.error('Failed to save leaderboard:', err);
  }
}

function getTopLeaderboard(): LeaderboardEntry[] {
  return Array.from(leaderboardMap.values())
    .sort((a, b) => b.elo - a.elo || b.wins - a.wins)
    .slice(0, 25);
}

function sanitizeName(input: unknown): string {
  if (typeof input !== 'string') return 'Kỳ thủ';
  const cleaned = input.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().slice(0, 20);
  return cleaned || 'Kỳ thủ';
}

function sanitizeColor(input: unknown): string {
  if (typeof input === 'string' && AVATAR_COLORS.includes(input as (typeof AVATAR_COLORS)[number])) {
    return input;
  }
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

function getOrCreatePlayer(id: string, name?: string, avatarColor?: string): PlayerInfo {
  const existing = leaderboardMap.get(id);
  if (existing) {
    return {
      id: existing.id,
      name: name ? sanitizeName(name) : existing.name,
      elo: existing.elo,
      wins: existing.wins,
      losses: existing.losses,
      draws: existing.draws,
      streak: existing.streak,
      avatarColor: avatarColor ? sanitizeColor(avatarColor) : existing.avatarColor,
    };
  }
  return {
    id,
    name: name ? sanitizeName(name) : `Kỳ thủ ${id.slice(0, 4).toUpperCase()}`,
    elo: 1000,
    wins: 0,
    losses: 0,
    draws: 0,
    streak: 0,
    avatarColor: sanitizeColor(avatarColor),
  };
}

function syncPlayerToLeaderboard(player: PlayerInfo): void {
  leaderboardMap.set(player.id, {
    id: player.id,
    name: player.name,
    elo: player.elo,
    wins: player.wins,
    losses: player.losses,
    draws: player.draws,
    streak: player.streak,
    avatarColor: player.avatarColor,
    updatedAt: Date.now(),
  });
}

function getPresence(): PresenceStats {
  let playingCount = 0;
  let waitingRooms = 0;
  for (const room of rooms.values()) {
    if (room.status === 'playing') {
      if (room.players.X) playingCount++;
      if (room.players.O) playingCount++;
    } else if (room.status === 'waiting' && room.isPublic) {
      waitingRooms++;
    }
  }
  return {
    onlineCount: clientsBySocket.size,
    playingCount,
    queueCount: matchmakingQueue.length,
    waitingRooms,
  };
}

function getPublicRoomSummaries(): PublicRoomSummary[] {
  const list: PublicRoomSummary[] = [];
  for (const room of rooms.values()) {
    if (!room.isPublic || room.status === 'finished') continue;
    const host = room.players.X || room.players.O;
    if (!host) continue;
    list.push({
      code: room.code,
      hostName: host.name,
      hostElo: host.elo,
      ruleMode: room.ruleMode,
      turnTime: room.turnTime,
      status: room.status,
      spectatorCount: room.spectators.size,
      createdAt: room.createdAt,
    });
  }
  return list.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'waiting' ? -1 : 1;
    return b.createdAt - a.createdAt;
  });
}

function toRoomSnapshot(room: InternalRoom): RoomSnapshot {
  return {
    code: room.code,
    ruleMode: room.ruleMode,
    turnTime: room.turnTime,
    isPublic: room.isPublic,
    status: room.status,
    board: room.board,
    turn: room.turn,
    moves: room.moves,
    lastMove: room.lastMove,
    winner: room.winner,
    winReason: room.winReason,
    winningLine: room.winningLine,
    turnDeadline: room.turnDeadline,
    players: {
      X: room.players.X ? { ...room.players.X } : null,
      O: room.players.O ? { ...room.players.O } : null,
    },
    spectatorCount: room.spectators.size,
    roundNumber: room.roundNumber,
    eloChanges: room.eloChanges ? { ...room.eloChanges } : null,
  };
}

function send(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastAll(msg: ServerMessage): void {
  const payload = JSON.stringify(msg);
  for (const ws of clientsBySocket.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function broadcastRoom(room: InternalRoom, msg: ServerMessage): void {
  const payload = JSON.stringify(msg);
  const targetIds = new Set<string>();
  if (room.players.X) targetIds.add(room.players.X.id);
  if (room.players.O) targetIds.add(room.players.O.id);
  for (const sid of room.spectators) targetIds.add(sid);
  for (const id of targetIds) {
    const session = socketsByPlayerId.get(id);
    if (session && session.ws.readyState === WebSocket.OPEN) {
      session.ws.send(payload);
    }
  }
}

function broadcastLobbyUpdates(): void {
  broadcastAll({ type: 'presence', presence: getPresence() });
  broadcastAll({ type: 'rooms:update', rooms: getPublicRoomSummaries() });
}

function generateRoomCode(): string {
  for (let i = 0; i < 100; i++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function createRoom(
  host: ClientSession,
  ruleMode: RuleMode,
  turnTime: number,
  isPublic: boolean
): InternalRoom {
  const code = generateRoomCode();
  const room: InternalRoom = {
    code,
    ruleMode,
    turnTime,
    isPublic,
    status: 'waiting',
    board: createEmptyBoard(),
    turn: 'X',
    moves: [],
    lastMove: null,
    winner: null,
    winReason: null,
    winningLine: [],
    turnDeadline: null,
    players: {
      X: { ...host.player, mark: 'X', connected: true, rematchReady: false },
      O: null,
    },
    spectators: new Set<string>(),
    roundNumber: 1,
    eloChanges: null,
    createdAt: Date.now(),
  };
  rooms.set(code, room);
  host.roomCode = code;
  return room;
}

function removeFromQueue(playerId: string): void {
  const idx = matchmakingQueue.indexOf(playerId);
  if (idx !== -1) {
    matchmakingQueue.splice(idx, 1);
  }
  const session = socketsByPlayerId.get(playerId);
  if (session) {
    session.queueMode = null;
    send(session.ws, { type: 'queue:status', searching: false });
  }
}

function finishMatch(
  room: InternalRoom,
  winner: Mark | 'draw',
  reason: string,
  winningLine: Coord[]
): void {
  if (room.status === 'finished') return;
  room.status = 'finished';
  room.winner = winner;
  room.winReason = reason;
  room.winningLine = winningLine;
  room.turnDeadline = null;

  const px = room.players.X;
  const po = room.players.O;

  if (px && po && px.id !== po.id) {
    const scoreX: 1 | 0.5 | 0 = winner === 'X' ? 1 : winner === 'draw' ? 0.5 : 0;
    const scoreO: 1 | 0.5 | 0 = winner === 'O' ? 1 : winner === 'draw' ? 0.5 : 0;
    const deltaX = calculateEloDelta(px.elo, po.elo, scoreX);
    const deltaO = calculateEloDelta(po.elo, px.elo, scoreO);

    px.elo = Math.max(100, px.elo + deltaX);
    po.elo = Math.max(100, po.elo + deltaO);

    if (winner === 'X') {
      px.wins++;
      px.streak = px.streak >= 0 ? px.streak + 1 : 1;
      po.losses++;
      po.streak = 0;
    } else if (winner === 'O') {
      po.wins++;
      po.streak = po.streak >= 0 ? po.streak + 1 : 1;
      px.losses++;
      px.streak = 0;
    } else {
      px.draws++;
      po.draws++;
    }

    room.eloChanges = { X: deltaX, O: deltaO };

    const sx = socketsByPlayerId.get(px.id);
    if (sx) {
      sx.player = { ...sx.player, elo: px.elo, wins: px.wins, losses: px.losses, draws: px.draws, streak: px.streak };
      send(sx.ws, { type: 'player:updated', player: sx.player });
    }
    const so = socketsByPlayerId.get(po.id);
    if (so) {
      so.player = { ...so.player, elo: po.elo, wins: po.wins, losses: po.losses, draws: po.draws, streak: po.streak };
      send(so.ws, { type: 'player:updated', player: so.player });
    }

    syncPlayerToLeaderboard(px);
    syncPlayerToLeaderboard(po);
    saveLeaderboard();
    broadcastAll({ type: 'leaderboard:update', leaderboard: getTopLeaderboard() });
  }
}

function leaveCurrentRoom(session: ClientSession): void {
  const code = session.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  session.roomCode = null;
  if (!room) return;

  if (room.spectators.has(session.player.id)) {
    room.spectators.delete(session.player.id);
    send(session.ws, { type: 'room:left' });
    broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
    broadcastLobbyUpdates();
    return;
  }

  const leavingMark: Mark | null =
    room.players.X?.id === session.player.id
      ? 'X'
      : room.players.O?.id === session.player.id
      ? 'O'
      : null;

  if (leavingMark) {
    if (room.status === 'playing') {
      const winner: Mark = leavingMark === 'X' ? 'O' : 'X';
      finishMatch(room, winner, 'Đối thủ rời phòng', []);
      room.players[leavingMark] = null;
      broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
    } else {
      room.players[leavingMark] = null;
      if (room.players.X || room.players.O) {
        room.status = 'waiting';
        room.turnDeadline = null;
        broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
      }
    }
  }

  send(session.ws, { type: 'room:left' });

  if (!room.players.X && !room.players.O && room.spectators.size === 0) {
    rooms.delete(code);
  }
  broadcastLobbyUpdates();
}

function tryMatchmaking(): void {
  while (matchmakingQueue.length >= 2) {
    const firstId = matchmakingQueue.shift()!;
    const s1 = socketsByPlayerId.get(firstId);
    if (!s1 || s1.ws.readyState !== WebSocket.OPEN || s1.roomCode) {
      continue;
    }
    const desiredMode = s1.queueMode || 'vietnamese';
    let matchIdx = matchmakingQueue.findIndex((id) => {
      const cand = socketsByPlayerId.get(id);
      return cand && cand.ws.readyState === WebSocket.OPEN && !cand.roomCode && cand.queueMode === desiredMode;
    });
    if (matchIdx === -1) {
      matchIdx = matchmakingQueue.findIndex((id) => {
        const cand = socketsByPlayerId.get(id);
        return cand && cand.ws.readyState === WebSocket.OPEN && !cand.roomCode;
      });
    }
    if (matchIdx === -1) {
      matchmakingQueue.unshift(firstId);
      break;
    }
    const secondId = matchmakingQueue.splice(matchIdx, 1)[0];
    const s2 = socketsByPlayerId.get(secondId)!;

    s1.queueMode = null;
    s2.queueMode = null;
    send(s1.ws, { type: 'queue:status', searching: false });
    send(s2.ws, { type: 'queue:status', searching: false });

    const room = createRoom(s1, desiredMode, 25, true);
    room.players.O = { ...s2.player, mark: 'O', connected: true, rematchReady: false };
    s2.roomCode = room.code;
    room.status = 'playing';
    room.turn = 'X';
    room.turnDeadline = Date.now() + room.turnTime * 1000;

    broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
    broadcastLobbyUpdates();
  }
}

loadLeaderboard();

const app = express();
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache');
  res.json({ ok: true, presence: getPresence() });
});

app.get('/api/leaderboard', (_req, res) => {
  res.json({ leaderboard: getTopLeaderboard() });
});

app.get('/api/rooms', (_req, res) => {
  res.json({ rooms: getPublicRoomSummaries(), presence: getPresence() });
});

// === SRPG (Chiến Ký Linh Kỹ) Online Ranking ===
interface SrpgRankingEntry {
  playerId: string;
  playerName: string;
  power: number;
  bestFloor: number;
  ssrCount: number;
  clearedStages: number;
  updatedAt: number;
}
const SRPG_FILE = path.join(DATA_DIR, 'srpg_leaderboard.json');
const srpgBoard = new Map<string, SrpgRankingEntry>();

try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(SRPG_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(SRPG_FILE, 'utf-8')) as SrpgRankingEntry[];
    if (Array.isArray(parsed)) {
      for (const e of parsed) {
        if (e && typeof e.playerId === 'string') srpgBoard.set(e.playerId, e);
      }
    }
  }
} catch (err) {
  console.error('Failed to load SRPG leaderboard:', err);
}

function getSortedSrpgLeaderboard(): SrpgRankingEntry[] {
  return Array.from(srpgBoard.values())
    .sort((a, b) => b.power - a.power || b.bestFloor - a.bestFloor || b.ssrCount - a.ssrCount)
    .slice(0, 30);
}

function saveSrpgLeaderboard(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${SRPG_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(getSortedSrpgLeaderboard(), null, 2), 'utf-8');
    fs.renameSync(tmp, SRPG_FILE);
  } catch (err) {
    console.error('Failed to save SRPG leaderboard:', err);
  }
}

app.get('/api/srpg/leaderboard', (_req, res) => {
  res.json({ leaderboard: getSortedSrpgLeaderboard() });
});

app.post('/api/srpg/score', (req, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const playerId = typeof body.playerId === 'string' ? body.playerId.trim().slice(0, 64) : '';
  if (!playerId) {
    res.status(400).json({ error: 'Thiếu playerId' });
    return;
  }
  const entry: SrpgRankingEntry = {
    playerId,
    playerName: sanitizeName(body.playerName),
    power: Math.max(0, Math.min(999999, Math.round(Number(body.power) || 0))),
    bestFloor: Math.max(0, Math.min(999, Math.round(Number(body.bestFloor) || 0))),
    ssrCount: Math.max(0, Math.min(9999, Math.round(Number(body.ssrCount) || 0))),
    clearedStages: Math.max(0, Math.min(5, Math.round(Number(body.clearedStages) || 0))),
    updatedAt: Date.now(),
  };
  srpgBoard.set(playerId, entry);
  saveSrpgLeaderboard();
  res.json({ leaderboard: getSortedSrpgLeaderboard() });
});

// === Map Editor: Auto-update portal position in public/maps/index.json ===
app.post('/api/maps/update-portal', (req, res) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawFile = typeof body.file === 'string' ? body.file.trim() : '';
    if (!rawFile) {
      res.status(400).json({ ok: false, error: 'Thiếu tên file bản đồ (file)' });
      return;
    }
    const cleanFile = path.basename(rawFile).replace(/[^\w.-]/g, '_');
    if (!cleanFile.toLowerCase().endsWith('.json')) {
      res.status(400).json({ ok: false, error: 'Tên file phải có đuôi .json' });
      return;
    }

    const id = typeof body.id === 'string' && body.id.trim()
      ? body.id.trim().replace(/[^\w-]/g, '_')
      : cleanFile.replace(/\.json$/i, '');
    const name = typeof body.name === 'string' && body.name.trim()
      ? body.name.trim().slice(0, 60)
      : id;
    const portalX = Math.max(0, Math.min(30, Math.round(Number(body.portalX) || 0)));
    const portalY = Math.max(0, Math.min(20, Math.round(Number(body.portalY) || 0)));
    const description = typeof body.description === 'string' && body.description.trim()
      ? body.description.trim().slice(0, 200)
      : `Bản đồ tùy chỉnh từ Map Editor.`;

    const mapsDir = path.resolve(process.cwd(), 'public', 'maps');
    fs.mkdirSync(mapsDir, { recursive: true });

    // 1. If mapContent is supplied, save the map file as well
    if (typeof body.mapContent === 'string' && body.mapContent.trim()) {
      const mapFilePath = path.join(mapsDir, cleanFile);
      const tmpMap = `${mapFilePath}.tmp`;
      fs.writeFileSync(tmpMap, body.mapContent, 'utf-8');
      fs.renameSync(tmpMap, mapFilePath);
    }

    // 2. Read, update, and write public/maps/index.json
    const indexPath = path.join(mapsDir, 'index.json');
    let indexData: { maps: Array<Record<string, unknown>> } = { maps: [] };
    if (fs.existsSync(indexPath)) {
      try {
        const raw = fs.readFileSync(indexPath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          indexData = { maps: parsed };
        } else if (Array.isArray(parsed?.maps)) {
          indexData = { maps: parsed.maps };
        }
      } catch (e) {
        console.error('Error reading maps index.json:', e);
      }
    }

    const existingIdx = indexData.maps.findIndex(
      (m) =>
        (typeof m.file === 'string' && m.file.toLowerCase() === cleanFile.toLowerCase()) ||
        (typeof m.id === 'string' && m.id === id)
    );

    const updatedEntry = {
      id,
      name,
      file: cleanFile,
      portalX,
      portalY,
      description,
    };

    if (existingIdx >= 0) {
      indexData.maps[existingIdx] = {
        ...indexData.maps[existingIdx],
        ...updatedEntry,
      };
    } else {
      indexData.maps.push(updatedEntry);
    }

    const tmpIndex = `${indexPath}.tmp`;
    fs.writeFileSync(tmpIndex, JSON.stringify(indexData, null, 2), 'utf-8');
    fs.renameSync(tmpIndex, indexPath);

    console.log(`[MapPortal] Updated ${cleanFile} -> portalX: ${portalX}, portalY: ${portalY}`);

    res.json({
      ok: true,
      message: `Đã lưu thành công tọa độ cổng (${portalX}, ${portalY}) lên máy chủ AI Studio!`,
      entry: updatedEntry,
    });
  } catch (err) {
    console.error('Failed to update map portal:', err);
    res.status(500).json({ ok: false, error: 'Không thể ghi tệp lên máy chủ' });
  }
});

app.get('/.well-known/assetlinks.json', (_req, res) => {
  const pkg = process.env.ANDROID_PACKAGE_NAME || 'com.huyetanh.game';
  const sha =
    process.env.ANDROID_SHA256_FINGERPRINT ||
    '00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00';
  res.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: pkg,
        sha256_cert_fingerprints: [sha],
      },
    },
  ]);
});

const renderPolicyPage = (title: string, bodyHtml: string): string => `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — Realm of Encounters</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 18px 48px;
      background: #1b222a;
      color: #f4f1ea;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      line-height: 1.65;
    }
    main {
      max-width: 760px;
      margin: 0 auto;
      background: #141a22;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 16px;
      padding: 28px 24px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 18px;
      padding-bottom: 14px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .brand img { width: 44px; height: 44px; border-radius: 10px; }
    .brand span { font-size: 15px; font-weight: 700; color: #f6d38b; }
    h1 { margin: 0 0 8px; font-size: 24px; color: #f8f5ee; }
    h2 { margin: 22px 0 8px; font-size: 17px; color: #f6d38b; }
    p, li { font-size: 14px; color: #cbd5e1; }
    ul { padding-left: 20px; margin: 8px 0; }
    a { color: #7dd3fc; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .meta { font-size: 12px; color: #94a3b8; margin-bottom: 18px; }
    .callout {
      margin-top: 16px;
      padding: 14px 16px;
      border-radius: 12px;
      background: rgba(56,189,248,0.1);
      border: 1px solid rgba(56,189,248,0.28);
      font-size: 14px;
      color: #e0f2fe;
    }
    footer {
      margin-top: 26px;
      padding-top: 14px;
      border-top: 1px solid rgba(255,255,255,0.1);
      font-size: 13px;
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
    }
  </style>
</head>
<body>
  <main>
    <div class="brand">
      <img src="/pwa-192x192.png" alt="Realm of Encounters" />
      <span>Realm of Encounters (com.huyetanh.game)</span>
    </div>
    ${bodyHtml}
    <footer>
      <a href="/">← Quay lại trò chơi</a>
      <a href="/privacy">Chính sách bảo mật</a>
      <a href="/delete-account">Xóa dữ liệu &amp; tài khoản</a>
    </footer>
  </main>
</body>
</html>`;

app.get(['/privacy', '/privacy-policy'], (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(
    renderPolicyPage(
      'Chính sách bảo mật',
      `<h1>Chính sách bảo mật</h1>
      <p class="meta">Cập nhật lần cuối: 28/12/2026 • Áp dụng cho ứng dụng web và Android <strong>Realm of Encounters</strong> (<code>com.huyetanh.game</code>).</p>
      <h2>1. Dữ liệu chúng tôi thu thập</h2>
      <p>Khi bạn chơi mà không đăng nhập, tiến trình game được lưu cục bộ ngay trên thiết bị. Khi bạn chủ động chọn <strong>Đăng nhập Google</strong> để lưu đám mây, ứng dụng chỉ truy cập và lưu trữ:</p>
      <ul>
        <li><strong>Thông tin tài khoản cơ bản</strong>: Mã định danh Firebase UID, tên hiển thị, ảnh đại diện (tùy chọn) và email xác minh (lưu tách biệt riêng tư chỉ chủ tài khoản mới đọc được).</li>
        <li><strong>Dữ liệu trò chơi</strong>: Cấp độ nhân vật, chỉ số, trang bị, kỹ năng, nguyên liệu rèn, tài nguyên và đội quân linh hồn để đồng bộ xuyên thiết bị.</li>
      </ul>
      <h2>2. Mục đích sử dụng dữ liệu</h2>
      <ul>
        <li>Xác thực tài khoản người chơi qua Google Sign-In / Firebase Authentication.</li>
        <li>Lưu trữ, khôi phục và đồng bộ tiến trình trò chơi trên Firebase Cloud Firestore.</li>
        <li>Chúng tôi <strong>không bán</strong>, không trao đổi và không sử dụng dữ liệu cá nhân cho mục đích quảng cáo bên thứ ba.</li>
      </ul>
      <h2>3. Bảo mật &amp; quyền truy cập</h2>
      <p>Toàn bộ kết nối đều được mã hóa qua HTTPS/TLS. Quy tắc bảo mật Firestore chỉ cho phép chính chủ tài khoản đã xác minh email đọc, ghi và xóa dữ liệu lưu của mình.</p>
      <h2>4. Lưu trữ &amp; xóa dữ liệu</h2>
      <p>Bạn có thể xóa vĩnh viễn toàn bộ bản lưu đám mây bất cứ lúc nào ngay trong game hoặc xem hướng dẫn chi tiết tại <a href="/delete-account">trang Xóa dữ liệu &amp; tài khoản</a>.</p>
      <h2>5. Quyền riêng tư của trẻ em</h2>
      <p>Ứng dụng không cố ý thu thập thông tin cá nhân nhạy cảm từ trẻ em dưới 13 tuổi.</p>
      <div class="callout">Liên hệ hỗ trợ về quyền riêng tư hoặc dữ liệu cá nhân qua email: <strong>Skaner96r@gmail.com</strong>.</div>`
    )
  );
});

app.get('/delete-account', (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(
    renderPolicyPage(
      'Xóa dữ liệu & tài khoản',
      `<h1>Yêu cầu xóa dữ liệu &amp; tài khoản</h1>
      <p class="meta">Áp dụng cho <strong>Realm of Encounters</strong> (<code>com.huyetanh.game</code>).</p>
      <h2>Cách 1: Xóa trực tiếp trong ứng dụng (tức thì)</h2>
      <ul>
        <li>Mở trò chơi và đăng nhập tài khoản Google của bạn.</li>
        <li>Nhấn biểu tượng <strong>Đám mây / Ảnh đại diện</strong> ở góc trên bên phải màn hình.</li>
        <li>Chọn <strong>Xóa bản lưu đám mây</strong> và xác nhận lần thứ hai để xóa vĩnh viễn toàn bộ dữ liệu nhân vật, trang bị, kỹ năng và linh hồn lưu trên máy chủ.</li>
        <li>Sau đó bạn có thể chọn <strong>Đăng xuất</strong> và xóa dữ liệu ứng dụng trên thiết bị nếu muốn xóa cả bản cục bộ.</li>
      </ul>
      <h2>Cách 2: Yêu cầu xóa hoàn toàn hồ sơ tài khoản</h2>
      <p>Nếu bạn muốn xóa vĩnh viễn cả hồ sơ đăng nhập (<code>users/{uid}</code> và <code>users/{uid}/private/info</code>) trên hệ thống Firebase:</p>
      <div class="callout">Gửi email từ đúng địa chỉ Google đã đăng nhập tới <strong>Skaner96r@gmail.com</strong> với tiêu đề <em>"Yêu cầu xóa tài khoản Realm of Encounters"</em>. Mọi dữ liệu liên quan sẽ được xóa vĩnh viễn trong vòng 7 ngày làm việc.</div>`
    )
  );
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });
const worldChannel = new SharedWorldChannel();

server.on('upgrade', (req, socket, head) => {
  const pathname = (req.url || '/').split('?')[0];
  if (pathname === '/ws') {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  } else if (pathname === '/world-ws') {
    worldChannel.wss.handleUpgrade(req, socket, head, (ws) => {
      worldChannel.wss.emit('connection', ws, req);
    });
  }
});

wss.on('connection', (ws) => {
  const tempId = crypto.randomUUID();
  const session: ClientSession = {
    ws,
    player: getOrCreatePlayer(tempId),
    roomCode: null,
    queueMode: null,
  };
  clientsBySocket.set(ws, session);
  socketsByPlayerId.set(session.player.id, session);

  send(ws, {
    type: 'welcome',
    player: session.player,
    presence: getPresence(),
    rooms: getPublicRoomSummaries(),
    leaderboard: getTopLeaderboard(),
  });
  broadcastLobbyUpdates();

  ws.on('message', (raw) => {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(raw.toString()) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = data.type;
    if (type === 'player:hello') {
      const requestedId = typeof data.playerId === 'string' ? data.playerId.trim().slice(0, 64) : '';
      const name = typeof data.name === 'string' ? data.name : undefined;
      const color = typeof data.avatarColor === 'string' ? data.avatarColor : undefined;

      if (requestedId && requestedId !== session.player.id) {
        const prev = socketsByPlayerId.get(session.player.id);
        if (prev === session) socketsByPlayerId.delete(session.player.id);
        session.player = getOrCreatePlayer(requestedId, name, color);
        socketsByPlayerId.set(session.player.id, session);
      } else {
        session.player = {
          ...session.player,
          name: name ? sanitizeName(name) : session.player.name,
          avatarColor: color ? sanitizeColor(color) : session.player.avatarColor,
        };
      }
      syncPlayerToLeaderboard(session.player);
      send(ws, { type: 'player:updated', player: session.player });
      broadcastAll({ type: 'leaderboard:update', leaderboard: getTopLeaderboard() });
      return;
    }

    if (type === 'player:updateProfile') {
      session.player = {
        ...session.player,
        name: sanitizeName(data.name),
        avatarColor: sanitizeColor(data.avatarColor),
      };
      syncPlayerToLeaderboard(session.player);
      saveLeaderboard();
      send(ws, { type: 'player:updated', player: session.player });
      if (session.roomCode) {
        const room = rooms.get(session.roomCode);
        if (room) {
          if (room.players.X?.id === session.player.id) {
            room.players.X.name = session.player.name;
            room.players.X.avatarColor = session.player.avatarColor;
          }
          if (room.players.O?.id === session.player.id) {
            room.players.O.name = session.player.name;
            room.players.O.avatarColor = session.player.avatarColor;
          }
          broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
        }
      }
      broadcastAll({ type: 'leaderboard:update', leaderboard: getTopLeaderboard() });
      broadcastLobbyUpdates();
      return;
    }

    if (type === 'match:find') {
      leaveCurrentRoom(session);
      removeFromQueue(session.player.id);
      const mode: RuleMode = data.ruleMode === 'standard' ? 'standard' : 'vietnamese';
      session.queueMode = mode;
      matchmakingQueue.push(session.player.id);
      send(ws, { type: 'queue:status', searching: true });
      broadcastLobbyUpdates();
      tryMatchmaking();
      return;
    }

    if (type === 'match:cancel') {
      removeFromQueue(session.player.id);
      broadcastLobbyUpdates();
      return;
    }

    if (type === 'room:create') {
      removeFromQueue(session.player.id);
      leaveCurrentRoom(session);
      const ruleMode: RuleMode = data.ruleMode === 'standard' ? 'standard' : 'vietnamese';
      const rawTime = Number(data.turnTime);
      const turnTime = [15, 25, 40, 60].includes(rawTime) ? rawTime : 25;
      const isPublic = data.isPublic !== false;
      const room = createRoom(session, ruleMode, turnTime, isPublic);
      send(ws, { type: 'room:state', room: toRoomSnapshot(room) });
      broadcastLobbyUpdates();
      return;
    }

    if (type === 'room:join') {
      const code = String(data.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        send(ws, { type: 'error', message: `Không tìm thấy phòng #${code}.` });
        return;
      }
      removeFromQueue(session.player.id);
      if (session.roomCode && session.roomCode !== code) {
        leaveCurrentRoom(session);
      }

      if (room.players.X?.id === session.player.id || room.players.O?.id === session.player.id) {
        session.roomCode = code;
        send(ws, { type: 'room:state', room: toRoomSnapshot(room) });
        return;
      }

      if (!room.players.X) {
        room.players.X = { ...session.player, mark: 'X', connected: true, rematchReady: false };
      } else if (!room.players.O) {
        room.players.O = { ...session.player, mark: 'O', connected: true, rematchReady: false };
      } else {
        room.spectators.add(session.player.id);
      }

      session.roomCode = code;

      if (room.players.X && room.players.O && room.status === 'waiting') {
        room.status = 'playing';
        room.turn = 'X';
        room.turnDeadline = Date.now() + room.turnTime * 1000;
      }

      broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
      broadcastLobbyUpdates();
      return;
    }

    if (type === 'room:leave') {
      leaveCurrentRoom(session);
      return;
    }

    if (type === 'room:sync') {
      if (session.roomCode) {
        const room = rooms.get(session.roomCode);
        if (room) {
          send(ws, { type: 'room:state', room: toRoomSnapshot(room) });
        }
      }
      return;
    }

    if (type === 'game:move') {
      const code = session.roomCode || String(data.roomCode || '');
      const room = rooms.get(code);
      if (!room || room.status !== 'playing') return;

      const row = Number(data.row);
      const col = Number(data.col);
      if (!Number.isInteger(row) || !Number.isInteger(col) || !isInside(row, col)) return;

      const mark: Mark | null =
        room.players.X?.id === session.player.id
          ? 'X'
          : room.players.O?.id === session.player.id
          ? 'O'
          : null;
      if (!mark || mark !== room.turn) return;
      if (room.board[row][col] !== null) return; // Idempotent guard

      room.board[row][col] = mark;
      const move: MoveRecord = {
        row,
        col,
        mark,
        moveNumber: room.moves.length + 1,
        timestamp: Date.now(),
      };
      room.moves.push(move);
      room.lastMove = { row, col };

      const winCheck = checkWinFromMove(room.board, row, col, room.ruleMode);
      let matchEnded = false;
      if (winCheck.won) {
        finishMatch(
          room,
          mark,
          room.ruleMode === 'vietnamese' ? 'Tạo đủ 5 quân không bị chặn 2 đầu' : 'Tạo đủ 5 quân liên tiếp',
          winCheck.line
        );
        matchEnded = true;
      } else if (isBoardFull(room.board)) {
        finishMatch(room, 'draw', 'Bàn cờ đã đầy — Hòa', []);
        matchEnded = true;
      } else {
        room.turn = mark === 'X' ? 'O' : 'X';
        room.turnDeadline = Date.now() + room.turnTime * 1000;
      }

      broadcastRoom(room, {
        type: 'game:moved',
        move,
        turn: room.turn,
        turnDeadline: room.turnDeadline,
        winner: room.winner,
        winReason: room.winReason,
        winningLine: room.winningLine,
        status: room.status,
        eloChanges: room.eloChanges,
        players: {
          X: room.players.X ? { ...room.players.X } : null,
          O: room.players.O ? { ...room.players.O } : null,
        },
      });
      if (matchEnded) {
        broadcastLobbyUpdates();
      }
      return;
    }

    if (type === 'game:resign') {
      if (!session.roomCode) return;
      const room = rooms.get(session.roomCode);
      if (!room || room.status !== 'playing') return;
      const mark: Mark | null =
        room.players.X?.id === session.player.id
          ? 'X'
          : room.players.O?.id === session.player.id
          ? 'O'
          : null;
      if (!mark) return;
      const winner: Mark = mark === 'X' ? 'O' : 'X';
      finishMatch(room, winner, 'Đối thủ xin thua', []);
      broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
      broadcastLobbyUpdates();
      return;
    }

    if (type === 'game:rematch') {
      if (!session.roomCode) return;
      const room = rooms.get(session.roomCode);
      if (!room || room.status !== 'finished') return;
      if (!room.players.X || !room.players.O) return;

      if (room.players.X.id === session.player.id) {
        room.players.X.rematchReady = true;
      } else if (room.players.O.id === session.player.id) {
        room.players.O.rematchReady = true;
      } else {
        return;
      }

      if (room.players.X.rematchReady && room.players.O.rematchReady) {
        const oldX = room.players.X;
        const oldO = room.players.O;
        room.players.X = { ...oldO, mark: 'X', rematchReady: false };
        room.players.O = { ...oldX, mark: 'O', rematchReady: false };
        room.board = createEmptyBoard();
        room.moves = [];
        room.lastMove = null;
        room.winner = null;
        room.winReason = null;
        room.winningLine = [];
        room.eloChanges = null;
        room.turn = 'X';
        room.roundNumber += 1;
        room.status = 'playing';
        room.turnDeadline = Date.now() + room.turnTime * 1000;
      }
      broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
      broadcastLobbyUpdates();
      return;
    }

    if (type === 'game:reaction') {
      if (!session.roomCode) return;
      const room = rooms.get(session.roomCode);
      if (!room) return;
      const text = typeof data.text === 'string' ? data.text : '';
      if (!(QUICK_REACTIONS as readonly string[]).includes(text)) return;
      const senderMark: Mark | 'spectator' =
        room.players.X?.id === session.player.id
          ? 'X'
          : room.players.O?.id === session.player.id
          ? 'O'
          : 'spectator';
      broadcastRoom(room, {
        type: 'game:reaction',
        reaction: {
          id: crypto.randomUUID(),
          roomCode: room.code,
          senderId: session.player.id,
          senderName: session.player.name,
          senderMark,
          text,
          timestamp: Date.now(),
        },
      });
    }
  });

  ws.on('close', () => {
    clientsBySocket.delete(ws);
    if (socketsByPlayerId.get(session.player.id) === session) {
      socketsByPlayerId.delete(session.player.id);
    }
    removeFromQueue(session.player.id);
    leaveCurrentRoom(session);
    broadcastLobbyUpdates();
  });
});

// Authoritative server-side turn timer sweep (every 1s)
setInterval(() => {
  const now = Date.now();
  let lobbyDirty = false;
  for (const room of rooms.values()) {
    if (room.status === 'playing' && room.turnDeadline && now >= room.turnDeadline) {
      const winner: Mark = room.turn === 'X' ? 'O' : 'X';
      finishMatch(room, winner, 'Đối thủ hết thời gian lượt đi', []);
      broadcastRoom(room, { type: 'room:state', room: toRoomSnapshot(room) });
      lobbyDirty = true;
    }
  }
  if (lobbyDirty) {
    broadcastLobbyUpdates();
  }
}, 1000);

// Silence unused constant warning in case BOARD_SIZE isn't referenced directly here
void BOARD_SIZE;

async function start(): Promise<void> {
  const cleanupSw = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.claim())
      .catch(() => {})
  );
});
`;
  app.get(['/dev-sw.js', '/sw.js'], (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.send(cleanupSw);
  });

  app.get('/registerSW.js', (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.send(
      "if ('serviceWorker' in navigator) { navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.unregister(); }); }); }"
    );
  });

  app.use((req, res, next) => {
    const p = req.path || '/';
    if (
      p.startsWith('/sprites/') ||
      p.startsWith('/assets/') ||
      p === '/icon.svg' ||
      p === '/apple-touch-icon.png' ||
      p.startsWith('/pwa-')
    ) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    } else if (p === '/' || p === '/index.html') {
      res.setHeader('Cache-Control', 'no-cache');
    }
    next();
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
        allowedHosts: true,
        ws: {
          server,
          path: '/__vite_ws',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Realm of Encounters server running on http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
