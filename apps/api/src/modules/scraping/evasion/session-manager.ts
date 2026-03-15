import * as fs from 'fs';
import * as path from 'path';
import { BrowserContext } from 'playwright';

const STORAGE_DIR = path.resolve(process.cwd(), '.sessions');

function getSessionPath(source: string): string {
  return path.join(STORAGE_DIR, `${source}-storage.json`);
}

export async function loadSession(
  source: string,
): Promise<object | undefined> {
  const filePath = getSessionPath(source);
  if (fs.existsSync(filePath)) {
    try {
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export async function saveSession(
  context: BrowserContext,
  source: string,
): Promise<void> {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
  const state = await context.storageState();
  fs.writeFileSync(getSessionPath(source), JSON.stringify(state, null, 2));
}
