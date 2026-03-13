import { IsArray, IsBoolean, IsInt, IsString, Max, Min } from 'class-validator';

export class CreateGameDto {
  @IsString()
  name!: string;

  @IsInt()
  @Min(2)
  @Max(20)
  maxPlayers!: number;

  @IsInt()
  @Min(3)
  @Max(60)
  callInterval!: number;

  @IsArray()
  @IsString({ each: true })
  winningPatterns!: string[];

  @IsBoolean()
  allowMultipleWinners!: boolean;

  @IsBoolean()
  autoMarkNumbers!: boolean;

  @IsBoolean()
  soundEnabled!: boolean;
}
