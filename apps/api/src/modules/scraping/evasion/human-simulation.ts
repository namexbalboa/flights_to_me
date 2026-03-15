import { Page } from 'playwright';

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export async function humanDelay(min = 800, max = 3000): Promise<void> {
  const ms = randomBetween(min, max);
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function smoothScroll(page: Page): Promise<void> {
  const scrollAmount = randomBetween(200, 600);
  const steps = randomBetween(3, 6);
  const stepSize = Math.floor(scrollAmount / steps);

  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, stepSize);
    await humanDelay(100, 300);
  }
}

export async function randomMouseMove(page: Page): Promise<void> {
  const x = randomBetween(100, 800);
  const y = randomBetween(100, 500);
  await page.mouse.move(x, y, { steps: randomBetween(5, 15) });
}

export async function simulateHumanBehavior(page: Page): Promise<void> {
  await randomMouseMove(page);
  await humanDelay(500, 1500);
  await smoothScroll(page);
  await humanDelay(300, 800);
}
