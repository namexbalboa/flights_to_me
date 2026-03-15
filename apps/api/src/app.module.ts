import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { getDatabaseConfig } from './config/database.config';
import { AirportModule } from './modules/airports/airport.module';
import { DestinationGroupModule } from './modules/destination-groups/destination-group.module';
import { SettingsModule } from './modules/settings/settings.module';
import { AlertModule } from './modules/alerts/alert.module';
import { FlightModule } from './modules/flights/flight.module';
import { ScrapingModule } from './modules/scraping/scraping.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getDatabaseConfig,
    }),
    ScheduleModule.forRoot(),
    AirportModule,
    DestinationGroupModule,
    SettingsModule,
    AlertModule,
    FlightModule,
    ScrapingModule,
  ],
})
export class AppModule {}
