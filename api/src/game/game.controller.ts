import {
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetUser } from '../auth/decorators/get-user.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GameService } from './game.service';

@ApiTags('game')
@Controller('game')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get('rooms')
  @ApiOperation({ summary: 'Get all active game rooms' })
  @ApiResponse({ status: 200, description: 'Returns all active rooms' })
  async getActiveRooms() {
    return this.gameService.getActiveRooms();
  }

  @Get('rooms/:id')
  @ApiOperation({ summary: 'Get room by ID' })
  @ApiParam({ name: 'id', description: 'Room ID' })
  @ApiResponse({ status: 200, description: 'Returns room details' })
  @ApiResponse({ status: 404, description: 'Room not found' })
  async getRoom(@Param('id') id: string) {
    return this.gameService.getRoom(id);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get global game history' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of records to return',
  })
  @ApiResponse({ status: 200, description: 'Returns game history' })
  async getGameHistory(
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.gameService.getGameHistory(limit);
  }

  @Get('history/user/:userId')
  @ApiOperation({ summary: 'Get game history for specific user' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of records to return',
  })
  @ApiResponse({ status: 200, description: 'Returns user game history' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserGameHistory(
    @Param('userId') userId: string,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.gameService.getUserGameHistory(userId, limit);
  }

  @Get('stats/user/:userId')
  @ApiOperation({ summary: 'Get user statistics' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'Returns user stats' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserStats(@Param('userId') userId: string) {
    return this.gameService.getUserStats(userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('history/me')
  @ApiOperation({ summary: 'Get authenticated user game history' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of records to return',
  })
  @ApiResponse({ status: 200, description: 'Returns user game history' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMyGameHistory(
    @GetUser('sub') userId: string,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.gameService.getUserGameHistory(userId, limit);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('stats/me')
  @ApiOperation({ summary: 'Get authenticated user statistics' })
  @ApiResponse({ status: 200, description: 'Returns user stats' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMyStats(@GetUser('sub') userId: string) {
    return this.gameService.getUserStats(userId);
  }
}
