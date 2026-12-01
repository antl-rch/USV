import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { downloadInvoiceOriginalService, getInvoiceHistoryService } from '../API/services/index.ts';
import type { InvoiceHistoryItem } from '../utils/types/index.ts';
import { emptyInvoiceHistoryFilters, filterInvoiceHistory, invoiceHistoryCampaigns } from '../utils/scripts/index.ts';
import type { InvoiceHistoryFilters } from '../utils/scripts/index.ts';

export function useInvoiceHistory() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<InvoiceHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<InvoiceHistoryFilters>(emptyInvoiceHistoryFilters);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [viewer, setViewer] = useState<{ url: string; fileName: string } | null>(null);
  useEffect(() => () => { if (viewer) URL.revokeObjectURL(viewer.url); }, [viewer]);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setInvoices(await getInvoiceHistoryService()); }
    catch { setError('Impossible de charger l’historique des factures.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const filtered = useMemo(() => filterInvoiceHistory(invoices, filters), [invoices, filters]);
  const campaigns = useMemo(() => invoiceHistoryCampaigns(invoices), [invoices]);
  const setFilter = (key: keyof InvoiceHistoryFilters, value: string): void => setFilters(current => ({ ...current, [key]: value }));
  const resetFilters = (): void => setFilters(emptyInvoiceHistoryFilters());
  const download = async (invoice: InvoiceHistoryItem) => {
    setDownloading(invoice.id); setError('');
    try {
      const { blob, duplicate } = await downloadInvoiceOriginalService(invoice.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url;
      link.download = `${duplicate ? 'duplicata' : 'facture'}-${(invoice.number || String(invoice.id)).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    } catch { setError('Impossible de télécharger cette facture ou son duplicata.'); }
    finally { setDownloading(null); }
  };
  const view = async (invoice: InvoiceHistoryItem) => {
    setDownloading(invoice.id); setError('');
    try {
      const { blob, duplicate } = await downloadInvoiceOriginalService(invoice.id);
      setViewer({ url: URL.createObjectURL(blob), fileName: `${duplicate ? 'Duplicata' : 'Facture'} ${invoice.number || invoice.id}.pdf` });
    } catch { setError('Impossible de consulter cette facture ou son duplicata.'); }
    finally { setDownloading(null); }
  };
  return { loading, error, filters, setFilter, resetFilters, campaigns, invoices: filtered, total: invoices.length, downloading, download, view, viewer, closeViewer: () => setViewer(null), reload: load, navigateBack: () => { void navigate('/commercial/facturation'); } };
}

export type InvoiceHistoryState = ReturnType<typeof useInvoiceHistory>;
