import type { MouseEvent, ReactElement } from 'react';
import { MdClose } from 'react-icons/md';

import type { FacturationState } from '../../../hooks/index.ts';
import { formatBillingCurrency, formatBillingDate } from '../../../utils/scripts/index.ts';
import { Button, InvoiceEmailSelect } from '../index.ts';

interface FacturationEmailModalProps {
  state: FacturationState;
}

export function FacturationEmailModal({ state }: FacturationEmailModalProps): ReactElement | null {
  if (!state.isEmailModalOpen) return null;
  const stopPropagation = (event: MouseEvent): void => event.stopPropagation();

  return (
    <div className="facturationView__modal-backdrop" onClick={state.closeEmailModal}>
      <div className="facturationView__modal" onClick={stopPropagation}>
        <div className="facturationView__modal-header"><div><h2>Envoyer la facture</h2><p>Sélectionne un email proposé ou renseigne un destinataire personnalisé.</p></div><button type="button" onClick={state.closeEmailModal} disabled={state.isSendingInvoiceEmail}><MdClose /></button></div>
        <div className="facturationView__modal-content">
          <label className="facturationView__field"><span>Destinataire</span>
            <InvoiceEmailSelect inputId="facturationEmailRecipient" value={state.selectedRecipientEmail} options={state.emailOptions} onChange={state.setSelectedRecipientEmail} />
          </label>
          <div className="facturationView__todo">
            <div><span>Expéditeur</span><strong>contact@antl.fr</strong></div>
            <div><span>Objet</span><strong>{`antl – Facture ${formatBillingDate(state.resolvedPeriod.start)} → ${formatBillingDate(state.resolvedPeriod.end)}`}</strong></div>
            <div><span>Total CA HT</span><strong>{formatBillingCurrency(state.previewTotals.totalHt)}</strong></div>
          </div>
        </div>
        <div className="facturationView__modal-actions">
          <Button style="grey" type="button" onClick={state.closeEmailModal} disabled={state.isSendingInvoiceEmail}>Annuler</Button>
          <Button style={state.canSendInvoiceEmail ? 'gradient' : 'grey'} type="button" onClick={() => { void state.sendInvoiceEmail(); }} disabled={!state.canSendInvoiceEmail}>{state.isSendingInvoiceEmail ? 'Envoi...' : 'Envoyer la facture'}</Button>
        </div>
      </div>
    </div>
  );
}
