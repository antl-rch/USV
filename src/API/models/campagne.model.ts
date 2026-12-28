import type { Campagne, ModePaiement, StatutCampagne } from '../../utils/types/index.ts';
import { normalizeCampaignVariant } from '../../utils/scripts/index.ts';
import type { CampaignVariant } from '../../utils/scripts/index.ts';

const STATUT_LABELS: Record<StatutCampagne, string> = {
  inactive: 'Inactive',
  active: 'Active',
  terminee: 'Terminée',
};

export class CampagneModel implements Campagne {
  id_campagne: number;
  nom_campagne: string;
  type_campagne: CampaignVariant | null;
  date_debut: string;
  date_fin: string | null;
  statut: StatutCampagne;
  objectifs: string | null;
  budget: number | null;
  code_postal_maison_mere: string | null;
  code_postal_centre_prospection: string | null;
  source_prospection: 'prospect' | 'dirigeant';
  autoriser_mobile: boolean;
  agents_count?: number;
  created_at?: string;
  updated_at?: string;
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
  bon_commande_config?: Campagne['bon_commande_config'];

  constructor(data: Campagne) {
    this.id_campagne = data.id_campagne;
    this.nom_campagne = data.nom_campagne;
    this.type_campagne = normalizeCampaignVariant(data.type_campagne);
    this.date_debut = data.date_debut;
    this.date_fin = data.date_fin ?? null;
    this.statut = data.statut;
    this.objectifs = data.objectifs ?? null;
    this.budget = data.budget ?? null;
    this.code_postal_maison_mere = data.code_postal_maison_mere ?? null;
    this.code_postal_centre_prospection = data.code_postal_centre_prospection ?? null;
    this.source_prospection = data.source_prospection ?? 'prospect';
    this.autoriser_mobile = data.autoriser_mobile ?? false;
    this.agents_count = data.agents_count;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.logo_path = data.logo_path ?? null;
    this.logo_file_name = data.logo_file_name ?? null;
    this.siret = data.siret ?? null;
    this.tva = data.tva ?? null;
    this.email_contact = data.email_contact ?? null;
    this.email_bon_commande = data.email_bon_commande ?? null;
    this.email_envoi_commande = data.email_envoi_commande ?? null;
    this.nom_expediteur_envoi_commande = data.nom_expediteur_envoi_commande ?? null;
    this.email_expediteur_envoi_commande = data.email_expediteur_envoi_commande ?? null;
    this.objet_envoi_commande = data.objet_envoi_commande ?? null;
    this.message_envoi_commande = data.message_envoi_commande ?? null;
    this.adresse = data.adresse ?? null;
    this.ville = data.ville ?? null;
    this.telephone = data.telephone ?? null;
    this.pays = data.pays ?? null;
    this.footer_text = data.footer_text ?? null;
    this.taux_commission_facturation = data.taux_commission_facturation ?? null;
    this.modes_paiement = data.modes_paiement ?? [];
    this.bon_commande_config = data.bon_commande_config ?? null;
  }

  public get statutLabel(): string {
    return STATUT_LABELS[this.statut];
  }

  public get isActive(): boolean {
    return this.statut === 'active';
  }

  public toSelectOption(): { value: number; label: string } {
    return { value: this.id_campagne, label: this.nom_campagne };
  }

  public toJSON(): Campagne {
    return {
      id_campagne: this.id_campagne,
      nom_campagne: this.nom_campagne,
      type_campagne: this.type_campagne,
      date_debut: this.date_debut,
      date_fin: this.date_fin,
      statut: this.statut,
      objectifs: this.objectifs,
      budget: this.budget,
      code_postal_maison_mere: this.code_postal_maison_mere,
      code_postal_centre_prospection: this.code_postal_centre_prospection,
      source_prospection: this.source_prospection,
      autoriser_mobile: this.autoriser_mobile,
      agents_count: this.agents_count,
      created_at: this.created_at,
      updated_at: this.updated_at,
      logo_path: this.logo_path,
      logo_file_name: this.logo_file_name,
      siret: this.siret,
      tva: this.tva,
      email_contact: this.email_contact,
      email_bon_commande: this.email_bon_commande,
      email_envoi_commande: this.email_envoi_commande,
      nom_expediteur_envoi_commande: this.nom_expediteur_envoi_commande,
      email_expediteur_envoi_commande: this.email_expediteur_envoi_commande,
      objet_envoi_commande: this.objet_envoi_commande,
      message_envoi_commande: this.message_envoi_commande,
      adresse: this.adresse,
      ville: this.ville,
      telephone: this.telephone,
      pays: this.pays,
      footer_text: this.footer_text,
      taux_commission_facturation: this.taux_commission_facturation,
      modes_paiement: this.modes_paiement,
      bon_commande_config: this.bon_commande_config,
    };
  }

  public static fromJSON(data: Campagne): CampagneModel {
    return new CampagneModel(data);
  }
}
