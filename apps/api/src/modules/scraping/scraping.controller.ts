import { Controller, Get, Post, Param, Query, ParseIntPipe } from '@nestjs/common';
import { ScrapingService } from './scraping.service';

@Controller('scraping')
export class ScrapingController {
  constructor(private readonly scrapingService: ScrapingService) {}

  @Get('logs')
  getLogs(@Query('limit') limit?: string) {
    return this.scrapingService.getLogs(limit ? parseInt(limit, 10) : 50);
  }

  @Post('run')
  run() {
    return this.scrapingService.runManual();
  }

  @Post('run/:alertId')
  runAlert(@Param('alertId', ParseIntPipe) alertId: number) {
    return this.scrapingService.runSingleAlert(alertId);
  }
}
