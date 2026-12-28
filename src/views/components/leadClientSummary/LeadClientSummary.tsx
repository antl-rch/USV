import { useState, type FormEvent, type ReactElement } from 'react';
import { IoBusiness, IoCheckmark, IoClose, IoInformationCircle, IoPencil, IoPerson } from 'react-icons/io5';
import type { AddressEditorViewModel, LeadClient } from '../../../utils/types/index.ts';
import { AddressEditor } from '../addressEditor/index.ts';
import { useLeadContactEditor, type useLeadScheduleEditor } from '../../../hooks/index.ts';
import {
  getLeadContactOriginLabel,
  formatLeadAgentLabel,
  formatLeadDateTime,
  formatLeadProspectAddress,
  formatLeadProspectLabel,
  resolveLeadContactEmail,
  resolveLeadContactName,
  resolveLeadContactPhone,
  resolveLeadContactRole,
} from '../../../utils/scripts/index.ts';

interface LeadClientSummaryProps {
  scheduleEditor: ReturnType<typeof useLeadScheduleEditor>;
  addressEditor: AddressEditorViewModel;
  lead: LeadClient;
  notesUpdateLoading: boolean;
  onUpdateNotes: (notes: string) => Promise<boolean>;
  showEmployeeCountQualification: boolean;
  contactUpdateLoading: boolean;
  onUpdateContact: (nom: string, prenom: string) => Promise<boolean>;
}

