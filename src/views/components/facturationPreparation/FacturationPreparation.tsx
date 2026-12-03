import type { ReactElement } from 'react';
import { MdOutlineInsights } from 'react-icons/md';

import type { FacturationState } from '../../../hooks/index.ts';
import { formatBillingCurrency, formatBillingDate } from '../../../utils/scripts/index.ts';
import { Button } from '../index.ts';

interface FacturationPreparationProps {
  state: FacturationState;
}

interface PaymentPanelProps {
  state: FacturationState;
  invoiceId: number;
  invoiceNumber: string | null;
  totalTtc: number;
  paidTtc: number | null;
  localIssued: boolean;
  invoiceKind: string;
  payments: Array<{ id: string; paidDate: string; amountTtc: number }>;
}

function PaymentPanel({ state, invoiceId, invoiceNumber, totalTtc, paidTtc, localIssued, invoiceKind, payments }: PaymentPanelProps): ReactElement {
  return <>
    {payments.length > 0 && <details><summary>Règlements enregistrés</summary>{payments.map(payment => <p key={payment.id}>{formatBillingDate(payment.paidDate)} · {formatBillingCurrency(payment.amountTtc)} TTC</p>)}</details>}
    {localIssued && invoiceKind === 'advance' && ((paidTtc ?? 0) < totalTtc || state.hasPendingInvoicePayment(invoiceId)) && state.paymentDraft?.invoiceId !== invoiceId && <Button style="white" onClick={() => state.startInvoicePayment({ invoiceId, invoiceNumber, totalTtc, paidTtc, paymentSource: 'local' })}>Enregistrer un règlement</Button>}
    {state.paymentDraft?.invoiceId === invoiceId && <div><label>Montant reçu TTC<input type="number" min="0.01" step="0.01" disabled={state.paymentDraft.locked || state.isRecordingPayment} value={state.paymentDraft.amount} onChange={(event) => state.updatePaymentDraft('amount', event.target.value)} /></label><label>Date de réception<input type="date" disabled={state.paymentDraft.locked || state.isRecordingPayment} value={state.paymentDraft.paidDate} onChange={(event) => state.updatePaymentDraft('paidDate', event.target.value)} /></label>
      {state.paymentDraft.locked && <p>Une tentative doit être confirmée : réessayez pour vérifier son enregistrement sans doublon.</p>}
      <Button style="seaGreen" disabled={state.isRecordingPayment} onClick={() => { void state.recordInvoicePayment(); }}>{state.paymentDraft.locked ? 'Vérifier le règlement' : 'Valider le règlement'}</Button>
      {!state.paymentDraft.locked && <Button style="white" disabled={state.isRecordingPayment} onClick={state.cancelInvoicePayment}>Annuler</Button>}
    </div>}
  </>;
}

