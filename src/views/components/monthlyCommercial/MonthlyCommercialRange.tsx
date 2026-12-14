import type { MonthlyCommercialRangeStats } from '../../../utils/types/index.ts';
import { formatMonthlyCommercialDates } from '../../../utils/scripts/index.ts';
import { MonthlyCommercialActivity, MonthlyCommercialProductionCards } from './index.ts';

export function MonthlyCommercialRange({ report, campaignLabel }: {
  report: MonthlyCommercialRangeStats;
  campaignLabel: string;
}) {
  const { periode, progpa_stats, production } = report.synthese;
  return (
    <section className="monthlyCommercial__report-section" aria-label="Synthèse de la période">
      <h2>Synthèse de la période</h2>
      <MonthlyCommercialActivity stats={progpa_stats} periodLabel={formatMonthlyCommercialDates(periode)} campaignLabel={campaignLabel} />
      <MonthlyCommercialProductionCards production={production} campaignLabel={campaignLabel} />
    </section>
  );
}
