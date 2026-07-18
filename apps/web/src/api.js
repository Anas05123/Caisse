export const defaultApiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";
function normalizeApiBase(baseUrl) {
    return baseUrl.replace(/\/$/, "");
}
function buildUrl(baseUrl, path, query) {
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
async function request(baseUrl, path, init, query, authToken) {
    const response = await fetch(buildUrl(baseUrl, path, query), {
        headers: {
            "Content-Type": "application/json",
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
            ...(init?.headers ?? {}),
        },
        ...init,
    });
    if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(errorBody || `Request failed: ${response.status}`);
    }
    if (response.status === 204) {
        return undefined;
    }
    return response.json();
}
export function createApi(baseUrl, authToken) {
    const normalizedBaseUrl = normalizeApiBase(baseUrl);
    return {
        getHealth: () => request(normalizedBaseUrl, "/health"),
        login: (payload) => request(normalizedBaseUrl, "/api/auth/login", {
            method: "POST",
            body: JSON.stringify(payload),
        }),
        getMe: () => request(normalizedBaseUrl, "/api/auth/me", undefined, undefined, authToken),
        logout: () => request(normalizedBaseUrl, "/api/auth/logout", { method: "POST" }, undefined, authToken),
        getDashboardSummary: () => request(normalizedBaseUrl, "/api/dashboard/summary", undefined, undefined, authToken),
        getClients: (search) => request(normalizedBaseUrl, "/api/clients", undefined, { search }, authToken),
        getNextClientCode: () => request(normalizedBaseUrl, "/api/clients/next-code", undefined, undefined, authToken),
        createClient: (payload) => request(normalizedBaseUrl, "/api/clients", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        updateClient: (id, payload) => request(normalizedBaseUrl, `/api/clients/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        deleteClient: (id) => request(normalizedBaseUrl, `/api/clients/${id}`, { method: "DELETE" }, undefined, authToken),
        getSuppliers: (search) => request(normalizedBaseUrl, "/api/suppliers", undefined, { search }, authToken),
        createSupplier: (payload) => request(normalizedBaseUrl, "/api/suppliers", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        updateSupplier: (id, payload) => request(normalizedBaseUrl, `/api/suppliers/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        deleteSupplier: (id) => request(normalizedBaseUrl, `/api/suppliers/${id}`, { method: "DELETE" }, undefined, authToken),
        getRoles: (search) => request(normalizedBaseUrl, "/api/roles", undefined, { search }, authToken),
        createRole: (payload) => request(normalizedBaseUrl, "/api/roles", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        updateRole: (id, payload) => request(normalizedBaseUrl, `/api/roles/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        deleteRole: (id) => request(normalizedBaseUrl, `/api/roles/${id}`, { method: "DELETE" }, undefined, authToken),
        getUsers: (search) => request(normalizedBaseUrl, "/api/users", undefined, { search }, authToken),
        createUser: (payload) => request(normalizedBaseUrl, "/api/users", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        updateUser: (id, payload) => request(normalizedBaseUrl, `/api/users/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        getCategories: (search) => request(normalizedBaseUrl, "/api/categories", undefined, { search }, authToken),
        createCategory: (payload) => request(normalizedBaseUrl, "/api/categories", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        updateCategory: (id, payload) => request(normalizedBaseUrl, `/api/categories/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        deleteCategory: (id) => request(normalizedBaseUrl, `/api/categories/${id}`, { method: "DELETE" }, undefined, authToken),
        getWarehouses: (search) => request(normalizedBaseUrl, "/api/warehouses", undefined, { search }, authToken),
        createWarehouse: (payload) => request(normalizedBaseUrl, "/api/warehouses", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        updateWarehouse: (id, payload) => request(normalizedBaseUrl, `/api/warehouses/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        deleteWarehouse: (id) => request(normalizedBaseUrl, `/api/warehouses/${id}`, { method: "DELETE" }, undefined, authToken),
        getProducts: (search) => request(normalizedBaseUrl, "/api/products", undefined, { search }, authToken),
        createProduct: (payload) => request(normalizedBaseUrl, "/api/products", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        importProducts: (payload) => request(normalizedBaseUrl, "/api/products/import", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        updateProduct: (id, payload) => request(normalizedBaseUrl, `/api/products/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        deleteProduct: (id) => request(normalizedBaseUrl, `/api/products/${id}`, { method: "DELETE" }, undefined, authToken),
        exportProductsCsv: () => `${normalizedBaseUrl}/api/products/export/csv${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        getStockLevels: (query) => request(normalizedBaseUrl, "/api/stock-levels", undefined, query, authToken),
        getStockMovements: (query) => request(normalizedBaseUrl, "/api/stock-movements", undefined, query, authToken),
        adjustStock: (payload) => request(normalizedBaseUrl, "/api/stock-adjustments", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        getPaymentMethods: () => request(normalizedBaseUrl, "/api/payment-methods", undefined, undefined, authToken),
        getPurchaseInvoices: (query) => request(normalizedBaseUrl, "/api/purchase-invoices", undefined, query, authToken),
        getPurchaseInvoice: (id) => request(normalizedBaseUrl, `/api/purchase-invoices/${id}`, undefined, undefined, authToken),
        createPurchaseInvoice: (payload) => request(normalizedBaseUrl, "/api/purchase-invoices", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        validatePurchaseInvoice: (id) => request(normalizedBaseUrl, `/api/purchase-invoices/${id}/validate`, {
            method: "POST",
        }, undefined, authToken),
        getSalesInvoices: (query) => request(normalizedBaseUrl, "/api/sales-invoices", undefined, query, authToken),
        createSalesInvoice: (payload) => request(normalizedBaseUrl, "/api/sales-invoices", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        validateSalesInvoice: (id) => request(normalizedBaseUrl, `/api/sales-invoices/${id}/validate`, {
            method: "POST",
        }, undefined, authToken),
        getPayments: (query) => request(normalizedBaseUrl, "/api/payments", undefined, query, authToken),
        createPayment: (payload) => request(normalizedBaseUrl, "/api/payments", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        getSalesReport: (query) => request(normalizedBaseUrl, "/api/reports/sales", undefined, query, authToken),
        getPurchaseReport: (query) => request(normalizedBaseUrl, "/api/reports/purchases", undefined, query, authToken),
        getPaymentReport: (query) => request(normalizedBaseUrl, "/api/reports/payments", undefined, query, authToken),
        getBalanceReport: () => request(normalizedBaseUrl, "/api/reports/balances", undefined, undefined, authToken),
        getAccountingReport: () => request(normalizedBaseUrl, "/api/reports/accounting", undefined, undefined, authToken),
        getCompanyProfile: () => request(normalizedBaseUrl, "/api/settings/company-profile", undefined, undefined, authToken),
        updateCompanyProfile: (payload) => request(normalizedBaseUrl, "/api/settings/company-profile", {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        getFiscalSettings: () => request(normalizedBaseUrl, "/api/settings/fiscal-settings", undefined, undefined, authToken),
        updateFiscalSettings: (payload) => request(normalizedBaseUrl, "/api/settings/fiscal-settings", {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        salesInvoicePdf: (id) => `${normalizedBaseUrl}/api/sales-invoices/${id}/pdf${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        purchaseInvoicePdf: (id) => `${normalizedBaseUrl}/api/purchase-invoices/${id}/pdf${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        paymentReceiptPdf: (id) => `${normalizedBaseUrl}/api/payments/${id}/pdf${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        salesReportExcel: () => `${normalizedBaseUrl}/api/reports/sales/export/excel${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        purchaseReportExcel: () => `${normalizedBaseUrl}/api/reports/purchases/export/excel${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        paymentReportExcel: () => `${normalizedBaseUrl}/api/reports/payments/export/excel${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        getBusinessDocuments: (query) => request(normalizedBaseUrl, "/api/business-documents", undefined, query, authToken),
        getDeliveryNoteRegistry: (query) => request(normalizedBaseUrl, "/api/business-documents/delivery-notes/registry", undefined, query, authToken),
        getBusinessDocument: (id) => request(normalizedBaseUrl, `/api/business-documents/${id}`, undefined, undefined, authToken),
        createBusinessDocument: (payload) => request(normalizedBaseUrl, "/api/business-documents", {
            method: "POST",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        updateBusinessDocument: (id, payload) => request(normalizedBaseUrl, `/api/business-documents/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        }, undefined, authToken),
        validateBusinessDocument: (id) => request(normalizedBaseUrl, `/api/business-documents/${id}/validate`, {
            method: "POST",
        }, undefined, authToken),
        cancelBusinessDocument: (id) => request(normalizedBaseUrl, `/api/business-documents/${id}/cancel`, {
            method: "POST",
        }, undefined, authToken),
        deleteBusinessDocument: (id) => request(normalizedBaseUrl, `/api/business-documents/${id}`, {
            method: "DELETE",
        }, undefined, authToken),
        generateBusinessDocument: (id, targetType) => request(normalizedBaseUrl, `/api/business-documents/${id}/generate`, {
            method: "POST",
            body: JSON.stringify({ targetType }),
        }, undefined, authToken),
        businessDocumentPdf: (id) => `${normalizedBaseUrl}/api/business-documents/${id}/pdf${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        getAccountLedger: (query) => request(normalizedBaseUrl, "/api/account-ledger", undefined, query, authToken),
        exportPdf: () => `${normalizedBaseUrl}/api/reports/overview/export/pdf${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
        exportExcel: () => `${normalizedBaseUrl}/api/reports/overview/export/excel${authToken ? `?authToken=${encodeURIComponent(authToken)}` : ""}`,
    };
}
