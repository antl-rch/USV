import type { ReactElement } from 'react';

import type { SupervisionViewModel } from '../../../hooks/index.ts';

const columns = {
  agent: 'Agent',
  prospect: 'Prospect',
  telephone: 'Téléphone',
  origin: 'Origine',
  provider: 'Transport',
  classification: 'Qualification',
  end: 'Fin système',
  bridge: 'Bridge agent',
  duration: 'Durée',
  action: 'Action',
} as const;

interface SupervisionCallsProps {
  viewModel: SupervisionViewModel;
}

export function SupervisionCalls({ viewModel }: SupervisionCallsProps): ReactElement {
  const { callRows, handleStartWhisper, whisper } = viewModel;
  const isWhisperActive = whisper.isConnecting || whisper.isConnected;

  return (
    <section>
      <div className="supervisionView__section-header"><h3>Appels en cours ({callRows.length})</h3></div>
      <div className="supervisionView__calls">
        {callRows.length === 0 ? (
          <p className="empty">Aucun appel en cours</p>
        ) : (
          <table>
            <thead>
              <tr>
                {Object.values(columns).map(label => <th key={label} scope="col">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {callRows.map((call) => {
                const isCurrentWhisper = whisper.activeAppelId === call.id;
                return (
                  <tr key={call.id}>
                    <td data-label={columns.agent}>{call.agentName}</td>
                    <td data-label={columns.prospect}>{call.prospectName}</td>
                    <td data-label={columns.telephone}>{call.telephone}</td>
                    <td data-label={columns.origin}>
                      <span className="origin-badge" style={{ backgroundColor: call.originColor }}>
                        {call.originLabel}
                      </span>
                    </td>
                    <td data-label={columns.provider}>{call.providerLabel}</td>
                    <td data-label={columns.classification}>
                      <span className="origin-badge" style={{ backgroundColor: call.classificationColor }}>
                        {call.classificationLabel}
                      </span>
                    </td>
                    <td data-label={columns.end}>
                      {call.systemEndLabel === 'Non'
                        ? 'Non'
                        : <span className="system-end-badge">{call.systemEndLabel}</span>}
                    </td>
                    <td data-label={columns.bridge}>{call.bridgeLabel}</td>
                    <td data-label={columns.duration}>{call.durationLabel}</td>
                    <td data-label={columns.action}>
                      {call.whisperAvailability === 'unavailable' && (
                        <span className="no-whisper-badge" title={call.whisperUnavailableLabel}>
                          Non connectable
                        </span>
                      )}
                      {call.whisperAvailability === 'pending' && (
                        <button className="whisper-btn pending" disabled title="En attente que le prospect décroche" type="button">
                          ⏳ En attente décroché
                        </button>
                      )}
                      {call.whisperAvailability === 'available' && (
                        <button
                          className={`whisper-btn ${isCurrentWhisper ? 'active' : ''}`}
                          onClick={() => handleStartWhisper(call.id, call.agentName)}
                          disabled={isWhisperActive && !isCurrentWhisper}
                          type="button"
                        >
                          {isCurrentWhisper ? '🎧 En coaching' : '🎙️ Souffler'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
