import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getWorkingTime } from '../API/services/index.ts';
import { formatMonthlyCommercialMonth, getErrorMessage, getMonthlyCommercialMonth } from '../utils/scripts/index.ts';
import type { CommercialActivityFilter, WorkingTimeCommercial, WorkingTimePeriod, WorkingTimeReport } from '../utils/types/index.ts';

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

function makePlanningDisplay(comparison: WorkingTimeCommercial['comparaison_planning']) {
  if (!comparison) return null;
  return {
    expected: formatEstimatedTime(comparison.secondes_prevues),
    observed: formatEstimatedTime(comparison.secondes_observees),
    tolerance: formatEstimatedTime(comparison.tolerance_secondes),
    lowActivity: comparison.sous_le_seuil,
  };
}

function makeWorkingTimeDetail(commercial: WorkingTimeCommercial, month: string) {
  return {
    name: `${commercial.prenom} ${commercial.nom}`,
    month: formatMonthlyCommercialMonth(month),
    estimatedTime: formatEstimatedTime(commercial.secondes_estimees),
    planning: makePlanningDisplay(commercial.comparaison_planning),
    periods: (commercial.plages ?? []).map((period) => ({
      key: `${period.date}/${period.periode}`,
      date: dateFormat.format(new Date(`${period.date}T00:00:00Z`)),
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
    })),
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
    })) ?? [];

  const selected = rows.find(({ id_employe }) => id_employe === selectedCommercial);

  return {
    monthOptions,
    monthOption: monthOptions.find(({ value }) => value === month) ?? null,
    activityOptions,
    activityOption: activityOptions.find(({ value }) => value === activity) ?? null,
    rows,
    loading: !currentResult,
    error: currentResult?.error,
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
