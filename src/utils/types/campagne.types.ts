import type { CampaignVariant } from '../scripts/campaignVariants';

export type StatutCampagne = 'inactive' | 'active' | 'terminee';

export type ModePaiement = 'CB' | 'Prelevement' | 'Cheque' | 'Virement';

export interface BonCommandeInvoiceRecipient {
  company_name?: string | null;
  siret?: string | null;
  tva?: string | null;
  email?: string | null;
  address?: string | null;
  postal_code?: string | null;
  city?: string | null;
  country?: string | null;
  phone?: string | null;
}

export interface LeadBillingConfig {
  unit_price_ht?: number | null;
  small_company_price_ht?: number | null;
  large_company_price_ht?: number | null;
}

export interface PrimeConfig {
  lead_value_eur?: number | null;
}

export type LeadBookingWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface LeadBookingConfig {
  open_weekdays: LeadBookingWeekday[];
  allow_manual_time?: boolean;
  interval_minutes?: 15 | 30 | 60;
  weekly_slots?: Partial<Record<LeadBookingWeekday, string[]>> | null;
}

export interface ProspectOrderEmailConfig {
  sender_name?: string | null;
  sender_email?: string | null;
  subject?: string | null;
  message?: string | null;
}

export interface BonCommandeConfig {
  invoice_recipient?: BonCommandeInvoiceRecipient | null;
  lead_billing?: LeadBillingConfig | null;
  client_account_billing?: { unit_price_ht?: number | null } | null;
  prime?: PrimeConfig | null;
  lead_booking?: LeadBookingConfig | null;
  creantl_booking?: { notify_external?: boolean } | null;
  prospect_order_email?: ProspectOrderEmailConfig | null;
  [key: string]: unknown;
}

export interface Campagne {
  id_campagne: number;
  nom_campagne: string;
  type_campagne: CampaignVariant | null;
  date_debut: string;
  date_fin: string | null;
  statut: StatutCampagne;
  objectifs: string | null;
  budget: number | null;
  code_postal_maison_mere: string | null;
  code_postal_centre_prospection?: string | null;
  source_prospection?: 'prospect' | 'dirigeant';
  autoriser_mobile: boolean;
  agents_count?: number;
  created_at?: string;
  updated_at?: string;
  // Champs de documentation pour personnalisaton des bons de commande
  // logo_path: chemin relatif depuis la racine du serveur (ex: /uploads/campagne_logos/filename.png)
  logo_path?: string | null;
  logo_file_name?: string | null;
  siret?: string | null;
  tva?: string | null;
  email_contact?: string | null;
  email_bon_commande?: string | null;
  email_envoi_commande?: string | null;
  nom_expediteur_envoi_commande?: string | null;
  email_expediteur_envoi_commande?: string | null;
  objet_envoi_commande?: string | null;
  message_envoi_commande?: string | null;
  adresse?: string | null;
  ville?: string | null;
  telephone?: string | null;
  pays?: string | null;
  footer_text?: string | null;
  taux_commission_facturation?: number | null;
  modes_paiement?: ModePaiement[];
  bon_commande_config?: BonCommandeConfig | null;
}

export interface CreateCampagneData {
  nom_campagne: string;
  type_campagne?: CampaignVariant;
  date_debut: string;
  date_fin?: string;
  objectifs?: string;
  budget?: number;
  code_postal_maison_mere?: string;
  code_postal_centre_prospection?: string | null;
  source_prospection?: 'prospect' | 'dirigeant';
  autoriser_mobile?: boolean;
  // Champs de documentation
  logo_path?: string;
  logo_file_name?: string;
  siret?: string;
  tva?: string;
  email_contact?: string;
  email_bon_commande?: string;
  email_envoi_commande?: string;
  nom_expediteur_envoi_commande?: string;
  email_expediteur_envoi_commande?: string;
  objet_envoi_commande?: string;
  message_envoi_commande?: string;
  adresse?: string;
  ville?: string;
  telephone?: string;
  pays?: string;
  footer_text?: string;
  taux_commission_facturation?: number | null;
  modes_paiement?: ModePaiement[];
  bon_commande_config?: BonCommandeConfig;
}

export interface UpdateCampagneData {
  nom_campagne?: string;
  type_campagne?: CampaignVariant;
  date_debut?: string;
  date_fin?: string;
  objectifs?: string;
  budget?: number;
  code_postal_maison_mere?: string;
  code_postal_centre_prospection?: string | null;
  source_prospection?: 'prospect' | 'dirigeant';
  autoriser_mobile?: boolean;
  // Champs de documentation
  logo_path?: string;
  logo_file_name?: string;
  siret?: string;
  tva?: string;
  email_contact?: string;
  email_bon_commande?: string;
  email_envoi_commande?: string;
  nom_expediteur_envoi_commande?: string;
  email_expediteur_envoi_commande?: string;
  objet_envoi_commande?: string;
  message_envoi_commande?: string;
  adresse?: string;
  ville?: string;
  telephone?: string;
  pays?: string;
  footer_text?: string;
  taux_commission_facturation?: number | null;
  modes_paiement?: ModePaiement[];
  bon_commande_config?: BonCommandeConfig;
}

export interface AgentAffecte {
  id_affectation: number;
  id_employe: number;
  id_campagne: number;
  role_campagne: string | null;
  date_debut_affectation: string | null;
  date_fin_affectation: string | null;
  agent?: {
    id_employe: number;
    identifiant: string;
    nom: string;
    prenom: string;
    email?: string;
    actif: boolean;
  };
}

export interface AddAgentCampagneData {
  id_employe: number;
  campagne_active_requise?: boolean;
  role_campagne?: string;
}

export interface TransfertAgentData {
  id_campagne_destination: number;
}

// Types pour les résultats d'upload/suppression de logo
export interface CampagneLogoUploadResult {
  success: boolean;
  data: {
    logo_path: string;
    logo_file_name: string;
  };
  message?: string;
}

export interface CampagneLogoDeleteResult {
  success: boolean;
  message?: string;
}
