import { IsNumber, IsOptional, ValidateIf } from 'class-validator';

export class CreateAlertDestinationDto {
  @IsNumber()
  @IsOptional()
  @ValidateIf((o) => !o.group_id)
  airport_id?: number;

  @IsNumber()
  @IsOptional()
  @ValidateIf((o) => !o.airport_id)
  group_id?: number;
}
