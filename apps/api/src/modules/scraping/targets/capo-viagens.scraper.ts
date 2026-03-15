import { Logger } from '@nestjs/common';
import { Page } from 'playwright';
import { ScrapedFlight, ScrapeResult } from './scraper.interface';
import { humanDelay } from '../evasion/human-simulation';
import { takeScreenshot } from '../evasion/screenshot';

const logger = new Logger('CapoViagensScraper');

export async function scrapeCapoViagens(
  page: Page,
  origin: string,
  destination: string,
  departureDate: string,
): Promise<ScrapeResult> {
  const start = Date.now();
  const tag = `${origin}-${destination}`;

  try {
    logger.log(`Scraping CapoViagens: ${origin}->${destination} on ${departureDate}`);

    // 1. Go to Capo Viagens
    await page.goto('https://www.capoviagens.com.br/', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await humanDelay(5000, 8000);

    await takeScreenshot(page, 'capo_viagens', '01_home', tag);

    // 2. Fill origin - placeholder: "Origem"
    const originInput = await page.$('input[placeholder="Origem"]');
    if (!originInput) {
      logger.warn('CapoViagens: origin input not found');
      await takeScreenshot(page, 'capo_viagens', 'error_no_origin', tag);
      return { flights: [], success: false, error: 'Origin input not found', duration_ms: Date.now() - start };
    }

    await originInput.click();
    await humanDelay(300, 600);
    await page.keyboard.type(origin, { delay: 100 });
    await humanDelay(2000, 3000);
    await takeScreenshot(page, 'capo_viagens', '02_origin_typed', tag);

    // Click first autocomplete suggestion - Capo uses div.auto-complete-datails
    const originOption = await page.$('.auto-complete-datails');
    if (originOption) {
      await originOption.click();
      await humanDelay(1000, 2000);
    } else {
      logger.warn('Capo: no origin suggestion found');
      await page.keyboard.press('ArrowDown');
      await humanDelay(200, 400);
      await page.keyboard.press('Enter');
      await humanDelay(1000, 2000);
    }

    await takeScreenshot(page, 'capo_viagens', '03_origin_selected', tag);

    // 3. Fill destination - placeholder: "Destino"
    const destInput = await page.$('input[placeholder="Destino"]');
    if (destInput) {
      await destInput.click();
      await humanDelay(300, 600);
      await page.keyboard.type(destination, { delay: 100 });
      await humanDelay(2000, 3000);
      await takeScreenshot(page, 'capo_viagens', '04_dest_typed', tag);

      const destOption = await page.$('.auto-complete-datails');
      if (destOption) {
        await destOption.click();
        await humanDelay(1000, 2000);
      } else {
        logger.warn('Capo: no dest suggestion found');
        await page.keyboard.press('ArrowDown');
        await humanDelay(200, 400);
        await page.keyboard.press('Enter');
        await humanDelay(1000, 2000);
      }
    }

    await takeScreenshot(page, 'capo_viagens', '05_dest_selected', tag);

    // 4. Fill date - Capo uses react-dates with input#date-start-date (DateInput_input)
    // The input accepts text in DD/MM/YYYY format
    const [year, month, day] = departureDate.split('-');
    const dateFormatted = `${day}/${month}/${year}`;

    const dateInput = await page.$('#date-start-date, input[name="date-start-date"], input[placeholder="Ida"]');
    if (dateInput) {
      await dateInput.click();
      await humanDelay(500, 1000);

      // Clear existing value and type new date
      await page.keyboard.press('Control+a');
      await page.keyboard.type(dateFormatted, { delay: 60 });
      await humanDelay(1000, 1500);

      // Press Enter to confirm the date selection
      await page.keyboard.press('Enter');
      await humanDelay(500, 1000);

      await takeScreenshot(page, 'capo_viagens', '06_date_filled', tag);
      logger.log(`Capo: typed date ${dateFormatted}`);
    } else {
      logger.warn('Capo: date input not found');
      await takeScreenshot(page, 'capo_viagens', '06_no_date_input', tag);
    }

    // 5. Click search button
    const searchBtn = await page.$('button:has-text("Buscar"), button:has-text("buscar"), button[type="submit"], a:has-text("Buscar"), .departure button');
    if (searchBtn) {
      await takeScreenshot(page, 'capo_viagens', '07_before_search', tag);
      await searchBtn.click();
      await humanDelay(8000, 12000);
    }

    await takeScreenshot(page, 'capo_viagens', '08_results_page', tag);

    // 6. Wait for results
    const flights: ScrapedFlight[] = [];

    await page.waitForSelector('[class*="flight"], [class*="result"], [class*="card"], [class*="price"]', {
      timeout: 20000,
    }).catch(() => null);

    await humanDelay(3000, 5000);
    await takeScreenshot(page, 'capo_viagens', '09_results_loaded', tag);

    const cards = await page.$$('[class*="flight"], [class*="result"], [class*="card"], article');
    for (const card of cards.slice(0, 10)) {
      try {
        const text = (await card.textContent()) || '';
        const priceMatch = text.match(/R\$\s*([\d.,]+)/);
        if (!priceMatch) continue;
        const price = parseFloat(priceMatch[1].replace(/\./g, '').replace(',', '.'));
        if (price <= 50 || price > 50000) continue;

        const cardTimes = text.match(/(\d{2}:\d{2})/g) || [];

        let stops = 0;
        if (text.match(/1 parada|1 escala/i)) stops = 1;
        else if (text.match(/2 parada|2 escala/i)) stops = 2;

        flights.push({
          origin_iata: origin,
          destination_iata: destination,
          departure_date: departureDate,
          departure_time: cardTimes[0] || '00:00',
          arrival_time: cardTimes[1] || '00:00',
          airline: 'Unknown',
          stops,
          price,
          currency: 'BRL',
          source: 'capo_viagens',
          agency: 'Capo Viagens',
          booking_url: page.url(),
        });
      } catch { continue; }
    }

    logger.log(`CapoViagens: found ${flights.length} flights`);
    return { flights, success: true, duration_ms: Date.now() - start };
  } catch (error) {
    logger.error(`CapoViagens failed: ${error}`);
    await takeScreenshot(page, 'capo_viagens', 'error', tag).catch(() => {});
    return { flights: [], success: false, error: String(error), duration_ms: Date.now() - start };
  }
}
