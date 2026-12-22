import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { apiSuccess, BOOKING_EMPLOYEE, fulfillJson, installApiRoute } from './support.ts';

test('création sans saisie du mot de passe, fiche d’accès, campagne et planning', async ({ page }) => {
  const poste = { id_poste: 3, libelle_poste: 'Commercial', type_poste: 'commercial' };
  const employee = { ...BOOKING_EMPLOYEE, identifiant: 'aagen001', poste, date_embauche: '2027-01-11' };
  const campaign = { id_campagne: 7, nom_campagne: 'Campagne active', statut: 'active' };
  const inactiveCampaign = { id_campagne: 8, nom_campagne: 'Campagne inactive', statut: 'pause' };
  const planning = { id_planning: 2, nom_planning: 'Semaine standard', actif: true, heures_hebdo: 35, creneaux: [] };
  const pdf = { filename: 'acces-script-aagen001.pdf', pdf_base64: Buffer.from('%PDF-1.7\n').toString('base64') };
  let created = false;
  let assigned = false;
  let planningDate: string | null = null;
  let generated = 0;
  const unhandled: string[] = [];

  const planningAssignment = () => planningDate && { id_planning: 2, date_debut: planningDate, planning };

  await installApiRoute(page, async (route, { method, path }) => {
    if (path === '/employes' && method === 'POST') {
      expect(route.request().postDataJSON()).toMatchObject({
        prenom: 'Alice', nom: 'AGENT', id_poste: 3, date_embauche: '2027-01-11', generer_acces_script: true,
      });
      expect(route.request().postDataJSON()).not.toHaveProperty('password');
      created = true;
      await fulfillJson(route, apiSuccess({ employe: employee, fiche_acces: pdf }), 201);
      return true;
    }
    if (path === '/employes/9/numero-securite-sociale') {
      await fulfillJson(route, apiSuccess({ numero_securite_sociale: null }));
      return true;
    }
    if (path === '/postes' || path === '/paliers-prime' || path === '/employes/9/documents') {
      await fulfillJson(route, apiSuccess(path === '/postes' ? [poste] : []));
      return true;
    }
    if (path === '/campagnes' && method === 'GET') {
      await fulfillJson(route, apiSuccess([campaign, inactiveCampaign]));
      return true;
    }
    if (path === '/campagnes/7/agents' && method === 'POST') {
      expect(route.request().postDataJSON()).toMatchObject({ id_employe: 9, campagne_active_requise: true });
      assigned = true;
      await fulfillJson(route, apiSuccess({ id_affectation: 1 }), 201);
      return true;
    }
    if (path === '/plannings' && method === 'GET') {
      await fulfillJson(route, apiSuccess({ plannings: [planning] }));
      return true;
    }
    if (path === '/employes/9/planning') {
      if (method === 'POST') {
        expect(route.request().postDataJSON()).toMatchObject({ id_planning: 2, date_debut: '2027-01-12' });
        planningDate = '2027-01-12';
      }
      await fulfillJson(route, apiSuccess({ assignation: planningAssignment() }));
      return true;
    }
    if (path === '/employes/9/script-access' && method === 'POST') {
      generated += 1;
      await fulfillJson(route, apiSuccess(pdf));
      return true;
    }
    return false;
  }, unhandled);
  await page.route('**/api/employes', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    await fulfillJson(route, apiSuccess({ employes: created ? [{
      ...employee,
      campagnesAssignees: assigned ? [{ id_campagne: 7, date_fin_affectation: null, campagne: campaign }] : [],
    }] : [] }));
  });

  await page.goto('/operations/employes/new');
  await page.getByLabel('Prénom *').fill('Alice');
  await page.getByLabel('Nom *', { exact: true }).fill('AGENT');
  await page.getByLabel("Date d'embauche").fill('2027-01-11');
  await page.getByLabel('Poste', { exact: true }).click();
  await page.getByRole('option', { name: 'Commercial', exact: true }).click();
  await page.getByRole('button', { name: "Créer l'agent" }).click();
  await expect(page).toHaveURL(/\/operations\/employes\/details\/9$/);
  await expect(page.getByRole('heading', { name: 'Mise en service Script' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Imprimer la fiche d’accès Script' })).toHaveAttribute('href', /^blob:/);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Télécharger le PDF' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(pdf.filename);
  expect(await readFile(await download.path(), 'utf8')).toMatch(/^%PDF-/);

  const campaignSelect = page.getByLabel('Campagne active', { exact: true });
  await expect(campaignSelect.getByRole('option', { name: 'Campagne inactive' })).toHaveCount(0);
  await campaignSelect.selectOption('7');
  await page.getByRole('button', { name: 'Affecter la campagne' }).click();
  await expect(page.getByText('Campagne active · Active')).toBeVisible();

  await page.getByRole('button', { name: 'Assigner un planning', exact: true }).click();
  const planningStart = page.getByLabel('Date d’effet');
  await expect(planningStart).toHaveValue('2027-01-11');
  await planningStart.fill('2027-01-12');
  await page.getByRole('button', { name: 'Assigner ce planning' }).click();
  await expect(page.getByText('Semaine standard · À partir du 12/01/2027')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('link', { name: 'Télécharger le PDF' })).toHaveCount(0);
  const reset = page.getByRole('button', { name: 'Générer un nouveau mot de passe et imprimer' });
  await reset.click();
  await page.getByRole('button', { name: 'Annuler', exact: true }).click();
  expect(generated).toBe(0);
  await reset.click();
  await page.getByRole('button', { name: 'Confirmer', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Télécharger le PDF' })).toBeVisible();
  expect(generated).toBe(1);
  expect(unhandled).toEqual([]);
});
