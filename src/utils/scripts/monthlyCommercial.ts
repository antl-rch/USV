import { getParisCalendarDate } from './utils.ts';
import type { MonthlyCommercialDateRange, MonthlyCommercialPeriodPreset } from '../types/index.ts';

export function getMonthlyCommercialMonth(preset: MonthlyCommercialPeriodPreset, now: Date = new Date()): string {
  const month = getParisCalendarDate(0, now).slice(0, 7);
  if (preset !== 'previous') return month;
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 2, 1)).toISOString().slice(0, 7);
}
export function isMonthlyCommercialMonthValid(month: string, currentMonth: string): boolean {
  return /^20\d{2}-(0[1-9]|1[0-2])$/.test(month) && month <= currentMonth;
}
export function formatMonthlyCommercialMonth(month: string): string {
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)) return 'Mois à sélectionner';
  return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
}

export function getMonthlyCommercialDateError({ date_debut, date_fin }: MonthlyCommercialDateRange, today: string): string | null {
  const valid = [date_debut, date_fin].every((value) => {
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  });
  if (!valid) return 'Renseignez une date de début et une date de fin valides.';
  if (date_debut > date_fin) return 'La date de début doit précéder ou être égale à la date de fin.';
  if (date_fin > today) return 'La date de fin doit être antérieure ou égale à aujourd’hui.';
  return null;
}

export function formatMonthlyCommercialDates({ date_debut, date_fin }: MonthlyCommercialDateRange): string {
  const format = (date: string) => date.split('-').reverse().join('/');
  return `Du ${format(date_debut)} au ${format(date_fin)}`;
}
