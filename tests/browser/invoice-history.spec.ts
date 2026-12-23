import { expect, test } from '@playwright/test';
import { apiSuccess, fulfillJson, installApiRoute, SALES_CAMPAIGN } from './support.ts';

function createMinimalPdf(): Buffer {
  const firstPageContent = 'BT /F1 18 Tf 40 80 Td (ANTL PDF test - page 1) Tj ET';
  const secondPageContent = 'BT /F1 18 Tf 40 80 Td (ANTL PDF test - page 2) Tj ET';
  const createStream = (content: string): string => (
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`
  );
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >>',
    createStream(firstPageContent),
    createStream(secondPageContent),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let body = '%PDF-1.4\n';
  const offsets = [0];

  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(body));
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(body);
  body += `xref\n0 ${objects.length + 1}\n`;
  body += '0000000000 65535 f \n';
  body += offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(body, 'utf8');
}

test('l’historique recherche les factures et télécharge uniquement leur original', async ({ page }) => {
  const requests: string[] = [];
  await installApiRoute(page, async (route, request) => {
    if (request.path === '/campagnes') { await fulfillJson(route, apiSuccess([])); return true; }
    if (request.path === '/campagnes/facturation/historique') {
      await fulfillJson(route, apiSuccess([
        { id: 1, number: 'FAC-001', campaignId: 7, campaign: 'Alpha', issuedAt: '2026-11-30T12:00:00Z', periodStart: '2026-11-01', periodEnd: '2026-11-30', totalHt: 100, totalTtc: 120, kind: 'standard', originalAvailable: true, duplicateAvailable: false },
        { id: 2, number: 'FAC-002', campaignId: 8, campaign: 'Beta', issuedAt: '2026-10-30T12:00:00Z', periodStart: '2026-10-01', periodEnd: '2026-10-31', totalHt: 200, totalTtc: 240, kind: 'advance', originalAvailable: false, duplicateAvailable: true },
      ])); return true;
    }
    if (request.path === '/campagnes/facturation/historique/1/pdf' || request.path === '/campagnes/facturation/historique/2/pdf') {
      requests.push(`${request.method} ${request.path}`);
      await route.fulfill({ contentType: 'application/pdf', headers: { 'x-antl-document-original': request.path.includes('/2/') ? 'false' : 'true' }, body: createMinimalPdf() }); return true;
    }
    return false;
  });
  await page.goto('/commercial/facturation');
  await page.getByRole('button', { name: 'Historique factures' }).click();
  await expect(page).toHaveURL(/\/commercial\/facturation\/historique$/);
  await expect(page.getByRole('heading', { name: 'Historique des factures' })).toBeVisible();
  await expect(page.getByRole('row', { name: /FAC-002/ })).toContainText('Duplicata disponible');
  await page.getByRole('combobox', { name: 'Campagne', exact: true }).selectOption('8');
  await expect(page.getByText('FAC-001')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Type de facture' }).selectOption('advance');
  await expect(page.getByText('FAC-002')).toBeVisible();
  await page.getByRole('combobox', { name: 'PDF original' }).selectOption('available');
  await expect(page.getByText('Aucune facture ne correspond aux filtres.')).toBeVisible();
  await page.getByRole('button', { name: 'Réinitialiser les filtres' }).click();
  await expect(page.getByText('FAC-001')).toBeVisible();
  await page.getByRole('row', { name: /FAC-002/ }).getByRole('button', { name: 'Consulter' }).click();
  await expect(page.getByRole('dialog', { name: 'Duplicata FAC-002.pdf' })).toBeVisible();
  await expect(page.locator('.pdf-page')).toHaveCount(2, { timeout: 15000 });
  await page.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  await page.getByLabel('Numéro ou campagne').fill('Alpha');
  await expect(page.getByText('FAC-002')).toHaveCount(0);
  await page.getByRole('row', { name: /FAC-001/ }).getByRole('button', { name: 'Consulter' }).click();
  await expect(page.getByRole('dialog', { name: 'Facture FAC-001.pdf' })).toBeVisible();
  await expect(page.locator('.pdf-page')).toHaveCount(2, { timeout: 15000 });
  await page.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('row', { name: /FAC-001/ }).getByRole('button', { name: 'Télécharger' }).click();
  expect((await download).suggestedFilename()).toBe('facture-FAC-001.pdf');
  expect(requests).toEqual(['GET /campagnes/facturation/historique/2/pdf', 'GET /campagnes/facturation/historique/1/pdf', 'GET /campagnes/facturation/historique/1/pdf']);
});

test('annule une facture, consulte son avoir et ouvre son remplacement', async ({ page }) => {
  let cancelled = false;
  let creditRecipient = '';
  const unhandled: string[] = [];
  const invoice = { id: 1, number: 'FAC-001', campaignId: 7, campaign: 'Alpha', issuedAt: '2026-11-30T12:00:00Z', periodStart: '2026-11-01', periodEnd: '2026-11-30', totalHt: 100, totalTtc: 120, kind: 'standard', originalAvailable: true, duplicateAvailable: false };
  await installApiRoute(page, async (route, request) => {
    if (request.path === '/campagnes' && request.method === 'GET') { await fulfillJson(route, apiSuccess([SALES_CAMPAIGN])); return true; }
    if (request.path === '/campagnes/7' && request.method === 'GET') { await fulfillJson(route, apiSuccess(SALES_CAMPAIGN)); return true; }
    if (request.path === '/campagnes/7/facturation/brouillons' && request.method === 'GET') { await fulfillJson(route, apiSuccess([{ id: 'draft-1', revision: 1, snapshot: { version: 1, label: 'Remplacement FAC-001', manualOnly: true, invoiceKind: 'standard', accountMode: 'validated', accountCount: '', adjustments: [{ label: 'Prestation conservée', comment: '', direction: 'addition', unit: 'euro', value: 100, vat: 'campaign' }] } }])); return true; }
    if (request.path === '/campagnes/7/facturation/pa' && request.method === 'GET') { await fulfillJson(route, apiSuccess(null)); return true; }
    if (request.path === '/campagnes/7/facturation/preview' && request.method === 'GET') { await fulfillJson(route, apiSuccess({ source: 'ventes', rows: [], stats: { total: { count: 0, total_montant: 0 }, validees: { count: 0, total_montant: 0 }, enAttente: { count: 0, total_montant: 0 }, annulees: { count: 0, total_montant: 0 }, frigo: { count: 0, total_montant: 0 } } })); return true; }
    if (request.path === '/campagnes/facturation/historique' && request.method === 'GET') { await fulfillJson(route, apiSuccess([{ ...invoice, cancelled, canCancel: !cancelled, creditNumber: cancelled ? 'AV-2026-000001' : null, replacementDraftId: cancelled ? 'draft-1' : null }])); return true; }
    if (request.path === '/campagnes/facturation/historique/1/annulation' && request.method === 'POST') { cancelled = true; await fulfillJson(route, apiSuccess({ number: 'AV-2026-000001', replacementDraftId: 'draft-1' })); return true; }
    if (request.path === '/campagnes/facturation/historique/1/avoir' && request.method === 'GET') { await route.fulfill({ contentType: 'application/pdf', body: createMinimalPdf() }); return true; }
    if (request.path === '/campagnes/facturation/historique/1/avoir/email' && request.method === 'POST') { creditRecipient = (route.request().postDataJSON() as { recipient_email: string }).recipient_email; await fulfillJson(route, apiSuccess({})); return true; }
    return false;
  }, unhandled);
  await page.goto('/commercial/facturation');
  await page.getByRole('button', { name: 'Historique factures' }).click();
  await page.getByRole('button', { name: 'Annuler la facture' }).click();
  await expect(page.getByText('Confirmez qu’aucun règlement n’a été reçu.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Créer l’avoir' }).click();
  await expect(page.getByText('L’avoir AV-2026-000001 a été créé.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: "Fermer l'alerte" }).click();
  await expect(page.getByText('Annulée')).toBeVisible();
  await page.getByRole('button', { name: 'Consulter l’avoir AV-2026-000001' }).click();
  await expect(page.getByRole('dialog', { name: 'Avoir AV-2026-000001.pdf' })).toBeVisible();
  await expect(page.locator('.pdf-page')).toHaveCount(2, { timeout: 15000 });
  await page.getByRole('button', { name: 'Fermer la fenêtre' }).click();
  await page.getByRole('button', { name: 'Envoyer l’avoir', exact: true }).click();
  await page.getByLabel('Destinataire').click();
  await expect(page.getByRole('option', { name: 'Email de facturation — facturation@client.fr', exact: true })).toBeVisible();
  await page.getByLabel('Destinataire').fill('client@example.test');
  await page.getByRole('option', { name: 'Utiliser "client@example.test"', exact: true }).click();
  await page.getByRole('dialog', { name: 'Envoyer l’avoir' }).getByRole('button', { name: 'Envoyer l’avoir' }).click();
  await page.getByRole('button', { name: 'Envoyer', exact: true }).click();
  await expect.poll(() => creditRecipient).toBe('client@example.test');
  await page.getByRole('button', { name: "Fermer l'alerte" }).click();
  await page.getByRole('button', { name: 'Préparer la nouvelle facture' }).click();
  await expect(page).toHaveURL(/\/commercial\/facturation$/);
  await expect(page.getByLabel('Libellé 1')).toHaveValue('Prestation conservée');
  await expect(page.getByLabel('Valeur 1')).toHaveValue('100');
});


test('la saisie manuelle reste disponible si la campagne ne répond pas', async ({ page }) => {
  await installApiRoute(page, async (route, request) => {
    if (request.path === '/campagnes/facturation/historique') {
      await fulfillJson(route, apiSuccess([{ id: 1, number: 'FAC-001', campaignId: 7, campaign: 'Alpha', issuedAt: '2026-11-30', periodStart: '2026-11-01', periodEnd: '2026-11-30', totalHt: 100, totalTtc: 120, kind: 'standard', originalAvailable: true, duplicateAvailable: false, cancelled: true, creditNumber: 'AV-1' }])); return true;
    }
    if (request.path === '/campagnes/7') { await route.fulfill({ status: 503, body: 'Indisponible' }); return true; }
    return false;
  });
  await page.goto('/commercial/facturation/historique');
  await page.getByRole('button', { name: 'Envoyer l’avoir', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('saisir une adresse manuellement');
  await page.getByLabel('Destinataire').fill('client@example.test');
  await page.getByRole('option', { name: 'Utiliser "client@example.test"', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Envoyer l’avoir' }).getByRole('button', { name: 'Envoyer l’avoir' })).toBeEnabled();
});
