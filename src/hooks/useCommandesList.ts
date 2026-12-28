import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  deleteVenteService,
  getActiveFrigoAlertsService,
  getLeadClientsService,
  restoreVenteService,
  searchCommandesService,
} from '../API/services/index.ts';
import type { CommandeSearchResult } from '../API/services/index.ts';
import { VenteContext } from '../context/vente/index.ts';
import {
  CAMPAIGN_VARIANTS,
  buildLeadCommandesSummary,
  buildSaleCommandesSummary,
  getMonthBounds,
  normalizeCampaignVariant,
} from '../utils/scripts/index.ts';
import type { CommandesListSnapshot } from '../utils/scripts/index.ts';
import { confirm, showError, showSuccess } from '../utils/services/index.ts';
import {
  STATUT_RENDEZ_VOUS_OPTIONS,
  STATUT_VENTE_OPTIONS,
} from '../utils/types/index.ts';
import type {
  LeadClient,
  LeadClientListParams,
  LeadClientStats,
  StatutRendezVous,
  StatutVente,
  Vente,
} from '../utils/types/index.ts';
import type { CommandesPeriodPreset } from '../utils/scripts/index.ts';
import { useCampagnes } from './useCampagnes.ts';

export interface CommandesSelectOption {
  value: string;
  label: string;
}

const DEFAULT_LEAD_STATS: LeadClientStats = {
  total: 0,
  planifies: 0,
  effectues: 0,
  annules: 0,
  reportes: 0,
  nonHonores: 0,
  montants: {
    valides: { count: 0, total_montant: 0 },
    enAttente: { count: 0, total_montant: 0 },
  },
};

const PAGE_LIMIT = 20;

