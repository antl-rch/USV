import type { CSSProperties } from 'react';
import Select from 'react-select';
import type { MonthlyCommercialViewModel } from '../../../hooks/index.ts';
import type { QualiteProgpaStatsResponse } from '../../../utils/types/index.ts';
import { QUALITE_FOLLOWUP_COLOR, formatQualitePercent, formatQualiteProgpa, getQualiteStepColor } from '../../../utils/scripts/index.ts';
import { createReactSelectStyles } from '../../../utils/styles/index.ts';

const campaignStyles = createReactSelectStyles<{ value: string; label: string }, false>();

export function MonthlyCommercialCampaignFilter({ viewModel: vm }: { viewModel: MonthlyCommercialViewModel }) {
  return <div className="monthlyCommercial__stats-campaign-filter monthlyCommercial__screen-only">
    <label htmlFor="stats-campaign-filter">Campagne affichée</label>
    <Select
      styles={campaignStyles}
      inputId="stats-campaign-filter"
      options={vm.statsCampaignOptions}
      value={vm.statsCampaignOptions.find(({ value }) => value === vm.selectedStatsCampaignId) ?? null}
      onChange={(option) => vm.setSelectedStatsCampaignId(option?.value ?? 'all')}
      isDisabled={vm.isPrimeStatsLoading || !!vm.primeStatsError}
      isClearable={false}
      classNamePrefix="reactSelect"
    />
  </div>;
}

interface ActivityProps {
  stats: QualiteProgpaStatsResponse;
  campaignLabel: string;
  periodLabel: string;
}

export function MonthlyCommercialActivity({ stats, campaignLabel, periodLabel }: ActivityProps) {
  return (
    <fieldset className="monthlyCommercial__fieldset">
      <legend>Volume d’appels &amp; ProgPA — {periodLabel}</legend>
      <div className="monthlyCommercial__progpa-kpis">
        <article className="monthlyCommercial__progpa-kpi-card">
          <span>Volume d’appels</span>
          <strong>{stats.synthese.total_appels}</strong>
          <small>Appels finalisés : prospection et suivi</small>
        </article>
        <article className="monthlyCommercial__progpa-kpi-card">
          <span>Fiches traitées</span>
          <strong>{stats.synthese.prospects_uniques}</strong>
          <small>Prospects uniques sur la campagne affichée</small>
        </article>
        <article className="monthlyCommercial__progpa-kpi-card">
          <span>ProgPA moyen</span>
          <strong>{formatQualiteProgpa(stats.synthese.moyenne_progpa)}</strong>
          <small>Prospection uniquement, hors appels de suivi</small>
        </article>
      </div>

      <section className="monthlyCommercial__progpa-steps-card">
        <div className="monthlyCommercial__progpa-section-heading">
          <div>
            <h2>Toutes les étapes</h2>
            <p>Le nombre correspond au niveau exact enregistré au closing.</p>
          </div>
          <span>{campaignLabel}</span>
        </div>
        <div className="monthlyCommercial__progpa-steps-grid">
          {stats.etapes.map((step) => (
            <article
              key={step.progpa}
              className="monthlyCommercial__progpa-step"
              style={{ '--step-color': getQualiteStepColor(step.progpa) } as CSSProperties}
            >
              <span className="monthlyCommercial__progpa-step-index">{step.progpa}</span>
              <div>
                <strong>{step.nombre}</strong>
                <span>{step.label}</span>
                <small>{formatQualitePercent(step.pourcentage)}</small>
              </div>
            </article>
          ))}
          <article
            className="monthlyCommercial__progpa-step monthlyCommercial__progpa-step--followup"
            style={{ '--step-color': QUALITE_FOLLOWUP_COLOR } as CSSProperties}
          >
            <span className="monthlyCommercial__progpa-step-index">5+</span>
            <div>
              <strong>{stats.suivi_en_cours.nombre}</strong>
              <span>{stats.suivi_en_cours.label}</span>
              <small>{formatQualitePercent(stats.suivi_en_cours.pourcentage)}</small>
            </div>
          </article>
        </div>
      </section>
    </fieldset>
  );
}
