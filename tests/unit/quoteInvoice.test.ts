import test from 'node:test';
import assert from 'node:assert/strict';
import { getQuoteInvoiceCandidates } from '../../src/utils/scripts/quoteInvoice.ts';
import type { QuoteDraft } from '../../src/utils/types/quoteDraft.types.ts';

test('la reprise conserve les tarifs et impose de compléter les bases et quantités variables', () => {
  const quote: QuoteDraft = { id: 'q1', revision: 2, title: 'Projet', created_at: '', updated_at: '', snapshot: {
    version: 1, selectedTemplateIds: [], campaignType: 'qualified_appointment', commercialCommissionRate: null,
    appointmentRate: 75, appointmentDescription: 'RDV effectué', customClauses: [], thirdPartyServices: [],
    formState: { companyName: 'Client', contactName: '', contactRole: '', email: '', phone: '', needSummary: '', objective: '', budgetBand: '<3k', timeline: '', billingRhythm: 'commande', engagement: 'mission_unique', commercialConditions: '' },
    projectSections: [{ id: 'a', title: 'Projet', lines: [
      { id: 'p', label: 'Mise en place', description: 'Déploiement', amount: 500, included: false },
      { id: 'o', label: 'Offert', description: '', amount: 0, included: true, offered: true },
    ] }],
    flexibleServices: [{ id: 'prime', label: 'Prime', description: '', kind: 'prime', pricing: 'variable', amountKind: 'percentage', amount: 5, condition: 'Sur commandes signées' }],
  } };
  const result = getQuoteInvoiceCandidates(quote);
  assert.equal(result.length, 3);
  assert.equal(result.find(line => line.label === 'Mise en place')?.adjustment.value, 500);
  assert.equal(result.find(line => line.label === 'Mise en place')?.adjustment.comment, 'Déploiement');
  assert.deepEqual(result.find(line => line.label === 'Mise en place')?.adjustment.quoteSource, { quoteId: 'q1', revision: 2, lineId: 'projet:p' });
  assert.equal(result.find(line => line.label === 'Prime')?.adjustment.percentBase, -1);
  assert.equal(result.find(line => line.label === 'Rendez-vous')?.adjustment.quantity, 0);
  assert.match(result.find(line => line.label === 'Prime')?.adjustment.comment ?? '', /Sur commandes signées/);
  assert.ok(result.every(line => line.label !== 'Offert'));
});
