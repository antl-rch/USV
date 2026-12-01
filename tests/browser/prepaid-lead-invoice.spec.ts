import { expect, test } from '@playwright/test';
import { apiSuccess, fulfillJson, installApiRoute, SALES_CAMPAIGN } from './support.ts';

test('facture des packs anticipés sur une campagne lead sans rendez-vous et affiche les erreurs API', async ({ page }) => {
  const campaign = { ...SALES_CAMPAIGN, id_campagne: 17, type_campagne: 'lead_b2b', nom_campagne: 'Campagne leads' };
  const requests: Array<Record<string, unknown>> = [];
  await installApiRoute(page, async (route, request) => {
    if (request.path === '/campagnes') { await fulfillJson(route, apiSuccess([campaign])); return true; }
    if (request.path === '/campagnes/17/facturation/preview') { await fulfillJson(route, apiSuccess({ source: 'leads', rows: [], stats: { total: 0, effectues: 0, planifies: 0, annules: 0, reportes: 0, nonHonores: 0 } })); return true; }
    if (request.path === '/campagnes/17/facturation/pa') { await fulfillJson(route, apiSuccess(null)); return true; }
    if (request.path === '/campagnes/17/facturation/factur-x') {
      const payload = route.request().postDataJSON() as Record<string, unknown>;
      requests.push(payload);
      if (!Array.isArray(payload.adjustments) || payload.adjustments.length === 0) await fulfillJson(route, { success: false, message: 'Aucun rendez-vous facturable avec un montant HT positif sur cette période.' }, 422);
      else await route.fulfill({ contentType: 'application/pdf', body: '%PDF-anticipation' });
      return true;
    }
    return false;
  });
  await page.goto('/commercial/facturation');
  await page.getByRole('button', { name: /Télécharger la facture/ }).click();
  await expect(page.getByText('Aucun rendez-vous facturable avec un montant HT positif sur cette période.').first()).toBeVisible();
  await page.getByRole('button', { name: 'Fermer' }).first().click();
  await page.getByRole('button', { name: 'Nouvelle facture' }).click();
  await page.getByText('Composition de la facture').locator('..').locator('select').selectOption('manual');
  await page.getByRole('button', { name: 'Ajouter un ajustement' }).click();
  await page.getByLabel('Libellé 1').fill('Rendez-vous qualifiés à réaliser');
  await page.getByLabel('Quantité 1').fill('15');
  await page.getByLabel('Valeur 1').fill('100');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Télécharger la facture/ }).click();
  await download;
  expect(requests[1]).toMatchObject({ manual_only: true, invoice_kind: 'standard', adjustments: [{ label: 'Rendez-vous qualifiés à réaliser', value: 100, quantity: 15 }] });
  expect(requests[1].invoice_key).not.toBe('legacy');
});
