import type { PrimeStats } from './user.types.ts';
import type { QualiteProgpaStatsResponse } from './qualite.types.ts';

export interface MonthlyCommercial {
  id_employe: number;
  nom: string;
  prenom: string;
  actif: boolean;
}
export type CommercialActivityFilter = 'active' | 'inactive' | 'all';

export type MonthlyCommercialPeriodPreset = 'current' | 'previous' | 'custom' | 'range';
export interface MonthlyCommercialDateRange {
  date_debut: string;
  date_fin: string;
}
export type MonthlyCommercialProduction = PrimeStats['production'] & { valeur_realisee: number };
export interface MonthlyCommercialCampaign {
  id_campagne: number;
  nom_campagne: string;
  type_campagne: string;
}
export interface MonthlyCommercialStats {
  periode: { mois: string; date_debut: string; date_fin: string };
  campagnes: MonthlyCommercialCampaign[];
  id_campagne: number | null;
  progpa_stats: QualiteProgpaStatsResponse;
  production_campagne: MonthlyCommercialProduction | null;
  prime: PrimeStats | null;
  cloture?: MonthlyPrimeClosure;
}

export interface MonthlyCommercialRangeSection {
  periode: MonthlyCommercialDateRange;
  progpa_stats: QualiteProgpaStatsResponse;
  production: MonthlyCommercialProduction;
}
export interface MonthlyCommercialRangeMonth extends MonthlyCommercialRangeSection {
  periode: MonthlyCommercialStats['periode'];
  prime: PrimeStats | null;
  prime_mensuelle_applicable: boolean;
}
export interface MonthlyCommercialRangeStats {
  campagnes: MonthlyCommercialCampaign[];
  synthese: MonthlyCommercialRangeSection;
  mois: MonthlyCommercialRangeMonth[];
}

export interface MonthlyPrimeAdjustment {
  id: string; montant: number; motif: string; id_auteur: number | null; auteur_nom: string; created_at: string;
}
export interface MonthlyPrimeClosure {
  frozen: true; scheduled_for: string; captured_at: string; source: 'automatique' | 'reconstitution';
  ajustements: MonthlyPrimeAdjustment[]; total_ajustements: number; prime_initiale: number; prime_finale: number;
}
