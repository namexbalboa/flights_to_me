import {
  IsString,
  IsNumber,
  IsInt,
  IsArray,
  ValidateNested,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateAlertDestinationDto } from './create-alert-destination.dto';
import { CreateAlertScheduleDto } from './create-alert-schedule.dto';

export class CreateAlertDto {
  @IsString()
  name: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price_limit: number;

  @IsInt()
  @Min(0)
  @Max(2)
  max_stops: number;

  @IsArray()
  @IsInt({ each: true })
  origin_ids: number[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateAlertDestinationDto)
  destinations: CreateAlertDestinationDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateAlertScheduleDto)
  schedules: CreateAlertScheduleDto[];
}
