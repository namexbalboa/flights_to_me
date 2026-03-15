import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { ScrapingLog } from './scraping-log.entity';
import { Alert } from '../alerts/alert.entity';
import { Flight } from '../flights/flight.entity';
import { Price } from '../flights/price.entity';
import { Airport } from '../airports/airport.entity';
import { ScrapingStatus } from '../../shared/enums/scraping-status.enum';
import { Direction } from '../../shared/enums/direction.enum';
import { getRandomProfile } from './evasion/stealth.config';
import { loadSession, saveSession } from './evasion/session-manager';
import { humanDelay } from './evasion/human-simulation';
import { scrapeGoogleFlights } from './targets/google-flights.scraper';
import { scrapeCapoViagens } from './targets/capo-viagens.scraper';
import { scrapeCvc } from './targets/cvc.scraper';
import { scrapeVoopter } from './targets/voopter.scraper';
import { SettingsService } from '../settings/settings.service';
import { ScrapedFlight, ScrapeResult } from './targets/scraper.interface';

type ScraperFn = (page: Page, origin: string, dest: string, date: string) => Promise<ScrapeResult>;

const SCRAPERS: { name: string; fn: ScraperFn }[] = [
  { name: 'google_flights', fn: scrapeGoogleFlights },
  { name: 'cvc', fn: scrapeCvc },
  { name: 'voopter', fn: scrapeVoopter },
  { name: 'capo_viagens', fn: scrapeCapoViagens },
];

// Aeroportos da mesma cidade agrupados por código de busca meta-search
// Ex: GRU, CGH, VCP -> "SAO" (todos de SP), GIG, SDU -> "RIO"
const CITY_CODES: Record<string, string> = {
  GRU: 'SAO', CGH: 'SAO', VCP: 'SAO',
  GIG: 'RIO', SDU: 'RIO',
};

/** Converte IATA individual para código de cidade quando disponível */
function toCityCode(iata: string): string {
  return CITY_CODES[iata] || iata;
}

/** Deduplica origens/destinos após converter para city codes */
function deduplicateByCityCode(iatas: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const iata of iatas) {
    const code = toCityCode(iata);
    if (!seen.has(code)) {
      seen.add(code);
      result.push(code);
    }
  }
  return result;
}

@Injectable()
export class ScrapingService {
  private readonly logger = new Logger(ScrapingService.name);
  private isRunning = false;

  constructor(
    @InjectRepository(ScrapingLog)
    private readonly logRepo: Repository<ScrapingLog>,
    @InjectRepository(Alert)
    private readonly alertRepo: Repository<Alert>,
    @InjectRepository(Flight)
    private readonly flightRepo: Repository<Flight>,
    @InjectRepository(Price)
    private readonly priceRepo: Repository<Price>,
    private readonly configService: ConfigService,
    private readonly settingsService: SettingsService,
  ) {}

  async getLogs(limit = 50): Promise<ScrapingLog[]> {
    return this.logRepo.find({
      order: { executed_at: 'DESC' },
      take: limit,
      relations: ['alert'],
    });
  }

  async runManual(): Promise<{ message: string; alertsProcessed: number }> {
    if (this.isRunning) {
      return { message: 'Scraping already in progress', alertsProcessed: 0 };
    }

    const count = await this.executeFullCycle();
    return { message: 'Scraping completed', alertsProcessed: count };
  }

  async runSingleAlert(alertId: number): Promise<{ message: string; flights_found: number }> {
    const alert = await this.alertRepo.findOne({
      where: { id: alertId },
      relations: [
        'origins',
        'destinations',
        'destinations.airport',
        'destinations.group',
        'destinations.group.airports',
        'schedules',
      ],
    });

    if (!alert) return { message: 'Alert not found', flights_found: 0 };
    if (!alert.is_active) return { message: 'Alert is inactive', flights_found: 0 };

    this.logger.log(`Running single alert: "${alert.name}" (id=${alertId})`);
    await this.processAlert(alert, true);
    return { message: `Scraping completed for "${alert.name}"`, flights_found: 0 };
  }

