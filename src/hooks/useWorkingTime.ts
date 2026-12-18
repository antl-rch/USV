import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { downloadWorkingTime, getWorkingTime } from '../API/services/index.ts';
import { formatMonthlyCommercialMonth, getErrorMessage, getMonthlyCommercialMonth } from '../utils/scripts/index.ts';
import type { CommercialActivityFilter, WorkingTimeCommercial, WorkingTimePeriod, WorkingTimePlanningComparison, WorkingTimeReport } from '../utils/types/index.ts';

const firstMonth = '2026-05';
const activityOptions: { value: CommercialActivityFilter; label: string }[] = [
  { value: 'active', label: 'Actifs' },
  { value: 'inactive', label: 'Inactifs' },
  { value: 'all', label: 'Tous' },
];

function getMonthOptions(currentMonth: string) {
  const options = [];
  for (let month = currentMonth; month >= firstMonth;) {
    options.push({ value: month, label: formatMonthlyCommercialMonth(month) });
    const [year, monthNumber] = month.split('-').map(Number);
    month = new Date(Date.UTC(year, monthNumber - 2, 1)).toISOString().slice(0, 7);
  }
  return options;
}

const periodLabels: Record<WorkingTimePeriod['periode'], string> = {
  matin: 'Matin',
  pause: 'Pause méridienne',
  apres_midi: 'Après-midi',
};
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'medium', timeZone: 'Europe/Paris' });

function formatTrace(value: string | null) {
  return value ? timeFormat.format(new Date(value)) : '—';
}

function formatEstimatedTime(seconds: number | null) {
  if (seconds === null) return '—';
  if (seconds < 60) return `${seconds} s`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;
  const duration = hours > 0 ? `${hours} h ${String(minutes).padStart(2, '0')} min` : `${minutes} min`;
  return remaining > 0 ? `${duration} ${String(remaining).padStart(2, '0')} s` : duration;
}

function formatDate(value: string) {
  return dateFormat.format(new Date(`${value}T00:00:00Z`));
}

function makePlanningDisplay(comparison: WorkingTimePlanningComparison | null | undefined) {
  if (!comparison) return null;
  return {
    expected: formatEstimatedTime(comparison.secondes_prevues),
    observed: formatEstimatedTime(comparison.secondes_observees),
    tolerance: formatEstimatedTime(comparison.tolerance_secondes),
    lowActivity: comparison.sous_le_seuil,
    hasPlannedTime: comparison.secondes_prevues > 0,
  };
}

function makePeriodDisplay(period: WorkingTimePeriod) {
  return {
    label: periodLabels[period.periode],
    firstCall: formatTrace(period.premier_appel),
    lastCall: formatTrace(period.dernier_appel),
    lastCallEnd: formatTrace(period.derniere_fin_appel),
    firstScriptSession: formatTrace(period.premier_debut_script),
    lastScriptTrace: formatTrace(period.derniere_trace_script),
    retainedStart: formatTrace(period.debut_retenu),
    retainedEnd: formatTrace(period.fin_retenue),
    duration: period.periode === 'pause' ? 'Exclue du calcul' : formatEstimatedTime(period.secondes_estimees),
    isLunch: period.periode === 'pause',
  };
}

