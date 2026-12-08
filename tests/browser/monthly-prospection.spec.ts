import { expect, test } from "@playwright/test";
import type { MonthlyProspectionReport } from "../../src/utils/types/index.ts";
import {
  ADMIN_USER,
  apiSuccess,
  fulfillJson,
  installApiRoute,
} from "./support.ts";
const report: MonthlyProspectionReport = {
  id: "00000000-0000-4000-8000-000000000019",
  campaign: { id: 19, name: "Maison HEMEL", type: "vente" },
  period: {
    month: "2026-11",
    dateStart: "2026-11-01",
    dateEnd: "2026-11-30",
    start: "2026-10-31T23:00:00Z",
    end: "2026-11-30T23:00:00Z",
    label: "novembre 2026",
  },
  generatedAt: "2026-12-07T19:00:00Z",
  expiresAt: "2026-12-07T19:10:00Z",
  totalProspects: 4430,
  rows: [
    {
      activity: "Hôtels",
      departmentCode: "33",
      department: "Gironde",
      count: 4430,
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
    resultBasis: "Ventes validées selon la règle des primes.",
    revenueBasis:
      "Montants des commandes créées sur le mois, selon leur statut actuel.",
  },
};
const user = {
  ...ADMIN_USER,
  poste: {
    ...ADMIN_USER.poste,
    permissions: {
      operations: { enabled: true, subsections: ["stats-mois-precedent"] },
    },
  },
};
test("droit dédié seul : hub, rapport, export du même instantané, expiration et mobile", async ({
  page,
}) => {
  const unhandled: string[] = [];
  let expired = false;
  await installApiRoute(
    page,
    async (route, request) => {
      if (request.path === "/statistiques/mois-precedent/campagnes") {
        await fulfillJson(route, apiSuccess([report.campaign]));
        return true;
      }
      if (request.path === "/statistiques/mois-precedent/19") {
        await fulfillJson(route, apiSuccess(report));
        return true;
      }
      if (request.path === "/statistiques/mois-precedent/19/export") {
        expect(new URLSearchParams(request.search).get("report_id")).toBe(
          report.id,
        );
        if (expired)
          await fulfillJson(
            route,
            {
              success: false,
              message:
                "Le rapport a expiré. Rechargez les données avant d’exporter.",
            },
            410,
          );
        else
          await route.fulfill({
            contentType:
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            body: Buffer.from("PK fixture XLSX"),
          });
        return true;
      }
      return false;
    },
    unhandled,
    user,
  );
  await page.goto("/operations/statistiques");
  await expect(page.locator("#statistiques h2")).toHaveText([
    "Stats mois précédent",
  ]);
  await page
    .getByRole("heading", { name: "Stats mois précédent", exact: true })
    .click();
  await expect(page).toHaveURL("/operations/statistiques/mois-precedent");
  await expect(
    page.getByRole("button", { name: "Exporter XLSX" }),
  ).toBeDisabled();
  await page.getByLabel("Campagne",{exact:true}).fill("HEMEL");
  await page.getByRole("option", { name: "Maison HEMEL", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Activités et zones géographiques" }),
  ).toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "Hôtels" }),
  ).toContainText("Gironde");
  await expect(
    page.getByRole("row").filter({ hasText: "Nombre d’appels aboutis" }),
  ).toContainText("103");
  await expect(
    page
      .getByRole("row")
      .filter({
        has: page.getByRole("cell", {
          name: "Nombre de Fiches contacté",
          exact: true,
        }),
      }),
  ).toContainText(/4[\s\u202f\u00a0]?430/);
  await expect(
    page.getByRole("row").filter({ hasText: "Taux de conversion" }),
  ).toContainText("0,0");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter XLSX" }).click();
  expect((await download).suggestedFilename()).toBe(
    "Statistiques_19_2026-11.xlsx",
  );
  await page.screenshot({
    path: "/tmp/usv-monthly-prospection.png",
    fullPage: true,
  });
  expired = true;
  await page.getByRole("button", { name: "Exporter XLSX" }).click();
  await expect(page.getByRole("alert")).toContainText("Le rapport a expiré");
  await page.getByRole("button", { name: "Recharger", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "/tmp/usv-monthly-prospection-mobile.png",
    fullPage: true,
  });
  expect(unhandled).toEqual([]);
});
test("aucun appel : tableau vide et taux non défini, sans zéro inventé", async ({
  page,
}) => {
  await installApiRoute(
    page,
    async (route, request) => {
      if (request.path === "/statistiques/mois-precedent/campagnes") {
        await fulfillJson(route, apiSuccess([report.campaign]));
        return true;
      }
      if (request.path === "/statistiques/mois-precedent/19") {
        await fulfillJson(
          route,
          apiSuccess({
            ...report,
            totalProspects: 0,
            rows: [],
            results: {
              ...report.results,
              answeredCalls: 0,
              conversionRate: null,
            },
          }),
        );
        return true;
      }
      return false;
    },
    [],
    user,
  );
  await page.goto("/operations/statistiques/mois-precedent");
  await page.getByLabel("Campagne",{exact:true}).fill("HEMEL");
  await page.getByRole("option", { name: "Maison HEMEL", exact: true }).click();
  await expect(
    page.getByText("Aucune fiche appelée sur cette période."),
  ).toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "Taux de conversion" }),
  ).toContainText("n.a.");
});

test("choisir un autre mois puis une semaine du mois courant transmet les bonnes bornes et efface la semaine au changement de mois", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-07T20:00:00Z"));
  const selections: { month: string | null; week: string | null }[] = [];
  await installApiRoute(
    page,
    async (route, request) => {
      if (request.path === "/statistiques/mois-precedent/campagnes") {
        await fulfillJson(route, apiSuccess([report.campaign]));
        return true;
      }
      if (request.path === "/statistiques/mois-precedent/19") {
        const q = new URLSearchParams(request.search),
          month = q.get("month"),
          week = q.get("week");
        selections.push({ month, week });
        await fulfillJson(
          route,
          apiSuccess({
            ...report,
            id: month + ":" + week,
            period: {
              ...report.period,
              month,
              week: week || undefined,
              label: month,
              dateStart: week || month + "-01",
              dateEnd: week || month + "-30",
            },
          }),
        );
        return true;
      }
      return false;
    },
    [],
    user,
  );
  await page.goto("/operations/statistiques/mois-precedent");
  await page.getByLabel("Campagne", { exact: true }).fill("HEMEL");
  await page.getByRole("option", { name: "Maison HEMEL", exact: true }).click();
  await expect.poll(() => selections.at(-1)?.month).toBe("2026-12");
  await page.getByLabel("Mois à extraire").fill("octobre 2026"); await page.getByRole("option",{name:"octobre 2026"}).click();
  await expect
    .poll(() => selections.at(-1))
    .toEqual({ month: "2026-10", week: null });
  await expect(page.getByLabel("Semaine du mois en cours")).toHaveCount(0);
  await page.getByLabel("Mois à extraire").fill("décembre 2026"); await page.getByRole("option",{name:"décembre 2026"}).click();
  await page.getByLabel("Semaine du mois en cours").click(); await page.getByRole("option",{name:"Du 01/12 au 06/12"}).click();
  await expect
    .poll(() => selections.at(-1))
    .toEqual({ month: "2026-12", week: "2026-12-01" });
  await page.getByLabel("Mois à extraire").fill("novembre 2026"); await page.getByRole("option",{name:"novembre 2026"}).click();
  await expect
    .poll(() => selections.at(-1))
    .toEqual({ month: "2026-11", week: null });
});
