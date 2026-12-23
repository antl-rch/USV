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
    telephone_direct: i === 0 ? '+33 6 12 34 56 78' : '0512345678',
    telephone_entreprise_principal: i === 1 ? '0712345678' : null,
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
  await expect(
    page.getByRole('columnheader', { name: 'Résidence' }),
  ).toHaveCount(0);
  const mobiles = page.locator('tbody td:nth-child(2)');
  await expect(mobiles.nth(0)).toHaveText('06 12 34 56 78');
  await expect(mobiles.nth(1)).toHaveText('07 12 34 56 78Entreprise');
  await expect(mobiles.nth(2)).toHaveText('—');
  const choose = async (name: string, label: string) => {
    await page
      .locator('.reactSelect__control')
      .filter({ has: page.getByRole('combobox', { name, exact: true }) })
      .click();
    await page.getByRole('option', { name: label, exact: true }).click();
  };
  await choose('Entreprises', 'Avec holding');
  await choose('CA cumulé', 'De 2 à 5 M€');
  await expect.poll(() => requests.at(-1)).toContain('ca=2-5');
  await choose('CA cumulé', 'Fourchette personnalisée');
  await page.getByLabel('CA minimum (€)').fill('2500000');
  await page.getByLabel('CA maximum (€)').fill('100');
  const apply = page.getByRole('button', { name: 'Appliquer' });
  await expect(apply).toBeDisabled();
  await page.getByLabel('CA maximum (€)').fill('6000000');
  await apply.click();
  await expect
    .poll(() => requests.at(-1))
    .toContain('caMin=2500000&caMax=6000000');
  const sort = async (label: string, tri: string) => {
    await page.getByRole('button', { name: label, exact: true }).click();
    await expect.poll(() => requests.at(-1)).toContain('tri=' + tri);
    await expect(
      page.getByRole('columnheader', { name: label, exact: true }),
    ).toHaveAttribute(
      'aria-sort',
      tri.endsWith('asc') ? 'ascending' : 'descending',
    );
  };
  await sort('Dirigeant', 'nom-desc');
  await sort('Dirigeant', 'nom-asc');
  await sort('CA cumulé', 'ca-desc');
  await page.getByRole('button', { name: 'Suivant' }).click();
  await sort('CA cumulé', 'ca-asc');
  expect(requests.at(-1)).not.toContain('page=2');
  expect(requests.at(-1)).toContain('caMin=2500000');
  await page.getByRole('button', { name: 'Suivant' }).click();
  await expect.poll(() => requests.at(-1)).toContain('page=2');
  const departments = page.getByRole('combobox', {
    name: 'Départements des sièges',
  });
  await departments.fill('17');
  await page.getByRole('option', { name: '17 – Charente-Maritime' }).click();
  const currentFilter = () =>
    new URL(requests.at(-1)!).searchParams.get('departements');
  await expect.poll(currentFilter).toBe('17');
  expect(requests.at(-1)).not.toContain('page=2');
  await departments.fill('val-de-marne');
  await page.getByRole('option', { name: '94 – Val-de-Marne' }).click();
  await expect.poll(currentFilter).toBe('17,94');
  await departments.press('Escape');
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
  await expect(
    page.getByText('17 – Charente-Maritime', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('94 – Val-de-Marne', { exact: true }),
  ).toBeVisible();
  expect(currentFilter()).toBe('17,94');
  await expect(
    page.getByText('Fourchette personnalisée', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('columnheader', { name: 'CA cumulé' }),
  ).toHaveAttribute('aria-sort', 'ascending');
  await expect(page.getByLabel('CA minimum (€)')).toHaveValue('2500000');
  await expect(page.getByLabel('CA maximum (€)')).toHaveValue('6000000');
  await expect(page.getByText('Avec holding', { exact: true })).toBeVisible();
  await expect(page.getByText('Page 2 sur 2')).toBeVisible();
  await row.click();
  await page.getByRole('button', { name: 'Retour aux dirigeants' }).click();
  await expect(row).toBeInViewport();
  await page.setViewportSize({ width: 320, height: 680 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByRole('button', { name: 'Réinitialiser' }).click();
  await expect.poll(currentFilter).toBeNull();
});

test('Numéro de portable conserve les autres filtres et revient à la première page', async ({
  page,
}) => {
  const items = [
    {
      id_dirigeant: 1,
      nom_complet: 'Camille Durand',
      telephone_direct: '+33 (0)6 12 34 56 78',
    },
    {
      id_dirigeant: 2,
      nom_complet: 'Julien Martin',
      telephone_entreprise_principal: '00337 12 34 56 78',
    },
    {
      id_dirigeant: 3,
      nom_complet: 'Alex Bernard',
      telephone_direct: '05 12 34 56 78',
    },
  ];
  await installApiRoute(
    page,
    async (route, req) => {
      if (req.path !== '/dirigeants') return false;
      const params = new URL(route.request().url()).searchParams;
      const filtered = params.get('contact') === 'portable';
      await fulfillJson(
        route,
        apiSuccess({
          total: filtered ? 2 : 33,
          items: filtered ? items.slice(0, 2) : items,
        }),
      );
      return true;
    },
    [],
  );
  await page.goto(
    '/operations/prospects/dirigeants?page=2&departements=17,94&tri=ca-desc&ca=5-10',
  );
  const mobiles = page.locator('tbody td:nth-child(2)');
  await expect(mobiles).toHaveCount(3);
  await page
    .locator('.reactSelect__control')
    .filter({ has: page.getByRole('combobox', { name: 'Coordonnées' }) })
    .click();
  await page.getByRole('option', { name: 'Numéro de portable' }).click();
  await expect(mobiles).toHaveText([
    '06 12 34 56 78',
    '07 12 34 56 78Entreprise',
  ]);
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual({
    departements: '17,94',
    tri: 'ca-desc',
    ca: '5-10',
    contact: 'portable',
  });
  await page.getByRole('button', { name: 'Réinitialiser' }).click();
  await expect(mobiles).toHaveCount(3);
  expect(new URL(page.url()).search).toBe('');
});
