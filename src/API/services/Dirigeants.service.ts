import { getRequest, postRequest } from '../APICalls.ts';
import type {
  ApiResponse,
  PageDirigeants,
  LotRequest,
  LotAnalysis,
  LotOptions,
  FicheDirigeant,
} from '../../utils/types/index.ts';

async function read<T>(path: string, signal: AbortSignal): Promise<T> {
  const { data }: { data: ApiResponse<T> } = await getRequest(
    '/dirigeants' + path,
    { signal, timeout: 15000 },
  );
  if (!data.success || !data.data)
    throw new Error(data.message || 'Annuaire indisponible.');
  return data.data;
}
export const getDirigeants = (query: string, signal: AbortSignal) =>
  read<PageDirigeants>('?' + query, signal);
export const getDirigeant = (id: string, signal: AbortSignal) =>
  read<FicheDirigeant>('/' + encodeURIComponent(id), signal);

export const getLotOptions = (signal: AbortSignal) =>
  read<LotOptions>('/lots', signal);
async function submit<T>(
  path: string,
  body: LotRequest | { omitted: number[] },
) {
  const { data }: { data: ApiResponse<T> } = await postRequest(
    '/dirigeants/lots/' + path,
    body,
  );
  if (!data.success || !data.data)
    throw new Error(data.message || 'Traitement impossible.');
  return data.data;
}
export const analyzeLot = (query: string, request: LotRequest) =>
  submit<LotAnalysis>('analyse?' + query, request);
export const saveLotFilters = (query: string, request: LotRequest) =>
  submit<{ id: string }>('ciblages?' + query, request);
export const confirmLot = (id: string, omitted: number[]) =>
  submit<{ count: number }>(id + '/executer', { omitted });
