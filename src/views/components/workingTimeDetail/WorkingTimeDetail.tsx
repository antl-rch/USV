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
          {detail.planning && <p>
            Planning à date <strong>{detail.planning.expected}</strong> · Temps estimé les jours planifiés <strong>{detail.planning.observed}</strong>
            {' · '}Marge <strong>{detail.planning.tolerance}</strong>
            {detail.planning.lowActivity && <span className="workingTime__warning">Sous le seuil</span>}
          </p>}
          <p id="working-time-detail-method">
            Horaires de Paris. Les bornes retenues couvrent les appels et les traces du dialer.
            La première trace Script correspond au début d’une session avec signal de présence.
            La fin d’un appel est estimée à partir de sa durée. Si cette durée est absente ou dépasse deux heures, seul son début est retenu.
            La plage de 12 h 30 à 13 h 30 est exclue du total.
          </p>
          {detail.periods.length === 0 ? <p>Aucun détail disponible pour ce mois.</p> : (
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
                <tbody>
                  {detail.periods.map((period) => (
                    <tr key={period.key}>
                      <th scope="row">{period.date}<br />{period.label}</th>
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
              </table>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
