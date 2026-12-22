import { expect, test } from '@playwright/test';
import { ADMIN_USER, BOOKING_EMPLOYEE, apiSuccess, fulfillJson, installApiRoute } from './support.ts';

test('réactive la fiche existante et affiche les retours successifs', async ({ page }) => {
  const previous = '2026-09-01T07:30:00.000Z';
  const latest = '2026-12-18T08:30:00.000Z';
  const employee = { ...BOOKING_EMPLOYEE, actif: false, reactivations_at: [previous] };
  const unhandled: string[] = [];
  let reactivationRequests = 0;
  await installApiRoute(page, async (route, { method, path }) => {
    if (method === 'PATCH' && path === '/employes/9') {
      expect(route.request().postDataJSON()).toEqual({ actif: true });
      reactivationRequests++;
      employee.actif = true;
      employee.reactivations_at.push(latest);
      await fulfillJson(route, apiSuccess(employee));
      return true;
    }
    if (method === 'GET' && path === '/employes/9/documents') {
      await fulfillJson(route, apiSuccess([]));
      return true;
    }
    if (method === 'GET' && path === '/employes/9/numero-securite-sociale') {
      await fulfillJson(route, apiSuccess({ numero_securite_sociale: null }));
      return true;
    }
    if (method === 'GET' && path === '/employes/9/planning') {
      await fulfillJson(route, apiSuccess({ assignation: null }));
      return true;
    }
    return false;
  }, unhandled);
  await page.route('**/api/employes', (route) =>
    fulfillJson(route, apiSuccess({ employes: [ADMIN_USER, employee] })),
  );

  await page.goto('/operations/employes');
  await page.getByRole('combobox').press('ArrowDown');
  await page.getByRole('option', { name: 'Uniquement les inactifs' }).click();
  const row = page.getByRole('row').filter({ hasText: 'Alice' });
  await row.getByRole('button', { name: 'Actions' }).click();
  await expect(row.getByRole('button', { name: 'Désactiver' })).toHaveCount(0);
  await row.getByRole('button', { name: 'Réactiver' }).click();
  await page.getByRole('button', { name: 'Annuler', exact: true }).click();
  expect(reactivationRequests).toBe(0);

  await row.getByRole('button', { name: 'Actions' }).click();
  await row.getByRole('button', { name: 'Réactiver' }).click();
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await expect(row).toHaveCount(0);
  expect(reactivationRequests).toBe(1);

  await page.getByRole('combobox').press('ArrowDown');
  await page.getByRole('option', { name: 'Uniquement les actifs' }).click();
  await row.getByRole('button', { name: 'Actions' }).click();
  await expect(row.getByRole('button', { name: 'Désactiver' })).toBeVisible();
  await row.getByRole('button', { name: 'Voir' }).click();
  await page.reload();
  const history = page.locator('section').filter({
    has: page.getByRole('heading', { name: 'Historique des réactivations' }),
  });
  await expect(history.getByRole('listitem')).toHaveCount(2);
  await expect(history.locator('time').first()).toHaveAttribute('datetime', latest);
  await expect(history.locator('time').first()).toHaveText('18/12/2026 09:30');
  await expect(history.locator('time').last()).toHaveAttribute('datetime', previous);
  expect(unhandled).toEqual([]);
});
