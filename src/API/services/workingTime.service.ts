import type { AxiosResponse } from 'axios';
import type { ApiResponse, CommercialActivityFilter, WorkingTimeReport } from '../../utils/types/index.ts';
import { getRequest } from '../APICalls.ts';

export async function getWorkingTime(mois: string, signal: AbortSignal): Promise<WorkingTimeReport> {
  const { data }: AxiosResponse<ApiResponse<WorkingTimeReport>> = await getRequest(
    '/supervision/temps-de-travail',
    { params: { mois }, signal },
  );
  if (data.success && data.data && Array.isArray(data.data.commerciaux)) return data.data;
  throw new Error(data.message || 'Impossible de charger le temps de travail.');
}

export async function downloadWorkingTime(mois: string, statut: CommercialActivityFilter): Promise<Blob> {
  const { data }: AxiosResponse<Blob> = await getRequest('/supervision/temps-de-travail', {
    params: { mois, statut, format: 'xlsx' },
    responseType: 'blob',
  });

  if (!(data instanceof Blob) || data.size === 0 || data.type !== 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
    throw new Error('Le téléchargement n’a pas renvoyé un fichier Excel valide.');
  }
  return data;
}
