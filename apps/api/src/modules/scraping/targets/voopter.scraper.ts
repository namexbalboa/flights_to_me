import { Logger } from '@nestjs/common';
import { Page } from 'playwright';
import { ScrapedFlight, ScrapeResult } from './scraper.interface';
import { humanDelay } from '../evasion/human-simulation';
import { takeScreenshot } from '../evasion/screenshot';

const logger = new Logger('VoopterScraper');

export async function scrapeVoopter(
  page: Page,
  origin: string,
  destination: string,
  departureDate: string,
): Promise<ScrapeResult> {
  const start = Date.now();
  const tag = `${origin}-${destination}`;

  try {
    logger.log(`Scraping Voopter: ${origin}->${destination} on ${departureDate}`);

    // 1. Go to Voopter
    await page.goto('https://www.voopter.com.br/', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await humanDelay(5000, 8000);

    // Accept cookies
    const cookieBtn = await page.$('button:has-text("Prosseguir"), button:has-text("Aceitar"), button:has-text("aceitar")');
    if (cookieBtn) {
      await cookieBtn.click();
      await humanDelay(1000, 2000);
    }

    await takeScreenshot(page, 'voopter', '01_home', tag);

    // 2. Fill origin - placeholder: "Partindo de onde?"
    const originInput = await page.$('input[placeholder="Partindo de onde?"]');
    if (!originInput) {
      logger.warn('Voopter: origin input not found');
      await takeScreenshot(page, 'voopter', 'error_no_origin', tag);
      return { flights: [], success: false, error: 'Origin input not found', duration_ms: Date.now() - start };
    }

    await originInput.click();
    await humanDelay(300, 600);
    await page.keyboard.type(origin, { delay: 100 });
    await humanDelay(2000, 3000);
    await takeScreenshot(page, 'voopter', '02_origin_typed', tag);

    // Click first suggestion - Voopter renders divs with text like "São Paulo - (SAO)"
    // Use text matching to find the suggestion
    const originOption = await page.$(`div:text("(${origin})"), div:has-text("${origin}")`);
    if (originOption) {
      const box = await originOption.boundingBox();
      if (box && box.height > 0) {
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await humanDelay(1000, 2000);
      }
    } else {
      logger.warn('Voopter: no origin suggestion found, pressing Enter');
      await page.keyboard.press('ArrowDown');
      await humanDelay(200, 400);
      await page.keyboard.press('Enter');
      await humanDelay(1000, 2000);
    }

    await takeScreenshot(page, 'voopter', '03_origin_selected', tag);

    // 3. Fill destination - placeholder: "Indo para onde?"
    const destInput = await page.$('input[placeholder="Indo para onde?"]');
    if (destInput) {
      await destInput.click();
      await humanDelay(300, 600);
      await page.keyboard.type(destination, { delay: 100 });
      await humanDelay(2000, 3000);
      await takeScreenshot(page, 'voopter', '04_dest_typed', tag);

      const destOption = await page.$(`div:text("(${destination})"), div:has-text("${destination}")`);
      if (destOption) {
        const box = await destOption.boundingBox();
        if (box && box.height > 0) {
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await humanDelay(1000, 2000);
        }
      } else {
        logger.warn('Voopter: no dest suggestion found, pressing Enter');
        await page.keyboard.press('ArrowDown');
        await humanDelay(200, 400);
        await page.keyboard.press('Enter');
        await humanDelay(1000, 2000);
      }
    }

    await takeScreenshot(page, 'voopter', '05_dest_selected', tag);

    // 4. Handle date - Voopter has button with aria-label="Abrir seletor de datas para ida"
    const dateBtn = await page.$('[aria-label="Abrir seletor de datas para ida"]');
    if (dateBtn) {
      await dateBtn.click();
      await humanDelay(2000, 3000);
      await takeScreenshot(page, 'voopter', '06_calendar_open', tag);

      const [, month, day] = departureDate.split('-');
      const dayNum = parseInt(day, 10);

      // Try to find an input field that appeared after opening
      // Voopter calendar uses div.sc-kHpflN for each day cell
      // Each day has: div.sc-kHpflN > div.sc-bcWuly > p with the number
      // Click the outer div (sc-kHpflN) that matches our day
      const dayCells = await page.$$('div.sc-kHpflN');
      let dayClicked = false;
      for (const cell of dayCells) {
        const text = ((await cell.textContent()) || '').trim();
        if (text === String(dayNum)) {
          const box = await cell.boundingBox();
          if (box && box.width > 15 && box.height > 15) {
            await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
            dayClicked = true;
            logger.log(`Voopter: clicked day ${dayNum}`);
            await humanDelay(500, 1000);
            break;
          }
        }
      }

      if (!dayClicked) {
        logger.warn(`Voopter: could not find day ${dayNum} in calendar`);
      }

      await takeScreenshot(page, 'voopter', '06_date_selected', tag);
    } else {
      logger.warn('Voopter: date button not found');
    }

    // 5. Click search
    const searchBtn = await page.$('button:has-text("BUSCAR PASSAGENS"), button:has-text("Buscar"), button[type="submit"]');
    if (searchBtn) {
      await takeScreenshot(page, 'voopter', '07_before_search', tag);
      await searchBtn.click();
      await humanDelay(8000, 12000);
    }

    await takeScreenshot(page, 'voopter', '08_results_page', tag);

    // 6. Extract results - Voopter is a meta-search, shows results from many sites
    const flights: ScrapedFlight[] = [];

    await page.waitForSelector('[class*="flight"], [class*="result"], [class*="card"], [class*="price"]', {
      timeout: 20000,
    }).catch(() => null);

    await humanDelay(5000, 8000);
    await takeScreenshot(page, 'voopter', '09_results_loaded', tag);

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
          source: 'voopter',
          agency: 'Voopter',
          booking_url: page.url(),
        });
      } catch { continue; }
    }

    logger.log(`Voopter: found ${flights.length} flights`);
    return { flights, success: true, duration_ms: Date.now() - start };
  } catch (error) {
    logger.error(`Voopter failed: ${error}`);
    await takeScreenshot(page, 'voopter', 'error', tag).catch(() => {});
    return { flights: [], success: false, error: String(error), duration_ms: Date.now() - start };
  }
}
