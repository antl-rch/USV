import type { AxiosResponse } from 'axios';
import type { ApiResponse, WorkingTimeReport } from '../../utils/types/index.ts';
import { getRequest } from '../APICalls.ts';

export async function getWorkingTime(mois: string, signal: AbortSignal): Promise<WorkingTimeReport> {
  const { data }: AxiosResponse<ApiResponse<WorkingTimeReport>> = await getRequest(
    '/supervision/temps-de-travail',
    { params: { mois }, signal },
  );
  if (data.success && data.data && Array.isArray(data.data.commerciaux)) return data.data;
  throw new Error(data.message || 'Impossible de charger le temps de travail.');
}
