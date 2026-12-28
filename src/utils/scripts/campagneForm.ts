import type {
  AgentAffecte,
  BonCommandeInvoiceRecipient,
  Campagne,
  CreateCampagneData,
  Employe,
  ModePaiement,
  LeadBookingWeekday,
  LeadBookingConfig,
} from '../types/index.ts';
import { CAMPAIGN_VARIANTS, normalizeCampaignVariant } from './campaignVariants.ts';

export interface CampagneFormState {
  nom_campagne: string;
  type_campagne: string;
  date_debut: string;
  date_fin: string;
  objectifs: string;
  budget: string;
  code_postal_maison_mere: string;
  code_postal_centre_prospection: string;
  source_prospection: NonNullable<Campagne['source_prospection']>;
  autoriser_mobile: boolean;
  siret: string;
  tva: string;
  email_contact: string;
  email_bon_commande: string;
  email_envoi_commande: string;
  nom_expediteur_envoi_commande: string;
  email_expediteur_envoi_commande: string;
  objet_envoi_commande: string;
  message_envoi_commande: string;
  prospect_order_sender_name: string;
  prospect_order_sender_email: string;
  prospect_order_subject: string;
  prospect_order_message: string;
  adresse: string;
  ville: string;
  telephone: string;
  pays: string;
  footer_text: string;
  taux_commission_facturation: string;
  client_account_unit_price_ht: string;
  modes_paiement: string;
  invoice_company_name: string;
  invoice_siret: string;
  invoice_tva: string;
  invoice_email: string;
  invoice_address: string;
  invoice_postal_code: string;
  invoice_city: string;
  invoice_country: string;
  invoice_phone: string;
  lead_unit_price_ht: string;
  lead_small_company_price_ht: string;
  lead_large_company_price_ht: string;
  lead_prime_value_eur: string;
  lead_booking_open_weekdays: LeadBookingWeekday[];
  lead_booking_allow_manual_time: boolean;
  creantl_booking_notify_external: boolean;
  lead_booking_interval_minutes: 15 | 30 | 60;
  lead_booking_weekly_slots: LeadBookingConfig['weekly_slots'];
}

export interface CampagneSelectOption {
  value: string;
  label: string;
}

export const CAMPAGNE_PAYMENT_OPTIONS: Array<{ value: ModePaiement; label: string }> = [
  { value: 'Prelevement', label: 'Prélèvement automatique' },
  { value: 'Cheque', label: 'Chèque bancaire' },
  { value: 'Virement', label: 'Virement bancaire' },
  { value: 'CB', label: 'Carte bancaire (par téléphone)' },
];

export const LEAD_BOOKING_WEEKDAY_OPTIONS: Array<{ value: LeadBookingWeekday; label: string }> = [
  { value: 1, label: 'Lundi' },
  { value: 2, label: 'Mardi' },
  { value: 3, label: 'Mercredi' },
  { value: 4, label: 'Jeudi' },
  { value: 5, label: 'Vendredi' },
  { value: 6, label: 'Samedi' },
  { value: 7, label: 'Dimanche' },
];

export const DEFAULT_LEAD_BOOKING_OPEN_WEEKDAYS = LEAD_BOOKING_WEEKDAY_OPTIONS.map(({ value }) => value);

