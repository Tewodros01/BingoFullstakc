import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { socketService } from "../services/socket.service";
import type {
  ChatMessage,
  GameRoom,
  GameSettings,
  GeneratedCard,
  Player,
  User,
} from "../types/game";
import { generateMultipleCards } from "../utils/cardGenerator";
import { type BingoResult, checkBingo } from "../utils/checkBingo";
import { formatCall } from "../utils/gameUtils";

interface GameState {
  currentRoom: GameRoom | null;
  drawnNumbers: number[];
  lastCall: string | null;
  countdown: number;
  winners: Player[];
  availableCards: GeneratedCard[];
  chatMessages: ChatMessage[];
  isGameActive: boolean;
  gameStartTime: number | null;
  gameDuration: number;
  currentPlayer: Player | null;
  isHost: boolean;
  canStart: boolean;
  allPlayersReady: boolean;
  gamePhase:
    | "lobby"
    | "card-selection"
    | "waiting-for-players"
    | "playing"
    | "paused"
    | "finished";
  autoCallTimer: number | null;
  countdownTimer: number | null;
  totalNumbersCalled: number;
  isConnected: boolean;
  error: string | null;

  initializeSocket: (userId: string) => void;
  createRoom: (name: string, settings: GameSettings, user: User) => void;
  joinRoom: (roomId: string, user: User) => void;
  leaveRoom: (userId: string, roomId: string) => void;
  selectCard: (cardId: string, userId: string, roomId: string) => void;
  markReady: (userId: string, roomId: string) => void;
  startGame: (roomId: string) => void;
  pauseGame: (roomId: string) => void;
  resumeGame: (roomId: string) => void;
  resetGame: (roomId: string) => void;
  drawNumber: () => void;
  autoMarkNumber: (num: number) => void;
  markCell: (row: number, col: number, userId: string) => void;
  sendChatMessage: (message: string, userId: string, roomId: string) => void;
  generateCards: () => void;
  updateFromBackend: (room: GameRoom) => void;
  startAutoCall: () => void;
  stopAutoCall: () => void;
  startCountdown: () => void;
  stopCountdown: () => void;
  setCountdown: (value: number) => void;
  updateGameDuration: () => void;
  resetAllState: () => void;
  clearError: () => void;
}

const initialState = {
  currentRoom: null,
  drawnNumbers: [],
  lastCall: null,
  countdown: 5,
  winners: [],
  availableCards: [],
  chatMessages: [],
  isGameActive: false,
  gameStartTime: null,
  gameDuration: 0,
  currentPlayer: null,
  isHost: false,
  canStart: false,
  allPlayersReady: false,
  gamePhase: "lobby" as const,
  autoCallTimer: null,
  countdownTimer: null,
  totalNumbersCalled: 0,
  isConnected: false,
  error: null,
};

