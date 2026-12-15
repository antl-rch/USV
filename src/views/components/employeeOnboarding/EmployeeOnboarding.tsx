import type { ReactElement } from 'react';
import type { EmployeeDetailsViewModel } from '../../../hooks/index.ts';
import { Button } from '../index.ts';

type Props = Pick<EmployeeDetailsViewModel,
  'onboarding' | 'planningStatus' | 'currentPlanningAssignation' | 'canManagePlanning' | 'openPlanningModal'
>;

export function EmployeeOnboarding({
  onboarding,
  planningStatus,
  currentPlanningAssignation,
  canManagePlanning,
  openPlanningModal,
}: Props): ReactElement | null {
  const {
    employee, isCommercial, assignment, campaignId, setCampaignId, campaigns,
    campaignLoading, campaignSaving, canManageCampaign, campaignError, assignCampaign, openCampaign, editEmployee,
    canManageAccess, sheet, generating, accessError, regenerate, copyStatus, copyIdentifier,
  } = onboarding;
  if (!employee) return null;

  return (
    <section className="agentDetails__onboarding" aria-labelledby="employee-onboarding-title">
      <h2 id="employee-onboarding-title">{isCommercial ? 'Mise en service Script' : 'Accès du salarié'}</h2>
      <div className="agentDetails__onboarding-grid">
        <section>
          <h3>Compte {employee.actif ? 'actif' : 'désactivé'}</h3>
          <p><code>{employee.identifiant}</code></p>
          <div className="agentDetails__onboarding-actions">
            <Button style="grey" onClick={() => void copyIdentifier()}>Copier l’identifiant</Button>
            {canManageAccess && employee.actif && (sheet ? (
              <>
                <a className="agentDetails__sheet-link" href={sheet.url} target="_blank" rel="noopener noreferrer">Imprimer la fiche d’accès Script</a>
                <a href={sheet.url} download={sheet.filename}>Télécharger le PDF</a>
              </>
            ) : (
              <Button style="gradient" disabled={generating} onClick={() => void regenerate()}>
                {generating ? 'Génération…' : 'Générer un nouveau mot de passe et imprimer'}
              </Button>
            ))}
          </div>
          {sheet && employee.actif && <p>Ouvrez le PDF pour l’imprimer ou téléchargez-le pour le transmettre.</p>}
          {!employee.poste && canManageAccess && (
            <p><Button style="grey" onClick={editEmployee}>Définir le poste</Button></p>
          )}
          {copyStatus && <p role="status">{copyStatus}</p>}
          {accessError && <p role="alert">{accessError}</p>}
        </section>

        {isCommercial && (
          <>
            <section>
              <h3>Campagne</h3>
              {assignment ? (
                <>
                  <p>{assignment.campagne?.nom_campagne ?? `Campagne #${assignment.id_campagne}`}
                    {assignment.campagne?.statut === 'active' ? ' · Active' : ' · À vérifier'}
                  </p>
                  {assignment.campagne?.statut !== 'active' && <p>Script exige une campagne active pour distribuer les fiches.</p>}
                  {canManageCampaign && <Button style="grey" onClick={openCampaign}>Gérer l’affectation</Button>}
                </>
              ) : (
                <>
                  <p>Aucune campagne affectée.</p>
                  {!canManageCampaign && <p>Le droit Campagnes est requis pour l’affectation.</p>}
                  {canManageCampaign && employee.actif && (
                    <div className="agentDetails__onboarding-actions">
                      <select aria-label="Campagne active" value={campaignId} disabled={campaignLoading || campaignSaving} onChange={(event) => setCampaignId(event.target.value)}>
                        <option value="">{campaignLoading ? 'Chargement…' : 'Choisir une campagne active'}</option>
                        {campaigns.map((campaign) => <option key={campaign.id_campagne} value={campaign.id_campagne}>{campaign.nom_campagne}</option>)}
                      </select>
                      <Button style="gradient" disabled={!campaignId || campaignSaving} onClick={() => void assignCampaign()}>
                        {campaignSaving ? 'Affectation…' : 'Affecter la campagne'}
                      </Button>
                    </div>
                  )}
                </>
              )}
              {campaignError && <p role="alert">{campaignError}</p>}
            </section>

            <section>
              <h3>Planning</h3>
              {planningStatus === 'loading' && <p>Chargement…</p>}
              {planningStatus === 'error' && <p role="alert">Impossible de vérifier le planning.</p>}
              {planningStatus === 'ready' && (
                <p>{currentPlanningAssignation?.planning
                  ? `${currentPlanningAssignation.planning.nom_planning} · À partir du ${currentPlanningAssignation.date_debut.split('-').reverse().join('/')}`
                  : 'Aucun planning affecté.'}</p>
              )}
              {canManagePlanning ? (
                <Button style="grey" onClick={() => void openPlanningModal()}>Assigner un planning</Button>
              ) : <p>Le droit Postes est requis pour l’affectation.</p>}
            </section>
          </>
        )}
      </div>
    </section>
  );
}
