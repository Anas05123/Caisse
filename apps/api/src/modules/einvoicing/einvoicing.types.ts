export type EInvoiceStatus = 'PENDING' | 'SUBMITTED' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export interface TEIFSupplierData {
  matriculeFiscal: string;
  codeTva: string;
  codeCategorie: string;
  nomEntreprise: string;
  adresse: string;
  ville: string;
  codePostal?: string;
  pays: string;
  telephone?: string;
  email?: string;
}

export interface TEIFCustomerData {
  matriculeFiscal?: string;
  cin?: string;
  nomClient: string;
  adresse: string;
  ville: string;
  codePostal?: string;
  pays: string;
  isAssujetti: boolean;
}

export interface TEIFLineItem {
  id: string;
  lineNumber: number;
  productCode: string;
  description: string;
  unitLabel: string;
  quantity: number;
  unitPriceHT: number;
  discountRate: number;
  discountAmount: number;
  taxRate: number;
  lineSubtotalHT: number;
  lineTaxAmount: number;
  lineTotalTTC: number;
}

export interface TEIFTaxBreakdown {
  taxRate: number;
  taxableBaseAmount: number;
  taxAmount: number;
}

export interface TEIFInvoiceData {
  invoiceNumber: string;
  issueDate: string;
  dueDate?: string;
  currencyCode: string;
  documentType: string; // 380 = Commercial Invoice, 381 = Credit Note
  supplier: TEIFSupplierData;
  customer: TEIFCustomerData;
  lines: TEIFLineItem[];
  taxBreakdowns: TEIFTaxBreakdown[];
  totalGrossHT: number;
  totalDiscountHT: number;
  totalNetHT: number;
  totalTVA: number;
  timbreFiscal: number;
  fodecAmount: number;
  netToPayTTC: number;
}

export interface TTNSubmissionResult {
  success: boolean;
  ttnReference?: string;
  validationStatus: EInvoiceStatus;
  rejectionCode?: string;
  rejectionReason?: string;
  rawResponse?: string;
  qrCodeData?: string;
}