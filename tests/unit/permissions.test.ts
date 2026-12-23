import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getAllowedSections,
  getFirstAllowedPath,
  getPartnerModules,
  hasAccessToPath,
  hasAccessToSection,
  hasAccessToSubsection,
  SECTIONS_CONFIG,
} from '../../src/utils/scripts/permissions.ts';
import type { Employe } from '../../src/utils/types/user.types.ts';

function createUser(overrides: Partial<Employe> = {}): Employe {
  return {
    id_employe: 1,
    identifiant: 'user-1',
    nom: 'Dupont',
    prenom: 'Jean',
    actif: true,
    ...overrides,
  };
}

test('les accès reposent uniquement sur les permissions explicites du poste', () => {
  const user = createUser({
    poste: {
      id_poste: 1,
      libelle_poste: 'Custom',
      permissions: {
        operations: { enabled: true, subsections: ['supervision', 'campagnes'] },
        commerciaux: { enabled: false, subsections: [] },
      },
    },
  });

  assert.equal(hasAccessToSection(user, 'operations'), true);
  assert.equal(hasAccessToSubsection(user, 'operations', 'supervision'), true);
  assert.equal(hasAccessToSubsection(user, 'operations', 'produits'), false);
  assert.equal(hasAccessToSection(user, 'commerciaux'), false);
});

test('un intitulé de poste privilégié ne donne aucun accès implicite', () => {
  const manager = createUser({
    poste: {
      id_poste: 2,
      libelle_poste: 'Sales Manager',
    },
  });

  const commercial = createUser({
    poste: {
      id_poste: 3,
      libelle_poste: 'Sales Junior',
    },
  });

  assert.equal(hasAccessToSection(manager, 'operations'), false);
  assert.equal(hasAccessToSubsection(manager, 'operations', 'produits'), false);
  assert.equal(hasAccessToSection(commercial, 'commerciaux'), false);
  assert.equal(hasAccessToSection(commercial, 'operations'), false);
  assert.equal(hasAccessToSubsection(commercial, 'commerciaux', 'mon_planning'), false);
});

test('hasAccessToPath applique le module sélectionné dans le menu parent', () => {
  const user = createUser({
    poste: {
      id_poste: 4,
      libelle_poste: 'Ops',
      permissions: {
        operations: { enabled: true, subsections: ['supervision', 'prospects', 'produits'] },
      },
    },
  });

  assert.equal(hasAccessToPath(user, '/supervision'), true);
  assert.equal(hasAccessToPath(user, '/prospects/import'), true);
  assert.equal(hasAccessToPath(user, '/operations/prospects'), true);
  assert.equal(hasAccessToPath(user, '/produits'), true);
  assert.equal(hasAccessToPath(user, '/operations/postes'), false);
  assert.equal(hasAccessToPath(user, '/commercial'), false);
});

test('agenda travail commerciaux exige son droit dédié sans confusion avec le menu commercial', () => {
  const agendaManager = createUser({
    poste: {
      id_poste: 15,
      libelle_poste: 'Manager agenda',
      permissions: {
        commerciaux: { enabled: true, subsections: ['agenda-travail'] },
        commercial: { enabled: false, subsections: [] },
      },
    },
  });
  const planningOnly = createUser({
    poste: {
      id_poste: 16,
      libelle_poste: 'Commercial',
      permissions: {
        commerciaux: { enabled: true, subsections: ['mon_planning'] },
      },
    },
  });

  assert.equal(hasAccessToPath(agendaManager, '/commerciaux'), true);
  assert.equal(hasAccessToPath(agendaManager, '/commerciaux/agenda-travail'), true);
  assert.equal(hasAccessToPath(agendaManager, '/commercial'), false);
  assert.equal(hasAccessToPath(planningOnly, '/commerciaux/agenda-travail'), false);
});

test('le partenaire accède au portail et uniquement à ses modules explicites', () => {
  const partner = createUser({
    account_type: 'partenaire_externe',
    permissions: {
      'documents-partenaire': true,
      'statistiques-partenaire': false,
    },
  });

  assert.equal(hasAccessToPath(partner, '/partenaire'), true);
  assert.equal(hasAccessToPath(partner, '/partenaire/documents'), true);
  assert.equal(hasAccessToPath(partner, '/partenaire/statistiques'), false);
  assert.equal(hasAccessToPath(partner, '/operations/commandes'), false);
  assert.equal(getFirstAllowedPath(partner), '/partenaire/documents');
  assert.deepEqual(getPartnerModules(partner).map(({ id }) => id), ['documents']);
});

