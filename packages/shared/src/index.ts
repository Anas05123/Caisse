export type StatusTrend = "up" | "down" | "stable";

export type StockMovementType =
  | "OPENING_BALANCE"
  | "PURCHASE_IN"
  | "SALE_OUT"
  | "RETURN_IN"
  | "RETURN_OUT"
  | "TRANSFER_IN"
  | "TRANSFER_OUT"
  | "ADJUSTMENT_IN"
  | "ADJUSTMENT_OUT";

export type InvoiceStatus = "DRAFT" | "POSTED" | "CANCELLED";
export type InvoicePaymentStatus = "UNPAID" | "PARTIAL" | "PAID";
export type DeliveryStatus = "PENDING" | "PARTIAL" | "DELIVERED";
export type PaymentDirection = "INBOUND" | "OUTBOUND";
export type PaymentMethodType = "CASH" | "CARD" | "TRANSFER" | "CHEQUE" | "OTHER";
export type SettlementStatus = "UNPAID" | "PARTIAL" | "PAID";
export type DocumentDomain = "SALES" | "PURCHASE";
export type BusinessDocumentType =
  | "QUOTATION"
  | "CLIENT_ORDER"
  | "DELIVERY_NOTE"
  | "SALES_INVOICE"
  | "PROFORMA_INVOICE"
  | "CREDIT_NOTE"
  | "SUPPLIER_ORDER"
  | "GOODS_RECEIPT"
  | "SUPPLIER_INVOICE";
export type BusinessDocumentStatus = "DRAFT" | "VALIDATED" | "CANCELLED";
export type DocumentLinkType = "GENERATED_FROM" | "CORRECTION_OF";
export type AccountPartnerType = "CLIENT" | "SUPPLIER";
export type VatLiabilityStatus = "ASSUJETTI" | "NON_ASSUJETTI" | "EXONERE";
export type EInvoiceStatus = "PENDING" | "SUBMITTED" | "ACCEPTED" | "REJECTED" | "CANCELLED";

export interface EInvoiceRecordDTO {
  id: string;
  documentId: string;
  ttnReference: string | null;
  status: EInvoiceStatus;
  format: string;
  submittedAt: string | null;
  validatedAt: string | null;
  qrCodeData: string | null;
  rejectionCode: string | null;
  rejectionReason: string | null;
  retryCount: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EInvoiceAuditLogDTO {
  id: string;
  eInvoiceRecordId: string;
  action: string;
  previousStatus: EInvoiceStatus | null;
  newStatus: EInvoiceStatus;
  details: string | null;
  createdAt: string;
}

export interface DashboardMetric {
  key: string;
  label: string;
  value: string;
  detail: string;
  trend: StatusTrend;
}

export interface DashboardRecentDocument {
  id: string;
  documentNumber: string;
  type: BusinessDocumentType;
  status: BusinessDocumentStatus;
  issueDate: string;
  partyName: string | null;
  warehouseName: string | null;
}

export interface DashboardDocumentStatusSummary {
  draft: number;
  validated: number;
  cancelled: number;
}

export interface RoleRecord {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
}

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  roleId: string;
  roleName: string;
  permissions: string[];
  lastLoginAt: string | null;
  createdAt: string;
}

export interface ClientAddressRecord {
  id: string;
  label: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  isPrimary: boolean;
}

export interface ClientContactRecord {
  id: string;
  fullName: string;
  roleLabel: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
}

export interface ClientRecord {
  id: string;
  code: string;
  companyName: string;
  contactPerson: string | null;
  familyLabel: string | null;
  zoneLabel: string | null;
  priceCategoryLabel: string | null;
  phone: string | null;
  fax: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  taxRegistration: string | null;
  creditLimit: number;
  currentBalance: number;
  paymentTerms: string | null;
  notes: string | null;
  isActive: boolean;
  isBlocked: boolean;
  paymentDueDays: number;
  deliveryDueDays: number;
  extraDiscountRate: number;
  openingBalance: number;
  withholdingRate: number;
  taxLabel: string | null;
  stampFiscalEnabled: boolean;
  vatExempt: boolean;
  vatLiabilityStatus: VatLiabilityStatus;
  exemptionNumber: string | null;
  exemptionValidUntil: string | null;
  allowTemporaryGlobalPrice: boolean;
  comment: string | null;
  logoUrl: string | null;
  addresses: ClientAddressRecord[];
  contacts: ClientContactRecord[];
  createdAt: string;
}

