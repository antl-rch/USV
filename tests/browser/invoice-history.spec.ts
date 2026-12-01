import { expect, test } from '@playwright/test';
import { apiSuccess, fulfillJson, installApiRoute } from './support.ts';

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
