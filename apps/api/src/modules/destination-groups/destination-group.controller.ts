import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  ParseIntPipe,
} from '@nestjs/common';
import { DestinationGroupService } from './destination-group.service';
import { CreateDestinationGroupDto } from './dto/create-destination-group.dto';
import { UpdateDestinationGroupDto } from './dto/update-destination-group.dto';

@Controller('destination-groups')
export class DestinationGroupController {
  constructor(private readonly groupService: DestinationGroupService) {}

  @Get()
  findAll() {
    return this.groupService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.groupService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateDestinationGroupDto) {
    return this.groupService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDestinationGroupDto,
  ) {
    return this.groupService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.groupService.remove(id);
  }
}
