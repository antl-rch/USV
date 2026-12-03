import axios from 'axios';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  downloadCampagneFacturXDocumentService,
  getQuoteDraft, listQuoteDrafts, listCampagneInvoicesService, listInvoiceDraftsService, saveInvoiceDraftService, deleteInvoiceDraftService, getQuoteAllocationsService, recordInvoicePaymentService,
  getCampagneFacturationPreviewService,
  getCampagneFacturationPaStatusService,
  issueCampagneFacturationThroughPaService,
  sendCampagneFacturationEmailService,
  testCampagneFacturationThroughPaService,
} from '../API/services/index.ts';
import {
  buildResolvedBillingProfile,
  computeFacturableHt,
  computeFacturableLeadHt,
  computePreviewTotals,
  computeAdjustedInvoiceTotals,
  computeTtcAmount,
  getCampaignBillingSettings,
  getLeadBillingSettings,
  usesEmployeeCountLeadPricing,
} from '../API/models/index.ts';
import type {
  Campagne,
  InvoiceAdjustment, InvoiceDraftRecord, QuoteAllocation, QuoteDraft, QuoteDraftSummary,
  BillingPreview,
  BillingSummaryCard,
  CampaignInvoicePaStatus,
  ClientAccountBillingMode,
  FacturationPeriodPreset,
  InvoiceEmailOption,
  LeadClient,
  Vente,
} from '../utils/types/index.ts';
import {
  CAMPAIGN_VARIANTS,
  invoiceErrorMessage,
  buildInvoiceEmailOptions,
  campaignBillingDisplayName,
  formatBillingCurrency,
  getQuoteInvoiceCandidates,
  formatBillingDate,
  getBillingMonthBounds,
  isValidEmail,
  normalizeCampaignVariant,
  sanitizeBillingFileSegment,
} from '../utils/scripts/index.ts';
import { triggerBlobDownload } from '../utils/services/index.ts';
import { useAlert } from './useAlert.ts';
import { useCampagnes } from './useCampagnes.ts';

const MAX_ACCOUNT_QUANTITY = 5000;
type PaymentTarget = { invoiceId: number; invoiceNumber: string | null; totalTtc: number; paidTtc: number | null; paymentSource: 'local' | 'vosfactures' };


