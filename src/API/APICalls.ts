// libraries
import axios from "axios";
import type { AxiosRequestConfig, AxiosResponse } from "axios";

// utils
import { getApiBaseUrl, isCsrfAxiosError } from "../utils/scripts/index.ts";
import { csrfService } from "../utils/services/csrfService.ts";

axios.defaults.timeout = 300000; // 5 minutes pour supporter les imports CSV volumineux
axios.defaults.baseURL = getApiBaseUrl();
axios.defaults.withCredentials = true; // Nécessaire pour les cookies httpOnly

let refreshSessionPromise: Promise<AxiosResponse> | null = null;
const refreshSession = () => {
  refreshSessionPromise ??= axios.post('/auth/refresh', {}).finally(() => {
    refreshSessionPromise = null;
  });
  return refreshSessionPromise;
};

// Initialiser le token CSRF dès le chargement de l'application
if (typeof window !== 'undefined') {
  csrfService.getToken().catch((error) => {
    console.warn('Impossible d\'initialiser le token CSRF:', error);
  });
}

// Interceptor pour ajouter le token CSRF automatiquement.
axios.interceptors.request.use(async (config) => {
  // Les JWT httpOnly restent host-only sur l'API et sont envoyés avec
  // withCredentials. Seul le marqueur de session non sensible est partagé
  // entre les sous-domaines ANTL.
  
  config.headers = config.headers || {};
  
  // Ajouter le token CSRF pour les méthodes protégées
  const protectedMethods = ['post', 'patch', 'delete', 'put'];
  if (protectedMethods.includes(config.method?.toLowerCase() || '')) {
    try {
      // Le login initialise la session. Le refresh et le logout restent
      // protégés car ils utilisent des cookies cross-origin.
      const isAuthRoute = config.url?.includes('/login') || 
                         config.url?.includes('/register') || 
                         config.url?.includes('/csrf-token');
      if (!isAuthRoute) {
        const csrfHeaders = await csrfService.getCSRFHeaders();
        Object.assign(config.headers as Record<string, string>, csrfHeaders);
      }
    } catch (error) {
      console.warn('Impossible d\'ajouter le token CSRF:', error);
    }
  }
  
  return config;
});

// Interceptor de réponse pour gérer les erreurs d'authentification automatiquement
// Basé sur le pattern de script/src/API/config.ts
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (AxiosRequestConfig & {
      _retry?: boolean;
      _csrfRetry?: boolean;
    }) | undefined;

    const refreshExcludedEndpoints = ['/auth/login', '/auth/refresh', '/csrf-token'];
    const skipRefresh = refreshExcludedEndpoints.some(endpoint =>
      originalRequest?.url?.includes(endpoint)
    );

    // Gestion automatique du refresh de token sur 401
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !skipRefresh
    ) {
      originalRequest._retry = true;

      try {
        await refreshSession();
        
        // Le nouveau token est posé par le serveur dans les cookies httpOnly
        // On rejoue la requête originale avec le nouveau token
        return axios(originalRequest);
      } catch (refreshError) {
        // Nettoyer le token CSRF et la session
        csrfService.clearToken();
        // Le contexte utilisateur gère les échecs du bootstrap et de la déconnexion.
        if (!['/auth/me', '/auth/logout'].includes(originalRequest.url ?? '')) {
          window.location.href = '/auth';
        }
        return Promise.reject(refreshError);
      }
    } else if (isCsrfAxiosError(error)) {
      // Nettoyer uniquement un vrai échec CSRF. Un 403 métier correspond à
      // un droit de poste refusé et ne doit pas invalider la session CSRF.
      console.warn('Token CSRF invalide');
      csrfService.clearToken();

      // Le serveur rejette la mutation avant tout traitement. Un unique
      // renouvellement transparent évite de faire échouer l'action si le
      // secret de session a expiré entre le chargement de la Vigie et le clic.
      if (originalRequest && !originalRequest._csrfRetry) {
        originalRequest._csrfRetry = true;
        try {
          await csrfService.getToken();
          return axios(originalRequest);
        } catch (csrfRefreshError) {
          return Promise.reject(csrfRefreshError);
        }
      }
    }
    
    return Promise.reject(error);
  }
);
/**
 * Détection simplifiée : si l'objet contient des clés config Axios,
 * c'est un config, sinon ce sont des query parameters
 */
const isAxiosConfig = (obj: Record<string, unknown>): boolean => {
  const axiosConfigKeys = ['params', 'headers', 'timeout', 'withCredentials', 'auth', 'responseType', 'transformRequest', 'transformResponse', 'adapter'];
  return Object.keys(obj).some(key => axiosConfigKeys.includes(key));
};

export const getRequest: (url: string, config?: Record<string, unknown>) => Promise<AxiosResponse> = async (
  url: string,
  config?: Record<string, unknown>
): Promise<AxiosResponse> => {
  // Détection automatique : si config ne contient pas de clés config Axios standard,
  // l'envelopper dans { params: ... } pour les query parameters
  const axiosConfig = config && !isAxiosConfig(config) ? { params: config } : config;
  return await axios.get(url, axiosConfig);
};

export const postRequest = async <T, R>(
  url: string,
  data: T,
  requestConfig: Record<string, unknown> = {},
): Promise<AxiosResponse<R>> => {
  try {
    const config: Record<string, unknown> = { ...requestConfig };
    
    // Si ce n'est pas du FormData, définir JSON comme Content-Type
    if (!(data instanceof FormData)) {
      config.headers = {
        'Content-Type': 'application/json'
      };
    }
    
    return await axios.post<R>(url, data, config);
  } catch (error) {
    console.error("Erreur in postRequest:", error);
    throw error;
  }
};

// Méthode spécifique pour les uploads de fichiers avec FormData
export const postFormDataRequest = async <R>(
  url: string,
  formData: FormData,
): Promise<AxiosResponse<R>> => {
  try {
    const config: Record<string, unknown> = {
      headers: {} as Record<string, string>,
      withCredentials: true // Assurer que les cookies sont envoyés
    };
    
    // Ajouter uniquement le token CSRF pour les uploads
    try {
      const csrfHeaders = await csrfService.getCSRFHeaders();
      Object.assign(config.headers as Record<string, string>, csrfHeaders);
    } catch (error) {
      console.warn('Impossible d\'ajouter le token CSRF au FormData:', error);
    }
    
    // Ne PAS définir Content-Type - laisser le navigateur le faire pour multipart/form-data
    return await axios.post<R>(url, formData, config);
  } catch (error) {
    console.error("Erreur in postFormDataRequest:", error);
    throw error;
  }
};

export const putRequest = async <T, R>(
  url: string,
  data: T,
): Promise<AxiosResponse<R>> => {
  try {
    return await axios.put<R>(url, data);
  } catch (error) {
    console.error("Erreur in putRequest:", error);
    throw error;
  }
};

export const patchRequest = async <T, R>(
  url: string,
  data: T,
): Promise<AxiosResponse<R>> => {
  try {
    return await axios.patch<R>(url, data);
  } catch (error) {
    console.error("Erreur in patchRequest:", error);
    throw error;
  }
};

export const deleteRequest = async <T, R>(
  url: string,
  data?: T,
): Promise<AxiosResponse<R>> => {
  try {
    return await axios.delete<R>(url, { data });
  } catch (error) {
    console.error("Erreur in deleteRequest:", error);
    throw error;
  }
};
