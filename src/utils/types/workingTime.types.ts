import type { MonthlyCommercial } from './index.ts';

export interface WorkingTimePeriod {
  date: string;
  periode: 'matin' | 'pause' | 'apres_midi';
  debut_retenu: string | null;
  fin_retenue: string | null;
  secondes_estimees: number;
  premier_appel: string | null;
  dernier_appel: string | null;
  derniere_fin_appel: string | null;
  premier_debut_script: string | null;
  derniere_trace_script: string | null;
}

export interface WorkingTimePlanningComparison {
  secondes_prevues: number;
  secondes_observees: number;
  tolerance_secondes: number;
  sous_le_seuil: boolean;
}

export interface WorkingTimePlanningDay {
  date: string;
  secondes_observees: number;
  comparaison: WorkingTimePlanningComparison | null;
}

export interface WorkingTimeMonthlyPlanning extends WorkingTimePlanningComparison {
  date_debut_couverte: string;
  date_fin_couverte: string;
  secondes_sans_planning: number;
  secondes_jours_non_planifies: number;
  jours: WorkingTimePlanningDay[];
}

export interface WorkingTimeCommercial extends MonthlyCommercial {
  secondes_estimees: number | null;
  jours_observes: number;
  jours_avec_script: number;
  plages: WorkingTimePeriod[];
  comparaison_planning: WorkingTimeMonthlyPlanning | null;
}

export interface WorkingTimeReport {
  mois: string;
  commerciaux: WorkingTimeCommercial[];
}
