import './workingTime.scss';
import Select from 'react-select';
import { MdArrowBack } from 'react-icons/md';
import { useWorkingTime } from '../../../hooks/index.ts';
import type { CommercialActivityFilter } from '../../../utils/types/index.ts';
import WithAuth from '../../../utils/middleware/WithAuth.tsx';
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
          </section>

          {vm.loading && <div role="status"><Loader message="Chargement du temps de travail…" /></div>}
          {vm.error && <div role="alert"><p>{vm.error}</p><Button style="back" onClick={vm.retry}>Réessayer</Button></div>}
          {!vm.loading && !vm.error && (
            <section className="workingTime__results" aria-label="Temps de travail par commercial">
              {vm.rows.length === 0 ? <p>Aucune trace d’activité pour les commerciaux de ce statut sur le mois sélectionné.</p> : (
                <div className="workingTime__table-wrapper">
                  <table aria-describedby="working-time-method">
                    <thead>
                      <tr>
                        <th scope="col">Commercial</th>
                        <th scope="col">Statut actuel</th>
                        <th scope="col">Temps estimé</th>
                        <th scope="col">Jours avec traces</th>
                        <th scope="col">Dont avec signal Script</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vm.rows.map((row) => (
                        <tr key={row.id_employe} className="workingTime__commercial-row"
                          onClick={() => vm.openDetail(row.id_employe)}>
                          <th scope="row">
                            <button type="button" className="workingTime__commercial" aria-haspopup="dialog">
                              {row.prenom} {row.nom}
                            </button>
                          </th>
                          <td>{row.statusLabel}</td>
                          <td>{row.estimatedTime}</td>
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
                Elle combine les états du dialer avec signal de présence et les appels terminés.
                La pause de 12 h 30 à 13 h 30 est exclue (heure de Paris).
                Le temps entre les traces peut inclure des interruptions. Une partie du travail peut se dérouler hors de Script.
                Un tiret indique une durée impossible à établir.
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