export interface SupplierRecord {
  id: string;
  code: string;
  companyName: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  taxRegistration: string | null;
  paymentTerms: string | null;
  currentBalance: number;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CategoryRecord {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  productCount: number;
}

export interface WarehouseRecord {
  id: string;
  code: string;
  name: string;
  location: string | null;
  notes: string | null;
  isActive: boolean;
  itemCount: number;
}

export const TUNISIAN_STATIONERY_BRANDS = [
  "Majed",
  "Selecta",
  "Bic",
  "Deli",
  "Maped",
  "Pilot",
  "Schneider",
  "Oxford",
  "Clairefontaine",
  "Pelikan",
  "Staedtler",
  "Canson",
  "Roco",
  "CTM",
  "Sivo",
  "Uni-ball",
  "Faber-Castell",
  "Autre",
] as const;

export interface ProductRecord {
  id: string;
  code: string;
  barcode: string | null;
  name: string;
  description: string | null;
  categoryId: string;
  categoryName: string;
  brand?: string | null;
  unitLabel: string;
  packagingFormat: string | null;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number | null;
  reorderPoint: number;
  taxRate: number;
  isActive: boolean;
  totalStock: number;
  createdAt: string;
}

export interface ProductImportRowRecord {
  code: string;
  barcode: string | null;
  name: string;
  categoryCode: string;
  categoryName: string;
  brand?: string | null;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number | null;
  taxRate: number;
  reorderPoint: number;
  unitLabel: string;
  packagingFormat: string | null;
  status: "create" | "update";
  errors: string[];
}

export interface ProductImportResult {
  imported: number;
  created: number;
  updated: number;
  errors: string[];
}

export interface StockLevelRecord {
  id: string;
  productId: string;
  productCode: string;
  productBarcode?: string | null;
  productName: string;
  categoryName?: string;
  brand?: string | null;
  unitLabel?: string;
  purchasePrice?: number;
  wholesalePrice?: number;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  quantity: number;
  reservedQuantity: number;
  reorderPoint: number;
  lastMovementDate?: string | null;
}

export interface StockMovementRecord {
  id: string;
  productId: string;
  productCode?: string;
  productBarcode?: string | null;
  productName: string;
  categoryName?: string;
  brand?: string | null;
  warehouseId: string;
  warehouseCode?: string;
  warehouseName: string;
  type: StockMovementType;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  notes: string | null;
  referenceType: string | null;
  referenceId: string | null;
  referenceNumber?: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface BrandStockSummaryRecord {
  brandName: string;
  totalProducts: number;
  inStockProducts: number;
  totalStockQty: number;
  totalStockValue: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface StockSummaryMetrics {
  totalArticles: number;
  articlesInStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalStockValue: number;
  brandSummaries?: BrandStockSummaryRecord[];
}

export interface StockMovementLineInput {
  productId: string;
  warehouseId?: string;
  quantity: number;
  notes?: string | null;
  unitPrice?: number;
}

export interface StockMovementBatchInput {
  movementType: StockMovementType;
  defaultWarehouseId: string;
  referenceNumber?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
  movementDate?: string;
  lines: StockMovementLineInput[];
}

export interface StockTransferLineInput {
  productId: string;
  quantity: number;
  notes?: string | null;
}

export interface StockTransferInput {
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  transferNumber?: string | null;
  notes?: string | null;
  transferDate?: string;
  lines: StockTransferLineInput[];
}

export interface StockInventoryLineInput {
  productId: string;
  warehouseId: string;
  countedQuantity: number;
  systemQuantity: number;
  reason?: string | null;
}

export interface StockInventorySessionInput {
  warehouseId: string;
  sessionNumber?: string | null;
  notes?: string | null;
  sessionDate?: string;
  lines: StockInventoryLineInput[];
}

export interface PaymentMethodRecord {
  id: string;
  code: string;
  name: string;
  type: PaymentMethodType;
  isActive: boolean;
}

export interface InvoiceLineRecord {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
  lineSubtotal: number;
  lineTaxAmount: number;
  lineTotal: number;
}

export interface PurchaseInvoiceRecord {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  issueDate: string;
  dueDate: string | null;
  status: InvoiceStatus;
  paymentStatus: InvoicePaymentStatus;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  notes: string | null;
  createdAt: string;
  items: InvoiceLineRecord[];
}

export interface SalesInvoiceRecord {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  warehouseId: string;
  warehouseName: string;
  issueDate: string;
  dueDate: string | null;
  status: InvoiceStatus;
  paymentStatus: InvoicePaymentStatus;
  deliveryStatus: DeliveryStatus;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  notes: string | null;
  createdAt: string;
  items: InvoiceLineRecord[];
}

export interface PaymentRecord {
  id: string;
  paymentNumber: string;
  direction: PaymentDirection;
  paymentMethodId: string;
  paymentMethodName: string;
  clientId: string | null;
  clientName: string | null;
  supplierId: string | null;
  supplierName: string | null;
  salesInvoiceId: string | null;
  salesInvoiceNumber: string | null;
  purchaseInvoiceId: string | null;
  purchaseInvoiceNumber: string | null;
  paymentDate: string;
  amount: number;
  notes: string | null;
  createdAt: string;
}

export interface BusinessDocumentLineRecord {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  description: string | null;
  quantity: number;
  fulfilledQuantity: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
  lineSubtotal: number;
  lineTaxAmount: number;
  lineTotal: number;
}

export interface BusinessDocumentLinkRecord {
  id: string;
  sourceDocumentId: string;
  targetDocumentId: string;
  sourceDocumentNumber: string;
  targetDocumentNumber: string;
  sourceType: BusinessDocumentType;
  targetType: BusinessDocumentType;
  linkType: DocumentLinkType;
  createdAt: string;
}

export interface BusinessDocumentRecord {
  id: string;
  documentNumber: string;
  domain: DocumentDomain;
  type: BusinessDocumentType;
  status: BusinessDocumentStatus;
  issueDate: string;
  dueDate: string | null;
  clientId: string | null;
  clientName: string | null;
  supplierId: string | null;
  supplierName: string | null;
  warehouseId: string | null;
  warehouseName: string | null;
  createdByName: string | null;
  validatedByName: string | null;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes: string | null;
  validatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  lines: BusinessDocumentLineRecord[];
  outgoingLinks: BusinessDocumentLinkRecord[];
  incomingLinks: BusinessDocumentLinkRecord[];
}

export interface DeliveryNoteRegistryRecord {
  id: string;
  documentNumber: string;
  issueDate: string;
  dueDate: string | null;
  clientId: string | null;
  clientCode: string | null;
  clientName: string | null;
  warehouseId: string | null;
  warehouseName: string | null;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: BusinessDocumentStatus;
  settlementStatus: SettlementStatus;
}

export interface DeliveryNoteRegistryTotals {
  count: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
}

export interface DeliveryNoteRegistryResponse {
  items: DeliveryNoteRegistryRecord[];
  totals: DeliveryNoteRegistryTotals;
}

export interface AccountLedgerEntryRecord {
  id: string;
  partnerType: AccountPartnerType;
  clientId: string | null;
  clientName: string | null;
  supplierId: string | null;
  supplierName: string | null;
  documentId: string | null;
  documentNumber: string | null;
  paymentId: string | null;
  paymentNumber: string | null;
  entryDate: string;
  description: string;
  debitAmount: number;
  creditAmount: number;
  createdAt: string;
}

export interface CompanyProfileRecord {
  id: string;
  companyName: string;
  tradeName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  country: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  taxRegistration: string | null;
  registerNumber: string | null;
  defaultWarehouseId: string | null;
  defaultWarehouseName: string | null;
  updatedAt: string;
}

export interface FiscalSettingsRecord {
  id: string;
  currencyCode: string;
  currencySymbol: string;
  activeLanguage: string;
  localeCode: string;
  defaultVatRate: number;
  reducedVatRate: number;
  superReducedVatRate: number;
  fodecEnabled: boolean;
  fodecRate: number;
  stampDutyEnabled: boolean;
  stampDutyAmount: number;
  quotationValidityDays: number;
  paymentTermsDays: number;
  invoicePrefix: string;
  deliveryPrefix: string;
  supplierInvoicePrefix: string;
  quotationPrefix: string;
  purchaseOrderPrefix: string;
  clientOrderPrefix: string;
  updatedAt: string;
}

export interface AgingBucketRecord {
  current: number;
  days30: number;
  days60: number;
  days90: number;
}

export interface AccountingReportRecord {
  currencyCode: string;
  localeCode: string;
  vatRates: {
    defaultRate: number;
    reducedRate: number;
    superReducedRate: number;
    fodecEnabled: boolean;
    fodecRate: number;
    stampDutyEnabled: boolean;
    stampDutyAmount: number;
  };
  receivablesAging: AgingBucketRecord;
  payablesAging: AgingBucketRecord;
  salesTaxDue: number;
  purchaseTaxCredit: number;
  netVatDue: number;
  overdueSalesInvoices: SalesInvoiceRecord[];
  overduePurchaseInvoices: PurchaseInvoiceRecord[];
}

export interface MonthlySummaryMonth {
  monthKey: string;
  monthLabel: string;
  invoicedSalesHT: number;
  invoicedSalesTTC: number;
  salesInvoiceCount: number;
  collectedAmount: number;
  invoicedPurchasesHT: number;
  invoicedPurchasesTTC: number;
  purchaseInvoiceCount: number;
  disbursedAmount: number;
  netMarginHT: number;
}

export interface MonthlyRevenuePurchaseSummary {
  year: number;
  months: MonthlySummaryMonth[];
  yearTotals: {
    totalInvoicedSalesHT: number;
    totalInvoicedSalesTTC: number;
    totalCollected: number;
    totalInvoicedPurchasesHT: number;
    totalInvoicedPurchasesTTC: number;
    totalDisbursed: number;
    totalNetMarginHT: number;
  };
}

export interface DetailedAgingPartner {
  id: string;
  code: string;
  name: string;
  totalBalance: number;
  current: number;
  days30: number;
  days60: number;
  days90: number;
  city: string | null;
  phone: string | null;
}

export interface DetailedAgingSummary {
  asOfDate: string;
  receivables: {
    total: number;
    buckets: AgingBucketRecord;
    topDebtors: DetailedAgingPartner[];
  };
  payables: {
    total: number;
    buckets: AgingBucketRecord;
    topCreditors: DetailedAgingPartner[];
  };
}

export interface CategoryStockValuation {
  categoryId: string;
  categoryName: string;
  productCount: number;
  totalQuantity: number;
  costValuation: number;
  saleValuation: number;
}

export interface WarehouseStockValuation {
  warehouseId: string;
  warehouseName: string;
  totalQuantity: number;
  costValuation: number;
}

export interface StockValuationSummary {
  totalProducts: number;
  activeProducts: number;
  totalQuantityOnHand: number;
  totalCostValuationHT: number;
  totalWholesaleValuationHT: number;
  potentialGrossMarginHT: number;
  potentialMarginRatePercent: number;
  categories: CategoryStockValuation[];
  warehouses: WarehouseStockValuation[];
}

export interface ReportTotals {
  count: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
}

export interface SalesReportRecord {
  totals: ReportTotals;
  invoices: SalesInvoiceRecord[];
}

export interface PurchaseReportRecord {
  totals: ReportTotals;
  invoices: PurchaseInvoiceRecord[];
}

export interface PaymentReportRecord {
  count: number;
  inboundAmount: number;
  outboundAmount: number;
  payments: PaymentRecord[];
}

export interface BalancePartyRecord {
  id: string;
  code: string;
  name: string;
  balance: number;
  city: string | null;
  paymentTerms: string | null;
}

export interface BalanceReportRecord {
  receivablesTotal: number;
  payablesTotal: number;
  overdueReceivables: number;
  overduePayables: number;
  clients: BalancePartyRecord[];
  suppliers: BalancePartyRecord[];
}

export interface DashboardSummary {
  metrics: DashboardMetric[];
  lowStock: StockLevelRecord[];
  recentDocuments: DashboardRecentDocument[];
  documentStatusSummary: DashboardDocumentStatusSummary;
}

export interface LoginResult {
  token: string;
  user: UserRecord;
}

export const TUNISIAN_GOVERNORATES = [
  "Ariana",
  "Béja",
  "Ben Arous",
  "Bizerte",
  "Gabès",
  "Gafsa",
  "Jendouba",
  "Kairouan",
  "Kasserine",
  "Kébili",
  "Le Kef",
  "Mahdia",
  "La Manouba",
  "Médenine",
  "Monastir",
  "Nabeul",
  "Sfax",
  "Sidi Bouzid",
  "Siliana",
  "Sousse",
  "Tataouine",
  "Tozeur",
  "Tunis",
  "Zaghouan",
  "Étranger / International",
] as const;

export type TunisianGovernorate = (typeof TUNISIAN_GOVERNORATES)[number];
