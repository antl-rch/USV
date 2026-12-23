import { getRequest } from '../APICalls.ts';
import type {
  ApiResponse,
  PageDirigeants,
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