  async executeFullCycle(): Promise<number> {
    if (this.isRunning) {
      this.logger.warn('Scraping cycle already running, skipping');
      return 0;
    }

    this.isRunning = true;
    this.logger.log('Starting scraping cycle');

    try {
      const alerts = await this.alertRepo.find({
        where: { is_active: true },
        relations: [
          'origins',
          'destinations',
          'destinations.airport',
          'destinations.group',
          'destinations.group.airports',
          'schedules',
        ],
      });

      if (alerts.length === 0) {
        this.logger.log('No active alerts found');
        return 0;
      }

      let intervalMinutes = 30;
      try {
        const val = await this.settingsService.getValue('scraping_interval_minutes');
        intervalMinutes = parseInt(val, 10) || 30;
      } catch {
        // Use default
      }

      this.logger.log(
        `Processing ${alerts.length} alerts with ${intervalMinutes}min interval`,
      );

      for (let i = 0; i < alerts.length; i++) {
        const alert = alerts[i];
        await this.processAlert(alert);

        // Wait between alerts (except after the last one)
        if (i < alerts.length - 1) {
          this.logger.log(
            `Waiting ${intervalMinutes} minutes before next alert...`,
          );
          await new Promise((r) =>
            setTimeout(r, intervalMinutes * 60 * 1000),
          );
        }
      }

      this.logger.log(`Scraping cycle complete. Processed ${alerts.length} alerts`);
      return alerts.length;
    } finally {
      this.isRunning = false;
    }
  }

  private async processAlert(alert: Alert, manual = false): Promise<void> {
    this.logger.log(`Processing alert: "${alert.name}" (id=${alert.id}) [${manual ? 'manual' : 'scheduled'}]`);
    const start = Date.now();

    const rawOrigins = alert.origins.map((o) => o.iata_code);
    const rawDestinations = this.resolveDestinations(alert).map((d) => d.iata_code);
    const allDates = this.generateWeekendDates(alert);

    if (rawDestinations.length === 0 || allDates.length === 0) {
      this.logger.warn(`Alert ${alert.id}: no destinations or dates to search`);
      return;
    }

    // Deduplicate by city code: GRU+CGH+VCP -> SAO
    const originCodes = deduplicateByCityCode(rawOrigins);
    const destCodes = deduplicateByCityCode(rawDestinations);

    // Manual run: only next weekend. Scheduled: all 8 weekends
    const dates = manual ? allDates.slice(0, 1) : allDates;

    this.logger.log(
      `Alert ${alert.id}: origins=[${originCodes}] dests=[${destCodes}] dates=${dates.length} scrapers=${SCRAPERS.length} = ${originCodes.length * destCodes.length * dates.length * SCRAPERS.length} total searches`,
    );

    const headless = this.configService.get<string>('SCRAPING_HEADLESS') !== 'false';
    let browser: Browser | null = null;
    let totalFlights = 0;

    try {
      browser = await chromium.launch({ headless });
      const profile = getRandomProfile();

      for (const date of dates) {
        for (const origin of originCodes) {
          for (const dest of destCodes) {
            this.logger.log(`--- ${origin}->${dest} on ${date} ---`);

            const flightsFound = await this.scrapeOnePair(
              browser,
              profile,
              alert,
              origin,
              dest,
              date,
              manual,
            );
            totalFlights += flightsFound;

            if (!manual) {
              const delayMin = this.configService.get<number>('SCRAPING_DELAY_MIN_MS') || 800;
              const delayMax = this.configService.get<number>('SCRAPING_DELAY_MAX_MS') || 3000;
              await humanDelay(delayMin, delayMax);
            }
          }
        }
      }

      const elapsed = Math.round((Date.now() - start) / 1000);
      this.logger.log('='.repeat(60));
      this.logger.log(
        `RESUMO "${alert.name}": ${totalFlights} voos salvos no banco em ${elapsed}s`,
      );
      this.logger.log('='.repeat(60));

      await this.logRepo.save(
        this.logRepo.create({
          alert_id: alert.id,
          source: 'all',
          status: ScrapingStatus.SUCCESS,
          message: `${totalFlights} voos salvos em ${elapsed}s`,
          duration_ms: Date.now() - start,
          flights_found: totalFlights,
          executed_at: new Date(),
        }),
      );
    } catch (error) {
      this.logger.error(`Alert ${alert.id} scraping failed: ${error}`);
      await this.logRepo.save(
        this.logRepo.create({
          alert_id: alert.id,
          source: 'all',
          status: ScrapingStatus.ERROR,
          message: String(error),
          duration_ms: Date.now() - start,
          flights_found: 0,
          executed_at: new Date(),
        }),
      );
    } finally {
      if (browser) await browser.close();
    }
  }

