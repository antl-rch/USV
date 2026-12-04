export type TypeProspect = 'Particulier' | 'Entreprise';
export type StatutProspect = 'nouveau' | 'contacte' | 'interesse' | 'rappel' | 'non_interesse' | 'vente_conclue';
export type EnrichissementStatut = 'a_faire' | 'en_cours' | 'enrichi' | 'a_verifier' | 'ignore';
export type StatutRelationCommercialeCampagne = 'prospect' | 'client' | 'lead_genere';
export type QueueBlockReason = 'repondeur' | 'repondeur_3' | 'siege' | 'fax' | 'college_lycee_ete';

export interface RelationCommercialeCampagne {
  id_relation?: number;
  id_prospect?: number;
  id_campagne?: number;
  statut_relation: StatutRelationCommercialeCampagne;
  origine: 'vente_validee' | 'lead_cree' | null;
  id_source: number | null;
  date_relation: string | null;
  campagne?: { id_campagne: number; nom_campagne: string; type_campagne?: string | null };
}

export type SignalementType = 'doublon' | 'optout';

export interface ProspectSignale {
  id_prospect: number;
  nom: string;
  prenom: string | null;
  raison_sociale: string | null;
  telephone: string;
  email: string | null;
  ville: string | null;
  est_doublon: boolean;
  doublon_date: string | null;
  doublon_signale_par: number | null;
  optout: boolean;
  optout_date: string | null;
  optout_signale_par: number | null;
  updated_at: string;
}

export interface ImportProspectRow {
  nom: string;
  prenom?: string;
  telephone: string;
  email?: string;
  type_prospect?: TypeProspect;
  raison_sociale?: string;
  adresse?: string;
  code_postal?: string;
  ville?: string;
  pays?: string;
  notes?: string;
  siret?: string;
  secteur?: string;
  region?: string;
  civilite?: string;
}

export interface ImportError {
  ligne: number;
  message: string;
}

export interface ImportResult {
  created: number;
  skipped: number;
  errors: ImportError[];
}

export interface ImportApiResponse {
  success: boolean;
  data: ImportResult;
  message?: string;
}

// ===== PROSPECTS VIEW - Types pour la vue Prospects =====

