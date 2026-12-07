export interface MonthlyProspectionCampaign {
  id: number;
  name: string;
  type: "vente" | "lead_b2b";
}
export interface MonthlyProspectionRow {
  activity: string;
  departmentCode: string;
  department: string;
  count: number;
}
export interface MonthlyProspectionReport {
  id: string;
  campaign: MonthlyProspectionCampaign;
  period: {
    month: string;
    week?: string;
    dateStart: string;
    dateEnd: string;
    start: string;
    end: string;
    label: string;
  };
  generatedAt: string;
  expiresAt: string;
  totalProspects: number;
  rows: MonthlyProspectionRow[];
  results: {
    answeredCalls: number;
    closedResults: number;
    conversionRate: number | null;
    generatedRevenue: number;
    pendingRevenue: number;
    cancelledRevenue: number;
    resultLabel: string;
    resultBasis: string;
    revenueBasis: string;
  };
}
