type Texte = string | null;
export interface Dirigeant {
  id_dirigeant: number;
  nom_complet: Texte;
  nom: Texte;
  prenom: Texte;
  ville_residence: Texte;
  code_postal_residence: Texte;
  telephone_direct: Texte;
  telephone_entreprise_principal: Texte;
  email_pro: Texte;
  nb_entreprises_total: number;
  nb_holdings: number;
  ca_cumule_entreprises: number | null;
  actionnaire_majoritaire_statut: Texte;
}
export interface EntrepriseDirigeant {
  id_lien: number;
  raison_sociale: Texte;
  siren: string;
  siret_siege: Texte;
  forme_juridique: Texte;
  date_creation: Texte;
  adresse_siege: Texte;
  code_postal_siege: Texte;
  ville_siege: Texte;
  etat_administratif: Texte;
  fonction: Texte;
  date_prise_poste: Texte;
  mandat_actuel: boolean | null;
  est_holding: boolean;
  est_dirigeant_via_holding: boolean;
  holding_intermediaire_nom: Texte;
  holding_intermediaire_siren: Texte;
  code_naf: Texte;
  libelle_naf: Texte;
  capital_social: number | null;
  ca_dernier: number | null;
  date_cloture_ca: Texte;
  ebe_dernier: number | null;
  resultat_net_dernier: number | null;
  masse_salariale_estimee: number | null;
  effectif_libelle: Texte;
  annee_effectif: number | null;
  telephone_prospect: Texte;
  telephone_contact_prospect: Texte;
  site_web: Texte;
  linkedin_company_url: Texte;
}
export interface FicheDirigeant extends Dirigeant {
  nationalite: Texte;
  date_naissance: Texte;
  annee_naissance: number | null;
  statut_prospection: Texte;
  actionnaire_majoritaire_score: number | null;
  nb_entreprises_actives: number;
  nb_entreprises_cibles_5_20m: number;
  masse_salariale_estimee_cumulee: string | null;
  notes: Texte;
  linkedin_url: Texte;
  entreprises: EntrepriseDirigeant[];
}
export interface PageDirigeants {
  total: number;
  items: Dirigeant[];
}
export type LotAction = 'inject' | 'withdraw' | 'exclude' | 'restore';
export type LotRequest = {
  campaign: number;
  action: LotAction;
  name: string;
  limit: number;
};
export type LotRow = {
  id_dirigeant: number;
  nom_complet: string;
  raison_sociale: Texte;
  siren: Texte;
  ca_dernier: number | null;
  ca_cumule_entreprises: number | null;
  tel: Texte;
  source: 'mobile_direct' | 'standard';
  reason: Texte;
};
export type LotAnalysis = { id: string; rows: LotRow[] };
export type LotOptions = {
  campaigns: {
    id_campagne: number;
    nom_campagne: string;
    statut: string;
    autoriser_mobile: boolean;
  }[];
  lots: {
    id: string;
    id_campagne: number;
    nom: string;
    action: LotAction;
    created_at: string;
    resultat: { count: number } | null;
    criteres: Record<string, string>;
  }[];
  saved: {
    id: string;
    nom: string;
    id_campagne: number;
    criteres: Record<string, string>;
  }[];
};
