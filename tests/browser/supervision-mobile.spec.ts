import { mobileLayoutIssues } from './mobileChecks.ts';
import { expect, test } from '@playwright/test';
import { apiSuccess, fulfillJson, installApiRoute, SALES_CAMPAIGN } from './support.ts';

const campaign = { ...SALES_CAMPAIGN, nom_campagne: 'Assurances régionales du Grand Ouest - Camille MARTIN-DUPONT' };
const agent = {
  id_employe: 9, identifiant: 'camille', nom: 'MARTIN-DUPONT', prenom: 'Camille', statut_dialer: 'disponible',
  debut_statut: new Date(Date.now() - 86000).toISOString(), nom_campagne_active: campaign.nom_campagne,
};
const queue = {
  agents: [agent],
  queueCounts: [{ statut: 'en_attente', count: 389 }, { statut: 'traite', count: 12820 }],
  callsInProgress: [{
    id_appel: 3, id_agent: 8, agent_nom: 'DURAND', agent_prenom: 'Lou',
    prospect_nom: 'BERNARD', prospect_prenom: 'Alexandre', telephone: '0100000000',
    duree_secondes: 125, origine_appel: 'auto', twilio_call_sid: 'demo', prospect_call_sid: 'demo2',
  }],
};
const statuts = {
  repondeur: 47, non_abouti: 32, pas_disponible: 26, siege: 6,
  abouti: 6, refus_definitif: 1, particulier: 1, en_cours: 1,
};
const stats = {
  appelsParStatut: Object.entries(statuts).map(([statut, nombre]) => ({ statut, nombre })),
  appelsParOrigine: [{ origine: 'auto', nombre: 100 }, { origine: 'manuel', nombre: 20 }],
  tauxAbouti: { aboutis: 6, non_aboutis: 114, taux_abouti: 5 },
  appelsParHeure: Array.from({ length: 24 }, (_, heure) => ({ heure, nb_appels: heure === 9 ? 120 : 0 })),
  dureeMoyenne7j: [{ date: '2026-03-04', duree_moyenne: 54 }, { date: '2026-03-05', duree_moyenne: 61 }],
  topRaisons: Object.entries(statuts).slice(0, 4).map(([raison, nombre]) => ({ raison, nombre })),
  statutsParHeure: [{ heure: 9, statuts }],
};

for (const width of [320, 390, 420, 768, 1024, 1440]) {
  test(`supervision chargée à ${width}px – campagne longue et actions lisibles`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const unhandled: string[] = [];
    const responses = new Map<string, unknown>([
      ['/campagnes', [campaign]], ['/supervision/queue/7', queue],
      ['/supervision/campagne/7/agents', [agent]], ['/supervision/graphiques/all', stats],
      ['/supervision/graphiques/employe', stats],
    ]);
    await installApiRoute(page, async (route, request) => {
      if (!responses.has(request.path)) return false;
      await fulfillJson(route, apiSuccess(responses.get(request.path)));
      return true;
    }, unhandled);
    await page.goto('/supervision', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('Sélectionner une campagne active').click();
    await page.getByRole('option', { name: campaign.nom_campagne }).click();
    await expect(page.locator('.agent-runtime-badge')).toContainText(campaign.nom_campagne);
    await expect(page.locator('.statutsAppelsChart__detail')).toHaveCount(8);
    await expect(page.locator('.supervisionView__graphiques-grid .recharts-surface').first()).toBeVisible();
    await page.evaluate(async () => { await document.fonts.ready; });
    await expect(page.locator('#statutsAppelsChart .recharts-pie-sector')).toHaveCount(8);
    await expect(page.locator('.supervisionView__calls button')).toContainText('Souffler');
    if (width < 768) {
      await expect(page.locator('.supervisionView__calls tr').last()).toHaveCSS('display', 'grid');
      await expect(page.locator('#dateDebut')).toHaveCSS('font-size', '16px');
    }
    const actions = page.locator('.supervisionView__header-actions');
    const measure = () => page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      overflow: [...document.querySelectorAll<HTMLElement>('.agent-row, .filterPanel, .supervisionView__header-actions, .supervisionView__graphique, .supervisionView__calls')]
        .filter(el => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'auto')
        .map(el => el.className),
    }));
    await expect.poll(measure).toEqual({ page: width, overflow: [] });
    if (width <= 1024) await expect.poll(() => page.evaluate(mobileLayoutIssues)).toEqual([]);
    await expect(actions.getByRole('button')).toHaveText(['Exporter CSV', 'Imprimer', 'Masquer']);
    for (const button of await actions.getByRole('button').all()) {
      const size = await button.evaluate(el => {
        const label = el.querySelector('span') ?? el;
        const range = document.createRange();
        range.selectNodeContents(label);
        return { height: el.getBoundingClientRect().height, lines: range.getClientRects().length, fits: el.scrollWidth <= el.clientWidth };
      });
      expect(size.lines).toBe(1);
      expect(size.height).toBeGreaterThanOrEqual(44);
      expect(size.fits).toBe(true);
    }
    for (const selector of ['.exportButton', '.printButton']) {
      await expect(actions.locator(selector + ' span')).toHaveCSS('color', 'rgb(255, 255, 255)');
      await expect(actions.locator(selector + ' svg')).toHaveCSS('color', 'rgb(255, 255, 255)');
    }
    if (width < 768) {
      await actions.scrollIntoViewIfNeeded();
      const top = page.getByRole('button', { name: 'Retour en haut' });
      const menu = page.getByRole('button', { name: 'Menu de navigation' });
      await expect(top).toBeInViewport();
      const topRect = await top.boundingBox();
      const menuRect = await menu.boundingBox();
      expect(topRect && menuRect && topRect.x + topRect.width <= menuRect.x).toBe(true);
      await menu.click();
      await page.getByRole('button', { name: 'Fermer le menu' }).click();
    }
    await actions.getByRole('button', { name: 'Masquer' }).click();
    await expect(page.locator('#statutsAppelsChart')).toBeHidden();
    await actions.getByRole('button', { name: 'Afficher' }).click();
    await expect(page.locator('#statutsAppelsChart')).toBeVisible();
    await page.getByLabel('Filtrer par agent (optionnel)').click();
    await page.getByRole('option', { name: /MARTIN-DUPONT/ }).click();
    await expect(page.getByRole('heading', { name: /Graphiques de performance.*MARTIN-DUPONT/ })).toBeVisible();
    await expect.poll(measure).toEqual({ page: width, overflow: [] });
    expect(unhandled).toEqual([]);
  });
}