export const INITIAL_CAMPAGNE_FORM: CampagneFormState = {
  nom_campagne: '',
  type_campagne: CAMPAIGN_VARIANTS.vente,
  date_debut: '',
  date_fin: '',
  objectifs: '',
  budget: '',
  code_postal_maison_mere: '',
  code_postal_centre_prospection: '',
  source_prospection: 'prospect',
  autoriser_mobile: false,
  siret: '',
  tva: '',
  email_contact: '',
  email_bon_commande: '',
  email_envoi_commande: '',
  nom_expediteur_envoi_commande: '',
  email_expediteur_envoi_commande: '',
  objet_envoi_commande: '',
  message_envoi_commande: '',
  prospect_order_sender_name: '',
  prospect_order_sender_email: '',
  prospect_order_subject: 'BON DE COMMANDE',
  prospect_order_message: '',
  adresse: '',
  ville: '',
  telephone: '',
  pays: 'France',
  footer_text: '',
  taux_commission_facturation: '',
  client_account_unit_price_ht: '',
  modes_paiement: 'Prelevement,Cheque,Virement',
  invoice_company_name: '',
  invoice_siret: '',
  invoice_tva: '',
  invoice_email: '',
  invoice_address: '',
  invoice_postal_code: '',
  invoice_city: '',
  invoice_country: 'France',
  invoice_phone: '',
  lead_unit_price_ht: '75',
  lead_small_company_price_ht: '75',
  lead_large_company_price_ht: '150',
  lead_prime_value_eur: '150',
  lead_booking_open_weekdays: DEFAULT_LEAD_BOOKING_OPEN_WEEKDAYS,
  lead_booking_allow_manual_time: false,
  creantl_booking_notify_external: false,
  lead_booking_interval_minutes: 60,
  lead_booking_weekly_slots: null,
};

export const MMA_LEAD_PRICING_CAMPAIGN_ID = 10;

const formatPrice = (value: number | null | undefined, fallback: number): string => (
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? String(value) : String(fallback)
);

export function buildInvoiceRecipientForm(
  recipient?: BonCommandeInvoiceRecipient | null,
): Pick<
  CampagneFormState,
  | 'invoice_company_name'
  | 'invoice_siret'
  | 'invoice_tva'
  | 'invoice_email'
  | 'invoice_address'
  | 'invoice_postal_code'
  | 'invoice_city'
  | 'invoice_country'
  | 'invoice_phone'
> {
  return {
    invoice_company_name: recipient?.company_name || '',
    invoice_siret: recipient?.siret || '',
    invoice_tva: recipient?.tva || '',
    invoice_email: recipient?.email || '',
    invoice_address: recipient?.address || '',
    invoice_postal_code: recipient?.postal_code || '',
    invoice_city: recipient?.city || '',
    invoice_country: recipient?.country || 'France',
    invoice_phone: recipient?.phone || '',
  };
}

