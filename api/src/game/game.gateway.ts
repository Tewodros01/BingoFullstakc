import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';

interface RegisterUserPayload {
  userId: string;
}

interface CreateRoomPayload {
  userId: string;
  settings: {
    name: string;
    maxPlayers: number;
    callInterval: number;
    winningPatterns: string[];
    allowMultipleWinners: boolean;
    autoMarkNumbers: boolean;
    soundEnabled: boolean;
  };
}

interface JoinRoomPayload {
  userId: string;
  roomId: string;
}

interface LeaveRoomPayload {
  userId: string;
  roomId: string;
}

interface SelectCardPayload {
  userId: string;
  roomId: string;
  cardId: string;
  board: any[][];
}

interface MarkReadyPayload {
  userId: string;
  roomId: string;
  isReady: boolean;
}

interface StartGamePayload {
  roomId: string;
}

interface DrawNumberPayload {
  roomId: string;
  number: number;
  call: string;
  sequence: number;
}

interface MarkCellPayload {
  userId: string;
  roomId: string;
  board: any[][];
  bingo: boolean;
  bingoPattern?: string;
  winningCells?: { row: number; col: number }[];
}

interface ChatMessagePayload {
  userId: string;
  roomId: string;
  message: string;
  type?: 'USER' | 'SYSTEM' | 'GAME';
}

interface GameWinnerPayload {
  roomId: string;
  winnerId: string;
  winnerUsername: string;
  pattern: string;
  duration: number;
  numbersCalled: number;
}

interface PauseGamePayload {
  roomId: string;
}

interface ResumeGamePayload {
  roomId: string;
}

