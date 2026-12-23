import { expect, test, type Page } from '@playwright/test';
import { mobileLayoutIssues } from './mobileChecks.ts';

import {
  apiSuccess,
  fulfillJson,
  installApiRoute,
} from './support.ts';

interface EmailRequest {
  message: string;
  subject: string;
  to: string;
}

const courrier = {
  id: 41,
  fileName: 'contrat-client.pdf',
  fileExtention: '.pdf',
  active: true,
  department: 'Commercial',
  kind: 'Contrat',
  direction: 'sortant' as const,
  recipient: 'Cabinet Horizon',
  emitter: 'antl',
  priority: 'normale',
  courrierDate: '2026-07-18',
  description: 'Contrat commercial signé',
  addByUser: 1,
};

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

async function openCourrierAction(page: Page, title: string) {
  if ((page.viewportSize()?.width ?? 1280) < 1024) {
    const card = page.locator('.courrierCard').filter({ hasText: courrier.fileName });
    await expect(card).toBeVisible();
    await expect.poll(() => page.evaluate(mobileLayoutIssues)).toEqual([]);
    expect(await card.locator('.fileName').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await card.getByTitle(title).click();
    return;
  }
  const row = page.locator('.courriersTable tbody tr').filter({ hasText: courrier.fileName });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Actions' }).click();
  await row.getByTitle(title).click();
}

async function sendCourrierEmail({ page }: { page: Page }) {
  const unhandledRequests: string[] = [];
  let emailPayload: EmailRequest | null = null;

  await installApiRoute(page, async (route, request) => {
    if (request.method === 'GET' && request.path === '/courriers') {
      await fulfillJson(route, {
        ...apiSuccess([courrier]),
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
      return true;
    }

    if (request.method === 'GET' && request.path.startsWith('/courriers/field-options/')) {
      await fulfillJson(route, apiSuccess({ field: request.path.split('/').at(-1), options: [] }));
      return true;
    }

    if (request.method === 'POST' && request.path === `/courriers/${courrier.id}/send-email`) {
      emailPayload = route.request().postDataJSON() as EmailRequest;
      await fulfillJson(route, apiSuccess(null, 'Email envoyé'));
      return true;
    }

    return false;
  }, unhandledRequests);

  await page.goto('/mail/list');

  await expect(page.getByRole('heading', { name: 'Liste des courriers' })).toBeVisible();
  await openCourrierAction(page, 'Envoyer ce courrier par email');

  const modal = page.locator('#emailModal');
  await expect(modal.getByRole('heading', { name: 'Envoyer par email' })).toBeVisible();
  await expect(modal.getByLabel('Sujet *')).toHaveValue(`Courrier: ${courrier.fileName}`);
  if ((page.viewportSize()?.width ?? 1280) < 1024) await expect.poll(() => page.evaluate(mobileLayoutIssues)).toEqual([]);
  await modal.getByLabel('Destinataire *').fill('juridique@cabinet-horizon.fr');
  await modal.getByLabel('Note personnelle').fill('Merci de confirmer la bonne réception du contrat.');
  await modal.getByRole('button', { name: 'Envoyer', exact: true }).click();

  await expect.poll(() => emailPayload).not.toBeNull();
  expect(emailPayload).toEqual({
    message: 'Merci de confirmer la bonne réception du contrat.',
    subject: `Courrier: ${courrier.fileName}`,
    to: 'juridique@cabinet-horizon.fr',
  });
  await expect(modal).toBeHidden();
  expect(unhandledRequests).toEqual([]);
}

async function viewCourrierPdf({ page }: { page: Page }) {
  const unhandledRequests: string[] = [];
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });

  await page.route('**/secure-test-document.pdf', async (route) => {
    await route.fulfill({
      body: createMinimalPdf(),
      contentType: 'application/pdf',
      status: 200,
    });
  });

  await installApiRoute(page, async (route, request) => {
    if (request.method === 'GET' && request.path === '/courriers') {
      await fulfillJson(route, {
        ...apiSuccess([courrier]),
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
      return true;
    }

    if (request.method === 'GET' && request.path.startsWith('/courriers/field-options/')) {
      await fulfillJson(route, apiSuccess({ field: request.path.split('/').at(-1), options: [] }));
      return true;
    }

    if (request.method === 'GET' && request.path === `/courriers/${courrier.id}/view-url`) {
      await fulfillJson(route, apiSuccess({
        courrierId: courrier.id,
        expiresAt: '2099-01-01T00:00:00.000Z',
        expiresIn: 600,
        userId: 1,
        viewUrl: '/secure-test-document.pdf',
      }));
      return true;
    }

    return false;
  }, unhandledRequests);

  await page.goto('/mail/list');

  await openCourrierAction(page, 'Visualiser');

  await expect(page.getByRole('dialog').getByRole('heading', { name: courrier.fileName })).toBeVisible();
  await expect(page.locator('.pdf-viewer-loading')).toBeHidden({ timeout: 15000 });
  await expect(page.locator('.pdf-viewer')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.react-pdf__Document')).toBeVisible();
  await expect(page.getByRole('toolbar', { name: 'Outils du document' })).toBeVisible();
  await expect(page.getByText('2 pages', { exact: true })).toBeVisible();
  await expect(page.locator('.pdf-page')).toHaveCount(2);
  await expect(page.getByLabel('Page 1 sur 2')).toBeVisible();
  await page.getByLabel('Page 2 sur 2').scrollIntoViewIfNeeded();
  await expect(page.getByLabel('Page 2 sur 2')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Zoom arrière' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Zoom avant' })).toBeEnabled();
  const initialZoom = (page.viewportSize()?.width ?? 1280) <= 1024 ? '100 %' : '110 %';
  await expect(page.getByLabel('Niveau de zoom')).toHaveText(initialZoom);
  for (const width of [320, 568]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 320 });
    await expect(page.getByLabel('Niveau de zoom')).toHaveText('100 %');
    const viewport = page.locator('.pdf-document-container');
    await expect.poll(() => viewport.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByLabel('Niveau de zoom')).toHaveText('110 %');
  await page.getByRole('button', { name: 'Zoom avant' }).click();
  await expect(page.getByLabel('Niveau de zoom')).toHaveText('135 %');
  await expect(page.getByRole('link', { name: 'Télécharger' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Précédente' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Suivante' })).toHaveCount(0);
  expect(browserErrors).toEqual([]);
  expect(unhandledRequests).toEqual([]);
}

test('la liste des courriers ouvre EmailModal et conserve le destinataire métier', sendCourrierEmail);
test('le viewer PDF sécurisé rend un document réel avec ses contrôles', viewCourrierPdf);

test.describe('Courriers sur mobile', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 568 } });
  test('envoyer depuis une carte', sendCourrierEmail);
  test('ouvrir le PDF depuis une carte', viewCourrierPdf);
});
