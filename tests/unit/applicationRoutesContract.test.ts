import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const EXPECTED_ROUTES = [
  '/',
  'auth',
  'home',
  'documentation',
  'mail',
  'mail/list',
  'mail/new',
  'mail/update/:id',
  'mail/convert',
  'booking',
  'commerciaux',
  'commerciaux/notes-direction',
  'commerciaux/mon_planning',
  'commerciaux/agenda-travail',
  'commerciaux/statistiques',
  'commercial',
  'commercial/sites-prospection',
  'commercial/facturation',
  'commercial/facturation/historique',
  'commercial/publications-reseaux-sociaux',
  'commercial/publications-reseaux-sociaux/historique',
  'commercial/devis',
  'commercial/configuration-antl',
  'operations',
  'operations/temps-de-travail',
  'operations/statistiques/suivi-mensuel-commercial',
  'operations/statistiques/mois-precedent',
  'operations/statistiques',
  'operations/vigie',
  'operations/qualite/statistiques',
  'operations/qualite/comparatif',
  'operations/statistiques/vigie',
  'operations/demandes-absence',
  'operations/employes',
  'operations/partenaires-externes',
  'partenaire',
  'partenaire/documents',
  'partenaire/statistiques',
  'partenaire/prospects',
  'partenaire/ecoutes',
  'operations/employes/new',
  'operations/employes/details/:id',
  'operations/employes/:id',
  'operations/postes',
  'operations/postes/new',
  'operations/postes/:id',
  'operations/materiel',
  'operations/materiel/telephonie',
  'operations/commandes',
  'operations/commandes/details/:id',
  'operations/qualite/signalements',
  'operations/statistiques/progpa',
  'operations/statistiques/comparatif',
  'operations/qualite/ecoutes',
  'operations/qualite',
  'operations/prospects',
  'operations/prospects/dirigeants',
  'operations/prospects/dirigeants/inject',
  'operations/prospects/dirigeants/:id',
  'operations/prospects/transfert',
  'operations/prospects/enrichissement',
  'campagnes',
  'campagnes/new',
  'campagnes/:id/supports/:support',
  'campagnes/:id',
  'operations/prospect/:id/inject',
  'incidents',
  'incidents/declarer',
  'incidents/qualification',
  'incidents/traitement',
  'incidents/traitement/:id',
  'incidents/liste',
  'supervision',
  'supervision/alertes',
  'supervision/alertes/historique',
  'prospects/import',
  'produits',
  'produits/new',
  'produits/:id',
  'paniers',
  'paniers/:idPanier/produits',
  'projets/new',
  'projets/mes_taches',
  'projets/:id/edit',
  'projets/:id/taches/new',
  'projets/:id/taches/:tacheId',
  'projets/:id/taches/:tacheId/edit',
  'projets/:id/taches',
  'projets',
  'projets/:id',
  '*',
] as const;

test('le manifeste de routes inclut les hubs et sous-vues autorisés', async () => {
  const source = await readFile('src/App.tsx', 'utf8');
  const routes = Array.from(
    source.matchAll(/<Route\s+path=(?:\{["']([^"']+)["']\}|["']([^"']+)["'])/g),
    (match) => match[1] ?? match[2],
  );

  assert.deepEqual(routes, EXPECTED_ROUTES);
});

test('les vues partenaire déduisent leur unique campagne sans sélecteur ni paramètre client', async () => {
  const [service, statistics, documents, prospects, recordings, adminHook, adminView] = await Promise.all([
    readFile('src/API/services/partenaireExterne.service.ts', 'utf8'),
    readFile('src/views/components/partenaireStatisticsDashboard/PartenaireStatisticsDashboard.tsx', 'utf8'),
    readFile('src/views/components/partenaireDocumentsContent/PartenaireDocumentsContent.tsx', 'utf8'),
    readFile('src/views/components/partenaireProspectsContent/PartenaireProspectsContent.tsx', 'utf8'),
    readFile('src/hooks/useQualiteEcoutes.ts', 'utf8'),
    readFile('src/hooks/usePartenairesExternesPage.ts', 'utf8'),
    readFile('src/views/layouts/partenairesExternes/PartenairesExternes.tsx', 'utf8'),
  ]);

  assert.doesNotMatch(service, /parameters\.set\('id_campagne'/);
  assert.doesNotMatch(statistics, /<label>Campagne<select/);
  assert.doesNotMatch(documents, /<label>Campagne<select/);
  assert.doesNotMatch(prospects, /<select/);
  assert.match(recordings, /showCampaignFilter: scope === 'operations'/);
  assert.match(adminHook, /id_campagnes_autorisees: \[id\]/);
  assert.match(adminView, /type="radio" name="partner-active-campaign"/);
});
