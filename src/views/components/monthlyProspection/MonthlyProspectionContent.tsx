import Select from "react-select";
import { MdArrowBack, MdDownload, MdRefresh } from "react-icons/md";
import type { MonthlyProspectionViewModel } from "../../../hooks/index.ts";
import { createReactSelectStyles } from "../../../utils/styles/index.ts";
import { BackToTop, Button, Header, SubNav } from "../index.ts";
const styles = createReactSelectStyles<
  { value: number; label: string },
  false
>();
export function MonthlyProspectionContent({
  viewModel: vm,
}: {
  viewModel: MonthlyProspectionViewModel;
}) {
  return (
    <div id="monthlyProspection">
      <Header />
      <SubNav />
      <main>
        <div className="monthlyProspection__wrapper">
          <header className="monthlyProspection__header">
            <Button style="back" onClick={vm.navigateBack}>
              <MdArrowBack />
              <span>Retour aux statistiques</span>
            </Button>
            <div>
              <h1>Stats mois précédent</h1>
              <p>{vm.periodLabel}</p>
            </div>
          </header>
          <section
            className="monthlyProspection__filters"
            aria-label="Choix de la campagne"
          >
            <div>
              <label htmlFor="monthly-prospection-campaign">Campagne</label>
              <Select
                inputId="monthly-prospection-campaign"
                styles={styles}
                classNamePrefix="reactSelect"
                options={vm.campaignOptions}
                value={
                  vm.campaignOptions.find((c) => c.value === vm.selectedId) ??
                  null
                }
                onChange={(option) => vm.selectCampaign(option?.value ?? null)}
                isClearable
                isLoading={vm.directoryLoading}
                isDisabled={vm.directoryLoading || !!vm.directoryError}
                placeholder="Choisir une campagne…"
                noOptionsMessage={() => "Aucune campagne disponible"}
              />
            </div>
            <div>
              <label htmlFor="monthly-prospection-month">Mois à extraire</label>
              <input
                id="monthly-prospection-month"
                type="month"
                value={vm.month}
                max={vm.currentMonth}
                min="1900-01"
                onChange={(event) => vm.selectMonth(event.target.value)}
              />
            </div>
            {vm.showWeeks && (
              <div>
                <label htmlFor="monthly-prospection-week">
                  Semaine du mois en cours
                </label>
                <select
                  id="monthly-prospection-week"
                  value={vm.week}
                  onChange={(event) => vm.selectWeek(event.target.value)}
                >
                  <option value="">Tout le mois à ce jour</option>
                  {vm.weekOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Button
              style="back"
              onClick={vm.refresh}
              disabled={vm.selectedId === null || vm.loading}
            >
              <MdRefresh />
              <span>Recharger</span>
            </Button>
            <Button
              style="back"
              onClick={() => void vm.exportReport()}
              disabled={vm.exportDisabled}
            >
              <MdDownload />
              <span>{vm.exporting ? "Export en cours…" : "Exporter XLSX"}</span>
            </Button>
          </section>
          {vm.directoryError && (
            <div role="alert">
              {vm.directoryError}
              <Button style="back" onClick={vm.retryDirectory}>
                Réessayer
              </Button>
            </div>
          )}
          {vm.selectedId === null &&
            !vm.directoryLoading &&
            !vm.directoryError && (
              <p>Choisissez une campagne et le mois à consulter.</p>
            )}
          {vm.loading && <p role="status">Chargement du rapport…</p>}
          {vm.error && (
            <div role="alert">
              {vm.error}
              <Button style="back" onClick={vm.refresh}>
                Réessayer
              </Button>
            </div>
          )}
          {vm.exportError && <div role="alert">{vm.exportError}</div>}
          {vm.model && (
            <>
              <section
                className="monthlyProspection__panel"
                aria-labelledby="monthly-prospection-activity"
              >
                <div className="monthlyProspection__title">
                  <h2 id="monthly-prospection-activity">
                    Activités et zones géographiques
                  </h2>
                  <strong>
                    Nombre de Fiches contacté : {vm.model.totalLabel}
                  </strong>
                </div>
                <p className="monthlyProspection__note">
                  Une fiche comptée dès un appel sur la période. Informations
                  des fiches et états commerciaux connus au{" "}
                  {vm.model.generatedLabel}.
                </p>
                <div className="monthlyProspection__table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Activité</th>
                        <th>Code département</th>
                        <th>Département</th>
                        <th>Nombre de Fiches contacté</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vm.model.rows.map((row) => (
                        <tr key={row.key}>
                          <td>{row.activity}</td>
                          <td>{row.departmentCode}</td>
                          <td>{row.department}</td>
                          <td>{row.countLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {vm.model.rows.length === 0 && (
                  <p>Aucune fiche appelée sur cette période.</p>
                )}
              </section>
              <section
                className="monthlyProspection__panel"
                aria-labelledby="monthly-prospection-results"
              >
                <h2 id="monthly-prospection-results">Résultats commerciaux</h2>
                <div className="monthlyProspection__table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Indicateur</th>
                        <th>Valeur</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vm.model.resultRows.map((row) => (
                        <tr key={row.label}>
                          <td>{row.label}</td>
                          <td>{row.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="monthlyProspection__note">
                  {vm.model.report.results.resultBasis}
                </p>
                <p className="monthlyProspection__note">
                  {vm.model.report.results.revenueBasis}
                </p>
                <p className="monthlyProspection__note">
                  Appels aboutis : qualification « abouti » enregistrée dans le
                  script.
                </p>
              </section>
            </>
          )}
        </div>
      </main>
      <BackToTop />
    </div>
  );
}
