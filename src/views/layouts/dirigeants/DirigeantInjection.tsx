import Select from 'react-select';
import { MdArrowBack } from 'react-icons/md';
import { useDirigeants, useDirigeantLot } from '../../../hooks/index.ts';
import { Button, Header, SubNav, BackToTop } from '../../components/index.ts';
import { DirectoryFilters } from './Dirigeants.tsx';

export function DirigeantInjection() {
  const directory = useDirigeants();
  const vm = useDirigeantLot(directory);
  return (
    <div className="dirigeants">
      <Header />
      <SubNav />
      <main>
        <Button style="back" onClick={directory.returnToDirectory}>
          <MdArrowBack /> Retour aux dirigeants
        </Button>
        <h1>Injection de dirigeants</h1>
        <section className="dirigeants__filters">
          <div className="dirigeants__filter">
            <label htmlFor="lot-campaign">Campagne</label>
            <Select
              inputId="lot-campaign"
              options={vm.campaigns}
              value={vm.campaign ?? null}
              onChange={(v) => vm.setCampaign(v?.value ?? 0)}
              placeholder="Choisir une campagne"
              noOptionsMessage={() => 'Aucune campagne de dirigeants'}
            />
          </div>
          <div className="dirigeants__filter">
            <label htmlFor="lot-action">Opération</label>
            <Select
              inputId="lot-action"
              options={vm.actions}
              value={vm.actions.find((a) => a.value === vm.action)}
              onChange={(v) => vm.setAction(v?.value ?? 'inject')}
              isSearchable={false}
            />
          </div>
          <label>
            Nom du lot
            <input
              type="text"
              maxLength={160}
              value={vm.name}
              onChange={(e) => vm.setName(e.target.value)}
            />
          </label>
          <label>
            Nombre maximum
            <input
              type="number"
              min={1}
              max={10000}
              value={vm.limit}
              onChange={(e) => vm.setLimit(e.target.value)}
            />
          </label>
          <div className="dirigeants__filter">
            <label htmlFor="lot-order">Ordre de distribution</label>
            <Select
              inputId="lot-order"
              options={vm.orderOptions}
              value={vm.order}
              onChange={(v) => vm.update('tri', v?.value ?? 'ca-desc')}
              isSearchable={false}
            />
          </div>
        </section>
        <h2>Ciblage</h2>
        <DirectoryFilters vm={directory} />
        {directory.error && <p role="alert">{directory.error}</p>}
        <details>
          <summary>Critères complémentaires et ciblages enregistrés</summary>
          <p>
            Les critères individuels de CA, d’effectif, d’activité et
            d’implantation doivent correspondre à la même entreprise active avec
            un mandat en cours.
          </p>
          <div className="dirigeants__filters">
            {vm.extra.map((f) => (
              <label key={f.key}>
                {f.label}
                <input
                  type={f.type}
                  min="0"
                  value={f.value}
                  onChange={(e) => vm.update(f.key, e.target.value)}
                />
              </label>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={vm.params.has('linkedin')}
              onChange={(e) =>
                vm.update('linkedin', e.target.checked ? 'oui' : '')
              }
            />{' '}
            Profil LinkedIn renseigné
          </label>
          <div className="dirigeants__actions">
            {vm.options?.map((o) => (
              <Button key={o.id} style="grey" onClick={o.load}>
                {o.nom}
              </Button>
            ))}
          </div>
        </details>
        {!vm.withdrawal ? (
          <>
            <p>
              Le mobile direct est prioritaire. À défaut, le premier standard
              utilisable est retenu par CA décroissant parmi les entreprises
              éligibles. Les CA inconnus arrivent en dernier.
            </p>
            <label>
              <input
                type="checkbox"
                checked={vm.params.has('partage')}
                onChange={(e) =>
                  vm.update('partage', e.target.checked ? 'oui' : '')
                }
              />{' '}
              Inclure les mobiles directs également utilisés par une entreprise,
              après vérification
            </label>
          </>
        ) : (
          <p>
            Les rappels commerciaux seront annulés. Les rendez-vous clients
            seront conservés. Une exclusion durable bloque les réinjections.
          </p>
        )}
        <div className="dirigeants__actions">
          <Button
            style="grey"
            disabled={!vm.valid || vm.busy}
            onClick={() => void vm.perform('save')}
          >
            Enregistrer le ciblage
          </Button>
          <Button
            style="gradient"
            disabled={!vm.valid || vm.busy}
            onClick={() => void vm.perform('preview')}
          >
            Analyser le lot
          </Button>
        </div>
        {vm.message && <p role="status">{vm.message}</p>}
        {vm.analysed && (
          <>
            <h2>
              {vm.selected} fiches retenues sur {vm.total}
            </h2>
            <div className="dirigeants__actions">
              <label>
                <input
                  type="checkbox"
                  checked={vm.only}
                  onChange={(e) => vm.changeOnly(e.target.checked)}
                />{' '}
                Masquer les exclusions
              </label>
              <Button style="grey" onClick={vm.exportCsv}>
                Exporter CSV
              </Button>
            </div>
            <div id="dirigeants-table">
              <table>
                <thead>
                  <tr>
                    {[
                      'Retenir',
                      'Dirigeant',
                      'Entreprise',
                      'CA individuel',
                      'Téléphone',
                      'Source',
                      'Décision',
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {vm.rows.map((r) => (
                    <tr key={r.id_dirigeant}>
                      <td>
                        <input
                          aria-label={'Retenir ' + r.nom_complet}
                          type="checkbox"
                          disabled={!!r.reason || vm.busy}
                          checked={r.checked}
                          onChange={r.toggle}
                        />
                      </td>
                      <td>{r.nom_complet}</td>
                      <td>{r.raison_sociale}</td>
                      <td>{r.amount}</td>
                      <td>{r.number}</td>
                      <td>{r.sourceLabel}</td>
                      <td>{r.reason || (r.checked ? 'Retenu' : 'Omis')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav>
              <Button
                style="grey"
                disabled={vm.page === 1}
                onClick={() => vm.setPage(vm.page - 1)}
              >
                Précédent
              </Button>
              {vm.page} / {vm.pages}
              <Button
                style="grey"
                disabled={vm.page === vm.pages}
                onClick={() => vm.setPage(vm.page + 1)}
              >
                Suivant
              </Button>
            </nav>
            <label>
              <input
                type="checkbox"
                checked={vm.confirmation}
                onChange={(e) => vm.setConfirmation(e.target.checked)}
              />{' '}
              Je confirme cette sélection pour {vm.campaign?.label}
            </label>
            <Button
              style="gradient"
              disabled={
                !vm.confirmation || !vm.selected || !vm.valid || vm.busy
              }
              onClick={() => void vm.perform('execute')}
            >
              {vm.actionLabel} · {vm.selected} fiches
            </Button>
          </>
        )}
        <details>
          <summary>Historique des lots</summary>
          {vm.history?.map((h) => (
            <div key={h.id} className="dirigeants__actions">
              {h.when} · {h.nom} · {h.label} ·{' '}
              {h.resultat ? h.resultat.count + ' fiches' : 'Analyse'}
              <Button style="grey" onClick={h.load}>
                Reprendre les critères
              </Button>
            </div>
          ))}
        </details>
      </main>
      <BackToTop />
    </div>
  );
}
