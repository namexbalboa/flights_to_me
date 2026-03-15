import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as cron from 'node-cron';
import { ScrapingService } from './scraping.service';

@Injectable()
export class ScrapingScheduler implements OnModuleInit {
  private readonly logger = new Logger(ScrapingScheduler.name);
  private task: cron.ScheduledTask | null = null;

  constructor(
    private readonly scrapingService: ScrapingService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    const cronExpression =
      this.configService.get<string>('SCRAPING_CRON') || '0 3 * * *';

    this.logger.log(`Scheduling scraping with cron: ${cronExpression}`);

    this.task = cron.schedule(cronExpression, async () => {
      this.logger.log('Cron triggered: starting scraping cycle');
      try {
        const count = await this.scrapingService.executeFullCycle();
        this.logger.log(`Cron complete: processed ${count} alerts`);
      } catch (error) {
        this.logger.error(`Cron scraping failed: ${error}`);
      }
    });
  }
}
