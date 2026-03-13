import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BingoPattern, GameState } from 'generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGameDto } from './dto/create-game.dto';

@Injectable()
export class GameService {
  constructor(private prisma: PrismaService) {}

  async createRoom(userId: string, createGameDto: CreateGameDto) {
    const room = await this.prisma.gameRoom.create({
      data: {
        name: createGameDto.name,
        hostId: userId,
        maxPlayers: createGameDto.maxPlayers,
        callInterval: createGameDto.callInterval,
        winningPatterns: JSON.stringify(createGameDto.winningPatterns),
        allowMultipleWinners: createGameDto.allowMultipleWinners,
        autoMarkNumbers: createGameDto.autoMarkNumbers,
        soundEnabled: createGameDto.soundEnabled,
        gameState: GameState.WAITING,
      },
      include: { host: true, players: { include: { user: true } } },
    });

    await this.prisma.player.create({
      data: { userId, roomId: room.id },
    });

    return this.getRoom(room.id);
  }

  async joinRoom(userId: string, roomId: string) {
    const room = await this.prisma.gameRoom.findUnique({
      where: { id: roomId },
      include: { players: true },
    });

    if (!room) throw new NotFoundException('Room not found');
    if (room.players.length >= room.maxPlayers) {
      throw new BadRequestException('Room is full');
    }
    if (room.players.some((p) => p.userId === userId)) {
      return this.getRoom(roomId);
    }

    await this.prisma.player.create({
      data: { userId, roomId },
    });

    return this.getRoom(roomId);
  }

  async leaveRoom(userId: string, roomId: string) {
    await this.prisma.player.deleteMany({
      where: { userId, roomId },
    });

    const room = await this.prisma.gameRoom.findUnique({
      where: { id: roomId },
      include: { players: true },
    });

    if (!room) return;

    if (room.players.length === 0) {
      await this.prisma.gameRoom.delete({ where: { id: roomId } });
    } else if (room.hostId === userId && room.players.length > 0) {
      await this.prisma.gameRoom.update({
        where: { id: roomId },
        data: { hostId: room.players[0].userId },
      });
    }
  }

  async getRoom(roomId: string) {
    const room = await this.prisma.gameRoom.findUnique({
      where: { id: roomId },
      include: {
        host: true,
        players: { include: { user: true } },
        drawnNumbers: { orderBy: { sequence: 'asc' } },
        chatMessages: {
          include: { user: true },
          orderBy: { timestamp: 'asc' },
          take: 100,
        },
      },
    });

    if (!room) throw new NotFoundException('Room not found');
    return room;
  }

  async selectCard(
    userId: string,
    roomId: string,
    cardId: string,
    board: any[][],
  ) {
    const player = await this.prisma.player.findFirst({
      where: { userId, roomId },
    });

    if (!player) throw new NotFoundException('Player not found in room');

    return this.prisma.player.update({
      where: { id: player.id },
      data: {
        selectedCardId: cardId,
        board: JSON.stringify(board),
      },
    });
  }

  async markReady(userId: string, roomId: string, isReady: boolean) {
    const player = await this.prisma.player.findFirst({
      where: { userId, roomId },
    });

    if (!player) throw new NotFoundException('Player not found in room');

    return this.prisma.player.update({
      where: { id: player.id },
      data: { isReady },
    });
  }

  async startGame(roomId: string) {
    const room = await this.prisma.gameRoom.findUnique({
      where: { id: roomId },
      include: { players: true },
    });

    if (!room) throw new NotFoundException('Room not found');

    const playersWithCards = room.players.filter((p) => p.selectedCardId);
    const readyPlayers = playersWithCards.filter((p) => p.isReady);

    if (playersWithCards.length < 2) {
      throw new BadRequestException('Need at least 2 players with cards');
    }

    if (playersWithCards.length !== readyPlayers.length) {
      throw new BadRequestException('All players must be ready');
    }

    return this.prisma.gameRoom.update({
      where: { id: roomId },
      data: {
        gameState: GameState.PLAYING,
        gameStartedAt: new Date(),
      },
    });
  }

  async drawNumber(
    roomId: string,
    number: number,
    call: string,
    sequence: number,
  ) {
    await this.prisma.gameRoom.update({
      where: { id: roomId },
      data: {
        lastCallNumber: number,
        lastCallText: call,
      },
    });

    return this.prisma.drawnNumber.create({
      data: { roomId, number, call, sequence },
    });
  }

