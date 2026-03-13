import { io, type Socket } from "socket.io-client";
import { API_CONFIG } from "../config/api";
import type { ChatMessage, GameRoom } from "../types/game";

interface SocketEventData {
  connected?: { socketId: string };
  "user-registered"?: { userId: string; socketId: string };
  "room-created"?: GameRoom;
  "room-joined"?: GameRoom;
  "player-joined"?: GameRoom;
  "player-left"?: { userId: string; room: GameRoom | null };
  "card-selected"?: GameRoom;
  "player-ready"?: GameRoom;
  "game-started"?: GameRoom;
  "number-drawn"?: { number: number; call: string; sequence: number };
  "cell-marked"?: {
    userId: string;
    board: unknown[][];
    bingo: boolean;
    bingoPattern?: string;
    winningCells?: { row: number; col: number }[];
  };
  "chat-message"?: ChatMessage;
  "game-ended"?: { room: GameRoom; winnerId: string; winnerUsername: string };
  "game-paused"?: GameRoom;
  "game-resumed"?: GameRoom;
  "game-reset"?: GameRoom;
  error?: { message: string; event?: string };
}

type SocketCallback<T = unknown> = (data: T) => void;

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<SocketCallback>> = new Map();

  connect(userId: string): void {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io(`${API_CONFIG.wsURL}/game`, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on("connect", () => {
      console.log("Socket connected:", this.socket?.id);
      this.emit("register-user", { userId });
    });

    this.socket.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    this.socket.on("error", (error: { message: string }) => {
      console.error("Socket error:", error);
    });

    this.setupEventListeners();
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.listeners.clear();
    }
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    const events: (keyof SocketEventData)[] = [
      "connected",
      "user-registered",
      "room-created",
      "room-joined",
      "player-joined",
      "player-left",
      "card-selected",
      "player-ready",
      "game-started",
      "number-drawn",
      "cell-marked",
      "chat-message",
      "game-ended",
      "game-paused",
      "game-resumed",
      "game-reset",
      "error",
    ];

    events.forEach((event) => {
      this.socket?.on(event, (data: unknown) => {
        this.notifyListeners(event, data);
      });
    });
  }

  on<T = unknown>(event: string, callback: SocketCallback<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)?.add(callback as SocketCallback);

    return () => {
      this.listeners.get(event)?.delete(callback as SocketCallback);
    };
  }

  private notifyListeners(event: string, data: unknown): void {
    this.listeners.get(event)?.forEach((callback) => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in listener for ${event}:`, error);
      }
    });
  }

  emit(event: string, data?: Record<string, unknown>): void {
    if (!this.socket?.connected) {
      console.warn("Socket not connected, cannot emit:", event);
      return;
    }
    this.socket.emit(event, data);
  }

  createRoom(userId: string, settings: Record<string, unknown>): void {
    this.emit("create-room", { userId, settings });
  }

  joinRoom(userId: string, roomId: string): void {
    this.emit("join-room", { userId, roomId });
  }

  leaveRoom(userId: string, roomId: string): void {
    this.emit("leave-room", { userId, roomId });
  }

  selectCard(
    userId: string,
    roomId: string,
    cardId: string,
    board: unknown[][],
  ): void {
    this.emit("select-card", { userId, roomId, cardId, board });
  }

  markReady(userId: string, roomId: string, isReady: boolean): void {
    this.emit("mark-ready", { userId, roomId, isReady });
  }

  startGame(roomId: string): void {
    this.emit("start-game", { roomId });
  }

  drawNumber(
    roomId: string,
    number: number,
    call: string,
    sequence: number,
  ): void {
    this.emit("draw-number", { roomId, number, call, sequence });
  }

  markCell(
    userId: string,
    roomId: string,
    board: unknown[][],
    bingo: boolean,
    bingoPattern?: string,
    winningCells?: { row: number; col: number }[],
  ): void {
    this.emit("mark-cell", {
      userId,
      roomId,
      board,
      bingo,
      bingoPattern,
      winningCells,
    });
  }

  sendChatMessage(
    userId: string,
    roomId: string,
    message: string,
    type: "USER" | "SYSTEM" | "GAME" = "USER",
  ): void {
    this.emit("chat-message", { userId, roomId, message, type });
  }

  gameWinner(
    roomId: string,
    winnerId: string,
    winnerUsername: string,
    pattern: string,
    duration: number,
    numbersCalled: number,
  ): void {
    this.emit("game-winner", {
      roomId,
      winnerId,
      winnerUsername,
      pattern,
      duration,
      numbersCalled,
    });
  }

  pauseGame(roomId: string): void {
    this.emit("pause-game", { roomId });
  }

  resumeGame(roomId: string): void {
    this.emit("resume-game", { roomId });
  }

  resetGame(roomId: string): void {
    this.emit("reset-game", { roomId });
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
