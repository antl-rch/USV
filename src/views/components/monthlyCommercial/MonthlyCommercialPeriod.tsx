import Select from 'react-select';
import type { MonthlyCommercialViewModel } from '../../../hooks/index.ts';
import type { MonthlyCommercialPeriodPreset } from '../../../utils/types/index.ts';
import { createReactSelectStyles } from '../../../utils/styles/index.ts';
const periodStyles = createReactSelectStyles<{ value: MonthlyCommercialPeriodPreset; label: string }, false>();

const dateStyles = createReactSelectStyles<{ value: string; label: string }, false>();

export function MonthlyCommercialPeriod({ viewModel: vm }: { viewModel: MonthlyCommercialViewModel }) {
  return <section className="monthlyCommercial__filters monthlyCommercial__screen-only" aria-label="Période du suivi">
    <div><label htmlFor="monthly-period">Période</label><Select styles={periodStyles} inputId="monthly-period" options={vm.periodOptions} value={vm.periodOptions.find(({ value }) => value === vm.periodPreset)} onChange={(option) => vm.changePeriodPreset(option?.value ?? 'current')} isSearchable={false} /></div>
    {vm.isRange && <div className="monthlyCommercial__month-year">
      <div><label htmlFor="monthly-from">Date de début</label><input id="monthly-from" type="date" min="2000-01-01" max={vm.dates.date_fin || vm.today} value={vm.dates.date_debut} onChange={(event) => vm.changeDate('date_debut', event.target.value)} required /></div>
      <div><label htmlFor="monthly-to">Date de fin</label><input id="monthly-to" type="date" min={vm.dates.date_debut || '2000-01-01'} max={vm.today} value={vm.dates.date_fin} onChange={(event) => vm.changeDate('date_fin', event.target.value)} required /></div>
    </div>}
    {vm.periodPreset === 'custom' && <div className="monthlyCommercial__month-year">
      <div><label htmlFor="monthly-month">Mois</label><Select styles={dateStyles} inputId="monthly-month" options={vm.monthOptions} value={vm.monthOptions.find(({ value }) => value === vm.selectedMonthNumber)} onChange={(option) => { if (option) vm.selectMonthNumber(option.value); }} isSearchable={false} /></div>
      <div><label htmlFor="monthly-year">Année</label><Select styles={dateStyles} inputId="monthly-year" options={vm.yearOptions} value={vm.yearOptions.find(({ value }) => value === vm.selectedYear)} onChange={(option) => { if (option) vm.selectYear(option.value); }} noOptionsMessage={() => 'Année indisponible'} /></div>
    </div>}
    {!vm.isRange && vm.periodPreset !== 'custom' && <p className="monthlyCommercial__period-label">{vm.periodLabel}</p>}
    {vm.periodError && <p role="alert">{vm.periodError}</p>}
  </section>;
}