export const useGameStore = create<GameState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      initializeSocket: (userId: string) => {
        socketService.connect(userId);

        set({ currentPlayer: { userId } as Player });
        console.log("🔧 Set currentPlayer with userId:", userId);

        socketService.on("user-registered", () => {
          set({ isConnected: true });
          console.log("✅ User registered with socket");
        });

        socketService.on("connected", () => {
          set({ isConnected: true });
        });

        socketService.on<GameRoom>("room-created", (room) => {
          get().updateFromBackend(room);
          set({ isHost: true, gamePhase: "card-selection" });
          get().generateCards();
        });

        socketService.on<GameRoom>("room-joined", (room) => {
          get().updateFromBackend(room);
        });

        socketService.on<GameRoom>("player-joined", (room) => {
          get().updateFromBackend(room);
        });

        socketService.on<{ userId: string; room: GameRoom | null }>(
          "player-left",
          (data) => {
            if (data.room) {
              get().updateFromBackend(data.room);
            } else {
              get().resetAllState();
            }
          },
        );

        socketService.on<GameRoom>("card-selected", (room) => {
          get().updateFromBackend(room);
        });

        socketService.on<GameRoom>("player-ready", (room) => {
          get().updateFromBackend(room);
        });

        socketService.on<GameRoom>("game-started", (room) => {
          get().updateFromBackend(room);
          set({
            isGameActive: true,
            gameStartTime: Date.now(),
            gamePhase: "playing",
          });

          if (get().isHost) {
            get().startAutoCall();
          }
        });

        socketService.on<{ number: number; call: string; sequence: number }>(
          "number-drawn",
          (data) => {
            set((state) => ({
              drawnNumbers: [...state.drawnNumbers, data.number],
              lastCall: data.call,
              totalNumbersCalled: data.sequence,
            }));

            const { currentRoom, currentPlayer } = get();
            if (currentRoom?.settings.autoMarkNumbers && currentPlayer) {
              get().autoMarkNumber(data.number);
            }
          },
        );

        socketService.on<{
          userId: string;
          board: unknown[][];
          bingo: boolean;
          bingoPattern?: string;
          winningCells?: { row: number; col: number }[];
        }>("cell-marked", (data) => {
          const { currentRoom } = get();
          if (!currentRoom) return;

          const updatedPlayers = currentRoom.players.map((p) =>
            p.userId === data.userId
              ? {
                  ...p,
                  board: data.board as Player["board"],
                  bingo: data.bingo,
                  bingoPattern: data.bingoPattern as Player["bingoPattern"],
                  winningCells: data.winningCells,
                }
              : p,
          );

          set({
            currentRoom: { ...currentRoom, players: updatedPlayers },
          });

          if (data.bingo) {
            const winner = updatedPlayers.find((p) => p.userId === data.userId);
            if (winner && !get().winners.some((w) => w.id === winner.id)) {
              set((state) => ({ winners: [...state.winners, winner] }));

              if (get().isHost && !currentRoom.settings.allowMultipleWinners) {
                const duration = Math.floor(
                  (Date.now() - (get().gameStartTime || Date.now())) / 1000,
                );
                socketService.gameWinner(
                  currentRoom.id,
                  winner.userId,
                  winner.username,
                  data.bingoPattern || "line",
                  duration,
                  get().totalNumbersCalled,
                );
              }
            }
          }
        });

        socketService.on<ChatMessage>("chat-message", (message) => {
          const chatMessage: ChatMessage = {
            id: message.id,
            userId: message.userId,
            username: message.user?.username || message.username || "Unknown",
            message: message.message,
            timestamp: message.timestamp,
            type: message.type,
          };

          set((state) => ({
            chatMessages: [...state.chatMessages, chatMessage],
          }));
        });

        socketService.on<{ room: GameRoom }>("game-ended", () => {
          get().stopAutoCall();
          set({
            isGameActive: false,
            gamePhase: "finished",
          });
        });

        socketService.on<GameRoom>("game-paused", (room) => {
          get().updateFromBackend(room);
          get().stopAutoCall();
          set({ isGameActive: false, gamePhase: "paused" });
        });

        socketService.on<GameRoom>("game-resumed", (room) => {
          get().updateFromBackend(room);
          set({ isGameActive: true, gamePhase: "playing" });

          if (get().isHost) {
            get().startAutoCall();
          }
        });

        socketService.on<GameRoom>("game-reset", (room) => {
          get().updateFromBackend(room);
          get().stopAutoCall();
          set({
            drawnNumbers: [],
            lastCall: null,
            winners: [],
            isGameActive: false,
            gameStartTime: null,
            gameDuration: 0,
            gamePhase: "card-selection",
            totalNumbersCalled: 0,
          });
          get().generateCards();
        });

        socketService.on<{ message: string }>("error", (error) => {
          set({ error: error.message });
        });
      },

      createRoom: (name: string, settings: GameSettings, user: User) => {
        const settingsData = {
          name,
          maxPlayers: settings.maxPlayers,
          callInterval: settings.callInterval,
          winningPatterns: settings.winningPatterns,
          allowMultipleWinners: settings.allowMultipleWinners,
          autoMarkNumbers: settings.autoMarkNumbers,
          soundEnabled: settings.soundEnabled,
        };
        socketService.createRoom(user.id, settingsData);
        get().generateCards();
      },

      joinRoom: (roomId: string, user: User) => {
        socketService.joinRoom(user.id, roomId);
      },

      leaveRoom: (userId: string, roomId: string) => {
        socketService.leaveRoom(userId, roomId);
        get().resetAllState();
      },

      selectCard: (cardId: string, userId: string, roomId: string) => {
        const { availableCards } = get();
        const selectedCard = availableCards.find((card) => card.id === cardId);
        if (!selectedCard) return;

        socketService.selectCard(userId, roomId, cardId, selectedCard.board);
      },

      markReady: (userId: string, roomId: string) => {
        const player = get().currentRoom?.players.find(
          (p) => p.userId === userId,
        );
        if (!player || !player.selectedCardId) return;

        socketService.markReady(userId, roomId, !player.isReady);
      },

      startGame: (roomId: string) => {
        socketService.startGame(roomId);
      },

      pauseGame: (roomId: string) => {
        socketService.pauseGame(roomId);
      },

      resumeGame: (roomId: string) => {
        socketService.resumeGame(roomId);
      },

      resetGame: (roomId: string) => {
        socketService.resetGame(roomId);
      },

      drawNumber: () => {
        const { currentRoom, drawnNumbers } = get();
        if (!currentRoom || drawnNumbers.length >= 75 || !get().isHost) return;

        let num: number;
        do {
          num = Math.floor(Math.random() * 75) + 1;
        } while (drawnNumbers.includes(num));

        const call = formatCall(num);
        const sequence = drawnNumbers.length + 1;

        socketService.drawNumber(currentRoom.id, num, call, sequence);
      },

      autoMarkNumber: (num: number) => {
        const { currentRoom, currentPlayer } = get();
        if (!currentRoom || !currentPlayer || currentPlayer.board.length === 0)
          return;

        const newBoard = currentPlayer.board.map((row) =>
          row.map((cell) =>
            cell.value === num ? { ...cell, marked: true } : cell,
          ),
        );

        const bingoResult: BingoResult = checkBingo(
          newBoard,
          currentRoom.settings.winningPatterns,
        );

        socketService.markCell(
          currentPlayer.userId,
          currentRoom.id,
          newBoard,
          bingoResult.hasBingo,
          bingoResult.pattern,
          bingoResult.winningCells,
        );
      },

      markCell: (row: number, col: number, userId: string) => {
        const { currentRoom, currentPlayer, drawnNumbers } = get();
        if (
          !currentRoom ||
          !currentPlayer ||
          currentRoom.gameState !== "playing"
        )
          return;

        const cell = currentPlayer.board[row]?.[col];
        if (!cell) return;

        if (
          cell.value !== "FREE" &&
          !drawnNumbers.includes(cell.value as number)
        ) {
          return;
        }

        const newBoard = currentPlayer.board.map((r, rIndex) =>
          r.map((c, cIndex) => {
            if (rIndex === row && cIndex === col) {
              return { ...c, marked: !c.marked };
            }
            return c;
          }),
        );

        const bingoResult: BingoResult = checkBingo(
          newBoard,
          currentRoom.settings.winningPatterns,
        );

        socketService.markCell(
          userId,
          currentRoom.id,
          newBoard,
          bingoResult.hasBingo,
          bingoResult.pattern,
          bingoResult.winningCells,
        );
      },

      sendChatMessage: (message: string, userId: string, roomId: string) => {
        if (!message.trim()) return;
        socketService.sendChatMessage(userId, roomId, message.trim(), "USER");
      },

      generateCards: () => {
        const cards = generateMultipleCards(5);
        set({ availableCards: cards });
      },

      updateFromBackend: (room: GameRoom) => {
        console.log("📦 updateFromBackend called with room:", room);
        const state = get();
        console.log("📦 Current state.currentPlayer:", state.currentPlayer);
        const user = state.currentPlayer?.userId;
        console.log("📦 userId:", user);

        if (!user) {
          console.log("❌ No userId found, returning early");
          return;
        }
        console.log("✅ Setting currentRoom");
        const currentPlayer =
          room.players.find((p) => p.userId === user) || null;
        const isHost = room.hostId === user;

        const playersWithCards = room.players.filter((p) => p.selectedCardId);
        const readyPlayers = playersWithCards.filter((p) => p.isReady);
        const allReady =
          playersWithCards.length > 0 &&
          playersWithCards.length === readyPlayers.length;
        const canStart = allReady && playersWithCards.length >= 2;

        let gamePhase: GameState["gamePhase"] = "lobby";
        if (room.gameState === "playing") gamePhase = "playing";
        else if (room.gameState === "paused") gamePhase = "paused";
        else if (room.gameState === "finished") gamePhase = "finished";
        else if (canStart) gamePhase = "waiting-for-players";
        else gamePhase = "card-selection";

        set({
          currentRoom: room,
          currentPlayer,
          isHost,
          canStart,
          allPlayersReady: allReady,
          gamePhase,
        });
      },

      startAutoCall: () => {
        const { currentRoom, isGameActive, isHost } = get();
        if (!currentRoom || !isGameActive || !isHost) return;

        get().stopAutoCall();

        const timer = window.setInterval(() => {
          const state = get();
          if (state.isGameActive && state.drawnNumbers.length < 75) {
            get().drawNumber();
          } else {
            get().stopAutoCall();
          }
        }, currentRoom.settings.callInterval * 1000);

        set({ autoCallTimer: timer });
        get().startCountdown();
      },

      stopAutoCall: () => {
        const { autoCallTimer } = get();
        if (autoCallTimer) {
          window.clearInterval(autoCallTimer);
          set({ autoCallTimer: null });
        }
        get().stopCountdown();
      },

      startCountdown: () => {
        const { currentRoom } = get();
        if (!currentRoom) return;

        get().stopCountdown();
        set({ countdown: currentRoom.settings.callInterval });

        const timer = window.setInterval(() => {
          const { countdown, isGameActive } = get();
          if (!isGameActive) {
            get().stopCountdown();
            return;
          }

          if (countdown > 0) {
            set({ countdown: countdown - 1 });
          } else {
            get().stopCountdown();
          }
        }, 1000);

        set({ countdownTimer: timer });
      },

      stopCountdown: () => {
        const { countdownTimer } = get();
        if (countdownTimer) {
          window.clearInterval(countdownTimer);
          set({ countdownTimer: null });
        }
      },

      setCountdown: (value: number) => {
        set({ countdown: value });
      },

      updateGameDuration: () => {
        const { gameStartTime } = get();
        if (gameStartTime) {
          const duration = Math.floor((Date.now() - gameStartTime) / 1000);
          set({ gameDuration: duration });
        }
      },

      resetAllState: () => {
        get().stopAutoCall();
        set(initialState);
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: "bingo-game-store",
    },
  ),
);