export function useCommandesList(initialSnapshot: CommandesListSnapshot | null = null, enabled = true) {
  const venteContext = useContext(VenteContext);
  const { campagnes } = useCampagnes();

  if (!venteContext) {
    throw new Error('useCommandesList must be used within a VenteProvider');
  }

  const {
    ventes,
    pagination,
    isLoading,
    error,
    filters,
    setFilters,
    load,
    stats,
    resetFilters,
    agents: saleAgents,
  } = venteContext;
  const currentMonthBounds = getMonthBounds(0);
  const previousMonthBounds = getMonthBounds(-1);

  const [localStatut, setLocalStatut] = useState<StatutVente | ''>(initialSnapshot?.saleStatus ?? filters.statut ?? '');
  const [localLeadStatut, setLocalLeadStatut] = useState<StatutRendezVous | ''>(initialSnapshot?.leadStatus ?? '');
  const [periodPreset, setPeriodPreset] = useState<CommandesPeriodPreset>(initialSnapshot?.periodPreset ?? 'current_month');
  const [localDateDebut, setLocalDateDebut] = useState(initialSnapshot?.dateDebut ?? filters.date_debut ?? currentMonthBounds.start);
  const [localDateFin, setLocalDateFin] = useState(initialSnapshot?.dateFin ?? filters.date_fin ?? currentMonthBounds.end);
  const [localAgentId, setLocalAgentId] = useState<number | null>(initialSnapshot?.agentId ?? filters.agent ?? null);
  const [vueMode, setVueMode] = useState<'actives' | 'corbeille'>(initialSnapshot?.vueMode ?? 'actives');
  const [isListInitialized, setIsListInitialized] = useState(false);
  const [leadAgents, setLeadAgents] = useState<Array<{ id_employe: number; prenom?: string; nom?: string }>>([]);
  const [leadClients, setLeadClients] = useState<LeadClient[]>([]);
  const [leadPagination, setLeadPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  } | null>(null);
  const [leadStats, setLeadStats] = useState<LeadClientStats>(DEFAULT_LEAD_STATS);
  const [leadLoading, setLeadLoading] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadFilters, setLeadFilters] = useState<LeadClientListParams>(() => ({
    agent: initialSnapshot?.agentId ?? undefined,
    date_debut: initialSnapshot?.dateDebut,
    date_field: 'emission_or_qualification',
    date_fin: initialSnapshot?.dateFin,
    limit: PAGE_LIMIT,
    page: initialSnapshot?.page ?? 1,
    statut: initialSnapshot?.leadStatus || undefined,
  }));
  const [frigoAlertCampaignIds, setFrigoAlertCampaignIds] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CommandeSearchResult[]>([]);
  const [searchPagination, setSearchPagination] = useState<{ page: number; totalPages: number; total: number } | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchPage, setSearchPage] = useState(1);

  const selectedCampagne = campagnes.find((campagne) => campagne.id_campagne === filters.campagne);
  const selectedVariant = selectedCampagne
    ? normalizeCampaignVariant(selectedCampagne.type_campagne)
    : null;
  const isLeadCampaign = selectedVariant === CAMPAIGN_VARIANTS.lead_b2b;
  const hasResolvedSelectedCampaign = !filters.campagne || selectedCampagne !== undefined;
  const isCorbeille = vueMode === 'corbeille';
  const isCrossCampaignSearch = searchQuery.trim().length >= 2;

  useEffect(() => {
    if (!enabled || !isCrossCampaignSearch) {
      setSearchResults([]);
      setSearchPagination(null);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      setSearchLoading(true);
      setSearchError(null);
      void searchCommandesService(searchQuery.trim(), searchPage)
        .then((result) => {
          if (cancelled) return;
          setSearchResults(result.commandes);
          setSearchPagination(result.pagination);
        })
        .catch((searchFailure: unknown) => {
          if (cancelled) return;
          setSearchResults([]);
          setSearchPagination(null);
          setSearchError(searchFailure instanceof Error ? searchFailure.message : 'Recherche impossible');
        })
        .finally(() => { if (!cancelled) setSearchLoading(false); });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [enabled, isCrossCampaignSearch, searchPage, searchQuery]);

  const loadLeadClients = useCallback(async (
    campagneId: number,
    requestFilters: LeadClientListParams,
  ): Promise<void> => {
    setLeadLoading(true);
    setLeadError(null);

    try {
      const result = await getLeadClientsService({
        campagne: campagneId,
        statut: requestFilters.statut,
        agent: requestFilters.agent,
        date_debut: requestFilters.date_debut,
        date_fin: requestFilters.date_fin,
        date_field: requestFilters.date_field,
        page: requestFilters.page,
        limit: requestFilters.limit,
      });
      setLeadClients(result.leads);
      setLeadPagination(result.pagination);
      setLeadStats(result.stats);
      setLeadAgents(result.agents ?? []);
    } catch (loadError) {
      const message = loadError instanceof Error
        ? loadError.message
        : 'Erreur lors du chargement des rendez-vous client';
      setLeadError(message);
      setLeadClients([]);
      setLeadPagination(null);
      setLeadStats(DEFAULT_LEAD_STATS);
      setLeadAgents([]);
    } finally {
      setLeadLoading(false);
    }
  }, []);

  const handleVueModeChange = useCallback((mode: 'actives' | 'corbeille'): void => {
    setVueMode(mode);
    setFilters({
      soft_deleted: mode === 'corbeille',
      statut: undefined,
      agent: undefined,
      date_debut: currentMonthBounds.start,
      date_fin: currentMonthBounds.end,
      date_field: 'emission_or_acceptation',
      page: 1,
    });
    setPeriodPreset('current_month');
    setLocalStatut('');
    setLocalAgentId(null);
    setLocalDateDebut(currentMonthBounds.start);
    setLocalDateFin(currentMonthBounds.end);
  }, [currentMonthBounds.end, currentMonthBounds.start, setFilters]);

  const deleteVente = useCallback(async (vente: Vente): Promise<void> => {
    const confirmed = await confirm(
      `Êtes-vous sûr de vouloir supprimer la commande ${vente.reference_doc ?? `#${vente.id_vente}`} ?`,
      'Supprimer la commande',
      'Supprimer',
      'Annuler',
    );
    if (!confirmed) {
      return;
    }

    const purge = await confirm(
      "Souhaitez-vous également supprimer l'enregistrement de cette vente au niveau du commercial (CA mensuel, objectif, commission) ?\n\n- OUI (Purge totale) : Supprime définitivement la commande et la retire des statistiques du commercial.\n- NON (Suppression simple) : Retire la commande de cette vue mais la conserve pour le commercial.",
      'Niveau de suppression',
      'Oui (Purge totale)',
      'Non (Suppression simple)',
    );

    try {
      await deleteVenteService(vente.id_vente, purge);
      await load();
    } catch (deleteError) {
      console.error('Erreur lors de la suppression de la vente:', deleteError);
      await showError('Impossible de supprimer la commande.', 'Erreur');
    }
  }, [load]);

  const restoreVente = useCallback(async (vente: Vente): Promise<void> => {
    const confirmed = await confirm(
      `Souhaitez-vous restaurer la commande ${vente.reference_doc ?? `#${vente.id_vente}`} ?\n\nElle réapparaîtra dans la liste des commandes actives.`,
      'Restaurer la commande',
      'Restaurer',
      'Annuler',
    );
    if (!confirmed) {
      return;
    }

    try {
      await restoreVenteService(vente.id_vente);
      await showSuccess(
        `Commande ${vente.reference_doc ?? `#${vente.id_vente}`} restaurée avec succès.`,
        'Restauration',
      );
      await load();
    } catch (restoreError) {
      console.error('Erreur lors de la restauration de la vente:', restoreError);
      await showError('Impossible de restaurer la commande.', 'Erreur');
    }
  }, [load]);

  useEffect(() => {
    if (!enabled || !isListInitialized || !filters.campagne || !hasResolvedSelectedCampaign || isLeadCampaign) {
      return;
    }

    load();
  }, [
    enabled,
    filters.campagne,
    filters.statut,
    filters.agent,
    filters.date_debut,
    filters.date_fin,
    filters.date_field,
    filters.page,
    filters.soft_deleted,
    hasResolvedSelectedCampaign,
    isLeadCampaign,
    isListInitialized,
    load,
  ]);

  useEffect(() => {
    if (!enabled || !isListInitialized || !filters.campagne || !hasResolvedSelectedCampaign || !isLeadCampaign) {
      return;
    }

    void loadLeadClients(filters.campagne, leadFilters);
  }, [enabled, filters.campagne, hasResolvedSelectedCampaign, isLeadCampaign, isListInitialized, leadFilters, loadLeadClients]);

  useEffect(() => {
    if (isLeadCampaign && vueMode !== 'actives') {
      setVueMode('actives');
    }
  }, [isLeadCampaign, vueMode]);

  useEffect(() => {
    if (!isListInitialized) {
      return;
    }

    if (isLeadCampaign) {
      setLocalLeadStatut(leadFilters.statut ?? '');
      setLocalAgentId(leadFilters.agent ?? null);
      setLocalDateDebut(leadFilters.date_debut ?? '');
      setLocalDateFin(leadFilters.date_fin ?? '');
      return;
    }

    setLocalDateDebut(filters.date_debut ?? '');
    setLocalDateFin(filters.date_fin ?? '');
    setLocalStatut(filters.statut ?? '');
    setLocalAgentId(filters.agent ?? null);
  }, [
    filters.agent,
    filters.date_debut,
    filters.date_fin,
    filters.statut,
    isLeadCampaign,
    isListInitialized,
    leadFilters.agent,
    leadFilters.date_debut,
    leadFilters.date_fin,
    leadFilters.statut,
  ]);

  useEffect(() => {
    const isCurrentMonth = localDateDebut === currentMonthBounds.start
      && localDateFin === currentMonthBounds.end;
    const isPreviousMonth = localDateDebut === previousMonthBounds.start
      && localDateFin === previousMonthBounds.end;

    if (isCurrentMonth) {
      setPeriodPreset('current_month');
      return;
    }

    if (isPreviousMonth) {
      setPeriodPreset('previous_month');
      return;
    }

    setPeriodPreset('custom');
  }, [
    currentMonthBounds.end,
    currentMonthBounds.start,
    localDateDebut,
    localDateFin,
    previousMonthBounds.end,
    previousMonthBounds.start,
  ]);



  useEffect(() => {
    let isCancelled = false;
    const loadFrigoAlerts = async (): Promise<void> => {
      try {
        const alerts = await getActiveFrigoAlertsService();
        if (!isCancelled) setFrigoAlertCampaignIds(new Set(alerts.map((alert) => alert.id_campagne)));
      } catch {
        if (!isCancelled) setFrigoAlertCampaignIds(new Set());
      }
    };
    void loadFrigoAlerts();
    const refreshInterval = window.setInterval(() => {
      void loadFrigoAlerts();
    }, 60000);

    return () => {
      isCancelled = true;
      window.clearInterval(refreshInterval);
    };
  }, []);

  useEffect(() => {
    return () => {
      resetFilters();
      setLeadClients([]);
      setLeadPagination(null);
      setLeadStats(DEFAULT_LEAD_STATS);
    };
  }, [resetFilters]);

  const handleCampagneChange = useCallback((campagneId: number | null): void => {
    setFilters({
      campagne: campagneId ?? undefined,
      soft_deleted: false,
      statut: undefined,
      agent: undefined,
      date_debut: currentMonthBounds.start,
      date_fin: currentMonthBounds.end,
      date_field: 'emission_or_acceptation',
      page: 1,
    });
    setLeadFilters({
      page: 1,
      limit: PAGE_LIMIT,
      date_debut: currentMonthBounds.start,
      date_fin: currentMonthBounds.end,
      date_field: 'emission_or_qualification',
    });
    setLeadClients([]);
    setLeadPagination(null);
    setLeadStats(DEFAULT_LEAD_STATS);
    setLeadError(null);
    setVueMode('actives');
    setPeriodPreset('current_month');
    setLocalStatut('');
    setLocalLeadStatut('');
    setLocalAgentId(null);
    setLocalDateDebut(currentMonthBounds.start);
    setLocalDateFin(currentMonthBounds.end);
  }, [currentMonthBounds.end, currentMonthBounds.start, setFilters]);

  useEffect(() => {
    if (isListInitialized || campagnes.length === 0) {
      return;
    }

    const restoredCampaign = initialSnapshot
      ? campagnes.find((campagne) => campagne.id_campagne === initialSnapshot.campagneId)
      : undefined;

    if (!restoredCampaign || !initialSnapshot) {
      const defaultCampaign = campagnes.find((campagne) =>
        campagne.nom_campagne.toLowerCase().includes('cigales'),
      ) ?? campagnes[0];
      handleCampagneChange(defaultCampaign.id_campagne);
      setIsListInitialized(true);
      return;
    }

    const restoredIsLeadCampaign = normalizeCampaignVariant(restoredCampaign.type_campagne)
      === CAMPAIGN_VARIANTS.lead_b2b;
    const restoredViewMode = restoredIsLeadCampaign ? 'actives' : initialSnapshot.vueMode;

    setFilters({
      agent: initialSnapshot.agentId ?? undefined,
      campagne: initialSnapshot.campagneId,
      date_debut: initialSnapshot.dateDebut || undefined,
      date_field: 'emission_or_acceptation',
      date_fin: initialSnapshot.dateFin || undefined,
      limit: PAGE_LIMIT,
      page: restoredIsLeadCampaign ? 1 : initialSnapshot.page,
      soft_deleted: restoredViewMode === 'corbeille',
      statut: restoredIsLeadCampaign || restoredViewMode === 'corbeille'
        ? undefined
        : initialSnapshot.saleStatus || undefined,
    });
    setLeadFilters({
      agent: initialSnapshot.agentId ?? undefined,
      date_debut: initialSnapshot.dateDebut || undefined,
      date_field: 'emission_or_qualification',
      date_fin: initialSnapshot.dateFin || undefined,
      limit: PAGE_LIMIT,
      page: restoredIsLeadCampaign ? initialSnapshot.page : 1,
      statut: restoredIsLeadCampaign ? initialSnapshot.leadStatus || undefined : undefined,
    });
    setVueMode(restoredViewMode);
    setPeriodPreset(initialSnapshot.periodPreset);
    setLocalStatut(initialSnapshot.saleStatus);
    setLocalLeadStatut(initialSnapshot.leadStatus);
    setLocalAgentId(initialSnapshot.agentId);
    setLocalDateDebut(initialSnapshot.dateDebut);
    setLocalDateFin(initialSnapshot.dateFin);
    setIsListInitialized(true);
  }, [campagnes, handleCampagneChange, initialSnapshot, isListInitialized, setFilters]);

  const handlePeriodPresetChange = useCallback((preset: CommandesPeriodPreset): void => {
    setPeriodPreset(preset);

    if (preset === 'current_month') {
      setLocalDateDebut(currentMonthBounds.start);
      setLocalDateFin(currentMonthBounds.end);
      return;
    }

    if (preset === 'previous_month') {
      setLocalDateDebut(previousMonthBounds.start);
      setLocalDateFin(previousMonthBounds.end);
    }
  }, [currentMonthBounds.end, currentMonthBounds.start, previousMonthBounds.end, previousMonthBounds.start]);

  const handlePageChange = useCallback((newPage: number): void => {
    if (isLeadCampaign) {
      setLeadFilters((previous) => ({ ...previous, page: newPage }));
      return;
    }

    setFilters({ page: newPage });
  }, [isLeadCampaign, setFilters]);

  const hasCampaignSelection = Boolean(filters.campagne);

  useEffect(() => {
    if (!isListInitialized || !hasCampaignSelection) {
      return;
    }

    if (isLeadCampaign) {
      setLeadFilters((previous) => {
        const criteriaChanged = previous.statut !== (localLeadStatut || undefined)
          || previous.agent !== (localAgentId ?? undefined)
          || previous.date_debut !== (localDateDebut || undefined)
          || previous.date_fin !== (localDateFin || undefined)
          || previous.date_field !== 'emission_or_qualification';
        const nextFilters: LeadClientListParams = {
          ...previous,
          statut: localLeadStatut || undefined,
          agent: localAgentId ?? undefined,
          date_debut: localDateDebut || undefined,
          date_fin: localDateFin || undefined,
          date_field: 'emission_or_qualification',
          page: criteriaChanged ? 1 : previous.page,
        };

        if (
          previous.statut === nextFilters.statut
          && previous.agent === nextFilters.agent
          && previous.date_debut === nextFilters.date_debut
          && previous.date_fin === nextFilters.date_fin
          && previous.date_field === nextFilters.date_field
          && previous.page === nextFilters.page
        ) {
          return previous;
        }

        return nextFilters;
      });
      return;
    }

    const nextStatut = isCorbeille ? undefined : (localStatut || undefined);
    const nextAgent = localAgentId ?? undefined;
    const nextDateDebut = localDateDebut || undefined;
    const nextDateFin = localDateFin || undefined;
    const criteriaChanged = filters.statut !== nextStatut
      || filters.agent !== nextAgent
      || filters.date_debut !== nextDateDebut
      || filters.date_fin !== nextDateFin
      || filters.date_field !== 'emission_or_acceptation'
      || filters.soft_deleted !== isCorbeille;

    if (!criteriaChanged) {
      return;
    }

    setFilters({
      agent: nextAgent,
      date_debut: nextDateDebut,
      date_field: 'emission_or_acceptation',
      date_fin: nextDateFin,
      page: 1,
      soft_deleted: isCorbeille,
      statut: nextStatut,
    });
  }, [
    filters.agent,
    filters.date_debut,
    filters.date_field,
    filters.date_fin,
    filters.soft_deleted,
    filters.statut,
    hasCampaignSelection,
    isCorbeille,
    isLeadCampaign,
    isListInitialized,
    localAgentId,
    localDateDebut,
    localDateFin,
    localLeadStatut,
    localStatut,
    setFilters,
  ]);

  const campagneOptions: CommandesSelectOption[] = campagnes.map((campagne) => ({
    value: String(campagne.id_campagne),
    label: campagne.nom_campagne,
  }));
  const statutVenteOptions: CommandesSelectOption[] = [
    { value: '', label: 'Tous les statuts' },
    ...STATUT_VENTE_OPTIONS,
  ];
  const statutLeadOptions: CommandesSelectOption[] = [
    { value: '', label: 'Tous les statuts' },
    ...STATUT_RENDEZ_VOUS_OPTIONS,
  ];
  const agentOptions: CommandesSelectOption[] = useMemo(() => {
    const currentAgents = isLeadCampaign ? leadAgents : (saleAgents ?? []);
    const options = currentAgents.map((agent) => ({
      value: String(agent.id_employe),
      label: `${agent.prenom ?? ''} ${(agent.nom ?? '').toUpperCase()}`.trim(),
    }));
    options.sort((a, b) => a.label.localeCompare(b.label, 'fr', { sensitivity: 'base' }));

    return [
      { value: '', label: 'Tous les commerciaux' },
      ...options,
    ];
  }, [isLeadCampaign, leadAgents, saleAgents]);
  const statsValideesCount = stats?.validations?.count ?? 0;
  const statsValideesAmount = stats?.validations?.total_montant ?? 0;
  const statsEnAttenteCount = stats?.enAttente.count ?? 0;
  const statsEnAttenteAmount = stats?.enAttente.total_montant ?? 0;
  const statsAnnuleesCount = stats?.annulees.count ?? 0;
  const statsAnnuleesAmount = stats?.annulees.total_montant ?? 0;
  const statsFrigoCount = stats?.frigo.count ?? 0;
  const statsFrigoAmount = stats?.frigo.total_montant ?? 0;
  const totalVentesCount = stats?.total.count ?? 0;
  const averageValidatedAmount = statsValideesCount > 0
    ? statsValideesAmount / statsValideesCount
    : 0;
  const leadSummaryCards = useMemo(() => buildLeadCommandesSummary(leadStats), [leadStats]);
  const saleSummaryCards = useMemo(() => buildSaleCommandesSummary({
    totalCount: totalVentesCount,
    averageValidatedAmount,
    validatedAmount: statsValideesAmount,
    validatedCount: statsValideesCount,
    pendingAmount: statsEnAttenteAmount,
    pendingCount: statsEnAttenteCount,
    cancelledAmount: statsAnnuleesAmount,
    cancelledCount: statsAnnuleesCount,
    suspendedAmount: statsFrigoAmount,
    suspendedCount: statsFrigoCount,
  }), [averageValidatedAmount, statsAnnuleesAmount, statsAnnuleesCount, statsEnAttenteAmount, statsEnAttenteCount, statsFrigoAmount, statsFrigoCount, statsValideesAmount, statsValideesCount, totalVentesCount]);

  return {
    campagnes,
    agentOptions,
    averageValidatedAmount,
    campagneOptions,
    deleteVente,
    filters,
    handleCampagneChange,
    handlePageChange,
    handlePeriodPresetChange,
    handleVueModeChange,
    hasActiveFrigoAlertForCampagne: (campagneId: number): boolean => frigoAlertCampaignIds.has(campagneId),
    hasCampaignSelection,
    isCorbeille,
    isLeadCampaign,
    leadClients,
    directorLeads: leadClients.length > 0 && leadClients.every(lead => Boolean(lead.id_dirigeant)),
    leadPage: leadFilters.page ?? 1,
    leadPagination,
    leadStats,
    leadSummaryCards,
    localAgentId,
    localDateDebut,
    localDateFin,
    localLeadStatut,
    localStatut,
    pageError: isLeadCampaign ? leadError : error,
    pageLoading: isLeadCampaign ? leadLoading : isLoading,
    pagination,
    periodPreset,
    searchError,
    searchLoading,
    searchPage,
    searchPagination,
    searchQuery,
    searchResults,
    setSearchPage,
    setSearchQuery: (query: string): void => { setSearchQuery(query); setSearchPage(1); },
    isCrossCampaignSearch,
    restoreVente,
    salePage: filters.page ?? 1,
    saleSummaryCards,
    setLocalAgentId,
    setLocalDateDebut,
    setLocalDateFin,
    setLocalLeadStatut,
    setLocalStatut,
    setPeriodPreset,
    statsAnnuleesAmount,
    statsAnnuleesCount,
    statsEnAttenteAmount,
    statsEnAttenteCount,
    statsFrigoAmount,
    statsFrigoCount,
    statsValideesAmount,
    statsValideesCount,
    statutLeadOptions,
    statutVenteOptions,
    totalVentesCount,
    ventes,
    vueMode,
  };
}

export type CommandesListState = ReturnType<typeof useCommandesList>;
