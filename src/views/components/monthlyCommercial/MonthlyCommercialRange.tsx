import type { MonthlyCommercialRangeStats } from '../../../utils/types/index.ts';
import { formatMonthlyCommercialDates, formatMonthlyCommercialMonth } from '../../../utils/scripts/index.ts';
import { MonthlyCommercialActivity, MonthlyCommercialPrime, MonthlyCommercialProductionCards } from './index.ts';

export function MonthlyCommercialRange({ report, campaignLabel, commercialName }: {
  report: MonthlyCommercialRangeStats;
  campaignLabel: string;
  commercialName: string;
}) {
  return <>
    <section className="monthlyCommercial__report-section" aria-label="Synthèse de la période">
      <h2>Synthèse de la période</h2>
      <MonthlyCommercialActivity stats={report.synthese.progpa_stats} periodLabel={formatMonthlyCommercialDates(report.synthese.periode)} campaignLabel={campaignLabel} />
      <MonthlyCommercialProductionCards production={report.synthese.production} campaignLabel={campaignLabel} />
    </section>
    <section className="monthlyCommercial__report-section" aria-label="Détail mois par mois">
      <h2 className="monthlyCommercial__screen-only">Détail mois par mois</h2>
      {report.mois.map(({ periode, progpa_stats, production, prime, prime_mensuelle_applicable }) => (
        <article className="monthlyCommercial__report-section monthlyCommercial__report-month" key={periode.mois}>
          <div className="monthlyCommercial__report-heading">
            <h3>{formatMonthlyCommercialMonth(periode.mois)}</h3>
            <p className="monthlyCommercial__print-only">{commercialName} · {campaignLabel}</p>
          </div>
          <MonthlyCommercialActivity stats={progpa_stats} periodLabel={formatMonthlyCommercialDates(periode)} campaignLabel={campaignLabel} />
          <MonthlyCommercialProductionCards production={production} campaignLabel={campaignLabel} />
          <MonthlyCommercialPrime prime={prime} applicable={prime_mensuelle_applicable} />
        </article>
      ))}
    </section>
  </>;
}
