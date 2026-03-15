import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { FlightService } from './flight.service';

@Controller('alerts/:alertId/flights')
export class FlightController {
  constructor(private readonly flightService: FlightService) {}

  @Get()
  findByAlert(@Param('alertId', ParseIntPipe) alertId: number) {
    return this.flightService.findByAlert(alertId);
  }

  @Get('best-price')
  getBestPrice(@Param('alertId', ParseIntPipe) alertId: number) {
    return this.flightService.getBestPrice(alertId);
  }
}
