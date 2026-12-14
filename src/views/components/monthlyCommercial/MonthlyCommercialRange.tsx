import type { MonthlyCommercialRangeStats } from '../../../utils/types/index.ts';
import { formatMonthlyCommercialDates } from '../../../utils/scripts/index.ts';
import { MonthlyCommercialActivity, MonthlyCommercialPrime, MonthlyCommercialProductionCards } from './index.ts';

export function MonthlyCommercialRange({ report, campaignLabel }: {
  report: MonthlyCommercialRangeStats;
  campaignLabel: string;
}) {
  const { periode, progpa_stats, production } = report.synthese;
  return (
    <>
      <section className="monthlyCommercial__report-section" aria-label="Synthèse de la période">
        <h2>Synthèse de la période</h2>
        <MonthlyCommercialActivity stats={progpa_stats} periodLabel={formatMonthlyCommercialDates(periode)} campaignLabel={campaignLabel} />
        <MonthlyCommercialProductionCards production={production} campaignLabel={campaignLabel} />
      </section>
      <section className="monthlyCommercial__report-section" aria-label="Suivi de la prime mois par mois">
        <h2>Suivi de la prime mois par mois</h2>
        <p className="monthlyCommercial__report-note">Primes mensuelles du commercial, toutes campagnes confondues.</p>
        {report.mois.map(({ periode_prime, prime }) => (
          <MonthlyCommercialPrime key={periode_prime.mois} prime={prime} period={periode_prime} />
        ))}
      </section>
    </>
  );
}
