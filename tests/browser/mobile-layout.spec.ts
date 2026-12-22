import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { apiSuccess, BOOKING_EMPLOYEE, fulfillJson, installApiRoute } from './support.ts';

test.use({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 568 } });

test.beforeEach(async ({ page }) => {
  await installApiRoute(page, async (route, request) => {
    if (request.method !== 'GET') return false;
    const data: Record<string, unknown> = {
      '/employes/9': { ...BOOKING_EMPLOYEE, adresse: 'Résidence des Lilas', ville: 'La Rochelle' },
      '/employes/9/planning': { assignation: null },
      '/employes/9/stats': {},
      '/employes/9/numero-securite-sociale': { numero_securite_sociale: null },
      '/employes/9/documents': [],
      '/postes': [],
      '/paliers-prime': [],
      '/bookings': [],
      '/campagnes': [],
    };
    if (!(request.path in data)) return false;
    await fulfillJson(route, apiSuccess(data[request.path]));
    return true;
  }, []);
});

async function checkLayout(page: Page) {
  const issues = await page.evaluate(() => {
    const problems: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) problems.push('page');
    for (const element of document.querySelectorAll<HTMLElement>('body *')) {
      if (!element.clientWidth) continue;
      const style = getComputedStyle(element);
      if (element.matches('input:not([type=checkbox],[type=radio]),select,textarea') &&
          parseFloat(style.fontSize) < 16) problems.push('police ' + element.className);
      if (['auto', 'scroll'].includes(style.overflowX) && element.scrollWidth > element.clientWidth + 1 &&
          !element.querySelector('table')) problems.push('défilement ' + element.className);
    }
    return problems;
  });
  expect(issues).toEqual([]);
}

for (const [path, selector] of [
  ['/operations/employes', '.agentsList__controls'],
  ['/operations/employes/9', 'fieldset input'],
  ['/operations/employes/details/9', '.agentDetails__personal'],
  ['/produits', '.produitsList__actions'],
  ['/booking', '.swcDayHeader'],
]) {
  test('mise en page mobile ' + path, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator(selector).first()).toBeVisible();
    for (const width of [320, 390, 768, 1024]) {
      await page.setViewportSize({ width, height: 740 });
      await checkLayout(page);
      if (path === '/booking') {
        await expect(page.locator('.swcNavButton').last()).toBeInViewport({ ratio: 0.99 });
        await expect(page.locator('.swcDayHeader').last()).toBeInViewport({ ratio: 0.99 });
      }
    }
    if (path === '/booking') {
      await page.setViewportSize({ width: 320, height: 740 });
      await page.getByRole('button', { name: 'Mois', exact: true }).tap();
      await expect(page.locator('.smcWeekday').last()).toBeInViewport({ ratio: 0.99 });
      await checkLayout(page);
      await page.getByRole('button', { name: 'Nouveau rendez-vous' }).tap();
      await expect(page.locator('#bookingDate')).toBeVisible();
      await checkLayout(page);
    }
  });
}

test('le menu mobile défile indépendamment et garde sa fermeture accessible', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/operations/employes/9');
  await expect(page.locator('fieldset input').first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 120));
  const position = await page.evaluate(() => scrollY);
  const toggle = page.getByRole('button', { name: 'Menu de navigation' });
  await toggle.tap();
  const menu = page.locator('.mobileMenuContent');
  const last = menu.locator('.mobileNavItem').last();
  await expect(last).not.toBeInViewport();
  await expect(menu).toHaveCSS('overflow-y', 'auto');
  await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
  if (browserName === 'webkit') {
    // Playwright ne simule pas la molette sur WebKit mobile.
    await menu.evaluate(element => element.scrollTo(0, element.scrollHeight));
  } else {
    await menu.hover();
    await page.mouse.wheel(0, 3000);
  }
  await expect(last).toBeInViewport({ ratio: 0.99 });
  await checkLayout(page);
  const close = page.getByRole('button', { name: 'Fermer le menu' });
  await expect(close).toBeInViewport({ ratio: 1 });
  await close.tap();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => scrollY)).toBe(position);
});
