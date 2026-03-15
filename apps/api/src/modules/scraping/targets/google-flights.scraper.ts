import { Logger } from '@nestjs/common';
import { Page } from 'playwright';
import { ScrapedFlight, ScrapeResult } from './scraper.interface';
import { simulateHumanBehavior, humanDelay } from '../evasion/human-simulation';
import { takeScreenshot } from '../evasion/screenshot';

const logger = new Logger('GoogleFlightsScraper');

function buildGoogleFlightsUrl(
  origin: string,
  destination: string,
  departureDate: string,
): string {
  // Google Flights URL format: /travel/flights/origin-dest/date
  // e.g., https://www.google.com/travel/flights?q=Flights%20to%20SSA%20from%20GRU%20on%202026-04-10
  const formattedDate = departureDate; // YYYY-MM-DD
  return `https://www.google.com/travel/flights?q=Flights+to+${destination}+from+${origin}+on+${formattedDate}&curr=BRL`;
}

async function extractFlights(
  page: Page,
  origin: string,
  destination: string,
  departureDate: string,
): Promise<ScrapedFlight[]> {
  const flights: ScrapedFlight[] = [];

  try {
    // Wait for results to load
    await page.waitForSelector('[data-testid="result-list"], .gws-flights-results__result-item, li[data-resultid], [jsname="IWWDBc"]', {
      timeout: 15000,
    }).catch(() => null);

    await humanDelay(2000, 4000);
    await simulateHumanBehavior(page);

    // Try multiple selector strategies for Google Flights results
    const results = await page.$$('li[data-resultid], [jsname="IWWDBc"] > div, .pIav2d, [data-testid="result-item"]');

    if (results.length === 0) {
      // Fallback: try to get the "best" price from the page
      const priceElements = await page.$$('[data-gs], .YMlIz, .BVAVmf');
      for (const el of priceElements.slice(0, 5)) {
        const priceText = await el.textContent().catch(() => '');
        const priceMatch = priceText?.match(/R?\$?\s*([\d.,]+)/);
        if (priceMatch) {
          const price = parseFloat(
            priceMatch[1].replace(/\./g, '').replace(',', '.'),
          );
          if (price > 0 && price < 50000) {
            flights.push({
              origin_iata: origin,
              destination_iata: destination,
              departure_date: departureDate,
              departure_time: '00:00',
              arrival_time: '00:00',
              airline: 'Unknown',
              stops: 0,
              price,
              currency: 'BRL',
              source: 'google_flights',
            });
          }
        }
      }
      return flights;
    }

    for (const result of results.slice(0, 10)) {
      try {
        const textContent = (await result.textContent()) || '';

        // Extract price
        const priceMatch = textContent.match(/R?\$?\s*([\d.,]+)/);
        if (!priceMatch) continue;
        const price = parseFloat(
          priceMatch[1].replace(/\./g, '').replace(',', '.'),
        );
        if (price <= 0 || price > 50000) continue;

        // Extract times (HH:MM pattern)
        const times = textContent.match(/(\d{1,2}:\d{2})/g) || [];
        const departureTime = times[0] || '00:00';
        const arrivalTime = times[1] || '00:00';

        // Extract airline
        const airlineEl = await result.$('.sSHqwe, [data-testid="airline-name"], .Ir0Voe');
        const airline = airlineEl
          ? ((await airlineEl.textContent()) || 'Unknown').trim()
          : 'Unknown';

        // Extract stops
        const stopsText = textContent.toLowerCase();
        let stops = 0;
        if (stopsText.includes('1 parada') || stopsText.includes('1 stop')) stops = 1;
        else if (stopsText.includes('2 parada') || stopsText.includes('2 stop')) stops = 2;
        else if (stopsText.includes('escala') && !stopsText.includes('sem escala')) stops = 1;

        flights.push({
          origin_iata: origin,
          destination_iata: destination,
          departure_date: departureDate,
          departure_time: departureTime,
          arrival_time: arrivalTime,
          airline,
          stops,
          price,
          currency: 'BRL',
          source: 'google_flights',
        });
      } catch {
        continue;
      }
    }
  } catch (error) {
    logger.warn(`Error extracting Google Flights results: ${error}`);
  }

  return flights;
}

export async function scrapeGoogleFlights(
  page: Page,
  origin: string,
  destination: string,
  departureDate: string,
): Promise<ScrapeResult> {
  const start = Date.now();

  try {
    const url = buildGoogleFlightsUrl(origin, destination, departureDate);
    logger.log(`Scraping Google Flights: ${origin}->${destination} on ${departureDate}`);

    const tag = `${origin}-${destination}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await humanDelay(3000, 5000);
    await takeScreenshot(page, 'google_flights', 'after_load', tag);

    // Accept cookies if prompted
    const cookieBtn = await page.$('button[aria-label*="ccept"], button[aria-label*="ceitar"], #L2AGLb');
    if (cookieBtn) {
      await cookieBtn.click();
      await humanDelay(1000, 2000);
    }

    const flights = await extractFlights(page, origin, destination, departureDate);
    await takeScreenshot(page, 'google_flights', flights.length > 0 ? 'results' : 'no_results', tag);

    return {
      flights,
      success: true,
      duration_ms: Date.now() - start,
    };
  } catch (error) {
    logger.error(`Google Flights scrape failed: ${error}`);
    await takeScreenshot(page, 'google_flights', 'error', `${origin}-${destination}`).catch(() => {});
    return {
      flights: [],
      success: false,
      error: String(error),
      duration_ms: Date.now() - start,
    };
  }
}
