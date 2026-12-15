import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUserContext } from './useUserContext.ts';
import { useAlert } from '../context/alert/index.ts';
import {
  addAgentCampagneService,
  getAllCampagnesService,
  regenerateEmployeScriptAccessService,
} from '../API/services/index.ts';
import {
  createEmployeeAccessSheetUrl,
  hasAccessToSection,
  hasAccessToSubsection,
  takeEmployeeAccessSheet,
} from '../utils/scripts/index.ts';
import type { Campagne, Employe, EmployeeAccessSheet } from '../utils/types/index.ts';

export function useEmployeeOnboarding(employee: Employe | null, reloadEmployee: () => Promise<void>) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const employeeId = Number(id);
  const { user } = useUserContext();
  const { showConfirm } = useAlert();
  const canManageAccess = hasAccessToSection(user, 'access-management');
  const canManageCampaign = hasAccessToSubsection(user, 'operations', 'campagnes');
  const isCommercial = employee?.poste?.type_poste === 'commercial';
  const assignment = employee?.campagnesAssignees?.find((item) => item.date_fin_affectation === null);
  const [delivery, setDelivery] = useState<{ employeeId: number; sheet: EmployeeAccessSheet }>();
  const [sheetLink, setSheetLink] = useState<{ source: EmployeeAccessSheet; url: string }>();
  const [generating, setGenerating] = useState(false);
  const [accessError, setAccessError] = useState<string>();
  const [copyStatus, setCopyStatus] = useState<string>();
  const [campaigns, setCampaigns] = useState<Campagne[]>([]);
  const [campaignId, setCampaignId] = useState('');
  const [campaignLoading, setCampaignLoading] = useState(false);
  const [campaignSaving, setCampaignSaving] = useState(false);
  const [campaignError, setCampaignError] = useState<string>();

  useEffect(() => {
    const sheet = takeEmployeeAccessSheet(employeeId);
    setDelivery((previous) => sheet ? { employeeId, sheet } : previous?.employeeId === employeeId ? previous : undefined);
    setAccessError(undefined);
    setCopyStatus(undefined);
    setCampaignId('');
  }, [employeeId]);

  const currentSheet = delivery?.employeeId === employeeId ? delivery.sheet : undefined;
  useEffect(() => {
    if (!currentSheet || !canManageAccess) return;
    const url = createEmployeeAccessSheetUrl(currentSheet);
    setSheetLink({ source: currentSheet, url });
    return () => URL.revokeObjectURL(url);
  }, [currentSheet, canManageAccess]);

  const needsCampaign = canManageCampaign && isCommercial && employee?.actif === true && !assignment;
  useEffect(() => {
    if (!needsCampaign) return;
    let cancelled = false;
    setCampaignLoading(true);
    setCampaignError(undefined);
    getAllCampagnesService()
      .then((items) => {
        if (!cancelled) setCampaigns(items.map((item) => item.toJSON()).filter((item) => item.statut === 'active'));
      })
      .catch(() => {
        if (!cancelled) setCampaignError('Impossible de charger les campagnes actives.');
      })
      .finally(() => {
        if (!cancelled) setCampaignLoading(false);
      });
    return () => { cancelled = true; };
  }, [employeeId, needsCampaign]);

  async function assignCampaign(): Promise<void> {
    if (!needsCampaign || !campaignId || campaignSaving) return;
    setCampaignSaving(true);
    setCampaignError(undefined);
    try {
      await addAgentCampagneService(Number(campaignId), {
        id_employe: employeeId,
        campagne_active_requise: true,
      });
      setCampaignId('');
      await reloadEmployee();
    } catch (error) {
      setCampaignError(error instanceof Error ? error.message : 'Impossible d’affecter la campagne.');
    } finally {
      setCampaignSaving(false);
    }
  }

  async function regenerate(): Promise<void> {
    if (!canManageAccess || !employee?.actif || generating) return;
    if (!await showConfirm(
      'Le mot de passe actuel sera remplacé. Remettez ensuite la nouvelle fiche au salarié.',
      'Générer un nouveau mot de passe',
    )) return;
    setGenerating(true);
    setAccessError(undefined);
    try {
      const sheet = await regenerateEmployeScriptAccessService(employeeId);
      setDelivery({ employeeId, sheet });
    } catch (error) {
      setAccessError(error instanceof Error ? error.message : 'Impossible de générer la fiche d’accès.');
    } finally {
      setGenerating(false);
    }
  }

  async function copyIdentifier(): Promise<void> {
    if (!employee?.identifiant) return;
    try {
      await navigator.clipboard.writeText(employee.identifiant);
      setCopyStatus('Identifiant copié.');
    } catch {
      setCopyStatus('Copie indisponible. Vous pouvez sélectionner l’identifiant.');
    }
  }

  return {
    employee,
    isCommercial,
    assignment,
    canManageCampaign,
    canManageAccess,
    campaignId,
    setCampaignId,
    campaigns,
    campaignLoading,
    campaignSaving,
    campaignError,
    assignCampaign,
    openCampaign: () => { if (assignment) void navigate(`/campagnes/${assignment.id_campagne}`); },
    editEmployee: () => { void navigate(`/operations/employes/${employeeId}`); },
    sheet: currentSheet && sheetLink?.source === currentSheet && canManageAccess
      ? { url: sheetLink.url, filename: currentSheet.filename } : null,
    generating,
    accessError,
    regenerate,
    copyStatus,
    copyIdentifier,
  };
}