export interface Prospect {
  id_prospect: number;
  type_prospect: TypeProspect;
  nom: string;
  prenom: string | null;
  raison_sociale: string | null;
  email: string | null;
  telephone: string;
  type_telephone: 'mobile' | 'fixe' | 'voip' | 'inconnu';
  adresse: string | null;
  adresse_facturation?: string | null;
  adresse_livraison?: string | null;
  code_postal: string | null;
  ville: string | null;
  pays: string | null;
  statut: StatutProspect;
  statut_global?: StatutProspect;
  siret: string | null;
  code_naf: string | null;
  activite: string | null;
  activites_secondaires?: Record<string, unknown> | null;
  secteur: string | null;
  region: string | null;
  civilite: string | null;
  telephone_contact: string | null;
  telephone_secondaire?: string | null;
  telephone_tertiaire?: string | null;
  telephone_tertiaire_source?: string | null;
  nom_contact?: string | null;
  responsable?: string | null;
  effectif?: string | number | null;
  effectif_min?: number | null;
  effectif_max?: number | null;
  effectif_origine?: string;
  effectif_confirme_at?: string | null;
  effectif_confirme_par?: number | null;
  effectif_libelle?: string | null;
  effectif_enrichi?: string | number | null;
  effectif_enrichi_nature?: string | null;
  effectif_enrichi_perimetre?: string | null;
  effectif_enrichi_annee?: number | null;
  effectif_enrichi_source?: string | null;
  effectif_enrichi_source_url?: string | null;
  effectif_enrichi_confiance?: string | null;
  effectif_estime?: string | number | null;
  effectif_estime_source?: string | null;
  effectif_estime_source_url?: string | null;
  effectif_estime_confiance?: string | null;
  sirene_siren?: string | null;
  sirene_raison_sociale?: string | null;
  sirene_code_naf?: string | null;
  sirene_code_naf_2025?: string | null;
  sirene_activite?: string | null;
  sirene_adresse?: string | null;
  sirene_code_postal?: string | null;
  sirene_ville?: string | null;
  sirene_etat_administratif?: string | null;
  sirene_date_creation?: string | null;
  sirene_categorie_juridique?: string | null;
  sirene_categorie_entreprise?: string | null;
  sirene_tranche_effectif?: string | null;
  sirene_annee_effectif?: number | null;
  sirene_statut_diffusion?: string | null;
  sirene_dernier_traitement_at?: string | null;
  sirene_dernier_sync_at?: string | null;
  qualite_score?: number | null;
  qualite_statut?: 'exploitable' | 'a_verifier' | 'incomplete' | 'exclue';
  qualite_raisons?: string[];
  qualite_dernier_calcul_at?: string | null;
  source?: string | null;
  est_doublon: boolean;
  optout: boolean;
  blacklist?: boolean;
  blacklist_motif?: string | null;
  blacklist_date?: string | null;
  doublon_date: string | null;
  optout_date: string | null;
  doublon_signale_par: number | null;
  optout_signale_par: number | null;
  affecter_au_commercial?: number | null;
  commercialAffecte?: {
    id_employe: number;
    nom: string;
    prenom: string | null;
  } | null;
  relation_commerciale_campagne?: RelationCommercialeCampagne | null;
  relations_commerciales?: RelationCommercialeCampagne[];
  max_progpa?: number | null;
  grille_tarifaire_envoyee_at?: string | null;
  ca_12_mois?: string | number | null;
  ca_total?: string | number | null;
  nb_commandes?: number | null;
  date_derniere_commande?: string | null;
  montant_derniere_commande?: string | number | null;
  date_premier_contact?: string | null;
  date_dernier_contact?: string | null;
  cycle_achat_jours?: number | null;
  site_web?: string | null;
  qualite_site_web?: string | null;
  type_site_web?: string | null;
  linkedin_company_url?: string | null;
  linkedin_decisionnaire_url?: string | null;
  decisionnaire_nom?: string | null;
  decisionnaire_fonction?: string | null;
  decisionnaire_email_pro?: string | null;
  decisionnaire_source?: string | null;
  decisionnaire_source_url?: string | null;
  enrichissement_statut?: EnrichissementStatut;
  enrichissement_score?: number | null;
  enrichissement_dernier_check_at?: string | null;
  enrichissement_lot_reference?: string | null;
  enrichissement_lot_at?: string | null;
  enrichissement_payload?: Record<string, unknown>;
  enrichissement_sources?: unknown[];
  created_at: string;
  updated_at: string;
  // Optionnels (provenant de campagnes.prospects_campagnes si filtré par campagne)
  id_prospection?: number;
  statut_campagne?: 'en_attente' | 'assigne' | 'en_cours' | 'traite' | 'rappeler' | 'refuse';
  statut_prospect_campagne?: StatutProspect | null;
  statut_file?: 'en_attente' | 'assigne' | 'en_cours' | 'traite' | 'rappeler' | 'refuse';
  nb_tentatives?: number;
  derniere_tentative?: string | null;
  date_eligibilite_queue?: string | null;
  motif_dernier_blocage_queue?: Exclude<QueueBlockReason, 'college_lycee_ete'> | null;
  motif_blocage_queue_actuel?: QueueBlockReason | null;
  est_college_lycee?: boolean;
  id_agent_assigne?: number | null;
  agent_assigne?: {
    id_employe: number;
    nom: string;
    prenom: string | null;
  } | null;
  date_injection?: string;
  date_traitement?: string | null;
}

export interface ProspectsApiResponse {
  data: Prospect[];
  pagination: {
    page: number;
    limit: number;
    total: number | null;
    totalPages: number | null;
  };
}

export interface ProspectFilters {
  page?: number;
  limit?: number;
  statut?: StatutProspect;
  type_prospect?: TypeProspect;
  search?: string;
  include_total?: boolean;
  fast_search?: boolean;
}

export interface ProspectUpdateData {
  effectif?: number | null;
  effectif_min?: number | null;
  effectif_max?: number | null;
  effectif_libelle?: string | null;
  type_prospect?: TypeProspect;
  nom?: string;
  prenom?: string | null;
  raison_sociale?: string | null;
  email?: string | null;
  telephone?: string;
  adresse?: string | null;
  code_postal?: string | null;
  ville?: string | null;
  pays?: string | null;
  statut?: StatutProspect;
  notes?: string | null;
  siret?: string | null;
  code_naf?: string | null;
  activite?: string | null;
  secteur?: string | null;
  region?: string | null;
  civilite?: string | null;
  telephone_contact?: string | null;
  site_web?: string | null;
  qualite_site_web?: string | null;
  type_site_web?: string | null;
}

export interface ProspectCompletenessBlock {
  filled: number;
  total: number;
  percentage: number;
  missing_fields?: string[];
}