export function useFacturation() {
  const location = useLocation();
  const replacement = useRef((location.state as { replacement?: { campaignId: number; periodStart: string; periodEnd: string; draftId: string } } | null)?.replacement ?? null);
  const replacementStarted = useRef(false);
  const { showConfirm, showError, showNumberConfirm, showSuccess } = useAlert();
  const { campagnes, isLoading, error } = useCampagnes();
  const currentMonthBounds = useMemo(() => getBillingMonthBounds(0), []);
  const previousMonthBounds = useMemo(() => getBillingMonthBounds(-1), []);
  const [invoiceChoice, setInvoiceChoice] = useState<{ scope: string; key: string } | null>(null);
  const [periodDrafts, setPeriodDrafts] = useState<InvoiceDraftRecord[] | null>(null);
  const [draftRevision, setDraftRevision] = useState<{ key: string; revision: number } | null>(null);
  const [invoicePlan, setInvoicePlan] = useState<{ key: string; label: string; plannedDate: string; kind: 'standard' | 'advance' | 'final' }>({ key: '', label: '', plannedDate: '', kind: 'standard' });
  const [draftSaving, setDraftSaving] = useState(false);
  const [periodInvoices, setPeriodInvoices] = useState<CampaignInvoicePaStatus[] | null>(null);
  const [requestedCampagneId, setRequestedCampagneId] = useState<number | null>(replacement.current?.campaignId ?? null);
  const [periodPreset, setPeriodPreset] = useState<FacturationPeriodPreset>(replacement.current ? 'custom' : 'current_month');
  const [customDateStart, setCustomDateStart] = useState(replacement.current?.periodStart ?? currentMonthBounds.start);
  const [customDateEnd, setCustomDateEnd] = useState(replacement.current?.periodEnd ?? currentMonthBounds.end);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [loadedAccountPeriod, setLoadedAccountPeriod] = useState('');
  const [accountCount, setAccountCount] = useState<{ key: string; mode: ClientAccountBillingMode; value: string } | null>(null);
  const [preview, setPreview] = useState<BillingPreview | null>(null);
  const [isGeneratingFacturX, setIsGeneratingFacturX] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [selectedRecipientEmail, setSelectedRecipientEmail] = useState('');
  const [isSendingInvoiceEmail, setIsSendingInvoiceEmail] = useState(false);
  const [paInvoice, setPaInvoice] = useState<CampaignInvoicePaStatus | null>(null);
  const [isLoadingPaInvoice, setIsLoadingPaInvoice] = useState(false);
  const [loadedPaKey, setLoadedPaKey] = useState('');
  const [isIssuingPaInvoice, setIsIssuingPaInvoice] = useState(false);
  const [isTestingPaInvoice, setIsTestingPaInvoice] = useState(false);
  const [testPaInvoice, setTestPaInvoice] = useState<CampaignInvoicePaStatus | null>(null);

  const resolvedPeriod = useMemo(() => {
    if (periodPreset === 'previous_month') return previousMonthBounds;
    if (periodPreset === 'custom') return { start: customDateStart, end: customDateEnd };
    return currentMonthBounds;
  }, [currentMonthBounds, customDateEnd, customDateStart, periodPreset, previousMonthBounds]);

  const [billingSnapshot, setBillingSnapshot] = useState<{ key: string; campagne: Campagne } | null>(null);
  const activeCampagnes = campagnes;
  const liveCampagne = activeCampagnes.find((campagne) => campagne.id_campagne === requestedCampagneId)
    ?? activeCampagnes[0]
    ?? null;
  const invoiceScope = `${liveCampagne?.id_campagne}:${resolvedPeriod.start}:${resolvedPeriod.end}`;
  const invoiceKey = invoiceChoice?.scope === invoiceScope ? invoiceChoice.key : 'legacy';
  const snapshotKey = `${invoiceScope}:${invoiceKey}`;
  const selectedCampagne = billingSnapshot?.key === snapshotKey ? billingSnapshot.campagne : liveCampagne;
  const selectedCampagneId = selectedCampagne?.id_campagne ?? null;
  const selectedVariant = normalizeCampaignVariant(selectedCampagne?.type_campagne);
  const isClientAccountCampaign = selectedVariant === CAMPAIGN_VARIANTS.client_account;
  const isLeadCampaign = selectedVariant === CAMPAIGN_VARIANTS.lead_b2b;
  const configuredAccountPrice = selectedCampagne?.bon_commande_config?.client_account_billing?.unit_price_ht;
  const clientAccountUnitPriceHt = typeof configuredAccountPrice === 'number' && Number.isFinite(configuredAccountPrice) && configuredAccountPrice > 0
    ? configuredAccountPrice : null;
  const usesEmployeeCountPricing = usesEmployeeCountLeadPricing(selectedCampagneId);
  const billingSettings = useMemo(() => getCampaignBillingSettings(selectedCampagne), [selectedCampagne]);
  const leadBillingSettings = useMemo(() => getLeadBillingSettings(selectedCampagne), [selectedCampagne]);
  const resolvedBillingProfile = useMemo(() => buildResolvedBillingProfile(selectedCampagne), [selectedCampagne]);
  const missingRequiredFields = [
    ...(resolvedBillingProfile?.missingRequiredFields ?? []),
    ...(isClientAccountCampaign && clientAccountUnitPriceHt === null ? ['Tarif HT par compte client'] : []),
  ];

  const accountPeriod = `${selectedCampagneId}:${resolvedPeriod.start}:${resolvedPeriod.end}:${invoiceKey}`;
  const activeAccountPeriod = useRef(accountPeriod);
  activeAccountPeriod.current = accountPeriod;
  const createInvoice = (): void => { selectInvoiceKey(crypto.randomUUID()); };
  const setInvoicePlanField = (field: 'label' | 'plannedDate' | 'kind', value: string): void => {
    setInvoicePlan({ key: invoiceKey, label: invoicePlan.key === invoiceKey ? invoicePlan.label : '', plannedDate: invoicePlan.key === invoiceKey ? invoicePlan.plannedDate : '', kind: invoicePlan.key === invoiceKey ? invoicePlan.kind : 'standard', [field]: field === 'kind' ? (value === 'advance' ? 'advance' : value === 'final' ? 'final' : 'standard') : value });
    if (field === 'kind' && value === 'final') setManualDraft({ key: accountPeriod, value: true });
    if (field === 'kind') setTestPaInvoice(null);
  };
  const selectInvoiceKey = (key: string): void => { setInvoiceChoice({ scope: invoiceScope, key }); setPeriodInvoices(null); setPeriodDrafts(null); setTestPaInvoice(null); };
  const loadPeriodInvoices = async (): Promise<void> => {
    if (!selectedCampagneId) return;
    try { const period = { date_debut: resolvedPeriod.start, date_fin: resolvedPeriod.end }; const [invoices, drafts] = await Promise.all([listCampagneInvoicesService(selectedCampagneId, period), listInvoiceDraftsService(selectedCampagneId, period)]); setPeriodInvoices(invoices); setPeriodDrafts(drafts); }
    catch (error) { setPreviewError(error instanceof Error ? error.message : "Impossible de charger les factures."); }
  };
  useEffect(() => { setPeriodInvoices(null); setPeriodDrafts(null); }, [invoiceScope]);
  const eligibleAccountRows = useMemo(() => {
    if (!isClientAccountCampaign || loadedAccountPeriod !== accountPeriod || preview?.source !== 'ventes') return [];
    const validatedAt = (vente: Vente) => Date.parse(vente.date_acceptation ?? '') || 0;
    return preview.rows.filter((vente) => vente.statut_vente === 'validee')
      .sort((a, b) => validatedAt(a) - validatedAt(b) || a.id_vente - b.id_vente).slice(0, MAX_ACCOUNT_QUANTITY);
  }, [accountPeriod, isClientAccountCampaign, loadedAccountPeriod, preview]);
  const issuedAccountInvoice = paInvoice?.provider_invoice_id && paInvoice.campaign_id === selectedCampagneId
    && paInvoice.period_start === resolvedPeriod.start && paInvoice.period_end === resolvedPeriod.end && (paInvoice.invoice_key ?? 'legacy') === invoiceKey ? paInvoice : null;
  const committedInvoice = paInvoice?.campaign_id === selectedCampagneId && paInvoice.period_start === resolvedPeriod.start && paInvoice.period_end === resolvedPeriod.end && (paInvoice.invoice_key ?? 'legacy') === invoiceKey
    && (paInvoice.provider_invoice_id || paInvoice.source_claimed) ? paInvoice : null;
  const issuedAccountQuantity = committedInvoice?.account_quantity ?? null;
  const selectedAccountCount = accountCount?.key === accountPeriod ? accountCount : null;
  const accountBillingMode = committedInvoice?.account_mode ?? selectedAccountCount?.mode ?? 'validated';
  const isManualAccountBilling = isClientAccountCampaign && accountBillingMode === 'manual';
  const accountQuantityLimit = isManualAccountBilling ? MAX_ACCOUNT_QUANTITY : eligibleAccountRows.length;
  const accountCountValue = issuedAccountQuantity !== null ? String(issuedAccountQuantity)
    : selectedAccountCount?.value ?? (!isManualAccountBilling && eligibleAccountRows.length ? String(eligibleAccountRows.length) : '');
  const parsedAccountCount = Number(accountCountValue);
  const accountQuantity = isClientAccountCampaign && /^[0-9]+$/.test(accountCountValue)
    && Number.isSafeInteger(parsedAccountCount) && parsedAccountCount >= 1 && parsedAccountCount <= accountQuantityLimit
    ? parsedAccountCount : undefined;
  const accountSelectionLocked = draftSaving || isLoadingPaInvoice || Boolean(committedInvoice) || isIssuingPaInvoice
    || isTestingPaInvoice || isGeneratingFacturX || isSendingInvoiceEmail;
  const setAccountBillingMode = (mode: ClientAccountBillingMode): void => {
    setAccountCount({ key: accountPeriod, mode, value: mode === 'validated' && eligibleAccountRows.length ? String(eligibleAccountRows.length) : '' });
    setTestPaInvoice(null);
  };
  const setAccountCountValue = (value: string): void => {
    setAccountCount({ key: accountPeriod, mode: accountBillingMode, value });
    setTestPaInvoice(null);
  };
  const accountRows = useMemo(() => eligibleAccountRows.slice(0, isManualAccountBilling ? 0 : accountQuantity ?? 0), [eligibleAccountRows, isManualAccountBilling, accountQuantity]);
  const [quoteSummaries, setQuoteSummaries] = useState<QuoteDraftSummary[] | null>(null);
  const [paymentDraft, setPaymentDraft] = useState<{ invoiceId: number; id: string; amount: string; paidDate: string; locked: boolean } | null>(null);
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [quoteAllocations, setQuoteAllocations] = useState<QuoteAllocation[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<QuoteDraft | null>(null);
  const activeQuoteId = useRef<string | null>(null);
  activeQuoteId.current = selectedQuote?.id ?? null;
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const loadQuoteSummaries = async (): Promise<void> => {
    setQuoteLoading(true); setQuoteError(null);
    try { setQuoteSummaries(await listQuoteDrafts()); }
    catch (error) { setQuoteError(error instanceof Error ? error.message : 'Impossible de charger les devis.'); }
    finally { setQuoteLoading(false); }
  };
  const selectQuote = async (id: string): Promise<void> => {
    setSelectedQuote(null); setQuoteAllocations([]); setQuoteError(null);
    if (!id) return;
    setQuoteLoading(true);
    try { if (!selectedCampagneId) throw new Error('Sélectionnez une campagne.'); const [quote, allocations] = await Promise.all([getQuoteDraft(id), getQuoteAllocationsService(selectedCampagneId, id)]); setSelectedQuote(quote); setQuoteAllocations(allocations); }
    catch (error) { setQuoteError(error instanceof Error ? error.message : 'Impossible de charger ce devis.'); }
    finally { setQuoteLoading(false); }
  };
  const refreshQuotePayments = async (): Promise<void> => {
    if (!selectedCampagneId || !selectedQuote) return;
    setQuoteLoading(true); setQuoteError(null);
    try { setQuoteAllocations(await getQuoteAllocationsService(selectedCampagneId, selectedQuote.id, true)); }
    catch (error) { setQuoteError(error instanceof Error ? error.message : 'Impossible de synchroniser les paiements.'); }
    finally { setQuoteLoading(false); }
  };
  const hasPendingInvoicePayment = (invoiceId: number): boolean => { try { return localStorage.getItem(`usv:invoice-payment:${invoiceId}`) !== null; } catch { return false; } };
  const startInvoicePayment = (row: PaymentTarget): void => {
    setPaymentError(null);
    try {
      const stored = localStorage.getItem(`usv:invoice-payment:${row.invoiceId}`);
      if (stored) {
        const saved: unknown = JSON.parse(stored);
        if (typeof saved !== 'object' || saved === null || !('id' in saved) || !('amount' in saved) || !('paidDate' in saved) || typeof saved.id !== 'string' || typeof saved.amount !== 'string' || typeof saved.paidDate !== 'string') throw new Error('La tentative de règlement enregistrée est illisible.');
        setPaymentDraft({ invoiceId: row.invoiceId, id: saved.id, amount: saved.amount, paidDate: saved.paidDate, locked: true });
      } else {
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        setPaymentDraft({ invoiceId: row.invoiceId, id: crypto.randomUUID(), amount: Math.max(0, row.totalTtc - (row.paidTtc ?? 0)).toFixed(2), paidDate: today, locked: false });
      }
    } catch (error) { setPaymentError(error instanceof Error ? error.message : 'Impossible de préparer le règlement.'); }
  };
  const updatePaymentDraft = (field: 'amount' | 'paidDate', value: string): void => {
    setPaymentDraft(current => current && !current.locked ? { ...current, [field]: value } : current);
  };
  const cancelInvoicePayment = (): void => { if (!paymentDraft?.locked) setPaymentDraft(null); };
  const recordInvoicePayment = async (): Promise<void> => {
    if (!paymentDraft || !selectedCampagneId || isRecordingPayment) return;
    const amount = Number(paymentDraft.amount);
    const listed = periodInvoices?.find(item => item.id_campaign_invoice === paymentDraft.invoiceId && item.local_issued);
    const row: PaymentTarget | undefined = quoteAllocations.find(item => item.invoiceId === paymentDraft.invoiceId && item.paymentSource === 'local')
      ?? (listed && listed.id_campaign_invoice !== null ? { invoiceId: listed.id_campaign_invoice, invoiceNumber: listed.invoice_number, totalTtc: listed.total_ttc, paidTtc: listed.local_paid_ttc ?? 0, paymentSource: 'local' } : undefined);
    if (!row || !Number.isFinite(amount) || amount <= 0 || (!paymentDraft.locked && Math.round(amount * 100) > Math.round(row.totalTtc * 100) - Math.round((row.paidTtc ?? 0) * 100)) || Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-7 || !/^\d{4}-\d{2}-\d{2}$/.test(paymentDraft.paidDate)) {
      setPaymentError('Vérifiez le montant et la date du règlement.'); return;
    }
    if (!paymentDraft.locked && !await showConfirm(`Enregistrer un règlement de ${formatBillingCurrency(amount)} reçu le ${formatBillingDate(paymentDraft.paidDate)} pour l’acompte ${row.invoiceNumber || ''} ?`, 'Confirmer le règlement', 'Enregistrer', 'Annuler')) return;
    try {
      localStorage.setItem(`usv:invoice-payment:${paymentDraft.invoiceId}`, JSON.stringify({ id: paymentDraft.id, amount: paymentDraft.amount, paidDate: paymentDraft.paidDate }));
      setPaymentDraft({ ...paymentDraft, locked: true });
      setIsRecordingPayment(true); setPaymentError(null);
      await recordInvoicePaymentService(selectedCampagneId, paymentDraft.invoiceId, { id: paymentDraft.id, amount, paid_date: paymentDraft.paidDate });
      const [updatedQuotes, updatedInvoices] = await Promise.all([
        selectedQuote ? getQuoteAllocationsService(selectedCampagneId, selectedQuote.id) : Promise.resolve(null),
        periodInvoices ? listCampagneInvoicesService(selectedCampagneId, { date_debut: resolvedPeriod.start, date_fin: resolvedPeriod.end }) : Promise.resolve(null),
      ]);
      if (updatedQuotes) setQuoteAllocations(updatedQuotes);
      if (updatedInvoices) setPeriodInvoices(updatedInvoices);
      localStorage.removeItem(`usv:invoice-payment:${paymentDraft.invoiceId}`);
      setPaymentDraft(null);
      await showSuccess('Règlement enregistré.', 'Facturation');
    } catch (error) {
      if (axios.isAxiosError(error) && error.response && error.response.status >= 400 && error.response.status < 500) {
        localStorage.removeItem(`usv:invoice-payment:${paymentDraft.invoiceId}`);
        setPaymentDraft({ ...paymentDraft, locked: false });
      }
      setPaymentError(axios.isAxiosError<{ message?: string }>(error) ? error.response?.data?.message || 'Résultat incertain : réessayez la même opération pour éviter un doublon.' : error instanceof Error ? error.message : 'Impossible d’enregistrer le règlement.');
    } finally { setIsRecordingPayment(false); }
  };
  const quoteCandidates = useMemo(() => selectedQuote ? getQuoteInvoiceCandidates(selectedQuote) : [], [selectedQuote]);
  const [manualDraft, setManualDraft] = useState<{ key: string; value: boolean }>({ key: '', value: false });
  const currentInvoice = paInvoice?.campaign_id === selectedCampagneId && paInvoice.period_start === resolvedPeriod.start && paInvoice.period_end === resolvedPeriod.end && (paInvoice.invoice_key ?? 'legacy') === invoiceKey ? paInvoice : null;
  const manualOnly = committedInvoice?.manual_only ?? (manualDraft.key === accountPeriod ? manualDraft.value : currentInvoice?.manual_only ?? false);
  const setManualOnly = (value: boolean): void => { setManualDraft({ key: accountPeriod, value }); setTestPaInvoice(null); };
  const [adjustmentDraft, setAdjustmentDraft] = useState<{ key: string; rows: InvoiceAdjustment[] }>({ key: '', rows: [] });
  const adjustments = useMemo(() => committedInvoice?.adjustments ?? (adjustmentDraft.key === accountPeriod ? adjustmentDraft.rows : currentInvoice?.adjustments ?? []), [committedInvoice, adjustmentDraft, accountPeriod, currentInvoice]);
  const updateAdjustment = (index: number, patch: Partial<InvoiceAdjustment>): void => {
    setAdjustmentDraft({ key: accountPeriod, rows: adjustments.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row) });
    setTestPaInvoice(null);
  };
  const addAdjustment = (): void => {
    setAdjustmentDraft({ key: accountPeriod, rows: [...adjustments, { label: '', comment: '', direction: 'addition', unit: 'euro', value: 0, vat: 'campaign' }] });
    setTestPaInvoice(null);
  };
  const addQuoteCandidate = (id: string, part: 'remaining' | 'half' = 'remaining'): void => {
    const candidate = quoteCandidates.find(item => item.id === id);
    if (!candidate || adjustmentsLocked || adjustments.length >= 50 || adjustments.some(row => row.quoteSource?.quoteId === candidate.adjustment.quoteSource?.quoteId && row.quoteSource?.lineId === candidate.adjustment.quoteSource?.lineId)) return;
    const allocated = quoteAllocations.filter(row => row.lineId === candidate.id).reduce((sum, row) => sum + row.amountHt, 0);
    const remaining = candidate.fixedTotalHt === undefined ? null : Math.max(0, Math.round((candidate.fixedTotalHt - allocated) * 100) / 100);
    const value = remaining === null ? candidate.adjustment.value : part === 'half' ? Math.min(remaining, Math.round(candidate.fixedTotalHt! * 50) / 100) : remaining;
    if (value <= 0) return;
    setAdjustmentDraft({ key: accountPeriod, rows: [...adjustments, { ...candidate.adjustment, value }] });
    setTestPaInvoice(null);
  };
  const restoreInvoiceDraft = (draft: InvoiceDraftRecord): void => {
    const key = `${selectedCampagneId}:${resolvedPeriod.start}:${resolvedPeriod.end}:${draft.id}`;
    setManualDraft({ key, value: draft.snapshot.manualOnly });
    setAdjustmentDraft({ key, rows: draft.snapshot.adjustments });
    setAccountCount({ key, mode: draft.snapshot.accountMode, value: draft.snapshot.accountCount });
    setDraftRevision({ key: draft.id, revision: draft.revision });
    setInvoicePlan({ key: draft.id, label: draft.snapshot.label ?? '', plannedDate: draft.snapshot.plannedDate ?? '', kind: draft.snapshot.invoiceKind ?? 'standard' });
    selectInvoiceKey(draft.id);
  };
  useEffect(() => {
    const target = replacement.current;
    if (!target || replacementStarted.current || selectedCampagneId !== target.campaignId || resolvedPeriod.start !== target.periodStart || resolvedPeriod.end !== target.periodEnd) return;
    replacementStarted.current = true;
    let active = true;
    let finished = false;
    void listInvoiceDraftsService(target.campaignId, { date_debut: target.periodStart, date_fin: target.periodEnd }).then(drafts => {
      if (!active) return;
      finished = true;
      const draft = drafts.find(item => item.id === target.draftId);
      if (!draft) { setPreviewError('Le brouillon de remplacement est introuvable.'); return; }
      restoreInvoiceDraft(draft);
    }).catch(() => { if (active) { finished = true; setPreviewError('Impossible de charger le brouillon de remplacement.'); } });
    return () => { active = false; if (!finished) replacementStarted.current = false; };
  // Le brouillon ne doit être repris qu’une seule fois, une fois la campagne chargée.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCampagneId, resolvedPeriod.start, resolvedPeriod.end]);
  const saveInvoiceDraft = async (): Promise<void> => {
    if (!selectedCampagneId || invoiceKey === 'legacy' || draftSaving || committedInvoice) return;
    setDraftSaving(true); setPreviewError(null);
    try {
      const saved = await saveInvoiceDraftService(selectedCampagneId, invoiceKey, { date_debut: resolvedPeriod.start, date_fin: resolvedPeriod.end,
        revision: draftRevision?.key === invoiceKey ? draftRevision.revision : 0,
        snapshot: { version: 1, label: invoicePlan.key === invoiceKey ? invoicePlan.label : '', plannedDate: invoicePlan.key === invoiceKey ? invoicePlan.plannedDate : '', invoiceKind, manualOnly, adjustments, accountMode: accountBillingMode, accountCount: accountCountValue } });
      setDraftRevision({ key: invoiceKey, revision: saved.revision });
      await showSuccess('Brouillon enregistré.', 'Facture');
    } catch (error) { setPreviewError(error instanceof Error ? error.message : 'Impossible de sauvegarder le brouillon.'); }
    finally { setDraftSaving(false); }
  };
  const deleteInvoiceDraft = async (draft: InvoiceDraftRecord): Promise<void> => {
    if (!selectedCampagneId || draftSaving) return;
    if (!await showConfirm('Supprimer ce brouillon ? Cette action ne supprime aucune facture émise.', 'Supprimer le brouillon', 'Supprimer', 'Annuler')) return;
    setDraftSaving(true);
    try {
      await deleteInvoiceDraftService(selectedCampagneId, draft.id, draft.revision);
      if (invoiceKey === draft.id) createInvoice();
      await loadPeriodInvoices();
      await showSuccess('Brouillon supprimé.', 'Facture');
    } catch (error) { await showError(await invoiceErrorMessage(error, 'Impossible de supprimer le brouillon.'), 'Suppression impossible'); }
    finally { setDraftSaving(false); }
  };
  const removeAdjustment = (index: number): void => {
    setAdjustmentDraft({ key: accountPeriod, rows: adjustments.filter((_, rowIndex) => rowIndex !== index) });
    setTestPaInvoice(null);
  };
  const computedBaseTotals = computePreviewTotals(preview, billingSettings, selectedCampagne?.taux_commission_facturation ?? null, leadBillingSettings,
    isClientAccountCampaign ? clientAccountUnitPriceHt : undefined, isClientAccountCampaign ? (accountQuantity ?? 0) : undefined);
  const baseTotals = committedInvoice ? { ...computedBaseTotals, totalHt: committedInvoice.base_total_ht ?? computedBaseTotals.totalHt } : manualOnly ? { assietteHt: 0, totalHt: 0, totalTtc: 0 } : computedBaseTotals;
  const invoiceKind = committedInvoice?.invoice_kind ?? (invoicePlan.key === invoiceKey ? invoicePlan.kind : currentInvoice?.invoice_kind ?? 'standard');
  const adjustmentPreview = computeAdjustedInvoiceTotals(baseTotals, adjustments, billingSettings.vatRate);
  const adjustmentsLocked = accountSelectionLocked || draftSaving;
  const quoteCandidateRows = useMemo(() => quoteCandidates.map(candidate => {
    const allocated = quoteAllocations.filter(row => row.lineId === candidate.id).reduce((sum, row) => sum + row.amountHt, 0);
    const remaining = candidate.fixedTotalHt === undefined ? null : Math.max(0, Math.round((candidate.fixedTotalHt - allocated) * 100) / 100);
    const added = adjustments.some(row => row.quoteSource?.quoteId === candidate.adjustment.quoteSource?.quoteId && row.quoteSource?.lineId === candidate.adjustment.quoteSource?.lineId);
    const exhausted = remaining !== null && remaining <= 0;
    return { ...candidate, allocated, remaining, added, exhausted, disabled: adjustmentsLocked || adjustments.length >= 50 || added || exhausted };
  }), [quoteCandidates, quoteAllocations, adjustments, adjustmentsLocked]);
  const canGenerateInvoice = !isGeneratingFacturX && !isSendingInvoiceEmail && !isIssuingPaInvoice && !isTestingPaInvoice && (manualOnly || loadedAccountPeriod === accountPeriod) && (manualOnly || !previewLoading) && !isLoadingPaInvoice && loadedPaKey === accountPeriod && !currentInvoice?.provider_mismatch && !adjustmentPreview.error && Boolean(selectedCampagne) && (manualOnly ? missingRequiredFields.filter(field => field !== 'Tarif HT par compte client').length === 0 : missingRequiredFields.length === 0)
    && (!manualOnly || adjustments.length > 0) && (manualOnly || !isClientAccountCampaign || (!isLoadingPaInvoice && (isManualAccountBilling || !previewLoading) && accountQuantity !== undefined));
  const previewTotals = committedInvoice ? { ...adjustmentPreview.totals, totalHt: committedInvoice.total_ht, totalTtc: committedInvoice.total_ttc } : adjustmentPreview.totals;
  const emailOptions = useMemo<InvoiceEmailOption[]>(
    () => buildInvoiceEmailOptions(selectedCampagne),
    [selectedCampagne],
  );
  const resolvedRecipientEmail = selectedRecipientEmail.trim();
  const canSendInvoiceEmail = canGenerateInvoice && !isSendingInvoiceEmail && isValidEmail(resolvedRecipientEmail);
  const canIssueInvoiceThroughPa = canGenerateInvoice
    && previewTotals.totalHt > 0
    && !isIssuingPaInvoice
    && !issuedAccountInvoice;
  const canTestInvoiceThroughPa = canGenerateInvoice
    && previewTotals.totalHt > 0
    && !isTestingPaInvoice;

  useEffect(() => {
    if (!selectedCampagneId || !resolvedPeriod.start || !resolvedPeriod.end) return;
    let isCancelled = false;
    const loadPreview = async (): Promise<void> => {
      try {
        setPreviewLoading(true);
        setPreviewError(null);
        const response = await getCampagneFacturationPreviewService(selectedCampagneId, { date_debut: resolvedPeriod.start, date_fin: resolvedPeriod.end, invoice_key: invoiceKey });
        if (!isCancelled) {
          setPreview(response);
          setLoadedAccountPeriod(accountPeriod);
          setBillingSnapshot(response.billing_campaign ? { key: accountPeriod, campagne: response.billing_campaign } : null);
        }
      } catch (loadError) {
        if (!isCancelled) {
          setPreview(null);
          setPreviewError(loadError instanceof Error ? loadError.message : 'Impossible de charger l’aperçu de la période');
        }
      } finally {
        if (!isCancelled) setPreviewLoading(false);
      }
    };
    void loadPreview();
    return () => { isCancelled = true; };
  }, [accountPeriod, invoiceKey, resolvedPeriod.end, resolvedPeriod.start, selectedCampagneId]);

  useEffect(() => {
    if (!selectedCampagneId || !resolvedPeriod.start || !resolvedPeriod.end) {
      setPaInvoice(null);
      return;
    }

    let isCancelled = false;
    const loadPaInvoice = async (): Promise<void> => {
      try {
        setIsLoadingPaInvoice(true);
        const invoice = await getCampagneFacturationPaStatusService(selectedCampagneId, {
          date_debut: resolvedPeriod.start,
          date_fin: resolvedPeriod.end,
          invoice_key: invoiceKey,
        });
        if (!isCancelled) { setPaInvoice(invoice); setLoadedPaKey(accountPeriod); }
      } catch (loadError) {
        if (!isCancelled) {
          setPaInvoice(null); setLoadedPaKey('');
          setPreviewError(loadError instanceof Error ? loadError.message : 'Impossible de récupérer le statut de la facture.');
        }
      } finally {
        if (!isCancelled) setIsLoadingPaInvoice(false);
      }
    };

    void loadPaInvoice();
    return () => { isCancelled = true; };
  }, [accountPeriod, invoiceKey, resolvedPeriod.end, resolvedPeriod.start, selectedCampagneId]);

  const refreshGeneratedInvoice = useCallback(async (): Promise<void> => {
    if (!selectedCampagneId) return;
    const period = { date_debut: resolvedPeriod.start, date_fin: resolvedPeriod.end, invoice_key: invoiceKey };
    try {
      const quoteId = selectedQuote?.id;
      const [invoice, updatedPreview, allocations] = await Promise.all([getCampagneFacturationPaStatusService(selectedCampagneId, period), getCampagneFacturationPreviewService(selectedCampagneId, period), quoteId ? getQuoteAllocationsService(selectedCampagneId, quoteId) : Promise.resolve(null)]);
      if (activeAccountPeriod.current !== accountPeriod) return;
      setPaInvoice(invoice);
      if (quoteId && activeQuoteId.current === quoteId && allocations) setQuoteAllocations(allocations);
      setPreview(updatedPreview);
      setLoadedAccountPeriod(accountPeriod);
      setLoadedPaKey(accountPeriod);
      setBillingSnapshot(updatedPreview.billing_campaign ? { key: accountPeriod, campagne: updatedPreview.billing_campaign } : null);
    } catch {
      if (activeAccountPeriod.current === accountPeriod) { setLoadedPaKey(''); setPreviewError('La facture a été générée, mais son statut n’a pas pu être actualisé. Rechargez la page avant de poursuivre.'); }
    }
  }, [accountPeriod, invoiceKey, resolvedPeriod.end, resolvedPeriod.start, selectedCampagneId, selectedQuote?.id]);

  const generateFacturX = useCallback(async (): Promise<void> => {
    if (!selectedCampagne || !canGenerateInvoice) return;
    try {
      setPreviewError(null);
      setIsGeneratingFacturX(true);
      const blob = await downloadCampagneFacturXDocumentService(selectedCampagne.id_campagne, {
        adjustments,
        manual_only: manualOnly,
        invoice_kind: invoiceKind,
        invoice_key: invoiceKey,
        date_debut: resolvedPeriod.start,
        date_fin: resolvedPeriod.end,
        ...(!manualOnly && accountQuantity !== undefined ? { account_quantity: accountQuantity, account_mode: accountBillingMode } : {}),
      });
      triggerBlobDownload(blob, `factur-x_${sanitizeBillingFileSegment(selectedCampagne.nom_campagne)}_${resolvedPeriod.start}_${resolvedPeriod.end}.pdf`);
      await refreshGeneratedInvoice();
    } catch (generationError) {
      const message = await invoiceErrorMessage(generationError, 'Impossible de générer le document Factur-X.');
      setPreviewError(message);
      await showError(message, 'Échec de la génération');
    } finally {
      setIsGeneratingFacturX(false);
    }
  }, [adjustments, manualOnly, invoiceKind, invoiceKey, accountBillingMode, accountQuantity, canGenerateInvoice, refreshGeneratedInvoice, resolvedPeriod, selectedCampagne, showError]);

  const generateFacturXLot10Rdv = useCallback(async (): Promise<void> => {
    if (!selectedCampagne || !canGenerateInvoice) return;
    const lotQuantity = await showNumberConfirm({
      title: 'Facturer des lots de rendez-vous',
      message: `Le prix d’un lot est calculé depuis le tarif lead de la campagne : ${formatBillingCurrency(leadBillingSettings.unitPriceHt * 10)} HT par lot de 10 rendez-vous qualifiés.`,
      label: 'Nombre de lots de 10 rendez-vous qualifiés',
      initialValue: 1,
      min: 1,
      max: 1000,
      confirmText: 'Générer la facture',
      cancelText: 'Annuler',
    });
    if (lotQuantity === null) return;

    try {
      setPreviewError(null);
      setIsGeneratingFacturX(true);
      const blob = await downloadCampagneFacturXDocumentService(selectedCampagne.id_campagne, {
        adjustments,
        date_debut: resolvedPeriod.start,
        date_fin: resolvedPeriod.end,
        mode: 'lot_10_rdv',
        lot_quantity: lotQuantity,
      });
      triggerBlobDownload(blob, `factur-x_lots10rdv_${lotQuantity}lot${lotQuantity > 1 ? 's' : ''}_${sanitizeBillingFileSegment(selectedCampagne.nom_campagne)}_${resolvedPeriod.start}_${resolvedPeriod.end}.pdf`);
    } catch (generationError) {
      const message = await invoiceErrorMessage(generationError, 'Impossible de générer la facture des lots de rendez-vous.');
      setPreviewError(message);
      await showError(message, 'Échec de la génération');
    } finally {
      setIsGeneratingFacturX(false);
    }
  }, [adjustments, canGenerateInvoice, leadBillingSettings.unitPriceHt, resolvedPeriod, selectedCampagne, showError, showNumberConfirm]);

  const issueInvoiceThroughPa = useCallback(async (): Promise<void> => {
    if (!selectedCampagne || !canIssueInvoiceThroughPa) return;
    const confirmed = await showConfirm(
      `Émettre la facture réglementaire de ${formatBillingDate(resolvedPeriod.start)} au ${formatBillingDate(resolvedPeriod.end)} sur VosFactures pour ${formatBillingCurrency(previewTotals.totalHt)} HT ? Cette action créera ou reprendra la facture sélectionnée.`,
      'Confirmer l’émission via VosFactures',
      'Émettre la facture',
      'Annuler',
    );
    if (!confirmed) return;

    try {
      setPreviewError(null);
      setIsIssuingPaInvoice(true);
      const invoice = await issueCampagneFacturationThroughPaService(selectedCampagne.id_campagne, {
        adjustments,
        manual_only: manualOnly,
        invoice_kind: invoiceKind,
        invoice_key: invoiceKey,
        date_debut: resolvedPeriod.start,
        date_fin: resolvedPeriod.end,
        ...(!manualOnly && accountQuantity !== undefined ? { account_quantity: accountQuantity, account_mode: accountBillingMode } : {}),
      });
      setPaInvoice(invoice);
      await showSuccess(
        `La facture ${invoice.invoice_number || invoice.internal_reference} est enregistrée sur VosFactures.`,
        'Facture émise',
      );
    } catch (issuanceError) {
      await showError(
        issuanceError instanceof Error ? issuanceError.message : 'Impossible d’émettre la facture via VosFactures.',
        'Échec de l’émission',
      );
    } finally {
      setIsIssuingPaInvoice(false);
    }
  }, [adjustments, manualOnly, invoiceKind, invoiceKey, accountBillingMode, accountQuantity, canIssueInvoiceThroughPa, previewTotals.totalHt, resolvedPeriod, selectedCampagne, showConfirm, showError, showSuccess]);

  const testInvoiceThroughPa = useCallback(async (): Promise<void> => {
    if (!selectedCampagne || !canTestInvoiceThroughPa) return;
    const confirmed = await showConfirm(
      `Créer une facture de test VosFactures pour ${formatBillingDate(resolvedPeriod.start)} au ${formatBillingDate(resolvedPeriod.end)} et ${formatBillingCurrency(previewTotals.totalHt)} HT ? Aucun enregistrement réglementaire ne sera créé dans ANTL.`,
      'Confirmer le test VosFactures',
      'Créer le test',
      'Annuler',
    );
    if (!confirmed) return;

    try {
      setPreviewError(null);
      setIsTestingPaInvoice(true);
      const invoice = await testCampagneFacturationThroughPaService(selectedCampagne.id_campagne, {
        adjustments,
        manual_only: manualOnly,
        invoice_kind: invoiceKind,
        invoice_key: invoiceKey,
        date_debut: resolvedPeriod.start,
        date_fin: resolvedPeriod.end,
        ...(!manualOnly && accountQuantity !== undefined ? { account_quantity: accountQuantity, account_mode: accountBillingMode } : {}),
      });
      setTestPaInvoice(invoice);
      await showSuccess(
        `Document de test ${invoice.invoice_number || invoice.internal_reference} créé sur VosFactures avec notre Factur-X joint. La facture réelle portera le n° ${invoice.expected_invoice_number || invoice.internal_reference}.`,
        'Test réussi',
      );
    } catch (testError) {
      await showError(
        testError instanceof Error ? testError.message : 'Impossible de créer la facture de test VosFactures.',
        'Échec du test',
      );
    } finally {
      setIsTestingPaInvoice(false);
    }
  }, [adjustments, manualOnly, invoiceKind, invoiceKey, accountBillingMode, accountQuantity, canTestInvoiceThroughPa, previewTotals.totalHt, resolvedPeriod, selectedCampagne, showConfirm, showError, showSuccess]);

  const openEmailModal = useCallback((): void => {
    setPreviewError(null);
    setSelectedRecipientEmail('');
    setIsEmailModalOpen(true);
  }, []);
  const closeEmailModal = useCallback((): void => {
    if (!isSendingInvoiceEmail) {
      setIsEmailModalOpen(false);
      setSelectedRecipientEmail('');
    }
  }, [isSendingInvoiceEmail]);

  const sendInvoiceEmail = useCallback(async (): Promise<void> => {
    if (!selectedCampagne || !canSendInvoiceEmail) return;
    const confirmed = await showConfirm(
      `Vous êtes sur le point d'envoyer la facture de la période ${formatBillingDate(resolvedPeriod.start)} → ${formatBillingDate(resolvedPeriod.end)} pour un total CA HT de ${formatBillingCurrency(previewTotals.totalHt)} à ${resolvedRecipientEmail}.`,
      'Confirmer l’envoi de la facture',
      'Envoyer',
      'Annuler',
    );
    if (!confirmed) return;
    try {
      setPreviewError(null);
      setIsSendingInvoiceEmail(true);
      const response = await sendCampagneFacturationEmailService(selectedCampagne.id_campagne, {
        adjustments,
        manual_only: manualOnly,
        invoice_kind: invoiceKind,
        invoice_key: invoiceKey,
        date_debut: resolvedPeriod.start,
        date_fin: resolvedPeriod.end,
        ...(!manualOnly && accountQuantity !== undefined ? { account_quantity: accountQuantity, account_mode: accountBillingMode } : {}),
        recipient_email: resolvedRecipientEmail,
      });
      setIsEmailModalOpen(false);
      setSelectedRecipientEmail('');
      await refreshGeneratedInvoice();
      await showSuccess(response.message || `La facture a bien été envoyée à ${resolvedRecipientEmail}.`, 'Envoi confirmé');
    } catch (sendError) {
      await showError(await invoiceErrorMessage(sendError, 'Impossible d’envoyer la facture par email.'), 'Échec de l’envoi');
    } finally {
      setIsSendingInvoiceEmail(false);
    }
  }, [adjustments, manualOnly, invoiceKind, invoiceKey, accountBillingMode, accountQuantity, canSendInvoiceEmail, previewTotals.totalHt, refreshGeneratedInvoice, resolvedPeriod, resolvedRecipientEmail, selectedCampagne, showConfirm, showError, showSuccess]);

  const summaryCards = useMemo<BillingSummaryCard[]>(() => {
    if (!selectedCampagne) return [];
    const cards: BillingSummaryCard[] = [
      { label: 'Campagne active', value: campaignBillingDisplayName(selectedCampagne), tone: 'primary' },
      { label: 'Période', value: `${formatBillingDate(resolvedPeriod.start)} → ${formatBillingDate(resolvedPeriod.end)}`, tone: 'muted' },
      {
        label: 'Source de facturation',
        value: resolvedBillingProfile?.sourceLabel ?? '—',
        tone: resolvedBillingProfile?.source === 'invoice_recipient' ? 'primary' : 'muted',
      },
      {
        label: 'Configuration facture',
        value: missingRequiredFields.length === 0 ? 'Complète' : `${missingRequiredFields.length} champ(s) à compléter`,
        tone: missingRequiredFields.length === 0 ? 'success' : 'warning',
      },
    ];
    if (!preview) return cards;
    return preview.source === 'ventes'
      ? [...cards,
        { label: isClientAccountCampaign ? 'Comptes clients validés' : 'Commandes validées', value: String(preview.rows.length), tone: 'primary' },
        ...(isClientAccountCampaign ? [] : [{ label: 'Assiette ventes HT', value: formatBillingCurrency(previewTotals.assietteHt), tone: 'primary' as const }]),
        { label: 'Montant facturé HT', value: formatBillingCurrency(previewTotals.totalHt), tone: 'success' }]
      : [...cards,
        { label: 'RDV facturables', value: String(preview.rows.length), tone: 'primary' },
        { label: 'Montant facturé HT', value: formatBillingCurrency(previewTotals.totalHt), tone: 'success' }];
  }, [isClientAccountCampaign, missingRequiredFields.length, preview, previewTotals.assietteHt, previewTotals.totalHt, resolvedBillingProfile, resolvedPeriod, selectedCampagne]);

  const leadBillingSummary = useMemo(() => {
    const rows = preview?.source === 'leads' ? preview.rows : [];
    const smallCompanyCount = usesEmployeeCountPricing
      ? rows.filter((lead) => !lead.entreprise_plus_de_cinq_salaries).length
      : 0;
    return {
      campaignName: selectedCampagne?.nom_campagne ?? 'la campagne',
      defaultPriceHt: usesEmployeeCountPricing ? leadBillingSettings.smallCompanyPriceHt : leadBillingSettings.unitPriceHt,
      largeCompanyCount: usesEmployeeCountPricing ? rows.length - smallCompanyCount : 0,
      largeCompanyPriceHt: leadBillingSettings.largeCompanyPriceHt,
      smallCompanyCount,
      usesEmployeeCountPricing,
    };
  }, [leadBillingSettings, preview, selectedCampagne?.nom_campagne, usesEmployeeCountPricing]);

  const getVenteAmounts = useCallback((vente: Vente) => {
    if (isClientAccountCampaign) {
      const totalHt = clientAccountUnitPriceHt ?? 0;
      return { assietteHt: totalHt, totalHt, totalTtc: computeTtcAmount(totalHt, billingSettings.vatRate) };
    }
    const assietteHt = computeFacturableHt(vente);
    const rawCommissionRate = Number(selectedCampagne?.taux_commission_facturation ?? 0);
    const commissionMultiplier = Number.isFinite(rawCommissionRate) && rawCommissionRate > 0
      ? rawCommissionRate / 100
      : 1;
    const totalHt = assietteHt * commissionMultiplier;
    return { assietteHt, totalHt, totalTtc: computeTtcAmount(totalHt, billingSettings.vatRate) };
  }, [billingSettings, selectedCampagne?.taux_commission_facturation, isClientAccountCampaign, clientAccountUnitPriceHt]);
  const getLeadAmounts = useCallback((lead: LeadClient) => {
    const totalHt = computeFacturableLeadHt(lead, leadBillingSettings);
    return { assietteHt: totalHt, totalHt, totalTtc: computeTtcAmount(totalHt, billingSettings.vatRate) };
  }, [billingSettings.vatRate, leadBillingSettings]);

  const setDateStart = useCallback((value: string): void => {
    setPeriodPreset('custom');
    setCustomDateStart(value);
  }, []);
  const setDateEnd = useCallback((value: string): void => {
    setPeriodPreset('custom');
    setCustomDateEnd(value);
  }, []);

  const isSwissLifeCampaign = selectedCampagne?.id_campagne === 12 || selectedCampagne?.id_campagne === 14;

  return {
    adjustments, adjustmentsLocked, adjustmentPreview, baseTotals, addAdjustment, updateAdjustment, removeAdjustment, manualOnly, setManualOnly,
    quoteSummaries, selectedQuote, quoteError, quoteLoading, quoteCandidates, quoteCandidateRows, quoteAllocations, refreshQuotePayments, paymentDraft, isRecordingPayment, paymentError, hasPendingInvoicePayment, startInvoicePayment, updatePaymentDraft, cancelInvoicePayment, recordInvoicePayment, loadQuoteSummaries, selectQuote, addQuoteCandidate,
    invoiceKey, invoicePlan: invoicePlan.key === invoiceKey ? invoicePlan : { label: '', plannedDate: '' }, invoiceKind, setInvoicePlanField, periodInvoices, periodDrafts, loadPeriodInvoices, selectInvoiceKey, createInvoice, restoreInvoiceDraft, saveInvoiceDraft, deleteInvoiceDraft, draftSaving,
    activeCampagnes,
    billingSettings,
    isClientAccountCampaign,
    clientAccountUnitPriceHt,
    accountRows,
    accountCountValue,
    accountBillingMode,
    isManualAccountBilling,
    accountQuantityLimit,
    accountSelectionLocked,
    setAccountBillingMode,
    accountQuantity,
    availableAccountCount: eligibleAccountRows.length,
    issuedAccountQuantity,
    setAccountCountValue,
    canGenerateInvoice,
    canIssueInvoiceThroughPa,
    canTestInvoiceThroughPa,
    canSendInvoiceEmail,
    closeEmailModal,
    emailOptions,
    error,
    generateFacturX,
    generateFacturXLot10Rdv,
    getLeadAmounts,
    getVenteAmounts,
    isEmailModalOpen,
    isGeneratingFacturX,
    isIssuingPaInvoice,
    isLeadCampaign,
    isSwissLifeCampaign,
    isTestingPaInvoice,
    isLoadingPaInvoice,
    isLoading,
    isSendingInvoiceEmail,
    leadBillingSummary,
    missingRequiredFields,
    openEmailModal,
    issueInvoiceThroughPa,
    paInvoice,
    periodPreset,
    preview,
    previewError,
    previewLoading: previewLoading || loadedAccountPeriod !== accountPeriod,
    previewTotals,
    resolvedBillingProfile,
    resolvedPeriod,
    selectedCampagne,
    selectedCampagneId,
    selectedRecipientEmail,
    sendInvoiceEmail,
    setDateEnd,
    setDateStart,
    setPeriodPreset,
    setRequestedCampagneId,
    setSelectedRecipientEmail,
    summaryCards,
    testInvoiceThroughPa,
    testPaInvoice,
  };
}

export type FacturationState = ReturnType<typeof useFacturation>;
