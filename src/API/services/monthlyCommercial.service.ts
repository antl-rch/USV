import { getRequest, postRequest } from '../APICalls.ts';
import type { AxiosResponse } from 'axios';
import type { ApiResponse, MonthlyCommercialStats, MonthlyCommercialDateRange, MonthlyCommercialRangeStats, MonthlyPrimeClosure, MonthlyCommercial } from '../../utils/types/index.ts';

export async function getMonthlyCommercialsService(): Promise<MonthlyCommercial[]> {
  const response: AxiosResponse<ApiResponse<MonthlyCommercial[]>> = await getRequest('/employes/suivi-mensuel/commerciaux');
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de charger les commerciaux');
}
export async function getMonthlyCommercialStatsService(id: number | 'me', mois: string, campagne: string): Promise<MonthlyCommercialStats> {
  const params: Record<string, string> = { mois };
  if (campagne !== 'all') params.campagne = campagne;
  const response: AxiosResponse<ApiResponse<MonthlyCommercialStats>> = await getRequest(`/employes/suivi-mensuel/${id}/stats`, params);
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de charger le suivi mensuel');
}

export async function getMonthlyCommercialRangeStatsService(id: number | 'me', dates: MonthlyCommercialDateRange, campagne: string): Promise<MonthlyCommercialRangeStats> {
  const params = campagne === 'all' ? dates : { ...dates, campagne };
  const response: AxiosResponse<ApiResponse<MonthlyCommercialRangeStats>> = await getRequest(`/employes/suivi-mensuel/${id}/stats`, { params });
  const { success, data } = response.data;
  if (success && data?.synthese && Array.isArray(data.mois)) return data;
  throw new Error(response.data.message || 'Impossible de charger le suivi sur la période');
}

export async function downloadMonthlyCommercialPdf(id: number | 'me', period: { mois: string } | MonthlyCommercialDateRange, campagne: string): Promise<Blob> {
  const params = campagne === 'all' ? period : { ...period, campagne };
  const response: AxiosResponse<Blob> = await getRequest(`/employes/suivi-mensuel/${id}/pdf`, { params, responseType: 'blob' });
  if (!(response.data instanceof Blob) || response.data.type !== 'application/pdf' || response.data.size === 0) {
    throw new Error('Le téléchargement n’a pas renvoyé un document PDF valide.');
  }
  return response.data;
}

export async function addMonthlyPrimeAdjustmentService(id: number, data: { mois: string; request_id: string; montant: string; motif: string }): Promise<MonthlyPrimeClosure> {
  const response: AxiosResponse<ApiResponse<MonthlyPrimeClosure>> = await postRequest(`/employes/suivi-mensuel/${id}/ajustements`, data);
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible d’enregistrer l’ajustement');
}
