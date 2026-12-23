import { useEffect, useLayoutEffect, useState } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { getDirigeants, getDirigeant } from '../API/services/index.ts';
import type {
  Dirigeant,
  EntrepriseDirigeant,
  FicheDirigeant,
} from '../utils/types/index.ts';

const directory = '/operations/prospects/dirigeants';
const majorites: Record<string, string> = {
  probable_fort: 'Forte probabilité',
  probable_moyen: 'Probabilité moyenne',
  peu_probable: 'Peu probable',
  a_verifier: 'À vérifier',
};
const euros = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});
const money = (n: number | string | null) =>
  n == null ? '—' : euros.format(Number(n));
const join = (...values: (string | number | null)[]) =>
  values.filter(Boolean).join(' · ');
const date = (s: string | null) =>
  s?.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');
function person(d: Dirigeant) {
  return {
    id: d.id_dirigeant,
    name:
      d.nom_complet ||
      [d.prenom, d.nom].filter(Boolean).join(' ') ||
      'Dirigeant ' + d.id_dirigeant,
    city: [d.code_postal_residence, d.ville_residence]
      .filter(Boolean)
      .join(' '),
    majority: majorites[d.actionnaire_majoritaire_statut ?? ''] || '—',
    count: d.nb_entreprises_total,
    holdings: d.nb_holdings,
    revenue: money(d.ca_cumule_entreprises),
    phone: d.telephone_direct || d.telephone_entreprise_principal,
    email: d.email_pro,
  };
}
type Field = [string, string | number | null | undefined];
function fields(...rows: Field[]) {
  return rows.filter(([, v]) => v != null && v !== '' && v !== '—');
}
function company(e: EntrepriseDirigeant) {
  return {
    id: e.id_lien,
    name: e.raison_sociale || e.siren,
    status:
      e.etat_administratif === 'A'
        ? 'Active'
        : e.etat_administratif === 'C'
          ? 'Cessée'
          : e.etat_administratif,
    role: join(
      e.fonction,
      date(e.date_prise_poste) ?? null,
      e.mandat_actuel === false
        ? 'Ancien mandat'
        : e.mandat_actuel
          ? 'Mandat actuel'
          : null,
    ),
    fields: fields(
      ['SIREN', e.siren],
      ['SIRET du siège', e.siret_siege],
      [
        'Forme juridique',
        join(e.forme_juridique, e.est_holding ? 'Holding' : null),
      ],
      ['Création', date(e.date_creation)],
      [
        'Holding intermédiaire',
        join(e.holding_intermediaire_nom, e.holding_intermediaire_siren) ||
          (e.est_dirigeant_via_holding ? 'Oui' : null),
      ],
      ['Activité', join(e.code_naf, e.libelle_naf)],
      ['Siège', join(e.adresse_siege, e.code_postal_siege, e.ville_siege)],
      ['Téléphone', e.telephone_prospect],
      ['Contact', e.telephone_contact_prospect],
      ['Site web', e.site_web],
      ['LinkedIn', e.linkedin_company_url],
      ['Effectif', join(e.effectif_libelle, e.annee_effectif)],
      ['Capital', money(e.capital_social)],
      ['Chiffre d’affaires', money(e.ca_dernier)],
      ['Clôture', date(e.date_cloture_ca)],
      ['EBE', money(e.ebe_dernier)],
      ['Résultat net', money(e.resultat_net_dernier)],
      ['Masse salariale estimée', money(e.masse_salariale_estimee)],
    ),
  };
}
function profile(d: FicheDirigeant) {
  const p = person(d);
  return {
    ...p,
    fields: fields(
      ['Résidence', p.city],
      ['Naissance', date(d.date_naissance) || d.annee_naissance],
      ['Nationalité', d.nationalite],
      ['Ligne directe', d.telephone_direct],
      ['Standard', d.telephone_entreprise_principal],
      ['E-mail', p.email],
      ['LinkedIn', d.linkedin_url],
      ['Actionnaire majoritaire', p.majority],
      ['Score', d.actionnaire_majoritaire_score],
      ['Entreprises actives', d.nb_entreprises_actives],
      ['Holdings', p.holdings],
      ['CA de 5 à 20 M€', d.nb_entreprises_cibles_5_20m],
      ['CA cumulé', p.revenue],
      ['Masse salariale estimée', money(d.masse_salariale_estimee_cumulee)],
      [
        'Prospection',
        d.statut_prospection === 'a_qualifier'
          ? 'À qualifier'
          : d.statut_prospection,
      ],
      ['Notes', d.notes],
    ),
    companies: d.entreprises.map(company),
  };
}
function useDirectoryData<T>(
  key: string,
  fetcher: (key: string, signal: AbortSignal) => Promise<T>,
) {
  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    void fetcher(key, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setResult({
            key,
            error:
              'Chargement impossible. Vérifiez votre connexion ou réessayez.',
          });
      });
    return () => controller.abort();
  }, [key, fetcher]);
  return result?.key === key ? result : undefined;
}
export function useDirigeants() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') || '');
  const [custom, setCustom] = useState(params.get('ca') === 'custom');
  const [minimum, setMinimum] = useState(params.get('caMin') || '');
  const [maximum, setMaximum] = useState(params.get('caMax') || '');
  const validAmount = (value: string) =>
    /^[0-9]{1,13}([.][0-9]{1,2})?$/.test(value);
  const validRange =
    validAmount(minimum) &&
    validAmount(maximum) &&
    Number(minimum) <= Number(maximum);
  const changeRevenue = (value: string) => {
    setCustom(value === 'custom');
    const next = new URLSearchParams(params);
    for (const key of ['page', 'ca', 'caMin', 'caMax']) next.delete(key);
    if (value === 'custom') {
      if (validRange) {
        next.set('ca', 'custom');
        next.set('caMin', minimum);
        next.set('caMax', maximum);
      }
    } else if (value) next.set('ca', value);
    setParams(next, { replace: true });
  };
  const page = Number(params.get('page') || 1);
  const query = params.toString();
  const result = useDirectoryData(query, getDirigeants);
  const pages = Math.max(1, Math.ceil((result?.data?.total ?? 0) / 30));
  const position = 'dirigeants:' + location.key;
  useLayoutEffect(() => {
    if (!result?.data) return;
    const stored = sessionStorage.getItem(position);
    if (stored) {
      const { top, left } = JSON.parse(stored) as { top: number; left: number };
      window.scrollTo({ top, behavior: 'instant' });
      document.getElementById('dirigeants-table')?.scrollTo({ left });
    }
  }, [position, result]);
  const update = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };
  useEffect(() => {
    const term = search.trim().length >= 3 ? search.trim() : '';
    if (term === (params.get('q') || '')) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params);
      next.delete('page');
      if (term) next.set('q', term);
      else next.delete('q');
      setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [search, params, setParams]);
  return {
    search,
    setSearch,
    params,
    update,
    revenue: custom ? 'custom' : params.get('ca') || '',
    changeRevenue,
    minimum,
    maximum,
    setMinimum,
    setMaximum,
    validRange,
    pendingRange:
      custom &&
      (minimum !== params.get('caMin') || maximum !== params.get('caMax')),
    majorites,
    page,
    pages,
    error: result?.error,
    rows: result?.data?.items.map(person),
    total: result?.data?.total.toLocaleString('fr-FR'),
    reset: () => {
      setSearch('');
      setCustom(false);
      setMinimum('');
      setMaximum('');
      setParams({}, { replace: true });
    },
    back: () => void navigate('/operations/prospects'),
    open: (id: number) => {
      sessionStorage.setItem(
        position,
        JSON.stringify({
          top: window.scrollY,
          left: document.getElementById('dirigeants-table')?.scrollLeft ?? 0,
        }),
      );
      void navigate(directory + '/' + id, { state: { fromDirectory: true } });
    },
    changePage: (n: number) => {
      update('page', String(n));
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
  };
}
export function useDirigeantDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const result = useDirectoryData(id, getDirigeant);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [id]);
  return {
    data: result?.data && profile(result.data),
    error: result?.error,
    back: () => {
      if (location.state?.fromDirectory) void navigate(-1);
      else void navigate(directory);
    },
  };
}
