import { expect, test } from '@playwright/test';
import { ADMIN_USER, apiSuccess, fulfillJson, installApiRoute } from './support.ts';

const path = '/operations/temps-de-travail';
const reader = {
  ...ADMIN_USER,
  poste: { ...ADMIN_USER.poste, permissions: { operations: { enabled: true, subsections: ['temps-de-travail'] } } },
};

test('affiche le mois courant, les actifs et les traces, puis filtre les anciens mois et les inactifs', async ({ page }) => {
  // 1er décembre à Paris, encore en novembre en UTC.
  await page.clock.setFixedTime(new Date('2026-11-30T23:30:00Z'));
  const requests: (string | null)[] = [];
  await installApiRoute(page, async (route, request) => {
    if (request.path !== '/supervision/temps-de-travail') return false;
    const mois = new URLSearchParams(request.search).get('mois');
    requests.push(mois);
    const date = `${mois}-01`;
    const period = {
      date, periode: 'matin',
      premier_appel: `${date}T08:03:00Z`, dernier_appel: `${date}T10:00:00Z`,
      derniere_fin_appel: `${date}T10:05:09Z`,
      premier_debut_script: `${date}T07:55:00Z`, derniere_trace_script: `${date}T10:02:00Z`,
      debut_retenu: `${date}T07:55:00Z`, fin_retenue: `${date}T10:05:09Z`, secondes_estimees: 7809,
    };
    const planningBase = {
      date_debut_couverte: date, date_fin_couverte: date, secondes_sans_planning: 0, secondes_jours_non_planifies: 0, jours: [],
    };
    await fulfillJson(route, apiSuccess({
      mois,
      commerciaux: [
        { id_employe: 1, nom: 'TEST', prenom: 'Alice', actif: true, secondes_estimees: mois === '2026-05' ? 3600 : 7809,
          jours_observes: 1, jours_avec_script: 1, comparaison_planning: {
            ...planningBase, secondes_prevues: 26400, secondes_observees: 7809, tolerance_secondes: 2640,
            secondes_sans_planning: 600, sous_le_seuil: false,
            jours: [
              { date, secondes_observees: 7809, comparaison: { secondes_prevues: 12000, secondes_observees: 7809, tolerance_secondes: 1800, sous_le_seuil: true } },
              { date: `${mois}-02`, secondes_observees: 0, comparaison: { secondes_prevues: 14400, secondes_observees: 0, tolerance_secondes: 1800, sous_le_seuil: true } },
            ],
          }, plages: mois === '2026-05' ? [] : [period, {
            ...period, periode: 'pause', debut_retenu: null, fin_retenue: null, secondes_estimees: 0,
            premier_appel: null, dernier_appel: null, derniere_fin_appel: null,
            premier_debut_script: `${date}T11:25:00Z`, derniere_trace_script: `${date}T12:15:00Z`,
          }] },
        { id_employe: 2, nom: 'TEST', prenom: 'Clara', actif: true, secondes_estimees: null,
          jours_observes: mois === '2026-05' ? 1 : 0, jours_avec_script: 0, comparaison_planning: null, plages: [] },
        { id_employe: 3, nom: 'TEST', prenom: 'Bob', actif: false, secondes_estimees: 3600, jours_observes: 1, jours_avec_script: 0, comparaison_planning: { ...planningBase, secondes_prevues: 18000, secondes_observees: 3600, tolerance_secondes: 1800, sous_le_seuil: true }, plages: [] },
      ],
    }));
    return true;
  }, [], reader);
  await page.goto('/operations');
  await page.getByRole('link', { name: 'Temps de travail' }).click();
  await expect(page).toHaveURL(path);
  const table = page.getByRole('table');
  await expect(table.getByRole('row')).toHaveCount(2);
  await expect(table.getByRole('row', { name: /Alice/ })).toContainText('2 h 10 min 09 s');
  await expect(table.getByRole('row', { name: /Clara/ })).toHaveCount(0);

  const alice = table.getByRole('button', { name: 'Alice TEST' });
  const aliceRow = table.getByRole('row', { name: /Alice TEST/ });
  const timeCell = aliceRow.getByRole('cell', { name: '2 h 10 min 09 s' });
  await expect(alice).toHaveCSS('text-decoration-line', 'none');
  await timeCell.hover();
  await expect(aliceRow).toHaveCSS('cursor', 'pointer');
  await expect(aliceRow).toHaveCSS('background-color', 'rgba(124, 58, 237, 0.08)');
  await timeCell.click();
  const detail = page.getByRole('dialog', { name: /Alice TEST/ });
  await expect(detail).toContainText('2 h 10 min 09 s');
  await expect(detail).toContainText('Planning partiel');
  await expect(detail.getByRole('row', { name: /1 déc\. 2026.*Sous le seuil/ })).toHaveClass(/workingTime__day--low/);
  await expect(detail.getByRole('row', { name: /2 déc\. 2026.*Estimé 0 s.*Sous le seuil/ })).toBeVisible();
  await expect(detail).toContainText('Aucune trace d’activité');
  await expect(detail).toContainText('Premier appel 09:03:00');
  await expect(detail).toContainText('Dernier appel 11:00:00');
  await expect(detail).toContainText('Début de session 08:55:00');
  await expect(detail).toContainText('De 08:55:00 à 11:05:09');
  await expect(detail.getByRole('row', { name: /Pause méridienne/ })).toContainText('Exclue du calcul');
  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);
  await alice.press('Enter');
  await expect(detail).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(alice).toBeFocused();
  expect(requests[0]).toBe('2026-12');

  await page.getByLabel('Statut des commerciaux').press('ArrowDown');
  await page.getByRole('option', { name: 'Inactifs' }).click();
  await expect(table.getByRole('row')).toHaveCount(2);
  const bob = table.getByRole('row', { name: /Bob/ });
  await expect(bob).toBeVisible();
  await expect(bob).toHaveClass(/commercial-row--low/);
  await expect(bob).toContainText('Sous le seuil');
  await expect(bob).toContainText('5 h 00 min');

  await page.getByLabel('Mois', { exact: true }).click();
  await expect(page.getByRole('option')).toHaveCount(8);
  await page.getByRole('option', { name: 'mai 2026' }).click();
  await page.getByLabel('Statut des commerciaux').press('ArrowDown');
  await page.getByRole('option', { name: 'Tous' }).click();
  await expect(table.getByRole('row')).toHaveCount(4);
  await expect(table.getByRole('row', { name: /Alice/ })).toContainText('1 h 00');
  await expect(table.getByRole('row', { name: /Clara/ })).toContainText('—');
  expect(requests).toEqual(['2026-12', '2026-05']);

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Retour aux opérations' }).click();
  await expect(page).toHaveURL('/operations');
});

