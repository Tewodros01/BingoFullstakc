export type Cell = {
  value: number | "FREE";
  marked: boolean;
};

export type Board = Cell[][];

export type BingoPattern =
  | "line"
  | "full-house"
  | "four-corners"
  | "x-pattern"
  | "t-pattern"
  | "l-pattern"
  | "plus-pattern"
  | "diamond-pattern"
  | "outer-edge"
  | "inner-square";

export type User = {
  id: string;
  username: string;
  email?: string;
  avatar: string;
  gamesPlayed: number;
  gamesWon: number;
  joinedAt: string;
  role?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
};

export type Player = {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  board: Board;
  selectedCardId: string;
  bingo: boolean;
  bingoPattern?: BingoPattern;
  winningCells?: { row: number; col: number }[];
  isReady: boolean;
};

export type GameRoom = {
  id: string;
  name: string;
  hostId: string;
  players: Player[];
  spectators?: User[];
  maxPlayers: number;
  gameState: GameState;
  settings: GameSettings;
  createdAt: string;
};

export type GameState =
  | "waiting"
  | "card-selection"
  | "ready-check"
  | "playing"
  | "paused"
  | "finished";

export type GameSettings = {
  callInterval: number;
  winningPatterns: BingoPattern[];
  allowMultipleWinners: boolean;
  autoMarkNumbers: boolean;
  soundEnabled: boolean;
  maxPlayers: number;
};

export type GameData = {
  currentRoom: GameRoom | null;
  drawnNumbers: number[];
  lastCall: string | null;
  countdown: number;
  winners: Player[];
  gameHistory: GameHistoryEntry[];
};

export type GameHistoryEntry = {
  id: string;
  roomName: string;
  winner: string;
  pattern: BingoPattern;
  duration: number;
  playedAt: string;
};

export type ChatMessage = {
  id: string;
  userId: string;
  username: string;
  message: string;
  timestamp: string;
  type: "user" | "system" | "game";
  user?: {
    username: string;
    avatar?: string;
  };
};

export type GeneratedCard = {
  id: string;
  board: Board;
  preview: number[];
};

export type AuthResponse = {
  access_token: string;
  user: {
    id: string;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    avatar: string;
    phone?: string;
    gamesPlayed: number;
    gamesWon: number;
    joinedAt: string;
    role: string;
  };
};

export type BackendUser = {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar: string;
  phone?: string;
  role: string;
  gamesPlayed: number;
  gamesWon: number;
  joinedAt: string;
};
