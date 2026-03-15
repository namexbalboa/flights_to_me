import { test, expect, Page } from '@playwright/test';

const API = process.env.VITE_API_URL || 'http://localhost:5556';
const TS = Date.now().toString(36);

/** Type into an AirportSearch and pick the first dropdown result */
async function pickAirport(page: Page, inputLocator: ReturnType<Page['locator']>, iata: string) {
  await inputLocator.fill(iata);
  const dropdown = page.locator('[data-testid="airport-dropdown"] button').first();
  await dropdown.waitFor({ state: 'visible', timeout: 5000 });
  await dropdown.click();
}

/** Wait for a form input to be populated (React loaded data from API) */
async function waitForInputValue(page: Page, placeholder: string) {
  const input = page.getByPlaceholder(placeholder);
  await expect(input).toBeVisible({ timeout: 5000 });
  // Wait until the value is not empty (API data loaded)
  await page.waitForFunction(
    (ph: string) => {
      const el = document.querySelector(`input[placeholder="${ph}"]`) as HTMLInputElement;
      return el && el.value.length > 0;
    },
    placeholder,
    { timeout: 5000 },
  );
  return input;
}

// ============================================================
// 1. Pages render
// ============================================================

test.describe('Pages render', () => {
  test('Dashboard', async ({ page }) => {
    await page.goto('/#/');
    await expect(page.getByRole('heading', { name: 'Alertas de Passagens' })).toBeVisible();
  });

  test('Groups', async ({ page }) => {
    await page.goto('/#/groups');
    await expect(page.getByRole('heading', { name: 'Grupos de Destino' })).toBeVisible();
  });

  test('Settings', async ({ page }) => {
    await page.goto('/#/settings');
    await expect(page.getByRole('heading', { name: 'Configuracoes' })).toBeVisible();
  });
});

// ============================================================
// 2. CRUD Grupos de Destino (serial - tests depend on each other)
// ============================================================

