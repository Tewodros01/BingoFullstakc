import { IsArray, IsInt, IsString, Max, Min } from 'class-validator';

export class JoinGameDto {
  @IsString()
  roomId!: string;
}

export class MarkCellDto {
  @IsInt()
  @Min(0)
  @Max(4)
  row!: number;

  @IsInt()
  @Min(0)
  @Max(4)
  col!: number;
}

export class SelectCardDto {
  @IsString()
  cardId!: string;

  @IsArray()
  board!: any[][];
}

export class ChatMessageDto {
  @IsString()
  message!: string;
}
