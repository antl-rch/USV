import type { MonthlyProspectionReport } from "../../utils/types/index.ts";

const count = new Intl.NumberFormat("fr-FR");
const money = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});
const percent = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
export class MonthlyProspectionModel {
  readonly report: MonthlyProspectionReport;
  constructor(report: MonthlyProspectionReport) {
    if (
      !report ||
      !Array.isArray(report.rows) ||
      !report.results ||
      !report.campaign ||
      !report.period ||
      typeof report.id !== "string" ||
      !Number.isSafeInteger(report.totalProspects) ||
      report.totalProspects < 0 ||
      report.rows.some(
        (row) => !Number.isSafeInteger(row.count) || row.count < 0,
      ) ||
      !Number.isSafeInteger(report.results.answeredCalls) ||
      report.results.answeredCalls < 0 ||
      !Number.isSafeInteger(report.results.closedResults) ||
      report.results.closedResults < 0 ||
      [
        report.results.generatedRevenue,
        report.results.pendingRevenue,
        report.results.cancelledRevenue,
      ].some((value) => !Number.isFinite(value)) ||
      (report.results.conversionRate !== null &&
        !Number.isFinite(report.results.conversionRate)) ||
      !Number.isFinite(Date.parse(report.generatedAt)) ||
      report.rows.reduce((sum, row) => sum + row.count, 0) !==
        report.totalProspects
    )
      throw new Error("Rapport mensuel incohérent. Réessayez.");
    this.report = report;
  }
  get periodLabel(): string {
    return this.report.period.label;
  }
  get totalLabel(): string {
    return count.format(this.report.totalProspects);
  }
  get generatedLabel(): string {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Europe/Paris",
    }).format(new Date(this.report.generatedAt));
  }
  get rows() {
    return this.report.rows.map((row) => ({
      ...row,
      key: JSON.stringify([row.activity, row.departmentCode]),
      countLabel: count.format(row.count),
    }));
  }
  get resultRows() {
    const r = this.report.results;
    return [
      { label: "Nombre de Fiches contacté", value: this.totalLabel },
      {
        label: "Nombre d’appels aboutis",
        value: count.format(r.answeredCalls),
      },
      {
        label: "Nombre de ventes / RDV conclus",
        value: count.format(r.closedResults),
      },
      {
        label: "Taux de conversion sur les appels aboutis",
        value:
          r.conversionRate === null ? "n.a." : percent.format(r.conversionRate),
      },
      { label: "CA généré", value: money.format(r.generatedRevenue) },
      { label: "CA en attente", value: money.format(r.pendingRevenue) },
      { label: "CA annulé", value: money.format(r.cancelledRevenue) },
    ];
  }
  get filename(): string {
    return `Statistiques_${this.report.campaign.id}_${this.report.period.month}${this.report.period.week ? `_${this.report.period.dateStart}_${this.report.period.dateEnd}` : ""}.xlsx`;
  }
}