  private async scrapeOnePair(
    browser: Browser,
    profile: ReturnType<typeof getRandomProfile>,
    alert: Alert,
    origin: string,
    destination: string,
    date: string,
    manual = false,
  ): Promise<number> {
    let totalFlights = 0;

    for (let i = 0; i < SCRAPERS.length; i++) {
      const scraper = SCRAPERS[i];
      const tag = `[${i + 1}/${SCRAPERS.length} ${scraper.name}]`;
      this.logger.log(`${tag} Iniciando busca ${origin}->${destination} em ${date}`);
      try {
        let storageState: any;
        try {
          storageState = await loadSession(scraper.name);
        } catch {
          storageState = undefined;
        }
        const context: BrowserContext = await browser.newContext({
          userAgent: profile.userAgent,
          viewport: profile.viewport,
          locale: profile.locale,
          timezoneId: profile.timezoneId,
          storageState: storageState || undefined,
        });

        const page: Page = await context.newPage();
        const result: ScrapeResult = await scraper.fn(page, origin, destination, date);

        if (result.success) {
          this.logger.log(`${tag} Scraper retornou ${result.flights.length} voos em ${result.duration_ms}ms`);

          if (result.flights.length === 0) {
            this.logger.warn(`${tag} ZERO RESULTADOS - verificar seletores ou se o site carregou`);
          } else {
            // Log prices found
            const prices = result.flights.map((f) => f.price).sort((a, b) => a - b);
            this.logger.log(`${tag} Precos encontrados: ${prices.map((p) => `R$${p}`).join(', ')}`);
          }

          const saved = await this.saveFlights(alert, result.flights);
          if (result.flights.length > 0) {
            this.logger.log(
              `${tag} Salvos: ${saved}/${result.flights.length} ` +
              `(${result.flights.length - saved} descartados por filtro de preco/horario/escalas)`,
            );
          }
          totalFlights += saved;
        } else {
          this.logger.error(`${tag} FALHOU: ${result.error}`);
        }

        await saveSession(context, scraper.name);
        await context.close();

        this.logRepo.save(
          this.logRepo.create({
            alert_id: alert.id,
            source: scraper.name,
            status: result.success ? ScrapingStatus.SUCCESS : ScrapingStatus.ERROR,
            message: result.error || `${result.flights.length} results`,
            duration_ms: result.duration_ms,
            flights_found: result.flights.length,
            executed_at: new Date(),
          }),
        );
      } catch (error) {
        this.logger.error(`${tag} CRASH: ${error}`);
      }
      this.logger.log(`${tag} Finalizado`);

      // Delay between scrapers (skip on manual)
      if (!manual) {
        const delayMin = this.configService.get<number>('SCRAPING_DELAY_MIN_MS') || 800;
        const delayMax = this.configService.get<number>('SCRAPING_DELAY_MAX_MS') || 3000;
        await humanDelay(delayMin, delayMax);
      }
    }

    return totalFlights;
  }

