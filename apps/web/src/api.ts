import type {
  AccountingReportRecord,
  AccountLedgerEntryRecord,
  BalanceReportRecord,
  BusinessDocumentRecord,
  CategoryRecord,
  ClientRecord,
  CompanyProfileRecord,
  DashboardSummary,
  DeliveryNoteRegistryResponse,
  FiscalSettingsRecord,
  PaymentMethodRecord,
  PaymentRecord,
  LoginResult,
  ProductImportResult,
  ProductRecord,
  PurchaseReportRecord,
  PurchaseInvoiceRecord,
  PaymentReportRecord,
  RoleRecord,
  SalesReportRecord,
  SalesInvoiceRecord,
  StockLevelRecord,
  StockMovementRecord,
  StockSummaryMetrics,
  StockMovementBatchInput,
  StockTransferInput,
  StockInventorySessionInput,
  SupplierRecord,
  UserRecord,
  WarehouseRecord,
} from "@grossiste/shared";

export const defaultApiBaseUrl =
  (typeof window !== "undefined" && window.localStorage?.getItem("grossiste_api_url")) ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:4000";

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getApiErrorStatus(error: unknown): number | undefined {
  return (error as { status?: number } | null)?.status;
}

function normalizeApiBase(baseUrl: string) {
  return baseUrl.replace(/\/$/, "");
}

