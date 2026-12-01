import axios from 'axios';

export async function invoiceErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (axios.isAxiosError(error)) {
    let data: unknown = error.response?.data;
    if (typeof Blob !== 'undefined' && data instanceof Blob) {
      try { data = JSON.parse(await data.text()) as unknown; } catch { data = null; }
    }
    if (typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string' && data.message.trim()) return data.message;
    return fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}
