import { IsEnum, IsInt, IsString, Min, Max } from 'class-validator';
import { Direction } from '../../../shared/enums/direction.enum';

export class CreateAlertScheduleDto {
  @IsEnum(Direction)
  direction: Direction;

  @IsInt()
  @Min(0)
  @Max(6)
  day_of_week: number;

  @IsString()
  time_start: string;

  @IsString()
  time_end: string;
}
