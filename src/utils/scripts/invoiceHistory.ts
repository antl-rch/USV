import type { InvoiceHistoryItem } from '../types/index.ts';

export interface InvoiceHistoryFilters {
  search: string;
  campaignId: string;
  kind: string;
  from: string;
  to: string;
  availability: string;
}

export const emptyInvoiceHistoryFilters = (): InvoiceHistoryFilters => ({ search: '', campaignId: '', kind: '', from: '', to: '', availability: '' });
const parisDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });

export function filterInvoiceHistory(invoices: InvoiceHistoryItem[], filters: InvoiceHistoryFilters): InvoiceHistoryItem[] {
  const term = filters.search.trim().toLocaleLowerCase('fr');
  return invoices.filter(invoice => {
    const date = invoice.issuedAt ? new Date(invoice.issuedAt) : null;
    const issuedDay = date && !Number.isNaN(date.getTime()) ? parisDate.format(date) : '';
    return (!term || `${invoice.number ?? ''} ${invoice.campaign}`.toLocaleLowerCase('fr').includes(term))
      && (!filters.campaignId || String(invoice.campaignId) === filters.campaignId)
      && (!filters.kind || (invoice.kind || 'standard') === filters.kind)
      && (!filters.from || Boolean(issuedDay && issuedDay >= filters.from))
      && (!filters.to || Boolean(issuedDay && issuedDay <= filters.to))
      && (!filters.availability || (filters.availability === 'available') === invoice.originalAvailable);
  });
}

export function invoiceHistoryCampaigns(invoices: InvoiceHistoryItem[]): { id: number; name: string }[] {
  const campaigns = new Map<number, string>();
  invoices.forEach(invoice => campaigns.set(invoice.campaignId, invoice.campaign));
  return [...campaigns].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'fr') || a.id - b.id);
}
