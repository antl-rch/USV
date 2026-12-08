import assert from "node:assert/strict";
import test from "node:test";
import { MonthlyProspectionModel } from "../../src/API/models/monthlyProspection.model.ts";
import { hasAccessToPath } from "../../src/utils/scripts/permissions.ts";
import type {
  Employe,
  MonthlyProspectionReport,
} from "../../src/utils/types/index.ts";
const report: MonthlyProspectionReport = {
  id: "report",
  campaign: { id: 19, name: "HEMEL", type: "vente" },
  period: {
    month: "2026-11",
    dateStart: "2026-11-01",
    dateEnd: "2026-11-30",
    start: "2026-10-31T23:00:00Z",
    end: "2026-11-30T23:00:00Z",
    label: "novembre 2026",
  },
  generatedAt: "2026-12-07T12:00:00Z",
  expiresAt: "2026-12-07T12:10:00Z",
  totalProspects: 2,
  rows: [
    {
      activity: "Hôtel",
      departmentCode: "33",
      department: "Gironde",
      count: 2,
    },
  ],
  results: {
    answeredCalls: 103,
    closedResults: 0,
    conversionRate: 0,
    generatedRevenue: 0,
    pendingRevenue: 0,
    cancelledRevenue: 0,
    resultLabel: "Ventes validées",
    resultBasis: "Ventes validées",
    revenueBasis: "Commandes de novembre",
  },
};
test("vrais zéros, conversion non définie et total incohérent", () => {
  const model = new MonthlyProspectionModel(report);
  assert.equal(model.totalLabel, "2");
  assert.deepEqual(model.resultRows[0], {
    label: "Nombre de Fiches contacté",
    value: "2",
  });
  assert.match(model.resultRows[3].value, /0,0/);
  assert.match(model.resultRows[4].value, /0,00/);
  assert.equal(
    new MonthlyProspectionModel({
      ...report,
      results: { ...report.results, conversionRate: null },
    }).resultRows[3].value,
    "n.a.",
  );
  assert.throws(
    () => new MonthlyProspectionModel({ ...report, totalProspects: 3 }),
    /incohérent/,
  );
});
test("droit de poste dédié sur le hub et sur la page, aucun accès implicite depuis Vigie", () => {
  const user = {
    id_employe: 1,
    nom: "TEST",
    prenom: "Test",
    identifiant: "test",
    actif: true,
    poste: {
      id_poste: 1,
      libelle_poste: "Test",
      permissions: {
        operations: { enabled: true, subsections: ["stats-mois-precedent"] },
      },
    },
  } satisfies Employe;
  assert.equal(hasAccessToPath(user, "/operations/statistiques"), true);
  assert.equal(
    hasAccessToPath(user, "/operations/statistiques/mois-precedent"),
    true,
  );
  user.poste.permissions.operations.subsections = ["vigie"];
  assert.equal(
    hasAccessToPath(user, "/operations/statistiques/mois-precedent"),
    false,
  );
});

import { monthlyProspectionWeeks } from "../../src/utils/scripts/monthlyProspectionPeriod.ts";
test("semaines Paris tronquées au mois et à aujourd’hui ; nom d’export sans ambiguïté", () => {
  const weeks = monthlyProspectionWeeks(
    "2026-12",
    new Date("2026-12-07T20:00Z"),
  );
  assert.deepEqual(
    weeks.map((w) => w.value),
    ["2026-12-01", "2026-12-07"],
  );
  assert.match(weeks[0].label, /01\/12 au 06\/12/);
  assert.match(weeks[1].label, /07\/12 au 07\/12/);
  assert.deepEqual(
    monthlyProspectionWeeks("2026-11", new Date("2026-12-07T20:00Z")),
    [],
  );
  const model = new MonthlyProspectionModel({
    ...report,
    period: {
      ...report.period,
      month: "2026-12",
      week: "2026-12-07",
      dateStart: "2026-12-07",
      dateEnd: "2026-12-07",
    },
  });
  assert.equal(
    model.filename,
    "Statistiques_19_2026-12_2026-12-07_2026-12-07.xlsx",
  );
});
