import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alert } from './alert.entity';
import { AlertDestination } from './alert-destination.entity';
import { AlertSchedule } from './alert-schedule.entity';
import { AlertController } from './alert.controller';
import { AlertService } from './alert.service';
import { AirportModule } from '../airports/airport.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Alert, AlertDestination, AlertSchedule]),
    AirportModule,
  ],
  controllers: [AlertController],
  providers: [AlertService],
  exports: [AlertService],
})
export class AlertModule {}