export interface ProspectEnrichmentSnapshot {
  prospect: Prospect;
  identite_societe: {
    id_prospect: number;
    type_prospect: TypeProspect;
    raison_sociale: string | null;
    nom: string;
    prenom: string | null;
    siret: string | null;
    code_naf: string | null;
    activite: string | null;
    activites_secondaires: Record<string, unknown> | null;
    effectif: string | number | null;
    effectif_libelle: string | null;
    effectif_enrichi: string | number | null;
    effectif_enrichi_nature: string | null;
    effectif_enrichi_perimetre: string | null;
    effectif_enrichi_annee: number | null;
    effectif_enrichi_source: string | null;
    effectif_enrichi_source_url: string | null;
    effectif_enrichi_confiance: string | null;
    effectif_estime: string | number | null;
    effectif_estime_source: string | null;
    effectif_estime_source_url: string | null;
    effectif_estime_confiance: string | null;
    sirene_siren: string | null;
    sirene_raison_sociale: string | null;
    sirene_code_naf: string | null;
    sirene_code_naf_2025: string | null;
    sirene_activite: string | null;
    sirene_adresse: string | null;
    sirene_code_postal: string | null;
    sirene_ville: string | null;
    sirene_etat_administratif: string | null;
    sirene_date_creation: string | null;
    sirene_categorie_juridique: string | null;
    sirene_categorie_entreprise: string | null;
    sirene_tranche_effectif: string | null;
    sirene_annee_effectif: number | null;
    sirene_statut_diffusion: string | null;
    sirene_dernier_traitement_at: string | null;
    sirene_dernier_sync_at: string | null;
    qualite_score: number | null;
    qualite_statut: 'exploitable' | 'a_verifier' | 'incomplete' | 'exclue';
    qualite_raisons: string[];
    qualite_dernier_calcul_at: string | null;
    source: string | null;
    adresse: string | null;
    adresse_livraison: string | null;
    code_postal: string | null;
    ville: string | null;
    pays: string | null;
  };
  contacts_internes: {
    telephone: string;
    telephone_contact: string | null;
    telephone_secondaire: string | null;
    email: string | null;
    nom_contact: string | null;
    responsable: string | null;
  };
  donnees_commerciales: {
    statut: StatutProspect;
    commercial_affecte: Prospect['commercialAffecte'];
    blacklist?: boolean;
    blacklist_motif?: string | null;
    grille_tarifaire_envoyee_at?: string | null;
    ca_12_mois?: string | number | null;
    ca_total?: string | number | null;
    nb_commandes?: number | null;
    date_derniere_commande?: string | null;
    montant_derniere_commande?: string | number | null;
    date_premier_contact?: string | null;
    date_dernier_contact?: string | null;
    cycle_achat_jours?: number | null;
  };
  enrichissement: {
    site_web: string | null;
    linkedin_company_url: string | null;
    linkedin_decisionnaire_url: string | null;
    decisionnaire_nom: string | null;
    decisionnaire_fonction: string | null;
    decisionnaire_email_pro: string | null;
    telephone_tertiaire: string | null;
    telephone_tertiaire_source: string | null;
    decisionnaire_source: string | null;
    decisionnaire_source_url: string | null;
    enrichissement_statut: EnrichissementStatut;
    enrichissement_score: number | null;
    enrichissement_dernier_check_at: string | null;
    enrichissement_lot_reference: string | null;
    enrichissement_lot_at: string | null;
    enrichissement_payload: Record<string, unknown>;
    enrichissement_sources: unknown[];
  };
  completude: {
    fiche_actuelle: ProspectCompletenessBlock;
    enrichissement: ProspectCompletenessBlock;
    globale: ProspectCompletenessBlock;
  };
}

export interface ProspectEnrichmentPreview {
  current_snapshot: ProspectEnrichmentSnapshot;
  proposal: Partial<Prospect>;
  changed_fields: string[];
  metadata: {
    run_mode: string;
    direct_evidence_count?: number;
    generated_targets_count?: number;
    official_company_match_score?: number;
    official_company_resolved_by?: string | null;
    website_candidates_count?: number;
    website_candidates?: Array<{
      url: string;
      accepted: boolean;
      identity_score: number;
      reason: string | null;
    }>;
    accepted_website_identity_score?: number;
    search_providers?: string[];
    search_warnings?: string[];
    evidence_breakdown?: Record<string, number>;
    failed?: boolean;
    error?: string;
  };
  proposed_snapshot: ProspectEnrichmentSnapshot;
}

export type ProspectEnrichmentRunStatus = 'en_attente' | 'en_cours' | 'pause' | 'termine' | 'echec' | 'annule';

export interface ProspectEnrichmentRun {
  mode?: 'registre_gratuit' | 'evidence_pipeline_v3';
  id_enrichissement_lot: number;
  reference: string;
  id_campagne: number;
  nom_campagne: string;
  statut: ProspectEnrichmentRunStatus;
  total_cible: number;
  total_traite: number;
  total_enrichi: number;
  total_faible_confiance: number;
  total_echecs_techniques: number;
  limite_prospects: number;
  created_at: string;
}
