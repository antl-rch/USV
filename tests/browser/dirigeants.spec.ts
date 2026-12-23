import { expect, test } from '@playwright/test';
import { apiSuccess, fulfillJson, installApiRoute } from './support.ts';
test('Dirigeants : seuil, filtres, pagination, fiche fixe et restauration du tableau', async ({
  page,
}) => {
  const requests: string[] = [];
  const items = Array.from({ length: 30 }, (_, i) => ({
    id_dirigeant: i + 1,
    nom_complet: 'Camille Martin ' + (i + 1),
    nb_entreprises_total: 12,
    ville_residence: 'Rochefort',
    actionnaire_majoritaire_statut: 'probable_fort',
    ca_cumule_entreprises: 5010000,
  }));
  const entreprises = items.map((d) => ({
    id_lien: d.id_dirigeant,
    raison_sociale: 'Atelier ' + d.id_dirigeant,
    siren: '123456789',
    fonction: 'Présidente',
    etat_administratif: 'A',
    ca_dernier: 5100000,
    ville_siege: 'Rochefort',
  }));
  await installApiRoute(
    page,
    async (route, req) => {
      if (req.path === '/dirigeants') {
        requests.push(route.request().url());
        await fulfillJson(route, apiSuccess({ total: 60, items }));
      } else if (req.path === '/dirigeants/20')
        await fulfillJson(route, apiSuccess({ ...items[19], entreprises }));
      else if (req.path === '/campagnes')
        await fulfillJson(route, apiSuccess([]));
      else if (req.path === '/prospects/count')
        await fulfillJson(route, apiSuccess({ total: 0 }));
      else return false;
      return true;
    },
    [],
  );
  await page.goto('/operations/prospects');
  await page.getByRole('button', { name: 'Dirigeants', exact: true }).click();
  const input = page.getByRole('searchbox');
  await expect(page.locator('tbody tr')).toHaveCount(30);
  await input.fill('Ma');
  await page.waitForTimeout(400);
  expect(requests.some((r) => r.includes('q=Ma'))).toBe(false);
  await input.fill('Mar');
  await expect.poll(() => requests.at(-1)).toContain('q=Mar');
  await page
    .getByRole('combobox', { name: 'Entreprises' })
    .selectOption('holding');
  const revenue = page.getByRole('combobox', { name: 'CA cumulé' });
  await revenue.selectOption('2-5');
  await expect.poll(() => requests.at(-1)).toContain('ca=2-5');
  await revenue.selectOption('custom');
  await page.getByLabel('CA minimum (€)').fill('2500000');
  await page.getByLabel('CA maximum (€)').fill('100');
  const apply = page.getByRole('button', { name: 'Appliquer' });
  await expect(apply).toBeDisabled();
  await page.getByLabel('CA maximum (€)').fill('6000000');
  await apply.click();
  await expect
    .poll(() => requests.at(-1))
    .toContain('caMin=2500000&caMax=6000000');
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect.poll(() => requests.at(-1)).toContain('page=2');
  const row = page.getByRole('button', { name: 'Camille Martin 20' });
  await row.evaluate((el) =>
    el.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(300);
  await row.click();
  await expect(page.locator('article')).toHaveCount(30);
  await page.evaluate(() =>
    window.scrollTo({ top: 1500, behavior: 'instant' }),
  );
  await expect(page.locator('aside h1')).toBeInViewport();
  await page.goBack();
  await expect(row).toBeInViewport();
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeCloseTo(y, 0);
  await expect(input).toHaveValue('Mar');
  await expect(revenue).toHaveValue('custom');
  await expect(page.getByLabel('CA minimum (€)')).toHaveValue('2500000');
  await expect(page.getByLabel('CA maximum (€)')).toHaveValue('6000000');
  await expect(page.getByRole('combobox', { name: 'Entreprises' })).toHaveValue(
    'holding',
  );
  await expect(page.getByText('Page 2 sur 2')).toBeVisible();
  await row.click();
  await page.getByRole('button', { name: 'Retour aux dirigeants' }).click();
  await expect(row).toBeInViewport();
  await page.setViewportSize({ width: 320, height: 680 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