  private async saveFlights(
    alert: Alert,
    scrapedFlights: ScrapedFlight[],
  ): Promise<number> {
    let saved = 0;
    let skippedPrice = 0;
    let skippedStops = 0;
    let skippedTime = 0;

    for (const sf of scrapedFlights) {
      // Check price limit
      if (sf.price > Number(alert.price_limit)) { skippedPrice++; continue; }

      // Check max stops
      if (sf.stops > alert.max_stops) { skippedStops++; continue; }

      // Check time window
      if (!this.isInTimeWindow(alert, sf)) { skippedTime++; continue; }

      // Find or create flight
      let flight = await this.flightRepo.findOne({
        where: {
          alert_id: alert.id,
          origin_iata: sf.origin_iata,
          destination_iata: sf.destination_iata,
          departure_date: sf.departure_date,
          departure_time: sf.departure_time,
          source: sf.source,
        } as any,
      });

      if (!flight) {
        // Determine direction based on origins
        const originIatas = alert.origins.map((o) => o.iata_code);
        const direction = originIatas.includes(sf.origin_iata)
          ? Direction.OUTBOUND
          : Direction.RETURN;

        flight = await this.flightRepo.save(
          this.flightRepo.create({
            alert_id: alert.id,
            origin_iata: sf.origin_iata,
            destination_iata: sf.destination_iata,
            departure_date: sf.departure_date,
            departure_time: sf.departure_time,
            arrival_time: sf.arrival_time,
            airline: sf.airline,
            stops: sf.stops,
            direction,
          }),
        );
      }

      // Save price (always add new price record for tracking)
      await this.priceRepo.save(
        this.priceRepo.create({
          flight_id: flight.id,
          price: sf.price,
          currency: sf.currency,
          source: sf.source,
          agency: sf.agency,
          booking_url: sf.booking_url,
          scraped_at: new Date(),
        }),
      );

      saved++;
    }

    if (skippedPrice + skippedStops + skippedTime > 0) {
      this.logger.log(
        `  Filtros: ${skippedPrice} acima do preco limite, ` +
        `${skippedStops} com muitas escalas, ${skippedTime} fora da janela de horario`,
      );
    }

    return saved;
  }

  private isInTimeWindow(alert: Alert, flight: ScrapedFlight): boolean {
    if (!alert.schedules || alert.schedules.length === 0) return true;

    const depDate = new Date(flight.departure_date);
    const dayOfWeek = depDate.getDay(); // 0=Sunday

    const matching = alert.schedules.filter(
      (s) => s.day_of_week === dayOfWeek,
    );

    if (matching.length === 0) return false;

    const depTime = flight.departure_time;
    return matching.some((s) => {
      if (s.time_start <= s.time_end) {
        return depTime >= s.time_start && depTime <= s.time_end;
      }
      // Wraps midnight
      return depTime >= s.time_start || depTime <= s.time_end;
    });
  }

  private resolveDestinations(alert: Alert): Airport[] {
    const airports: Airport[] = [];
    const seen = new Set<string>();

    for (const dest of alert.destinations) {
      if (dest.airport) {
        if (!seen.has(dest.airport.iata_code)) {
          airports.push(dest.airport);
          seen.add(dest.airport.iata_code);
        }
      } else if (dest.group?.airports) {
        for (const a of dest.group.airports) {
          if (!seen.has(a.iata_code)) {
            airports.push(a);
            seen.add(a.iata_code);
          }
        }
      }
    }

    return airports;
  }

  /**
   * Generate 1 date per week for the next 8 weeks.
   * Uses the FIRST outbound day configured (e.g., Friday or Saturday).
   * Returns 8 dates max (one per weekend).
   */
  private generateWeekendDates(alert: Alert): string[] {
    const dates: string[] = [];
    const now = new Date();
    const maxWeeks = 8;

    // Get outbound days (e.g., Friday=5, Saturday=6)
    const outboundDays = alert.schedules
      .filter((s) => s.direction === Direction.OUTBOUND)
      .map((s) => s.day_of_week);

    // Pick the earliest outbound day as the search date (e.g., Friday)
    const searchDay = outboundDays.length > 0
      ? Math.min(...outboundDays)
      : 6; // Default to Saturday

    // Find the next occurrence of searchDay
    const d = new Date(now);
    while (d.getDay() !== searchDay) {
      d.setDate(d.getDate() + 1);
    }

    // Generate 8 weekly dates
    for (let week = 0; week < maxWeeks; week++) {
      dates.push(d.toISOString().split('T')[0]);
      d.setDate(d.getDate() + 7);
    }

    this.logger.log(`Generated ${dates.length} search dates: ${dates.join(', ')}`);
    return dates;
  }
}
