import Select from 'react-select';
import type { CommercialActivityFilter } from '../../../utils/types/index.ts';
import { createReactSelectStyles } from '../../../utils/styles/index.ts';
import { MdArrowBack, MdPictureAsPdf } from 'react-icons/md';
import type { MonthlyCommercialViewModel } from '../../../hooks/index.ts';
import { BackToTop, Button, Header, SubNav } from '../index.ts';
import { MonthlyCommercialActivity, MonthlyCommercialCampaignFilter, MonthlyCommercialProductionCards, MonthlyCommercialPrime, MonthlyCommercialPeriod, MonthlyCommercialAdjustments, MonthlyCommercialRange } from './index.ts';

const activityStyles = createReactSelectStyles<{ value: CommercialActivityFilter; label: string }, false>();
const commercialStyles = createReactSelectStyles<{ value: number; label: string }, false>();

export function MonthlyCommercialContent({ viewModel: vm }: { viewModel: MonthlyCommercialViewModel }) {
  return <div id="monthlyCommercial"><Header /><SubNav /><main><div className="monthlyCommercial__wrapper">
    <header className="monthlyCommercial__header monthlyCommercial__screen-only">
      <Button style="back" onClick={vm.navigateBack}><MdArrowBack /><span>{vm.isPersonal ? 'Retour aux commerciaux' : 'Retour aux statistiques'}</span></Button>
      <div><h1>{vm.isPersonal ? 'Statistiques' : 'Suivis mensuel commercial'}</h1><p>Activité, progression ProgPA et suivi mensuel de la prime.</p></div>
    </header>
    {!vm.isPersonal && <section className="monthlyCommercial__filters monthlyCommercial__screen-only" aria-label="Choix du commercial">
      <div><label htmlFor="commercial-activity">Statut des commerciaux</label><Select styles={activityStyles} inputId="commercial-activity" options={vm.activityOptions} value={vm.activityOptions.find(({ value }) => value === vm.activity)} onChange={(option) => vm.selectActivity(option?.value ?? 'active')} isSearchable={false} classNamePrefix="reactSelect" /></div>
      <div><label htmlFor="monthly-commercial">Commercial</label><Select styles={commercialStyles} inputId="monthly-commercial" options={vm.commercialOptions} value={vm.commercialOptions.find(({ value }) => value === vm.selectedCommercial?.id_employe) ?? null} onChange={(option) => vm.selectCommercial(option?.value ?? null)} isLoading={vm.directoryLoading} isDisabled={vm.directoryLoading || !!vm.directoryError} isClearable placeholder="Choisir un commercial…" noOptionsMessage={() => 'Aucun commercial pour ce statut'} classNamePrefix="reactSelect" /></div>
    </section>}
    <MonthlyCommercialPeriod viewModel={vm} />
    {vm.directoryError && <div className="monthlyCommercial__screen-only" role="alert">{vm.directoryError}<Button style="back" onClick={vm.retryDirectory}>Réessayer</Button></div>}
    {!vm.isPersonal && !vm.directoryLoading && !vm.directoryError && !vm.selectedCommercial && <p className="monthlyCommercial__empty monthlyCommercial__screen-only">Sélectionnez un commercial pour consulter son suivi mensuel.</p>}
    {vm.hasReportCommercial && !vm.periodError && <section className="monthlyCommercial__panels" aria-label={`Suivi de ${vm.commercialName}`}>
      <div className="monthlyCommercial__report-actions monthlyCommercial__screen-only">
        <MonthlyCommercialCampaignFilter viewModel={vm} />
        <div>
          <Button style="gradient" disabled={!vm.canExportPdf || vm.isExportingPdf} onClick={() => void vm.exportPdf()}>
            <MdPictureAsPdf aria-hidden="true" />
            {vm.isExportingPdf ? 'Génération du PDF…' : 'Télécharger le PDF'}
          </Button>
          {vm.pdfExportError && <p role="alert">{vm.pdfExportError}</p>}
        </div>
      </div>
      {vm.primeStatsError && <div className="monthlyCommercial__screen-only" role="alert">{vm.primeStatsError}<Button style="back" onClick={vm.retryStats}>Réessayer</Button></div>}
      {vm.isPrimeStatsLoading && <div className="monthlyCommercial__prime-state monthlyCommercial__screen-only" role="status">Chargement des statistiques…</div>}
      {vm.canExportPdf && <header className="monthlyCommercial__print-only monthlyCommercial__report-title">
        <h1>Suivi mensuel commercial</h1>
        <p><strong>{vm.commercialName}</strong> · {vm.selectedCampaignLabel}</p>
        <p>{vm.periodLabel}</p>
      </header>}
      {vm.primeStats && <>
        <MonthlyCommercialActivity stats={vm.primeStats.progpa_stats} campaignLabel={vm.selectedCampaignLabel} periodLabel={vm.periodLabel} />
        {vm.primeStats.production_campagne && <MonthlyCommercialProductionCards production={vm.primeStats.production_campagne} campaignLabel={vm.selectedCampaignLabel} />}
        <MonthlyCommercialPrime prime={vm.primeStats.prime} />
        {!vm.isPersonal && <MonthlyCommercialAdjustments viewModel={vm} />}
      </>}
      {vm.rangeStats && <MonthlyCommercialRange report={vm.rangeStats} campaignLabel={vm.selectedCampaignLabel} />}
    </section>}
  </div></main><BackToTop /></div>;
}
