import './workingTime.scss';
import Select from 'react-select';
import { MdArrowBack, MdDownload } from 'react-icons/md';
import { useWorkingTime } from '../../../hooks/index.ts';
import type { CommercialActivityFilter } from '../../../utils/types/index.ts';
import { WithAuth } from '../../../utils/middleware/index.ts';
import { createReactSelectStyles } from '../../../utils/styles/index.ts';
import { BackToTop, Button, Header, Loader, SubNav, WorkingTimeDetail } from '../../components/index.ts';

const monthStyles = createReactSelectStyles<{ value: string; label: string }, false>();
const activityStyles = createReactSelectStyles<{ value: CommercialActivityFilter; label: string }, false>();

function WorkingTime() {
  const vm = useWorkingTime();

  return (
    <div id="workingTime">
      <Header />
      <SubNav />
      <main>
        <div className="workingTime__container">
          <header className="workingTime__header">
            <Button style="back" onClick={vm.navigateBack}><MdArrowBack /><span>Retour aux opérations</span></Button>
            <h1>Temps de travail</h1>
          </header>

          <section className="workingTime__filters" aria-label="Filtres du temps de travail">
            <div>
              <label htmlFor="working-time-month">Mois</label>
              <Select inputId="working-time-month" options={vm.monthOptions} value={vm.monthOption}
                onChange={(option) => vm.selectMonth(option?.value ?? null)} styles={monthStyles} classNamePrefix="reactSelect" />
            </div>
            <div>
              <label htmlFor="working-time-status">Statut des commerciaux</label>
              <Select inputId="working-time-status" options={vm.activityOptions} value={vm.activityOption}
                onChange={(option) => vm.selectActivity(option?.value ?? 'active')} styles={activityStyles}
                classNamePrefix="reactSelect" isSearchable={false} />
            </div>
            <div className="workingTime__export">
              <Button style="gradient" disabled={vm.exportDisabled} onClick={() => void vm.exportReport()}>
                <MdDownload aria-hidden="true" />
                <span>{vm.exporting ? 'Export en cours…' : 'Exporter Excel'}</span>
              </Button>
            </div>
          </section>

          {vm.exportError && <p role="alert">{vm.exportError}</p>}
          {vm.loading && <div role="status"><Loader message="Chargement du temps de travail…" /></div>}
          {vm.error && <div role="alert"><p>{vm.error}</p><Button style="back" onClick={vm.retry}>Réessayer</Button></div>}
          {!vm.loading && !vm.error && (
            <section className="workingTime__results" aria-label="Temps de travail par commercial">
              {vm.rows.length === 0 ? <p>Aucun appel retenu pour les commerciaux de ce statut sur le mois sélectionné.</p> : (
                <div className="workingTime__table-wrapper">
                  <table aria-describedby="working-time-method">
                    <thead>
                      <tr>
                        <th scope="col">Commercial</th>
                        <th scope="col">Statut actuel</th>
                        <th scope="col">Temps estimé</th>
                        <th scope="col">Temps prévu</th>
                        <th scope="col">Jours avec traces</th>
                        <th scope="col">Dont avec signal Script</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vm.rows.map((row) => (
                        <tr key={row.id_employe} className={row.planning?.lowActivity ? 'workingTime__commercial-row workingTime__commercial-row--low' : 'workingTime__commercial-row'}
                          onClick={() => vm.openDetail(row.id_employe)}>
                          <th scope="row">
                            <button type="button" className="workingTime__commercial" aria-haspopup="dialog">
                              {row.prenom} {row.nom}
                            </button>
                          </th>
                          <td>{row.statusLabel}</td>
                          <td>
                            {row.estimatedTime}
                            {row.planning?.lowActivity && <span className="workingTime__warning">Sous le seuil</span>}
                            {row.partialPlanning && <span className="workingTime__warning workingTime__warning--neutral">Planning partiel</span>}
                          </td>
                          <td>{row.planning?.expected ?? 'Sans planning'}</td>
                          <td>{row.jours_observes}</td>
                          <td>{row.jours_avec_script}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p id="working-time-method">
                L’estimation additionne les plages entre la première et la dernière trace disponible par demi-journée.
                Le tableau affiche les employés ayant au moins un appel terminé retenu sur le mois, quel que soit leur poste. Les signaux du dialer précisent leur durée estimée.
                La pause de 12 h 30 à 13 h 30 est exclue (heure de Paris).
                Le temps entre les traces peut inclure des interruptions. Une partie du travail peut se dérouler hors de Script.
                Un tiret indique une durée impossible à établir. Le seuil compare les traces des jours planifiés au temps prévu à date, après déduction des absences validées.
                Les plannings qui dépassent 28 h par semaine sont ramenés à 28 h au prorata de leurs créneaux. La marge est de 10 % du temps prévu, avec un minimum de 30 minutes. Le rouge s’applique à partir de 3 heures planifiées.
              </p>
            </section>
          )}
        </div>
      </main>
      {vm.detail && <WorkingTimeDetail detail={vm.detail} onClose={vm.closeDetail} />}
      <BackToTop />
    </div>
  );
}

const WorkingTimeWithAuth = WithAuth(WorkingTime);
export default WorkingTimeWithAuth;