function buildUrl(baseUrl: string, path: string, query?: Record<string, string | number | boolean | undefined>) {
  const url = new URL(`${normalizeApiBase(baseUrl)}${path}`);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

let cachedRuntime: { hostname?: string; osUser?: string } | null = null;

async function getClientWorkstationHeaders(): Promise<Record<string, string>> {
  if (cachedRuntime) {
    return {
      ...(cachedRuntime.hostname ? { "X-Client-Hostname": cachedRuntime.hostname } : {}),
      ...(cachedRuntime.osUser ? { "X-Client-User": cachedRuntime.osUser } : {}),
    };
  }

  if (typeof window !== "undefined" && (window as unknown as { desktopBridge?: { getRuntime?: () => Promise<{ hostname?: string; osUser?: string }> } }).desktopBridge?.getRuntime) {
    try {
      const runtime = await (window as unknown as { desktopBridge: { getRuntime: () => Promise<{ hostname?: string; osUser?: string }> } }).desktopBridge.getRuntime();
      if (runtime) {
        cachedRuntime = { hostname: runtime.hostname, osUser: runtime.osUser };
        return {
          ...(runtime.hostname ? { "X-Client-Hostname": runtime.hostname } : {}),
          ...(runtime.osUser ? { "X-Client-User": runtime.osUser } : {}),
        };
      }
    } catch {
      // Ignore
    }
  }

  return {};
}

async function request<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit,
  query?: Record<string, string | number | boolean | undefined>,
  authToken?: string | null,
): Promise<T> {
  const workstationHeaders = await getClientWorkstationHeaders();
  const response = await fetch(buildUrl(baseUrl, path, query), {
    headers: {
      "Content-Type": "application/json",
      ...workstationHeaders,
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new ApiError(errorBody || `Requete echouee: ${response.status}`, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function requestBlob(
  baseUrl: string,
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
  authToken?: string | null,
): Promise<Blob> {
  const workstationHeaders = await getClientWorkstationHeaders();
  const response = await fetch(buildUrl(baseUrl, path, query), {
    headers: {
      ...workstationHeaders,
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new ApiError(errorBody || `Requete echouee: ${response.status}`, response.status);
  }

  return response.blob();
}

export function createApi(baseUrl: string, authToken?: string | null) {
  const normalizedBaseUrl = normalizeApiBase(baseUrl);

  return {
    getHealth: () => request<{ status: string }>(normalizedBaseUrl, "/health"),
    login: (payload: { identifier?: string; email?: string; password: string }) =>
      request<LoginResult>(normalizedBaseUrl, "/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    getMe: () => request<LoginResult>(normalizedBaseUrl, "/api/auth/me", undefined, undefined, authToken),
    logout: () => request<void>(normalizedBaseUrl, "/api/auth/logout", { method: "POST" }, undefined, authToken),
    getDashboardSummary: () => request<DashboardSummary>(normalizedBaseUrl, "/api/dashboard/summary", undefined, undefined, authToken),
    getClients: (search?: string) =>
      request<ClientRecord[]>(normalizedBaseUrl, "/api/clients", undefined, { search }, authToken),
    getNextClientCode: () =>
      request<{ code: string }>(normalizedBaseUrl, "/api/clients/next-code", undefined, undefined, authToken),
    createClient: (payload: Record<string, unknown>) =>
      request<ClientRecord>(normalizedBaseUrl, "/api/clients", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    updateClient: (id: string, payload: Record<string, unknown>) =>
      request<ClientRecord>(normalizedBaseUrl, `/api/clients/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    deleteClient: (id: string) =>
      request<void>(normalizedBaseUrl, `/api/clients/${id}`, { method: "DELETE" }, undefined, authToken),
    getSuppliers: (search?: string) =>
      request<SupplierRecord[]>(normalizedBaseUrl, "/api/suppliers", undefined, { search }, authToken),
    getNextSupplierCode: () =>
      request<{ code: string }>(normalizedBaseUrl, "/api/suppliers/next-code", undefined, undefined, authToken),
    createSupplier: (payload: Record<string, unknown>) =>
      request<SupplierRecord>(normalizedBaseUrl, "/api/suppliers", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    updateSupplier: (id: string, payload: Record<string, unknown>) =>
      request<SupplierRecord>(normalizedBaseUrl, `/api/suppliers/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    deleteSupplier: (id: string) =>
      request<void>(normalizedBaseUrl, `/api/suppliers/${id}`, { method: "DELETE" }, undefined, authToken),
    getRoles: (search?: string) =>
      request<RoleRecord[]>(normalizedBaseUrl, "/api/roles", undefined, { search }, authToken),
    createRole: (payload: Record<string, unknown>) =>
      request<RoleRecord>(normalizedBaseUrl, "/api/roles", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    updateRole: (id: string, payload: Record<string, unknown>) =>
      request<RoleRecord>(normalizedBaseUrl, `/api/roles/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    deleteRole: (id: string) =>
      request<void>(normalizedBaseUrl, `/api/roles/${id}`, { method: "DELETE" }, undefined, authToken),
    getUsers: (search?: string) =>
      request<UserRecord[]>(normalizedBaseUrl, "/api/users", undefined, { search }, authToken),
    createUser: (payload: Record<string, unknown>) =>
      request<UserRecord>(normalizedBaseUrl, "/api/users", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    updateUser: (id: string, payload: Record<string, unknown>) =>
      request<UserRecord>(normalizedBaseUrl, `/api/users/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    getCategories: (search?: string) =>
      request<CategoryRecord[]>(normalizedBaseUrl, "/api/categories", undefined, { search }, authToken),
    createCategory: (payload: Record<string, unknown>) =>
      request<CategoryRecord>(normalizedBaseUrl, "/api/categories", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    updateCategory: (id: string, payload: Record<string, unknown>) =>
      request<CategoryRecord>(normalizedBaseUrl, `/api/categories/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    deleteCategory: (id: string) =>
      request<void>(normalizedBaseUrl, `/api/categories/${id}`, { method: "DELETE" }, undefined, authToken),
    getWarehouses: (search?: string) =>
      request<WarehouseRecord[]>(normalizedBaseUrl, "/api/warehouses", undefined, { search }, authToken),
    createWarehouse: (payload: Record<string, unknown>) =>
      request<WarehouseRecord>(normalizedBaseUrl, "/api/warehouses", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    updateWarehouse: (id: string, payload: Record<string, unknown>) =>
      request<WarehouseRecord>(normalizedBaseUrl, `/api/warehouses/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    deleteWarehouse: (id: string) =>
      request<void>(normalizedBaseUrl, `/api/warehouses/${id}`, { method: "DELETE" }, undefined, authToken),
    getProducts: (search?: string) =>
      request<ProductRecord[]>(normalizedBaseUrl, "/api/products", undefined, { search }, authToken),
    createProduct: (payload: Record<string, unknown>) =>
      request<ProductRecord>(normalizedBaseUrl, "/api/products", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    importProducts: (payload: Record<string, unknown>) =>
      request<ProductImportResult>(normalizedBaseUrl, "/api/products/import", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    updateProduct: (id: string, payload: Record<string, unknown>) =>
      request<ProductRecord>(normalizedBaseUrl, `/api/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    deleteProduct: (id: string) =>
      request<void>(normalizedBaseUrl, `/api/products/${id}`, { method: "DELETE" }, undefined, authToken),
    exportProductsCsv: () =>
      requestBlob(normalizedBaseUrl, "/api/products/export/csv", undefined, authToken),
    getStockSummary: () =>
      request<StockSummaryMetrics>(normalizedBaseUrl, "/api/stock-summary", undefined, undefined, authToken),
    getStockLevels: (query?: { search?: string; warehouseId?: string; productId?: string; lowStock?: boolean }) =>
      request<StockLevelRecord[]>(normalizedBaseUrl, "/api/stock-levels", undefined, query, authToken),
    getStockMovements: (query?: { search?: string; warehouseId?: string; productId?: string; limit?: number }) =>
      request<StockMovementRecord[]>(normalizedBaseUrl, "/api/stock-movements", undefined, query, authToken),
    adjustStock: (payload: Record<string, unknown>) =>
      request<{ stockLevel: StockLevelRecord; movement: StockMovementRecord }>(
        normalizedBaseUrl,
        "/api/stock-adjustments",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
        undefined,
        authToken,
      ),
    createStockMovementBatch: (payload: StockMovementBatchInput) =>
      request<Array<{ stockLevel: StockLevelRecord; movement: StockMovementRecord }>>(
        normalizedBaseUrl,
        "/api/stock-movements/batch",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
        undefined,
        authToken,
      ),
    createStockTransfer: (payload: StockTransferInput) =>
      request<{
        transferNumber: string;
        sourceWarehouseName: string;
        destinationWarehouseName: string;
        itemsTransferred: number;
        movements: Array<{
          out: { stockLevel: StockLevelRecord; movement: StockMovementRecord };
          in: { stockLevel: StockLevelRecord; movement: StockMovementRecord };
        }>;
      }>(
        normalizedBaseUrl,
        "/api/stock-transfers",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
        undefined,
        authToken,
      ),
    createStockInventorySession: (payload: StockInventorySessionInput) =>
      request<{
        sessionNumber: string;
        adjustedCount: number;
        lines: Array<{ stockLevel: StockLevelRecord; movement: StockMovementRecord }>;
      }>(
        normalizedBaseUrl,
        "/api/stock-inventory",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
        undefined,
        authToken,
      ),
    getPaymentMethods: () =>
      request<PaymentMethodRecord[]>(normalizedBaseUrl, "/api/payment-methods", undefined, undefined, authToken),
    getPurchaseInvoices: (query?: Record<string, string | boolean | undefined>) =>
      request<PurchaseInvoiceRecord[]>(normalizedBaseUrl, "/api/purchase-invoices", undefined, query, authToken),
    getPurchaseInvoice: (id: string) =>
      request<PurchaseInvoiceRecord>(normalizedBaseUrl, `/api/purchase-invoices/${id}`, undefined, undefined, authToken),
    createPurchaseInvoice: (payload: Record<string, unknown>) =>
      request<PurchaseInvoiceRecord>(normalizedBaseUrl, "/api/purchase-invoices", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    validatePurchaseInvoice: (id: string) =>
      request<PurchaseInvoiceRecord>(normalizedBaseUrl, `/api/purchase-invoices/${id}/validate`, {
        method: "POST",
      }, undefined, authToken),
    getSalesInvoices: (query?: Record<string, string | boolean | undefined>) =>
      request<SalesInvoiceRecord[]>(normalizedBaseUrl, "/api/sales-invoices", undefined, query, authToken),
    createSalesInvoice: (payload: Record<string, unknown>) =>
      request<SalesInvoiceRecord>(normalizedBaseUrl, "/api/sales-invoices", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    validateSalesInvoice: (id: string) =>
      request<SalesInvoiceRecord>(normalizedBaseUrl, `/api/sales-invoices/${id}/validate`, {
        method: "POST",
      }, undefined, authToken),
    getPayments: (query?: Record<string, string | boolean | undefined>) =>
      request<PaymentRecord[]>(normalizedBaseUrl, "/api/payments", undefined, query, authToken),
    createPayment: (payload: Record<string, unknown>) =>
      request<PaymentRecord>(normalizedBaseUrl, "/api/payments", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    getSalesReport: (query?: Record<string, string | boolean | undefined>) =>
      request<SalesReportRecord>(normalizedBaseUrl, "/api/reports/sales", undefined, query, authToken),
    getPurchaseReport: (query?: Record<string, string | boolean | undefined>) =>
      request<PurchaseReportRecord>(normalizedBaseUrl, "/api/reports/purchases", undefined, query, authToken),
    getPaymentReport: (query?: Record<string, string | boolean | undefined>) =>
      request<PaymentReportRecord>(normalizedBaseUrl, "/api/reports/payments", undefined, query, authToken),
    getBalanceReport: () =>
      request<BalanceReportRecord>(normalizedBaseUrl, "/api/reports/balances", undefined, undefined, authToken),
    getAccountingReport: () =>
      request<AccountingReportRecord>(normalizedBaseUrl, "/api/reports/accounting", undefined, undefined, authToken),
    getCompanyProfile: () =>
      request<CompanyProfileRecord>(normalizedBaseUrl, "/api/settings/company-profile", undefined, undefined, authToken),
    updateCompanyProfile: (payload: Record<string, unknown>) =>
      request<CompanyProfileRecord>(normalizedBaseUrl, "/api/settings/company-profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    getFiscalSettings: () =>
      request<FiscalSettingsRecord>(normalizedBaseUrl, "/api/settings/fiscal-settings", undefined, undefined, authToken),
    updateFiscalSettings: (payload: Record<string, unknown>) =>
      request<FiscalSettingsRecord>(normalizedBaseUrl, "/api/settings/fiscal-settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    salesInvoicePdf: (id: string) =>
      requestBlob(normalizedBaseUrl, `/api/sales-invoices/${id}/pdf`, undefined, authToken),
    purchaseInvoicePdf: (id: string) =>
      requestBlob(normalizedBaseUrl, `/api/purchase-invoices/${id}/pdf`, undefined, authToken),
    paymentReceiptPdf: (id: string) =>
      requestBlob(normalizedBaseUrl, `/api/payments/${id}/pdf`, undefined, authToken),
    salesReportExcel: () =>
      requestBlob(normalizedBaseUrl, "/api/reports/sales/export/excel", undefined, authToken),
    purchaseReportExcel: () =>
      requestBlob(normalizedBaseUrl, "/api/reports/purchases/export/excel", undefined, authToken),
    paymentReportExcel: () =>
      requestBlob(normalizedBaseUrl, "/api/reports/payments/export/excel", undefined, authToken),
    getBusinessDocuments: (query?: Record<string, string | boolean | undefined>) =>
      request<BusinessDocumentRecord[]>(normalizedBaseUrl, "/api/business-documents", undefined, query, authToken),
    getDeliveryNoteRegistry: (query?: Record<string, string | boolean | undefined>) =>
      request<DeliveryNoteRegistryResponse>(normalizedBaseUrl, "/api/business-documents/delivery-notes/registry", undefined, query, authToken),
    getBusinessDocument: (id: string) =>
      request<BusinessDocumentRecord>(normalizedBaseUrl, `/api/business-documents/${id}`, undefined, undefined, authToken),
    createBusinessDocument: (payload: Record<string, unknown>) =>
      request<BusinessDocumentRecord>(normalizedBaseUrl, "/api/business-documents", {
        method: "POST",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    updateBusinessDocument: (id: string, payload: Record<string, unknown>) =>
      request<BusinessDocumentRecord>(normalizedBaseUrl, `/api/business-documents/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }, undefined, authToken),
    validateBusinessDocument: (id: string) =>
      request<BusinessDocumentRecord>(normalizedBaseUrl, `/api/business-documents/${id}/validate`, {
        method: "POST",
      }, undefined, authToken),
    cancelBusinessDocument: (id: string) =>
      request<void>(normalizedBaseUrl, `/api/business-documents/${id}/cancel`, {
        method: "POST",
      }, undefined, authToken),
    deleteBusinessDocument: (id: string) =>
      request<void>(normalizedBaseUrl, `/api/business-documents/${id}`, {
        method: "DELETE",
      }, undefined, authToken),
    generateBusinessDocument: (id: string, targetType: string) =>
      request<BusinessDocumentRecord>(normalizedBaseUrl, `/api/business-documents/${id}/generate`, {
        method: "POST",
        body: JSON.stringify({ targetType }),
      }, undefined, authToken),
    businessDocumentPdf: (id: string) =>
      requestBlob(normalizedBaseUrl, `/api/business-documents/${id}/pdf`, undefined, authToken),
    getAccountLedger: (query?: Record<string, string | boolean | undefined>) =>
      request<AccountLedgerEntryRecord[]>(normalizedBaseUrl, "/api/account-ledger", undefined, query, authToken),
    getAuditLogs: (filters?: AuditLogQueryFilters) =>
      request<AuditLogsResponse>(normalizedBaseUrl, "/api/audit-logs", undefined, filters as Record<string, string | number | boolean | undefined>, authToken),
    getAuditLogById: (id: string) =>
      request<AuditLogRecord>(normalizedBaseUrl, `/api/audit-logs/${id}`, undefined, undefined, authToken),
    exportPdf: () =>
      requestBlob(normalizedBaseUrl, "/api/reports/overview/export/pdf", undefined, authToken),
    exportExcel: () =>
      requestBlob(normalizedBaseUrl, "/api/reports/overview/export/excel", undefined, authToken),
  };
}

export interface AuditLogRecord {
  id: string;
  userId: string | null;
  userFullName: string | null;
  userEmail: string | null;
  clientIp: string | null;
  clientHost: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  entityLabel: string | null;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  details: string | null;
  createdAt: string;
}

export interface AuditLogsResponse {
  items: AuditLogRecord[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AuditLogQueryFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  action?: string;
  entityType?: string;
  userId?: string;
  clientHost?: string;
  dateFrom?: string;
  dateTo?: string;
}
