import type { ReactElement } from 'react';
import { MdArrowBack } from 'react-icons/md';
import { useInvoiceHistory } from '../../../hooks/index.ts';
import { WithAuth } from '../../../utils/middleware/index.ts';
import { BackToTop, Button, DocumentViewerModal, Header, InvoiceHistoryFilters, InvoiceHistoryTable, InvoiceCreditEmailModal, SubNav } from '../../components/index.ts';
import '../facturation/facturation.scss';

function FacturationHistory(): ReactElement {
  const state = useInvoiceHistory();
  return <div id="facturationView"><Header /><SubNav /><main><div className="facturationView__container">
    <div className="facturationView__back"><Button style="back" onClick={state.navigateBack}><MdArrowBack /><span>Retour à la facturation</span></Button></div>
    <section className="facturationView__hero"><div><p className="facturationView__eyebrow">Commercial / Facturation</p><h1>Historique des factures</h1><p className="facturationView__subtitle">Retrouvez les factures émises et téléchargez leur PDF original.</p></div></section>
    <InvoiceHistoryFilters state={state} />
    <InvoiceHistoryTable state={state} />
  </div></main><BackToTop />{state.viewer && <DocumentViewerModal isVisible fileName={state.viewer.fileName} fileType="pdf" fileUrl={state.viewer.url} onClose={state.closeViewer} />}<InvoiceCreditEmailModal state={state} /></div>;
}
const AuthenticatedFacturationHistory = WithAuth(FacturationHistory);
export default function FacturationHistoryRoute(): ReactElement {
  return <AuthenticatedFacturationHistory />;
}