export function buildCampagneFormState(campagne: Campagne): CampagneFormState {
  const leadBilling = campagne.bon_commande_config?.lead_billing;
  const prime = campagne.bon_commande_config?.prime;
  const prospectOrderEmail = campagne.bon_commande_config?.prospect_order_email;
  return {
    nom_campagne: campagne.nom_campagne,
    type_campagne: normalizeCampaignVariant(campagne.type_campagne),
    date_debut: campagne.date_debut,
    date_fin: campagne.date_fin || '',
    objectifs: campagne.objectifs || '',
    budget: campagne.budget != null ? String(campagne.budget) : '',
    code_postal_maison_mere: campagne.code_postal_maison_mere || '',
    code_postal_centre_prospection: campagne.code_postal_centre_prospection || '',
    source_prospection: campagne.source_prospection ?? 'prospect',
    autoriser_mobile: campagne.autoriser_mobile,
    siret: campagne.siret || '',
    tva: campagne.tva || '',
    email_contact: campagne.email_contact || '',
    email_bon_commande: campagne.email_bon_commande || '',
    email_envoi_commande: campagne.email_envoi_commande || '',
    nom_expediteur_envoi_commande: campagne.nom_expediteur_envoi_commande || '',
    email_expediteur_envoi_commande: campagne.email_expediteur_envoi_commande || '',
    objet_envoi_commande: campagne.objet_envoi_commande || '',
    message_envoi_commande: campagne.message_envoi_commande || '',
    prospect_order_sender_name: prospectOrderEmail?.sender_name || '',
    prospect_order_sender_email: prospectOrderEmail?.sender_email || '',
    prospect_order_subject: prospectOrderEmail?.subject || 'BON DE COMMANDE',
    prospect_order_message: prospectOrderEmail?.message || '',
    adresse: campagne.adresse || '',
    ville: campagne.ville || '',
    telephone: campagne.telephone || '',
    pays: campagne.pays || 'France',
    footer_text: campagne.footer_text || '',
    client_account_unit_price_ht: String(campagne.bon_commande_config?.client_account_billing?.unit_price_ht ?? ''),
    taux_commission_facturation: campagne.taux_commission_facturation != null
      ? String(campagne.taux_commission_facturation)
      : '',
    modes_paiement: Array.isArray(campagne.modes_paiement)
      ? campagne.modes_paiement.join(',')
      : INITIAL_CAMPAGNE_FORM.modes_paiement,
    ...buildInvoiceRecipientForm(campagne.bon_commande_config?.invoice_recipient),
    lead_unit_price_ht: formatPrice(leadBilling?.unit_price_ht, 75),
    lead_small_company_price_ht: formatPrice(leadBilling?.small_company_price_ht, 75),
    lead_large_company_price_ht: formatPrice(leadBilling?.large_company_price_ht, 150),
    lead_prime_value_eur: formatPrice(prime?.lead_value_eur, 150),
    creantl_booking_notify_external: campagne.bon_commande_config?.creantl_booking?.notify_external ?? false,
    lead_booking_allow_manual_time: campagne.bon_commande_config?.lead_booking?.allow_manual_time ?? false,
    lead_booking_interval_minutes: campagne.bon_commande_config?.lead_booking?.interval_minutes ?? 60,
    lead_booking_weekly_slots: campagne.bon_commande_config?.lead_booking?.weekly_slots ?? null,
    lead_booking_open_weekdays: campagne.bon_commande_config?.lead_booking?.open_weekdays?.length
      ? campagne.bon_commande_config.lead_booking.open_weekdays
      : DEFAULT_LEAD_BOOKING_OPEN_WEEKDAYS,
  };
}

export function buildInvoiceRecipientPayload(
  form: CampagneFormState,
): BonCommandeInvoiceRecipient | null {
  const payload: BonCommandeInvoiceRecipient = {
    company_name: form.invoice_company_name || null,
    siret: form.invoice_siret || null,
    tva: form.invoice_tva || null,
    email: form.invoice_email || null,
    address: form.invoice_address || null,
    postal_code: form.invoice_postal_code || null,
    city: form.invoice_city || null,
    country: form.invoice_country || null,
    phone: form.invoice_phone || null,
  };
  const meaningfulValues = [
    payload.company_name,
    payload.siret,
    payload.tva,
    payload.email,
    payload.address,
    payload.postal_code,
    payload.city,
    payload.phone,
  ];
  const hasValue = meaningfulValues.some(
    (value) => typeof value === 'string' && value.trim().length > 0,
  );
  return hasValue ? payload : null;
}

function buildProspectOrderEmailPayload(
  form: CampagneFormState,
): NonNullable<Campagne['bon_commande_config']>['prospect_order_email'] {
  const payload = {
    sender_name: form.prospect_order_sender_name.trim() || null,
    sender_email: form.prospect_order_sender_email.trim() || null,
    subject: form.prospect_order_subject.trim() || null,
    message: form.prospect_order_message.trim() || null,
  };
  const hasCustomValue = Boolean(
    payload.sender_name || payload.sender_email || payload.message || payload.subject !== 'BON DE COMMANDE',
  );
  return hasCustomValue ? payload : null;
}

