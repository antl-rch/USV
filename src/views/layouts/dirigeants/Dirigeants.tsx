import './dirigeants.scss';
import Select from 'react-select';
import { createReactSelectStyles } from '../../../utils/styles/index.ts';
import {
  MdArrowBack,
  MdChevronRight,
  MdArrowUpward,
  MdArrowDownward,
  MdUnfoldMore,
} from 'react-icons/md';
import { useDirigeants, useDirigeantDetail } from '../../../hooks/index.ts';
import { Button, Header, SubNav, BackToTop } from '../../components/index.ts';

const selectStyles = createReactSelectStyles<
  { value: string; label: string },
  false
>();
const departmentStyles = createReactSelectStyles<
  { value: string; label: string },
  true
>(true);
function SortHeader({
  label,
  header,
}: {
  label: string;
  header: ReturnType<typeof useDirigeants>['nameHeader'];
}) {
  const Icon =
    header.direction === 'ascending'
      ? MdArrowUpward
      : header.direction === 'descending'
        ? MdArrowDownward
        : MdUnfoldMore;
  return (
    <th scope="col" aria-sort={header.direction}>
      <button type="button" onClick={header.toggle}>
        {label}
        <Icon aria-hidden="true" />
      </button>
    </th>
  );
}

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
        <Button
          style="gradient"
          onClick={vm.inject}
          disabled={vm.pendingSearch || vm.pendingRange}
        >
          Injecter
        </Button>
        <DirectoryFilters vm={vm} />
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
                  <SortHeader label="Dirigeant" header={vm.nameHeader} />
                  <th>Portable</th>
                  <th>Actionnaire majoritaire</th>
                  <th>Entreprises</th>
                  <SortHeader label="CA cumulé" header={vm.revenueHeader} />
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
                    <td>
                      {row.portable}
                      {row.companyMobile && (
                        <small className="dirigeants__source">Entreprise</small>
                      )}
                    </td>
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
function DetailFields({
  fields,
}: {
  fields: NonNullable<ReturnType<typeof useDirigeantDetail>['data']>['fields'];
}) {
  return (
    <>
      {fields.map(({ label, parts }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {parts.map(({ text, href, external }, index) => (
              <span key={index}>
                {index > 0 && ' · '}
                {href ? (
                  <a
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                  >
                    {text}
                  </a>
                ) : (
                  text
                )}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </>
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
                <DetailFields fields={data.fields} />
                {data.sources.length > 0 && (
                  <div>
                    <dt>Sources</dt>
                    <dd className="dirigeants__sources">
                      {data.sources.map((href, index) => (
                        <a
                          key={href}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Source {index + 1}
                        </a>
                      ))}
                    </dd>
                  </div>
                )}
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
                    <DetailFields fields={e.fields} />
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

export function DirectoryFilters({
  vm,
}: {
  vm: ReturnType<typeof useDirigeants>;
}) {
  return (
    <section className="dirigeants__filters" aria-label="Recherche et filtres">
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
      {vm.filters.map((filter) => (
        <div key={filter.key} className="dirigeants__filter">
          <label htmlFor={'dirigeants-' + filter.key}>{filter.label}</label>
          <Select
            inputId={'dirigeants-' + filter.key}
            options={filter.options}
            value={filter.selected}
            onChange={(option) => filter.change(option?.value ?? '')}
            styles={selectStyles}
            isSearchable={false}
            classNamePrefix="reactSelect"
            menuPlacement="auto"
          />
        </div>
      ))}
      <div className="dirigeants__filter dirigeants__departments">
        <label htmlFor="dirigeants-departements">{vm.departmentLabel}</label>
        <Select
          inputId="dirigeants-departements"
          isMulti
          isSearchable
          isClearable
          closeMenuOnSelect={false}
          blurInputOnSelect={false}
          options={vm.departments}
          value={vm.selectedDepartments}
          onChange={vm.changeDepartments}
          placeholder="Code ou nom du département…"
          noOptionsMessage={() => 'Aucun département trouvé'}
          styles={departmentStyles}
          classNamePrefix="reactSelect"
          menuPlacement="auto"
        />
      </div>
      <Button style="grey" onClick={vm.reset}>
        Réinitialiser
      </Button>
      {vm.revenue === 'custom' && (
        <form
          className="dirigeants__range"
          onSubmit={(event) => {
            event.preventDefault();
            vm.changeRevenue('custom');
          }}
        >
          <label>
            CA minimum (€)
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="2 000 000"
              value={vm.minimum}
              onChange={(e) => vm.setMinimum(e.target.value)}
              required
            />
          </label>
          <label>
            CA maximum (€)
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="5 000 000"
              value={vm.maximum}
              onChange={(e) => vm.setMaximum(e.target.value)}
              required
            />
          </label>
          <Button type="submit" style="gradient" disabled={!vm.validRange}>
            Appliquer
          </Button>
          <small role="status">
            {!vm.validRange
              ? 'Renseignez deux montants positifs ou nuls, du plus petit au plus grand.'
              : vm.pendingRange
                ? 'Cliquez sur Appliquer pour actualiser les résultats.'
                : 'Bornes incluses'}
          </small>
        </form>
      )}
    </section>
  );
}
