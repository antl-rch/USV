import type { InvoiceAdjustment, QuoteDraft, QuotePdfPayload } from '../types/index.ts';
import { buildProjectQuotePricingLines, buildQuotePricingLines } from './devis.ts';
import { buildFlexibleQuoteLines, isQuoteFixedLine } from './quoteComposition.ts';

export interface QuoteInvoiceCandidate {
  id: string;
  label: string;
  detail: string;
  adjustment: InvoiceAdjustment;
  fixedTotalHt?: number;
}

/** Propose explicitement chaque ligne : aucune ligne conditionnelle n'est facturée automatiquement. */
export function getQuoteInvoiceCandidates(quote: QuoteDraft): QuoteInvoiceCandidate[] {
  const snapshot = quote.snapshot;
  const fromBlock = (block: typeof snapshot | NonNullable<typeof snapshot.additionalServiceBlocks>[number], prefix: string) =>
    buildQuotePricingLines(block.campaignType, block.commercialCommissionRate ?? undefined,
      block.appointmentRate ?? undefined, block.customClauses, block.appointmentDescription,
      block.conquestLineLabel, block.commercialCommissionDescription)
      .map(line => ({ ...line, id: `${prefix}:${line.id}`, pricing_basis: 'unit' as const }));
  const flexible = (snapshot.flexibleServices ?? []).map(service => ({ ...service, kind: service.kind ?? (service.pricing === 'fixed' ? 'prestation' as const : 'prime' as const) }));
  const lines: QuotePdfPayload['lines'] = [
    ...fromBlock(snapshot, 'principal'),
    ...(snapshot.additionalServiceBlocks ?? []).flatMap(block => fromBlock(block, block.id)),
    ...buildFlexibleQuoteLines(flexible).map(line => ({ ...line, id: `libre:${line.id}` })),
    ...buildProjectQuotePricingLines(snapshot.projectSections).map(line => ({ ...line, id: `projet:${line.id}` })),
  ];
  return lines.filter(line => !line.included && Number.isFinite(line.amount) && line.amount > 0 && line.label.trim()).map(line => {
    const percent = line.amount_kind === 'percentage';
    const unit = !percent && (line.pricing_basis === 'unit' || line.pricing_basis === 'variable' || line.line_type === 'prime');
    const comment = [`Devis : ${quote.title} (révision ${quote.revision})`, line.description].filter(Boolean).join('\n').slice(0, 2000);
    return {
      id: line.id,
      ...(isQuoteFixedLine(line) ? { fixedTotalHt: line.amount } : {}),
      label: line.label.slice(0, 200),
      detail: percent ? `${line.amount} % — base à renseigner` : unit ? `${line.amount} € HT par unité — quantité à renseigner` : `${line.amount} € HT`,
      adjustment: { label: line.label.slice(0, 200), comment, direction: 'addition' as const, unit: percent ? 'percent' as const : 'euro' as const, value: line.amount, vat: 'campaign' as const,
        quoteSource: { quoteId: quote.id, revision: quote.revision, lineId: line.id },
        ...(percent ? { percentBase: -1 } : unit ? { quantity: 0 } : {}) },
    };
  });
}