test.describe.serial('CRUD Grupos', () => {
  const groupName = `GrpE2E_${TS}`;
  const groupNameEdited = `${groupName}_ed`;
  let groupId: number;

  test('Create group', async ({ page }) => {
    await page.goto('/#/groups/new');
    await expect(page.getByRole('heading', { name: 'Novo Grupo' })).toBeVisible();

    await page.getByPlaceholder('Ex: Praias do Nordeste').fill(groupName);
    await page.getByPlaceholder('Destinos de praia no litoral nordestino').fill('Teste E2E');

    // Pick airport from autocomplete
    const searchInput = page.locator('input[placeholder="Buscar aeroporto (IATA ou cidade)..."]');
    await pickAirport(page, searchInput, 'GRU');

    // Verify chip
    await expect(page.locator('span').filter({ hasText: 'GRU' }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByRole('heading', { name: 'Grupos de Destino' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(groupName)).toBeVisible();

    // Fetch ID
    const res = await page.request.get(`${API}/destination-groups`);
    const groups = await res.json();
    groupId = groups.find((g: any) => g.name === groupName)!.id;
  });

  test('Edit group', async ({ page }) => {
    test.skip(!groupId, 'Create failed');

    await page.goto(`/#/groups/${groupId}/edit`);
    await expect(page.getByRole('heading', { name: 'Editar Grupo' })).toBeVisible();

    // Wait for API data to load into the input
    const nameInput = await waitForInputValue(page, 'Ex: Praias do Nordeste');
    await nameInput.fill(groupNameEdited);

    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByRole('heading', { name: 'Grupos de Destino' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(groupNameEdited)).toBeVisible();
  });

  test('Delete group via API and verify UI', async ({ page }) => {
    test.skip(!groupId, 'Create failed');

    await page.request.delete(`${API}/destination-groups/${groupId}`);

    await page.goto('/#/groups');
    await expect(page.getByRole('heading', { name: 'Grupos de Destino' })).toBeVisible();
    await expect(page.getByText(groupNameEdited)).not.toBeVisible();
  });
});

// ============================================================
// 3. CRUD Alertas (serial)
// ============================================================

test.describe.serial('CRUD Alertas', () => {
  const alertName = `AltE2E_${TS}`;
  const alertNameEdited = `${alertName}_ed`;
  let alertId: number;

  test('Create alert via API, verify on dashboard', async ({ page }) => {
    const res = await page.request.post(`${API}/alerts`, {
      data: {
        name: alertName,
        price_limit: 800,
        max_stops: 1,
        origin_ids: [1],
        destinations: [{ group_id: 1 }],
        schedules: [
          { direction: 'outbound', day_of_week: 5, time_start: '18:00', time_end: '23:59' },
          { direction: 'return', day_of_week: 0, time_start: '18:00', time_end: '23:59' },
        ],
      },
    });
    expect(res.ok()).toBeTruthy();
    const alert = await res.json();
    alertId = alert.id;

    await page.goto('/#/');
    await expect(page.getByText(alertName)).toBeVisible({ timeout: 5000 });
  });

  test('View alert detail', async ({ page }) => {
    test.skip(!alertId, 'Create failed');

    await page.goto(`/#/alerts/${alertId}`);
    await expect(page.getByText(alertName)).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Ida')).toBeVisible();
    await expect(page.getByText('Volta')).toBeVisible();
  });

  test('Toggle alert active/inactive', async ({ page }) => {
    test.skip(!alertId, 'Create failed');

    await page.goto(`/#/alerts/${alertId}`);
    await expect(page.getByText(alertName)).toBeVisible({ timeout: 5000 });

    await page.locator('button').filter({ hasText: 'Ativo' }).click();
    await expect(page.locator('button').filter({ hasText: 'Inativo' })).toBeVisible({ timeout: 3000 });

    await page.locator('button').filter({ hasText: 'Inativo' }).click();
    await expect(page.locator('button').filter({ hasText: 'Ativo' })).toBeVisible({ timeout: 3000 });
  });

  test('Edit alert name', async ({ page }) => {
    test.skip(!alertId, 'Create failed');

    await page.goto(`/#/alerts/${alertId}/edit`);
    await expect(page.getByRole('heading', { name: 'Editar Alerta' })).toBeVisible();

    const nameInput = await waitForInputValue(page, 'Ex: SP para Praias do Nordeste');
    await nameInput.fill(alertNameEdited);

    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByRole('heading', { name: 'Alertas de Passagens' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(alertNameEdited)).toBeVisible();
  });

  test('Delete alert', async ({ page }) => {
    test.skip(!alertId, 'Create failed');
    page.on('dialog', (d) => d.accept());

    await page.goto(`/#/alerts/${alertId}`);
    await expect(page.getByText(alertNameEdited)).toBeVisible({ timeout: 5000 });

    await page.locator('button').filter({ has: page.locator('.lucide-trash-2') }).click();
    await expect(page.getByRole('heading', { name: 'Alertas de Passagens' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(alertNameEdited)).not.toBeVisible();
  });
});

// ============================================================
// 4. Settings
// ============================================================

test.describe.serial('Settings', () => {
  test('Update scraping interval', async ({ page }) => {
    await page.goto('/#/settings');
    await expect(page.getByRole('heading', { name: 'Configuracoes' })).toBeVisible();

    // Wait for API data to load
    const intervalInput = page.locator('input[type="number"]');
    await expect(intervalInput).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(1000); // wait for settings API

    await intervalInput.fill('45');
    await page.getByRole('button', { name: 'Salvar' }).click();

    await expect(page.getByText('Salvo com sucesso!')).toBeVisible({ timeout: 5000 });
  });

  test('Verify persisted and restore', async ({ page }) => {
    await page.goto('/#/settings');
    const intervalInput = page.locator('input[type="number"]');
    await expect(intervalInput).toHaveValue('45', { timeout: 5000 });

    // Restore
    await intervalInput.fill('30');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByText('Salvo com sucesso!')).toBeVisible({ timeout: 5000 });
  });
});
