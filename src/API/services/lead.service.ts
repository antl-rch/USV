import type { AxiosResponse } from 'axios';
import { getRequest, patchRequest, postRequest } from '../APICalls.ts';
import { getApiBaseUrl } from '../../utils/scripts/index.ts';
import type { Appel, LeadClient, LeadClientListParams, LeadClientStats } from '../../utils/types/index.ts';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  stats?: LeadClientStats;
  agents?: Array<{ id_employe: number; prenom?: string; nom?: string }>;
}

interface LeadClientsResponse {
  leads: LeadClient[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  stats: LeadClientStats;
  agents?: Array<{ id_employe: number; prenom?: string; nom?: string }>;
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

const BILLING_PAGE_SIZE = 100;

export const getLeadClientsService = async (params?: LeadClientListParams): Promise<LeadClientsResponse> => {
  const queryParams = new URLSearchParams();
  if (params?.campagne) queryParams.set('campagne', String(params.campagne));
  if (params?.statut) queryParams.set('statut', params.statut);
  if (params?.agent) queryParams.set('agent', String(params.agent));
  if (params?.date_debut) queryParams.set('date_debut', params.date_debut);
  if (params?.date_fin) queryParams.set('date_fin', params.date_fin);
  if (params?.date_field) queryParams.set('date_field', params.date_field);
  if (params?.soft_deleted !== undefined) queryParams.set('soft_deleted', String(params.soft_deleted));
  if (params?.page) queryParams.set('page', String(params.page));
  if (params?.limit) queryParams.set('limit', String(params.limit));

  const query = queryParams.toString();
  const url = `/leads/operations${query ? `?${query}` : ''}`;
  const response: AxiosResponse<ApiResponse<LeadClient[]>> = await getRequest(url);

  if (response.data.success && response.data.data) {
    return {
      leads: response.data.data,
      pagination: response.data.pagination ?? {
        page: 1,
        limit: 20,
        total: response.data.data.length,
        totalPages: 1,
      },
      stats: response.data.stats ?? DEFAULT_LEAD_STATS,
      agents: response.data.agents,
    };
  }

  throw new Error(response.data.message || 'Impossible de récupérer les rendez-vous client');
};

export const getAllLeadClientsService = async (params?: LeadClientListParams): Promise<LeadClientsResponse> => {
  const firstPage = await getLeadClientsService({ ...params, page: 1, limit: BILLING_PAGE_SIZE });
  const leads = [...firstPage.leads];

  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const response = await getLeadClientsService({ ...params, page, limit: BILLING_PAGE_SIZE });
    leads.push(...response.leads);
  }

  return {
    ...firstPage,
    leads,
    pagination: {
      ...firstPage.pagination,
      page: 1,
      limit: leads.length,
    },
  };
};

interface DirectorHistory {
  appels: Appel[];
  leads: LeadClient[];
  page: number;
  total: number;
  totalPages: number;
}

export const getDirectorHistoryService = async (id: number, page: number): Promise<DirectorHistory> => {
  const response: AxiosResponse<ApiResponse<DirectorHistory>> = await getRequest(`/leads/${id}/historique-dirigeant?page=${page}&limit=5`);
  if (!response.data.success || !response.data.data) throw new Error(response.data.message || 'Historique indisponible');
  return response.data.data;
};

export const getLeadClientByIdService = async (idLead: number): Promise<LeadClient> => {
  const response: AxiosResponse<ApiResponse<LeadClient>> = await getRequest(`/leads/${idLead}`);

  if (response.data.success && response.data.data) {
    return response.data.data;
  }

  throw new Error(response.data.message || 'Impossible de récupérer le rendez-vous client');
};

export const getLeadClientsByProspectService = async (
  prospectId: number,
  params?: { page?: number; limit?: number; campagne?: number }
): Promise<LeadClient[]> => {
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.set('page', String(params.page));
  if (params?.limit) queryParams.set('limit', String(params.limit));
  if (params?.campagne) queryParams.set('campagne', String(params.campagne));

  const query = queryParams.toString();
  const response: AxiosResponse<ApiResponse<LeadClient[]>> = await getRequest(`/leads/prospect/${prospectId}${query ? `?${query}` : ''}`);

  if (response.data.success && response.data.data) {
    return response.data.data;
  }

  throw new Error(response.data.message || 'Impossible de récupérer le rendez-vous client');
};

export const updateLeadClientStatusService = async (
  idLead: number,
  statut: LeadClient['statut']
): Promise<LeadClient> => {
  const response: AxiosResponse<ApiResponse<LeadClient>> = await patchRequest(
    `/leads/${idLead}/statut`,
    { statut }
  );

  if (response.data.success && response.data.data) {
    return response.data.data;
  }

  throw new Error(response.data.message || 'Impossible de mettre à jour le statut du rendez-vous client');
};

export const updateLeadClientNotesService = async (
  idLead: number,
  notes: string
): Promise<LeadClient> => {
  const response: AxiosResponse<ApiResponse<LeadClient>> = await patchRequest(
    `/leads/${idLead}/notes`,
    { notes }
  );

  if (response.data.success && response.data.data) {
    return response.data.data;
  }

  throw new Error(response.data.message || 'Impossible de mettre à jour les notes du rendez-vous client');
};

export const updateLeadClientContactService = async (idLead: number, nom: string, prenom: string): Promise<LeadClient> => {
  const response: AxiosResponse<ApiResponse<LeadClient>> = await patchRequest(`/leads/${idLead}/contact`, { nom, prenom });
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de modifier l’interlocuteur');
};

export const getLeadClientDocumentUrl = (idLead: number): string => {
  return `${getApiBaseUrl()}/leads/${idLead}/document.pdf`;
};

export interface SendLeadEmailPayload {
  recipient_email: string;
  message: string;
  subject?: string;
  sender_name?: string;
  sender_email?: string;
}

export const sendLeadClientEmailService = async (
  idLead: number,
  payload: SendLeadEmailPayload
): Promise<{ success: boolean; messageId?: string; recipientEmail: string; fiche_envoyee_at?: string; fiche_envoyee_a?: string }> => {
  const response: AxiosResponse<ApiResponse<{ success: boolean; messageId?: string; recipientEmail: string; fiche_envoyee_at?: string; fiche_envoyee_a?: string }>> = await postRequest(
    `/leads/${idLead}/send-email`,
    payload
  );

  if (response.data.success && response.data.data) {
    return response.data.data;
  }

  throw new Error(response.data.message || "Impossible d'envoyer la fiche rendez-vous par email");
};

export const updateLeadClientScheduleService = async (idLead: number, date_rdv: string, heure_rdv: string): Promise<LeadClient> => {
  const response: AxiosResponse<ApiResponse<LeadClient>> = await patchRequest(`/leads/${idLead}/horaire`, { date_rdv, heure_rdv });
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de déplacer le rendez-vous client');
};