const parsePositivePrice = (value: string): number | null => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export function validateCampagneForm(form: CampagneFormState, campagneId: number | null = null): string | null {
  if (!form.nom_campagne.trim()) return 'Le nom de la campagne est requis';
  if (!form.date_debut) return 'La date de début est requise';
  if (form.code_postal_centre_prospection && !/^\d{5}$/.test(form.code_postal_centre_prospection.trim())) {
    return 'Le code postal du centre de prospection doit contenir 5 chiffres';
  }
  const accountPrice = form.client_account_unit_price_ht.trim().replace(',', '.');
  if (normalizeCampaignVariant(form.type_campagne) === CAMPAIGN_VARIANTS.client_account && accountPrice
    && (!/^\d+(?:\.\d{1,2})?$/.test(accountPrice) || !Number.isFinite(Number(accountPrice)) || Number(accountPrice) <= 0)) {
    return 'Le tarif HT par compte client doit être positif, avec deux décimales au maximum';
  }
  if (normalizeCampaignVariant(form.type_campagne) === CAMPAIGN_VARIANTS.lead_b2b) {
    if (!parsePositivePrice(form.lead_prime_value_eur)) return 'La valeur de prime par lead doit être supérieure à 0';
    if (form.lead_booking_weekly_slots == null && form.lead_booking_open_weekdays.length === 0) return 'Sélectionnez au moins un jour ouvert pour les rendez-vous client';
    if (campagneId === MMA_LEAD_PRICING_CAMPAIGN_ID) {
      if (!parsePositivePrice(form.lead_small_company_price_ht)) return 'Le tarif des entreprises de 5 salariés ou moins doit être supérieur à 0';
      if (!parsePositivePrice(form.lead_large_company_price_ht)) return 'Le tarif des entreprises de plus de 5 salariés doit être supérieur à 0';
    } else if (!parsePositivePrice(form.lead_unit_price_ht)) {
      return 'Le tarif par lead doit être supérieur à 0';
    }
  }
  return null;
}

export function buildCampagnePayload(form: CampagneFormState, campagneId: number | null = null): CreateCampagneData {
  const modesPaiement = form.modes_paiement
    .split(',')
    .map((mode) => mode.trim())
    .filter((mode): mode is ModePaiement => (
      mode === 'CB' || mode === 'Prelevement' || mode === 'Cheque' || mode === 'Virement'
    ));
  const parsedCommissionRate = Number.parseFloat(form.taux_commission_facturation);
  const commissionRate = Number.isNaN(parsedCommissionRate) || parsedCommissionRate <= 0
    ? null
    : parsedCommissionRate;
  const isLeadCampaign = normalizeCampaignVariant(form.type_campagne) === CAMPAIGN_VARIANTS.lead_b2b;
  const leadBilling = isLeadCampaign
    ? campagneId === MMA_LEAD_PRICING_CAMPAIGN_ID
      ? {
          small_company_price_ht: parsePositivePrice(form.lead_small_company_price_ht),
          large_company_price_ht: parsePositivePrice(form.lead_large_company_price_ht),
        }
      : { unit_price_ht: parsePositivePrice(form.lead_unit_price_ht) }
    : null;

  return {
    nom_campagne: form.nom_campagne.trim(),
    type_campagne: normalizeCampaignVariant(form.type_campagne),
    date_debut: form.date_debut,
    date_fin: form.date_fin || undefined,
    objectifs: form.objectifs || undefined,
    budget: form.budget ? Number(form.budget) : undefined,
    code_postal_maison_mere: form.code_postal_maison_mere || undefined,
    code_postal_centre_prospection: form.code_postal_centre_prospection.trim() || null,
    source_prospection: form.source_prospection,
    autoriser_mobile: form.autoriser_mobile,
    siret: form.siret || undefined,
    tva: form.tva || undefined,
    email_contact: form.email_contact || undefined,
    email_bon_commande: form.email_bon_commande || undefined,
    email_envoi_commande: form.email_envoi_commande || undefined,
    nom_expediteur_envoi_commande: form.nom_expediteur_envoi_commande || undefined,
    email_expediteur_envoi_commande: form.email_expediteur_envoi_commande || undefined,
    objet_envoi_commande: form.objet_envoi_commande || undefined,
    message_envoi_commande: form.message_envoi_commande || undefined,
    adresse: form.adresse || undefined,
    ville: form.ville || undefined,
    telephone: form.telephone || undefined,
    pays: form.pays || undefined,
    footer_text: form.footer_text || undefined,
    taux_commission_facturation: commissionRate,
    modes_paiement: modesPaiement,
    bon_commande_config: {
      ...(campagneId === 15 ? { creantl_booking: { notify_external: form.creantl_booking_notify_external } } : {}),
      invoice_recipient: buildInvoiceRecipientPayload(form),
      lead_billing: leadBilling,
      ...(normalizeCampaignVariant(form.type_campagne) === CAMPAIGN_VARIANTS.client_account ? {
        client_account_billing: { unit_price_ht: parsePositivePrice(form.client_account_unit_price_ht.replace(',', '.')) },
      } : {}),
      prime: isLeadCampaign ? { lead_value_eur: parsePositivePrice(form.lead_prime_value_eur) } : null,
      lead_booking: isLeadCampaign ? {
        open_weekdays: form.lead_booking_open_weekdays,
        allow_manual_time: form.lead_booking_allow_manual_time,
        interval_minutes: form.lead_booking_interval_minutes,
        weekly_slots: form.lead_booking_weekly_slots,
      } : null,
      prospect_order_email: buildProspectOrderEmailPayload(form),
    },
  };
}

