import { IsString, IsOptional, IsArray, IsNumber } from 'class-validator';

export class CreateDestinationGroupDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  icon?: string;

  @IsArray()
  @IsNumber({}, { each: true })
  airport_ids: number[];
}