export function FacturationPreparation({ state }: FacturationPreparationProps): ReactElement {
  return (
    <article className="facturationView__panel">
      <div className="facturationView__panel-header"><MdOutlineInsights /><div><h2>Préparation de facture</h2><p>Vérifiez les éléments avant de télécharger ou d’envoyer la facture.</p></div></div>
      {state.paymentError && <p role="alert">{state.paymentError}</p>}
      {state.paInvoice?.provider_mismatch && <p role="alert">Les montants enregistrés sur VosFactures divergent. Un rapprochement est nécessaire avant toute réédition.</p>}
      <div className="facturationView__todo">
        <div><span>Campagne ciblée</span><strong>{state.selectedCampagne?.nom_campagne ?? '—'}</strong></div>
        <div><span>Période retenue</span><strong>{formatBillingDate(state.resolvedPeriod.start)} → {formatBillingDate(state.resolvedPeriod.end)}</strong></div>
        <div><span>Facturé à</span><strong>{state.resolvedBillingProfile?.fields.find((field) => field.label === 'Société facturée')?.value ?? '—'}</strong></div>
        <div><span>Source identité</span><strong>{state.resolvedBillingProfile?.sourceLabel ?? '—'}</strong></div>
        <div><span>Numéro de facture</span><strong>{state.isLoadingPaInvoice ? 'Chargement...' : state.paInvoice?.invoice_number || 'Attribué à la génération'}</strong></div>
      </div>
      <section className="facturationView__adjustments" aria-label="Factures et brouillons">
        <h3>Facture de la période</h3>
        <p>{state.invoiceKey === 'legacy' ? 'Facture historique de cette période.' : 'Facture distincte sélectionnée.'} Enregistrez le brouillon avant de changer de facture.</p>
        {state.invoiceKey !== 'legacy' && <div className="facturationView__adjustment-fields"><label>Nom de l’échéance<input maxLength={120} disabled={state.adjustmentsLocked} value={state.invoicePlan.label} onChange={(event) => state.setInvoicePlanField('label', event.target.value)} placeholder="Ex. Lancement, livraison" /></label><label>Date prévue<input type="date" disabled={state.adjustmentsLocked} value={state.invoicePlan.plannedDate} onChange={(event) => state.setInvoicePlanField('plannedDate', event.target.value)} /></label></div>}
        <Button style="seaGreen" disabled={state.draftSaving} onClick={state.createInvoice}>Nouvelle facture</Button>
        <Button style="white" disabled={state.draftSaving} onClick={() => { void state.loadPeriodInvoices(); }}>Voir les factures et brouillons</Button>
        <Button style="white" disabled={state.invoiceKey === 'legacy' || state.adjustmentsLocked || state.draftSaving} onClick={() => { void state.saveInvoiceDraft(); }}>{state.draftSaving ? 'Enregistrement…' : 'Enregistrer le brouillon'}</Button>
        {state.periodInvoices && <div><strong>Factures enregistrées</strong>{state.periodInvoices.length === 0 && <p>Aucune facture enregistrée pour cette période.</p>}{state.periodInvoices.map(invoice => <div key={invoice.invoice_key ?? 'legacy'}><Button style="white" onClick={() => state.selectInvoiceKey(invoice.invoice_key ?? 'legacy')}>{invoice.invoice_number || invoice.internal_reference} · {invoice.status}</Button>{invoice.local_issued && invoice.id_campaign_invoice !== null && <PaymentPanel state={state} invoiceId={invoice.id_campaign_invoice} invoiceNumber={invoice.invoice_number} totalTtc={invoice.total_ttc} paidTtc={invoice.local_paid_ttc ?? 0} localIssued invoiceKind={invoice.invoice_kind ?? 'standard'} payments={invoice.local_payments ?? []} />}</div>)}</div>}
        {state.periodDrafts && <div><strong>Brouillons enregistrés</strong>{state.periodDrafts.length === 0 && <p>Aucun brouillon pour cette période.</p>}{state.periodDrafts.filter(draft => !state.periodInvoices?.some(invoice => invoice.invoice_key === draft.id && (invoice.provider_invoice_id || invoice.source_claimed))).map(draft => <div key={draft.id}><Button style="white" onClick={() => state.restoreInvoiceDraft(draft)}>Reprendre {draft.snapshot.label || 'le brouillon'}{draft.snapshot.plannedDate ? ` · prévu le ${formatBillingDate(draft.snapshot.plannedDate)}` : ''} · révision {draft.revision}</Button><Button style="red" disabled={state.draftSaving} onClick={() => { void state.deleteInvoiceDraft(draft); }}>Supprimer le brouillon</Button></div>)}</div>}
      </section>
      <label className="facturationView__field"><span>Type de facture</span>
        <select value={state.invoiceKind} disabled={state.adjustmentsLocked} onChange={(event) => state.setInvoicePlanField('kind', event.target.value)}>
          <option value="standard">Facture</option><option value="advance">Facture d’acompte</option><option value="final">Facture de solde</option>
        </select>
      </label>
      {state.invoiceKind === 'final' && <p>Le solde reprend tous les forfaits restants d’un seul devis, dans la même révision. La TVA doit correspondre aux acomptes.</p>}
      <label className="facturationView__field"><span>Composition de la facture</span>
        <select value={state.manualOnly ? 'manual' : 'campaign'} disabled={state.adjustmentsLocked} onChange={(event) => state.setManualOnly(event.target.value === 'manual')}>
          <option value="campaign">Activité de campagne et ajustements</option>
          <option value="manual">Prestations et ajustements uniquement</option>
        </select>
      </label>
      {state.isLeadCampaign && state.manualOnly && <p>Renseignez le nombre de rendez-vous à réaliser et leur prix dans les lignes ci-dessous. Les rendez-vous réalisés ne sont pas automatiquement déduits de ce montant lors d’une prochaine facture.</p>}
      <section className="facturationView__adjustments" aria-label="Reprise d’un devis">
        <h3>Reprendre des lignes d’un devis</h3>
        <p>Choisissez les prestations à ajouter à cette facture. Vous pourrez ensuite ajuster leurs montants plus bas. Les devis proposés sont des brouillons : vérifiez leur acceptation.</p>
        {state.quoteSummaries === null ? <Button style="seaGreen" disabled={state.quoteLoading || state.adjustmentsLocked} onClick={() => { void state.loadQuoteSummaries(); }}>Charger les devis</Button> : <label>Devis
          <select aria-label="Devis à reprendre" disabled={state.quoteLoading || state.adjustmentsLocked} value={state.selectedQuote?.id ?? ''} onChange={(event) => { void state.selectQuote(event.target.value); }}>
            <option value="">Choisir un devis</option>
            {state.quoteSummaries.map(quote => <option value={quote.id} key={quote.id}>{quote.title}</option>)}
          </select>
        </label>}
        {state.quoteError && <p role="alert">{state.quoteError}</p>}
        {state.selectedQuote && <><p>Client du devis : <strong>{state.selectedQuote.snapshot.formState.companyName || 'Non renseigné'}</strong>. Les prestations incluses ou offertes ne sont pas proposées. Vérifiez les montants variables avant émission.</p>
          {state.quoteAllocations.length > 0 && <div><h4>Factures associées au devis</h4>
            {state.quoteAllocations.some(row => row.paymentSource === 'vosfactures') && <Button style="white" disabled={state.quoteLoading} onClick={() => { void state.refreshQuotePayments(); }}>Actualiser les paiements VosFactures</Button>}
            {state.quoteAllocations.filter((row, index, rows) => rows.findIndex(item => item.invoiceId === row.invoiceId) === index).map(row => <div key={row.invoiceId}>
              <p>{row.invoiceKind === 'advance' ? 'Acompte' : 'Facture'} {row.invoiceNumber || 'en cours'} · {formatBillingCurrency(row.totalTtc)} TTC · {row.paymentStatus === 'paid' ? 'Payé' : row.paymentStatus === 'partial' ? 'Partiellement payé' : row.paymentStatus === 'issued' || row.paymentStatus === 'sent' ? 'Non soldé' : row.paymentStatus === 'pending' ? 'Génération à reprendre' : 'Statut à vérifier'} · {row.paidTtc === null ? 'Montant encaissé non communiqué' : `${formatBillingCurrency(row.paidTtc)} encaissé`}{row.paymentSource === 'vosfactures' ? (row.paymentRefreshed ? ' · actualisé' : ' · dernier état connu') : ''}</p>
              {row.paymentSource === 'local' && !state.periodInvoices?.some(invoice => invoice.id_campaign_invoice === row.invoiceId) && <PaymentPanel state={state} invoiceId={row.invoiceId} invoiceNumber={row.invoiceNumber} totalTtc={row.totalTtc} paidTtc={row.paidTtc} localIssued={row.localIssued} invoiceKind={row.invoiceKind} payments={row.payments ?? []} />}
            </div>)}
          </div>}
          {state.quoteCandidates.length === 0 && <p>Aucune ligne tarifée à reprendre.</p>}
          <div className="facturationView__quote-lines">
            {state.quoteCandidateRows.map(candidate => <article className="facturationView__quote-line" key={candidate.id}>
              <div className="facturationView__quote-line-heading">
                <div><h4>{candidate.label}</h4><p>{candidate.fixedTotalHt === undefined ? candidate.detail : `Montant du devis : ${formatBillingCurrency(candidate.fixedTotalHt)} HT`}</p></div>
                <span className={`facturationView__quote-line-status ${candidate.added ? 'facturationView__quote-line-status--added' : candidate.exhausted ? 'facturationView__quote-line-status--unavailable' : 'facturationView__quote-line-status--available'}`}>
                  {candidate.added ? 'Ajouté à cette facture' : candidate.exhausted ? 'Entièrement réservé ou facturé' : candidate.remaining === null ? 'Montant à déterminer' : 'Disponible'}
                </span>
              </div>
              {candidate.remaining !== null && <div className="facturationView__quote-line-amounts">
                <div><span>Disponible à facturer</span><strong>{formatBillingCurrency(candidate.remaining)} HT</strong></div>
                {candidate.allocated > 0 && <div><span>Déjà réservé ou facturé</span><strong>{formatBillingCurrency(candidate.allocated)} HT</strong></div>}
              </div>}
              <div className="facturationView__quote-line-actions">
                <Button style="seaGreen" disabled={candidate.disabled} onClick={() => state.addQuoteCandidate(candidate.id)}>Ajouter cette ligne</Button>
                {candidate.remaining !== null && candidate.fixedTotalHt !== undefined && candidate.remaining >= Math.round(candidate.fixedTotalHt * 50) / 100 && <Button style="white" disabled={candidate.disabled} onClick={() => state.addQuoteCandidate(candidate.id, 'half')}>Ajouter 50 %</Button>}
              </div>
            </article>)}
          </div>
        </>}
      </section>
      <section className="facturationView__adjustments" aria-label="Ajustements de facture">
        <h3>Ajustements de facture</h3>
        <p>Ajouts et déductions HT. Vérifiez les quantités et bases des lignes ajoutées depuis un devis. Les pourcentages portent par défaut sur le sous-total HT initial de {formatBillingCurrency(state.baseTotals.totalHt)} ; vous pouvez préciser une autre base.</p>
        {state.adjustments.map((row, index) => (
          <fieldset key={index} disabled={state.adjustmentsLocked}>
            <legend>Ajustement {index + 1}</legend>
            <label>Libellé<input aria-label={`Libellé ${index + 1}`} maxLength={200} value={row.label} onChange={(event) => state.updateAdjustment(index, { label: event.target.value })} /></label>
            <label>Commentaire<textarea aria-label={`Commentaire ${index + 1}`} maxLength={2000} value={row.comment} onChange={(event) => state.updateAdjustment(index, { comment: event.target.value })} /></label>
            <div className="facturationView__adjustment-fields">
              <label>Sens<select aria-label={`Sens ${index + 1}`} value={row.direction} onChange={(event) => state.updateAdjustment(index, { direction: event.target.value === 'deduction' ? 'deduction' : 'addition' })}><option value="addition">Ajouter (+)</option><option value="deduction">Retirer (-)</option></select></label>
              <label>Unité<select aria-label={`Unité ${index + 1}`} value={row.unit} onChange={(event) => state.updateAdjustment(index, { unit: event.target.value === 'percent' ? 'percent' : 'euro', quantity: undefined, percentBase: undefined })}><option value="euro">Euros HT</option><option value="percent">Pourcentage</option></select></label>
              <label>{row.unit === 'euro' ? 'Prix unitaire HT' : 'Taux (%)'}<input aria-label={`Valeur ${index + 1}`} type="number" min="0.01" step="0.01" value={row.value || ''} onChange={(event) => state.updateAdjustment(index, { value: Number(event.target.value) })} /></label>
              {row.unit === 'euro' ? <label>Quantité<input aria-label={`Quantité ${index + 1}`} type="number" min="0.01" step="0.01" value={row.quantity ?? 1} onChange={(event) => state.updateAdjustment(index, { quantity: event.target.value === '' ? 0 : Number(event.target.value) })} /></label> : <label>Base HT personnalisée<input aria-label={`Base HT ${index + 1}`} type="number" min="0" step="0.01" placeholder="Sous-total initial" value={row.percentBase ?? ''} onChange={(event) => state.updateAdjustment(index, { percentBase: event.target.value === '' ? undefined : Number(event.target.value) })} /></label>}
              <label>TVA<select aria-label={`TVA ${index + 1}`} value={row.vat} onChange={(event) => state.updateAdjustment(index, { vat: event.target.value === 'none' ? 'none' : 'campaign' })}><option value="campaign">TVA campagne</option><option value="none">Hors champ TVA</option></select></label>
            </div>
            <p>Montant HT : <strong>{formatBillingCurrency(state.adjustmentPreview.lines[index]?.totalHt ?? 0)}</strong></p>
            <Button style="grey" onClick={() => state.removeAdjustment(index)} disabled={state.adjustmentsLocked}>Supprimer l’ajustement {index + 1}</Button>
          </fieldset>
        ))}
        <Button style="seaGreen" onClick={state.addAdjustment} disabled={state.adjustmentsLocked || state.adjustments.length >= 50}>Ajouter un ajustement</Button>
        {state.adjustmentPreview.error && <p role="alert">{state.adjustmentPreview.error}</p>}
        <p>Total final : <strong>{formatBillingCurrency(state.previewTotals.totalHt)} HT / {formatBillingCurrency(state.previewTotals.totalTtc)} TTC</strong></p>
        {(state.paInvoice?.provider_invoice_id || state.paInvoice?.source_claimed) && <p>Les ajustements sont conservés pour cette facture.</p>}
      </section>
      <div className="facturationView__placeholder">
        <div className="facturationView__placeholder-actions">
          <Button style={state.canGenerateInvoice ? 'seaGreen' : 'grey'} onClick={() => { void state.generateFacturX(); }} disabled={!state.canGenerateInvoice || state.isGeneratingFacturX}>{state.isGeneratingFacturX ? 'Génération...' : 'Télécharger la facture (pdf format Factur-X)'}</Button>
          {state.isSwissLifeCampaign && !state.manualOnly && (
            <Button style={state.canGenerateInvoice ? 'seaGreen' : 'grey'} onClick={() => { void state.generateFacturXLot10Rdv(); }} disabled={!state.canGenerateInvoice || state.isGeneratingFacturX}>
              Lot(s) de 10 rendez-vous qualifiés
            </Button>
          )}
          <Button style={state.canGenerateInvoice ? 'seaGreen' : 'grey'} onClick={state.openEmailModal} disabled={!state.canGenerateInvoice}>Envoyer la facture par email</Button>
        </div>
      </div>
    </article>
  );
}