test('le partenaire multi-vues arrive sur le portail de choix', () => {
  const partner = createUser({
    account_type: 'partenaire_externe',
    permissions: {
      'documents-partenaire': true,
      'statistiques-partenaire': true,
    },
  });

  assert.equal(getFirstAllowedPath(partner), '/partenaire');
});

test('les nouveaux modules partenaire disposent chacun de leur garde dédiée', () => {
  const prospectsOnly = createUser({
    account_type: 'partenaire_externe',
    permissions: { 'extraction-prospects-partenaire': true },
  });
  const recordingsOnly = createUser({
    account_type: 'partenaire_externe',
    permissions: { 'ecoutes-appels-partenaire': true },
  });

  assert.equal(hasAccessToPath(prospectsOnly, '/partenaire/prospects'), true);
  assert.equal(hasAccessToPath(prospectsOnly, '/partenaire/ecoutes'), false);
  assert.equal(hasAccessToPath(recordingsOnly, '/partenaire/ecoutes'), true);
  assert.equal(hasAccessToPath(recordingsOnly, '/partenaire/prospects'), false);
  assert.deepEqual(getPartnerModules(prospectsOnly).map(({ id }) => id), ['prospects']);
  assert.deepEqual(getPartnerModules(recordingsOnly).map(({ id }) => id), ['ecoutes']);
});

test('les écrans de modification RH exigent la permission gestion des accès', () => {
  const lecteurRh = createUser({
    poste: {
      id_poste: 9,
      libelle_poste: 'Lecture RH',
      permissions: {
        operations: { enabled: true, subsections: ['employes', 'postes'] },
        'access-management': { enabled: false },
      },
    },
  });
  const gestionnaireRh = createUser({
    poste: {
      ...lecteurRh.poste!,
      permissions: {
        ...lecteurRh.poste!.permissions,
        'access-management': { enabled: true },
      },
    },
  });

  assert.equal(hasAccessToPath(lecteurRh, '/operations/employes'), true);
  assert.equal(hasAccessToPath(lecteurRh, '/operations/employes/details/2'), true);
  assert.equal(hasAccessToPath(lecteurRh, '/operations/employes/new'), false);
  assert.equal(hasAccessToPath(lecteurRh, '/operations/employes/2'), false);
  assert.equal(hasAccessToPath(lecteurRh, '/operations/postes/2'), false);
  assert.equal(hasAccessToPath(gestionnaireRh, '/operations/employes/new'), true);
  assert.equal(hasAccessToPath(gestionnaireRh, '/operations/postes/2'), true);
});

test('la téléphonie exige son droit dédié en plus du droit matériel', () => {
  const materielOnly = createUser({
    poste: {
      id_poste: 12,
      libelle_poste: 'Gestion matériel',
      permissions: {
        operations: { enabled: true, subsections: ['materiel'] },
      },
    },
  });
  const telephonyManager = createUser({
    poste: {
      ...materielOnly.poste!,
      permissions: {
        operations: { enabled: true, subsections: ['materiel', 'telephonie'] },
      },
    },
  });

  assert.equal(hasAccessToPath(materielOnly, '/operations/materiel'), true);
  assert.equal(hasAccessToPath(materielOnly, '/operations/materiel/telephonie'), false);
  assert.equal(hasAccessToPath(telephonyManager, '/operations/materiel/telephonie'), true);
});

test('les sous-applications commerciales exigent leur droit dédié', () => {
  const user = createUser({
    poste: {
      id_poste: 8,
      libelle_poste: 'Gestion commerciale',
      permissions: {
        commercial: { enabled: true, subsections: ['devis', 'publications-reseaux-sociaux'] },
      },
    },
  });

  assert.equal(hasAccessToSection(user, 'commercial'), true);
  assert.equal(hasAccessToPath(user, '/commercial'), true);
  assert.equal(hasAccessToPath(user, '/commercial/devis'), true);
  assert.equal(hasAccessToPath(user, '/commercial/publications-reseaux-sociaux'), true);
  assert.equal(hasAccessToPath(user, '/commercial/publications-reseaux-sociaux/historique'), true);
  assert.equal(hasAccessToPath(user, '/commercial/facturation'), false);
  assert.equal(hasAccessToPath(user, '/commercial/configuration-antl'), false);
});

