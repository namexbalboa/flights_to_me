import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DestinationGroup } from './destination-group.entity';
import { DestinationGroupController } from './destination-group.controller';
import { DestinationGroupService } from './destination-group.service';
import { AirportModule } from '../airports/airport.module';

@Module({
  imports: [TypeOrmModule.forFeature([DestinationGroup]), AirportModule],
  controllers: [DestinationGroupController],
  providers: [DestinationGroupService],
  exports: [DestinationGroupService],
})
export class DestinationGroupModule {}
