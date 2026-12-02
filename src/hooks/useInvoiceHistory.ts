import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cancelInvoiceService, getCampagneByIdService, downloadInvoiceCreditService, downloadInvoiceOriginalService, getInvoiceHistoryService, sendInvoiceCreditService } from '../API/services/index.ts';
import { useAlert } from './useAlert.ts';
import { invoiceErrorMessage } from '../utils/scripts/index.ts';
import type { InvoiceEmailOption, InvoiceHistoryItem } from '../utils/types/index.ts';
import { buildInvoiceEmailOptions, emptyInvoiceHistoryFilters, filterInvoiceHistory, invoiceHistoryCampaigns, isValidEmail } from '../utils/scripts/index.ts';
import type { InvoiceHistoryFilters } from '../utils/scripts/index.ts';

export function useInvoiceHistory() {
  const navigate = useNavigate();
  const { showConfirm, showError, showSuccess } = useAlert();
  const [invoices, setInvoices] = useState<InvoiceHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<InvoiceHistoryFilters>(emptyInvoiceHistoryFilters);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [viewer, setViewer] = useState<{ url: string; fileName: string } | null>(null);
  const [emailInvoice, setEmailInvoice] = useState<InvoiceHistoryItem | null>(null);
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailOptions, setEmailOptions] = useState<InvoiceEmailOption[]>([]);
  const [emailOptionsUnavailable, setEmailOptionsUnavailable] = useState(false);
  useEffect(() => {
    if (!emailInvoice) return;
    let active = true;
    setEmailOptions([]); setEmailOptionsUnavailable(false);
    void getCampagneByIdService(emailInvoice.campaignId).then(campaign => {
      if (active) setEmailOptions(buildInvoiceEmailOptions(campaign.toJSON()));
    }).catch(() => { if (active) setEmailOptionsUnavailable(true); });
    return () => { active = false; };
  }, [emailInvoice]);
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
  const cancel = async (invoice: InvoiceHistoryItem): Promise<void> => {
    if (!await showConfirm(`Annuler la facture ${invoice.number || ''} de ${invoice.campaign} (${invoice.totalTtc.toFixed(2)} € TTC) ? Confirmez qu’aucun règlement n’a été reçu. Un avoir et un brouillon de remplacement seront créés. Si la facture a été envoyée, transmettez également l’avoir au client.`, 'Annuler cette facture', 'Créer l’avoir', 'Retour')) return;
    setDownloading(invoice.id);
    try { const credit = await cancelInvoiceService(invoice.id); await load(); await showSuccess(`L’avoir ${credit.number} a été créé. Vous pouvez maintenant créer une nouvelle facture.`, 'Facture annulée'); }
    catch (cause) { await showError(await invoiceErrorMessage(cause, 'Impossible d’annuler cette facture.'), 'Annulation impossible'); }
    finally { setDownloading(null); }
  };
  const viewCredit = async (invoice: InvoiceHistoryItem): Promise<void> => {
    setDownloading(invoice.id);
    try { const blob = await downloadInvoiceCreditService(invoice.id); setViewer({ url: URL.createObjectURL(blob), fileName: `Avoir ${invoice.creditNumber || ''}.pdf` }); }
    catch (cause) { await showError(await invoiceErrorMessage(cause, 'Impossible de consulter cet avoir.'), 'Avoir indisponible'); }
    finally { setDownloading(null); }
  };
  const replace = (invoice: InvoiceHistoryItem): void => { void navigate('/commercial/facturation', { state: { replacement: { campaignId: invoice.campaignId, periodStart: invoice.periodStart, periodEnd: invoice.periodEnd, draftId: invoice.replacementDraftId } } }); };
  const sendCredit = async (): Promise<void> => {
    if (!emailInvoice || !isValidEmail(emailRecipient.trim())) return;
    const invoice = emailInvoice;
    const recipient = emailRecipient.trim();
    setEmailInvoice(null);
    if (!await showConfirm(`Envoyer l’avoir ${invoice.creditNumber || ''} à ${recipient} ?`, 'Confirmer l’envoi', 'Envoyer', 'Retour')) { setEmailInvoice(invoice); return; }
    setDownloading(invoice.id);
    try { await sendInvoiceCreditService(invoice.id, recipient); setEmailRecipient(''); await showSuccess('L’avoir a été envoyé.', 'Envoi confirmé'); }
    catch (cause) { await showError(await invoiceErrorMessage(cause, 'Impossible d’envoyer cet avoir.'), 'Envoi impossible'); setEmailInvoice(invoice); }
    finally { setDownloading(null); }
  };
  return { loading, error, filters, setFilter, resetFilters, campaigns, invoices: filtered, total: invoices.length, downloading, download, view, cancel, viewCredit, replace, emailInvoice, emailRecipient, emailOptions, emailOptionsUnavailable, emailValid: isValidEmail(emailRecipient.trim()), setEmailRecipient, openCreditEmail: (invoice: InvoiceHistoryItem) => { setEmailRecipient(''); setEmailInvoice(invoice); }, closeCreditEmail: () => setEmailInvoice(null), sendCredit, viewer, closeViewer: () => setViewer(null), reload: load, navigateBack: () => { void navigate('/commercial/facturation'); } };
}

export type InvoiceHistoryState = ReturnType<typeof useInvoiceHistory>;