test('qualité et vigie ne réutilisent plus un droit opérationnel trop large', () => {
  const user = createUser({
    poste: {
      id_poste: 10,
      libelle_poste: 'Qualité',
      permissions: {
        operations: {
          enabled: true,
          subsections: ['qualite', 'qualite-ecoutes', 'vigie'],
        },
      },
    },
  });

  assert.equal(hasAccessToPath(user, '/operations/qualite'), true);
  assert.equal(hasAccessToPath(user, '/operations/qualite/ecoutes'), true);
  assert.equal(hasAccessToPath(user, '/operations/qualite/signalements'), false);
  assert.equal(hasAccessToPath(user, '/operations/qualite/statistiques'), false);
  assert.equal(hasAccessToPath(user, '/operations/vigie'), true);
  assert.equal(hasAccessToPath(user, '/supervision'), false);

  const orphanLeaf = createUser({
    poste: {
      id_poste: 11,
      libelle_poste: 'Écoute isolée',
      permissions: {
        operations: { enabled: true, subsections: ['qualite-ecoutes'] },
      },
    },
  });
  assert.equal(hasAccessToPath(orphanLeaf, '/operations/qualite/ecoutes'), false);
});

test('la matrice des postes recense chaque carte de hub comme sous-application', () => {
  const bySection = new Map(SECTIONS_CONFIG.map((section) => [
    section.id,
    section.subsections.map((subsection) => subsection.id),
  ]));

  assert.deepEqual(bySection.get('mail'), ['mail_new', 'mail_list', 'mail_convert']);
  assert.deepEqual(bySection.get('commercial'), [
    'sites-prospection',
    'publications-reseaux-sociaux',
    'facturation',
    'devis',
    'configuration-antl',
  ]);
  assert.deepEqual(bySection.get('operations'), [
    'supervision',
    'temps-de-travail',
    'stats-mois-precedent',
    'suivi-mensuel-commercial',
    'vigie',
    'commandes',
    'campagnes',
    'prospects',
    'produits',
    'qualite',
    'qualite-signalements',
    'qualite-ecoutes',
    'qualite-statistiques',
    'qualite-comparatif',
    'demandes-absence',
    'employes',
    'postes',
    'materiel',
    'telephonie',
  ]);
});

test('un employé multi-modules, dont le CTO, arrive sur le home', () => {
  const cto = createUser({
    poste: {
      id_poste: 5,
      libelle_poste: 'CTO',
      permissions: {
        mail: { enabled: true },
        booking: { enabled: true },
        operations: { enabled: true },
        commercial: { enabled: true },
        incidents: { enabled: true },
        commerciaux: { enabled: true },
        projets: { enabled: true },
      },
    },
  });

  assert.deepEqual(getAllowedSections(cto), ['mail', 'booking', 'operations', 'commercial', 'incidents', 'commerciaux', 'projets']);
  assert.equal(getFirstAllowedPath(cto), '/home');
  assert.equal(getFirstAllowedPath(null), '/auth');
});

test('un employé mono-module arrive sur le hub si plusieurs vues sont autorisées', () => {
  const operations = createUser({
    poste: {
      id_poste: 51,
      libelle_poste: 'Opérations',
      permissions: {
        operations: { enabled: true, subsections: ['commandes', 'prospects'] },
      },
    },
  });

  assert.equal(getFirstAllowedPath(operations), '/operations');
});

test('un employé avec une seule vue autorisée arrive directement sur cette vue', () => {
  const planningOnly = createUser({
    poste: {
      id_poste: 52,
      libelle_poste: 'Planning commercial',
      permissions: {
        commerciaux: { enabled: true, subsections: ['mon_planning'] },
      },
    },
  });

  assert.equal(getFirstAllowedPath(planningOnly), '/commerciaux/mon_planning');
});

test('les accès incidents suivent les modules du menu parent', () => {
  const lecteur = createUser({
    poste: {
      id_poste: 6,
      libelle_poste: 'Lecteur incidents',
      permissions: {
        incidents: { enabled: true, subsections: ['liste'] },
      },
    },
  });

  assert.equal(hasAccessToSection(lecteur, 'incidents'), true);
  assert.equal(hasAccessToSubsection(lecteur, 'incidents', 'liste'), true);
  assert.equal(hasAccessToPath(lecteur, '/incidents/liste'), true);
  assert.equal(hasAccessToPath(lecteur, '/incidents/traitement/12'), true);
  assert.equal(hasAccessToPath(lecteur, '/incidents/traitement'), false);
  assert.equal(hasAccessToPath(lecteur, '/incidents/declarer'), false);
  assert.equal(hasAccessToPath(lecteur, '/incidents/qualification'), false);
});

