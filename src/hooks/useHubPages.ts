import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { hasAccessToPath, hasAccessToSubsection } from '../utils/scripts/index.ts';
import { useUserContext } from './useUserContext.ts';
import { useBookingCalendarView } from './useBookingCalendarView.ts';
import type { BookingCalendarViewModel } from './useBookingCalendarView.ts';

export interface CommercialPageViewModel {
  navigateToSitesProspection: () => void;
  access: {
    sitesProspection: boolean;
    configuration: boolean;
    devis: boolean;
    facturation: boolean;
    socialPublications: boolean;
  };
  navigateBack: () => void;
  navigateToConfiguration: () => void;
  navigateToDevis: () => void;
  navigateToFacturation: () => void;
  navigateToSocialPublications: () => void;
}

export interface CommerciauxPageViewModel {
  access: {
    agenda: boolean;
    notes: boolean;
    planning: boolean;
    statistics: boolean;
  };
  navigateBack: () => void;
  navigateToAgenda: () => void;
  navigateToNotes: () => void;
  navigateToPlanning: () => void;
  statisticsLink: {
    href: string;
    onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  };
}

export interface CentreAppelsPageViewModel {
  access: {
    campagnes: boolean;
    commandes: boolean;
    employes: boolean;
    materiel: boolean;
    postes: boolean;
    produits: boolean;
    prospects: boolean;
    qualite: boolean;
    demandesAbsence: boolean;
    supervision: boolean;
    statistiques: boolean;
    workingTime: boolean;
  };
  navigateBack: () => void;
  navigateToCampagnes: () => void;
  navigateToCommandes: () => void;
  navigateToDemandesAbsence: () => void;
  navigateToEmployes: () => void;
  navigateToMateriel: () => void;
  navigateToPostes: () => void;
  navigateToProduits: () => void;
  navigateToProspects: () => void;
  navigateToQualite: () => void;
  navigateToSupervision: () => void;
  navigateToStatistiques: () => void;
  workingTimeLink: {
    href: string;
    onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  };
}

export interface IncidentsHubPageViewModel {
  access: {
    declarer: boolean;
    liste: boolean;
    qualifier: boolean;
    traiter: boolean;
  };
  navigateBack: () => void;
  navigateToDeclaration: () => void;
  navigateToListe: () => void;
  navigateToQualification: () => void;
  navigateToTraitement: () => void;
}

export interface QualitePageViewModel {
  access: {
    ecoutes: boolean;
    signalements: boolean;
  };
  navigateBack: () => void;
  navigateToEcoutes: () => void;
  navigateToSignalements: () => void;
}

export interface BookingPageViewModel {
  booking: BookingCalendarViewModel;
  navigateBack: () => void;
}

export function useCommercialPage(): CommercialPageViewModel {
  const navigate = useNavigate();
  const { user } = useUserContext();
  return {
    access: {
      sitesProspection: hasAccessToSubsection(user, 'commercial', 'sites-prospection'),
      configuration: hasAccessToSubsection(user, 'commercial', 'configuration-antl'),
      devis: hasAccessToSubsection(user, 'commercial', 'devis'),
      facturation: hasAccessToSubsection(user, 'commercial', 'facturation'),
      socialPublications: hasAccessToSubsection(user, 'commercial', 'publications-reseaux-sociaux'),
    },
    navigateBack: () => void navigate('/home'),
    navigateToSitesProspection: () => void navigate('/commercial/sites-prospection'),
    navigateToConfiguration: () => void navigate('/commercial/configuration-antl'),
    navigateToDevis: () => void navigate('/commercial/devis'),
    navigateToFacturation: () => void navigate('/commercial/facturation'),
    navigateToSocialPublications: () => void navigate('/commercial/publications-reseaux-sociaux'),
  };
}

