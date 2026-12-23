import { mobileLayoutIssues } from './mobileChecks.ts';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { ADMIN_USER, apiSuccess, BOOKING_EMPLOYEE, fulfillJson, installApiRoute, SALES_CAMPAIGN } from './support.ts';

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
      '/campagnes': new URL(page.url()).pathname === '/operations/commandes'
        ? [{ ...SALES_CAMPAIGN, nom_campagne: 'Assurances régionales du Grand Ouest - Camille MARTIN-DUPONT' }]
        : [],
      '/ventes': [],
      '/prospects': [],
      '/prospects/count': { total: 0 },
    };
    if (!(request.path in data)) return false;
    await fulfillJson(route, apiSuccess(data[request.path]));
    return true;
  }, []);
});

async function checkLayout(page: Page) {
  await expect.poll(() => page.evaluate(mobileLayoutIssues)).toEqual([]);
}

for (const [path, selector] of [
  ['/operations/employes', '.agentsList__controls'],
  ['/operations/employes/9', 'fieldset input'],
  ['/operations/employes/details/9', '.agentDetails__personal'],
  ['/operations/commandes', '.commandesList__email-legend'],
  ['/operations/qualite/ecoutes', '.qualiteEcoutes__header'],
  ['/operations/postes/new', '.posteForm__swatch'],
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

test('les actions du panier restent visibles avec un libellé long', async ({ page }) => {
  await page.route('**/api/paniers**', route => fulfillJson(route, apiSuccess([{
    id_panier: 13, label: 'Prestations de développement commercial auprès des entreprises',
    origine: 'Catalogue régional', actif: true, prix_ht: 12345,
  }])));
  await page.goto('/paniers');
  const card = page.locator('.paniersList__dropdown');
  await expect(card).toBeVisible();
  for (const width of [320, 420, 768, 820]) {
    await page.setViewportSize({ width, height: 740 });
    await checkLayout(page);
    await card.scrollIntoViewIfNeeded();
    for (const title of ['Gérer les produits', 'Modifier', 'Supprimer']) {
      await expect(card.getByTitle(title)).toBeInViewport({ ratio: 1 });
    }
  }
});

test('la navigation complète tient dès la sortie du menu mobile', async ({ page }) => {
  const permissions = { ...ADMIN_USER.poste.permissions, documentation: { enabled: true, subsections: ['documentation-consultation'] } };
  await page.route('**/api/auth/me', route => fulfillJson(route, apiSuccess({
    ...ADMIN_USER, poste: { ...ADMIN_USER.poste, permissions },
  })));
  await page.goto('/operations/employes/9');
  await expect(page.locator('fieldset input').first()).toBeVisible();
  for (const width of [1025, 1100, 1280, 1331, 1440]) {
    await page.setViewportSize({ width, height: 740 });
    const nav = page.locator('#subNav');
    await expect(nav.getByRole('button', { name: 'Documentation' })).toBeVisible();
    await expect.poll(() => nav.evaluate(element => [...element.querySelectorAll('button')]
      .filter(button => button.getBoundingClientRect().right > document.documentElement.clientWidth ||
        button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1)
      .map(button => button.innerText))).toEqual([]);
  }
});