test('le module traitement ouvre uniquement les routes traitement', () => {
  const intervenant = createUser({
    poste: {
      id_poste: 7,
      libelle_poste: 'Intervenant incidents',
      permissions: {
        incidents: { enabled: true, subsections: ['traiter'] },
      },
    },
  });

  assert.equal(hasAccessToPath(intervenant, '/incidents/traitement'), true);
  assert.equal(hasAccessToPath(intervenant, '/incidents/traitement/12'), true);
  assert.equal(hasAccessToPath(intervenant, '/incidents/liste'), false);
});
test('le comparatif mensuel exige son droit dédié indépendamment de qualité', () => {
  for (const subsections of [[], ['qualite'], ['vigie'], ['qualite', 'qualite-statistiques']]) {
    const user = createUser({ poste: { id_poste: 1, libelle_poste: 'Analyste', permissions: { operations: { enabled: true, subsections } } } });
    assert.equal(hasAccessToPath(user, '/operations/qualite/comparatif'), false);
  }
  const allowed = createUser({ poste: { id_poste: 1, libelle_poste: 'Analyste', permissions: { operations: { enabled: true, subsections: ['qualite', 'qualite-comparatif'] } } } });
  assert.equal(hasAccessToPath(allowed, '/operations/qualite/comparatif'), true);
});

test('les trois supports de campagne héritent uniquement du droit Campagnes', () => {
  const allowed = createUser({ poste: { id_poste: 21, libelle_poste: 'Campagnes', permissions: { operations: { enabled: true, subsections: ['campagnes'] } } } });
  const denied = createUser({ poste: { id_poste: 22, libelle_poste: 'Prospects', permissions: { operations: { enabled: true, subsections: ['prospects'] } } } });
  for (const kind of ['plan-appel', 'objections', 'qui-sommes-nous']) {
    assert.equal(hasAccessToPath(allowed, `/campagnes/7/supports/${kind}`), true);
    assert.equal(hasAccessToPath(denied, `/campagnes/7/supports/${kind}`), false);
  }
});

test('le hub statistiques et ses routes respectent chaque droit dédié', () => {
  const routes = [
    ['vigie', '/operations/statistiques/vigie', '/operations/vigie'],
    ['qualite-statistiques', '/operations/statistiques/progpa', '/operations/qualite/statistiques'],
    ['qualite-comparatif', '/operations/statistiques/comparatif', '/operations/qualite/comparatif'],
  ];
  for (const [permission, canonical] of routes) {
    const user = createUser({ poste: { id_poste: 1, libelle_poste: 'Analyste', permissions: { operations: { enabled: true, subsections: [permission] } } } });
    assert.equal(hasAccessToPath(user, '/operations/statistiques'), true);
    for (const [, path, legacy] of routes) {
      assert.equal(hasAccessToPath(user, path), path === canonical);
      assert.equal(hasAccessToPath(user, legacy), path === canonical);
    }
    assert.equal(hasAccessToPath(user, '/operations/qualite'), false);
    assert.equal(SECTIONS_CONFIG.find(({ id }) => id === 'operations')?.subsections.find(({ id }) => id === permission)?.path, canonical);
  }
  for (const enabled of [false, true]) {
    const user = createUser({ poste: { id_poste: 1, libelle_poste: 'Sans statistiques', permissions: { operations: { enabled, subsections: ['qualite'] } } } });
    assert.equal(hasAccessToPath(user, '/operations/statistiques'), false);
  }
});

test('le suivi mensuel commercial exige son droit propre et ouvre le hub sans gestion RH', () => {
  const path = '/operations/statistiques/suivi-mensuel-commercial';
  for (const subsections of [[], ['employes'], ['vigie'], ['qualite-statistiques']]) {
    const user = createUser({ poste: { id_poste: 1, libelle_poste: 'Ops', permissions: { operations: { enabled: true, subsections } } } });
    assert.equal(hasAccessToPath(user, path), false);
  }
  const user = createUser({ poste: { id_poste: 1, libelle_poste: 'Analyse', permissions: { operations: { enabled: true, subsections: ['suivi-mensuel-commercial'] } } } });
  assert.equal(hasAccessToPath(user, path), true);
  assert.equal(hasAccessToPath(user, '/operations/statistiques'), true);
  assert.equal(hasAccessToPath(user, '/operations/employes/9'), false);
  assert.equal(hasAccessToPath(user, '/operations/employes/details/9'), false);
});

test('le transfert utilise le droit Prospects présenté dans le formulaire des postes', () => {
  assert.ok(SECTIONS_CONFIG.find(section => section.id === 'operations')?.subsections.some(section => section.id === 'prospects'));
  for (const [enabled, subsections, expected] of [[true, ['prospects'], true], [false, ['prospects'], false], [true, ['commandes'], false]] as const) {
    const user = createUser({ poste: { id_poste: 5, libelle_poste: 'Poste configuré', permissions: { operations: { enabled, subsections: [...subsections] } } } });
    assert.equal(hasAccessToPath(user, '/operations/prospects/transfert'), expected);
    assert.equal(hasAccessToPath(user, '/operations/prospects/dirigeants'), expected);
    assert.equal(hasAccessToPath(user, '/operations/prospects/dirigeants/12'), expected);
  }
});