test('exporte le mois et le statut affichés dans Excel', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00Z'));
  const exports: string[][] = [];
  await installApiRoute(page, async (route, request) => {
    if (request.path !== '/supervision/temps-de-travail') return false;
    const params = new URLSearchParams(request.search);
    if (params.get('format') === 'xlsx') {
      exports.push([params.get('mois') ?? '', params.get('statut') ?? '']);
      await route.fulfill({
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        body: Buffer.from('PK'),
      });
    } else {
      await fulfillJson(route, apiSuccess({
        mois: params.get('mois'),
        commerciaux: [
          { id_employe: 1, prenom: 'Alice', nom: 'TEST', actif: true, secondes_estimees: 900, jours_observes: 1, jours_avec_script: 0, comparaison_planning: null, plages: [] },
          { id_employe: 2, prenom: 'Bob', nom: 'TEST', actif: false, secondes_estimees: 900, jours_observes: 1, jours_avec_script: 0, comparaison_planning: null, plages: [] },
        ],
      }));
    }
    return true;
  }, [], reader);
  await page.goto(path);
  const button = page.getByRole('button', { name: 'Exporter Excel' });
  const first = page.waitForEvent('download');
  await button.click();
  expect((await first).suggestedFilename()).toBe('temps-de-travail-2026-12-active.xlsx');

  await page.getByLabel('Statut des commerciaux').press('ArrowDown');
  await page.getByRole('option', { name: 'Tous' }).click();
  await page.getByLabel('Mois', { exact: true }).click();
  await page.getByRole('option', { name: 'mai 2026' }).click();
  const second = page.waitForEvent('download');
  await button.click();
  expect((await second).suggestedFilename()).toBe('temps-de-travail-2026-05-all.xlsx');
  expect(exports).toEqual([['2026-12', 'active'], ['2026-05', 'all']]);
});

test('masque la carte et refuse un accès direct sans le droit dédié', async ({ page }) => {
  const user = { ...reader, poste: { ...reader.poste, permissions: { operations: { enabled: true, subsections: ['supervision'] } } } };
  const requests: string[] = [];
  await installApiRoute(page, async (_route, request) => {
    if (request.path === '/supervision/temps-de-travail') requests.push(request.path);
    return false;
  }, [], user);
  await page.goto('/operations');
  await expect(page.getByRole('heading', { name: 'Supervision' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Temps de travail' })).toHaveCount(0);
  await page.goto(path);
  await expect(page).toHaveURL('/supervision');
  expect(requests).toEqual([]);
});
