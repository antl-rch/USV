import type { ReactElement } from 'react';
import { MdHistory } from 'react-icons/md';
import type { InvoiceHistoryState } from '../../../hooks/index.ts';
import { formatBillingCurrency, formatBillingDate } from '../../../utils/scripts/index.ts';
import { Button, Loader } from '../index.ts';

export function InvoiceHistoryTable({ state }: { state: InvoiceHistoryState }): ReactElement {
  return <section className="facturationView__panel"><div className="facturationView__panel-header"><MdHistory /><div><h2>Factures enregistrées</h2><p>Consultez les originaux archivés ou les duplicatas reconstitués.</p></div></div>
    {state.error && <div className="facturationView__error" role="alert">{state.error} <Button style="white" onClick={() => { void state.reload(); }}>Réessayer</Button></div>}
    {state.loading ? <Loader /> : state.invoices.length === 0 ? <p>Aucune facture ne correspond aux filtres.</p> : <div className="facturationView__table-wrapper"><table><thead><tr><th>Numéro</th><th>Campagne</th><th>Date</th><th>Période</th><th>Type</th><th>Montant HT</th><th>Montant TTC</th><th>Original</th></tr></thead><tbody>
      {state.invoices.map(invoice => <tr key={invoice.id}><td>{invoice.number || '—'}</td><td>{invoice.campaign}</td><td>{invoice.issuedAt ? formatBillingDate(invoice.issuedAt) : '—'}</td><td>{formatBillingDate(invoice.periodStart)} → {formatBillingDate(invoice.periodEnd)}</td><td>{invoice.kind === 'advance' ? 'Acompte' : invoice.kind === 'final' ? 'Solde' : 'Facture'}</td><td>{formatBillingCurrency(invoice.totalHt)}</td><td>{formatBillingCurrency(invoice.totalTtc)}</td><td>{invoice.originalAvailable || invoice.duplicateAvailable ? <div className="facturationView__history-document-actions"><Button style="seaGreen" disabled={state.downloading !== null} onClick={() => { void state.view(invoice); }}>{state.downloading === invoice.id ? 'Chargement…' : 'Consulter'}</Button><Button style="white" disabled={state.downloading !== null} onClick={() => { void state.download(invoice); }}>Télécharger</Button>{!invoice.originalAvailable && <small>Duplicata disponible</small>}</div> : 'Original indisponible · données insuffisantes pour un duplicata'}</td></tr>)}
    </tbody></table></div>}
  </section>;
}
