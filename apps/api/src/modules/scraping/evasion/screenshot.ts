import * as fs from 'fs';
import * as path from 'path';
import { Page } from 'playwright';
import { Logger } from '@nestjs/common';

const logger = new Logger('Screenshot');
const ACTIONS_DIR = path.resolve(process.cwd(), 'actions');
const MAX_FILES = 200;

function ensureDir() {
  if (!fs.existsSync(ACTIONS_DIR)) {
    fs.mkdirSync(ACTIONS_DIR, { recursive: true });
  }
}

/** Remove oldest files when over MAX_FILES */
function rotate() {
  const files = fs
    .readdirSync(ACTIONS_DIR)
    .filter((f) => f.endsWith('.png'))
    .map((f) => ({
      name: f,
      time: fs.statSync(path.join(ACTIONS_DIR, f)).mtimeMs,
    }))
    .sort((a, b) => a.time - b.time);

  const toDelete = files.length - MAX_FILES;
  if (toDelete > 0) {
    for (let i = 0; i < toDelete; i++) {
      fs.unlinkSync(path.join(ACTIONS_DIR, files[i].name));
    }
    logger.log(`Rotated ${toDelete} old screenshots`);
  }
}

/**
 * Take a screenshot and save to actions/ folder with rotation.
 * @param page Playwright page
 * @param source scraper name (e.g. 'google_flights')
 * @param step step description (e.g. 'after_load', 'results', 'error')
 * @param extra optional extra context for filename
 */
export async function takeScreenshot(
  page: Page,
  source: string,
  step: string,
  extra?: string,
): Promise<string | null> {
  try {
    ensureDir();
    rotate();

    const ts = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .replace('T', '_')
      .slice(0, 19);
    const suffix = extra ? `_${extra}` : '';
    const filename = `${ts}_${source}_${step}${suffix}.png`;
    const filepath = path.join(ACTIONS_DIR, filename);

    await page.screenshot({ path: filepath, fullPage: true });
    logger.log(`Screenshot: ${filename}`);
    return filepath;
  } catch (error) {
    logger.warn(`Screenshot failed: ${error}`);
    return null;
  }
}
