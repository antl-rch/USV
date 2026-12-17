import { useEffect, useRef } from 'react';
import type { WorkingTimeDetailView } from '../../../hooks/index.ts';
import { Modal } from '../index.ts';

export function WorkingTimeDetail({ detail, onClose }: { detail: WorkingTimeDetailView; onClose: () => void }) {
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trigger = document.activeElement;
    content.current?.focus();
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  return (
    <div onKeyDown={(event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    }}>
      <Modal isVisible onClose={onClose} title={`Détail du temps de travail · ${detail.name}`}>
        <div ref={content} tabIndex={-1} className="workingTime__detail">
          <p><strong>{detail.month}</strong> · Total estimé <strong>{detail.estimatedTime}</strong></p>
          {detail.planning && (
            <>
              <p>
                Planning renseigné du {detail.planning.coveredRange} · Prévu <strong>{detail.planning.expected}</strong>
                {' · '}Estimé les jours planifiés <strong>{detail.planning.observed}</strong>
                {' · '}Marge mensuelle <strong>{detail.planning.tolerance}</strong>
                {detail.planning.lowActivity && <span className="workingTime__warning">Sous le seuil</span>}
              </p>
              {detail.planning.withoutSchedule && <p><strong>Planning partiel.</strong> Le total inclut {detail.planning.withoutSchedule} relevées sur des dates sans planning renseigné.</p>}
              {detail.planning.unplannedDays && <p>Le total inclut aussi {detail.planning.unplannedDays} relevées les jours sans heures prévues.</p>}
            </>
          )}
          <p id="working-time-detail-method">
            Horaires de Paris. Les bornes retenues couvrent les appels et les traces du dialer.
            La première trace Script correspond au début d’une session avec signal de présence.
            La fin d’un appel est estimée à partir de sa durée. Si cette durée est absente ou dépasse deux heures, seul son début est retenu.
            La plage de 12 h 30 à 13 h 30 est exclue du total.
          </p>
          {detail.days.length === 0 ? <p>Aucun détail disponible pour ce mois.</p> : (
            <div className="workingTime__table-wrapper">
              <table aria-label="Détail des plages d’activité" aria-describedby="working-time-detail-method">
                <thead>
                  <tr>
                    <th scope="col">Jour et plage</th>
                    <th scope="col">Appels</th>
                    <th scope="col">Script</th>
                    <th scope="col">Plage retenue</th>
                    <th scope="col">Durée retenue</th>
                  </tr>
                </thead>
                {detail.days.map((day) => (
                  <tbody key={day.key}>
                    <tr className={day.planning?.lowActivity ? 'workingTime__day workingTime__day--low' : 'workingTime__day'}>
                      <th scope="rowgroup" colSpan={5}>
                        {day.date} · Estimé {day.observed}
                        {day.planning?.hasPlannedTime
                          ? ` · Prévu ${day.planning.expected} · Marge ${day.planning.tolerance}`
                          : day.planning ? ' · Aucun horaire prévu' : ' · Sans planning renseigné'}
                        {day.planning?.lowActivity && <span className="workingTime__warning">Sous le seuil</span>}
                      </th>
                    </tr>
                    {day.periods.length === 0 && <tr><td colSpan={5}>Aucune trace d’activité</td></tr>}
                    {day.periods.map((period) => (
                      <tr key={period.label}>
                        <th scope="row">{period.label}</th>
                        <td>
                          Premier appel {period.firstCall}<br />
                          Dernier appel {period.lastCall}<br />
                          Dernière fin estimée {period.lastCallEnd}
                        </td>
                        <td>
                          Début de session {period.firstScriptSession}<br />
                          Dernière trace {period.lastScriptTrace}
                        </td>
                        <td>{period.isLunch ? '—' : `De ${period.retainedStart} à ${period.retainedEnd}`}</td>
                        <td>{period.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