export function useCommerciauxPage(): CommerciauxPageViewModel {
  const navigate = useNavigate();
  const { user } = useUserContext();
  const statisticsPath = '/commerciaux/statistiques';
  return {
    access: {
      agenda: hasAccessToSubsection(user, 'commerciaux', 'agenda-travail'),
      notes: hasAccessToSubsection(user, 'commerciaux', 'notes-direction'),
      planning: hasAccessToSubsection(user, 'commerciaux', 'mon_planning'),
      statistics: hasAccessToSubsection(user, 'commerciaux', 'statistiques'),
    },
    navigateBack: () => void navigate('/home'),
    navigateToAgenda: () => void navigate('/commerciaux/agenda-travail'),
    navigateToNotes: () => void navigate('/commerciaux/notes-direction'),
    navigateToPlanning: () => void navigate('/commerciaux/mon_planning'),
    statisticsLink: {
      href: statisticsPath,
      onClick: (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        void navigate(statisticsPath);
      },
    },
  };
}

export function useCentreAppelsPage(): CentreAppelsPageViewModel {
  const navigate = useNavigate();
  const { user } = useUserContext();
  return {
    access: {
      campagnes: hasAccessToSubsection(user, 'operations', 'campagnes'),
      commandes: hasAccessToSubsection(user, 'operations', 'commandes'),
      demandesAbsence: hasAccessToSubsection(user, 'operations', 'demandes-absence'),
      employes: hasAccessToSubsection(user, 'operations', 'employes'),
      materiel: hasAccessToSubsection(user, 'operations', 'materiel'),
      postes: hasAccessToSubsection(user, 'operations', 'postes'),
      produits: hasAccessToSubsection(user, 'operations', 'produits'),
      prospects: hasAccessToSubsection(user, 'operations', 'prospects'),
      qualite: hasAccessToSubsection(user, 'operations', 'qualite'),
      supervision: hasAccessToSubsection(user, 'operations', 'supervision'),
      statistiques: hasAccessToPath(user, '/operations/statistiques'),
      workingTime: hasAccessToSubsection(user, 'operations', 'temps-de-travail'),
    },
    navigateBack: () => void navigate('/home'),
    navigateToCampagnes: () => void navigate('/campagnes'),
    navigateToCommandes: () => void navigate('/operations/commandes'),
    navigateToDemandesAbsence: () => void navigate('/operations/demandes-absence'),
    navigateToEmployes: () => void navigate('/operations/employes'),
    navigateToMateriel: () => void navigate('/operations/materiel'),
    navigateToPostes: () => void navigate('/operations/postes'),
    navigateToProduits: () => void navigate('/produits'),
    navigateToProspects: () => void navigate('/operations/prospects'),
    navigateToQualite: () => void navigate('/operations/qualite'),
    navigateToSupervision: () => void navigate('/supervision'),
    navigateToStatistiques: () => void navigate('/operations/statistiques'),
    workingTimeLink: {
      href: '/operations/temps-de-travail',
      onClick: (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        void navigate('/operations/temps-de-travail');
      },
    },
  };
}

export function useIncidentsHubPage(): IncidentsHubPageViewModel {
  const navigate = useNavigate();
  const { user } = useUserContext();
  return {
    access: {
      declarer: hasAccessToSubsection(user, 'incidents', 'declarer'),
      liste: hasAccessToSubsection(user, 'incidents', 'liste'),
      qualifier: hasAccessToSubsection(user, 'incidents', 'qualifier'),
      traiter: hasAccessToSubsection(user, 'incidents', 'traiter'),
    },
    navigateBack: () => void navigate('/home'),
    navigateToDeclaration: () => void navigate('/incidents/declarer'),
    navigateToListe: () => void navigate('/incidents/liste'),
    navigateToQualification: () => void navigate('/incidents/qualification'),
    navigateToTraitement: () => void navigate('/incidents/traitement'),
  };
}

export function useQualitePage(): QualitePageViewModel {
  const navigate = useNavigate();
  const { user } = useUserContext();
  return {
    access: {
      ecoutes: hasAccessToSubsection(user, 'operations', 'qualite-ecoutes'),
      signalements: hasAccessToSubsection(user, 'operations', 'qualite-signalements'),
    },
    navigateBack: () => void navigate('/operations'),
    navigateToEcoutes: () => void navigate('/operations/qualite/ecoutes'),
    navigateToSignalements: () => void navigate('/operations/qualite/signalements'),
  };
}

export function useBookingPage(): BookingPageViewModel {
  const navigate = useNavigate();
  return { booking: useBookingCalendarView(), navigateBack: () => void navigate('/home') };
}
