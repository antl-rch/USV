export interface InvoiceHistoryItem {
  id: number;
  number: string | null;
  campaignId: number;
  campaign: string;
  issuedAt: string | null;
  periodStart: string;
  periodEnd: string;
  totalHt: number;
  totalTtc: number;
  kind: string;
  originalAvailable: boolean;
  duplicateAvailable: boolean;
  cancelled?: boolean;
  creditNumber?: string | null;
  canCancel?: boolean;
  replacementDraftId?: string | null;
}
