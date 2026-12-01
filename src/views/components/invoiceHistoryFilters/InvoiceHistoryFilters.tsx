import type { ReactElement } from 'react';
import type { InvoiceHistoryState } from '../../../hooks/index.ts';
import { Button } from '../index.ts';

export function InvoiceHistoryFilters({ state }: { state: InvoiceHistoryState }): ReactElement {
  const { filters, setFilter } = state;
  return <section className="facturationView__panel" aria-labelledby="invoice-filters-title">
    <div className="facturationView__panel-header"><div><h2 id="invoice-filters-title">Filtres de recherche</h2><p>Combinez les critères pour retrouver une facture.</p></div></div>
    <div className="facturationView__filters-grid facturationView__history-filters">
      <label className="facturationView__field"><span>Numéro ou campagne</span><input type="search" placeholder="Rechercher une facture" value={filters.search} onChange={event => setFilter('search', event.target.value)} /></label>
      <label className="facturationView__field"><span>Campagne</span><select value={filters.campaignId} onChange={event => setFilter('campaignId', event.target.value)}><option value="">Toutes les campagnes</option>{state.campaigns.map(campaign => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}</select></label>
      <label className="facturationView__field"><span>Type de facture</span><select value={filters.kind} onChange={event => setFilter('kind', event.target.value)}><option value="">Tous les types</option><option value="standard">Facture</option><option value="advance">Acompte</option><option value="final">Solde</option></select></label>
      <label className="facturationView__field"><span>Date d’émission à partir du</span><input type="date" value={filters.from} max={filters.to || undefined} onChange={event => setFilter('from', event.target.value)} /></label>
      <label className="facturationView__field"><span>Date d’émission jusqu’au</span><input type="date" value={filters.to} min={filters.from || undefined} onChange={event => setFilter('to', event.target.value)} /></label>
      <label className="facturationView__field"><span>PDF original</span><select value={filters.availability} onChange={event => setFilter('availability', event.target.value)}><option value="">Tous les PDF</option><option value="available">Disponible</option><option value="unavailable">Indisponible</option></select></label>
    </div>
    {filters.from && filters.to && filters.from > filters.to && <p className="facturationView__error" role="alert">La date de début doit précéder la date de fin.</p>}
    <div className="facturationView__history-filter-actions"><span aria-live="polite">{state.invoices.length} résultat(s) sur {state.total} facture(s)</span><Button style="white" onClick={state.resetFilters}>Réinitialiser les filtres</Button></div>
  </section>;
}
