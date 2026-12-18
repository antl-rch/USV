// Adapté depuis script/src/API/models/User.model.ts
// Différence : pas de localStorage (USV utilise les cookies httpOnly)
import type { Departement, Employe, EmployeCampagneAssignment, NiveauPrime, Poste } from '../../utils/types/index.ts';

export class UserModel implements Employe {
  id_employe: number;
  identifiant: string;
  nom: string;
  prenom: string;
  email?: string;
  telephone?: string;
  adresse?: string | null;
  complement_adresse?: string | null;
  code_postal?: string | null;
  ville?: string | null;
  pays?: string | null;

  date_embauche?: string;
  reactivations_at?: string[];
  id_poste?: number;
  id_departement?: number;
  id_niveau_prime?: number | null;
  actif: boolean;
  role?: 'confirme' | 'debutant' | null;
  couleur?: string | null;
  created_at?: string;
  updated_at?: string;
  poste?: Poste;
  departement?: Departement;
  niveauPrime?: NiveauPrime | null;
  campagnesAssignees?: EmployeCampagneAssignment[];
  photo_path?: string | null;
  photo_file_name?: string | null;
  account_type?: 'employe' | 'partenaire_externe';
  raison_sociale?: string;
  permissions?: Record<string, boolean>;
  id_campagnes_autorisees?: number[];
  appels_script_bloques: boolean;
  motif_blocage_appels_script?: string | null;
  appels_script_bloques_at?: string | null;
  appels_script_bloques_jusqu_au?: string | null;
  appels_script_bloques_par?: number | null;

  constructor(data: Employe) {
    this.id_employe = data.id_employe;
    this.identifiant = data.identifiant;
    this.nom = data.nom;
    this.prenom = data.prenom;
    this.email = data.email;
    this.telephone = data.telephone;
    this.adresse = data.adresse ?? null;
    this.complement_adresse = data.complement_adresse ?? null;
    this.code_postal = data.code_postal ?? null;
    this.ville = data.ville ?? null;
    this.pays = data.pays ?? null;

    this.date_embauche = data.date_embauche;
    this.reactivations_at = data.reactivations_at;
    this.id_poste = data.id_poste;
    this.id_departement = data.id_departement;
    this.id_niveau_prime = data.id_niveau_prime ?? null;
    this.actif = data.actif;
    this.role = data.role;
    this.couleur = data.couleur;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    this.poste = data.poste;
    this.departement = data.departement;
    this.niveauPrime = data.niveauPrime ?? null;
    this.campagnesAssignees = data.campagnesAssignees ?? [];
    this.photo_path = data.photo_path ?? null;
    this.photo_file_name = data.photo_file_name ?? null;
    this.account_type = data.account_type;
    this.raison_sociale = data.raison_sociale;
    this.permissions = data.permissions;
    this.id_campagnes_autorisees = data.id_campagnes_autorisees;
    this.appels_script_bloques = data.appels_script_bloques ?? false;
    this.motif_blocage_appels_script = data.motif_blocage_appels_script ?? null;
    this.appels_script_bloques_at = data.appels_script_bloques_at ?? null;
    this.appels_script_bloques_jusqu_au = data.appels_script_bloques_jusqu_au ?? null;
    this.appels_script_bloques_par = data.appels_script_bloques_par ?? null;
  }

  public get fullName(): string {
    return `${this.prenom} ${this.nom}`;
  }

  public toSelectOption(): { value: number; label: string } {
    return {
      value: this.id_employe,
      label: `${this.prenom} ${this.nom.toUpperCase()} (Matricule: ${this.id_employe})`,
    };
  }

  public toJSON(): Employe {
    return {
      id_employe: this.id_employe,
      identifiant: this.identifiant,
      nom: this.nom,
      prenom: this.prenom,
      email: this.email,
      telephone: this.telephone,
      adresse: this.adresse,
      complement_adresse: this.complement_adresse,
      code_postal: this.code_postal,
      ville: this.ville,
      pays: this.pays,

      date_embauche: this.date_embauche,
      reactivations_at: this.reactivations_at,
      id_poste: this.id_poste,
      id_departement: this.id_departement,
      id_niveau_prime: this.id_niveau_prime,
      actif: this.actif,
      role: this.role,
      couleur: this.couleur,
      created_at: this.created_at,
      updated_at: this.updated_at,
      poste: this.poste,
      departement: this.departement,
      niveauPrime: this.niveauPrime,
      campagnesAssignees: this.campagnesAssignees,
      photo_path: this.photo_path,
      photo_file_name: this.photo_file_name,
      account_type: this.account_type,
      raison_sociale: this.raison_sociale,
      permissions: this.permissions,
      id_campagnes_autorisees: this.id_campagnes_autorisees,
      appels_script_bloques: this.appels_script_bloques,
      motif_blocage_appels_script: this.motif_blocage_appels_script,
      appels_script_bloques_at: this.appels_script_bloques_at,
      appels_script_bloques_jusqu_au: this.appels_script_bloques_jusqu_au,
      appels_script_bloques_par: this.appels_script_bloques_par,
    };
  }

  public static fromJSON(data: Employe): UserModel {
    return new UserModel(data);
  }
}
