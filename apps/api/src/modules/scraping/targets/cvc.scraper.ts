import { Logger } from '@nestjs/common';
import { Page } from 'playwright';
import { ScrapedFlight, ScrapeResult } from './scraper.interface';
import { humanDelay } from '../evasion/human-simulation';
import { takeScreenshot } from '../evasion/screenshot';

const logger = new Logger('CvcScraper');

export async function scrapeCvc(
  page: Page,
  origin: string,
  destination: string,
  departureDate: string,
): Promise<ScrapeResult> {
  const start = Date.now();
  const tag = `${origin}-${destination}`;

  try {
    logger.log(`Scraping CVC: ${origin}->${destination} on ${departureDate}`);

    // 1. Go to CVC flights page
    await page.goto('https://www.cvc.com.br/passagens-aereas', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await humanDelay(5000, 8000);

    // Accept cookies
    const cookieBtn = await page.$('#onetrust-accept-btn-handler, button:has-text("Aceitar"), button:has-text("aceitar")');
    if (cookieBtn) {
      await cookieBtn.click();
      await humanDelay(1000, 2000);
    }

    await takeScreenshot(page, 'cvc', '01_home', tag);

    // 2. Select "Somente ida" if available
    const soIdaBtn = await page.$('button:has-text("Somente ida"), label:has-text("Somente ida"), [data-testid*="oneway"]');
    if (soIdaBtn) {
      await soIdaBtn.click();
      await humanDelay(500, 1000);
    }

    // 3. Fill origin - placeholder: "De onde você vai sair?"
    const originInput = await page.$('input[placeholder="De onde você vai sair?"]');
    if (!originInput) {
      logger.warn('CVC: origin input not found');
      await takeScreenshot(page, 'cvc', 'error_no_origin', tag);
      return { flights: [], success: false, error: 'Origin input not found', duration_ms: Date.now() - start };
    }

    await originInput.click();
    await humanDelay(300, 600);
    await originInput.fill('');
    await page.keyboard.type(origin, { delay: 80 });
    await humanDelay(2000, 3000);
    await takeScreenshot(page, 'cvc', '02_origin_typed', tag);

    // Click first suggestion
    const originOption = await page.$('.option, [role="option"], [class*="suggestion"] li');
    if (originOption) {
      await originOption.click();
      await humanDelay(1000, 2000);
    } else {
      // Try pressing Enter
      await page.keyboard.press('Enter');
      await humanDelay(1000, 2000);
    }

    await takeScreenshot(page, 'cvc', '03_origin_selected', tag);

    // 4. Fill destination - placeholder: "Para onde você vai?"
    const destInput = await page.$('input[placeholder="Para onde você vai?"]');
    if (destInput) {
      await destInput.click();
      await humanDelay(300, 600);
      await destInput.fill('');
      await page.keyboard.type(destination, { delay: 80 });
      await humanDelay(2000, 3000);
      await takeScreenshot(page, 'cvc', '04_dest_typed', tag);

      const destOption = await page.$('.option, [role="option"], [class*="suggestion"] li');
      if (destOption) {
        await destOption.click();
        await humanDelay(1000, 2000);
      } else {
        await page.keyboard.press('Enter');
        await humanDelay(1000, 2000);
      }
    }

    await takeScreenshot(page, 'cvc', '05_dest_selected', tag);

    // 5. Handle date - CVC chui-datepicker
    // The calendar opens AUTOMATICALLY after selecting destination.
    // DO NOT click the date input - that closes the calendar.
    // Go directly to clicking the day in the already-open calendar.
    const [, , dayStr] = departureDate.split('-');
    const dayNum = parseInt(dayStr, 10);

    await takeScreenshot(page, 'cvc', '06_calendar_auto', tag);

    // Wait for calendar to be visible
    await page.waitForSelector('.chui-datepicker__element-day', { timeout: 5000 }).catch(() => null);

    // The calendar shows current + next month side by side.
    // Days from current month and next month both have .chui-datepicker__element-day
    // We want the FIRST match that is not disabled (skips past days).
    const allDayButtons = await page.$$('.chui-datepicker__element-day');
    let clicked = false;

    for (const btn of allDayButtons) {
      const label = await btn.$('.chui-datepicker__label');
      if (!label) continue;
      const text = ((await label.textContent()) || '').trim();
      if (text !== String(dayNum)) continue;

      // Check if clickable (not disabled/past)
      const isDisabled = await btn.getAttribute('disabled');
      if (isDisabled !== null) continue;

      // Check the button has a reasonable size (not hidden)
      const box = await btn.boundingBox();
      if (!box || box.width < 10) continue;

      // Scroll into view and click with mouse (real user behavior)
      await btn.scrollIntoViewIfNeeded();
      await humanDelay(200, 400);

      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.click(x, y);

      clicked = true;
      logger.log(`CVC: clicked day ${dayNum} at position (${Math.round(x)}, ${Math.round(y)})`);
      await humanDelay(500, 1000);
      break;
    }

    if (!clicked) {
      logger.warn(`CVC: could not find clickable day ${dayNum} in calendar (ida)`);
    }

    await takeScreenshot(page, 'cvc', '06b_ida_selected', tag);

    // 5b. Select return date - CVC expects a second click for volta
    // Calculate return: next Sunday after departure (or +2 days if departure is Friday)
    const depDate = new Date(departureDate + 'T12:00:00');
    const returnDate = new Date(depDate);
    const daysUntilSunday = (7 - depDate.getDay()) % 7;
    returnDate.setDate(depDate.getDate() + (daysUntilSunday === 0 ? 2 : daysUntilSunday));
    const returnDay = returnDate.getDate();

    await humanDelay(500, 1000);

    // Click return day in the still-open calendar
    const returnDayButtons = await page.$$('.chui-datepicker__element-day');
    let returnClicked = false;

    for (const btn of returnDayButtons) {
      const label = await btn.$('.chui-datepicker__label');
      if (!label) continue;
      const text = ((await label.textContent()) || '').trim();
      if (text !== String(returnDay)) continue;

      const isDisabled = await btn.getAttribute('disabled');
      if (isDisabled !== null) continue;

      const box = await btn.boundingBox();
      if (!box || box.width < 10) continue;

      await btn.scrollIntoViewIfNeeded();
      await humanDelay(200, 400);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

      returnClicked = true;
      logger.log(`CVC: clicked return day ${returnDay}`);
      await humanDelay(500, 1000);
      break;
    }

    if (!returnClicked) {
      logger.warn(`CVC: could not find return day ${returnDay}`);
    }

    await takeScreenshot(page, 'cvc', '06c_volta_selected', tag);

    // 6. Click search button
    const searchBtn = await page.$('button:has-text("Buscar"), button:has-text("buscar"), button[type="submit"], a:has-text("Buscar")');
    if (searchBtn) {
      await takeScreenshot(page, 'cvc', '07_before_search', tag);
      await searchBtn.click();
      await humanDelay(8000, 12000);
    }

    await takeScreenshot(page, 'cvc', '08_results_page', tag);

    // 7. Extract results - CVC uses MUI components
    const flights: ScrapedFlight[] = [];

    // Wait for price summary panel or flight cards
    await page.waitForSelector('.cvc-core-844, .cvc-core-833, [class*="MuiButton-label"]', {
      timeout: 20000,
    }).catch(() => null);

    await humanDelay(3000, 5000);
    await takeScreenshot(page, 'cvc', '09_results_loaded', tag);

    // CVC results structure: div.cvc-core-844 contains airline + prices per row
    // Each row: airline name + price buttons (R$ X.XXX)
    // Extract from the structured elements
    const extracted = await page.evaluate(() => {
      const results: { airline: string; price: number; stops: string }[] = [];

      // Method 1: Extract from price summary table (cvc-core-844 rows)
      const rows = document.querySelectorAll('[class*="cvc-core-844"]');
      for (const row of rows) {
        const text = row.textContent || '';
        // Extract airline name (first word before R$)
        const airlineMatch = text.match(/^([A-Za-zÁ-ú\s]+?)R\$/);
        const airline = airlineMatch ? airlineMatch[1].trim() : 'Unknown';

        // Extract all prices in this row
        const prices = text.match(/R\$\s*([\d.,]+)/g) || [];
        for (const p of prices) {
          const val = parseFloat(p.replace(/R\$\s*/, '').replace(/\./g, '').replace(',', '.'));
          if (val > 50 && val < 50000) {
            results.push({ airline, price: val, stops: '' });
          }
        }
      }

      // Method 2: If no structured rows, fallback to all price buttons
      if (results.length === 0) {
        const btns = document.querySelectorAll('[class*="MuiButton-label"]');
        for (const btn of btns) {
          const text = btn.textContent || '';
          const priceMatch = text.match(/R\$\s*([\d.,]+)/);
          if (priceMatch) {
            const val = parseFloat(priceMatch[1].replace(/\./g, '').replace(',', '.'));
            if (val > 50 && val < 50000) {
              results.push({ airline: 'Unknown', price: val, stops: '' });
            }
          }
        }
      }

      return results;
    });

    for (const item of extracted) {
      flights.push({
        origin_iata: origin,
        destination_iata: destination,
        departure_date: departureDate,
        departure_time: '00:00',
        arrival_time: '00:00',
        airline: item.airline,
        stops: 0,
        price: item.price,
        currency: 'BRL',
        source: 'cvc',
        agency: 'CVC',
        booking_url: page.url(),
      });
    }

    logger.log(`CVC: found ${flights.length} flights`);
    return { flights, success: true, duration_ms: Date.now() - start };
  } catch (error) {
    logger.error(`CVC failed: ${error}`);
    await takeScreenshot(page, 'cvc', 'error', tag).catch(() => {});
    return { flights: [], success: false, error: String(error), duration_ms: Date.now() - start };
  }
}
