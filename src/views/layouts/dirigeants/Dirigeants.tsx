import './dirigeants.scss';
import { MdArrowBack, MdChevronRight } from 'react-icons/md';
import { useDirigeants, useDirigeantDetail } from '../../../hooks/index.ts';
import { Button, Header, SubNav, BackToTop } from '../../components/index.ts';

export function Directory() {
  const vm = useDirigeants();
  return (
    <div className="dirigeants">
      <Header />
      <SubNav />
      <main>
        <Button style="back" onClick={vm.back}>
          <MdArrowBack /> Retour aux prospects
        </Button>
        <h1>
          Dirigeants <small aria-live="polite">{vm.total}</small>
        </h1>
        <section
          className="dirigeants__filters"
          aria-label="Recherche et filtres"
        >
          <label>
            Recherche globale
            <input
              type="search"
              maxLength={120}
              placeholder="Nom, entreprise, SIREN, ville…"
              value={vm.search}
              onChange={(event) => vm.setSearch(event.target.value)}
            />
            <small>À partir de 3 caractères</small>
          </label>
          <label>
            Actionnaire majoritaire
            <select
              value={vm.params.get('majorite') || ''}
              onChange={(e) => vm.update('majorite', e.target.value)}
            >
              <option value="">Tous les profils</option>
              {Object.entries(vm.majorites).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Entreprises
            <select
              value={vm.params.get('groupe') || ''}
              onChange={(e) => vm.update('groupe', e.target.value)}
            >
              <option value="">Toutes</option>
              <option value="multiple">Plusieurs entreprises</option>
              <option value="holding">Avec holding</option>
              <option value="cible">CA de 5 à 20 M€</option>
            </select>
          </label>
          <label>
            Coordonnées
            <select
              value={vm.params.get('contact') || ''}
              onChange={(e) => vm.update('contact', e.target.value)}
            >
              <option value="">Toutes</option>
              <option value="telephone">Avec téléphone</option>
              <option value="email">Avec e-mail</option>
            </select>
          </label>
          <Button style="grey" onClick={vm.reset}>
            Réinitialiser
          </Button>
        </section>
        {vm.error ? (
          <p role="alert">{vm.error}</p>
        ) : !vm.rows ? (
          <p role="status">Chargement…</p>
        ) : !vm.rows.length ? (
          <p role="status">
            Aucun dirigeant trouvé. Essayez de modifier vos filtres.
          </p>
        ) : (
          <div id="dirigeants-table">
            <table aria-label="Dirigeants">
              <thead>
                <tr>
                  <th>Dirigeant</th>
                  <th>Résidence</th>
                  <th>Actionnaire majoritaire</th>
                  <th>Entreprises</th>
                  <th>CA cumulé</th>
                  <th>Contact</th>
                  <th aria-label="Détail" />
                </tr>
              </thead>
              <tbody>
                {vm.rows.map((row) => (
                  <tr key={row.id} onClick={() => vm.open(row.id)}>
                    <td>
                      <button type="button">{row.name}</button>
                    </td>
                    <td>{row.city || '—'}</td>
                    <td>{row.majority}</td>
                    <td>{row.count}</td>
                    <td>{row.revenue}</td>
                    <td>{row.phone || row.email || '—'}</td>
                    <td>
                      <MdChevronRight />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {vm.rows && vm.pages > 1 && (
          <nav aria-label="Pagination">
            <Button
              style="grey"
              disabled={vm.page <= 1}
              onClick={() => vm.changePage(vm.page - 1)}
            >
              Précédent
            </Button>
            Page {vm.page} sur {vm.pages}
            <Button
              style="grey"
              disabled={vm.page >= vm.pages}
              onClick={() => vm.changePage(vm.page + 1)}
            >
              Suivant
            </Button>
          </nav>
        )}
      </main>
      <BackToTop />
    </div>
  );
}
export function Detail() {
  const { data, error, back } = useDirigeantDetail();
  return (
    <div className="dirigeants">
      <Header />
      <SubNav />
      <main>
        <Button style="back" onClick={back}>
          <MdArrowBack /> Retour aux dirigeants
        </Button>
        {error ? (
          <p role="alert">{error}</p>
        ) : !data ? (
          <p role="status">Chargement…</p>
        ) : (
          <div className="dirigeants__split">
            <aside>
              <h1>{data.name}</h1>
              <dl>
                {data.fields.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
            <section>
              <h2>
                Entreprises rattachées <small>{data.companies.length}</small>
              </h2>
              {!data.companies.length && <p>Aucune entreprise rattachée.</p>}
              {data.companies.map((e) => (
                <article key={e.id}>
                  <h3>
                    {e.name} {e.status && <small>{e.status}</small>}
                  </h3>
                  <p>{e.role}</p>
                  <dl>
                    {e.fields.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </section>
          </div>
        )}
      </main>
      <BackToTop />
    </div>
  );
}
