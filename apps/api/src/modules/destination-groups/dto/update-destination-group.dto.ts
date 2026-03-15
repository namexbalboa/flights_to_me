import { PartialType } from '@nestjs/mapped-types';
import { CreateDestinationGroupDto } from './create-destination-group.dto';

export class UpdateDestinationGroupDto extends PartialType(
  CreateDestinationGroupDto,
) {}