function makeWorkingTimeDetail(commercial: WorkingTimeCommercial, month: string) {
  const comparison = commercial.comparaison_planning;
  const monthlyPlanning = makePlanningDisplay(comparison);
  const dailyPlanning = new Map((comparison?.jours ?? []).map((day) => [day.date, day]));
  const periods = new Map<string, WorkingTimePeriod[]>();
  for (const period of commercial.plages ?? []) {
    if (!periods.has(period.date)) periods.set(period.date, []);
    periods.get(period.date)?.push(period);
  }
  const dates = [...new Set([...dailyPlanning.keys(), ...periods.keys()])].sort();

  return {
    name: `${commercial.prenom} ${commercial.nom}`,
    month: formatMonthlyCommercialMonth(month),
    estimatedTime: formatEstimatedTime(commercial.secondes_estimees),
    planning: comparison && monthlyPlanning ? {
      ...monthlyPlanning,
      coveredRange: `${formatDate(comparison.date_debut_couverte)} au ${formatDate(comparison.date_fin_couverte)}`,
      withoutSchedule: comparison.secondes_sans_planning > 0 ? formatEstimatedTime(comparison.secondes_sans_planning) : null,
      unplannedDays: comparison.secondes_jours_non_planifies > 0 ? formatEstimatedTime(comparison.secondes_jours_non_planifies) : null,
    } : null,
    days: dates.map((date) => {
      const dayPeriods = periods.get(date) ?? [];
      const plannedDay = dailyPlanning.get(date);
      return {
        key: date,
        date: formatDate(date),
        observed: formatEstimatedTime(plannedDay?.secondes_observees ?? dayPeriods.reduce((sum, period) => sum + period.secondes_estimees, 0)),
        planning: makePlanningDisplay(plannedDay?.comparaison),
        periods: dayPeriods.map(makePeriodDisplay),
      };
    }),
  };
}

export type WorkingTimeDetailView = ReturnType<typeof makeWorkingTimeDetail>;

export function useWorkingTime() {
  const navigate = useNavigate();
  const currentMonth = getMonthlyCommercialMonth('current');
  const monthOptions = useMemo(() => getMonthOptions(currentMonth), [currentMonth]);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const month = selectedMonth ?? currentMonth;
  const [selectedCommercial, setSelectedCommercial] = useState<number | null>(null);
  const [activity, setActivity] = useState<CommercialActivityFilter>('active');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<{ key: string; message: string }>();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; report?: WorkingTimeReport; error?: string }>();
  const requestKey = `${month}/${revision}`;

  useEffect(() => {
    const controller = new AbortController();
    getWorkingTime(month, controller.signal).then(
      (report) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, report });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, error: getErrorMessage(error, 'Impossible de charger le temps de travail.') });
        }
      },
    );
    return () => controller.abort();
  }, [month, requestKey]);

  const currentResult = result?.key === requestKey ? result : undefined;
  const rows = currentResult?.report?.commerciaux
    .filter(({ actif, jours_observes }) => jours_observes > 0 && (activity === 'all' || actif === (activity === 'active')))
    .map((commercial) => ({
      ...commercial,
      estimatedTime: formatEstimatedTime(commercial.secondes_estimees),
      statusLabel: commercial.actif ? 'Actif' : 'Inactif',
      planning: makePlanningDisplay(commercial.comparaison_planning),
      partialPlanning: (commercial.comparaison_planning?.secondes_sans_planning ?? 0) > 0,
    })) ?? [];

  const exportKey = `${requestKey}/${activity}`;
  async function exportReport() {
    if (rows.length === 0 || exporting) return;
    setExporting(true);
    setExportError(undefined);
    try {
      const file = await downloadWorkingTime(month, activity);
      const url = URL.createObjectURL(file);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `temps-de-travail-${month}-${activity}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error: unknown) {
      setExportError({ key: exportKey, message: getErrorMessage(error, 'Impossible de télécharger le fichier Excel.') });
    } finally {
      setExporting(false);
    }
  }

  const selected = rows.find(({ id_employe }) => id_employe === selectedCommercial);

  return {
    monthOptions,
    monthOption: monthOptions.find(({ value }) => value === month) ?? null,
    activityOptions,
    activityOption: activityOptions.find(({ value }) => value === activity) ?? null,
    rows,
    loading: !currentResult,
    error: currentResult?.error,
    exportReport,
    exporting,
    exportDisabled: rows.length === 0 || exporting,
    exportError: exportError?.key === exportKey ? exportError.message : null,
    detail: selected ? makeWorkingTimeDetail(selected, month) : null,
    openDetail: (id: number) => setSelectedCommercial(id),
    closeDetail: () => setSelectedCommercial(null),
    selectMonth: (value: string | null) => {
      setSelectedCommercial(null);
      setSelectedMonth(value);
    },
    selectActivity: (value: CommercialActivityFilter) => {
      setSelectedCommercial(null);
      setActivity(value);
    },
    retry: () => setRevision((value) => value + 1),
    navigateBack: () => void navigate('/operations'),
  };
}
