export type Mark = 'X' | 'O';
export type CellValue = Mark | null;
export type RuleMode = 'standard' | 'vietnamese';
export type BotDifficulty = 'easy' | 'medium' | 'hard';
export type RoomStatus = 'waiting' | 'playing' | 'finished';

export interface Coord {
  row: number;
  col: number;
}

export interface PlayerInfo {
  id: string;
  name: string;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  avatarColor: string;
}

export interface RoomPlayer extends PlayerInfo {
  mark: Mark;
  connected: boolean;
  rematchReady: boolean;
}

export interface MoveRecord {
  row: number;
  col: number;
  mark: Mark;
  moveNumber: number;
  timestamp: number;
}

export interface RoomSnapshot {
  code: string;
  ruleMode: RuleMode;
  turnTime: number;
  isPublic: boolean;
  status: RoomStatus;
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
  spectatorCount: number;
  roundNumber: number;
  eloChanges: {
    X: number;
    O: number;
  } | null;
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  hostElo: number;
  ruleMode: RuleMode;
  turnTime: number;
  status: RoomStatus;
  spectatorCount: number;
  createdAt: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  streak: number;
  avatarColor: string;
  updatedAt: number;
}

export interface PresenceStats {
  onlineCount: number;
  playingCount: number;
  queueCount: number;
  waitingRooms: number;
}

export interface ReactionEvent {
  id: string;
  roomCode: string;
  senderId: string;
  senderName: string;
  senderMark: Mark | 'spectator';
  text: string;
  timestamp: number;
}

export type ServerMessage =
  | { type: 'welcome'; player: PlayerInfo; presence: PresenceStats; rooms: PublicRoomSummary[]; leaderboard: LeaderboardEntry[] }
  | { type: 'presence'; presence: PresenceStats }
  | { type: 'rooms:update'; rooms: PublicRoomSummary[] }
  | { type: 'leaderboard:update'; leaderboard: LeaderboardEntry[] }
  | { type: 'player:updated'; player: PlayerInfo }
  | { type: 'queue:status'; searching: boolean }
  | { type: 'room:state'; room: RoomSnapshot }
  | { type: 'room:left' }
  | { type: 'game:moved'; move: MoveRecord; turn: Mark; turnDeadline: number | null; winner: Mark | 'draw' | null; winReason: string | null; winningLine: Coord[]; status: RoomStatus; eloChanges: { X: number; O: number } | null; players: { X: RoomPlayer | null; O: RoomPlayer | null } }
  | { type: 'game:reaction'; reaction: ReactionEvent }
  | { type: 'error'; message: string };

export const QUICK_REACTIONS = [
  'Nước đi hay!',
  'Chờ xíu nhé',
  'Cẩn thận đó!',
  'Ván nữa nào!',
  'Chúc may mắn',
  'Tuyệt vời!',
] as const;

export const AVATAR_COLORS = [
  '#d97706',
  '#0f766e',
  '#b91c1c',
  '#4338ca',
  '#6d28d9',
  '#0369a1',
] as const;
