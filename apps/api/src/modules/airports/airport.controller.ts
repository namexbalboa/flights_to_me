import { Controller, Get, Query } from '@nestjs/common';
import { AirportService } from './airport.service';

@Controller('airports')
export class AirportController {
  constructor(private readonly airportService: AirportService) {}

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('type') type?: string,
  ) {
    return this.airportService.findAll(search, type);
  }
}