interface ResetGamePayload {
  roomId: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  namespace: '/game',
})
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(GameGateway.name);
  private userSockets = new Map<string, string>(); // userId -> socketId
  private socketUsers = new Map<string, string>(); // socketId -> userId

  constructor(private readonly gameService: GameService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    client.emit('connected', { socketId: client.id });
  }

  async handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);

    const userId = this.socketUsers.get(client.id);

    if (userId) {
      this.userSockets.delete(userId);
      this.socketUsers.delete(client.id);

      const rooms = Array.from(client.rooms).filter((r) => r !== client.id);

      for (const roomId of rooms) {
        try {
          await this.gameService.leaveRoom(userId, roomId);

          try {
            const room = await this.gameService.getRoom(roomId);
            this.server.to(roomId).emit('player-left', { userId, room });
          } catch {
            // Room might be deleted
            this.logger.log(`Room ${roomId} no longer exists`);
          }
        } catch (err) {
          this.logger.error(
            `Error handling disconnect for user ${userId}: ${err instanceof Error ? err.message : 'Unknown error'}`,
          );
        }
      }
    }
  }

  @SubscribeMessage('register-user')
  handleRegisterUser(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: RegisterUserPayload,
  ) {
    try {
      const oldSocketId = this.userSockets.get(data.userId);
      if (oldSocketId) {
        this.socketUsers.delete(oldSocketId);
      }

      this.userSockets.set(data.userId, client.id);
      this.socketUsers.set(client.id, data.userId);

      this.logger.log(`User registered: ${data.userId} -> ${client.id}`);
      client.emit('user-registered', {
        userId: data.userId,
        socketId: client.id,
      });
    } catch (err) {
      this.logger.error(
        `Error registering user: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', { message: 'Failed to register user' });
    }
  }

  @SubscribeMessage('create-room')
  async handleCreateRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: CreateRoomPayload,
  ) {
    try {
      const room = await this.gameService.createRoom(
        data.userId,
        data.settings,
      );
      client.join(room.id);
      client.emit('room-created', room);
      this.logger.log(`Room created: ${room.id} by user: ${data.userId}`);
    } catch (err) {
      this.logger.error(
        `Error creating room: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to create room',
        event: 'create-room',
      });
    }
  }

  @SubscribeMessage('join-room')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: JoinRoomPayload,
  ) {
    try {
      const room = await this.gameService.joinRoom(data.userId, data.roomId);
      client.join(data.roomId);
      this.server.to(data.roomId).emit('player-joined', room);
      client.emit('room-joined', room);
      this.logger.log(`User ${data.userId} joined room: ${data.roomId}`);
    } catch (err) {
      this.logger.error(
        `Error joining room: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to join room',
        event: 'join-room',
      });
    }
  }

  @SubscribeMessage('leave-room')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: LeaveRoomPayload,
  ) {
    try {
      await this.gameService.leaveRoom(data.userId, data.roomId);
      client.leave(data.roomId);

      try {
        const room = await this.gameService.getRoom(data.roomId);
        this.server
          .to(data.roomId)
          .emit('player-left', { userId: data.userId, room });
      } catch {
        // Room might be deleted
        this.server
          .to(data.roomId)
          .emit('player-left', { userId: data.userId, room: null });
      }

      this.logger.log(`User ${data.userId} left room: ${data.roomId}`);
    } catch (err) {
      this.logger.error(
        `Error leaving room: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to leave room',
        event: 'leave-room',
      });
    }
  }

  @SubscribeMessage('select-card')
  async handleSelectCard(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: SelectCardPayload,
  ) {
    try {
      await this.gameService.selectCard(
        data.userId,
        data.roomId,
        data.cardId,
        data.board,
      );
      const room = await this.gameService.getRoom(data.roomId);
      this.server.to(data.roomId).emit('card-selected', room);
      this.logger.log(
        `User ${data.userId} selected card in room: ${data.roomId}`,
      );
    } catch (err) {
      this.logger.error(
        `Error selecting card: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to select card',
        event: 'select-card',
      });
    }
  }

  @SubscribeMessage('mark-ready')
  async handleMarkReady(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: MarkReadyPayload,
  ) {
    try {
      await this.gameService.markReady(data.userId, data.roomId, data.isReady);
      const room = await this.gameService.getRoom(data.roomId);
      this.server.to(data.roomId).emit('player-ready', room);
      this.logger.log(
        `User ${data.userId} marked ${data.isReady ? 'ready' : 'not ready'} in room: ${data.roomId}`,
      );
    } catch (err) {
      this.logger.error(
        `Error marking ready: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to mark ready',
        event: 'mark-ready',
      });
    }
  }

  @SubscribeMessage('start-game')
  async handleStartGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: StartGamePayload,
  ) {
    try {
      await this.gameService.startGame(data.roomId);
      const room = await this.gameService.getRoom(data.roomId);
      this.server.to(data.roomId).emit('game-started', room);
      this.logger.log(`Game started in room: ${data.roomId}`);
    } catch (err) {
      this.logger.error(
        `Error starting game: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to start game',
        event: 'start-game',
      });
    }
  }

  @SubscribeMessage('draw-number')
  async handleDrawNumber(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: DrawNumberPayload,
  ) {
    try {
      await this.gameService.drawNumber(
        data.roomId,
        data.number,
        data.call,
        data.sequence,
      );
      this.server.to(data.roomId).emit('number-drawn', {
        number: data.number,
        call: data.call,
        sequence: data.sequence,
      });
      this.logger.log(`Number drawn in room ${data.roomId}: ${data.call}`);
    } catch (err) {
      this.logger.error(
        `Error drawing number: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to draw number',
        event: 'draw-number',
      });
    }
  }

  @SubscribeMessage('mark-cell')
  async handleMarkCell(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: MarkCellPayload,
  ) {
    try {
      await this.gameService.updatePlayerBoard(
        data.userId,
        data.roomId,
        data.board,
        data.bingo,
        data.bingoPattern,
        data.winningCells,
      );
      this.server.to(data.roomId).emit('cell-marked', {
        userId: data.userId,
        board: data.board,
        bingo: data.bingo,
        bingoPattern: data.bingoPattern,
        winningCells: data.winningCells,
      });

      if (data.bingo) {
        this.logger.log(
          `User ${data.userId} got BINGO with pattern ${data.bingoPattern} in room: ${data.roomId}`,
        );
      }
    } catch (err) {
      this.logger.error(
        `Error marking cell: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to mark cell',
        event: 'mark-cell',
      });
    }
  }

  @SubscribeMessage('chat-message')
  async handleChatMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: ChatMessagePayload,
  ) {
    try {
      const message = await this.gameService.sendChatMessage(
        data.userId,
        data.roomId,
        data.message,
        data.type || 'USER',
      );
      this.server.to(data.roomId).emit('chat-message', message);
    } catch (err) {
      this.logger.error(
        `Error sending chat message: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to send message',
        event: 'chat-message',
      });
    }
  }

  @SubscribeMessage('game-winner')
  async handleGameWinner(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: GameWinnerPayload,
  ) {
    try {
      await this.gameService.endGame(
        data.roomId,
        data.winnerId,
        data.winnerUsername,
        data.pattern,
        data.duration,
        data.numbersCalled,
      );
      const room = await this.gameService.getRoom(data.roomId);
      this.server.to(data.roomId).emit('game-ended', { ...data, room });
      this.logger.log(
        `Game ended in room ${data.roomId}. Winner: ${data.winnerUsername}`,
      );
    } catch (err) {
      this.logger.error(
        `Error handling winner: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message:
          err instanceof Error ? err.message : 'Failed to process winner',
        event: 'game-winner',
      });
    }
  }

  @SubscribeMessage('pause-game')
  async handlePauseGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: PauseGamePayload,
  ) {
    try {
      await this.gameService.pauseGame(data.roomId);
      const room = await this.gameService.getRoom(data.roomId);
      this.server.to(data.roomId).emit('game-paused', room);
      this.logger.log(`Game paused in room: ${data.roomId}`);
    } catch (err) {
      this.logger.error(
        `Error pausing game: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to pause game',
        event: 'pause-game',
      });
    }
  }

  @SubscribeMessage('resume-game')
  async handleResumeGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: ResumeGamePayload,
  ) {
    try {
      await this.gameService.resumeGame(data.roomId);
      const room = await this.gameService.getRoom(data.roomId);
      this.server.to(data.roomId).emit('game-resumed', room);
      this.logger.log(`Game resumed in room: ${data.roomId}`);
    } catch (err) {
      this.logger.error(
        `Error resuming game: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to resume game',
        event: 'resume-game',
      });
    }
  }

  @SubscribeMessage('reset-game')
  async handleResetGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: ResetGamePayload,
  ) {
    try {
      await this.gameService.resetGame(data.roomId);
      const room = await this.gameService.getRoom(data.roomId);
      this.server.to(data.roomId).emit('game-reset', room);
      this.logger.log(`Game reset in room: ${data.roomId}`);
    } catch (err) {
      this.logger.error(
        `Error resetting game: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
      client.emit('error', {
        message: err instanceof Error ? err.message : 'Failed to reset game',
        event: 'reset-game',
      });
    }
  }

  // Utility method to send system messages
  async sendSystemMessage(roomId: string, message: string) {
    try {
      const systemUserId = 'system';
      await this.gameService.sendChatMessage(
        systemUserId,
        roomId,
        message,
        'SYSTEM',
      );
    } catch (err) {
      this.logger.error(
        `Error sending system message: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
    }
  }
}
