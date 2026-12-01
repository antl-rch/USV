import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyInvoiceHistoryFilters, filterInvoiceHistory, invoiceHistoryCampaigns } from '../../src/utils/scripts/index.ts';
import type { InvoiceHistoryItem } from '../../src/utils/types/index.ts';

const base: InvoiceHistoryItem = { id: 1, number: 'FAC-001', campaignId: 7, campaign: 'Alpha', issuedAt: '2026-11-30T23:30:00Z', periodStart: '2026-11-01', periodEnd: '2026-11-30', totalHt: 100, totalTtc: 120, kind: 'advance', originalAvailable: true, duplicateAvailable: false };
const invoices: InvoiceHistoryItem[] = [base, { ...base, id: 2, campaignId: 8, number: 'FAC-002', kind: 'final', issuedAt: '2026-11-01T10:00:00Z', originalAvailable: false, duplicateAvailable: false }, { ...base, id: 3, campaignId: 7, number: 'FAC-003', issuedAt: null }];

test('les filtres se combinent par identifiant de campagne, type, disponibilité et date française', () => {
  const filters = { ...emptyInvoiceHistoryFilters(), campaignId: '7', kind: 'advance', from: '2026-12-01', to: '2026-12-01', availability: 'available', search: 'fac-001' };
  assert.deepEqual(filterInvoiceHistory(invoices, filters).map(row => row.id), [1]);
  assert.deepEqual(filterInvoiceHistory(invoices, { ...filters, campaignId: '8' }), []);
  assert.deepEqual(filterInvoiceHistory(invoices, { ...emptyInvoiceHistoryFilters(), availability: 'unavailable' }).map(row => row.id), [2]);
  assert.deepEqual(filterInvoiceHistory(invoices, { ...emptyInvoiceHistoryFilters(), from: '2026-11-01' }).map(row => row.id), [1, 2]);
  assert.deepEqual(invoiceHistoryCampaigns(invoices).map(row => row.id), [7, 8]);
});
