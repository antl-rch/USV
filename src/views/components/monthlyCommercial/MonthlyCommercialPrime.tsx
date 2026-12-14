import type { MonthlyCommercialProduction, MonthlyCommercialStats, PrimeStats } from '../../../utils/types/index.ts';
import { formatMonthlyCommercialDates, formatMonthlyCommercialMonth, formatPrimeAmount } from '../../../utils/scripts/index.ts';
import { AgentPrimeGauge } from '../index.ts';

export function MonthlyCommercialProductionCards({ production, campaignLabel }: {
  production: MonthlyCommercialProduction;
  campaignLabel: string;
}) {
  return (
    <fieldset className="monthlyCommercial__fieldset">
      <legend>Production de la campagne — {campaignLabel}</legend>
      <div className="monthlyCommercial__progpa-kpis">
        <article className="monthlyCommercial__progpa-kpi-card">
          <span>Ventes validées</span><strong>{production.ventes_mois_count}</strong>
          <small>{formatPrimeAmount(production.ventes_mois_montant)}</small>
        </article>
        <article className="monthlyCommercial__progpa-kpi-card">
          <span>Rendez-vous hors annulations</span><strong>{production.leads_mois_count}</strong>
          <small>{formatPrimeAmount(production.leads_mois_valeur)}</small>
        </article>
        <article className="monthlyCommercial__progpa-kpi-card">
          <span>Production valorisée</span><strong>{formatPrimeAmount(production.valeur_realisee)}</strong>
        </article>
      </div>
    </fieldset>
  );
}

export function MonthlyCommercialPrime({ prime, period }: {
  prime: PrimeStats | null;
  period?: MonthlyCommercialStats['periode'];
}) {
  return (
    <fieldset className="monthlyCommercial__fieldset">
      <legend>{period ? formatMonthlyCommercialMonth(period.mois) : 'Suivi de la prime'}</legend>
      <p className="monthlyCommercial__fieldset-hint">{period
        ? formatMonthlyCommercialDates(period)
        : 'Prime mensuelle du commercial, toutes campagnes confondues.'}</p>
      {prime
        ? <AgentPrimeGauge stats={{ prime }} />
        : <div className="monthlyCommercial__prime-state">Aucun niveau de prime configuré pour ce commercial.</div>}
    </fieldset>
  );
}
