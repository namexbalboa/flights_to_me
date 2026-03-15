import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Flight } from './flight.entity';
import { Price } from './price.entity';
import { FlightController } from './flight.controller';
import { FlightService } from './flight.service';

@Module({
  imports: [TypeOrmModule.forFeature([Flight, Price])],
  controllers: [FlightController],
  providers: [FlightService],
  exports: [FlightService],
})
export class FlightModule {}
