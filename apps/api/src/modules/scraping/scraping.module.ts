import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScrapingLog } from './scraping-log.entity';
import { Alert } from '../alerts/alert.entity';
import { AlertDestination } from '../alerts/alert-destination.entity';
import { Flight } from '../flights/flight.entity';
import { Price } from '../flights/price.entity';
import { ScrapingController } from './scraping.controller';
import { ScrapingService } from './scraping.service';
import { ScrapingScheduler } from './scraping.scheduler';
import { CaptchaSolverService } from './captcha/captcha-solver.service';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ScrapingLog, Alert, AlertDestination, Flight, Price]),
    SettingsModule,
  ],
  controllers: [ScrapingController],
  providers: [ScrapingService, ScrapingScheduler, CaptchaSolverService],
  exports: [ScrapingService],
})
export class ScrapingModule {}