  async updatePlayerBoard(
    userId: string,
    roomId: string,
    board: any[][],
    bingo: boolean,
    bingoPattern?: string,
    winningCells?: any,
  ) {
    const player = await this.prisma.player.findFirst({
      where: { userId, roomId },
    });

    if (!player) throw new NotFoundException('Player not found in room');

    return this.prisma.player.update({
      where: { id: player.id },
      data: {
        board: JSON.stringify(board),
        bingo,
        bingoPattern: bingoPattern as BingoPattern,
        winningCells: winningCells ? JSON.stringify(winningCells) : null,
        lastActiveAt: new Date(),
      },
    });
  }

  async sendChatMessage(
    userId: string,
    roomId: string,
    message: string,
    type: 'USER' | 'SYSTEM' | 'GAME' = 'USER',
  ) {
    return this.prisma.chatMessage.create({
      data: { userId, roomId, message, type },
      include: { user: true },
    });
  }

  async endGame(
    roomId: string,
    winnerId: string,
    winnerUsername: string,
    pattern: string,
    duration: number,
    numbersCalled: number,
  ) {
    const room = await this.getRoom(roomId);

    await this.prisma.gameRoom.update({
      where: { id: roomId },
      data: {
        gameState: GameState.FINISHED,
        gameEndedAt: new Date(),
      },
    });

    // Update winner stats
    await this.prisma.user.update({
      where: { id: winnerId },
      data: {
        gamesPlayed: { increment: 1 },
        gamesWon: { increment: 1 },
      },
    });

    // Update other players stats
    const otherPlayerIds = room.players
      .filter((p) => p.userId !== winnerId)
      .map((p) => p.userId);

    if (otherPlayerIds.length > 0) {
      await this.prisma.user.updateMany({
        where: { id: { in: otherPlayerIds } },
        data: {
          gamesPlayed: { increment: 1 },
        },
      });
    }

    return this.prisma.gameHistory.create({
      data: {
        roomId,
        roomName: room.name,
        winnerId,
        winnerUsername,
        pattern: pattern as BingoPattern,
        duration,
        totalPlayers: room.players.length,
        numbersCalled,
      },
    });
  }

  async resetGame(roomId: string) {
    await this.prisma.drawnNumber.deleteMany({ where: { roomId } });

    const players = await this.prisma.player.findMany({ where: { roomId } });

    for (const player of players) {
      await this.prisma.player.update({
        where: { id: player.id },
        data: {
          board: '[]',
          selectedCardId: '',
          bingo: false,
          bingoPattern: null,
          winningCells: null,
          isReady: false,
        },
      });
    }

    return this.prisma.gameRoom.update({
      where: { id: roomId },
      data: {
        gameState: GameState.CARD_SELECTION,
        gameStartedAt: null,
        gameEndedAt: null,
        lastCallNumber: null,
        lastCallText: null,
      },
    });
  }

  async pauseGame(roomId: string) {
    return this.prisma.gameRoom.update({
      where: { id: roomId },
      data: { gameState: GameState.PAUSED },
    });
  }

  async resumeGame(roomId: string) {
    return this.prisma.gameRoom.update({
      where: { id: roomId },
      data: { gameState: GameState.PLAYING },
    });
  }

  async getGameHistory(limit: number = 50) {
    return this.prisma.gameHistory.findMany({
      orderBy: { playedAt: 'desc' },
      take: limit,
    });
  }

  async getUserGameHistory(userId: string, limit: number = 50) {
    return this.prisma.gameHistory.findMany({
      where: {
        room: {
          players: {
            some: {
              userId: userId,
            },
          },
        },
      },
      orderBy: { playedAt: 'desc' },
      take: limit,
    });
  }

  async getUserStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        avatar: true,
        gamesPlayed: true,
        gamesWon: true,
        joinedAt: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const winRate =
      user.gamesPlayed > 0
        ? Math.round((user.gamesWon / user.gamesPlayed) * 100)
        : 0;

    return {
      ...user,
      winRate,
    };
  }

  async getActiveRooms() {
    return this.prisma.gameRoom.findMany({
      where: {
        gameState: {
          in: [
            GameState.WAITING,
            GameState.CARD_SELECTION,
            GameState.READY_CHECK,
          ],
        },
      },
      include: {
        host: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        players: {
          select: {
            id: true,
            userId: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