export function validateCampagneLogoFile(file: Pick<File, 'size' | 'type'>): string | null {
  if (file.size > 2 * 1024 * 1024) return 'Le fichier dépasse 2 Mo';
  if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
    return 'Format non autorisé. PNG, JPG, WEBP uniquement.';
  }
  return null;
}

export function getAvailableCampaignEmployes(
  employes: Employe[],
  agents: AgentAffecte[],
  campagneId: number | null = null,
): Employe[] {
  const assignedIds = new Set(agents.map((agent) => agent.id_employe));
  return employes.filter((employe) => {
    const isAssignedHere = (employe.campagnesAssignees ?? []).some(
      (assignment) => assignment.date_fin_affectation === null && assignment.id_campagne === campagneId,
    );
    return employe.actif && !isAssignedHere && !assignedIds.has(employe.id_employe);
  });
}

export function getTransferableCampaigns(
  campagnes: Campagne[],
  currentCampagneId: number | null,
): Campagne[] {
  return campagnes.filter((campagne) => (
    campagne.id_campagne !== currentCampagneId && campagne.statut !== 'terminee'
  ));
}

export function getCampaignAgentName(agent: AgentAffecte): string {
  return `${agent.agent?.prenom ?? ''} ${agent.agent?.nom ?? ''}`.trim();
}

export function sortCampaignAgents(agents: AgentAffecte[]): AgentAffecte[] {
  return [...agents].sort((first, second) => (
    getCampaignAgentName(first).toLowerCase().localeCompare(
      getCampaignAgentName(second).toLowerCase(),
      'fr',
    )
  ));
}

export function buildCampaignEmployeOptions(employes: Employe[], campagnes: Campagne[] = []): CampagneSelectOption[] {
  return employes.map((employe) => {
    const assignment = employe.campagnesAssignees?.find((item) => item.date_fin_affectation === null);
    const campaignName = assignment?.campagne?.nom_campagne
      ?? campagnes.find((campaign) => campaign.id_campagne === assignment?.id_campagne)?.nom_campagne;
    const name = `${employe.prenom} ${employe.nom}`.trim();
    return {
      value: String(employe.id_employe),
      label: assignment ? `${name} — ${campaignName ?? `Campagne #${assignment.id_campagne}`}` : name,
    };
  });
}

export function buildTransferCampaignOptions(campagnes: Campagne[]): CampagneSelectOption[] {
  return campagnes.map((campagne) => ({
    value: String(campagne.id_campagne),
    label: `${campagne.nom_campagne} (${campagne.statut})`,
  }));
}
