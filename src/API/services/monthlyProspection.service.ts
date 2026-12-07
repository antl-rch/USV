import axios from "axios";
import { getRequest } from "../APICalls.ts";
import { MonthlyProspectionModel } from "../models/index.ts";
import type {
  ApiResponse,
  MonthlyProspectionCampaign,
  MonthlyProspectionReport,
} from "../../utils/types/index.ts";

const base = "/statistiques/mois-precedent";
export async function getMonthlyProspectionCampaigns(): Promise<
  MonthlyProspectionCampaign[]
> {
  const { data } = (await getRequest(`${base}/campagnes`)) as {
    data: ApiResponse<MonthlyProspectionCampaign[]>;
  };
  if (!data.success || !Array.isArray(data.data))
    throw new Error(data.message || "Impossible de charger les campagnes.");
  return data.data;
}
export async function getMonthlyProspectionReport(
  id: number,
  month?: string,
  week?: string,
): Promise<MonthlyProspectionModel> {
  const { data } = (await getRequest(`${base}/${id}`, {
    params: { month, week: week || undefined },
  })) as {
    data: ApiResponse<MonthlyProspectionReport>;
  };
  if (!data.success || !data.data)
    throw new Error(data.message || "Impossible de charger les statistiques.");
  return new MonthlyProspectionModel(data.data);
}
export async function downloadMonthlyProspectionReport(
  id: number,
  reportId: string,
): Promise<Blob> {
  try {
    const response = await getRequest(`${base}/${id}/export`, {
      responseType: "blob",
      params: { report_id: reportId },
    });
    return response.data as Blob;
  } catch (error: unknown) {
    if (
      axios.isAxiosError<Blob>(error) &&
      error.response?.data instanceof Blob
    ) {
      const body: unknown = await error.response.data.text().then((text) => {
        try {
          return JSON.parse(text) as unknown;
        } catch {
          return null;
        }
      });
      if (
        body &&
        typeof body === "object" &&
        "message" in body &&
        typeof body.message === "string"
      )
        throw new Error(body.message);
    }
    throw error;
  }
}
