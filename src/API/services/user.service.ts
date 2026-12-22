import { getRequest, postRequest, patchRequest, deleteRequest, postFormDataRequest } from '../APICalls.ts';
import axios, { type AxiosResponse } from 'axios';
import { UserModel } from '../models/index.ts';
import type { Employe, EmployeStats, Poste, NiveauPrime, ApiResponse, CreateEmployeData, CreateEmployeResponse, EmployeeAccessSheet, UpdateEmployeScriptCallAccessPayload } from '../../utils/types/index.ts';

export const getAllEmployesService = async (): Promise<UserModel[]> => {
  const response: AxiosResponse<ApiResponse<{ employes: Employe[] }>> = await getRequest('/employes');
  if (response.data.success && response.data.data?.employes) {
    return response.data.data.employes.map(e => UserModel.fromJSON(e));
  }
  throw new Error(response.data.message || 'Impossible de récupérer les employés');
};

export const getEmployeByIdService = async (id: number): Promise<UserModel> => {
  const response: AxiosResponse<ApiResponse<Employe>> = await getRequest(`/employes/${id}`);
  if (response.data.success && response.data.data) {
    return UserModel.fromJSON(response.data.data);
  }
  throw new Error(response.data.message || 'Impossible de récupérer l\'employé');
};

export const getEmployeSocialSecurityNumberService = async (id: number): Promise<string | null> => {
  const response: AxiosResponse<ApiResponse<{ numero_securite_sociale: string | null }>> =
    await getRequest(`/employes/${id}/numero-securite-sociale`);
  if (response.data.success && response.data.data) return response.data.data.numero_securite_sociale;
  throw new Error('Impossible de charger le numéro de sécurité sociale.');
};

export const getEmployeStatsService = async (id: number): Promise<EmployeStats> => {
  const response: AxiosResponse<ApiResponse<EmployeStats>> = await getRequest(`/employes/${id}/stats`);
  if (response.data.success && response.data.data) {
    return response.data.data;
  }
  throw new Error(response.data.message || 'Impossible de récupérer les statistiques de l’employé');
};

export const updateEmployeService = async (
  id: number,
  data: Partial<Employe> & { objectif_prime?: number; password?: string; numero_securite_sociale?: string | null }
): Promise<UserModel> => {
  // An Axios error can contain the form payload. Keep it out of the logs.
  const response = await axios.patch<ApiResponse<Employe>>(`/employes/${id}`, data).catch((error: unknown) => {
    const message = axios.isAxiosError<ApiResponse<Employe>>(error) && error.response?.data.message;
    throw new Error(message || 'Impossible de mettre à jour l’employé');
  });
  if (response.data.success && response.data.data) {
    return UserModel.fromJSON(response.data.data);
  }
  throw new Error(response.data.message || 'Impossible de mettre à jour l\'employé');
};

export const updateEmployeScriptCallAccessService = async (
  id: number,
  payload: UpdateEmployeScriptCallAccessPayload,
): Promise<UserModel> => {
  const response: AxiosResponse<ApiResponse<Employe>> = await patchRequest(
    `/employes/${id}/script-call-access`,
    payload,
  );
  if (response.data.success && response.data.data) {
    return UserModel.fromJSON(response.data.data);
  }
  throw new Error(response.data.message || "Impossible de mettre à jour l'accès aux appels Script");
};

export const deleteEmployeService = async (id: number): Promise<void> => {
  const response: AxiosResponse<ApiResponse> = await deleteRequest(`/employes/${id}`);
  if (!response.data.success) {
    throw new Error(response.data.message || 'Impossible de supprimer l\'employé');
  }
};

export const createEmployeService = async (data: CreateEmployeData): Promise<CreateEmployeResponse> => {
  const response: AxiosResponse<ApiResponse<{ employe: Employe; sip_provisioned: boolean; sip_error: string | null; fiche_acces?: EmployeeAccessSheet }>> = await postRequest('/employes', data);
  if (response.data.success && response.data.data) {
    return {
      employe: UserModel.fromJSON(response.data.data.employe),
      fiche_acces: response.data.data.fiche_acces,
      sip_provisioned: response.data.data.sip_provisioned ?? false,
      sip_error: response.data.data.sip_error ?? null,
      message: response.data.message || ''
    };
  }
  throw new Error(response.data.message || 'Impossible de créer l\'agent');
};


export const regenerateEmployeScriptAccessService = async (id: number): Promise<EmployeeAccessSheet> => {
  const response: AxiosResponse<ApiResponse<EmployeeAccessSheet>> = await postRequest(`/employes/${id}/script-access`, {});
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de générer la fiche d’accès Script');
};

export const getPaliersPrimeService = async (): Promise<NiveauPrime[]> => {
  const response: AxiosResponse<ApiResponse<NiveauPrime[]>> = await getRequest('/paliers-prime');
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de récupérer les paliers de prime');
};

export const getPostesService = async (): Promise<Poste[]> => {
  const response: AxiosResponse<ApiResponse<Poste[]>> = await getRequest('/postes');
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de récupérer les postes');
};

export const getPosteByIdService = async (id: number): Promise<Poste> => {
  const response: AxiosResponse<ApiResponse<Poste>> = await getRequest(`/postes/${id}`);
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de récupérer le poste');
};

export const createPosteService = async (data: Omit<Poste, 'id_poste'>): Promise<Poste> => {
  const response: AxiosResponse<ApiResponse<Poste>> = await postRequest('/postes', data);
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de créer le poste');
};

export const updatePosteService = async (id: number, data: Partial<Omit<Poste, 'id_poste'>>): Promise<Poste> => {
  const response: AxiosResponse<ApiResponse<Poste>> = await patchRequest(`/postes/${id}`, data);
  if (response.data.success && response.data.data) return response.data.data;
  throw new Error(response.data.message || 'Impossible de mettre à jour le poste');
};

export const deletePosteService = async (id: number): Promise<void> => {
  const response: AxiosResponse<ApiResponse> = await deleteRequest(`/postes/${id}`);
  if (!response.data.success) throw new Error(response.data.message || 'Impossible de supprimer le poste');
};

export const deactivateEmployeService = async (id: number): Promise<void> => {
  const response: AxiosResponse<ApiResponse> = await patchRequest(`/employes/${id}/deactivate`, {});
  if (!response.data.success) {
    throw new Error(response.data.message || 'Impossible de désactiver l\'agent');
  }
};

export const uploadEmployePhotoService = async (
  id: number,
  file: File,
  customName?: string
): Promise<{ success: boolean; message: string; data: { photo_path: string; photo_file_name: string } }> => {
  const formData = new FormData();
  formData.append("file", file);

  if (customName) {
    formData.append("customName", customName);
  }

  const response: AxiosResponse<ApiResponse<{ photo_path: string; photo_file_name: string }>> = await postFormDataRequest(
    `/employes/${id}/photo`,
    formData
  );

  if (response.data.success && response.data.data) {
    return {
      success: true,
      message: response.data.message,
      data: response.data.data,
    };
  }
  throw new Error(response.data.message || "Impossible d'uploader la photo");
};

export const deleteEmployePhotoService = async (id: number): Promise<void> => {
  const response: AxiosResponse<ApiResponse> = await deleteRequest(`/employes/${id}/photo`);
  if (!response.data.success) {
    throw new Error(response.data.message || "Impossible de supprimer la photo");
  }
};

export const exportEmployeDataService = async (id: number): Promise<Blob> => {
  const response: AxiosResponse<Blob> = await getRequest(
    `/employes/${id}/export`,
    {
      responseType: "blob",
    }
  );
  return response.data;
};