export function LeadClientSummary({ scheduleEditor, lead, addressEditor, notesUpdateLoading, onUpdateNotes, showEmployeeCountQualification, contactUpdateLoading, onUpdateContact }: LeadClientSummaryProps): ReactElement {
  const contactEditor = useLeadContactEditor(lead, onUpdateContact);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState(lead.notes ?? '');

  const submitNotes = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const hasUpdated = await onUpdateNotes(notesDraft);
    if (hasUpdated) {
      setIsEditingNotes(false);
    }
  };

  const cancelNotesEdition = (): void => {
    setNotesDraft(lead.notes ?? '');
    setIsEditingNotes(false);
  };

  const startNotesEdition = (): void => {
    setNotesDraft(lead.notes ?? '');
    setIsEditingNotes(true);
  };

  return (
    <>
      <section className="details-section card-style">
        <h3 className="section-title"><IoBusiness /> {lead.id_dirigeant ? 'Rendez-vous avec le dirigeant' : 'Client & contact'}</h3>
        {lead.bookingAntl && <p>Lié au rendez-vous #{lead.bookingAntl.id_booking} de l’agenda ANTL. Le déplacement du rendez-vous synchronise également l’agenda ANTL.</p>}
        <div className="details-grid">
          {!lead.id_dirigeant && <div className="grid-item full-width"><span className="grid-label">Client</span><span className="grid-value grid-value--bold">{formatLeadProspectLabel(lead)}</span></div>}
          <div className="grid-item">
            <div className="leadClientDetails__notes-label"><span className="grid-label">Interlocuteur</span><button type="button" className="leadClientDetails__notes-edit" onClick={contactEditor.start} disabled={contactUpdateLoading} aria-label="Modifier l’interlocuteur"><IoPencil /></button></div>
            {contactEditor.editing ? <form className="leadClientDetails__notes-form" onSubmit={(event) => { void contactEditor.submit(event); }}>
              <label>Nom<input value={contactEditor.nom} onChange={(event) => contactEditor.setNom(event.target.value)} required maxLength={100} disabled={contactUpdateLoading} /></label>
              <label>Prénom<input value={contactEditor.prenom} onChange={(event) => contactEditor.setPrenom(event.target.value)} required maxLength={100} disabled={contactUpdateLoading} /></label>
              <div className="leadClientDetails__notes-actions"><button type="button" onClick={contactEditor.cancel} disabled={contactUpdateLoading}><IoClose /> Annuler</button><button type="submit" disabled={contactUpdateLoading}><IoCheckmark /> Enregistrer</button></div>
            </form> : <span className="grid-value leadClientDetails__contact"><IoPerson />{resolveLeadContactName(lead)}</span>}
          </div>
          <div className="grid-item"><span className="grid-label">Fonction</span><span className="grid-value">{resolveLeadContactRole(lead)}</span></div>
          <div className="grid-item"><span className="grid-label">{lead.source_telephone === 'standard' ? 'Standard de contact' : 'Téléphone'}</span><span className="grid-value">{resolveLeadContactPhone(lead)}</span></div>
          <div className="grid-item"><span className="grid-label">Email</span><span className="grid-value">{resolveLeadContactEmail(lead)}</span></div>
          {!lead.id_dirigeant && <div className="grid-item full-width"><AddressEditor title="Adresse du prospect" lines={[formatLeadProspectAddress(lead)]} viewModel={addressEditor} notice="Cette adresse est celle de la fiche prospect, partagée avec ses autres rendez-vous client. Les adresses des commandes existantes ne sont pas modifiées." /></div>}
        </div>
      </section>
      <section className="details-section card-style">
        <h3 className="section-title"><IoInformationCircle /> Informations du rendez-vous</h3>
        {lead.bookingAntl && <p>Lié au rendez-vous #{lead.bookingAntl.id_booking} de l’agenda ANTL. Le déplacement du rendez-vous synchronise également l’agenda ANTL.</p>}
        <div className="details-grid">
          <div className="grid-item"><span className="grid-label">Date de prise</span><span className="grid-value">{formatLeadDateTime(lead.created_at)}</span></div>
          <div className="grid-item">
            <div className="leadClientDetails__notes-label"><span className="grid-label">Rendez-vous client</span><button type="button" className="leadClientDetails__notes-edit" onClick={scheduleEditor.start} disabled={scheduleEditor.saving} aria-label="Modifier la date et l’heure du rendez-vous"><IoPencil /></button></div>
            {scheduleEditor.editing ? <form className="leadClientDetails__notes-form" onSubmit={(event) => { void scheduleEditor.submit(event); }}>
              <label>Date du rendez-vous<input type="date" value={scheduleEditor.date} onChange={(event) => scheduleEditor.setDate(event.target.value)} required disabled={scheduleEditor.saving} /></label>
              <label>Heure du rendez-vous<input type="time" value={scheduleEditor.time} onChange={(event) => scheduleEditor.setTime(event.target.value)} required disabled={scheduleEditor.saving} /></label>
              <p>Dérogation de supervision : choisissez librement la date et l’heure convenues avec le client.</p>
              <div className="leadClientDetails__notes-actions"><button type="button" onClick={scheduleEditor.cancel} disabled={scheduleEditor.saving}><IoClose /> Annuler</button><button type="submit" disabled={scheduleEditor.saving}><IoCheckmark /> {scheduleEditor.saving ? 'Enregistrement…' : 'Enregistrer'}</button></div>
            </form> : <span className="grid-value">{formatLeadDateTime(lead.date_rdv, lead.heure_rdv)}</span>}
          </div>
          <div className="grid-item"><span className="grid-label">Commercial</span><span className="grid-value">{formatLeadAgentLabel(lead)}</span></div>
          <div className="grid-item"><span className="grid-label">Campagne</span><span className="grid-value">{lead.campagne?.nom_campagne ?? '—'}</span></div>
          {showEmployeeCountQualification && <div className="grid-item"><span className="grid-label">Entreprise + de 5 salariés</span><span className="grid-value">{lead.entreprise_plus_de_cinq_salaries ? 'Oui' : 'Non'}</span></div>}
          {(lead.origine_contact || lead.origine_contact_detail) && <div className="grid-item full-width"><span className="grid-label">Comment le prospect a connu antl ?</span><span className="grid-value">{getLeadContactOriginLabel(lead.origine_contact)}{lead.origine_contact_detail && ` · ${lead.origine_contact_detail}`}</span></div>}
          <div className="grid-item full-width"><span className="grid-label">Motif</span><span className="grid-value">{lead.motif ?? '—'}</span></div>
          <div className="grid-item full-width">
            <div className="leadClientDetails__notes-label"><span className="grid-label">Notes du rendez-vous</span><button type="button" className="leadClientDetails__notes-edit" onClick={startNotesEdition} title="Modifier les notes" aria-label="Modifier les notes du rendez-vous"><IoPencil /></button></div>
            {lead.id_dirigeant && lead.commentaire_dirigeant && <p className="notes-text" style={{ whiteSpace: 'pre-line' }}>{lead.commentaire_dirigeant}</p>}
            {isEditingNotes ? (
              <form className="leadClientDetails__notes-form" onSubmit={(event) => { void submitNotes(event); }}>
                <textarea value={notesDraft} onChange={(event) => setNotesDraft(event.target.value)} maxLength={10000} autoFocus disabled={notesUpdateLoading} aria-label="Notes du rendez-vous" />
                <div className="leadClientDetails__notes-actions"><button type="button" onClick={cancelNotesEdition} disabled={notesUpdateLoading}><IoClose /> Annuler</button><button type="submit" disabled={notesUpdateLoading}><IoCheckmark /> {notesUpdateLoading ? 'Enregistrement…' : 'Enregistrer'}</button></div>
              </form>
            ) : (
              <p className="notes-text">{lead.notes || 'Aucune note renseignée.'}</p>
            )}
          </div>
          {lead.derniere_note_closing && <div className="grid-item full-width"><span className="grid-label">Dernière note de closing (campagne)</span><p className="notes-text">{lead.derniere_note_closing}</p></div>}
        </div>
      </section>
    </>
  );
}
