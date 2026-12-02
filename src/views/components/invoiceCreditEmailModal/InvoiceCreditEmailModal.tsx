import type { ReactElement } from 'react';
import type { InvoiceHistoryState } from '../../../hooks/index.ts';
import { Button, InvoiceEmailSelect, Modal } from '../index.ts';

export function InvoiceCreditEmailModal({ state }: { state: InvoiceHistoryState }): ReactElement | null {
  const invoice = state.emailInvoice;
  if (!invoice) return null;
  return <Modal isVisible onClose={state.closeCreditEmail} title="Envoyer l’avoir" variant="confirm">
    <div className="facturationView__credit-email">
      <p>Sélectionnez une adresse proposée ou saisissez celle du destinataire.</p>
      <label className="facturationView__field" htmlFor="creditEmailRecipient"><span>Destinataire</span></label>
      <InvoiceEmailSelect inputId="creditEmailRecipient" value={state.emailRecipient} options={state.emailOptions} onChange={state.setEmailRecipient} />
      {state.emailOptionsUnavailable && <p role="status">Les adresses de la campagne sont indisponibles. Vous pouvez saisir une adresse manuellement.</p>}
      <div className="facturationView__todo">
        <div><span>Avoir</span><strong>{invoice.creditNumber}</strong></div>
        <div><span>Facture d’origine</span><strong>{invoice.number || '—'}</strong></div>
        <div><span>Campagne</span><strong>{invoice.campaign}</strong></div>
      </div>
      <div className="facturationView__credit-email-actions">
        <Button style="grey" onClick={state.closeCreditEmail}>Annuler</Button>
        <Button style="gradient" disabled={state.downloading !== null || !state.emailValid} onClick={() => { void state.sendCredit(); }}>Envoyer l’avoir</Button>
      </div>
    </div>
  </Modal>;
}
