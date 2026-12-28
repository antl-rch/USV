import { useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  getLotOptions,
  analyzeLot,
  saveLotFilters,
  confirmLot,
} from '../API/services/index.ts';
import { formatPhoneNumber, getErrorMessage } from '../utils/scripts/index.ts';
import type {
  LotOptions,
  LotAnalysis,
  LotAction,
  LotRow,
} from '../utils/types/index.ts';
import type { useDirigeants } from './useDirigeants.ts';

const actions: Record<LotAction, string> = {
  inject: 'Injecter',
  withdraw: 'Retirer',
  exclude: 'Exclure durablement',
  restore: 'Réinjecter après retrait',
};
const orderOptions = [
  { value: 'ca-desc', label: 'CA cumulé décroissant' },
  { value: 'ca-asc', label: 'CA cumulé croissant' },
  { value: 'nom-asc', label: 'Nom A → Z' },
  { value: 'nom-desc', label: 'Nom Z → A' },
];
const attributes = [
  ['age', 'Âge estimé'],
  ['nombre', 'Nombre d’entreprises'],
  ['masse', 'Masse salariale cumulée (€)'],
  ['caSociete', 'CA individuel (€)'],
  ['effectif', 'Effectif médian estimé'],
];
const extras = [
  ...attributes.flatMap(([key, label]) => [
    { key: key + 'Min', label: label + ' min.' },
    { key: key + 'Max', label: label + ' max.' },
  ]),
  { key: 'scoreMin', label: 'Score minimum' },
  { key: 'naf', label: 'Code NAF' },
  { key: 'forme', label: 'Forme juridique' },
];
function download(rows: LotRow[], skip: number[]) {
  const quote = (v: unknown) =>
    '"' +
    String(v ?? '')
      .replace(/^[\s]*[=+@-]/, "'$&")
      .replace(/"/g, '""') +
    '"';
  const content = [
    [
      'Dirigeant',
      'Entreprise',
      'SIREN',
      'CA',
      'Téléphone',
      'Source',
      'Décision',
    ],
    ...rows.map((r) => [
      r.nom_complet,
      r.raison_sociale,
      r.siren,
      r.ca_dernier,
      r.tel,
      r.source,
      r.reason || (skip.includes(r.id_dirigeant) ? 'Omis' : 'Retenu'),
    ]),
  ];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(
      ['\uFEFF' + content.map((row) => row.map(quote).join(';')).join('\r\n')],
      { type: 'text/csv;charset=utf-8' },
    ),
  );
  a.download = 'dirigeants.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}
export function useDirigeantLot(directory: ReturnType<typeof useDirigeants>) {
  const [options, setOptions] = useState<LotOptions>();
  const [version, refresh] = useState(0);
  const { state }: { state: { campagneId?: number; action?: string } | null } =
    useLocation();
  const [choice, setCampaign] = useState<number | undefined>(state?.campagneId);
  const campaign =
    choice ??
    (options?.campaigns.length === 1 ? options.campaigns[0].id_campagne : 0);
  const [action, setAction] = useState<LotAction>(
    state?.action === 'withdraw' ? 'withdraw' : 'inject',
  );
  const [name, setName] = useState('');
  const [limit, setLimit] = useState('100');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [analysis, setAnalysis] = useState<
    LotAnalysis & { signature: string }
  >();
  const [skip, setSkip] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [only, setOnly] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const { params, update } = directory;
  const query = new URLSearchParams(params);
  query.delete('page');
  if (!query.has('tri')) query.set('tri', 'ca-desc');
  const request = { name: name.trim(), campaign, action, limit: Number(limit) };
  const signature = JSON.stringify([request, query.toString()]);
  const preview = analysis?.signature === signature ? analysis : undefined;
  const rows = preview?.rows ?? [];
  const selected = rows.filter(
    (r) => !r.reason && !skip.includes(r.id_dirigeant),
  ).length;
  const visible = only ? rows.filter((r) => !r.reason) : rows;
  const campaigns =
    options?.campaigns.map((c) => ({
      value: c.id_campagne,
      label: c.nom_campagne + ' · ' + c.statut,
    })) ?? [];
  const valid = Boolean(
    campaigns.some((c) => c.value === campaign) &&
    request.name &&
    Number.isInteger(request.limit) &&
    request.limit > 0 &&
    request.limit <= 10000 &&
    !directory.pendingRange &&
    !directory.pendingSearch &&
    !directory.error &&
    !attributes.some(
      ([k]) =>
        params.has(k + 'Min') &&
        params.has(k + 'Max') &&
        Number(params.get(k + 'Min')) > Number(params.get(k + 'Max')),
    ),
  );
  useEffect(() => {
    const controller = new AbortController();
    void getLotOptions(controller.signal)
      .then(setOptions)
      .catch((e) => {
        if (!controller.signal.aborted)
          setMessage(getErrorMessage(e, 'Opération impossible.'));
      });
    return () => controller.abort();
  }, [version]);
  async function perform(task: 'save' | 'preview' | 'execute') {
    if (busy || !valid) return;
    setBusy(true);
    setMessage('');
    try {
      if (task === 'save') {
        await saveLotFilters(query.toString(), request);
        setMessage('Ciblage enregistré.');
      }
      if (task === 'preview') {
        const lot = await analyzeLot(query.toString(), request);
        setAnalysis({ ...lot, signature });
        setPage(1);
        setSkip([]);
        setOnly(false);
        setConfirmation(false);
      }
      if (task === 'execute' && preview && confirmation && selected) {
        const result = await confirmLot(preview.id, skip);
        setAnalysis(undefined);
        setConfirmation(false);
        setMessage(result.count + ' fiches traitées.');
      }
      refresh((v) => v + 1);
    } catch (e) {
      setMessage(getErrorMessage(e, 'Opération impossible.'));
      setConfirmation(false);
    } finally {
      setBusy(false);
    }
  }
  return {
    campaigns,
    campaign: campaigns.find((c) => c.value === campaign),
    setCampaign,
    actions: Object.entries(actions).map(([value, label]) => ({
      value: value as LotAction,
      label,
    })),
    action,
    setAction,
    orderOptions,
    order: orderOptions.find((o) => o.value === query.get('tri')),
    name,
    setName,
    limit,
    setLimit,
    busy,
    valid,
    perform,
    message,
    confirmation,
    setConfirmation,
    extra: extras.map((field) => ({
      ...field,
      type: ['forme', 'naf'].includes(field.key) ? 'text' : 'number',
      value: params.get(field.key) || '',
    })),
    options: options?.saved
      .filter((s) => campaigns.some((c) => c.value === s.id_campagne))
      .map((s) => ({
        ...s,
        load: () => {
          setCampaign(s.id_campagne);
          directory.loadFilters(s.criteres);
        },
      })),
    history: options?.lots
      .filter((l) => l.id_campagne === campaign)
      .map((l) => ({
        ...l,
        when: new Date(l.created_at).toLocaleString('fr-FR'),
        label: actions[l.action],
        load: () => directory.loadFilters(l.criteres),
      })),
    update,
    params,
    analysed: !!preview,
    selected,
    total: rows.length,
    only,
    changeOnly: (v: boolean) => {
      setOnly(v);
      setPage(1);
    },
    page,
    setPage,
    pages: Math.max(1, Math.ceil(visible.length / 50)),
    rows: visible.slice((page - 1) * 50, page * 50).map((r) => ({
      ...r,
      number: formatPhoneNumber(r.tel),
      sourceLabel: !r.tel
        ? '—'
        : r.source === 'mobile_direct'
          ? 'Mobile direct'
          : 'Standard',
      amount:
        r.ca_dernier == null
          ? '—'
          : r.ca_dernier.toLocaleString('fr-FR') + ' €',
      checked: !r.reason && !skip.includes(r.id_dirigeant),
      toggle: () => {
        setConfirmation(false);
        setSkip((ids) =>
          ids.includes(r.id_dirigeant)
            ? ids.filter((id) => id !== r.id_dirigeant)
            : [...ids, r.id_dirigeant],
        );
      },
    })),
    exportCsv: () => download(rows, skip),
    actionLabel: actions[action],
    withdrawal: ['withdraw', 'exclude'].includes(action),
  };
}
