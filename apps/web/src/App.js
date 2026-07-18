import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
// @ts-nocheck
import { useEffect, useMemo, useRef, useState } from "react";
import { createApi, defaultApiBaseUrl } from "./api";
import "./styles.css";
const SESSION_KEY = "grossiste_session";
const floatingWindowDefaults = {
    "document-editor": { x: 0, y: 0 },
    "client-editor": { x: 42, y: 18 },
    "client-details": { x: 78, y: 30 },
    "supplier-editor": { x: 56, y: 24 },
    "product-editor": { x: 66, y: 28 },
};
const defaultRuntime = {
    isDesktop: false,
    apiBaseUrl: defaultApiBaseUrl,
    platform: "browser",
    version: "dev",
};
const navItems = [
    { key: "dashboard", label: "Dashboard", icon: "dashboard" },
    { key: "accounting", label: "Accounting", icon: "accounting" },
    { key: "clients", label: "Clients", icon: "clients" },
    { key: "suppliers", label: "Suppliers", icon: "suppliers" },
    { key: "products", label: "Products", icon: "products" },
    { key: "purchases", label: "Purchases", icon: "purchases" },
    { key: "sales", label: "Sales", icon: "sales" },
    { key: "payments", label: "Payments", icon: "payments" },
    { key: "stock", label: "Stock", icon: "stock" },
    { key: "documents", label: "Documents", icon: "documents" },
    { key: "reports", label: "Reports", icon: "reports" },
    { key: "settings", label: "Settings", icon: "settings-nav" },
    { key: "categories", label: "Categories", icon: "categories" },
    { key: "warehouses", label: "Warehouses", icon: "warehouses" },
    { key: "roles", label: "Roles", icon: "roles" },
    { key: "users", label: "Users", icon: "users-nav" },
];
function createEmptyClientAddress() {
    return {
        id: "",
        label: "",
        addressLine1: "",
        addressLine2: "",
        city: "",
        country: "Tunisie",
        phone: "",
        email: "",
        isPrimary: false,
    };
}
function createEmptyClientContact() {
    return {
        id: "",
        fullName: "",
        roleLabel: "",
        phone: "",
        email: "",
        notes: "",
    };
}
function createEmptyClient() {
    return {
        code: "",
        companyName: "",
        contactPerson: "",
        familyLabel: "",
        zoneLabel: "",
        priceCategoryLabel: "Normal",
        phone: "",
        fax: "",
        email: "",
        website: "",
        address: "",
        city: "",
        region: "",
        taxRegistration: "",
        creditLimit: "0",
        currentBalance: "0",
        paymentTerms: "",
        notes: "",
        isActive: true,
        isBlocked: false,
        paymentDueDays: "0",
        deliveryDueDays: "0",
        extraDiscountRate: "0",
        openingBalance: "0",
        withholdingRate: "0",
        taxLabel: "",
        stampFiscalEnabled: false,
        vatExempt: false,
        vatLiabilityStatus: "ASSUJETTI",
        exemptionNumber: "",
        exemptionValidUntil: "",
        allowTemporaryGlobalPrice: false,
        comment: "",
        logoUrl: "",
        addresses: [createEmptyClientAddress()],
        contacts: [createEmptyClientContact()],
    };
}
function mapClientToForm(item) {
    return {
        code: item.code,
        companyName: item.companyName,
        contactPerson: item.contactPerson ?? "",
        familyLabel: item.familyLabel ?? "",
        zoneLabel: item.zoneLabel ?? "",
        priceCategoryLabel: item.priceCategoryLabel ?? "",
        phone: item.phone ?? "",
        fax: item.fax ?? "",
        email: item.email ?? "",
        website: item.website ?? "",
        address: item.address ?? "",
        city: item.city ?? "",
        region: item.region ?? "",
        taxRegistration: item.taxRegistration ?? "",
        creditLimit: String(item.creditLimit),
        currentBalance: String(item.currentBalance),
        paymentTerms: item.paymentTerms ?? "",
        notes: item.notes ?? "",
        isActive: item.isActive,
        isBlocked: item.isBlocked,
        paymentDueDays: String(item.paymentDueDays),
        deliveryDueDays: String(item.deliveryDueDays),
        extraDiscountRate: String(item.extraDiscountRate),
        openingBalance: String(item.openingBalance),
        withholdingRate: String(item.withholdingRate),
        taxLabel: item.taxLabel ?? "",
        stampFiscalEnabled: item.stampFiscalEnabled,
        vatExempt: item.vatExempt,
        vatLiabilityStatus: item.vatLiabilityStatus,
        exemptionNumber: item.exemptionNumber ?? "",
        exemptionValidUntil: item.exemptionValidUntil ? item.exemptionValidUntil.slice(0, 10) : "",
        allowTemporaryGlobalPrice: item.allowTemporaryGlobalPrice,
        comment: item.comment ?? "",
        logoUrl: item.logoUrl ?? "",
        addresses: item.addresses.length > 0
            ? item.addresses.map((address) => ({
                ...address,
                label: address.label ?? "",
                addressLine2: address.addressLine2 ?? "",
                city: address.city ?? "",
                country: address.country ?? "Tunisie",
                phone: address.phone ?? "",
                email: address.email ?? "",
            }))
            : [createEmptyClientAddress()],
        contacts: item.contacts.length > 0
            ? item.contacts.map((contact) => ({
                ...contact,
                roleLabel: contact.roleLabel ?? "",
                phone: contact.phone ?? "",
                email: contact.email ?? "",
                notes: contact.notes ?? "",
            }))
            : [createEmptyClientContact()],
    };
}
function normalizeClientCodeValue(value) {
    return value && /^[0-9]+$/.test(value) ? value : "41100000";
}
const emptySupplier = {
    code: "",
    companyName: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    region: "",
    taxRegistration: "",
    paymentTerms: "",
    currentBalance: "0",
    notes: "",
    isActive: true,
};
const emptyCategory = { code: "", name: "", description: "", isActive: true };
const emptyWarehouse = { code: "", name: "", location: "", notes: "", isActive: true };
const emptyRole = { code: "", name: "", description: "" };
const emptyUser = { fullName: "", email: "", password: "", roleId: "", isActive: true };
const emptyProduct = {
    code: "",
    barcode: "",
    name: "",
    description: "",
    categoryId: "",
    unitLabel: "pcs",
    packagingFormat: "",
    purchasePrice: "0",
    wholesalePrice: "0",
    retailPrice: "0",
    reorderPoint: "0",
    taxRate: "0",
    isActive: true,
};
const emptyAdjustment = { productId: "", warehouseId: "", quantityDelta: "", type: "ADJUSTMENT_IN", notes: "" };
function currentDateValue() {
    return new Date().toISOString().slice(0, 10);
}
function mapSupplierToForm(item) {
    return {
        code: item.code,
        companyName: item.companyName,
        contactPerson: item.contactPerson ?? "",
        phone: item.phone ?? "",
        email: item.email ?? "",
        address: item.address ?? "",
        city: item.city ?? "",
        region: item.region ?? "",
        taxRegistration: item.taxRegistration ?? "",
        paymentTerms: item.paymentTerms ?? "",
        currentBalance: String(item.currentBalance),
        notes: item.notes ?? "",
        isActive: item.isActive,
    };
}
function mapProductToForm(item) {
    return {
        code: item.code,
        barcode: item.barcode ?? "",
        name: item.name,
        description: item.description ?? "",
        categoryId: item.categoryId,
        unitLabel: item.unitLabel,
        packagingFormat: item.packagingFormat ?? "",
        purchasePrice: String(item.purchasePrice),
        wholesalePrice: String(item.wholesalePrice),
        retailPrice: String(item.retailPrice ?? 0),
        reorderPoint: String(item.reorderPoint),
        taxRate: String(item.taxRate),
        isActive: item.isActive,
    };
}
const emptyInvoiceLine = {
    entryCode: "",
    productId: "",
    quantity: "1",
    unitPrice: "0",
    discountAmount: "0",
    taxRate: "0",
};
function createPurchaseForm() {
    return {
        supplierId: "",
        warehouseId: "",
        issueDate: currentDateValue(),
        dueDate: "",
        status: "POSTED",
        notes: "",
        items: [{ ...emptyInvoiceLine }],
    };
}
function createSalesForm() {
    return {
        clientId: "",
        warehouseId: "",
        issueDate: currentDateValue(),
        dueDate: "",
        status: "POSTED",
        deliveryStatus: "DELIVERED",
        notes: "",
        items: [{ ...emptyInvoiceLine }],
    };
}
function mapPurchaseInvoiceToForm(invoice) {
    return {
        supplierId: invoice.supplierId,
        warehouseId: invoice.warehouseId,
        issueDate: invoice.issueDate.slice(0, 10),
        dueDate: invoice.dueDate ? invoice.dueDate.slice(0, 10) : "",
        status: invoice.status,
        notes: invoice.notes ?? "",
        items: invoice.items.length > 0
            ? invoice.items.map((line) => ({
                entryCode: line.productCode,
                productId: line.productId,
                quantity: String(line.quantity),
                unitPrice: String(line.unitPrice),
                discountAmount: String(line.discountAmount),
                taxRate: String(line.taxRate),
            }))
            : [{ ...emptyInvoiceLine }],
    };
}
function mapSalesInvoiceToForm(invoice) {
    return {
        clientId: invoice.clientId,
        warehouseId: invoice.warehouseId,
        issueDate: invoice.issueDate.slice(0, 10),
        dueDate: invoice.dueDate ? invoice.dueDate.slice(0, 10) : "",
        status: invoice.status,
        deliveryStatus: invoice.deliveryStatus,
        notes: invoice.notes ?? "",
        items: invoice.items.length > 0
            ? invoice.items.map((line) => ({
                entryCode: line.productCode,
                productId: line.productId,
                quantity: String(line.quantity),
                unitPrice: String(line.unitPrice),
                discountAmount: String(line.discountAmount),
                taxRate: String(line.taxRate),
            }))
            : [{ ...emptyInvoiceLine }],
    };
}
function createPaymentForm() {
    return {
        direction: "INBOUND",
        paymentMethodId: "",
        clientId: "",
        supplierId: "",
        salesInvoiceId: "",
        purchaseInvoiceId: "",
        paymentDate: currentDateValue(),
        amount: "0",
        notes: "",
    };
}
function createDeliveryNoteRegistryFilters() {
    return {
        search: "",
        dateFrom: "",
        dateTo: "",
        settlementStatus: "",
    };
}
const documentTypeOptions = [
    { value: "QUOTATION", label: "Devis" },
    { value: "CLIENT_ORDER", label: "Bon de Commande Client" },
    { value: "DELIVERY_NOTE", label: "Bon de Livraison" },
    { value: "SALES_INVOICE", label: "Facture" },
    { value: "PROFORMA_INVOICE", label: "Facture Proforma" },
    { value: "CREDIT_NOTE", label: "Facture d'avoir" },
    { value: "SUPPLIER_ORDER", label: "Commande Fournisseur" },
    { value: "GOODS_RECEIPT", label: "Bon de Reception" },
    { value: "SUPPLIER_INVOICE", label: "Facture Fournisseur" },
];
const deliveryNoteTaxRates = [0, 10, 16, 22];
function createDocumentForm(type = "QUOTATION") {
    return {
        type,
        issueDate: currentDateValue(),
        dueDate: "",
        clientId: "",
        supplierId: "",
        warehouseId: "",
        notes: "",
        lines: [{ ...emptyInvoiceLine }],
    };
}
function nextDeliveryTaxRate(currentRate) {
    const currentIndex = deliveryNoteTaxRates.findIndex((rate) => rate === currentRate);
    return deliveryNoteTaxRates[(currentIndex + 1 + deliveryNoteTaxRates.length) % deliveryNoteTaxRates.length];
}
function readLaunchParamsFromLocation() {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("section");
    const documentId = params.get("documentId");
    const preview = params.get("preview") === "1";
    const mode = params.get("mode") === "edit" ? "edit" : "view";
    const newDocument = params.get("newDocument") === "1";
    const documentType = params.get("documentType") || "DELIVERY_NOTE";
    const standalone = params.get("standalone") === "1";
    const requestedView = params.get("view");
    const view = requestedView === "new" || requestedView === "edit" || requestedView === "view" ? requestedView : "overview";
    const entityId = params.get("entityId");
    return {
        section: requested && navItems.some((item) => item.key === requested) ? requested : "dashboard",
        documentId: documentId && documentId.trim().length > 0 ? documentId : null,
        preview,
        mode,
        newDocument,
        documentType,
        standalone,
        view,
        entityId: entityId && entityId.trim().length > 0 ? entityId : null,
    };
}
function buildDashboardHash(route) {
    const parts = ["dashboard", route.section];
    if (route.view !== "overview") {
        parts.push(route.view);
    }
    if (route.entityId) {
        parts.push(route.entityId);
    }
    else if (route.section === "documents" && route.view === "new" && route.documentType) {
        parts.push(route.documentType);
    }
    return `#/${parts.join("/")}`;
}
function readDashboardRouteFromHash(defaultSection) {
    const hash = window.location.hash.replace(/^#\/?/, "");
    if (!hash) {
        return {
            section: defaultSection,
            view: "overview",
            entityId: null,
            documentType: null,
        };
    }
    const segments = hash.split("/").filter(Boolean);
    const section = segments[1] && navItems.some((item) => item.key === segments[1]) ? segments[1] : defaultSection;
    const rawView = segments[2];
    const view = rawView === "new" || rawView === "edit" || rawView === "view" ? rawView : "overview";
    const entityId = view === "edit" || view === "view" ? segments[3] ?? null : null;
    const documentType = section === "documents" && view === "new" ? segments[3] ?? segments[2] ?? null : null;
    return {
        section,
        view,
        entityId,
        documentType,
    };
}
const emptyCompanyProfile = {
    companyName: "",
    tradeName: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
    postalCode: "",
    country: "Tunisie",
    phone: "",
    email: "",
    website: "",
    taxRegistration: "",
    registerNumber: "",
    defaultWarehouseId: "",
};
const emptyFiscalSettings = {
    currencyCode: "TND",
    localeCode: "fr-TN",
    defaultVatRate: "19",
    reducedVatRate: "13",
    superReducedVatRate: "7",
    fodecEnabled: false,
    fodecRate: "0",
    stampDutyEnabled: true,
    stampDutyAmount: "1",
    quotationValidityDays: "15",
    paymentTermsDays: "30",
    invoicePrefix: "FV",
    deliveryPrefix: "BL",
    supplierInvoicePrefix: "FA",
    quotationPrefix: "DV",
    purchaseOrderPrefix: "BCF",
    clientOrderPrefix: "BCC",
};
const launcherTiles = [
    { key: "products", title: "Article", subtitle: "Catalogue et tarifs" },
    { key: "accounting", title: "Comptabilite", subtitle: "TVA, echeances, aged balance" },
    { key: "documents", title: "Documents", subtitle: "Devis, BL, facture" },
    { key: "purchases", title: "Documents Achat", subtitle: "Commande, reception, FA" },
    { key: "sales", title: "Documents Vente", subtitle: "Commande, BL, facture" },
    { key: "suppliers", title: "Fournisseur", subtitle: "Compte et historique" },
    { key: "clients", title: "Client", subtitle: "Compte et encours" },
    { key: "payments", title: "Reglements", subtitle: "Encaissements / decaissements" },
    { key: "stock", title: "Stock", subtitle: "Mouvements et depot" },
    { key: "reports", title: "Tableau de Bord", subtitle: "Analyses et exports" },
    { key: "settings", title: "Parametres", subtitle: "Societe, fiscalite, prefixes" },
];
let activeLocaleCode = "fr-TN";
let activeCurrencyCode = "TND";
function configureMoneyFormat(localeCode, currencyCode) {
    activeLocaleCode = localeCode || "fr-TN";
    activeCurrencyCode = currencyCode || "TND";
}
function money(value) {
    return new Intl.NumberFormat(activeLocaleCode, { style: "currency", currency: activeCurrencyCode }).format(value);
}
function formatBusinessDate(value) {
    if (!value) {
        return "--/--/----";
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }
    return date.toLocaleDateString("fr-TN");
}
function Icon(props) {
    const common = {
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round",
    };
    switch (props.name) {
        case "new":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M12 5v14M5 12h14" }) });
        case "save":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M5 4h11l3 3v13H5z" }), _jsx("path", { ...common, d: "M8 4v6h8V4M8 20v-6h8v6" })] });
        case "delete":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M4 7h16M9 7V4h6v3M8 7l1 13h6l1-13" }) });
        case "print":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M7 9V4h10v5M7 17H5V10h14v7h-2M7 14h10v6H7z" }) });
        case "open":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M14 5h5v5" }), _jsx("path", { ...common, d: "M10 14 19 5" }), _jsx("path", { ...common, d: "M19 14v5H5V5h5" })] });
        case "edit":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "m4 20 4.5-1 9-9-3.5-3.5-9 9L4 20Z" }), _jsx("path", { ...common, d: "m13 7 3.5 3.5" })] });
        case "export":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M12 14V4" }), _jsx("path", { ...common, d: "m8 8 4-4 4 4" }), _jsx("path", { ...common, d: "M5 19h14" })] });
        case "search":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("circle", { ...common, cx: "11", cy: "11", r: "6" }), _jsx("path", { ...common, d: "m20 20-4.2-4.2" })] });
        case "barcode":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M5 6v12M8 6v12M12 6v12M15 6v12M18 6v12" }), _jsx("path", { ...common, d: "M4 18h16" })] });
        case "import":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M12 4v10" }), _jsx("path", { ...common, d: "m8 10 4 4 4-4" }), _jsx("path", { ...common, d: "M5 19h14" })] });
        case "prev":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "m15 18-6-6 6-6" }) });
        case "next":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "m9 6 6 6-6 6" }) });
        case "validate":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "m5 12 4 4 10-10" }) });
        case "unlock":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M8 11V8a4 4 0 1 1 8 0v3" }), _jsx("rect", { ...common, x: "6", y: "11", width: "12", height: "9", rx: "2" }), _jsx("path", { ...common, d: "M12 14v3" })] });
        case "cancel":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M6 6l12 12M18 6 6 18" }) });
        case "history":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M3 12a9 9 0 1 0 3-6.7" }), _jsx("path", { ...common, d: "M3 4v5h5M12 8v5l3 2" })] });
        case "chain":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M10 13a4 4 0 0 1 0-6l2-2a4 4 0 1 1 6 6l-1 1" }), _jsx("path", { ...common, d: "M14 11a4 4 0 0 1 0 6l-2 2a4 4 0 1 1-6-6l1-1" })] });
        case "invoice":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M6 3h9l3 3v15l-3-1-3 1-3-1-3 1z" }), _jsx("path", { ...common, d: "M9 10h6M9 14h6" })] });
        case "add-line":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M4 7h8M4 12h8M4 17h8M18 10v8M14 14h8" }) });
        case "remove-line":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M4 7h8M4 12h8M4 17h8M14 14h8" }) });
        case "duplicate":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M9 9h10v10H9z" }), _jsx("path", { ...common, d: "M5 15H4V5h10v1" })] });
        case "discount":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M19 5 5 19M7 7h.01M17 17h.01" }), _jsx("circle", { ...common, cx: "7", cy: "7", r: "2" }), _jsx("circle", { ...common, cx: "17", cy: "17", r: "2" })] });
        case "tax":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M4 6h16M7 6v12M17 6v12M4 18h16M10 10h4M10 14h4" }) });
        case "package":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "m12 3 8 4-8 4-8-4 8-4ZM4 7v10l8 4 8-4V7" }), _jsx("path", { ...common, d: "M12 11v10" })] });
        case "close":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M6 6l12 12M18 6 6 18" }) });
        case "zoom-in":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("circle", { ...common, cx: "11", cy: "11", r: "6" }), _jsx("path", { ...common, d: "M11 8v6M8 11h6M20 20l-4.2-4.2" })] });
        case "zoom-out":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("circle", { ...common, cx: "11", cy: "11", r: "6" }), _jsx("path", { ...common, d: "M8 11h6M20 20l-4.2-4.2" })] });
        case "dashboard":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" }) });
        case "accounting":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M6 4h12v16H6z" }), _jsx("path", { ...common, d: "M9 8h6M9 12h6M9 16h3" }), _jsx("path", { ...common, d: "M15 16h2" })] });
        case "clients":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("circle", { ...common, cx: "12", cy: "8", r: "3.5" }), _jsx("path", { ...common, d: "M5 19a7 7 0 0 1 14 0" })] });
        case "suppliers":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M4 10h11v9H4zM15 13h3l2 2v4h-5zM7 10V7h5v3" }), _jsx("circle", { ...common, cx: "8", cy: "19", r: "1.5" }), _jsx("circle", { ...common, cx: "17", cy: "19", r: "1.5" })] });
        case "products":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "m12 3 8 4-8 4-8-4 8-4ZM4 7v10l8 4 8-4V7" }), _jsx("path", { ...common, d: "M12 11v10" })] });
        case "purchases":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M4 6h16v12H4z" }), _jsx("path", { ...common, d: "M8 10h8M8 14h5" }), _jsx("path", { ...common, d: "M16 3v6" }), _jsx("path", { ...common, d: "M13 6h6" })] });
        case "sales":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M4 6h16v12H4z" }), _jsx("path", { ...common, d: "M8 10h8M8 14h5" }), _jsx("path", { ...common, d: "M16 21v-6" }), _jsx("path", { ...common, d: "M13 18h6" })] });
        case "payments":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M3 7h18v10H3z" }), _jsx("path", { ...common, d: "M7 12h10" }), _jsx("path", { ...common, d: "M12 9v6" })] });
        case "stock":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M5 19V8l7-4 7 4v11" }), _jsx("path", { ...common, d: "M9 19v-6h6v6" })] });
        case "documents":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M6 3h9l3 3v15H6z" }), _jsx("path", { ...common, d: "M9 10h6M9 14h6M9 18h4" })] });
        case "reports":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M5 19V5" }), _jsx("path", { ...common, d: "M5 19h14" }), _jsx("path", { ...common, d: "M9 16v-4M13 16V8M17 16v-6" })] });
        case "settings-nav":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("circle", { ...common, cx: "12", cy: "12", r: "3" }), _jsx("path", { ...common, d: "M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 1 1-4 0v-.2a1 1 0 0 0-.6-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 1 1 0-4h.2a1 1 0 0 0 .9-.6 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2 1 1 0 0 0 .6-.9V4a2 2 0 1 1 4 0v.2a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1 1 1 0 0 0 .9.6H20a2 2 0 1 1 0 4h-.2a1 1 0 0 0-.4 1.8" })] });
        case "categories":
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("path", { ...common, d: "M4 6h7v5H4zM13 6h7v5h-7zM4 13h7v5H4zM13 13h7v5h-7z" }) });
        case "warehouses":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M3 10 12 4l9 6v10H3z" }), _jsx("path", { ...common, d: "M7 20v-6h10v6" })] });
        case "roles":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("path", { ...common, d: "M12 3 4 7v5c0 5 3.4 7.7 8 9 4.6-1.3 8-4 8-9V7l-8-4Z" }), _jsx("path", { ...common, d: "m9.5 12 1.7 1.7 3.3-3.4" })] });
        case "users-nav":
            return _jsxs("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: [_jsx("circle", { ...common, cx: "9", cy: "8", r: "3" }), _jsx("path", { ...common, d: "M3 19a6 6 0 0 1 12 0" }), _jsx("path", { ...common, d: "M17 8h4M19 6v4" })] });
        default:
            return _jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", children: _jsx("circle", { ...common, cx: "12", cy: "12", r: "8" }) });
    }
}
function Field(props) {
    return (_jsxs("label", { className: "field", children: [_jsx("span", { children: props.label }), _jsx("input", { type: props.type ?? "text", value: props.value, disabled: props.disabled, readOnly: props.readOnly, onChange: (event) => props.onChange(event.target.value) })] }));
}
function ToggleField(props) {
    return (_jsxs("label", { className: "field", children: [_jsx("span", { children: props.label }), _jsxs("select", { value: props.value ? "active" : "inactive", disabled: props.disabled, onChange: (event) => props.onChange(event.target.value === "active"), children: [_jsx("option", { value: "active", children: "Active" }), _jsx("option", { value: "inactive", children: "Inactive" })] })] }));
}
function readStoredSession() {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    }
    catch {
        return null;
    }
}
function writeStoredSession(session) {
    if (!session) {
        localStorage.removeItem(SESSION_KEY);
        return;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}
function App() {
    const [launchParams] = useState(() => readLaunchParamsFromLocation());
    const initialRoute = useMemo(() => {
        if (launchParams.standalone && launchParams.view !== "overview") {
            return {
                section: launchParams.section,
                view: launchParams.view,
                entityId: launchParams.entityId ?? launchParams.documentId,
                documentType: launchParams.documentType,
            };
        }
        if (window.location.hash) {
            return readDashboardRouteFromHash(launchParams.section);
        }
        if (launchParams.newDocument) {
            return {
                section: "documents",
                view: "new",
                entityId: null,
                documentType: launchParams.documentType,
            };
        }
        if (launchParams.documentId) {
            return {
                section: "documents",
                view: launchParams.mode === "edit" ? "edit" : "view",
                entityId: launchParams.documentId,
                documentType: null,
            };
        }
        return {
            section: launchParams.section,
            view: "overview",
            entityId: null,
            documentType: null,
        };
    }, [launchParams]);
    const [runtime, setRuntime] = useState(defaultRuntime);
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authLoading, setAuthLoading] = useState(false);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [serverUrl, setServerUrl] = useState(defaultApiBaseUrl);
    const [route, setRoute] = useState(initialRoute);
    const [search, setSearch] = useState("");
    const [loginEmail, setLoginEmail] = useState("admin@grossiste.local");
    const [loginPassword, setLoginPassword] = useState("55");
    const [dashboard, setDashboard] = useState(null);
    const [accountingReport, setAccountingReport] = useState(null);
    const [salesReport, setSalesReport] = useState(null);
    const [purchaseReport, setPurchaseReport] = useState(null);
    const [paymentReport, setPaymentReport] = useState(null);
    const [balanceReport, setBalanceReport] = useState(null);
    const [businessDocuments, setBusinessDocuments] = useState([]);
    const [accountLedger, setAccountLedger] = useState([]);
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [purchaseInvoices, setPurchaseInvoices] = useState([]);
    const [salesInvoices, setSalesInvoices] = useState([]);
    const [payments, setPayments] = useState([]);
    const [roles, setRoles] = useState([]);
    const [users, setUsers] = useState([]);
    const [clients, setClients] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [categories, setCategories] = useState([]);
    const [warehouses, setWarehouses] = useState([]);
    const [products, setProducts] = useState([]);
    const [stockLevels, setStockLevels] = useState([]);
    const [stockMovements, setStockMovements] = useState([]);
    const [companyProfile, setCompanyProfile] = useState(null);
    const [fiscalSettings, setFiscalSettings] = useState(null);
    const [clientForm, setClientForm] = useState(createEmptyClient);
    const [clientTab, setClientTab] = useState("details");
    const [showClientEditor, setShowClientEditor] = useState(false);
    const [showClientDetails, setShowClientDetails] = useState(false);
    const [clientWorkspaceId, setClientWorkspaceId] = useState(null);
    const [productImportOpen, setProductImportOpen] = useState(false);
    const [productImportRows, setProductImportRows] = useState([]);
    const [productImportResult, setProductImportResult] = useState(null);
    const [supplierForm, setSupplierForm] = useState(emptySupplier);
    const [categoryForm, setCategoryForm] = useState(emptyCategory);
    const [warehouseForm, setWarehouseForm] = useState(emptyWarehouse);
    const [roleForm, setRoleForm] = useState(emptyRole);
    const [userForm, setUserForm] = useState(emptyUser);
    const [productForm, setProductForm] = useState(emptyProduct);
    const [adjustmentForm, setAdjustmentForm] = useState(emptyAdjustment);
    const [purchaseForm, setPurchaseForm] = useState(createPurchaseForm);
    const [salesForm, setSalesForm] = useState(createSalesForm);
    const [paymentForm, setPaymentForm] = useState(createPaymentForm);
    const [documentForm, setDocumentForm] = useState(() => createDocumentForm());
    const [selectedDocumentId, setSelectedDocumentId] = useState(null);
    const [selectedDocumentLineIndex, setSelectedDocumentLineIndex] = useState(0);
    const [showDocumentEditor, setShowDocumentEditor] = useState(Boolean(launchParams.documentId || launchParams.newDocument));
    const [showDocumentHistory, setShowDocumentHistory] = useState(false);
    const [showDocumentChain, setShowDocumentChain] = useState(false);
    const [showDocumentLookup, setShowDocumentLookup] = useState(false);
    const [documentValidationUserId, setDocumentValidationUserId] = useState("");
    const [documentValidationPassword, setDocumentValidationPassword] = useState("");
    const [documentValidationLoading, setDocumentValidationLoading] = useState(false);
    const [documentEditAuthorized, setDocumentEditAuthorized] = useState(false);
    const [documentAuthorizedByName, setDocumentAuthorizedByName] = useState(null);
    const [documentAuthorizedUserId, setDocumentAuthorizedUserId] = useState(null);
    const [documentAuthorizationToken, setDocumentAuthorizationToken] = useState(null);
    const [showPrintPreview, setShowPrintPreview] = useState(false);
    const [printPreviewSource, setPrintPreviewSource] = useState(null);
    const [pendingPurchasePreviewId, setPendingPurchasePreviewId] = useState(null);
    const [pendingSalesPreviewId, setPendingSalesPreviewId] = useState(null);
    const [deliveryNoteRegistry, setDeliveryNoteRegistry] = useState({ items: [], totals: { count: 0, subtotal: 0, taxAmount: 0, totalAmount: 0 } });
    const [deliveryNoteFilterForm, setDeliveryNoteFilterForm] = useState(createDeliveryNoteRegistryFilters);
    const previousDocumentIdRef = useRef(null);
    const previousDocumentTypeRef = useRef(documentForm.type);
    const [deliveryNoteFilters, setDeliveryNoteFilters] = useState(createDeliveryNoteRegistryFilters);
    const [deliveryNoteSortField, setDeliveryNoteSortField] = useState("issueDate");
    const [deliveryNoteSortDirection, setDeliveryNoteSortDirection] = useState("desc");
    const [printPageIndex, setPrintPageIndex] = useState(0);
    const [printCopies, setPrintCopies] = useState("1");
    const [printOrientation, setPrintOrientation] = useState("portrait");
    const [printZoom, setPrintZoom] = useState(1);
    const [selectorModal, setSelectorModal] = useState(null);
    const [selectorSearch, setSelectorSearch] = useState("");
    const [floatingWindows, setFloatingWindows] = useState({
        "document-editor": { ...floatingWindowDefaults["document-editor"], z: 70 },
        "client-editor": { ...floatingWindowDefaults["client-editor"], z: 71 },
        "client-details": { ...floatingWindowDefaults["client-details"], z: 72 },
        "supplier-editor": { ...floatingWindowDefaults["supplier-editor"], z: 73 },
        "product-editor": { ...floatingWindowDefaults["product-editor"], z: 74 },
    });
    const [purchaseSelectedLineIndex, setPurchaseSelectedLineIndex] = useState(0);
    const [salesSelectedLineIndex, setSalesSelectedLineIndex] = useState(0);
    const [purchaseSearchLineIndex, setPurchaseSearchLineIndex] = useState(null);
    const [salesSearchLineIndex, setSalesSearchLineIndex] = useState(null);
    const [productContextMenu, setProductContextMenu] = useState(null);
    const [clientContextMenu, setClientContextMenu] = useState(null);
    const [supplierContextMenu, setSupplierContextMenu] = useState(null);
    const [documentContextMenu, setDocumentContextMenu] = useState(null);
    const [purchaseContextMenu, setPurchaseContextMenu] = useState(null);
    const [salesContextMenu, setSalesContextMenu] = useState(null);
    const [paymentContextMenu, setPaymentContextMenu] = useState(null);
    const [stockContextMenu, setStockContextMenu] = useState(null);
    const [stockMovementContextMenu, setStockMovementContextMenu] = useState(null);
    const [productHistoryProductId, setProductHistoryProductId] = useState(null);
    const [productStockAction, setProductStockAction] = useState(null);
    const [productFamilyProductId, setProductFamilyProductId] = useState(null);
    const [documentSearchLineIndex, setDocumentSearchLineIndex] = useState(null);
    const [documentClientCode, setDocumentClientCode] = useState("");
    const [companyProfileForm, setCompanyProfileForm] = useState(emptyCompanyProfile);
    const [fiscalSettingsForm, setFiscalSettingsForm] = useState(emptyFiscalSettings);
    const [editingClientId, setEditingClientId] = useState(null);
    const [editingSupplierId, setEditingSupplierId] = useState(null);
    const [editingCategoryId, setEditingCategoryId] = useState(null);
    const [editingWarehouseId, setEditingWarehouseId] = useState(null);
    const [editingRoleId, setEditingRoleId] = useState(null);
    const [editingUserId, setEditingUserId] = useState(null);
    const [editingProductId, setEditingProductId] = useState(null);
    const [showSupplierEditor, setShowSupplierEditor] = useState(false);
    const [showProductEditor, setShowProductEditor] = useState(false);
    const [productTab, setProductTab] = useState("tarifs");
    const documentCodeRefs = useRef([]);
    const documentQuantityRefs = useRef([]);
    const purchaseCodeRefs = useRef([]);
    const purchaseQuantityRefs = useRef([]);
    const salesCodeRefs = useRef([]);
    const salesQuantityRefs = useRef([]);
    const selectorSearchRef = useRef(null);
    const launchDocumentHandledRef = useRef(false);
    const dragStateRef = useRef(null);
    const nextFloatingZRef = useRef(80);
    const active = route.section;
    const api = useMemo(() => createApi(runtime.apiBaseUrl, session?.token), [runtime.apiBaseUrl, session?.token]);
    const productLookup = useMemo(() => {
        const entries = [];
        products.forEach((product) => {
            entries.push([product.code.toUpperCase(), product]);
            if (product.barcode) {
                entries.push([product.barcode.toUpperCase(), product]);
            }
        });
        return new Map(entries);
    }, [products]);
    function clearWorkspace() {
        setDashboard(null);
        setAccountingReport(null);
        setSalesReport(null);
        setPurchaseReport(null);
        setPaymentReport(null);
        setBalanceReport(null);
        setBusinessDocuments([]);
        setAccountLedger([]);
        setPaymentMethods([]);
        setPurchaseInvoices([]);
        setSalesInvoices([]);
        setPayments([]);
        setRoles([]);
        setUsers([]);
        setClients([]);
        setSuppliers([]);
        setCategories([]);
        setWarehouses([]);
        setProducts([]);
        setStockLevels([]);
        setStockMovements([]);
        setCompanyProfile(null);
        setFiscalSettings(null);
        setCompanyProfileForm(emptyCompanyProfile);
        setFiscalSettingsForm(emptyFiscalSettings);
    }
    function navigateRoute(nextRoute, options) {
        const hash = buildDashboardHash(nextRoute);
        setRoute(nextRoute);
        if (window.location.hash !== hash) {
            if (options?.replace) {
                window.history.replaceState(null, "", hash);
            }
            else {
                window.history.pushState(null, "", hash);
            }
        }
    }
    function closeStandaloneOrNavigate(nextRoute) {
        if (isStandaloneFeatureWindow) {
            window.close();
            return;
        }
        navigateRoute(nextRoute);
    }
    function getFloatingWindowStyle(id) {
        const state = floatingWindows[id];
        if (isStandaloneFeatureWindow) {
            return {
                transform: "translate(0px, 0px)",
                zIndex: state.z,
            };
        }
        return {
            transform: `translate(${state.x}px, ${state.y}px)`,
            zIndex: state.z,
        };
    }
    function focusFloatingWindow(id) {
        setFloatingWindows((current) => ({
            ...current,
            [id]: {
                ...current[id],
                z: nextFloatingZRef.current++,
            },
        }));
    }
    function beginFloatingWindowDrag(id, event) {
        if (isStandaloneFeatureWindow || event.button !== 0) {
            return;
        }
        const target = event.target;
        if (target.closest("button, input, select, textarea, a")) {
            return;
        }
        const current = floatingWindows[id];
        dragStateRef.current = {
            id,
            startX: event.clientX,
            startY: event.clientY,
            originX: current.x,
            originY: current.y,
        };
        focusFloatingWindow(id);
        event.preventDefault();
    }
    useEffect(() => {
        function handlePointerMove(event) {
            const dragState = dragStateRef.current;
            if (!dragState) {
                return;
            }
            setFloatingWindows((current) => {
                const nextX = Math.max(-24, dragState.originX + event.clientX - dragState.startX);
                const nextY = Math.max(-24, dragState.originY + event.clientY - dragState.startY);
                return {
                    ...current,
                    [dragState.id]: {
                        ...current[dragState.id],
                        x: nextX,
                        y: nextY,
                    },
                };
            });
        }
        function handlePointerUp() {
            dragStateRef.current = null;
        }
        window.addEventListener("mousemove", handlePointerMove);
        window.addEventListener("mouseup", handlePointerUp);
        return () => {
            window.removeEventListener("mousemove", handlePointerMove);
            window.removeEventListener("mouseup", handlePointerUp);
        };
    }, []);
    useEffect(() => {
        if (!productContextMenu && !clientContextMenu && !supplierContextMenu && !documentContextMenu && !purchaseContextMenu && !salesContextMenu && !paymentContextMenu && !stockContextMenu && !stockMovementContextMenu) {
            return;
        }
        function closeContextMenu() {
            setProductContextMenu(null);
            setClientContextMenu(null);
            setSupplierContextMenu(null);
            setDocumentContextMenu(null);
            setPurchaseContextMenu(null);
            setSalesContextMenu(null);
            setPaymentContextMenu(null);
            setStockContextMenu(null);
            setStockMovementContextMenu(null);
        }
        window.addEventListener("click", closeContextMenu);
        window.addEventListener("scroll", closeContextMenu, true);
        return () => {
            window.removeEventListener("click", closeContextMenu);
            window.removeEventListener("scroll", closeContextMenu, true);
        };
    }, [productContextMenu, clientContextMenu, supplierContextMenu, documentContextMenu, purchaseContextMenu, salesContextMenu, paymentContextMenu, stockContextMenu, stockMovementContextMenu]);
    function buildDeliveryNoteRegistryQuery(filters) {
        return {
            search: filters.search || undefined,
            dateFrom: filters.dateFrom || undefined,
            dateTo: filters.dateTo || undefined,
            settlementStatus: filters.settlementStatus || undefined,
        };
    }
    async function reload(baseUrl, authToken) {
        const nextApi = createApi(baseUrl, authToken);
        const [dashboardData, accountingReportData, salesReportData, purchaseReportData, paymentReportData, balanceReportData, businessDocumentsData, deliveryNoteRegistryData, accountLedgerData, paymentMethodData, purchaseInvoiceData, salesInvoiceData, paymentData, roleData, userData, clientData, supplierData, categoryData, warehouseData, productData, stockLevelData, stockMovementData, companyProfileData, fiscalSettingsData,] = await Promise.all([
            nextApi.getDashboardSummary(),
            nextApi.getAccountingReport(),
            nextApi.getSalesReport(),
            nextApi.getPurchaseReport(),
            nextApi.getPaymentReport(),
            nextApi.getBalanceReport(),
            nextApi.getBusinessDocuments(),
            nextApi.getDeliveryNoteRegistry(buildDeliveryNoteRegistryQuery(deliveryNoteFilters)),
            nextApi.getAccountLedger(),
            nextApi.getPaymentMethods(),
            nextApi.getPurchaseInvoices(),
            nextApi.getSalesInvoices(),
            nextApi.getPayments(),
            nextApi.getRoles(),
            nextApi.getUsers(),
            nextApi.getClients(),
            nextApi.getSuppliers(),
            nextApi.getCategories(),
            nextApi.getWarehouses(),
            nextApi.getProducts(),
            nextApi.getStockLevels(),
            nextApi.getStockMovements(),
            nextApi.getCompanyProfile(),
            nextApi.getFiscalSettings(),
        ]);
        configureMoneyFormat(fiscalSettingsData.localeCode, fiscalSettingsData.currencyCode);
        setDashboard(dashboardData);
        setAccountingReport(accountingReportData);
        setSalesReport(salesReportData);
        setPurchaseReport(purchaseReportData);
        setPaymentReport(paymentReportData);
        setBalanceReport(balanceReportData);
        setBusinessDocuments(businessDocumentsData);
        setDeliveryNoteRegistry(deliveryNoteRegistryData);
        setAccountLedger(accountLedgerData);
        setPaymentMethods(paymentMethodData);
        setPurchaseInvoices(purchaseInvoiceData);
        setSalesInvoices(salesInvoiceData);
        setPayments(paymentData);
        setRoles(roleData);
        setUsers(userData);
        setClients(clientData);
        setSuppliers(supplierData);
        setCategories(categoryData);
        setWarehouses(warehouseData);
        setProducts(productData);
        setStockLevels(stockLevelData);
        setStockMovements(stockMovementData);
        setCompanyProfile(companyProfileData);
        setFiscalSettings(fiscalSettingsData);
        setCompanyProfileForm({
            companyName: companyProfileData.companyName,
            tradeName: companyProfileData.tradeName ?? "",
            addressLine1: companyProfileData.addressLine1 ?? "",
            addressLine2: companyProfileData.addressLine2 ?? "",
            city: companyProfileData.city ?? "",
            region: companyProfileData.region ?? "",
            postalCode: companyProfileData.postalCode ?? "",
            country: companyProfileData.country,
            phone: companyProfileData.phone ?? "",
            email: companyProfileData.email ?? "",
            website: companyProfileData.website ?? "",
            taxRegistration: companyProfileData.taxRegistration ?? "",
            registerNumber: companyProfileData.registerNumber ?? "",
            defaultWarehouseId: companyProfileData.defaultWarehouseId ?? "",
        });
        setFiscalSettingsForm({
            currencyCode: fiscalSettingsData.currencyCode,
            localeCode: fiscalSettingsData.localeCode,
            defaultVatRate: String(fiscalSettingsData.defaultVatRate),
            reducedVatRate: String(fiscalSettingsData.reducedVatRate),
            superReducedVatRate: String(fiscalSettingsData.superReducedVatRate),
            fodecEnabled: fiscalSettingsData.fodecEnabled,
            fodecRate: String(fiscalSettingsData.fodecRate),
            stampDutyEnabled: fiscalSettingsData.stampDutyEnabled,
            stampDutyAmount: String(fiscalSettingsData.stampDutyAmount),
            quotationValidityDays: String(fiscalSettingsData.quotationValidityDays),
            paymentTermsDays: String(fiscalSettingsData.paymentTermsDays),
            invoicePrefix: fiscalSettingsData.invoicePrefix,
            deliveryPrefix: fiscalSettingsData.deliveryPrefix,
            supplierInvoicePrefix: fiscalSettingsData.supplierInvoicePrefix,
            quotationPrefix: fiscalSettingsData.quotationPrefix,
            purchaseOrderPrefix: fiscalSettingsData.purchaseOrderPrefix,
            clientOrderPrefix: fiscalSettingsData.clientOrderPrefix,
        });
    }
    useEffect(() => {
        async function bootstrap() {
            try {
                const desktopRuntime = window.desktopBridge ? await window.desktopBridge.getRuntime() : defaultRuntime;
                setRuntime(desktopRuntime);
                setServerUrl(desktopRuntime.apiBaseUrl);
                const storedSession = readStoredSession();
                if (!storedSession) {
                    return;
                }
                setAuthLoading(true);
                const authApi = createApi(desktopRuntime.apiBaseUrl, storedSession.token);
                const me = await authApi.getMe();
                const nextSession = { token: storedSession.token, user: me.user };
                setSession(nextSession);
                writeStoredSession(nextSession);
                await reload(desktopRuntime.apiBaseUrl, storedSession.token);
            }
            catch (bootstrapError) {
                writeStoredSession(null);
                setSession(null);
                clearWorkspace();
                setError(bootstrapError instanceof Error ? bootstrapError.message : "Unknown error");
            }
            finally {
                setAuthLoading(false);
                setLoading(false);
            }
        }
        void bootstrap();
    }, []);
    useEffect(() => {
        if (active === "purchases") {
            setPurchaseForm(createPurchaseForm());
        }
        if (active === "sales") {
            setSalesForm(createSalesForm());
        }
        if (active === "payments") {
            setPaymentForm(createPaymentForm());
        }
        if (active === "documents") {
            setDocumentForm(createDocumentForm("DELIVERY_NOTE"));
            setDocumentClientCode("");
            setSelectedDocumentId(null);
            setSelectedDocumentLineIndex(0);
            setShowDocumentEditor(false);
            setPrintPageIndex(0);
            setPrintCopies("1");
            setPrintOrientation("portrait");
            setPrintZoom(1);
            setShowDocumentHistory(false);
            setShowDocumentChain(false);
            setShowDocumentLookup(false);
            setShowPrintPreview(false);
            setSelectorModal(null);
        }
        if (active !== "clients") {
            setShowClientEditor(false);
            setShowClientDetails(false);
        }
        if (active !== "suppliers") {
            setShowSupplierEditor(false);
        }
        if (active !== "products") {
            setShowProductEditor(false);
        }
    }, [active]);
    useEffect(() => {
        setShowClientEditor(active === "clients" && (route.view === "new" || route.view === "edit"));
        setShowClientDetails(active === "clients" && route.view === "view");
        setShowSupplierEditor(active === "suppliers" && (route.view === "new" || route.view === "edit" || route.view === "view"));
        setShowProductEditor(active === "products" && (route.view === "new" || route.view === "edit" || route.view === "view"));
        setShowDocumentEditor(active === "documents" && route.view !== "overview");
    }, [active, route.view]);
    useEffect(() => {
        if (active !== "clients" || route.view !== "new" || !session || !showClientEditor) {
            return;
        }
        void api.getNextClientCode().then((result) => {
            setClientForm((current) => current.code ? current : { ...createEmptyClient(), code: normalizeClientCodeValue(result.code) });
        }).catch(() => undefined);
    }, [active, api, route.view, session, showClientEditor]);
    useEffect(() => {
        if (active !== "clients") {
            return;
        }
        if (route.view === "overview") {
            setClientWorkspaceId(null);
            setEditingClientId(null);
            return;
        }
        if ((route.view === "edit" || route.view === "view") && route.entityId) {
            const client = clients.find((item) => item.id === route.entityId);
            if (!client) {
                return;
            }
            setClientWorkspaceId(client.id);
            if (route.view === "edit") {
                setEditingClientId(client.id);
                setClientTab("details");
                setClientForm(mapClientToForm(client));
            }
        }
    }, [active, clients, route.entityId, route.view]);
    useEffect(() => {
        if (active !== "suppliers") {
            return;
        }
        if (route.view === "overview") {
            setEditingSupplierId(null);
            return;
        }
        if ((route.view === "edit" || route.view === "view") && route.entityId) {
            const supplier = suppliers.find((item) => item.id === route.entityId);
            if (!supplier) {
                return;
            }
            setEditingSupplierId(supplier.id);
            setSupplierForm(mapSupplierToForm(supplier));
        }
    }, [active, route.entityId, route.view, suppliers]);
    useEffect(() => {
        if (active !== "products") {
            return;
        }
        if (route.view === "overview") {
            setEditingProductId(null);
            return;
        }
        if ((route.view === "edit" || route.view === "view") && route.entityId) {
            const product = products.find((item) => item.id === route.entityId);
            if (!product) {
                return;
            }
            setEditingProductId(product.id);
            setProductForm(mapProductToForm(product));
        }
    }, [active, products, route.entityId, route.view]);
    useEffect(() => {
        if (!session) {
            return;
        }
        if (!documentValidationUserId) {
            setDocumentValidationUserId(session.user.id);
        }
    }, [documentValidationUserId, session]);
    useEffect(() => {
        const previousDocumentId = previousDocumentIdRef.current;
        const previousDocumentType = previousDocumentTypeRef.current;
        const switchedExistingDocument = Boolean(previousDocumentId && selectedDocumentId && previousDocumentId !== selectedDocumentId);
        const returnedToNewDocument = Boolean(previousDocumentId && !selectedDocumentId);
        const typeChanged = previousDocumentType !== documentForm.type;
        if (switchedExistingDocument || returnedToNewDocument || typeChanged) {
            setDocumentValidationPassword("");
            setDocumentEditAuthorized(false);
            setDocumentAuthorizedUserId(null);
            setDocumentAuthorizedByName(null);
            setDocumentAuthorizationToken(null);
        }
        previousDocumentIdRef.current = selectedDocumentId;
        previousDocumentTypeRef.current = documentForm.type;
    }, [selectedDocumentId, documentForm.type]);
    useEffect(() => {
        if (active !== "purchases") {
            return;
        }
        if (route.view === "new") {
            startNewPurchaseEditorLocal();
            return;
        }
        if ((route.view === "edit" || route.view === "view") && route.entityId) {
            const invoice = purchaseInvoices.find((item) => item.id === route.entityId);
            if (!invoice) {
                return;
            }
            loadPurchaseInvoiceIntoEditor(invoice);
            if (launchParams.preview) {
                void openPurchaseInvoiceInternalPdf(invoice.id);
            }
        }
    }, [active, launchParams.preview, purchaseInvoices, route.entityId, route.view]);
    useEffect(() => {
        if (active !== "sales") {
            return;
        }
        if (route.view === "new") {
            startNewSalesEditorLocal();
            return;
        }
        if ((route.view === "edit" || route.view === "view") && route.entityId) {
            const invoice = salesInvoices.find((item) => item.id === route.entityId);
            if (!invoice) {
                return;
            }
            loadSalesInvoiceIntoEditor(invoice);
            if (launchParams.preview) {
                openInternalPreview({ kind: "sales-invoice", id: invoice.id });
            }
        }
    }, [active, launchParams.preview, route.entityId, route.view, salesInvoices]);
    useEffect(() => {
        if (!session) {
            return;
        }
        void api
            .getDeliveryNoteRegistry(buildDeliveryNoteRegistryQuery(deliveryNoteFilters))
            .then((result) => {
            setDeliveryNoteRegistry(result);
        })
            .catch(() => undefined);
    }, [api, deliveryNoteFilters, session]);
    useEffect(() => {
        if (!selectorModal) {
            return;
        }
        requestAnimationFrame(() => {
            selectorSearchRef.current?.focus();
            selectorSearchRef.current?.select();
        });
    }, [selectorModal]);
    useEffect(() => {
        const handleHashChange = () => {
            setRoute(readDashboardRouteFromHash(launchParams.section));
        };
        window.addEventListener("hashchange", handleHashChange);
        return () => window.removeEventListener("hashchange", handleHashChange);
    }, [launchParams.section]);
    useEffect(() => {
        if (!session || active !== "documents" || !launchParams.newDocument || launchDocumentHandledRef.current) {
            return;
        }
        launchDocumentHandledRef.current = true;
        startNewDocumentEditorLocal(launchParams.documentType || "DELIVERY_NOTE");
    }, [active, launchParams.documentType, launchParams.newDocument, session]);
    useEffect(() => {
        if (!session || active !== "documents" || !launchParams.documentId || launchDocumentHandledRef.current) {
            return;
        }
        const existing = businessDocuments.find((item) => item.id === launchParams.documentId);
        if (existing) {
            launchDocumentHandledRef.current = true;
            loadDocumentIntoEditor(existing, launchParams.mode === "edit" ? "edit" : "view");
            if (launchParams.preview) {
                openInternalPreview({ kind: "business-document", id: launchParams.documentId });
            }
            return;
        }
        void api.getBusinessDocument(launchParams.documentId)
            .then((document) => {
            launchDocumentHandledRef.current = true;
            loadDocumentIntoEditor(document, launchParams.mode === "edit" ? "edit" : "view");
            if (launchParams.preview) {
                openInternalPreview({ kind: "business-document", id: document.id });
            }
        })
            .catch(() => undefined);
    }, [active, api, businessDocuments, launchParams.documentId, launchParams.preview, session]);
    useEffect(() => {
        if (!session || active !== "documents") {
            return;
        }
        if (route.view === "new") {
            if (!selectedDocumentId) {
                setDocumentForm(createDocumentForm(route.documentType ?? "DELIVERY_NOTE"));
                setDocumentClientCode("");
                setSelectedDocumentLineIndex(0);
                setDocumentSearchLineIndex(null);
                setShowDocumentHistory(false);
                setShowDocumentChain(false);
                setShowDocumentLookup(false);
                setShowPrintPreview(false);
            }
            return;
        }
        if ((route.view === "edit" || route.view === "view") && route.entityId && selectedDocumentId !== route.entityId) {
            const existing = businessDocuments.find((item) => item.id === route.entityId);
            if (existing) {
                loadDocumentIntoEditor(existing, route.view);
                return;
            }
            void api.getBusinessDocument(route.entityId)
                .then((document) => {
                loadDocumentIntoEditor(document, route.view);
            })
                .catch(() => undefined);
        }
    }, [active, api, businessDocuments, route.documentType, route.entityId, route.view, selectedDocumentId, session]);
    async function mutate(work, nextMessage) {
        if (!session) {
            setError("Please sign in again.");
            return;
        }
        try {
            setError(null);
            setMessage(null);
            await work();
            await reload(runtime.apiBaseUrl, session.token);
            setMessage(nextMessage);
        }
        catch (mutationError) {
            setError(mutationError instanceof Error ? mutationError.message : "Unknown error");
        }
    }
    function buildInvoiceItemsPayload(lines) {
        return lines
            .filter((line) => line.productId && Number(line.quantity || 0) > 0)
            .map((line) => ({
            productId: line.productId,
            quantity: Number(line.quantity),
            unitPrice: Number(line.unitPrice),
            discountAmount: Number(line.discountAmount),
            taxRate: Number(line.taxRate),
        }));
    }
    async function submitPurchaseInvoice(status) {
        const created = await api.createPurchaseInvoice({
            supplierId: purchaseForm.supplierId,
            warehouseId: purchaseForm.warehouseId,
            issueDate: purchaseForm.issueDate,
            dueDate: purchaseForm.dueDate || null,
            status,
            notes: purchaseForm.notes || null,
            items: buildInvoiceItemsPayload(purchaseForm.items),
        });
        setPendingPurchasePreviewId(created.id);
        startNewPurchaseEditorLocal();
    }
    async function submitSalesInvoice(status) {
        const created = await api.createSalesInvoice({
            clientId: salesForm.clientId,
            warehouseId: salesForm.warehouseId,
            issueDate: salesForm.issueDate,
            dueDate: salesForm.dueDate || null,
            status,
            deliveryStatus: salesForm.deliveryStatus,
            notes: salesForm.notes || null,
            items: buildInvoiceItemsPayload(salesForm.items),
        });
        setPendingSalesPreviewId(created.id);
        startNewSalesEditorLocal();
    }
    async function saveServer() {
        try {
            setError(null);
            setMessage(null);
            if (window.desktopBridge) {
                const result = await window.desktopBridge.pingServer(serverUrl);
                if (!result.ok) {
                    setError(result.message);
                    return;
                }
                const nextRuntime = await window.desktopBridge.saveApiBaseUrl(serverUrl);
                setRuntime(nextRuntime);
                setServerUrl(nextRuntime.apiBaseUrl);
                if (session) {
                    await reload(nextRuntime.apiBaseUrl, session.token);
                }
                setMessage("Server updated");
                return;
            }
            const nextRuntime = { ...runtime, apiBaseUrl: serverUrl.trim().replace(/\/$/, "") };
            setRuntime(nextRuntime);
            if (session) {
                await reload(nextRuntime.apiBaseUrl, session.token);
            }
            setMessage("Server updated");
        }
        catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : "Unknown error");
        }
    }
    async function handleLogin() {
        try {
            setAuthLoading(true);
            setError(null);
            setMessage(null);
            const result = await createApi(runtime.apiBaseUrl).login({
                email: loginEmail,
                password: loginPassword,
            });
            const nextSession = { token: result.token, user: result.user };
            writeStoredSession(nextSession);
            setSession(nextSession);
            await reload(runtime.apiBaseUrl, nextSession.token);
            setMessage(`Welcome back, ${result.user.fullName}.`);
        }
        catch (loginError) {
            writeStoredSession(null);
            setSession(null);
            clearWorkspace();
            setError(loginError instanceof Error ? loginError.message : "Login failed");
        }
        finally {
            setAuthLoading(false);
        }
    }
    async function handleLogout() {
        try {
            setAuthLoading(true);
            setError(null);
            setMessage(null);
            if (session) {
                await api.logout();
            }
        }
        catch (logoutError) {
            setError(logoutError instanceof Error ? logoutError.message : "Logout failed");
        }
        finally {
            writeStoredSession(null);
            setSession(null);
            clearWorkspace();
            navigateRoute({ section: "dashboard", view: "overview", entityId: null, documentType: null }, { replace: true });
            setAuthLoading(false);
            setMessage("Session closed");
        }
    }
    function updatePurchaseLine(index, field, value) {
        setPurchaseForm({
            ...purchaseForm,
            items: purchaseForm.items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
        });
    }
    function updateSalesLine(index, field, value) {
        setSalesForm({
            ...salesForm,
            items: salesForm.items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
        });
    }
    function focusPurchaseCode(index) {
        setPurchaseSelectedLineIndex(index);
        requestAnimationFrame(() => {
            const target = purchaseCodeRefs.current[index];
            target?.focus();
            target?.select();
        });
    }
    function focusPurchaseQuantity(index) {
        setPurchaseSelectedLineIndex(index);
        requestAnimationFrame(() => {
            const target = purchaseQuantityRefs.current[index];
            target?.focus();
            target?.select();
        });
    }
    function focusSalesCode(index) {
        setSalesSelectedLineIndex(index);
        requestAnimationFrame(() => {
            const target = salesCodeRefs.current[index];
            target?.focus();
            target?.select();
        });
    }
    function focusSalesQuantity(index) {
        setSalesSelectedLineIndex(index);
        requestAnimationFrame(() => {
            const target = salesQuantityRefs.current[index];
            target?.focus();
            target?.select();
        });
    }
    function defaultInvoicePrice(mode, product) {
        return mode === "purchase" ? String(product.purchasePrice) : String(product.wholesalePrice);
    }
    function applyProductCodeToPurchaseLine(index) {
        const code = purchaseForm.items[index]?.entryCode?.trim().toUpperCase();
        if (!code) {
            return;
        }
        const product = productLookup.get(code);
        if (!product) {
            setError(`Product code not found: ${code}`);
            return;
        }
        const existingLineIndex = purchaseForm.items.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
        if (existingLineIndex >= 0) {
            setPurchaseForm((current) => ({
                ...current,
                items: current.items.map((line, lineIndex) => lineIndex === index ? { ...emptyInvoiceLine } : line),
            }));
            setPurchaseSearchLineIndex(null);
            setPurchaseSelectedLineIndex(existingLineIndex);
            setMessage("Produit deja present dans le document");
            focusPurchaseQuantity(existingLineIndex);
            return;
        }
        setError(null);
        setPurchaseForm((current) => ({
            ...current,
            items: current.items.map((line, lineIndex) => lineIndex === index
                ? {
                    ...line,
                    entryCode: product.code,
                    productId: product.id,
                    unitPrice: defaultInvoicePrice("purchase", product),
                    discountAmount: line.discountAmount || "0",
                    taxRate: String(product.taxRate),
                }
                : line),
        }));
        setPurchaseSearchLineIndex(null);
        setPurchaseSelectedLineIndex(index);
        focusPurchaseQuantity(index);
    }
    function applyProductSelectionToPurchaseLine(product, index) {
        const existingLineIndex = purchaseForm.items.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
        if (existingLineIndex >= 0) {
            setPurchaseForm((current) => ({
                ...current,
                items: current.items.map((line, lineIndex) => lineIndex === index ? { ...emptyInvoiceLine } : line),
            }));
            setPurchaseSelectedLineIndex(existingLineIndex);
            setPurchaseSearchLineIndex(null);
            setSelectorModal(null);
            setMessage("Produit deja present dans le document");
            focusPurchaseQuantity(existingLineIndex);
            return;
        }
        setPurchaseForm((current) => ({
            ...current,
            items: current.items.map((line, lineIndex) => lineIndex === index
                ? {
                    ...line,
                    entryCode: product.code,
                    productId: product.id,
                    unitPrice: defaultInvoicePrice("purchase", product),
                    discountAmount: line.discountAmount || "0",
                    taxRate: String(product.taxRate),
                }
                : line),
        }));
        setPurchaseSelectedLineIndex(index);
        setPurchaseSearchLineIndex(null);
        setSelectorModal(null);
        focusPurchaseQuantity(index);
    }
    function applyProductCodeToSalesLine(index) {
        const code = salesForm.items[index]?.entryCode?.trim().toUpperCase();
        if (!code) {
            return;
        }
        const product = productLookup.get(code);
        if (!product) {
            setError(`Product code not found: ${code}`);
            return;
        }
        const existingLineIndex = salesForm.items.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
        if (existingLineIndex >= 0) {
            setSalesForm((current) => ({
                ...current,
                items: current.items.map((line, lineIndex) => lineIndex === index ? { ...emptyInvoiceLine } : line),
            }));
            setSalesSearchLineIndex(null);
            setSalesSelectedLineIndex(existingLineIndex);
            setMessage("Produit deja present dans le document");
            focusSalesQuantity(existingLineIndex);
            return;
        }
        setError(null);
        setSalesForm((current) => ({
            ...current,
            items: current.items.map((line, lineIndex) => lineIndex === index
                ? {
                    ...line,
                    entryCode: product.code,
                    productId: product.id,
                    unitPrice: defaultInvoicePrice("sales", product),
                    discountAmount: line.discountAmount || "0",
                    taxRate: String(product.taxRate),
                }
                : line),
        }));
        setSalesSearchLineIndex(null);
        setSalesSelectedLineIndex(index);
        focusSalesQuantity(index);
    }
    function applyProductSelectionToSalesLine(product, index) {
        const existingLineIndex = salesForm.items.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
        if (existingLineIndex >= 0) {
            setSalesForm((current) => ({
                ...current,
                items: current.items.map((line, lineIndex) => lineIndex === index ? { ...emptyInvoiceLine } : line),
            }));
            setSalesSelectedLineIndex(existingLineIndex);
            setSalesSearchLineIndex(null);
            setSelectorModal(null);
            setMessage("Produit deja present dans le document");
            focusSalesQuantity(existingLineIndex);
            return;
        }
        setSalesForm((current) => ({
            ...current,
            items: current.items.map((line, lineIndex) => lineIndex === index
                ? {
                    ...line,
                    entryCode: product.code,
                    productId: product.id,
                    unitPrice: defaultInvoicePrice("sales", product),
                    discountAmount: line.discountAmount || "0",
                    taxRate: String(product.taxRate),
                }
                : line),
        }));
        setSalesSelectedLineIndex(index);
        setSalesSearchLineIndex(null);
        setSelectorModal(null);
        focusSalesQuantity(index);
    }
    function commitPurchaseLine(index) {
        const line = purchaseForm.items[index];
        if (!line?.productId || !line.quantity || Number(line.quantity) <= 0) {
            return;
        }
        setPurchaseForm((current) => {
            const isLastLine = index === current.items.length - 1;
            if (isLastLine) {
                return {
                    ...current,
                    items: [...current.items, { ...emptyInvoiceLine }],
                };
            }
            return current;
        });
        const nextIndex = Math.min(index + 1, purchaseForm.items.length);
        setPurchaseSelectedLineIndex(nextIndex);
        focusPurchaseCode(nextIndex);
    }
    function commitSalesLine(index) {
        const line = salesForm.items[index];
        if (!line?.productId || !line.quantity || Number(line.quantity) <= 0) {
            return;
        }
        setSalesForm((current) => {
            const isLastLine = index === current.items.length - 1;
            if (isLastLine) {
                return {
                    ...current,
                    items: [...current.items, { ...emptyInvoiceLine }],
                };
            }
            return current;
        });
        const nextIndex = Math.min(index + 1, salesForm.items.length);
        setSalesSelectedLineIndex(nextIndex);
        focusSalesCode(nextIndex);
    }
    function updateDocumentLine(index, field, value) {
        setDocumentForm((current) => ({
            ...current,
            lines: current.lines.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
        }));
    }
    function updateClientAddress(index, field, value) {
        setClientForm((current) => ({
            ...current,
            addresses: current.addresses.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
        }));
    }
    function updateClientContact(index, field, value) {
        setClientForm((current) => ({
            ...current,
            contacts: current.contacts.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
        }));
    }
    function parseCsvRows(raw) {
        const [headerLine, ...dataLines] = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);
        if (!headerLine) {
            return [];
        }
        const headers = headerLine.split(",").map((item) => item.trim().toLowerCase());
        return dataLines.map((line) => {
            const values = line.split(",").map((item) => item.trim());
            const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
            const errors = [];
            if (!row.code)
                errors.push("Code article requis");
            if (!row.designation && !row.name)
                errors.push("Designation requise");
            if (!row.category_code && !row.category_name)
                errors.push("Categorie requise");
            return {
                code: row.code ?? "",
                barcode: row.barcode ?? "",
                name: row.designation ?? row.name ?? "",
                categoryCode: row.category_code ?? row.category ?? "DIVERS",
                categoryName: row.category_name ?? row.category ?? "Divers",
                purchasePrice: row.purchase_price ?? "0",
                wholesalePrice: row.sale_price ?? row.wholesale_price ?? "0",
                retailPrice: row.retail_price ?? "",
                taxRate: row.tax_rate ?? "0",
                reorderPoint: row.reorder_point ?? "0",
                unitLabel: row.unit ?? "pcs",
                packagingFormat: row.packaging ?? "",
                errors,
            };
        });
    }
    function focusDocumentCode(index) {
        setSelectedDocumentLineIndex(index);
        requestAnimationFrame(() => {
            const target = documentCodeRefs.current[index];
            target?.focus();
            target?.select();
        });
    }
    function focusDocumentQuantity(index) {
        setSelectedDocumentLineIndex(index);
        requestAnimationFrame(() => {
            const target = documentQuantityRefs.current[index];
            target?.focus();
            target?.select();
        });
    }
    function defaultDocumentPrice(type, product) {
        if (["SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(type)) {
            return String(product.purchasePrice);
        }
        return String(product.wholesalePrice);
    }
    function applyProductCodeToDocumentLine(index) {
        const code = documentForm.lines[index]?.entryCode?.trim().toUpperCase();
        if (!code) {
            return;
        }
        const product = productLookup.get(code);
        if (!product) {
            setError(`Product code not found: ${code}`);
            return;
        }
        const existingLineIndex = documentForm.lines.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
        if (existingLineIndex >= 0) {
            setDocumentForm((current) => ({
                ...current,
                lines: current.lines.map((line, lineIndex) => lineIndex === index ? { ...emptyInvoiceLine } : line),
            }));
            setDocumentSearchLineIndex(null);
            setSelectedDocumentLineIndex(existingLineIndex);
            setMessage("Produit deja present dans le document");
            focusDocumentQuantity(existingLineIndex);
            return;
        }
        setError(null);
        setDocumentForm((current) => ({
            ...current,
            lines: current.lines.map((line, lineIndex) => lineIndex === index
                ? {
                    ...line,
                    entryCode: product.code,
                    productId: product.id,
                    unitPrice: defaultDocumentPrice(current.type, product),
                    discountAmount: line.discountAmount || "0",
                    taxRate: String(product.taxRate),
                }
                : line),
        }));
        setDocumentSearchLineIndex(null);
        setSelectedDocumentLineIndex(index);
        focusDocumentQuantity(index);
    }
    function applyProductSelectionToDocumentLine(product, index) {
        const existingLineIndex = documentForm.lines.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
        if (existingLineIndex >= 0) {
            setDocumentForm((current) => ({
                ...current,
                lines: current.lines.map((line, lineIndex) => lineIndex === index ? { ...emptyInvoiceLine } : line),
            }));
            setSelectedDocumentLineIndex(existingLineIndex);
            setDocumentSearchLineIndex(null);
            setSelectorModal(null);
            setMessage("Produit deja present dans le document");
            focusDocumentQuantity(existingLineIndex);
            return;
        }
        setDocumentForm((current) => ({
            ...current,
            lines: current.lines.map((line, lineIndex) => lineIndex === index
                ? {
                    ...line,
                    entryCode: product.code,
                    productId: product.id,
                    unitPrice: defaultDocumentPrice(current.type, product),
                    discountAmount: line.discountAmount || "0",
                    taxRate: String(product.taxRate),
                }
                : line),
        }));
        setSelectedDocumentLineIndex(index);
        setDocumentSearchLineIndex(null);
        setSelectorModal(null);
        focusDocumentQuantity(index);
    }
    function applyClientCodeSelection(code) {
        const normalizedCode = code.trim().toUpperCase();
        setDocumentClientCode(normalizedCode);
        if (!normalizedCode) {
            setDocumentForm((current) => ({ ...current, clientId: "" }));
            return;
        }
        const matchedClient = clients.find((item) => item.code.toUpperCase() === normalizedCode);
        if (!matchedClient) {
            setError(`Client code not found: ${normalizedCode}`);
            return;
        }
        setError(null);
        setDocumentForm((current) => ({ ...current, clientId: matchedClient.id }));
    }
    function closeSelector() {
        setSelectorModal(null);
        setDocumentSearchLineIndex(null);
        setPurchaseSearchLineIndex(null);
        setSalesSearchLineIndex(null);
    }
    function openProductSelector(index) {
        setSelectedDocumentLineIndex(index);
        setDocumentSearchLineIndex(index);
        setSelectorSearch(documentForm.lines[index]?.entryCode ?? "");
        setSelectorModal("product");
    }
    function openPurchaseProductSelector(index) {
        setPurchaseSelectedLineIndex(index);
        setPurchaseSearchLineIndex(index);
        setSelectorSearch(purchaseForm.items[index]?.entryCode ?? "");
        setSelectorModal("purchase-product");
    }
    function openSalesProductSelector(index) {
        setSalesSelectedLineIndex(index);
        setSalesSearchLineIndex(index);
        setSelectorSearch(salesForm.items[index]?.entryCode ?? "");
        setSelectorModal("sales-product");
    }
    function applyPurchaseSupplierSelection(supplier) {
        setPurchaseForm((current) => ({ ...current, supplierId: supplier.id }));
        closeSelector();
    }
    function applyPurchaseWarehouseSelection(warehouse) {
        setPurchaseForm((current) => ({ ...current, warehouseId: warehouse.id }));
        closeSelector();
    }
    function applySalesClientSelection(client) {
        setSalesForm((current) => ({ ...current, clientId: client.id }));
        closeSelector();
    }
    function applySalesWarehouseSelection(warehouse) {
        setSalesForm((current) => ({ ...current, warehouseId: warehouse.id }));
        closeSelector();
    }
    function resolveSelectorWarehouseId() {
        if (selectorModal?.startsWith("purchase-")) {
            return purchaseForm.warehouseId;
        }
        if (selectorModal?.startsWith("sales-")) {
            return salesForm.warehouseId;
        }
        return documentForm.warehouseId;
    }
    function selectorDialogTitle() {
        switch (selectorModal) {
            case "client":
            case "sales-client":
                return "Choisir client";
            case "supplier":
            case "purchase-supplier":
                return "Choisir fournisseur";
            case "warehouse":
            case "purchase-warehouse":
            case "sales-warehouse":
                return "Choisir depot";
            case "product":
            case "purchase-product":
            case "sales-product":
                return "Choisir article";
            default:
                return "Selection";
        }
    }
    function selectorColumnLabel() {
        return selectorModal === "product" || selectorModal === "purchase-product" || selectorModal === "sales-product"
            ? "Barcode / Stock"
            : "Ville / Site";
    }
    function selectorPlaceholder() {
        return selectorModal === "product" || selectorModal === "purchase-product" || selectorModal === "sales-product"
            ? "Code, designation ou barcode"
            : "Recherche rapide";
    }
    function submitSelectorFirstResult() {
        if ((selectorModal === "product" || selectorModal === "purchase-product" || selectorModal === "sales-product") && selectorProducts[0]) {
            if (selectorModal === "purchase-product") {
                applyProductSelectionToPurchaseLine(selectorProducts[0], purchaseSearchLineIndex ?? purchaseSelectedLineIndex);
                return;
            }
            if (selectorModal === "sales-product") {
                applyProductSelectionToSalesLine(selectorProducts[0], salesSearchLineIndex ?? salesSelectedLineIndex);
                return;
            }
            applyProductSelectionToDocumentLine(selectorProducts[0], documentSearchLineIndex ?? selectedDocumentLineIndex);
            return;
        }
        if ((selectorModal === "client" || selectorModal === "sales-client") && selectorClients[0]) {
            if (selectorModal === "sales-client") {
                applySalesClientSelection(selectorClients[0]);
                return;
            }
            setDocumentForm({ ...documentForm, clientId: selectorClients[0].id });
            setDocumentClientCode(selectorClients[0].code);
            closeSelector();
            return;
        }
        if ((selectorModal === "supplier" || selectorModal === "purchase-supplier") && selectorSuppliers[0]) {
            if (selectorModal === "purchase-supplier") {
                applyPurchaseSupplierSelection(selectorSuppliers[0]);
                return;
            }
            setDocumentForm({ ...documentForm, supplierId: selectorSuppliers[0].id });
            closeSelector();
            return;
        }
        if ((selectorModal === "warehouse" || selectorModal === "purchase-warehouse" || selectorModal === "sales-warehouse") && selectorWarehouses[0]) {
            if (selectorModal === "purchase-warehouse") {
                applyPurchaseWarehouseSelection(selectorWarehouses[0]);
                return;
            }
            if (selectorModal === "sales-warehouse") {
                applySalesWarehouseSelection(selectorWarehouses[0]);
                return;
            }
            setDocumentForm({ ...documentForm, warehouseId: selectorWarehouses[0].id });
            closeSelector();
        }
    }
    async function openBusinessDocument(id, options) {
        try {
            if (window.desktopBridge && runtime.isDesktop && options?.separateWindow) {
                await window.desktopBridge.openSectionWindow("documents", {
                    standalone: "1",
                    view: options.mode ?? "view",
                    entityId: id,
                    documentId: id,
                    preview: options.preview ? "1" : "0",
                    mode: options.mode ?? "view",
                });
                return;
            }
            setError(null);
            const existing = businessDocuments.find((item) => item.id === id);
            const document = existing ?? await api.getBusinessDocument(id);
            loadDocumentIntoEditor(document, options?.mode === "edit" ? "edit" : "view");
            if (options?.preview) {
                openInternalPreview({ kind: "business-document", id });
            }
        }
        catch (openError) {
            setError(openError instanceof Error ? openError.message : "Erreur ouverture document");
        }
    }
    function openInternalPreview(source) {
        setError(null);
        setPrintPageIndex(0);
        setPrintCopies("1");
        setPrintOrientation("portrait");
        setPrintZoom(1);
        setPrintPreviewSource(source);
        setShowPrintPreview(true);
    }
    function closeInternalPreview() {
        setShowPrintPreview(false);
        setPrintPreviewSource(null);
    }
    async function confirmDocumentValidation() {
        if (!selectedDocumentId || !session) {
            return;
        }
        const approver = users.find((item) => item.id === documentValidationUserId) ?? null;
        if (!approver) {
            setError("Choisissez un utilisateur pour valider le document.");
            return;
        }
        try {
            setDocumentValidationLoading(true);
            setError(null);
            setMessage(null);
            let approvalToken = documentAuthorizationToken;
            let approvedUserId = documentAuthorizedUserId;
            let approvedUserName = documentAuthorizedByName;
            if (!(documentEditAuthorized && documentAuthorizationToken && documentAuthorizedUserId === approver.id)) {
                if (!documentValidationPassword.trim()) {
                    setError("Mot de passe requis pour valider le document.");
                    return;
                }
                const authResult = await createApi(runtime.apiBaseUrl).login({
                    email: approver.email,
                    password: documentValidationPassword,
                });
                approvalToken = authResult.token;
                approvedUserId = authResult.user.id;
                approvedUserName = authResult.user.fullName;
                setDocumentEditAuthorized(true);
                setDocumentAuthorizedUserId(authResult.user.id);
                setDocumentAuthorizedByName(authResult.user.fullName);
                setDocumentAuthorizationToken(authResult.token);
            }
            const approvalApi = createApi(runtime.apiBaseUrl, approvalToken ?? undefined);
            await approvalApi.validateBusinessDocument(selectedDocumentId);
            await reload(runtime.apiBaseUrl, session.token);
            const updatedDocument = await api.getBusinessDocument(selectedDocumentId);
            loadDocumentIntoEditor(updatedDocument, "view");
            setDocumentValidationPassword("");
            if (approvedUserId) {
                setDocumentValidationUserId(approvedUserId);
            }
            setMessage(`Document valide par ${approvedUserName ?? approver.fullName}`);
        }
        catch (validationError) {
            setError(validationError instanceof Error ? validationError.message : "Validation securisee impossible");
        }
        finally {
            setDocumentValidationLoading(false);
        }
    }
    async function confirmDocumentEditingAccess() {
        const approver = users.find((item) => item.id === documentValidationUserId) ?? null;
        if (!approver) {
            setError("Choisissez un utilisateur pour autoriser la saisie.");
            return;
        }
        if (!documentValidationPassword.trim()) {
            setError("Mot de passe requis pour autoriser la saisie.");
            return;
        }
        try {
            setDocumentValidationLoading(true);
            setError(null);
            const authResult = await createApi(runtime.apiBaseUrl).login({
                email: approver.email,
                password: documentValidationPassword,
            });
            setDocumentValidationUserId(authResult.user.id);
            setDocumentEditAuthorized(true);
            setDocumentAuthorizedUserId(authResult.user.id);
            setDocumentAuthorizedByName(authResult.user.fullName);
            setDocumentAuthorizationToken(authResult.token);
            setDocumentValidationPassword("");
            setMessage(`Saisie autorisee par ${authResult.user.fullName}`);
        }
        catch (authError) {
            setDocumentEditAuthorized(false);
            setDocumentAuthorizedUserId(null);
            setDocumentAuthorizedByName(null);
            setDocumentAuthorizationToken(null);
            setError(authError instanceof Error ? authError.message : "Autorisation de saisie refusee");
        }
        finally {
            setDocumentValidationLoading(false);
        }
    }
    function handleDocumentValidationUserChange(userId) {
        setDocumentValidationUserId(userId);
        if (documentAuthorizedUserId && userId !== documentAuthorizedUserId) {
            setDocumentValidationPassword("");
            setDocumentEditAuthorized(false);
            setDocumentAuthorizedUserId(null);
            setDocumentAuthorizedByName(null);
            setDocumentAuthorizationToken(null);
        }
    }
    useEffect(() => {
        if (pendingPurchasePreviewId && purchaseInvoices.some((invoice) => invoice.id === pendingPurchasePreviewId)) {
            openInternalPreview({ kind: "purchase-invoice", id: pendingPurchasePreviewId });
            setPendingPurchasePreviewId(null);
        }
    }, [pendingPurchasePreviewId, purchaseInvoices]);
    useEffect(() => {
        if (pendingSalesPreviewId && salesInvoices.some((invoice) => invoice.id === pendingSalesPreviewId)) {
            openInternalPreview({ kind: "sales-invoice", id: pendingSalesPreviewId });
            setPendingSalesPreviewId(null);
        }
    }, [pendingSalesPreviewId, salesInvoices]);
    function commitDocumentLine(index) {
        const line = documentForm.lines[index];
        if (!line?.productId) {
            return;
        }
        if (!line.quantity || Number(line.quantity) <= 0) {
            return;
        }
        setDocumentForm((current) => {
            const isLastLine = index === current.lines.length - 1;
            if (isLastLine) {
                return {
                    ...current,
                    lines: [...current.lines, { ...emptyInvoiceLine }],
                };
            }
            return current;
        });
        const nextIndex = Math.min(index + 1, documentForm.lines.length);
        setSelectedDocumentLineIndex(nextIndex);
        focusDocumentCode(nextIndex);
    }
    function openNewClientEditor() {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("clients", { standalone: "1", view: "new" });
            return;
        }
        setEditingClientId(null);
        setClientTab("details");
        setClientForm(createEmptyClient());
        navigateRoute({ section: "clients", view: "new", entityId: null, documentType: null });
        void api.getNextClientCode()
            .then((result) => setClientForm((current) => ({ ...current, code: normalizeClientCodeValue(result.code) })))
            .catch(() => undefined);
    }
    function openEditClientEditor(client) {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("clients", { standalone: "1", view: "edit", entityId: client.id });
            return;
        }
        setEditingClientId(client.id);
        setClientTab("details");
        setClientForm(mapClientToForm(client));
        navigateRoute({ section: "clients", view: "edit", entityId: client.id, documentType: null });
    }
    function closeClientEditor() {
        setEditingClientId(null);
        setClientTab("details");
        setClientForm(createEmptyClient());
        closeStandaloneOrNavigate({ section: "clients", view: "overview", entityId: null, documentType: null });
    }
    function openClientDetails(clientId) {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("clients", { standalone: "1", view: "view", entityId: clientId });
            return;
        }
        setClientWorkspaceId(clientId);
        navigateRoute({ section: "clients", view: "view", entityId: clientId, documentType: null });
    }
    function openSupplierEditor(supplier) {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("suppliers", {
                standalone: "1",
                view: supplier ? "edit" : "new",
                ...(supplier ? { entityId: supplier.id } : {}),
            });
            return;
        }
        if (supplier) {
            setEditingSupplierId(supplier.id);
            setSupplierForm(mapSupplierToForm(supplier));
            navigateRoute({ section: "suppliers", view: "edit", entityId: supplier.id, documentType: null });
        }
        else {
            setEditingSupplierId(null);
            setSupplierForm(emptySupplier);
            navigateRoute({ section: "suppliers", view: "new", entityId: null, documentType: null });
        }
    }
    function openSupplierDetails(supplier) {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("suppliers", {
                standalone: "1",
                view: "view",
                entityId: supplier.id,
            });
            return;
        }
        setEditingSupplierId(supplier.id);
        setSupplierForm(mapSupplierToForm(supplier));
        navigateRoute({ section: "suppliers", view: "view", entityId: supplier.id, documentType: null });
    }
    function closeSupplierEditor() {
        setEditingSupplierId(null);
        setSupplierForm(emptySupplier);
        closeStandaloneOrNavigate({ section: "suppliers", view: "overview", entityId: null, documentType: null });
    }
    function openProductEditor(product) {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("products", {
                standalone: "1",
                view: product ? "edit" : "new",
                ...(product ? { entityId: product.id } : {}),
            });
            return;
        }
        if (product) {
            setEditingProductId(product.id);
            setProductForm(mapProductToForm(product));
            navigateRoute({ section: "products", view: "edit", entityId: product.id, documentType: null });
        }
        else {
            setEditingProductId(null);
            setProductForm(emptyProduct);
            navigateRoute({ section: "products", view: "new", entityId: null, documentType: null });
        }
    }
    function openProductDetails(product) {
        if (!product) {
            return;
        }
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("products", {
                standalone: "1",
                view: "view",
                entityId: product.id,
            });
            return;
        }
        setEditingProductId(product.id);
        setProductTab("tarifs");
        setProductForm(mapProductToForm(product));
        navigateRoute({ section: "products", view: "view", entityId: product.id, documentType: null });
    }
    function closeProductEditor() {
        setEditingProductId(null);
        setProductTab("tarifs");
        setProductForm(emptyProduct);
        closeStandaloneOrNavigate({ section: "products", view: "overview", entityId: null, documentType: null });
    }
    function openProductContextMenu(product, event) {
        event.preventDefault();
        setProductContextMenu({
            productId: product.id,
            x: Math.min(event.clientX, window.innerWidth - 280),
            y: Math.min(event.clientY, window.innerHeight - 360),
        });
    }
    function openClientContextMenu(client, event) {
        event.preventDefault();
        setClientContextMenu({
            clientId: client.id,
            x: Math.min(event.clientX, window.innerWidth - 280),
            y: Math.min(event.clientY, window.innerHeight - 320),
        });
    }
    function openSupplierContextMenu(supplier, event) {
        event.preventDefault();
        setSupplierContextMenu({
            supplierId: supplier.id,
            x: Math.min(event.clientX, window.innerWidth - 280),
            y: Math.min(event.clientY, window.innerHeight - 300),
        });
    }
    function openDocumentContextMenu(document, event) {
        event.preventDefault();
        setDocumentContextMenu({
            documentId: document.id,
            x: Math.min(event.clientX, window.innerWidth - 300),
            y: Math.min(event.clientY, window.innerHeight - 340),
        });
    }
    function openPurchaseContextMenu(invoice, event) {
        event.preventDefault();
        setPurchaseContextMenu({
            invoiceId: invoice.id,
            x: Math.min(event.clientX, window.innerWidth - 300),
            y: Math.min(event.clientY, window.innerHeight - 320),
        });
    }
    function openSalesContextMenu(invoice, event) {
        event.preventDefault();
        setSalesContextMenu({
            invoiceId: invoice.id,
            x: Math.min(event.clientX, window.innerWidth - 300),
            y: Math.min(event.clientY, window.innerHeight - 320),
        });
    }
    function openPaymentContextMenu(payment, event) {
        event.preventDefault();
        setPaymentContextMenu({
            paymentId: payment.id,
            x: Math.min(event.clientX, window.innerWidth - 280),
            y: Math.min(event.clientY, window.innerHeight - 260),
        });
    }
    function openStandaloneSectionWindow(section) {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow(section, { standalone: "1" });
            return;
        }
        openSection(section);
    }
    function startNewPurchaseEditorLocal() {
        setPurchaseForm(createPurchaseForm());
        setPurchaseSelectedLineIndex(0);
        setPurchaseSearchLineIndex(null);
        setSearch("");
        focusPurchaseCode(0);
    }
    function loadPurchaseInvoiceIntoEditor(invoice) {
        setPurchaseForm(mapPurchaseInvoiceToForm(invoice));
        setPurchaseSelectedLineIndex(0);
        setPurchaseSearchLineIndex(null);
        setSearch(invoice.invoiceNumber);
        requestAnimationFrame(() => focusPurchaseCode(0));
    }
    function openNewPurchaseEditor() {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("purchases", {
                section: "purchases",
                standalone: "1",
                view: "new",
                mode: "edit",
            });
            return;
        }
        startNewPurchaseEditorLocal();
        openSection("purchases");
    }
    async function openPurchaseInvoiceInternalPdf(invoiceId) {
        try {
            setError(null);
            const invoice = purchaseInvoices.find((item) => item.id === invoiceId) ?? null;
            if (!invoice || !Array.isArray(invoice.items)) {
                const loadedInvoice = await api.getPurchaseInvoice(invoiceId);
                setPurchaseInvoices((current) => {
                    const existingIndex = current.findIndex((item) => item.id === invoiceId);
                    if (existingIndex === -1) {
                        return [loadedInvoice, ...current];
                    }
                    const next = [...current];
                    next[existingIndex] = loadedInvoice;
                    return next;
                });
            }
            openInternalPreview({ kind: "purchase-invoice", id: invoiceId });
        }
        catch (previewError) {
            setError(previewError instanceof Error ? previewError.message : "Erreur ouverture apercu facture achat");
        }
    }
    function startNewSalesEditorLocal() {
        setSalesForm(createSalesForm());
        setSalesSelectedLineIndex(0);
        setSalesSearchLineIndex(null);
        setSearch("");
        focusSalesCode(0);
    }
    function loadSalesInvoiceIntoEditor(invoice) {
        setSalesForm(mapSalesInvoiceToForm(invoice));
        setSalesSelectedLineIndex(0);
        setSalesSearchLineIndex(null);
        setSearch(invoice.invoiceNumber);
        requestAnimationFrame(() => focusSalesCode(0));
    }
    function openNewSalesEditor() {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("sales", {
                section: "sales",
                standalone: "1",
                view: "new",
                mode: "edit",
            });
            return;
        }
        startNewSalesEditorLocal();
        openSection("sales");
    }
    function openPurchaseInvoiceOperation(invoiceId, options) {
        if (window.desktopBridge && runtime.isDesktop && options?.separateWindow !== false) {
            void window.desktopBridge.openSectionWindow("purchases", {
                section: "purchases",
                standalone: "1",
                view: options?.mode ?? "edit",
                entityId: invoiceId,
                preview: options?.preview ? "1" : "0",
            });
            return;
        }
        const invoice = purchaseInvoices.find((item) => item.id === invoiceId);
        if (!invoice) {
            setError("Facture achat introuvable.");
            return;
        }
        loadPurchaseInvoiceIntoEditor(invoice);
        setRoute({ section: "purchases", view: options?.mode ?? "edit", entityId: invoiceId, documentType: null });
        openSection("purchases");
        if (options?.preview) {
            void openPurchaseInvoiceInternalPdf(invoiceId);
        }
    }
    function openSalesInvoiceOperation(invoiceId, options) {
        if (window.desktopBridge && runtime.isDesktop && options?.separateWindow !== false) {
            void window.desktopBridge.openSectionWindow("sales", {
                section: "sales",
                standalone: "1",
                view: options?.mode ?? "edit",
                entityId: invoiceId,
                preview: options?.preview ? "1" : "0",
            });
            return;
        }
        const invoice = salesInvoices.find((item) => item.id === invoiceId);
        if (!invoice) {
            setError("Facture vente introuvable.");
            return;
        }
        loadSalesInvoiceIntoEditor(invoice);
        setRoute({ section: "sales", view: options?.mode ?? "edit", entityId: invoiceId, documentType: null });
        openSection("sales");
        if (options?.preview) {
            openInternalPreview({ kind: "sales-invoice", id: invoiceId });
        }
    }
    function openPaymentOperation(paymentId) {
        const payment = payments.find((item) => item.id === paymentId);
        if (!payment) {
            setError("Reglement introuvable.");
            return;
        }
        openInternalPreview({ kind: "payment", id: payment.id });
    }
    function assignPaymentReference(invoiceId) {
        if (paymentForm.direction === "INBOUND") {
            const invoice = selectedInboundClientInvoices.find((item) => item.id === invoiceId);
            setPaymentForm((current) => ({
                ...current,
                salesInvoiceId: invoiceId,
                amount: invoice ? String(invoice.balanceDue) : current.amount,
            }));
            return;
        }
        const invoice = selectedOutboundSupplierInvoices.find((item) => item.id === invoiceId);
        setPaymentForm((current) => ({
            ...current,
            purchaseInvoiceId: invoiceId,
            amount: invoice ? String(invoice.balanceDue) : current.amount,
        }));
    }
    function openSelectedPaymentReference(invoiceId) {
        if (paymentForm.direction === "INBOUND") {
            openSalesInvoiceOperation(invoiceId, { mode: "view", separateWindow: true });
            return;
        }
        openPurchaseInvoiceOperation(invoiceId, { mode: "view", separateWindow: true });
    }
    function openAccountLedgerOperation(entry) {
        if (entry.documentId) {
            if (salesInvoices.some((invoice) => invoice.id === entry.documentId)) {
                openSalesInvoiceOperation(entry.documentId, { mode: "view", separateWindow: true });
                return;
            }
            if (purchaseInvoices.some((invoice) => invoice.id === entry.documentId)) {
                openPurchaseInvoiceOperation(entry.documentId, { mode: "view", separateWindow: true });
                return;
            }
            if (businessDocuments.some((document) => document.id === entry.documentId)) {
                void openBusinessDocument(entry.documentId, { separateWindow: true, mode: "view" });
                return;
            }
        }
        if (entry.paymentId) {
            openPaymentOperation(entry.paymentId);
        }
    }
    function openPaymentLinkedOperation(payment) {
        if (payment.salesInvoiceId) {
            openSalesInvoiceOperation(payment.salesInvoiceId, { mode: "view", separateWindow: true });
            return;
        }
        if (payment.purchaseInvoiceId) {
            openPurchaseInvoiceOperation(payment.purchaseInvoiceId, { mode: "view", separateWindow: true });
            return;
        }
        if (payment.clientId) {
            openClientDetails(payment.clientId);
            return;
        }
        if (payment.supplierId) {
            const supplier = suppliers.find((item) => item.id === payment.supplierId);
            if (supplier) {
                openSupplierDetails(supplier);
            }
        }
    }
    function openPaymentPartnerOperation(payment) {
        if (payment.clientId) {
            openClientDetails(payment.clientId);
            return;
        }
        if (payment.supplierId) {
            const supplier = suppliers.find((item) => item.id === payment.supplierId);
            if (supplier) {
                openSupplierDetails(supplier);
            }
        }
    }
    async function generateCreditNoteFromSalesInvoice(invoiceId) {
        const invoice = salesInvoices.find((item) => item.id === invoiceId);
        if (!invoice) {
            throw new Error("Facture vente introuvable.");
        }
        const sourceDocument = businessDocuments.find((item) => item.documentNumber === invoice.invoiceNumber && item.type === "SALES_INVOICE");
        if (!sourceDocument) {
            throw new Error("Document facture introuvable pour cette vente.");
        }
        const generated = await api.generateBusinessDocument(sourceDocument.id, "CREDIT_NOTE");
        await openBusinessDocument(generated.id, { separateWindow: true, mode: "edit" });
    }
    function openStockContextMenu(level, event) {
        event.preventDefault();
        setStockContextMenu({
            productId: level.productId,
            warehouseId: level.warehouseId,
            x: Math.min(event.clientX, window.innerWidth - 280),
            y: Math.min(event.clientY, window.innerHeight - 280),
        });
    }
    function openStockMovementContextMenu(movement, event) {
        event.preventDefault();
        setStockMovementContextMenu({
            movementId: movement.id,
            x: Math.min(event.clientX, window.innerWidth - 280),
            y: Math.min(event.clientY, window.innerHeight - 280),
        });
    }
    function openProductMovementHistory(productId) {
        setProductContextMenu(null);
        setProductHistoryProductId(productId);
    }
    function openProductStockDialog(productId, mode, preferredWarehouseId = warehouses[0]?.id ?? "") {
        setProductContextMenu(null);
        setStockContextMenu(null);
        setAdjustmentForm({
            productId,
            warehouseId: preferredWarehouseId,
            quantityDelta: "",
            type: mode,
            notes: mode === "ADJUSTMENT_IN" ? "Entree rapide depuis la liste des articles" : "Sortie rapide depuis la liste des articles",
        });
        setProductStockAction({ productId, mode });
    }
    function openProductFamilyDialog(productId) {
        const product = products.find((item) => item.id === productId);
        setProductContextMenu(null);
        if (product) {
            setProductForm(mapProductToForm(product));
        }
        setProductFamilyProductId(productId);
    }
    function startNewDocumentEditorLocal(type = "DELIVERY_NOTE") {
        setSelectedDocumentId(null);
        setDocumentForm(createDocumentForm(type));
        setSelectedDocumentLineIndex(0);
        setDocumentSearchLineIndex(null);
        navigateRoute({ section: "documents", view: "new", entityId: null, documentType: type });
        setShowDocumentHistory(false);
        setShowDocumentChain(false);
        setShowDocumentLookup(false);
        setShowPrintPreview(false);
        setSearch("");
        focusDocumentCode(0);
    }
    function openNewDocumentEditor(type = "DELIVERY_NOTE") {
        if (window.desktopBridge && runtime.isDesktop) {
            void window.desktopBridge.openSectionWindow("documents", {
                standalone: "1",
                view: "new",
                newDocument: "1",
                documentType: type,
                mode: "edit",
            });
            return;
        }
        startNewDocumentEditorLocal(type);
    }
    function closeDocumentEditor() {
        setShowDocumentHistory(false);
        setShowDocumentChain(false);
        setShowDocumentLookup(false);
        setShowPrintPreview(false);
        setDocumentSearchLineIndex(null);
        setSelectedDocumentId(null);
        setSelectedDocumentLineIndex(0);
        setDocumentForm(createDocumentForm("DELIVERY_NOTE"));
        setDocumentClientCode("");
        closeStandaloneOrNavigate({ section: "documents", view: "overview", entityId: null, documentType: null });
    }
    function openSection(key) {
        navigateRoute({ section: key, view: "overview", entityId: null, documentType: null });
        setSearch("");
    }
    function loadDocumentIntoEditor(document, viewMode = "view") {
        setSelectedDocumentId(document.id);
        setSelectedDocumentLineIndex(0);
        setDocumentSearchLineIndex(null);
        setPrintPageIndex(0);
        setPrintCopies("1");
        setPrintOrientation("portrait");
        setPrintZoom(1);
        setShowDocumentHistory(false);
        setShowDocumentChain(false);
        setShowDocumentLookup(false);
        setShowPrintPreview(false);
        setDocumentForm({
            type: document.type,
            issueDate: document.issueDate.slice(0, 10),
            dueDate: document.dueDate ? document.dueDate.slice(0, 10) : "",
            clientId: document.clientId ?? "",
            supplierId: document.supplierId ?? "",
            warehouseId: document.warehouseId ?? "",
            notes: document.notes ?? "",
            lines: document.lines.map((line) => ({
                entryCode: line.productCode,
                productId: line.productId,
                quantity: String(line.quantity),
                unitPrice: String(line.unitPrice),
                discountAmount: String(line.discountAmount),
                taxRate: String(line.taxRate),
            })),
        });
        setDocumentClientCode(document.clientId ? clients.find((item) => item.id === document.clientId)?.code ?? "" : "");
        setSearch(document.documentNumber);
        navigateRoute({
            section: "documents",
            view: viewMode,
            entityId: document.id,
            documentType: document.type,
        });
    }
    async function saveCurrentDocumentDraft() {
        const payload = {
            type: documentForm.type,
            issueDate: documentForm.issueDate,
            dueDate: documentForm.dueDate || null,
            clientId: documentForm.clientId || null,
            supplierId: documentForm.supplierId || null,
            warehouseId: documentForm.warehouseId || null,
            notes: documentForm.notes || null,
            lines: documentForm.lines
                .filter((line) => line.productId)
                .map((line) => ({
                productId: line.productId,
                quantity: Number(line.quantity),
                unitPrice: Number(line.unitPrice),
                discountAmount: Number(line.discountAmount),
                taxRate: Number(line.taxRate),
            })),
        };
        if (selectedDocumentId && selectedDocument?.status === "DRAFT") {
            const updated = await api.updateBusinessDocument(selectedDocumentId, payload);
            setSelectedDocumentId(updated.id);
            return;
        }
        const created = await api.createBusinessDocument(payload);
        setSelectedDocumentId(created.id);
    }
    function updateSelectedDocumentLine(patch) {
        setDocumentForm((current) => ({
            ...current,
            lines: current.lines.map((line, index) => index === selectedDocumentLineIndex ? { ...line, ...patch } : line),
        }));
    }
    function nextDocumentTargets(type) {
        switch (type) {
            case "QUOTATION":
                return ["CLIENT_ORDER", "PROFORMA_INVOICE"];
            case "CLIENT_ORDER":
                return ["DELIVERY_NOTE", "SALES_INVOICE"];
            case "DELIVERY_NOTE":
                return ["SALES_INVOICE"];
            case "SALES_INVOICE":
                return ["CREDIT_NOTE"];
            case "SUPPLIER_ORDER":
                return ["GOODS_RECEIPT", "SUPPLIER_INVOICE"];
            case "GOODS_RECEIPT":
                return ["SUPPLIER_INVOICE"];
            default:
                return [];
        }
    }
    const filteredRoles = roles.filter((item) => `${item.code} ${item.name} ${item.description ?? ""}`.toLowerCase().includes(search.toLowerCase()));
    const filteredUsers = users.filter((item) => `${item.fullName} ${item.email} ${item.roleName}`.toLowerCase().includes(search.toLowerCase()));
    const filteredClients = clients.filter((item) => `${item.code} ${item.companyName} ${item.city ?? ""}`.toLowerCase().includes(search.toLowerCase()));
    const filteredSuppliers = suppliers.filter((item) => `${item.code} ${item.companyName} ${item.city ?? ""}`.toLowerCase().includes(search.toLowerCase()));
    const filteredPurchaseInvoices = purchaseInvoices.filter((item) => `${item.invoiceNumber} ${item.supplierName} ${item.warehouseName}`.toLowerCase().includes(search.toLowerCase()));
    const filteredSalesInvoices = salesInvoices.filter((item) => `${item.invoiceNumber} ${item.clientName} ${item.warehouseName}`.toLowerCase().includes(search.toLowerCase()));
    const filteredPayments = payments.filter((item) => `${item.paymentNumber} ${item.clientName ?? ""} ${item.supplierName ?? ""} ${item.paymentMethodName}`.toLowerCase().includes(search.toLowerCase()));
    const filteredBusinessDocuments = businessDocuments.filter((item) => `${item.documentNumber} ${item.type} ${item.clientName ?? ""} ${item.supplierName ?? ""}`.toLowerCase().includes(search.toLowerCase()));
    const filteredCategories = categories.filter((item) => `${item.code} ${item.name}`.toLowerCase().includes(search.toLowerCase()));
    const filteredWarehouses = warehouses.filter((item) => `${item.code} ${item.name} ${item.location ?? ""}`.toLowerCase().includes(search.toLowerCase()));
    const filteredProducts = products.filter((item) => `${item.code} ${item.name} ${item.categoryName}`.toLowerCase().includes(search.toLowerCase()));
    const filteredLevels = stockLevels.filter((item) => `${item.productCode} ${item.productName} ${item.warehouseName}`.toLowerCase().includes(search.toLowerCase()));
    const filteredMovements = stockMovements.filter((item) => `${item.productName} ${item.warehouseName} ${item.type}`.toLowerCase().includes(search.toLowerCase()));
    const selectedProductForContext = productContextMenu ? products.find((item) => item.id === productContextMenu.productId) ?? null : null;
    const selectedClientForContext = clientContextMenu ? clients.find((item) => item.id === clientContextMenu.clientId) ?? null : null;
    const selectedSupplierForContext = supplierContextMenu ? suppliers.find((item) => item.id === supplierContextMenu.supplierId) ?? null : null;
    const selectedDocumentForContext = documentContextMenu ? deliveryNoteRegistry.items.find((item) => item.id === documentContextMenu.documentId) ?? null : null;
    const selectedPurchaseForContext = purchaseContextMenu ? purchaseInvoices.find((item) => item.id === purchaseContextMenu.invoiceId) ?? null : null;
    const selectedSalesForContext = salesContextMenu ? salesInvoices.find((item) => item.id === salesContextMenu.invoiceId) ?? null : null;
    const selectedPaymentForContext = paymentContextMenu ? payments.find((item) => item.id === paymentContextMenu.paymentId) ?? null : null;
    const selectedStockForContext = stockContextMenu
        ? filteredLevels.find((item) => item.productId === stockContextMenu.productId && item.warehouseId === stockContextMenu.warehouseId) ?? null
        : null;
    const selectedStockMovementForContext = stockMovementContextMenu
        ? filteredMovements.find((item) => item.id === stockMovementContextMenu.movementId) ?? null
        : null;
    const selectedProductForHistory = productHistoryProductId ? products.find((item) => item.id === productHistoryProductId) ?? null : null;
    const selectedProductMovementRows = productHistoryProductId ? stockMovements.filter((item) => item.productId === productHistoryProductId) : [];
    const selectedProductForFamily = productFamilyProductId ? products.find((item) => item.id === productFamilyProductId) ?? null : null;
    const currentEditingProduct = editingProductId ? products.find((item) => item.id === editingProductId) ?? null : null;
    const currentEditingProductCategoryName = productForm.categoryId
        ? categories.find((item) => item.id === productForm.categoryId)?.name ?? "-"
        : "-";
    const isPurchaseReadOnlyView = active === "purchases" && route.view === "view";
    const isSalesReadOnlyView = active === "sales" && route.view === "view";
    const isSupplierReadOnlyView = active === "suppliers" && route.view === "view";
    const isProductReadOnlyView = active === "products" && route.view === "view";
    const previewStockMovement = printPreviewSource?.kind === "stock-movement"
        ? stockMovements.find((item) => item.id === printPreviewSource.id) ?? null
        : null;
    const previewStockMovementProduct = previewStockMovement
        ? products.find((item) => item.id === previewStockMovement.productId) ?? null
        : null;
    const salesInvoiceById = new Map(salesInvoices.map((invoice) => [invoice.id, invoice]));
    const purchaseInvoiceById = new Map(purchaseInvoices.map((invoice) => [invoice.id, invoice]));
    const openSalesInvoices = salesInvoices.filter((invoice) => invoice.status === "POSTED" && invoice.balanceDue > 0);
    const openPurchaseInvoices = purchaseInvoices.filter((invoice) => invoice.status === "POSTED" && invoice.balanceDue > 0);
    const selectedInboundClientInvoices = paymentForm.clientId
        ? openSalesInvoices.filter((invoice) => invoice.clientId === paymentForm.clientId)
        : openSalesInvoices;
    const selectedOutboundSupplierInvoices = paymentForm.supplierId
        ? openPurchaseInvoices.filter((invoice) => invoice.supplierId === paymentForm.supplierId)
        : openPurchaseInvoices;
    const selectedPaymentClient = paymentForm.clientId
        ? clients.find((item) => item.id === paymentForm.clientId) ?? null
        : null;
    const selectedPaymentSupplier = paymentForm.supplierId
        ? suppliers.find((item) => item.id === paymentForm.supplierId) ?? null
        : null;
    const selectedPaymentInvoice = paymentForm.direction === "INBOUND"
        ? (paymentForm.salesInvoiceId ? salesInvoiceById.get(paymentForm.salesInvoiceId) ?? null : null)
        : (paymentForm.purchaseInvoiceId ? purchaseInvoiceById.get(paymentForm.purchaseInvoiceId) ?? null : null);
    const selectedPaymentPartnerOutstanding = (paymentForm.direction === "INBOUND"
        ? selectedInboundClientInvoices
        : selectedOutboundSupplierInvoices)
        .reduce((sum, invoice) => sum + invoice.balanceDue, 0);
    const selectedPaymentPartnerBalance = paymentForm.direction === "INBOUND"
        ? (selectedPaymentClient?.currentBalance ?? 0)
        : (selectedPaymentSupplier?.currentBalance ?? 0);
    const selectedPaymentReferenceBalance = selectedPaymentInvoice?.balanceDue ?? selectedPaymentPartnerBalance;
    const paymentAmountValue = Number(paymentForm.amount || 0);
    const paymentRemainingAfterEntry = Math.max(selectedPaymentReferenceBalance - paymentAmountValue, 0);
    const selectedPaymentInvoices = paymentForm.direction === "INBOUND"
        ? selectedInboundClientInvoices
        : selectedOutboundSupplierInvoices;
    const selectedPaymentInvoiceCount = selectedPaymentInvoices.length;
    const selectedPaymentOldestDueDate = selectedPaymentInvoices
        .map((invoice) => invoice.dueDate)
        .filter((date) => Boolean(date))
        .sort()[0] ?? null;
    const hasPaymentReference = Boolean(selectedPaymentInvoice || selectedPaymentClient || selectedPaymentSupplier);
    const paymentWouldOverpay = Boolean(hasPaymentReference
        && paymentAmountValue > 0
        && paymentAmountValue > selectedPaymentReferenceBalance);
    const monthStart = new Date();
    monthStart.setHours(0, 0, 0, 0);
    monthStart.setDate(1);
    const monthEnd = new Date(monthStart);
    monthEnd.setMonth(monthEnd.getMonth() + 1);
    const monthlyInboundAmount = payments
        .filter((item) => item.direction === "INBOUND")
        .filter((item) => {
        const date = new Date(item.paymentDate);
        return date >= monthStart && date < monthEnd;
    })
        .reduce((sum, item) => sum + item.amount, 0);
    const monthlyOutboundAmount = payments
        .filter((item) => item.direction === "OUTBOUND")
        .filter((item) => {
        const date = new Date(item.paymentDate);
        return date >= monthStart && date < monthEnd;
    })
        .reduce((sum, item) => sum + item.amount, 0);
    const totalReceivablesOpen = openSalesInvoices.reduce((sum, item) => sum + item.balanceDue, 0);
    const totalPayablesOpen = openPurchaseInvoices.reduce((sum, item) => sum + item.balanceDue, 0);
    const canSubmitPayment = Boolean(paymentForm.paymentMethodId
        && paymentForm.paymentDate
        && paymentAmountValue > 0
        && !paymentWouldOverpay
        && (paymentForm.direction === "INBOUND"
            ? (paymentForm.clientId || paymentForm.salesInvoiceId)
            : (paymentForm.supplierId || paymentForm.purchaseInvoiceId)));
    const activeWindow = navItems.find((item) => item.key === active) ?? navItems[0];
    const isStandaloneFeatureWindow = launchParams.standalone || (active === "documents" && (launchParams.newDocument || Boolean(launchParams.documentId)));
    const isStandaloneDocumentWindow = isStandaloneFeatureWindow && active === "documents";
    const isStandalonePurchaseWindow = active === "purchases" && launchParams.standalone;
    const isStandaloneSalesWindow = active === "sales" && launchParams.standalone;
    const hideDocumentRegistry = isStandaloneDocumentWindow && (launchParams.newDocument || Boolean(launchParams.documentId));
    const selectedDocument = selectedDocumentId ? businessDocuments.find((item) => item.id === selectedDocumentId) ?? null : null;
    const documentStatus = selectedDocument?.status ?? "DRAFT";
    const documentLocked = selectedDocument ? selectedDocument.status !== "DRAFT" : false;
    const selectedDocumentIndex = selectedDocument ? filteredBusinessDocuments.findIndex((item) => item.id === selectedDocument.id) : -1;
    const previousDocument = selectedDocumentIndex >= 0 && selectedDocumentIndex < filteredBusinessDocuments.length - 1 ? filteredBusinessDocuments[selectedDocumentIndex + 1] : null;
    const nextDocument = selectedDocumentIndex > 0 ? filteredBusinessDocuments[selectedDocumentIndex - 1] : null;
    const currentClientWorkspace = clientWorkspaceId
        ? clients.find((item) => item.id === clientWorkspaceId) ?? null
        : null;
    const currentClientInvoices = currentClientWorkspace ? salesInvoices.filter((invoice) => invoice.clientId === currentClientWorkspace.id) : [];
    const currentClientPayments = currentClientWorkspace ? payments.filter((payment) => payment.clientId === currentClientWorkspace.id) : [];
    const currentClientLedgerEntries = currentClientWorkspace ? accountLedger.filter((entry) => entry.clientId === currentClientWorkspace.id) : [];
    const currentSupplierWorkspace = editingSupplierId
        ? suppliers.find((item) => item.id === editingSupplierId) ?? null
        : null;
    const currentSupplierInvoices = currentSupplierWorkspace ? purchaseInvoices.filter((invoice) => invoice.supplierId === currentSupplierWorkspace.id) : [];
    const currentSupplierPayments = currentSupplierWorkspace ? payments.filter((payment) => payment.supplierId === currentSupplierWorkspace.id) : [];
    const currentSupplierLedgerEntries = currentSupplierWorkspace ? accountLedger.filter((entry) => entry.supplierId === currentSupplierWorkspace.id) : [];
    const currentDocumentClient = clients.find((item) => item.id === documentForm.clientId) ?? null;
    const currentDocumentSupplier = suppliers.find((item) => item.id === documentForm.supplierId) ?? null;
    const currentDocumentWarehouse = warehouses.find((item) => item.id === documentForm.warehouseId) ?? null;
    const currentSalesClient = clients.find((item) => item.id === salesForm.clientId) ?? null;
    const currentPurchaseSupplier = suppliers.find((item) => item.id === purchaseForm.supplierId) ?? null;
    const currentSalesWarehouse = warehouses.find((item) => item.id === salesForm.warehouseId) ?? null;
    const currentPurchaseWarehouse = warehouses.find((item) => item.id === purchaseForm.warehouseId) ?? null;
    const stockByWarehouseProduct = new Map(stockLevels.map((item) => [`${item.warehouseId}:${item.productId}`, item]));
    const documentLinesWithProducts = documentForm.lines
        .map((line) => ({
        line,
        product: products.find((item) => item.id === line.productId) ?? null,
    }))
        .filter((entry) => entry.product);
    const documentGrossAmount = documentLinesWithProducts.reduce((sum, entry) => {
        const quantity = Number(entry.line.quantity || 0);
        const unitPrice = Number(entry.line.unitPrice || 0);
        return sum + quantity * unitPrice;
    }, 0);
    const documentDiscountAmount = documentLinesWithProducts.reduce((sum, entry) => sum + Number(entry.line.discountAmount || 0), 0);
    const documentSubtotal = documentLinesWithProducts.reduce((sum, entry) => {
        const quantity = Number(entry.line.quantity || 0);
        const unitPrice = Number(entry.line.unitPrice || 0);
        const discount = Number(entry.line.discountAmount || 0);
        return sum + Math.max(quantity * unitPrice - discount, 0);
    }, 0);
    const documentTaxAmount = documentLinesWithProducts.reduce((sum, entry) => {
        const quantity = Number(entry.line.quantity || 0);
        const unitPrice = Number(entry.line.unitPrice || 0);
        const discount = Number(entry.line.discountAmount || 0);
        const base = Math.max(quantity * unitPrice - discount, 0);
        const taxRate = Number(entry.line.taxRate || 0);
        return sum + base * (taxRate / 100);
    }, 0);
    const documentTaxBreakdown = [...new Set([...deliveryNoteTaxRates, ...documentForm.lines.map((line) => Number(line.taxRate || 0)).filter((value) => value >= 0)])]
        .sort((left, right) => left - right)
        .map((rate) => {
        const baseAmount = documentForm.lines.reduce((sum, line) => {
            if (Number(line.taxRate || 0) !== rate) {
                return sum;
            }
            const quantity = Number(line.quantity || 0);
            const unitPrice = Number(line.unitPrice || 0);
            const discount = Number(line.discountAmount || 0);
            return sum + Math.max(quantity * unitPrice - discount, 0);
        }, 0);
        return {
            rate,
            baseAmount,
            taxAmount: baseAmount * (rate / 100),
        };
    });
    const documentLineDiagnostics = documentForm.lines.map((line) => {
        const product = products.find((item) => item.id === line.productId) ?? null;
        const quantity = Number(line.quantity || 0);
        const stockLevel = line.productId && currentDocumentWarehouse
            ? stockByWarehouseProduct.get(`${currentDocumentWarehouse.id}:${line.productId}`) ?? null
            : null;
        const availableStock = stockLevel?.quantity ?? 0;
        const stockShortage = documentForm.type === "DELIVERY_NOTE" && line.productId && currentDocumentWarehouse ? quantity > availableStock : false;
        return {
            product,
            quantity,
            availableStock,
            stockShortage,
            packaging: product?.packagingFormat ?? product?.unitLabel ?? "-",
        };
    });
    const clientEncours = currentDocumentClient ? Math.max(currentDocumentClient.creditLimit - currentDocumentClient.currentBalance, 0) : 0;
    const clientCreditExceeded = currentDocumentClient ? currentDocumentClient.currentBalance > currentDocumentClient.creditLimit : false;
    const documentStampAmount = fiscalSettings?.stampDutyEnabled ? Number(fiscalSettings.stampDutyAmount) : 0;
    const documentCostAmount = documentLinesWithProducts.reduce((sum, entry) => sum + (Number(entry.line.quantity || 0) * (entry.product?.purchasePrice ?? 0)), 0);
    const documentMarginAmount = Math.max(documentSubtotal - documentCostAmount, 0);
    const documentMarginRate = documentSubtotal > 0 ? (documentMarginAmount / documentSubtotal) * 100 : 0;
    const documentDiscountRate = documentGrossAmount > 0 ? (documentDiscountAmount / documentGrossAmount) * 100 : 0;
    const documentAverageTaxRate = documentSubtotal > 0 ? (documentTaxAmount / documentSubtotal) * 100 : 0;
    const documentTotalQuantity = documentForm.lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
    const documentDistinctProducts = documentLinesWithProducts.length;
    const documentShortageCount = documentLineDiagnostics.filter((line) => line.stockShortage).length;
    const documentRequiresAuthorization = documentForm.type === "DELIVERY_NOTE";
    const documentEntryLocked = documentLocked || (documentRequiresAuthorization && !documentEditAuthorized);
    const documentNetAmount = documentSubtotal
        + documentTaxAmount
        + documentStampAmount;
    const canValidateSelectedDocument = Boolean(selectedDocumentId
        && selectedDocument?.status === "DRAFT"
        && documentForm.lines.some((line) => line.productId)
        && !documentLineDiagnostics.some((line) => line.stockShortage));
    const linkedDocuments = selectedDocument ? [...selectedDocument.incomingLinks, ...selectedDocument.outgoingLinks] : [];
    const selectorClients = clients.filter((item) => `${item.code} ${item.companyName} ${item.city ?? ""}`.toLowerCase().includes(selectorSearch.toLowerCase()));
    const selectorSuppliers = suppliers.filter((item) => `${item.code} ${item.companyName} ${item.city ?? ""}`.toLowerCase().includes(selectorSearch.toLowerCase()));
    const selectorWarehouses = warehouses.filter((item) => `${item.code} ${item.name} ${item.location ?? ""}`.toLowerCase().includes(selectorSearch.toLowerCase()));
    const selectorProducts = products.filter((item) => `${item.code} ${item.barcode ?? ""} ${item.name}`.toLowerCase().includes(selectorSearch.toLowerCase()));
    const purchaseCurrentSupplier = suppliers.find((item) => item.id === purchaseForm.supplierId) ?? null;
    const purchaseCurrentWarehouse = warehouses.find((item) => item.id === purchaseForm.warehouseId) ?? null;
    const salesCurrentClient = clients.find((item) => item.id === salesForm.clientId) ?? null;
    const salesCurrentWarehouse = warehouses.find((item) => item.id === salesForm.warehouseId) ?? null;
    const purchaseLinesWithProducts = purchaseForm.items
        .map((line) => ({
        line,
        product: products.find((item) => item.id === line.productId) ?? null,
    }))
        .filter((entry) => entry.product);
    const salesLinesWithProducts = salesForm.items
        .map((line) => ({
        line,
        product: products.find((item) => item.id === line.productId) ?? null,
    }))
        .filter((entry) => entry.product);
    const purchaseGrossAmount = purchaseLinesWithProducts.reduce((sum, entry) => sum + Number(entry.line.quantity || 0) * Number(entry.line.unitPrice || 0), 0);
    const salesGrossAmount = salesLinesWithProducts.reduce((sum, entry) => sum + Number(entry.line.quantity || 0) * Number(entry.line.unitPrice || 0), 0);
    const purchaseDiscountAmount = purchaseLinesWithProducts.reduce((sum, entry) => sum + Number(entry.line.discountAmount || 0), 0);
    const salesDiscountAmount = salesLinesWithProducts.reduce((sum, entry) => sum + Number(entry.line.discountAmount || 0), 0);
    const purchaseSubtotal = purchaseLinesWithProducts.reduce((sum, entry) => {
        const quantity = Number(entry.line.quantity || 0);
        const unitPrice = Number(entry.line.unitPrice || 0);
        const discount = Number(entry.line.discountAmount || 0);
        return sum + Math.max(quantity * unitPrice - discount, 0);
    }, 0);
    const salesSubtotal = salesLinesWithProducts.reduce((sum, entry) => {
        const quantity = Number(entry.line.quantity || 0);
        const unitPrice = Number(entry.line.unitPrice || 0);
        const discount = Number(entry.line.discountAmount || 0);
        return sum + Math.max(quantity * unitPrice - discount, 0);
    }, 0);
    const purchaseTaxAmount = purchaseLinesWithProducts.reduce((sum, entry) => {
        const quantity = Number(entry.line.quantity || 0);
        const unitPrice = Number(entry.line.unitPrice || 0);
        const discount = Number(entry.line.discountAmount || 0);
        const base = Math.max(quantity * unitPrice - discount, 0);
        return sum + base * (Number(entry.line.taxRate || 0) / 100);
    }, 0);
    const salesTaxAmount = salesLinesWithProducts.reduce((sum, entry) => {
        const quantity = Number(entry.line.quantity || 0);
        const unitPrice = Number(entry.line.unitPrice || 0);
        const discount = Number(entry.line.discountAmount || 0);
        const base = Math.max(quantity * unitPrice - discount, 0);
        return sum + base * (Number(entry.line.taxRate || 0) / 100);
    }, 0);
    const purchaseTaxBreakdown = [...new Set([...deliveryNoteTaxRates, ...purchaseForm.items.map((line) => Number(line.taxRate || 0)).filter((value) => value >= 0)])]
        .sort((left, right) => left - right)
        .map((rate) => {
        const baseAmount = purchaseForm.items.reduce((sum, line) => {
            if (Number(line.taxRate || 0) !== rate) {
                return sum;
            }
            return sum + Math.max(Number(line.quantity || 0) * Number(line.unitPrice || 0) - Number(line.discountAmount || 0), 0);
        }, 0);
        return { rate, baseAmount, taxAmount: baseAmount * (rate / 100) };
    });
    const salesTaxBreakdown = [...new Set([...deliveryNoteTaxRates, ...salesForm.items.map((line) => Number(line.taxRate || 0)).filter((value) => value >= 0)])]
        .sort((left, right) => left - right)
        .map((rate) => {
        const baseAmount = salesForm.items.reduce((sum, line) => {
            if (Number(line.taxRate || 0) !== rate) {
                return sum;
            }
            return sum + Math.max(Number(line.quantity || 0) * Number(line.unitPrice || 0) - Number(line.discountAmount || 0), 0);
        }, 0);
        return { rate, baseAmount, taxAmount: baseAmount * (rate / 100) };
    });
    const purchaseLineDiagnostics = purchaseForm.items.map((line) => {
        const product = products.find((item) => item.id === line.productId) ?? null;
        const stockLevel = line.productId && purchaseCurrentWarehouse
            ? stockByWarehouseProduct.get(`${purchaseCurrentWarehouse.id}:${line.productId}`) ?? null
            : null;
        return {
            product,
            availableStock: stockLevel?.quantity ?? product?.totalStock ?? 0,
            packaging: product?.packagingFormat ?? product?.unitLabel ?? "-",
        };
    });
    const salesLineDiagnostics = salesForm.items.map((line) => {
        const product = products.find((item) => item.id === line.productId) ?? null;
        const quantity = Number(line.quantity || 0);
        const stockLevel = line.productId && salesCurrentWarehouse
            ? stockByWarehouseProduct.get(`${salesCurrentWarehouse.id}:${line.productId}`) ?? null
            : null;
        const availableStock = stockLevel?.quantity ?? 0;
        return {
            product,
            availableStock,
            stockShortage: Boolean(line.productId && salesCurrentWarehouse && quantity > availableStock),
            packaging: product?.packagingFormat ?? product?.unitLabel ?? "-",
        };
    });
    const salesNetAmount = salesSubtotal + salesTaxAmount + (fiscalSettings?.stampDutyEnabled ? Number(fiscalSettings.stampDutyAmount) : 0);
    const purchaseNetAmount = purchaseSubtotal + purchaseTaxAmount;
    const purchaseTotalQuantity = purchaseForm.items.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
    const salesTotalQuantity = salesForm.items.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
    const purchaseDistinctProducts = purchaseLinesWithProducts.length;
    const salesDistinctProducts = salesLinesWithProducts.length;
    const salesCreditHeadroom = Math.max((salesCurrentClient?.creditLimit ?? 0) - (salesCurrentClient?.currentBalance ?? 0), 0);
    const purchaseAverageTaxRate = purchaseSubtotal > 0 ? (purchaseTaxAmount / purchaseSubtotal) * 100 : 0;
    const salesAverageTaxRate = salesSubtotal > 0 ? (salesTaxAmount / salesSubtotal) * 100 : 0;
    const canSubmitPurchase = Boolean(purchaseForm.supplierId
        && purchaseForm.warehouseId
        && purchaseForm.items.some((line) => line.productId && Number(line.quantity || 0) > 0));
    const hasSalesStockShortage = salesLineDiagnostics.some((line) => line.stockShortage);
    const hasSalesRequiredFields = Boolean(salesForm.clientId
        && salesForm.warehouseId
        && salesForm.items.some((line) => line.productId && Number(line.quantity || 0) > 0));
    const canSubmitSales = Boolean(hasSalesRequiredFields
        && (salesForm.status === "DRAFT" || !hasSalesStockShortage));
    const printLines = documentLinesWithProducts.map(({ line, product }) => {
        const quantity = Number(line.quantity || 0);
        const unitPrice = Number(line.unitPrice || 0);
        const discount = Number(line.discountAmount || 0);
        const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
        const lineHt = Math.max(quantity * unitPrice - discount, 0);
        return {
            code: product?.code ?? "",
            name: product?.name ?? "",
            quantity,
            unitPrice,
            discount,
            unitHt,
            lineHt,
            taxRate: Number(line.taxRate || 0),
        };
    });
    const previewBusinessDocument = printPreviewSource?.kind === "business-document"
        ? (selectedDocument?.id === printPreviewSource.id ? selectedDocument : businessDocuments.find((item) => item.id === printPreviewSource.id) ?? null)
        : null;
    const previewPurchaseInvoice = printPreviewSource?.kind === "purchase-invoice"
        ? purchaseInvoices.find((item) => item.id === printPreviewSource.id) ?? null
        : null;
    const previewSalesInvoice = printPreviewSource?.kind === "sales-invoice"
        ? salesInvoices.find((item) => item.id === printPreviewSource.id) ?? null
        : null;
    const previewPayment = printPreviewSource?.kind === "payment"
        ? payments.find((item) => item.id === printPreviewSource.id) ?? null
        : null;
    const sortedDeliveryNoteRegistryItems = [...deliveryNoteRegistry.items].sort((left, right) => {
        const direction = deliveryNoteSortDirection === "asc" ? 1 : -1;
        const leftValue = left[deliveryNoteSortField];
        const rightValue = right[deliveryNoteSortField];
        if (typeof leftValue === "number" && typeof rightValue === "number") {
            return (leftValue - rightValue) * direction;
        }
        return String(leftValue ?? "").localeCompare(String(rightValue ?? ""), "fr", { numeric: true }) * direction;
    });
    const previewPartyClient = previewSalesInvoice
        ? clients.find((item) => item.id === previewSalesInvoice.clientId) ?? null
        : previewBusinessDocument?.clientId
            ? clients.find((item) => item.id === previewBusinessDocument.clientId) ?? null
            : null;
    const previewPartySupplier = previewPurchaseInvoice
        ? suppliers.find((item) => item.id === previewPurchaseInvoice.supplierId) ?? null
        : previewBusinessDocument?.supplierId
            ? suppliers.find((item) => item.id === previewBusinessDocument.supplierId) ?? null
            : null;
    const previewWarehouseName = previewSalesInvoice?.warehouseName
        ?? previewPurchaseInvoice?.warehouseName
        ?? previewBusinessDocument?.warehouseName
        ?? currentDocumentWarehouse?.name
        ?? "-";
    const previewLines = printPreviewSource?.kind === "sales-invoice" && previewSalesInvoice
        ? previewSalesInvoice.items.map((line) => ({
            code: line.productCode,
            name: line.productName,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            discount: line.discountAmount,
            unitHt: line.quantity > 0 ? Math.max((line.quantity * line.unitPrice - line.discountAmount) / line.quantity, 0) : line.unitPrice,
            lineHt: line.lineSubtotal,
            taxRate: line.taxRate,
        }))
        : printPreviewSource?.kind === "purchase-invoice" && previewPurchaseInvoice
            ? previewPurchaseInvoice.items.map((line) => ({
                code: line.productCode,
                name: line.productName,
                quantity: line.quantity,
                unitPrice: line.unitPrice,
                discount: line.discountAmount,
                unitHt: line.quantity > 0 ? Math.max((line.quantity * line.unitPrice - line.discountAmount) / line.quantity, 0) : line.unitPrice,
                lineHt: line.lineSubtotal,
                taxRate: line.taxRate,
            }))
            : printPreviewSource?.kind === "payment" && previewPayment
                ? [{
                        code: previewPayment.paymentMethodName,
                        name: previewPayment.notes || "Reglement",
                        quantity: 1,
                        unitPrice: previewPayment.amount,
                        discount: 0,
                        unitHt: previewPayment.amount,
                        lineHt: previewPayment.amount,
                        taxRate: 0,
                    }]
                : printPreviewSource?.kind === "stock-movement" && previewStockMovement
                    ? [{
                            code: previewStockMovementProduct?.code ?? previewStockMovement.productId,
                            name: previewStockMovement.productName,
                            quantity: previewStockMovement.quantity,
                            unitPrice: 0,
                            discount: 0,
                            unitHt: 0,
                            lineHt: 0,
                            taxRate: 0,
                        }]
                    : printLines;
    const previewGrossAmount = printPreviewSource?.kind === "sales-invoice" && previewSalesInvoice
        ? previewSalesInvoice.items.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
        : printPreviewSource?.kind === "purchase-invoice" && previewPurchaseInvoice
            ? previewPurchaseInvoice.items.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
            : printPreviewSource?.kind === "payment" && previewPayment
                ? previewPayment.amount
                : documentGrossAmount;
    const previewDiscountAmount = printPreviewSource?.kind === "sales-invoice" && previewSalesInvoice
        ? previewSalesInvoice.items.reduce((sum, line) => sum + line.discountAmount, 0)
        : printPreviewSource?.kind === "purchase-invoice" && previewPurchaseInvoice
            ? previewPurchaseInvoice.items.reduce((sum, line) => sum + line.discountAmount, 0)
            : 0;
    const previewSubtotalAmount = printPreviewSource?.kind === "sales-invoice" && previewSalesInvoice
        ? previewSalesInvoice.subtotal
        : printPreviewSource?.kind === "purchase-invoice" && previewPurchaseInvoice
            ? previewPurchaseInvoice.subtotal
            : printPreviewSource?.kind === "payment" && previewPayment
                ? previewPayment.amount
                : printPreviewSource?.kind === "stock-movement" && previewStockMovement
                    ? previewStockMovement.quantity
                    : documentSubtotal;
    const previewTaxAmount = printPreviewSource?.kind === "sales-invoice" && previewSalesInvoice
        ? previewSalesInvoice.taxAmount
        : printPreviewSource?.kind === "purchase-invoice" && previewPurchaseInvoice
            ? previewPurchaseInvoice.taxAmount
            : 0;
    const previewNetAmount = printPreviewSource?.kind === "sales-invoice" && previewSalesInvoice
        ? previewSalesInvoice.totalAmount
        : printPreviewSource?.kind === "purchase-invoice" && previewPurchaseInvoice
            ? previewPurchaseInvoice.totalAmount
            : printPreviewSource?.kind === "payment" && previewPayment
                ? previewPayment.amount
                : printPreviewSource?.kind === "stock-movement" && previewStockMovement
                    ? previewStockMovement.quantity
                    : documentNetAmount;
    const previewTaxBreakdown = printPreviewSource?.kind === "sales-invoice" && previewSalesInvoice
        ? Array.from(previewSalesInvoice.items.reduce((map, line) => {
            const entry = map.get(line.taxRate) ?? { rate: line.taxRate, baseAmount: 0, taxAmount: 0 };
            entry.baseAmount += line.lineSubtotal;
            entry.taxAmount += line.lineTaxAmount;
            map.set(line.taxRate, entry);
            return map;
        }, new Map()).values())
        : printPreviewSource?.kind === "purchase-invoice" && previewPurchaseInvoice
            ? Array.from(previewPurchaseInvoice.items.reduce((map, line) => {
                const entry = map.get(line.taxRate) ?? { rate: line.taxRate, baseAmount: 0, taxAmount: 0 };
                entry.baseAmount += line.lineSubtotal;
                entry.taxAmount += line.lineTaxAmount;
                map.set(line.taxRate, entry);
                return map;
            }, new Map()).values())
            : printPreviewSource?.kind === "payment"
                ? []
                : printPreviewSource?.kind === "stock-movement"
                    ? []
                    : documentTaxBreakdown;
    const previewDocumentLabel = printPreviewSource?.kind === "sales-invoice"
        ? "Facture vente"
        : printPreviewSource?.kind === "purchase-invoice"
            ? "Facture achat"
            : printPreviewSource?.kind === "payment"
                ? "Recu paiement"
                : printPreviewSource?.kind === "stock-movement"
                    ? "Mouvement de stock"
                    : (documentTypeOptions.find((option) => option.value === documentForm.type)?.label ?? documentForm.type);
    const previewDocumentNumber = previewSalesInvoice?.invoiceNumber
        ?? previewPurchaseInvoice?.invoiceNumber
        ?? previewPayment?.paymentNumber
        ?? (previewStockMovement ? `MVT-${previewStockMovement.id.slice(0, 8).toUpperCase()}` : null)
        ?? previewBusinessDocument?.documentNumber
        ?? selectedDocument?.documentNumber
        ?? "Document";
    const previewIssueDate = previewSalesInvoice?.issueDate?.slice(0, 10)
        ?? previewPurchaseInvoice?.issueDate?.slice(0, 10)
        ?? previewPayment?.paymentDate?.slice(0, 10)
        ?? previewStockMovement?.createdAt?.slice(0, 10)
        ?? documentForm.issueDate;
    const previewPartyName = previewPartyClient?.companyName
        ?? previewPartySupplier?.companyName
        ?? previewPayment?.clientName
        ?? previewPayment?.supplierName
        ?? previewStockMovement?.productName
        ?? currentDocumentClient?.companyName
        ?? currentDocumentSupplier?.companyName
        ?? "-";
    const previewPartyAddress = previewPartyClient?.address
        ?? previewPartySupplier?.address
        ?? (previewStockMovement ? `Type: ${previewStockMovement.type}` : null)
        ?? currentDocumentClient?.address
        ?? currentDocumentSupplier?.address
        ?? "-";
    const previewPartyCity = previewPartyClient?.city
        ?? previewPartySupplier?.city
        ?? (previewStockMovement ? `Utilisateur: ${previewStockMovement.createdBy ?? "-"}` : null)
        ?? currentDocumentClient?.city
        ?? currentDocumentSupplier?.city
        ?? "-";
    const previewPartyTaxRegistration = previewPartyClient?.taxRegistration
        ?? previewPartySupplier?.taxRegistration
        ?? (previewStockMovement ? `${previewStockMovement.referenceType ?? "Reference"} ${previewStockMovement.referenceId ?? "-"}` : null)
        ?? currentDocumentClient?.taxRegistration
        ?? currentDocumentSupplier?.taxRegistration
        ?? companyProfile?.taxRegistration
        ?? "-";
    const previewPartyRole = printPreviewSource?.kind === "purchase-invoice"
        ? "Fournisseur"
        : printPreviewSource?.kind === "payment"
            ? "Partenaire"
            : printPreviewSource?.kind === "stock-movement"
                ? "Article"
                : "Client";
    const previewPageSize = printPreviewSource?.kind === "payment" || printPreviewSource?.kind === "stock-movement" ? 1 : (printOrientation === "portrait" ? 16 : 10);
    const isStockMovementPreview = printPreviewSource?.kind === "stock-movement" && !!previewStockMovement;
    const printPreviewPages = Array.from({ length: Math.max(1, Math.ceil(previewLines.length / previewPageSize) || 1) }, (_, index) => ({
        pageNumber: index + 1,
        lines: previewLines.slice(index * previewPageSize, (index + 1) * previewPageSize),
    }));
    const activePrintPage = printPreviewPages[Math.min(printPageIndex, printPreviewPages.length - 1)] ?? printPreviewPages[0];
    const currentAgentName = selectedDocument?.createdByName ?? session?.user.fullName ?? "-";
    function escapePrintHtml(value) {
        return value
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;");
    }
    function buildPrintPreviewHtml() {
        const pageMarkup = printPreviewPages.map((page) => `
      <section class="sheet ${printOrientation}">
        <header class="sheet-header">
          <div>
            <h1>${escapePrintHtml(companyProfile?.companyName ?? "Societe")}</h1>
            <p>${escapePrintHtml(`${companyProfile?.addressLine1 ?? ""} ${companyProfile?.city ?? ""}`.trim())}</p>
            <p>MF: ${escapePrintHtml(companyProfile?.taxRegistration ?? "-")}</p>
          </div>
          <div class="right">
            <h2>${escapePrintHtml(previewDocumentLabel)}</h2>
            <p>${escapePrintHtml(previewDocumentNumber)}</p>
            <p>Date: ${escapePrintHtml(previewIssueDate)}</p>
          </div>
        </header>
        <section class="sheet-parties">
          <div>
            <strong>${escapePrintHtml(previewPartyRole)}</strong>
            <p>${escapePrintHtml(previewPartyName)}</p>
            <p>${escapePrintHtml(previewPartyAddress)}</p>
            <p>${escapePrintHtml(previewPartyCity)}</p>
          </div>
          <div>
            <strong>Depot</strong>
            <p>${escapePrintHtml(previewWarehouseName)}</p>
            <p>Agent: ${escapePrintHtml(currentAgentName)}</p>
            <p>MF: ${escapePrintHtml(previewPartyTaxRegistration)}</p>
          </div>
        </section>
        ${isStockMovementPreview ? `
          <div class="movement-sheet">
            <div class="movement-grid">
              <div><span>Code article</span><strong>${escapePrintHtml(previewStockMovementProduct?.code ?? "-")}</strong></div>
              <div><span>Quantite</span><strong>${escapePrintHtml(String(previewStockMovement?.quantity ?? 0))}</strong></div>
              <div><span>Avant</span><strong>${escapePrintHtml(String(previewStockMovement?.previousQuantity ?? 0))}</strong></div>
              <div><span>Apres</span><strong>${escapePrintHtml(String(previewStockMovement?.newQuantity ?? 0))}</strong></div>
              <div><span>Type</span><strong>${escapePrintHtml(previewStockMovement?.type ?? "-")}</strong></div>
              <div><span>Reference</span><strong>${escapePrintHtml(`${previewStockMovement?.referenceType ?? "-"} ${previewStockMovement?.referenceId ?? ""}`.trim())}</strong></div>
              <div class="movement-notes"><span>Notes</span><strong>${escapePrintHtml(previewStockMovement?.notes ?? "Aucune note")}</strong></div>
            </div>
          </div>
        ` : `
          <table class="sheet-table">
            <thead>
              <tr><th>#</th><th>Code</th><th>Designation</th><th>Qte</th><th>PU Brut</th><th>Remise</th><th>PU HT</th><th>Total HT</th></tr>
            </thead>
            <tbody>
              ${page.lines.map((line, lineIndex) => `<tr><td>${(page.pageNumber - 1) * previewPageSize + lineIndex + 1}</td><td>${escapePrintHtml(line.code)}</td><td>${escapePrintHtml(line.name)}</td><td>${line.quantity}</td><td>${escapePrintHtml(money(line.unitPrice))}</td><td>${escapePrintHtml(money(line.discount))}</td><td>${escapePrintHtml(money(line.unitHt))}</td><td>${escapePrintHtml(money(line.lineHt))}</td></tr>`).join("")}
            </tbody>
          </table>
          <footer class="sheet-footer">
            <div class="tax-box">
              <strong>Detail TVA</strong>
              <table>
                <thead><tr><th>Taux</th><th>Mt HT</th><th>Mt TVA</th></tr></thead>
                <tbody>
                  ${previewTaxBreakdown.map((row) => `<tr><td>${row.rate.toFixed(2)}%</td><td>${escapePrintHtml(money(row.baseAmount))}</td><td>${escapePrintHtml(money(row.taxAmount))}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>
            <div class="totals-box-print">
              <div><span>Total Brut</span><strong>${escapePrintHtml(money(previewGrossAmount))}</strong></div>
              <div><span>Total Remise</span><strong>${escapePrintHtml(money(previewDiscountAmount))}</strong></div>
              <div><span>Total HT</span><strong>${escapePrintHtml(money(previewSubtotalAmount))}</strong></div>
              <div><span>Total TVA</span><strong>${escapePrintHtml(money(previewTaxAmount))}</strong></div>
              <div><span>Net</span><strong>${escapePrintHtml(money(previewNetAmount))}</strong></div>
            </div>
          </footer>
        `}
      </section>
    `).join("");
        return `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>${escapePrintHtml(previewDocumentNumber)}</title><style>
      body{margin:0;background:#d7d7d7;font-family:Segoe UI,Arial,sans-serif;color:#111}
      .sheet{width:210mm;min-height:297mm;margin:10mm auto;padding:12mm;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
      .sheet.landscape{width:297mm;min-height:210mm}
      .sheet-header,.sheet-parties,.sheet-footer{display:flex;justify-content:space-between;gap:18px}
      .sheet-header{margin-bottom:14px}.sheet-parties{margin-bottom:12px}.right{text-align:right}
      .sheet-table, .sheet-footer table{width:100%;border-collapse:collapse;font-size:12px}
      .sheet-table th,.sheet-table td,.sheet-footer th,.sheet-footer td{border:1px solid #cfcfcf;padding:6px 7px;text-align:left}
      .totals-box-print{min-width:240px;display:grid;gap:6px}
      .totals-box-print div{display:flex;justify-content:space-between;gap:12px;background:#f4f4f4;padding:6px 8px}
      .tax-box{flex:1;padding-right:12px}
      .movement-sheet{margin-top:8px}
      .movement-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .movement-grid div{border:1px solid #d9d9d9;background:#f8f8f8;padding:8px 10px;display:grid;gap:4px}
      .movement-grid span{font-size:11px;text-transform:uppercase;color:#6b7280}
      .movement-notes{grid-column:1 / -1}
    </style></head><body>${pageMarkup}</body></html>`;
    }
    function renderPrintPreviewBody() {
        if (isStockMovementPreview && previewStockMovement) {
            return (_jsx("div", { className: "movement-preview-card", children: _jsxs("div", { className: "movement-preview-grid", children: [_jsxs("div", { children: [_jsx("span", { children: "Code article" }), _jsx("strong", { children: previewStockMovementProduct?.code ?? "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Quantite" }), _jsx("strong", { children: previewStockMovement.quantity })] }), _jsxs("div", { children: [_jsx("span", { children: "Avant" }), _jsx("strong", { children: previewStockMovement.previousQuantity })] }), _jsxs("div", { children: [_jsx("span", { children: "Apres" }), _jsx("strong", { children: previewStockMovement.newQuantity })] }), _jsxs("div", { children: [_jsx("span", { children: "Type" }), _jsx("strong", { children: previewStockMovement.type })] }), _jsxs("div", { children: [_jsx("span", { children: "Reference" }), _jsx("strong", { children: `${previewStockMovement.referenceType ?? "-"} ${previewStockMovement.referenceId ?? ""}`.trim() })] }), _jsxs("div", { className: "movement-preview-notes", children: [_jsx("span", { children: "Notes" }), _jsx("strong", { children: previewStockMovement.notes ?? "Aucune note" })] })] }) }));
        }
        return (_jsxs(_Fragment, { children: [_jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "#" }), _jsx("th", { children: "Code" }), _jsx("th", { children: "Designation" }), _jsx("th", { children: "Qte" }), _jsx("th", { children: "PU Brut" }), _jsx("th", { children: "Remise" }), _jsx("th", { children: "PU HT" }), _jsx("th", { children: "Total HT" })] }) }), _jsx("tbody", { children: activePrintPage.lines.map((line, index) => (_jsxs("tr", { children: [_jsx("td", { children: printPageIndex * previewPageSize + index + 1 }), _jsx("td", { children: line.code }), _jsx("td", { children: line.name }), _jsx("td", { children: line.quantity }), _jsx("td", { children: money(line.unitPrice) }), _jsx("td", { children: money(line.discount) }), _jsx("td", { children: money(line.unitHt) }), _jsx("td", { children: money(line.lineHt) })] }, `${line.code}-${line.name}-${line.quantity}-${index}`))) })] }) }), _jsxs("div", { className: "print-sheet-bottom", children: [_jsxs("div", { children: [_jsx("strong", { children: "Detail TVA" }), _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux" }), _jsx("th", { children: "Mt HT" }), _jsx("th", { children: "Mt TVA" })] }) }), _jsx("tbody", { children: previewTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(2), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `preview-tax-${row.rate}`))) })] })] }), _jsxs("div", { className: "print-totals", children: [_jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(previewGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Remise" }), _jsx("strong", { children: money(previewDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total HT" }), _jsx("strong", { children: money(previewSubtotalAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TVA" }), _jsx("strong", { children: money(previewTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(previewNetAmount) })] })] })] })] }));
    }
    async function handleInternalPrint() {
        try {
            if (!printPreviewSource) {
                setError("Aucun document a imprimer.");
                return;
            }
            if (window.desktopBridge) {
                await window.desktopBridge.printHtml({
                    html: buildPrintPreviewHtml(),
                    title: previewDocumentNumber,
                    landscape: printOrientation === "landscape",
                    copies: Number(printCopies || 1),
                });
                return;
            }
            setError("Impression disponible dans l'application desktop.");
        }
        catch (printError) {
            setError(printError instanceof Error ? printError.message : "Erreur impression");
        }
    }
    async function handleInternalExportPdf() {
        try {
            if (!printPreviewSource) {
                setError("Aucun document a exporter.");
                return;
            }
            if (window.desktopBridge) {
                await window.desktopBridge.exportPdfHtml({
                    html: buildPrintPreviewHtml(),
                    title: previewDocumentNumber,
                    landscape: printOrientation === "landscape",
                });
                return;
            }
            setError("Export PDF disponible dans l'application desktop.");
        }
        catch (exportError) {
            setError(exportError instanceof Error ? exportError.message : "Erreur export PDF");
        }
    }
    useEffect(() => {
        if (active === "documents" && currentDocumentClient) {
            setDocumentClientCode(currentDocumentClient.code);
        }
    }, [active, currentDocumentClient]);
    if (loading) {
        return _jsx("main", { className: "shell", children: _jsx("section", { className: "hero", children: _jsx("h1", { children: "Loading production workspace" }) }) });
    }
    if (!session) {
        return (_jsxs("main", { className: "shell auth-shell", children: [_jsxs("section", { className: "hero", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Grossiste ERP" }), _jsx("h1", { children: "Secure desktop access" }), _jsx("p", { className: "lead", children: "Sign in to the wholesale stationery workspace and keep the application linked to the right server." })] }), _jsx("div", { className: "status-pill", children: runtime.isDesktop ? "Desktop mode" : "Browser mode" })] }), error ? _jsx("div", { className: "inline-alert", children: error }) : null, message ? _jsx("div", { className: "inline-success", children: message }) : null, _jsxs("section", { className: "content-grid login-grid", children: [_jsxs("article", { className: "panel auth-card", children: [_jsx("p", { className: "eyebrow", children: "Sign In" }), _jsx("h3", { children: "Open the business workspace" }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Email", value: loginEmail, onChange: setLoginEmail, type: "email" }), _jsx(Field, { label: "Password", value: loginPassword, onChange: setLoginPassword, type: "password" })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", onClick: () => void handleLogin(), disabled: authLoading, children: authLoading ? "Signing in..." : "Sign In" }) })] }), _jsxs("article", { className: "panel auth-card", children: [_jsx("p", { className: "eyebrow", children: "Server" }), _jsx("h3", { children: "Connection settings" }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "API base URL" }), _jsx("input", { className: "server-input", value: serverUrl, onChange: (event) => setServerUrl(event.target.value) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button secondary", type: "button", onClick: saveServer, children: "Update Server" }) }), _jsx("p", { className: "panel-subtle", children: "Use the central server address when multiple PCs connect to the same business database." })] })] })] }));
    }
    if (!dashboard) {
        return (_jsx("main", { className: "shell", children: _jsxs("section", { className: "hero", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Grossiste ERP" }), _jsx("h1", { children: "Database connection needed" }), _jsx("p", { className: "lead", children: error ?? "The API is not connected to PostgreSQL yet." })] }), _jsx("button", { className: "button secondary", type: "button", onClick: () => void handleLogout(), children: "Close Session" })] }) }));
    }
    return (_jsxs("main", { className: isStandaloneFeatureWindow ? "app-shell standalone-app-shell" : "app-shell", children: [!isStandaloneFeatureWindow ? (_jsxs("aside", { className: "sidebar", children: [_jsxs("div", { children: [_jsx("div", { className: "brand-badge", children: "GP" }), _jsx("p", { className: "eyebrow sidebar-eyebrow", children: "Grossiste ERP" })] }), _jsxs("div", { className: "sidebar-user", children: [_jsx("strong", { children: session.user.fullName }), _jsx("span", { children: session.user.roleName }), _jsx("span", { children: session.user.email })] }), _jsx("nav", { className: "nav-list icon-list", children: navItems.map((item) => (_jsxs("button", { type: "button", className: item.key === active ? "nav-item active" : "nav-item", title: item.label, onClick: () => openSection(item.key), children: [_jsx("span", { className: "icon-glyph", children: _jsx(Icon, { name: item.icon }) }), _jsx("span", { className: "icon-text", children: item.label })] }, item.key))) }), _jsxs("div", { className: "sidebar-footer", children: [_jsx("span", { children: runtime.isDesktop ? "Desktop app" : "Browser mode" }), _jsx("span", { children: runtime.apiBaseUrl }), _jsx("button", { className: "button secondary sidebar-button", type: "button", onClick: () => void handleLogout(), children: "Sign Out" })] })] })) : null, _jsxs("section", { className: "workspace", children: [!isStandaloneFeatureWindow ? (_jsxs("header", { className: "workspace-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Connected Server" }), _jsx("h1", { children: companyProfile?.tradeName || "Commercial" }), _jsxs("p", { className: "lead", children: [companyProfile?.companyName ?? "Wholesale business workspace", companyProfile?.city ? `  |  ${companyProfile.city}` : "", fiscalSettings ? `  |  ${fiscalSettings.currencyCode}` : ""] })] }), _jsxs("div", { className: "workspace-actions", children: [_jsx("input", { className: "server-input compact", value: serverUrl, onChange: (event) => setServerUrl(event.target.value) }), _jsx("button", { className: "button secondary", type: "button", onClick: saveServer, children: "Update Server" }), _jsx("a", { className: "button primary", href: api.exportPdf(), target: "_blank", rel: "noreferrer", children: "PDF" }), _jsx("a", { className: "button secondary", href: api.exportExcel(), children: "Excel" })] })] })) : null, error ? _jsx("div", { className: "inline-alert", children: error }) : null, message ? _jsx("div", { className: "inline-success", children: message }) : null, _jsx("section", { className: "window-stage", children: _jsxs("article", { className: isStandaloneFeatureWindow ? "window-shell standalone-window-shell" : "window-shell", children: [!isStandaloneFeatureWindow ? (_jsxs("header", { className: "window-bar", children: [_jsxs("div", { className: "window-controls", children: [_jsx("span", {}), _jsx("span", {}), _jsx("span", {})] }), _jsxs("div", { className: "window-title", children: [_jsx("strong", { children: activeWindow.label }), _jsx("span", { children: companyProfile?.companyName ?? "ERP Workspace Window" })] })] })) : null, _jsxs("div", { className: "window-body", children: [active === "dashboard" ? (_jsxs(_Fragment, { children: [_jsxs("section", { className: "erp-home", children: [_jsxs("div", { className: "erp-console", children: [_jsxs("article", { className: "console-card accent", children: [_jsx("p", { className: "eyebrow", children: "Connecte en tant que" }), _jsx("h3", { children: session.user.fullName }), _jsx("p", { className: "console-line", children: session.user.roleName }), _jsx("p", { className: "console-line", children: companyProfile?.companyName ?? "Dossier principal" }), _jsx("p", { className: "console-line", children: companyProfile?.city ?? "Tunisie" })] }), _jsxs("article", { className: "console-card accent", children: [_jsx("p", { className: "eyebrow", children: "Fiscalite Tunisie" }), _jsx("h3", { children: fiscalSettings?.currencyCode ?? "TND" }), _jsxs("p", { className: "console-line", children: ["TVA: ", fiscalSettings ? `${fiscalSettings.defaultVatRate}% / ${fiscalSettings.reducedVatRate}% / ${fiscalSettings.superReducedVatRate}%` : "19% / 13% / 7%"] }), _jsxs("p", { className: "console-line", children: ["Timbre: ", fiscalSettings?.stampDutyEnabled ? money(Number(fiscalSettings.stampDutyAmount)) : "desactive"] }), _jsxs("p", { className: "console-line", children: ["FODEC: ", fiscalSettings?.fodecEnabled ? `${fiscalSettings.fodecRate}%` : "desactive"] })] }), _jsxs("article", { className: "console-card dark", children: [_jsx("p", { className: "eyebrow", children: "Encours client" }), _jsx("strong", { children: money(balanceReport?.receivablesTotal ?? 0) }), _jsxs("span", { children: [balanceReport?.overdueReceivables ?? 0, " factures echees"] })] }), _jsxs("article", { className: "console-card dark", children: [_jsx("p", { className: "eyebrow", children: "Encours fournisseur" }), _jsx("strong", { children: money(balanceReport?.payablesTotal ?? 0) }), _jsxs("span", { children: [balanceReport?.overduePayables ?? 0, " factures echees"] })] })] }), _jsx("div", { className: "erp-launchpad", children: launcherTiles.map((tile) => (_jsxs("button", { type: "button", className: "launch-tile", onClick: () => openSection(tile.key), children: [_jsx("span", { className: "launch-icon", children: _jsx(Icon, { name: navItems.find((item) => item.key === tile.key)?.icon ?? "dashboard" }) }), _jsx("strong", { children: tile.title }), _jsx("span", { children: tile.subtitle })] }, tile.key))) })] }), _jsxs("section", { className: "content-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("div", { className: "panel-heading", children: _jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "KPI Commercial" }), _jsx("h3", { children: "Situation du jour" })] }) }), _jsx("div", { className: "mini-metric-grid", children: dashboard.metrics.map((metric) => (_jsxs("article", { className: "mini-metric-card", children: [_jsx("span", { className: `trend ${metric.trend}`, children: metric.trend }), _jsx("strong", { children: metric.value }), _jsx("h4", { children: metric.label }), _jsx("p", { children: metric.detail })] }, metric.key))) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Alerte Stock" }), _jsx("h3", { children: "Reapprovisionnement prioritaire" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Article" }), _jsx("th", { children: "Depot" }), _jsx("th", { children: "Stock" }), _jsx("th", { children: "Mini" })] }) }), _jsx("tbody", { children: dashboard.lowStock.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: item.productName }), _jsx("td", { children: item.warehouseName }), _jsx("td", { children: item.quantity }), _jsx("td", { children: item.reorderPoint })] }, item.id))) })] }) })] })] }), _jsxs("section", { className: "content-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Low Stock" }), _jsx("h3", { children: "Principaux clients" }), _jsx("ul", { className: "stack-list", children: dashboard.topClients.map((item) => (_jsxs("li", { children: [_jsxs("div", { children: [_jsx("strong", { children: item.companyName }), _jsx("span", { children: item.code })] }), _jsxs("div", { className: "right-align", children: [_jsx("strong", { children: money(item.currentBalance) }), _jsx("span", { children: item.paymentTerms ?? "-" })] })] }, item.id))) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Mouvements recents" }), _jsx("h3", { children: "Activite depot" }), _jsx("ul", { className: "stack-list", children: dashboard.recentMovements.slice(0, 8).map((item) => (_jsxs("li", { children: [_jsxs("div", { children: [_jsx("strong", { children: item.productName }), _jsxs("span", { children: [item.warehouseName, " - ", item.type] })] }), _jsxs("div", { className: "right-align", children: [_jsx("strong", { children: item.quantity }), _jsx("span", { children: new Date(item.createdAt).toLocaleString("fr-TN") })] })] }, item.id))) })] })] })] })) : null, active === "accounting" && accountingReport && balanceReport ? (_jsxs(_Fragment, { children: [_jsxs("section", { className: "metrics-grid", children: [_jsxs("article", { className: "metric-card", children: [_jsx("span", { className: "trend stable", children: "tva" }), _jsx("h3", { children: "TVA collecte" }), _jsx("strong", { children: money(accountingReport.salesTaxDue) }), _jsx("p", { children: "Base ventes avec fiscalite configurable Tunisie." })] }), _jsxs("article", { className: "metric-card", children: [_jsx("span", { className: "trend stable", children: "achat" }), _jsx("h3", { children: "TVA deductible" }), _jsx("strong", { children: money(accountingReport.purchaseTaxCredit) }), _jsx("p", { children: "Suivi achat pour declaration et controle." })] }), _jsxs("article", { className: "metric-card", children: [_jsx("span", { className: accountingReport.netVatDue >= 0 ? "trend down" : "trend up", children: "net" }), _jsx("h3", { children: "TVA nette" }), _jsx("strong", { children: money(accountingReport.netVatDue) }), _jsx("p", { children: accountingReport.vatRates.stampDutyEnabled ? `Timbre actif: ${money(accountingReport.vatRates.stampDutyAmount)}` : "Timbre desactive" })] }), _jsxs("article", { className: "metric-card", children: [_jsx("span", { className: "trend down", children: "aged" }), _jsx("h3", { children: "Encours clients" }), _jsx("strong", { children: money(balanceReport.receivablesTotal) }), _jsxs("p", { children: [balanceReport.overdueReceivables, " factures clients echees."] })] })] }), _jsxs("section", { className: "content-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Balance Agee Clients" }), _jsx("h3", { children: "30 / 60 / 90 jours" }), _jsxs("div", { className: "aging-grid", children: [_jsxs("div", { children: [_jsx("span", { children: "Courant" }), _jsx("strong", { children: money(accountingReport.receivablesAging.current) })] }), _jsxs("div", { children: [_jsx("span", { children: "30 jours" }), _jsx("strong", { children: money(accountingReport.receivablesAging.days30) })] }), _jsxs("div", { children: [_jsx("span", { children: "60 jours" }), _jsx("strong", { children: money(accountingReport.receivablesAging.days60) })] }), _jsxs("div", { children: [_jsx("span", { children: "90+ jours" }), _jsx("strong", { children: money(accountingReport.receivablesAging.days90) })] })] })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Balance Agee Fournisseurs" }), _jsx("h3", { children: "30 / 60 / 90 jours" }), _jsxs("div", { className: "aging-grid", children: [_jsxs("div", { children: [_jsx("span", { children: "Courant" }), _jsx("strong", { children: money(accountingReport.payablesAging.current) })] }), _jsxs("div", { children: [_jsx("span", { children: "30 jours" }), _jsx("strong", { children: money(accountingReport.payablesAging.days30) })] }), _jsxs("div", { children: [_jsx("span", { children: "60 jours" }), _jsx("strong", { children: money(accountingReport.payablesAging.days60) })] }), _jsxs("div", { children: [_jsx("span", { children: "90+ jours" }), _jsx("strong", { children: money(accountingReport.payablesAging.days90) })] })] })] })] }), _jsxs("section", { className: "content-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Factures clients echees" }), _jsx("h3", { children: "Suivi recouvrement" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Facture" }), _jsx("th", { children: "Client" }), _jsx("th", { children: "Echeance" }), _jsx("th", { children: "Reste" })] }) }), _jsx("tbody", { children: accountingReport.overdueSalesInvoices.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openSalesInvoiceOperation(item.id, { mode: "view", separateWindow: true }), children: item.invoiceNumber }) }), _jsx("td", { children: item.clientName }), _jsx("td", { children: item.dueDate ? new Date(item.dueDate).toLocaleDateString("fr-TN") : "-" }), _jsx("td", { children: money(item.balanceDue) })] }, item.id))) })] }) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Factures fournisseurs echees" }), _jsx("h3", { children: "Suivi paiement" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Facture" }), _jsx("th", { children: "Fournisseur" }), _jsx("th", { children: "Echeance" }), _jsx("th", { children: "Reste" })] }) }), _jsx("tbody", { children: accountingReport.overduePurchaseInvoices.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPurchaseInvoiceOperation(item.id, { mode: "view", separateWindow: true }), children: item.invoiceNumber }) }), _jsx("td", { children: item.supplierName }), _jsx("td", { children: item.dueDate ? new Date(item.dueDate).toLocaleDateString("fr-TN") : "-" }), _jsx("td", { children: money(item.balanceDue) })] }, item.id))) })] }) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Grand livre partenaire" }), _jsx("h3", { children: "Dernieres ecritures" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Date" }), _jsx("th", { children: "Compte" }), _jsx("th", { children: "Libelle" }), _jsx("th", { children: "Debit" }), _jsx("th", { children: "Credit" }), _jsx("th", { children: "Operation" })] }) }), _jsx("tbody", { children: accountLedger.slice(0, 10).map((item) => (_jsxs("tr", { children: [_jsx("td", { children: new Date(item.entryDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: item.clientName ?? item.supplierName ?? "-" }), _jsx("td", { children: item.description }), _jsx("td", { children: money(item.debitAmount) }), _jsx("td", { children: money(item.creditAmount) }), _jsx("td", { children: item.documentId || item.paymentId ? (_jsx("button", { className: "inline-link-button", type: "button", onClick: () => openAccountLedgerOperation(item), children: item.documentNumber ?? item.paymentNumber ?? "Ouvrir" })) : ("-") })] }, item.id))) })] }) })] })] })] })) : null, active === "roles" ? (_jsxs("section", { className: "module-grid", children: [_jsxs("article", { className: "panel form-panel", children: [_jsx("p", { className: "eyebrow", children: "Role Form" }), _jsx("h3", { children: editingRoleId ? "Edit role" : "Create role" }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Code", value: roleForm.code, onChange: (value) => setRoleForm({ ...roleForm, code: value }) }), _jsx(Field, { label: "Name", value: roleForm.name, onChange: (value) => setRoleForm({ ...roleForm, name: value }) }), _jsx(Field, { label: "Description", value: roleForm.description, onChange: (value) => setRoleForm({ ...roleForm, description: value }) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => {
                                                                    editingRoleId ? await api.updateRole(editingRoleId, roleForm) : await api.createRole(roleForm);
                                                                    setRoleForm(emptyRole);
                                                                    setEditingRoleId(null);
                                                                }, "Role saved"), children: "Save Role" }) })] }), _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Roles" }), _jsx("h3", { children: "Access control" })] }), _jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Code" }), _jsx("th", { children: "Name" }), _jsx("th", { children: "Users" }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: filteredRoles.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.name }), _jsx("td", { children: item.userCount }), _jsx("td", { children: item.isSystem ? "System" : "Custom" }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { type: "button", onClick: () => { setEditingRoleId(item.id); setRoleForm({ code: item.code, name: item.name, description: item.description ?? "" }); }, children: "Edit" }), !item.isSystem ? _jsx("button", { type: "button", onClick: () => void mutate(() => api.deleteRole(item.id), "Role deleted"), children: "Delete" }) : null] })] }, item.id))) })] }) })] })] })) : null, active === "users" ? (_jsxs("section", { className: "module-grid", children: [_jsxs("article", { className: "panel form-panel", children: [_jsx("p", { className: "eyebrow", children: "User Form" }), _jsx("h3", { children: editingUserId ? "Edit user" : "Create user" }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Full Name", value: userForm.fullName, onChange: (value) => setUserForm({ ...userForm, fullName: value }) }), _jsx(Field, { label: "Email", value: userForm.email, onChange: (value) => setUserForm({ ...userForm, email: value }), type: "email" }), _jsx(Field, { label: editingUserId ? "New Password" : "Password", value: userForm.password, onChange: (value) => setUserForm({ ...userForm, password: value }), type: "password" }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Role" }), _jsxs("select", { value: userForm.roleId, onChange: (event) => setUserForm({ ...userForm, roleId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), roles.map((item) => _jsx("option", { value: item.id, children: item.name }, item.id))] })] }), _jsx(ToggleField, { label: "Status", value: userForm.isActive, onChange: (value) => setUserForm({ ...userForm, isActive: value }) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => {
                                                                    if (editingUserId) {
                                                                        const payload = userForm.password
                                                                            ? userForm
                                                                            : {
                                                                                fullName: userForm.fullName,
                                                                                email: userForm.email,
                                                                                roleId: userForm.roleId,
                                                                                isActive: userForm.isActive,
                                                                            };
                                                                        await api.updateUser(editingUserId, payload);
                                                                    }
                                                                    else {
                                                                        await api.createUser(userForm);
                                                                    }
                                                                    setUserForm(emptyUser);
                                                                    setEditingUserId(null);
                                                                }, "User saved"), children: "Save User" }) }), _jsx("p", { className: "panel-subtle", children: "For existing users, leave the password empty if you do not want to change it." })] }), _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Users" }), _jsx("h3", { children: "Multi-user accounts" })] }), _jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Name" }), _jsx("th", { children: "Email" }), _jsx("th", { children: "Role" }), _jsx("th", { children: "Status" }), _jsx("th", { children: "Last Login" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: filteredUsers.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: item.fullName }), _jsx("td", { children: item.email }), _jsx("td", { children: item.roleName }), _jsx("td", { children: item.isActive ? "Active" : "Inactive" }), _jsx("td", { children: item.lastLoginAt ? new Date(item.lastLoginAt).toLocaleString() : "Never" }), _jsx("td", { className: "row-actions", children: _jsx("button", { type: "button", onClick: () => {
                                                                                            setEditingUserId(item.id);
                                                                                            setUserForm({
                                                                                                fullName: item.fullName,
                                                                                                email: item.email,
                                                                                                password: "",
                                                                                                roleId: item.roleId,
                                                                                                isActive: item.isActive,
                                                                                            });
                                                                                        }, children: "Edit" }) })] }, item.id))) })] }) })] })] })) : null, active === "clients" && !isStandaloneFeatureWindow ? (_jsx("section", { className: "section-overview", children: _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "section-toolbar", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Clients" }), _jsx("h3", { children: "Central client registry" })] }), _jsxs("div", { className: "workspace-actions", children: [_jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search by code, name, city" }), _jsxs("button", { className: "button secondary compact-button", type: "button", onClick: openNewClientEditor, children: [_jsx(Icon, { name: "new" }), "Add Client"] })] })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Code" }), _jsx("th", { children: "Nom" }), _jsx("th", { children: "Zone" }), _jsx("th", { children: "Ville" }), _jsx("th", { children: "Solde" }), _jsx("th", { children: "Encours max" }), _jsx("th", { children: "Bloque" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: filteredClients.map((item) => (_jsxs("tr", { className: clientContextMenu?.clientId === item.id ? "table-row-active" : "", onContextMenu: (event) => openClientContextMenu(item, event), children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.companyName }), _jsx("td", { children: item.zoneLabel ?? "-" }), _jsx("td", { children: item.city ?? "-" }), _jsx("td", { children: money(item.currentBalance) }), _jsx("td", { children: money(item.creditLimit) }), _jsx("td", { children: item.isBlocked ? "Oui" : "Non" }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { type: "button", onClick: () => openClientDetails(item.id), children: "View" }), _jsx("button", { type: "button", onClick: () => openEditClientEditor(item), children: "Edit" }), _jsx("button", { type: "button", onClick: () => void mutate(() => api.deleteClient(item.id), "Client deleted"), children: "Delete" })] })] }, item.id))) })] }) })] }) })) : null, active === "suppliers" && !isStandaloneFeatureWindow ? (_jsx("section", { className: "section-overview", children: _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "section-toolbar", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Suppliers" }), _jsx("h3", { children: "Supplier registry" })] }), _jsxs("div", { className: "workspace-actions", children: [_jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search" }), _jsxs("button", { className: "button secondary compact-button", type: "button", onClick: () => openSupplierEditor(), children: [_jsx(Icon, { name: "new" }), "Add Supplier"] })] })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Code" }), _jsx("th", { children: "Company" }), _jsx("th", { children: "City" }), _jsx("th", { children: "Balance" }), _jsx("th", { children: "Terms" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: filteredSuppliers.map((item) => _jsxs("tr", { className: supplierContextMenu?.supplierId === item.id ? "table-row-active" : "", onContextMenu: (event) => openSupplierContextMenu(item, event), children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.companyName }), _jsx("td", { children: item.city ?? "-" }), _jsx("td", { children: money(item.currentBalance) }), _jsx("td", { children: item.paymentTerms ?? "-" }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { type: "button", onClick: () => openSupplierDetails(item), children: "View" }), _jsx("button", { type: "button", onClick: () => openSupplierEditor(item), children: "Edit" }), _jsx("button", { type: "button", onClick: () => void mutate(() => api.deleteSupplier(item.id), "Supplier deleted"), children: "Delete" })] })] }, item.id)) })] }) })] }) })) : null, active === "purchases" ? (isStandalonePurchaseWindow ? (_jsx("section", { className: "module-grid standalone-purchase-workspace", children: _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "document-toolbar", children: [_jsx("button", { className: "toolbar-icon", type: "button", onClick: startNewPurchaseEditorLocal, children: _jsx(Icon, { name: "new" }) }), isPurchaseReadOnlyView ? (_jsx("button", { className: "toolbar-icon", type: "button", title: "Modifier facture achat", onClick: () => route.entityId ? openPurchaseInvoiceOperation(route.entityId, { mode: "edit", separateWindow: false }) : undefined, children: _jsx(Icon, { name: "edit" }) })) : (_jsx("button", { className: "toolbar-icon", type: "button", disabled: !canSubmitPurchase, onClick: () => void mutate(() => submitPurchaseInvoice(purchaseForm.status), purchaseForm.status === "DRAFT" ? "Brouillon achat enregistre" : "Facture achat enregistree"), children: _jsx(Icon, { name: "save" }) })), _jsx("button", { className: "toolbar-icon", type: "button", disabled: isPurchaseReadOnlyView || purchaseForm.items.length <= 1, onClick: () => {
                                                                    if (purchaseForm.items.length <= 1) {
                                                                        return;
                                                                    }
                                                                    setPurchaseForm((current) => ({
                                                                        ...current,
                                                                        items: current.items.filter((_, index) => index !== purchaseSelectedLineIndex),
                                                                    }));
                                                                    const nextIndex = Math.max(0, Math.min(purchaseSelectedLineIndex - 1, purchaseForm.items.length - 2));
                                                                    setPurchaseSelectedLineIndex(nextIndex);
                                                                    focusPurchaseCode(nextIndex);
                                                                }, children: _jsx(Icon, { name: "delete" }) }), _jsx("div", { className: "toolbar-search", children: _jsx("input", { value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Recherche achat, fournisseur, numero" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Apercu impression", disabled: !route.entityId, onClick: () => route.entityId ? void openPurchaseInvoiceInternalPdf(route.entityId) : undefined, children: _jsx(Icon, { name: "print" }) })] }), isPurchaseReadOnlyView ? _jsx("div", { className: "read-only-banner", children: "Mode consultation. Utilisez Modifier pour reprendre cette facture achat." }) : null, _jsxs("fieldset", { className: "document-readonly-fieldset", disabled: isPurchaseReadOnlyView, children: [_jsxs("div", { className: "document-header-grid", children: [_jsxs("div", { className: "panel compact-panel", children: [_jsx("p", { className: "eyebrow", children: "Achat fournisseur" }), _jsx("h3", { children: "Facture Achat" }), _jsxs("div", { className: "form-grid", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Numero" }), _jsx("input", { readOnly: true, value: "Nouvel achat" })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Date" }), _jsx("input", { type: "date", value: purchaseForm.issueDate, onChange: (event) => setPurchaseForm({ ...purchaseForm, issueDate: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Echeance" }), _jsx("input", { type: "date", value: purchaseForm.dueDate, onChange: (event) => setPurchaseForm({ ...purchaseForm, dueDate: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Etat" }), _jsxs("select", { value: purchaseForm.status, onChange: (event) => setPurchaseForm({ ...purchaseForm, status: event.target.value }), children: [_jsx("option", { value: "DRAFT", children: "Brouillon" }), _jsx("option", { value: "POSTED", children: "Validee" })] })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Agent" }), _jsx("input", { readOnly: true, value: session.user.fullName })] })] })] }), _jsxs("div", { className: "panel compact-panel document-party-panel", children: [_jsxs("div", { className: "document-party-grid", children: [_jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Fournisseur" }), _jsxs("select", { value: purchaseForm.supplierId, onChange: (event) => setPurchaseForm({ ...purchaseForm, supplierId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), suppliers.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.companyName] }, item.id))] })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche fournisseur", onClick: () => { setSelectorSearch(""); setSelectorModal("purchase-supplier"); }, children: _jsx(Icon, { name: "search" }) })] }), _jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Depot" }), _jsxs("select", { value: purchaseForm.warehouseId, onChange: (event) => setPurchaseForm({ ...purchaseForm, warehouseId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), warehouses.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.name] }, item.id))] })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche depot", onClick: () => { setSelectorSearch(""); setSelectorModal("purchase-warehouse"); }, children: _jsx(Icon, { name: "search" }) })] })] }), _jsxs("div", { className: "document-party-summary", children: [_jsxs("span", { children: ["Code: ", purchaseCurrentSupplier?.code ?? "-"] }), _jsx("strong", { children: purchaseCurrentSupplier?.companyName ?? "Aucun fournisseur" }), _jsx("span", { children: purchaseCurrentSupplier?.address ?? "Adresse non renseignee" }), _jsx("span", { children: purchaseCurrentSupplier?.city ?? "Tunisie" }), _jsxs("span", { children: ["M.F: ", purchaseCurrentSupplier?.taxRegistration ?? companyProfile?.taxRegistration ?? "-"] }), _jsxs("span", { children: ["Solde: ", money(purchaseCurrentSupplier?.currentBalance ?? 0)] }), _jsxs("span", { children: ["Depot: ", purchaseCurrentWarehouse?.name ?? "Non choisi"] })] })] })] }), _jsxs("div", { className: "document-strip", children: [_jsxs("div", { children: [_jsx("span", { children: "Numero" }), _jsx("strong", { children: "Nouvel achat" })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(purchaseGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "TVA" }), _jsx("strong", { children: money(purchaseTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(purchaseNetAmount) })] })] }), _jsxs("div", { className: "document-overview-band", children: [_jsxs("div", { className: "document-overview-chip", children: [_jsx("span", { children: "Fournisseur" }), _jsx("strong", { children: purchaseCurrentSupplier?.companyName ?? "Aucun fournisseur" })] }), _jsxs("div", { className: "document-overview-chip", children: [_jsx("span", { children: "Depot actif" }), _jsx("strong", { children: purchaseCurrentWarehouse?.name ?? "Non choisi" })] }), _jsxs("div", { className: "document-overview-chip", children: [_jsx("span", { children: "Lignes" }), _jsxs("strong", { children: [purchaseDistinctProducts, " article(s)"] })] }), _jsxs("div", { className: "document-overview-chip", children: [_jsx("span", { children: "Quantite totale" }), _jsx("strong", { children: purchaseTotalQuantity })] })] }), _jsxs("div", { className: "document-finance-grid", children: [_jsxs("article", { className: "document-finance-panel", children: [_jsxs("div", { className: "document-finance-head", children: [_jsx("span", { children: "Finance" }), _jsx("strong", { children: "Calcul achat" })] }), _jsxs("div", { className: "document-finance-body", children: [_jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(purchaseGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Remises" }), _jsx("strong", { children: money(purchaseDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total HTVA" }), _jsx("strong", { children: money(purchaseSubtotal) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TVA" }), _jsx("strong", { children: money(purchaseTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TTC" }), _jsx("strong", { children: money(purchaseNetAmount) })] })] })] }), _jsxs("article", { className: "document-finance-panel compact-tax-panel", children: [_jsxs("div", { className: "document-finance-head", children: [_jsx("span", { children: "TVA" }), _jsx("strong", { children: "Ventilation achat" })] }), _jsx("div", { className: "table-wrap compact-finance-table", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux" }), _jsx("th", { children: "Assiette" }), _jsx("th", { children: "Montant TVA" })] }) }), _jsx("tbody", { children: purchaseTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(0), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `purchase-tax-top-${row.rate}`))) })] }) }), _jsxs("div", { className: "document-finance-foot", children: [_jsxs("span", { children: ["Taux moyen: ", purchaseAverageTaxRate.toFixed(2), "%"] }), _jsxs("span", { children: ["Solde fournisseur: ", money(purchaseCurrentSupplier?.currentBalance ?? 0)] })] })] })] }), _jsxs("div", { className: "document-entry-grid", children: [_jsxs("div", { className: "line-action-panel", children: [_jsx("button", { type: "button", title: "Ajouter ligne", onClick: () => setPurchaseForm({ ...purchaseForm, items: [...purchaseForm.items, { ...emptyInvoiceLine }] }), children: _jsx(Icon, { name: "add-line" }) }), _jsx("button", { type: "button", title: "Supprimer ligne", disabled: purchaseForm.items.length <= 1, onClick: () => {
                                                                                    if (purchaseForm.items.length <= 1) {
                                                                                        return;
                                                                                    }
                                                                                    setPurchaseForm((current) => ({
                                                                                        ...current,
                                                                                        items: current.items.filter((_, index) => index !== purchaseSelectedLineIndex),
                                                                                    }));
                                                                                    const nextIndex = Math.max(0, Math.min(purchaseSelectedLineIndex - 1, purchaseForm.items.length - 2));
                                                                                    setPurchaseSelectedLineIndex(nextIndex);
                                                                                    focusPurchaseCode(nextIndex);
                                                                                }, children: _jsx(Icon, { name: "remove-line" }) }), _jsx("button", { type: "button", title: "Recherche article", onClick: () => openPurchaseProductSelector(purchaseSelectedLineIndex), children: _jsx(Icon, { name: "search" }) }), _jsx("button", { type: "button", title: "Appliquer remise", onClick: () => updatePurchaseLine(purchaseSelectedLineIndex, "discountAmount", String(Number(purchaseForm.items[purchaseSelectedLineIndex]?.discountAmount || 0) + 1)), children: _jsx(Icon, { name: "discount" }) }), _jsx("button", { type: "button", title: "Changer TVA", onClick: () => updatePurchaseLine(purchaseSelectedLineIndex, "taxRate", String(nextDeliveryTaxRate(Number(purchaseForm.items[purchaseSelectedLineIndex]?.taxRate || 0)))), children: _jsx(Icon, { name: "tax" }) }), _jsx("button", { type: "button", title: `Conditionnement: ${purchaseLineDiagnostics[purchaseSelectedLineIndex]?.packaging ?? "-"}`, disabled: true, children: _jsx(Icon, { name: "package" }) })] }), _jsx("div", { className: "table-wrap dense-entry-wrap", children: _jsxs("table", { className: "dense-entry-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "N" }), _jsx("th", { children: "Code Article" }), _jsx("th", { children: "Designation" }), _jsx("th", { children: "Depot" }), _jsx("th", { children: "Qte" }), _jsx("th", { children: "En Stock" }), _jsx("th", { children: "Prix U.HT" }), _jsx("th", { children: "Remise" }), _jsx("th", { children: "TVA%" }), _jsx("th", { children: "P.U.TTC" }), _jsx("th", { children: "Prix Total HT" }), _jsx("th", {})] }) }), _jsx("tbody", { children: purchaseForm.items.map((line, index) => {
                                                                                        const product = products.find((item) => item.id === line.productId) ?? null;
                                                                                        const diagnostics = purchaseLineDiagnostics[index];
                                                                                        const quantity = Number(line.quantity || 0);
                                                                                        const unitPrice = Number(line.unitPrice || 0);
                                                                                        const discount = Number(line.discountAmount || 0);
                                                                                        const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
                                                                                        const lineTotal = Math.max(quantity * unitPrice - discount, 0);
                                                                                        return (_jsxs("tr", { className: purchaseSelectedLineIndex === index ? "table-row-active" : "", onClick: () => setPurchaseSelectedLineIndex(index), children: [_jsx("td", { className: "line-number-cell", children: index + 1 }), _jsx("td", { children: _jsxs("div", { className: "line-code-cell", children: [_jsx("input", { ref: (element) => {
                                                                                                                    purchaseCodeRefs.current[index] = element;
                                                                                                                }, className: "dense-code-input", value: line.entryCode, onFocus: () => setPurchaseSelectedLineIndex(index), onChange: (event) => updatePurchaseLine(index, "entryCode", event.target.value.toUpperCase()), onBlur: () => applyProductCodeToPurchaseLine(index), onKeyDown: (event) => {
                                                                                                                    if (event.key === "Enter") {
                                                                                                                        event.preventDefault();
                                                                                                                        applyProductCodeToPurchaseLine(index);
                                                                                                                    }
                                                                                                                }, placeholder: "Code / barcode" }), _jsx("button", { className: "field-icon-button line-search-button", type: "button", title: "Recherche article", onClick: () => openPurchaseProductSelector(index), children: _jsx(Icon, { name: "search" }) })] }) }), _jsx("td", { children: _jsxs("div", { className: "line-designation", children: [_jsx("strong", { children: product ? product.name : "-" }), _jsx("span", { children: product ? `${product.code}${product.barcode ? ` / ${product.barcode}` : ""}  |  ${diagnostics?.packaging ?? product.unitLabel}  |  Stock depot: ${diagnostics?.availableStock ?? 0}` : "Aucun article selectionne" })] }) }), _jsx("td", { children: _jsx("input", { ref: (element) => {
                                                                                                            purchaseQuantityRefs.current[index] = element;
                                                                                                        }, className: "dense-qty-input", type: "number", value: line.quantity, onFocus: () => setPurchaseSelectedLineIndex(index), onChange: (event) => updatePurchaseLine(index, "quantity", event.target.value), onKeyDown: (event) => {
                                                                                                            if (event.key === "Enter") {
                                                                                                                event.preventDefault();
                                                                                                                commitPurchaseLine(index);
                                                                                                            }
                                                                                                            if (event.key === "Tab" && !event.shiftKey && Number(line.quantity || 0) > 0) {
                                                                                                                commitPurchaseLine(index);
                                                                                                            }
                                                                                                        } }) }), _jsx("td", { children: _jsx("input", { className: "dense-qty-input", type: "number", value: line.unitPrice, onFocus: () => setPurchaseSelectedLineIndex(index), onChange: (event) => updatePurchaseLine(index, "unitPrice", event.target.value), onKeyDown: (event) => {
                                                                                                            if (event.key === "Enter") {
                                                                                                                event.preventDefault();
                                                                                                                focusPurchaseQuantity(index);
                                                                                                            }
                                                                                                        } }) }), _jsx("td", { children: _jsx("input", { className: "dense-qty-input", type: "number", value: line.discountAmount, onFocus: () => setPurchaseSelectedLineIndex(index), onChange: (event) => updatePurchaseLine(index, "discountAmount", event.target.value), onKeyDown: (event) => {
                                                                                                            if (event.key === "Enter") {
                                                                                                                event.preventDefault();
                                                                                                                commitPurchaseLine(index);
                                                                                                            }
                                                                                                        } }) }), _jsx("td", { children: money(unitHt) }), _jsx("td", { children: money(lineTotal) }), _jsx("td", { children: purchaseForm.items.length > 1 ? _jsx("button", { className: "button ghost compact-button", type: "button", onClick: () => {
                                                                                                            setPurchaseForm((current) => ({
                                                                                                                ...current,
                                                                                                                items: current.items.filter((_, lineIndex) => lineIndex !== index),
                                                                                                            }));
                                                                                                            const nextIndex = Math.max(0, Math.min(index - 1, purchaseForm.items.length - 2));
                                                                                                            setPurchaseSelectedLineIndex(nextIndex);
                                                                                                            focusPurchaseCode(nextIndex);
                                                                                                        }, children: "X" }) : null })] }, `purchase-line-${index}`));
                                                                                    }) })] }) })] }), _jsxs("div", { className: "document-main-actions", children: [_jsxs("button", { className: "button secondary", type: "button", onClick: startNewPurchaseEditorLocal, children: [_jsx(Icon, { name: "new" }), "Nouveau"] }), isPurchaseReadOnlyView ? (_jsxs("button", { className: "button primary", type: "button", onClick: () => route.entityId ? openPurchaseInvoiceOperation(route.entityId, { mode: "edit", separateWindow: false }) : undefined, children: [_jsx(Icon, { name: "edit" }), "Modifier"] })) : (_jsxs("button", { className: "button primary", disabled: !canSubmitPurchase, type: "button", onClick: () => void mutate(() => submitPurchaseInvoice(purchaseForm.status), purchaseForm.status === "DRAFT" ? "Brouillon achat enregistre" : "Facture achat enregistree"), children: [_jsx(Icon, { name: "save" }), "Enregistrer"] }))] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Commentaire" }), _jsx("textarea", { value: purchaseForm.notes, onChange: (event) => setPurchaseForm({ ...purchaseForm, notes: event.target.value }), rows: 3 })] }), _jsxs("section", { className: "content-grid document-bottom-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Detail TVA" }), _jsx("h3", { children: "Ventilation achat" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux TVA" }), _jsx("th", { children: "Mt HT" }), _jsx("th", { children: "Mt TVA" })] }) }), _jsx("tbody", { children: purchaseTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(2), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `purchase-tax-${row.rate}`))) })] }) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Totaux" }), _jsx("h3", { children: "Synthese achat" }), _jsxs("div", { className: "totals-box", children: [_jsxs("div", { children: [_jsx("span", { children: "Tot Brut" }), _jsx("strong", { children: money(purchaseGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot Remise" }), _jsx("strong", { children: money(purchaseDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot HT" }), _jsx("strong", { children: money(purchaseSubtotal) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot TVA" }), _jsx("strong", { children: money(purchaseTaxAmount) })] }), _jsxs("div", { className: "totals-net", children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(purchaseNetAmount) })] })] })] })] })] })] }) })) : (_jsx("section", { className: "section-overview", children: _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Purchases" }), _jsx("h3", { children: "Supplier invoices" })] }), _jsxs("div", { className: "workspace-actions", children: [_jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search" }), _jsxs("button", { className: "button secondary compact-button", type: "button", onClick: () => openNewPurchaseEditor(), children: [_jsx(Icon, { name: "new" }), "Nouveau"] })] })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Invoice" }), _jsx("th", { children: "Supplier" }), _jsx("th", { children: "Date" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Paid" }), _jsx("th", { children: "Etat" }), _jsx("th", { children: "Paiement" }), _jsx("th", { children: "Actions" }), _jsx("th", { children: "Document" })] }) }), _jsx("tbody", { children: filteredPurchaseInvoices.map((item) => _jsxs("tr", { className: purchaseContextMenu?.invoiceId === item.id ? "table-row-active" : "", onContextMenu: (event) => openPurchaseContextMenu(item, event), children: [_jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPurchaseInvoiceOperation(item.id, { mode: "view", separateWindow: true }), children: item.invoiceNumber }) }), _jsx("td", { children: item.supplierName }), _jsx("td", { children: new Date(item.issueDate).toLocaleDateString() }), _jsx("td", { children: money(item.totalAmount) }), _jsx("td", { children: money(item.paidAmount) }), _jsx("td", { children: _jsx("span", { className: `status-chip ${item.status.toLowerCase()}`, children: item.status }) }), _jsx("td", { children: item.paymentStatus }), _jsx("td", { children: item.status === "DRAFT" ? _jsx("button", { type: "button", onClick: () => void mutate(async () => { await api.validatePurchaseInvoice(item.id); }, "Facture achat validee"), children: "Valider" }) : _jsx("span", { children: "-" }) }), _jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPurchaseInvoiceOperation(item.id, { mode: "view", separateWindow: true, preview: true }), children: "PDF" }) })] }, item.id)) })] }) })] }) }))) : null, active === "sales" ? (isStandaloneSalesWindow ? (_jsx("section", { className: "module-grid", children: _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "document-toolbar", children: [_jsx("button", { className: "toolbar-icon", type: "button", onClick: startNewSalesEditorLocal, children: _jsx(Icon, { name: "new" }) }), isSalesReadOnlyView ? (_jsx("button", { className: "toolbar-icon", type: "button", title: "Modifier facture vente", onClick: () => route.entityId ? openSalesInvoiceOperation(route.entityId, { mode: "edit", separateWindow: false }) : undefined, children: _jsx(Icon, { name: "edit" }) })) : (_jsx("button", { className: "toolbar-icon", type: "button", disabled: !canSubmitSales, onClick: () => void mutate(() => submitSalesInvoice(salesForm.status), salesForm.status === "DRAFT" ? "Brouillon vente enregistre" : "Facture vente enregistree"), children: _jsx(Icon, { name: "save" }) })), _jsx("button", { className: "toolbar-icon", type: "button", disabled: isSalesReadOnlyView || salesForm.items.length <= 1, onClick: () => {
                                                                    if (salesForm.items.length <= 1) {
                                                                        return;
                                                                    }
                                                                    setSalesForm((current) => ({
                                                                        ...current,
                                                                        items: current.items.filter((_, index) => index !== salesSelectedLineIndex),
                                                                    }));
                                                                    const nextIndex = Math.max(0, Math.min(salesSelectedLineIndex - 1, salesForm.items.length - 2));
                                                                    setSalesSelectedLineIndex(nextIndex);
                                                                    focusSalesCode(nextIndex);
                                                                }, children: _jsx(Icon, { name: "delete" }) }), _jsx("div", { className: "toolbar-search", children: _jsx("input", { value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Recherche vente, client, numero" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Apercu impression", disabled: !route.entityId, onClick: () => route.entityId ? openInternalPreview({ kind: "sales-invoice", id: route.entityId }) : undefined, children: _jsx(Icon, { name: "print" }) })] }), isSalesReadOnlyView ? _jsx("div", { className: "read-only-banner", children: "Mode consultation. Utilisez Modifier pour reprendre cette facture vente." }) : null, _jsxs("fieldset", { className: "document-readonly-fieldset", disabled: isSalesReadOnlyView, children: [_jsxs("div", { className: "document-header-grid", children: [_jsxs("div", { className: "panel compact-panel", children: [_jsx("p", { className: "eyebrow", children: "Facture vente" }), _jsx("h3", { children: "Facture grossiste" }), _jsxs("div", { className: "form-grid", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Numero" }), _jsx("input", { readOnly: true, value: "Nouvelle facture" })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Date" }), _jsx("input", { type: "date", value: salesForm.issueDate, onChange: (event) => setSalesForm({ ...salesForm, issueDate: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Echeance" }), _jsx("input", { type: "date", value: salesForm.dueDate, onChange: (event) => setSalesForm({ ...salesForm, dueDate: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Etat" }), _jsxs("select", { value: salesForm.status, onChange: (event) => setSalesForm({ ...salesForm, status: event.target.value }), children: [_jsx("option", { value: "DRAFT", children: "Brouillon" }), _jsx("option", { value: "POSTED", children: "Validee" })] })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Agent" }), _jsx("input", { readOnly: true, value: session.user.fullName })] })] })] }), _jsxs("div", { className: "panel compact-panel document-party-panel", children: [_jsxs("div", { className: "document-party-grid", children: [_jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Client" }), _jsxs("select", { value: salesForm.clientId, onChange: (event) => setSalesForm({ ...salesForm, clientId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), clients.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.companyName] }, item.id))] })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche client", onClick: () => { setSelectorSearch(""); setSelectorModal("sales-client"); }, children: _jsx(Icon, { name: "search" }) })] }), _jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Depot" }), _jsxs("select", { value: salesForm.warehouseId, onChange: (event) => setSalesForm({ ...salesForm, warehouseId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), warehouses.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.name] }, item.id))] })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche depot", onClick: () => { setSelectorSearch(""); setSelectorModal("sales-warehouse"); }, children: _jsx(Icon, { name: "search" }) })] })] }), _jsxs("div", { className: "document-party-summary", children: [_jsxs("span", { children: ["Code: ", salesCurrentClient?.code ?? "-"] }), _jsx("strong", { children: salesCurrentClient?.companyName ?? "Aucun client" }), _jsx("span", { children: salesCurrentClient?.address ?? "Adresse non renseignee" }), _jsx("span", { children: salesCurrentClient?.city ?? "Tunisie" }), _jsxs("span", { children: ["M.F: ", salesCurrentClient?.taxRegistration ?? companyProfile?.taxRegistration ?? "-"] }), _jsxs("span", { children: ["Solde: ", money(salesCurrentClient?.currentBalance ?? 0)] }), _jsxs("span", { className: salesCurrentClient && salesCurrentClient.currentBalance > salesCurrentClient.creditLimit ? "warning-text" : undefined, children: ["Encours: ", money(Math.max((salesCurrentClient?.creditLimit ?? 0) - (salesCurrentClient?.currentBalance ?? 0), 0))] }), _jsxs("span", { children: ["Depot: ", salesCurrentWarehouse?.name ?? "Non choisi"] }), salesCurrentClient && salesCurrentClient.currentBalance > salesCurrentClient.creditLimit ? _jsx("span", { className: "warning-text", children: "Attention: limite credit depassee" }) : null] })] })] }), _jsxs("div", { className: "document-strip", children: [_jsxs("div", { children: [_jsx("span", { children: "Numero" }), _jsx("strong", { children: "Nouvelle facture" })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(salesGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "TVA" }), _jsx("strong", { children: money(salesTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(salesNetAmount) })] })] }), _jsxs("div", { className: "document-overview-band", children: [_jsxs("div", { className: "document-overview-chip", children: [_jsx("span", { children: "Client" }), _jsx("strong", { children: salesCurrentClient?.companyName ?? "Aucun client" })] }), _jsxs("div", { className: "document-overview-chip", children: [_jsx("span", { children: "Depot actif" }), _jsx("strong", { children: salesCurrentWarehouse?.name ?? "Non choisi" })] }), _jsxs("div", { className: "document-overview-chip", children: [_jsx("span", { children: "Lignes" }), _jsxs("strong", { children: [salesDistinctProducts, " article(s)"] })] }), _jsxs("div", { className: `document-overview-chip ${hasSalesStockShortage ? "warning" : "success"}`, children: [_jsx("span", { children: "Encours disponible" }), _jsx("strong", { children: money(salesCreditHeadroom) })] })] }), _jsxs("div", { className: "document-finance-grid", children: [_jsxs("article", { className: "document-finance-panel", children: [_jsxs("div", { className: "document-finance-head", children: [_jsx("span", { children: "Finance" }), _jsx("strong", { children: "Calcul vente" })] }), _jsxs("div", { className: "document-finance-body", children: [_jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(salesGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Remises" }), _jsx("strong", { children: money(salesDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total HTVA" }), _jsx("strong", { children: money(salesSubtotal) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TVA" }), _jsx("strong", { children: money(salesTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TTC" }), _jsx("strong", { children: money(salesNetAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Articles" }), _jsx("strong", { children: salesDistinctProducts })] }), _jsxs("div", { children: [_jsx("span", { children: "Quantite totale" }), _jsx("strong", { children: salesTotalQuantity })] }), _jsxs("div", { children: [_jsx("span", { children: "Depot" }), _jsx("strong", { children: salesCurrentWarehouse?.code ?? "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Client solde" }), _jsx("strong", { children: money(salesCurrentClient?.currentBalance ?? 0) })] }), _jsxs("div", { children: [_jsx("span", { children: "Ruptures" }), _jsx("strong", { className: hasSalesStockShortage ? "warning-text" : undefined, children: salesLineDiagnostics.filter((line) => line.stockShortage).length })] })] })] }), _jsxs("article", { className: "document-finance-panel compact-tax-panel", children: [_jsxs("div", { className: "document-finance-head", children: [_jsx("span", { children: "TVA" }), _jsx("strong", { children: "Ventilation vente" })] }), _jsx("div", { className: "table-wrap compact-finance-table", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux" }), _jsx("th", { children: "Assiette" }), _jsx("th", { children: "Montant TVA" })] }) }), _jsx("tbody", { children: salesTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(0), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `sales-tax-top-${row.rate}`))) })] }) }), _jsxs("div", { className: "document-finance-foot", children: [_jsxs("span", { children: ["Taux moyen: ", salesAverageTaxRate.toFixed(2), "%"] }), _jsxs("span", { children: ["Credit dispo: ", money(salesCreditHeadroom)] })] })] })] }), _jsxs("div", { className: "document-entry-grid", children: [_jsxs("div", { className: "line-action-panel", children: [_jsx("button", { type: "button", title: "Ajouter ligne", onClick: () => setSalesForm({ ...salesForm, items: [...salesForm.items, { ...emptyInvoiceLine }] }), children: _jsx(Icon, { name: "add-line" }) }), _jsx("button", { type: "button", title: "Supprimer ligne", disabled: salesForm.items.length <= 1, onClick: () => {
                                                                                    if (salesForm.items.length <= 1) {
                                                                                        return;
                                                                                    }
                                                                                    setSalesForm((current) => ({
                                                                                        ...current,
                                                                                        items: current.items.filter((_, index) => index !== salesSelectedLineIndex),
                                                                                    }));
                                                                                    const nextIndex = Math.max(0, Math.min(salesSelectedLineIndex - 1, salesForm.items.length - 2));
                                                                                    setSalesSelectedLineIndex(nextIndex);
                                                                                    focusSalesCode(nextIndex);
                                                                                }, children: _jsx(Icon, { name: "remove-line" }) }), _jsx("button", { type: "button", title: "Recherche article", onClick: () => openSalesProductSelector(salesSelectedLineIndex), children: _jsx(Icon, { name: "search" }) }), _jsx("button", { type: "button", title: "Appliquer remise", onClick: () => updateSalesLine(salesSelectedLineIndex, "discountAmount", String(Number(salesForm.items[salesSelectedLineIndex]?.discountAmount || 0) + 1)), children: _jsx(Icon, { name: "discount" }) }), _jsx("button", { type: "button", title: "Changer TVA", onClick: () => updateSalesLine(salesSelectedLineIndex, "taxRate", String(nextDeliveryTaxRate(Number(salesForm.items[salesSelectedLineIndex]?.taxRate || 0)))), children: _jsx(Icon, { name: "tax" }) }), _jsx("button", { type: "button", title: `Conditionnement: ${salesLineDiagnostics[salesSelectedLineIndex]?.packaging ?? "-"}`, disabled: true, children: _jsx(Icon, { name: "package" }) })] }), _jsx("div", { className: "table-wrap dense-entry-wrap", children: _jsxs("table", { className: "dense-entry-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "N" }), _jsx("th", { children: "Code Article" }), _jsx("th", { children: "Designation" }), _jsx("th", { children: "Qte" }), _jsx("th", { children: "Prix Unit Brut" }), _jsx("th", { children: "Remise" }), _jsx("th", { children: "Prix Unit HT" }), _jsx("th", { children: "Prix Total HT" }), _jsx("th", {})] }) }), _jsx("tbody", { children: salesForm.items.map((line, index) => {
                                                                                        const product = products.find((item) => item.id === line.productId) ?? null;
                                                                                        const diagnostics = salesLineDiagnostics[index];
                                                                                        const quantity = Number(line.quantity || 0);
                                                                                        const unitPrice = Number(line.unitPrice || 0);
                                                                                        const discount = Number(line.discountAmount || 0);
                                                                                        const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
                                                                                        const lineTotal = Math.max(quantity * unitPrice - discount, 0);
                                                                                        return (_jsxs("tr", { className: `${salesSelectedLineIndex === index ? "table-row-active" : ""}${diagnostics?.stockShortage ? " table-row-warning" : ""}`, onClick: () => setSalesSelectedLineIndex(index), children: [_jsx("td", { className: "line-number-cell", children: index + 1 }), _jsx("td", { children: _jsxs("div", { className: "line-code-cell", children: [_jsx("input", { ref: (element) => {
                                                                                                                    salesCodeRefs.current[index] = element;
                                                                                                                }, className: "dense-code-input", value: line.entryCode, onFocus: () => setSalesSelectedLineIndex(index), onChange: (event) => updateSalesLine(index, "entryCode", event.target.value.toUpperCase()), onBlur: () => applyProductCodeToSalesLine(index), onKeyDown: (event) => {
                                                                                                                    if (event.key === "Enter") {
                                                                                                                        event.preventDefault();
                                                                                                                        applyProductCodeToSalesLine(index);
                                                                                                                    }
                                                                                                                }, placeholder: "Code / barcode" }), _jsx("button", { className: "field-icon-button line-search-button", type: "button", title: "Recherche article", onClick: () => openSalesProductSelector(index), children: _jsx(Icon, { name: "search" }) })] }) }), _jsx("td", { children: _jsxs("div", { className: "line-designation", children: [_jsx("strong", { children: product ? product.name : "-" }), _jsx("span", { children: product ? `${product.code}${product.barcode ? ` / ${product.barcode}` : ""}  |  ${diagnostics?.packaging ?? product.unitLabel}  |  Stock depot: ${diagnostics?.availableStock ?? 0}` : "Aucun article selectionne" })] }) }), _jsx("td", { children: _jsx("input", { ref: (element) => {
                                                                                                            salesQuantityRefs.current[index] = element;
                                                                                                        }, className: "dense-qty-input", type: "number", value: line.quantity, onFocus: () => setSalesSelectedLineIndex(index), onChange: (event) => updateSalesLine(index, "quantity", event.target.value), onKeyDown: (event) => {
                                                                                                            if (event.key === "Enter") {
                                                                                                                event.preventDefault();
                                                                                                                commitSalesLine(index);
                                                                                                            }
                                                                                                            if (event.key === "Tab" && !event.shiftKey && Number(line.quantity || 0) > 0) {
                                                                                                                commitSalesLine(index);
                                                                                                            }
                                                                                                        } }) }), _jsx("td", { children: _jsx("input", { className: "dense-qty-input", type: "number", value: line.unitPrice, onFocus: () => setSalesSelectedLineIndex(index), onChange: (event) => updateSalesLine(index, "unitPrice", event.target.value), onKeyDown: (event) => {
                                                                                                            if (event.key === "Enter") {
                                                                                                                event.preventDefault();
                                                                                                                focusSalesQuantity(index);
                                                                                                            }
                                                                                                        } }) }), _jsx("td", { children: _jsx("input", { className: "dense-qty-input", type: "number", value: line.discountAmount, onFocus: () => setSalesSelectedLineIndex(index), onChange: (event) => updateSalesLine(index, "discountAmount", event.target.value), onKeyDown: (event) => {
                                                                                                            if (event.key === "Enter") {
                                                                                                                event.preventDefault();
                                                                                                                commitSalesLine(index);
                                                                                                            }
                                                                                                        } }) }), _jsx("td", { children: money(unitHt) }), _jsx("td", { children: money(lineTotal) }), _jsx("td", { children: salesForm.items.length > 1 ? _jsx("button", { className: "button ghost compact-button", type: "button", onClick: () => {
                                                                                                            setSalesForm((current) => ({
                                                                                                                ...current,
                                                                                                                items: current.items.filter((_, lineIndex) => lineIndex !== index),
                                                                                                            }));
                                                                                                            const nextIndex = Math.max(0, Math.min(index - 1, salesForm.items.length - 2));
                                                                                                            setSalesSelectedLineIndex(nextIndex);
                                                                                                            focusSalesCode(nextIndex);
                                                                                                        }, children: "X" }) : null })] }, `sales-line-${index}`));
                                                                                    }) })] }) })] }), _jsxs("div", { className: "document-main-actions", children: [_jsxs("button", { className: "button secondary", type: "button", onClick: startNewSalesEditorLocal, children: [_jsx(Icon, { name: "new" }), "Nouveau"] }), isSalesReadOnlyView ? (_jsxs("button", { className: "button primary", type: "button", onClick: () => route.entityId ? openSalesInvoiceOperation(route.entityId, { mode: "edit", separateWindow: false }) : undefined, children: [_jsx(Icon, { name: "edit" }), "Modifier"] })) : (_jsxs("button", { className: "button primary", disabled: !canSubmitSales, type: "button", onClick: () => void mutate(() => submitSalesInvoice(salesForm.status), salesForm.status === "DRAFT" ? "Brouillon vente enregistre" : "Facture vente enregistree"), children: [_jsx(Icon, { name: "save" }), "Enregistrer"] })), route.entityId && salesForm.status === "POSTED" ? (_jsxs("button", { className: "button secondary", type: "button", onClick: () => void mutate(async () => {
                                                                            await generateCreditNoteFromSalesInvoice(route.entityId);
                                                                        }, "Facture d'avoir generee"), children: [_jsx(Icon, { name: "invoice" }), "Generer Avoir"] })) : null] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Commentaire" }), _jsx("textarea", { value: salesForm.notes, onChange: (event) => setSalesForm({ ...salesForm, notes: event.target.value }), rows: 3 })] }), hasSalesStockShortage ? _jsx("p", { className: "warning-text", children: salesForm.status === "POSTED" ? "Stock insuffisant dans le depot selectionne. Validation bloquee tant que les quantites depassent le stock disponible." : "Stock insuffisant detecte dans le depot selectionne. Enregistrez en brouillon puis validez apres reapprovisionnement." }) : null, _jsxs("section", { className: "content-grid document-bottom-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Detail TVA" }), _jsx("h3", { children: "Ventilation vente" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux TVA" }), _jsx("th", { children: "Mt HT" }), _jsx("th", { children: "Mt TVA" })] }) }), _jsx("tbody", { children: salesTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(2), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `sales-tax-${row.rate}`))) })] }) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Totaux" }), _jsx("h3", { children: "Synthese facture" }), _jsxs("div", { className: "totals-box", children: [_jsxs("div", { children: [_jsx("span", { children: "Tot Brut" }), _jsx("strong", { children: money(salesGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot Remise" }), _jsx("strong", { children: money(salesDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot HT" }), _jsx("strong", { children: money(salesSubtotal) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot TVA" }), _jsx("strong", { children: money(salesTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Timbre" }), _jsx("strong", { children: fiscalSettings?.stampDutyEnabled ? money(Number(fiscalSettings.stampDutyAmount)) : money(0) })] }), _jsxs("div", { className: "totals-net", children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(salesNetAmount) })] })] })] })] })] })] }) })) : (_jsx("section", { className: "section-overview", children: _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Sales" }), _jsx("h3", { children: "Client invoices" })] }), _jsxs("div", { className: "workspace-actions", children: [_jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search" }), _jsxs("button", { className: "button secondary compact-button", type: "button", onClick: () => openNewSalesEditor(), children: [_jsx(Icon, { name: "new" }), "Nouveau"] })] })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Invoice" }), _jsx("th", { children: "Client" }), _jsx("th", { children: "Date" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Paid" }), _jsx("th", { children: "Etat" }), _jsx("th", { children: "Paiement" }), _jsx("th", { children: "Delivery" }), _jsx("th", { children: "Actions" }), _jsx("th", { children: "Document" })] }) }), _jsx("tbody", { children: filteredSalesInvoices.map((item) => _jsxs("tr", { className: salesContextMenu?.invoiceId === item.id ? "table-row-active" : "", onContextMenu: (event) => openSalesContextMenu(item, event), children: [_jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openSalesInvoiceOperation(item.id, { mode: "view", separateWindow: true }), children: item.invoiceNumber }) }), _jsx("td", { children: item.clientName }), _jsx("td", { children: new Date(item.issueDate).toLocaleDateString() }), _jsx("td", { children: money(item.totalAmount) }), _jsx("td", { children: money(item.paidAmount) }), _jsx("td", { children: _jsx("span", { className: `status-chip ${item.status.toLowerCase()}`, children: item.status }) }), _jsx("td", { children: item.paymentStatus }), _jsx("td", { children: item.deliveryStatus }), _jsx("td", { children: item.status === "DRAFT" ? _jsx("button", { type: "button", onClick: () => void mutate(async () => { await api.validateSalesInvoice(item.id); }, "Facture vente validee"), children: "Valider" }) : _jsx("span", { children: "-" }) }), _jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openSalesInvoiceOperation(item.id, { mode: "view", separateWindow: true, preview: true }), children: "PDF" }) })] }, item.id)) })] }) })] }) }))) : null, active === "payments" ? (_jsxs("section", { className: "module-grid payments-grid", children: [_jsxs("article", { className: "panel payments-summary-panel", children: [_jsx("div", { className: "panel-heading", children: _jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Reglements" }), _jsx("h3", { children: "Situation financiere en temps reel" })] }) }), _jsxs("div", { className: "payments-kpi-grid", children: [_jsxs("div", { className: "payments-kpi-card", children: [_jsx("span", { children: "Encours clients" }), _jsx("strong", { children: money(totalReceivablesOpen) }), _jsxs("small", { children: [openSalesInvoices.length, " factures ouvertes"] })] }), _jsxs("div", { className: "payments-kpi-card", children: [_jsx("span", { children: "Dettes fournisseurs" }), _jsx("strong", { children: money(totalPayablesOpen) }), _jsxs("small", { children: [openPurchaseInvoices.length, " factures ouvertes"] })] }), _jsxs("div", { className: "payments-kpi-card", children: [_jsx("span", { children: "Recettes du mois" }), _jsx("strong", { children: money(monthlyInboundAmount) }), _jsx("small", { children: "Reglements clients encaisses" })] }), _jsxs("div", { className: "payments-kpi-card", children: [_jsx("span", { children: "Decaissements du mois" }), _jsx("strong", { children: money(monthlyOutboundAmount) }), _jsx("small", { children: "Reglements fournisseurs payes" })] })] })] }), _jsxs("article", { className: "panel form-panel payments-form-panel", children: [_jsx("p", { className: "eyebrow", children: "Saisie Reglement" }), _jsx("h3", { children: "Encaissement et decaissement" }), _jsxs("div", { className: `payments-direction-banner ${paymentForm.direction.toLowerCase()}`, children: [_jsx("strong", { children: paymentForm.direction === "INBOUND" ? "Encaissement client" : "Decaissement fournisseur" }), _jsx("span", { children: paymentForm.direction === "INBOUND" ? "Affectez un paiement client sur une ou plusieurs factures de vente." : "Affectez un paiement fournisseur sur une ou plusieurs factures d'achat." })] }), _jsxs("div", { className: "form-grid", children: [_jsxs("label", { className: "field", children: [_jsx("span", { children: "Direction" }), _jsxs("select", { value: paymentForm.direction, onChange: (event) => setPaymentForm({ ...createPaymentForm(), direction: event.target.value }), children: [_jsx("option", { value: "INBOUND", children: "Encaissement Client" }), _jsx("option", { value: "OUTBOUND", children: "Paiement Fournisseur" })] })] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Mode de reglement" }), _jsxs("select", { value: paymentForm.paymentMethodId, onChange: (event) => setPaymentForm({ ...paymentForm, paymentMethodId: event.target.value }), children: [_jsx("option", { value: "", children: "Selectionner" }), paymentMethods.map((item) => _jsx("option", { value: item.id, children: item.name }, item.id))] })] }), paymentForm.direction === "INBOUND" ? (_jsxs(_Fragment, { children: [_jsxs("label", { className: "field", children: [_jsx("span", { children: "Client" }), _jsxs("select", { value: paymentForm.clientId, onChange: (event) => setPaymentForm({ ...paymentForm, clientId: event.target.value, salesInvoiceId: "" }), children: [_jsx("option", { value: "", children: "Selectionner" }), clients.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.companyName] }, item.id))] })] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Facture vente" }), _jsxs("select", { value: paymentForm.salesInvoiceId, onChange: (event) => {
                                                                                        const invoiceId = event.target.value;
                                                                                        const invoice = selectedInboundClientInvoices.find((item) => item.id === invoiceId);
                                                                                        setPaymentForm({
                                                                                            ...paymentForm,
                                                                                            salesInvoiceId: invoiceId,
                                                                                            amount: invoice ? String(invoice.balanceDue) : paymentForm.amount,
                                                                                        });
                                                                                    }, children: [_jsx("option", { value: "", children: "Non specifiee" }), selectedInboundClientInvoices.map((item) => _jsxs("option", { value: item.id, children: [item.invoiceNumber, " - Reste ", money(item.balanceDue)] }, item.id))] })] })] })) : (_jsxs(_Fragment, { children: [_jsxs("label", { className: "field", children: [_jsx("span", { children: "Fournisseur" }), _jsxs("select", { value: paymentForm.supplierId, onChange: (event) => setPaymentForm({ ...paymentForm, supplierId: event.target.value, purchaseInvoiceId: "" }), children: [_jsx("option", { value: "", children: "Selectionner" }), suppliers.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.companyName] }, item.id))] })] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Facture achat" }), _jsxs("select", { value: paymentForm.purchaseInvoiceId, onChange: (event) => {
                                                                                        const invoiceId = event.target.value;
                                                                                        const invoice = selectedOutboundSupplierInvoices.find((item) => item.id === invoiceId);
                                                                                        setPaymentForm({
                                                                                            ...paymentForm,
                                                                                            purchaseInvoiceId: invoiceId,
                                                                                            amount: invoice ? String(invoice.balanceDue) : paymentForm.amount,
                                                                                        });
                                                                                    }, children: [_jsx("option", { value: "", children: "Non specifiee" }), selectedOutboundSupplierInvoices.map((item) => _jsxs("option", { value: item.id, children: [item.invoiceNumber, " - Reste ", money(item.balanceDue)] }, item.id))] })] })] })), _jsx(Field, { label: "Date reglement", type: "date", value: paymentForm.paymentDate, onChange: (value) => setPaymentForm({ ...paymentForm, paymentDate: value }) }), _jsx(Field, { label: "Montant", type: "number", value: paymentForm.amount, onChange: (value) => setPaymentForm({ ...paymentForm, amount: value }) }), _jsxs("label", { className: "field payment-notes-field", children: [_jsx("span", { children: "Note" }), _jsx("textarea", { rows: 2, value: paymentForm.notes, onChange: (event) => setPaymentForm({ ...paymentForm, notes: event.target.value }), placeholder: "Reference cheque, banque, remarque..." })] })] }), _jsxs("div", { className: "payment-insights-grid", children: [_jsxs("div", { className: "payment-insight-card", children: [_jsx("span", { children: "Partie selectionnee" }), _jsx("strong", { children: paymentForm.direction === "INBOUND" ? (selectedPaymentClient?.companyName ?? "Aucun client") : (selectedPaymentSupplier?.companyName ?? "Aucun fournisseur") }), _jsxs("small", { children: ["Solde compte: ", money(selectedPaymentPartnerBalance)] })] }), _jsxs("div", { className: "payment-insight-card", children: [_jsx("span", { children: "Encours exploitable" }), _jsx("strong", { children: money(selectedPaymentPartnerOutstanding) }), _jsxs("small", { children: [(paymentForm.direction === "INBOUND" ? selectedInboundClientInvoices : selectedOutboundSupplierInvoices).length, " factures ouvertes"] })] }), _jsxs("div", { className: "payment-insight-card", children: [_jsx("span", { children: "Reference reglee" }), _jsx("strong", { children: selectedPaymentInvoice?.invoiceNumber ?? "Aucune" }), _jsxs("small", { children: ["Reste: ", money(selectedPaymentReferenceBalance)] })] }), _jsxs("div", { className: "payment-insight-card", children: [_jsx("span", { children: "Apres reglement" }), _jsx("strong", { children: money(paymentRemainingAfterEntry) }), _jsx("small", { children: paymentWouldOverpay ? "Montant superieur au solde" : "Solde residuel estime" })] })] }), _jsxs("div", { className: "payment-insights-grid payment-secondary-grid", children: [_jsxs("div", { className: "payment-insight-card", children: [_jsx("span", { children: "Factures ouvertes" }), _jsx("strong", { children: selectedPaymentInvoiceCount }), _jsx("small", { children: paymentForm.direction === "INBOUND" ? "Ventes client a solder" : "Achats fournisseur a solder" })] }), _jsxs("div", { className: "payment-insight-card", children: [_jsx("span", { children: "Plus ancienne echeance" }), _jsx("strong", { children: selectedPaymentOldestDueDate ? new Date(selectedPaymentOldestDueDate).toLocaleDateString("fr-TN") : "-" }), _jsx("small", { children: selectedPaymentOldestDueDate ? "Priorite de reglement" : "Aucune echeance ouverte" })] })] }), _jsxs("div", { className: "payment-amount-shortcuts", children: [_jsx("button", { className: "button ghost compact-button", type: "button", disabled: !selectedPaymentReferenceBalance, onClick: () => setPaymentForm({ ...paymentForm, amount: String(selectedPaymentReferenceBalance) }), children: "Solde reference" }), _jsx("button", { className: "button ghost compact-button", type: "button", disabled: !selectedPaymentPartnerOutstanding, onClick: () => setPaymentForm({ ...paymentForm, amount: String(selectedPaymentPartnerOutstanding) }), children: "Tout l'encours" })] }), paymentWouldOverpay ? _jsxs("p", { className: "warning-text", children: ["Le montant saisi depasse le solde disponible (", money(selectedPaymentReferenceBalance), ")."] }) : null, _jsxs("div", { className: "payment-open-invoices-panel", children: [_jsx("div", { className: "panel-heading compact-panel-heading", children: _jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Factures ouvertes" }), _jsx("h3", { children: paymentForm.direction === "INBOUND" ? "References client a regler" : "References fournisseur a regler" })] }) }), _jsx("div", { className: "table-wrap payment-open-invoices-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Facture" }), _jsx("th", { children: "Date" }), _jsx("th", { children: "Echeance" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Reste" }), _jsx("th", { children: "Statut" }), _jsx("th", { children: "Actions" })] }) }), _jsxs("tbody", { children: [selectedPaymentInvoices.slice(0, 10).map((invoice) => (_jsxs("tr", { className: selectedPaymentInvoice?.id === invoice.id ? "table-row-active" : "", children: [_jsx("td", { children: invoice.invoiceNumber }), _jsx("td", { children: new Date(invoice.issueDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString("fr-TN") : "-" }), _jsx("td", { children: money(invoice.totalAmount) }), _jsx("td", { children: money(invoice.balanceDue) }), _jsx("td", { children: _jsx("span", { className: `status-chip ${invoice.paymentStatus.toLowerCase()}`, children: invoice.paymentStatus }) }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { type: "button", onClick: () => assignPaymentReference(invoice.id), children: "Choisir" }), _jsx("button", { type: "button", onClick: () => openSelectedPaymentReference(invoice.id), children: "Ouvrir" })] })] }, invoice.id))), selectedPaymentInvoices.length === 0 ? (_jsx("tr", { children: _jsx("td", { colSpan: 7, children: paymentForm.direction === "INBOUND"
                                                                                                ? "Aucune facture client ouverte pour ce reglement."
                                                                                                : "Aucune facture fournisseur ouverte pour ce reglement." }) })) : null] })] }) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", disabled: !canSubmitPayment, onClick: () => void mutate(async () => {
                                                                    await api.createPayment({
                                                                        direction: paymentForm.direction,
                                                                        paymentMethodId: paymentForm.paymentMethodId,
                                                                        clientId: paymentForm.direction === "INBOUND" ? paymentForm.clientId || null : null,
                                                                        supplierId: paymentForm.direction === "OUTBOUND" ? paymentForm.supplierId || null : null,
                                                                        salesInvoiceId: paymentForm.direction === "INBOUND" ? paymentForm.salesInvoiceId || null : null,
                                                                        purchaseInvoiceId: paymentForm.direction === "OUTBOUND" ? paymentForm.purchaseInvoiceId || null : null,
                                                                        paymentDate: paymentForm.paymentDate,
                                                                        amount: Number(paymentForm.amount),
                                                                        notes: paymentForm.notes || null,
                                                                    });
                                                                    setPaymentForm({ ...createPaymentForm(), direction: paymentForm.direction });
                                                                }, "Reglement enregistre"), children: "Enregistrer le reglement" }) })] }), _jsxs("article", { className: "panel table-panel payments-table-panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Historique" }), _jsx("h3", { children: "Journal des reglements" })] }), _jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Numero, partie, mode" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "No." }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Partie" }), _jsx("th", { children: "Facture" }), _jsx("th", { children: "Mode" }), _jsx("th", { children: "Montant" }), _jsx("th", { children: "Date" }), _jsx("th", { children: "Recu" })] }) }), _jsx("tbody", { children: filteredPayments.map((item) => {
                                                                            const linkedInvoice = item.salesInvoiceId
                                                                                ? salesInvoiceById.get(item.salesInvoiceId) ?? null
                                                                                : item.purchaseInvoiceId
                                                                                    ? purchaseInvoiceById.get(item.purchaseInvoiceId) ?? null
                                                                                    : null;
                                                                            return (_jsxs("tr", { className: paymentContextMenu?.paymentId === item.id ? "table-row-active" : "", onContextMenu: (event) => openPaymentContextMenu(item, event), children: [_jsx("td", { children: item.paymentNumber }), _jsx("td", { children: _jsx("span", { className: `status-chip ${item.direction === "INBOUND" ? "validated" : "cancelled"}`, children: item.direction === "INBOUND" ? "ENTREE" : "SORTIE" }) }), _jsx("td", { children: item.clientId || item.supplierId ? (_jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPaymentPartnerOperation(item), children: item.clientName ?? item.supplierName ?? "-" })) : (item.clientName ?? item.supplierName ?? "-") }), _jsxs("td", { children: [item.salesInvoiceId || item.purchaseInvoiceId ? (_jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPaymentLinkedOperation(item), children: item.salesInvoiceNumber ?? item.purchaseInvoiceNumber ?? "-" })) : (item.salesInvoiceNumber ?? item.purchaseInvoiceNumber ?? "-"), linkedInvoice ? _jsxs("div", { className: "table-subtle", children: ["Reste actuel: ", money(linkedInvoice.balanceDue)] }) : null] }), _jsx("td", { children: item.paymentMethodName }), _jsx("td", { children: money(item.amount) }), _jsx("td", { children: new Date(item.paymentDate).toLocaleDateString() }), _jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPaymentOperation(item.id), children: "PDF" }) })] }, item.id));
                                                                        }) })] }) })] })] })) : null, active === "documents" ? (_jsxs(_Fragment, { children: [!isStandaloneDocumentWindow ? (_jsxs("section", { className: "panel delivery-note-registry-panel", children: [_jsxs("div", { className: "registry-toolbar", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Liste Bon de Livraison" }), _jsx("h3", { children: "Registre BL" })] }), _jsxs("div", { className: "workspace-actions", children: [_jsxs("button", { className: "button secondary compact-button", type: "button", onClick: () => openNewDocumentEditor("DELIVERY_NOTE"), children: [_jsx(Icon, { name: "new" }), "Nouveau BL"] }), _jsxs("label", { className: "field compact-field registry-search-field", children: [_jsx("span", { children: "Recherche" }), _jsx("input", { value: deliveryNoteFilterForm.search, onChange: (event) => setDeliveryNoteFilterForm({ ...deliveryNoteFilterForm, search: event.target.value }), placeholder: "Numero, client, depot, montant, statut" })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Du" }), _jsx("input", { type: "date", value: deliveryNoteFilterForm.dateFrom, onChange: (event) => setDeliveryNoteFilterForm({ ...deliveryNoteFilterForm, dateFrom: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Au" }), _jsx("input", { type: "date", value: deliveryNoteFilterForm.dateTo, onChange: (event) => setDeliveryNoteFilterForm({ ...deliveryNoteFilterForm, dateTo: event.target.value }) })] }), _jsxs("button", { className: "button secondary compact-button", type: "button", onClick: () => setDeliveryNoteFilters(deliveryNoteFilterForm), children: [_jsx(Icon, { name: "search" }), "Chercher"] }), _jsxs("button", { className: "button ghost compact-button", type: "button", onClick: () => { const reset = createDeliveryNoteRegistryFilters(); setDeliveryNoteFilterForm(reset); setDeliveryNoteFilters(reset); }, children: [_jsx(Icon, { name: "cancel" }), "Reset"] })] })] }), _jsx("div", { className: "registry-tabs", children: [
                                                                { key: "", label: "Tout" },
                                                                { key: "UNPAID", label: "Non regles" },
                                                                { key: "PARTIAL", label: "Part. regles" },
                                                                { key: "PAID", label: "Tot. regles" },
                                                            ].map((tab) => (_jsx("button", { type: "button", className: deliveryNoteFilterForm.settlementStatus === tab.key ? "tab-button active" : "tab-button", onClick: () => {
                                                                    const next = { ...deliveryNoteFilterForm, settlementStatus: tab.key };
                                                                    setDeliveryNoteFilterForm(next);
                                                                    setDeliveryNoteFilters(next);
                                                                }, children: tab.label }, tab.key || "all"))) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { className: "registry-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [[
                                                                                    ["documentNumber", "Numero"],
                                                                                    ["issueDate", "Date"],
                                                                                    ["clientCode", "Code Client"],
                                                                                    ["clientName", "Client"],
                                                                                    ["subtotal", "Mt Total HT"],
                                                                                    ["taxAmount", "Mt Total TVA"],
                                                                                    ["totalAmount", "Mt Total TTC"],
                                                                                    ["dueDate", "Date Echeance"],
                                                                                    ["warehouseName", "Depot"],
                                                                                    ["status", "Statut"],
                                                                                ].map(([field, label]) => (_jsx("th", { children: _jsx("button", { type: "button", className: "sort-header-button", onClick: () => {
                                                                                            if (deliveryNoteSortField === field) {
                                                                                                setDeliveryNoteSortDirection((current) => current === "asc" ? "desc" : "asc");
                                                                                            }
                                                                                            else {
                                                                                                setDeliveryNoteSortField(field);
                                                                                                setDeliveryNoteSortDirection(field === "issueDate" ? "desc" : "asc");
                                                                                            }
                                                                                        }, children: label }) }, field))), _jsx("th", { children: "Actions" })] }) }), _jsxs("tbody", { children: [sortedDeliveryNoteRegistryItems.map((item) => (_jsxs("tr", { className: documentContextMenu?.documentId === item.id ? "table-row-active" : "", onContextMenu: (event) => openDocumentContextMenu(item, event), children: [_jsx("td", { children: item.documentNumber }), _jsx("td", { children: new Date(item.issueDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: item.clientCode ?? "-" }), _jsx("td", { children: item.clientName ?? "-" }), _jsx("td", { children: money(item.subtotal) }), _jsx("td", { children: money(item.taxAmount) }), _jsx("td", { children: money(item.totalAmount) }), _jsx("td", { children: item.dueDate ? new Date(item.dueDate).toLocaleDateString("fr-TN") : "-" }), _jsx("td", { children: item.warehouseName ?? "-" }), _jsx("td", { children: _jsx("span", { className: `status-chip ${item.status.toLowerCase()}`, children: item.status }) }), _jsx("td", { className: "registry-actions-cell", children: _jsxs("div", { className: "registry-actions", children: [_jsx("button", { className: "icon-action-button", type: "button", title: "Voir", onClick: () => void openBusinessDocument(item.id, { separateWindow: true, mode: "view" }), children: _jsx(Icon, { name: "open" }) }), _jsx("button", { className: "icon-action-button", type: "button", title: "Editer", onClick: () => void openBusinessDocument(item.id, { separateWindow: true, mode: "edit" }), children: _jsx(Icon, { name: "edit" }) }), _jsx("button", { className: "icon-action-button", type: "button", title: "Apercu impression", onClick: () => void openBusinessDocument(item.id, { preview: true, separateWindow: true, mode: "view" }), children: _jsx(Icon, { name: "print" }) }), _jsx("button", { className: "icon-action-button", type: "button", title: "Annuler", disabled: item.status !== "DRAFT", onClick: () => item.status === "DRAFT" ? void mutate(async () => { await api.cancelBusinessDocument(item.id); }, "Bon de livraison annule") : undefined, children: _jsx(Icon, { name: "cancel" }) }), _jsx("button", { className: "icon-action-button", type: "button", title: "Generer facture", disabled: item.status !== "VALIDATED", onClick: () => item.status === "VALIDATED" ? void mutate(async () => { const generated = await api.generateBusinessDocument(item.id, "SALES_INVOICE"); await openBusinessDocument(generated.id, { separateWindow: true, mode: "edit" }); }, "Facture generated") : undefined, children: _jsx(Icon, { name: "invoice" }) })] }) })] }, item.id))), sortedDeliveryNoteRegistryItems.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 11, children: "Aucun BL pour les filtres selectionnes." }) }) : null] }), _jsx("tfoot", { children: _jsxs("tr", { children: [_jsxs("td", { colSpan: 4, children: ["Nombre de documents: ", deliveryNoteRegistry.totals.count] }), _jsx("td", { children: money(deliveryNoteRegistry.totals.subtotal) }), _jsx("td", { children: money(deliveryNoteRegistry.totals.taxAmount) }), _jsx("td", { children: money(deliveryNoteRegistry.totals.totalAmount) }), _jsx("td", { colSpan: 4 })] }) })] }) })] })) : null, showDocumentEditor ? (isStandaloneDocumentWindow ? (_jsxs(_Fragment, { children: [_jsx("section", { className: "document-workspace standalone-document-workspace", children: _jsxs("article", { className: "panel form-panel", children: [_jsxs("div", { className: "document-toolbar", children: [_jsx("button", { className: "toolbar-icon", type: "button", title: "Nouveau document", onClick: () => openNewDocumentEditor("DELIVERY_NOTE"), children: _jsx(Icon, { name: "new" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Enregistrer", disabled: documentEntryLocked, onClick: () => void mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Delivery note updated" : "Delivery note draft saved"), children: _jsx(Icon, { name: "save" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Supprimer", disabled: !selectedDocumentId || documentLocked, onClick: () => selectedDocumentId && selectedDocument?.status === "DRAFT"
                                                                                    ? void mutate(async () => {
                                                                                        await api.deleteBusinessDocument(selectedDocumentId);
                                                                                        closeDocumentEditor();
                                                                                    }, "Draft document deleted")
                                                                                    : undefined, children: _jsx(Icon, { name: "delete" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Apercu impression", disabled: !selectedDocument, onClick: () => selectedDocument ? openInternalPreview({ kind: "business-document", id: selectedDocument.id }) : undefined, children: _jsx(Icon, { name: "print" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Recherche document", onClick: () => setShowDocumentLookup(true), children: _jsx(Icon, { name: "search" }) }), _jsx("div", { className: "toolbar-search", children: _jsx("input", { value: search, onChange: (event) => setSearch(event.target.value), onKeyDown: (event) => {
                                                                                        if (event.key === "Enter" && filteredBusinessDocuments[0]) {
                                                                                            event.preventDefault();
                                                                                            loadDocumentIntoEditor(filteredBusinessDocuments[0]);
                                                                                        }
                                                                                    }, placeholder: "Recherche document" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Document precedent", onClick: () => previousDocument ? loadDocumentIntoEditor(previousDocument) : undefined, children: _jsx(Icon, { name: "prev" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Document suivant", onClick: () => nextDocument ? loadDocumentIntoEditor(nextDocument) : undefined, children: _jsx(Icon, { name: "next" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Voir chaine documentaire", disabled: !selectedDocument, onClick: () => setShowDocumentChain(true), children: _jsx(Icon, { name: "chain" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Historique", disabled: !selectedDocument, onClick: () => setShowDocumentHistory(true), children: _jsx(Icon, { name: "history" }) }), _jsx("span", { className: `status-chip ${documentStatus.toLowerCase()}`, children: documentStatus })] }), _jsxs("div", { className: "document-header-grid", children: [_jsxs("div", { className: "document-identity-card", children: [_jsx("p", { className: "eyebrow", children: "Document" }), _jsx("h3", { children: documentTypeOptions.find((option) => option.value === documentForm.type)?.label ?? documentForm.type }), _jsxs("div", { className: "document-number-line", children: [_jsx("span", { children: "Numero" }), _jsx("strong", { children: selectedDocument?.documentNumber ?? "-" })] }), _jsxs("div", { className: "document-meta-inline", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Type" }), _jsx("select", { disabled: documentEntryLocked, value: documentForm.type, onChange: (event) => setDocumentForm({
                                                                                                            ...createDocumentForm(event.target.value),
                                                                                                            issueDate: documentForm.issueDate || currentDateValue(),
                                                                                                            dueDate: documentForm.dueDate,
                                                                                                            clientId: documentForm.clientId,
                                                                                                            supplierId: documentForm.supplierId,
                                                                                                            warehouseId: documentForm.warehouseId,
                                                                                                            notes: documentForm.notes,
                                                                                                        }), children: documentTypeOptions.map((item) => _jsx("option", { value: item.value, children: item.label }, item.value)) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Date" }), _jsx("input", { lang: "fr-TN", disabled: documentEntryLocked, type: "date", value: documentForm.issueDate, onChange: (event) => setDocumentForm({ ...documentForm, issueDate: event.target.value }) }), _jsx("small", { className: "field-help", children: formatBusinessDate(documentForm.issueDate) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Echeance" }), _jsx("input", { lang: "fr-TN", disabled: documentEntryLocked, type: "date", value: documentForm.dueDate, onChange: (event) => setDocumentForm({ ...documentForm, dueDate: event.target.value }) }), _jsx("small", { className: "field-help", children: documentForm.dueDate ? formatBusinessDate(documentForm.dueDate) : "Date libre" })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Agent" }), _jsx("input", { value: currentAgentName, readOnly: true })] })] })] }), _jsxs("div", { className: "document-party-card", children: [_jsxs("div", { className: "document-party-lines", children: [["QUOTATION", "CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "PROFORMA_INVOICE", "CREDIT_NOTE"].includes(documentForm.type) ? (_jsxs("div", { className: "document-client-selector", children: [_jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Code client" }), _jsx("input", { disabled: documentLocked, value: documentClientCode, onChange: (event) => setDocumentClientCode(event.target.value.toUpperCase()), onBlur: () => applyClientCodeSelection(documentClientCode), onKeyDown: (event) => {
                                                                                                                            if (event.key === "Enter") {
                                                                                                                                event.preventDefault();
                                                                                                                                applyClientCodeSelection(documentClientCode);
                                                                                                                            }
                                                                                                                        }, placeholder: "41100000" })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche client", disabled: documentLocked, onClick: () => { setSelectorModal("client"); setSelectorSearch(documentClientCode); }, children: _jsx(Icon, { name: "search" }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Client" }), _jsx("input", { readOnly: true, value: currentDocumentClient ? `${currentDocumentClient.companyName}` : "", placeholder: "Selectionner un client" })] })] })) : null, ["SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(documentForm.type) ? (_jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Fournisseur" }), _jsxs("select", { disabled: documentEntryLocked, value: documentForm.supplierId, onChange: (event) => setDocumentForm({ ...documentForm, supplierId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), suppliers.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.companyName] }, item.id))] })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche fournisseur", disabled: documentEntryLocked, onClick: () => { setSelectorModal("supplier"); setSelectorSearch(""); }, children: _jsx(Icon, { name: "search" }) })] })) : null, ["CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(documentForm.type) ? (_jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Depot" }), _jsxs("select", { disabled: documentEntryLocked, value: documentForm.warehouseId, onChange: (event) => setDocumentForm({ ...documentForm, warehouseId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), warehouses.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.name] }, item.id))] })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche depot", disabled: documentEntryLocked, onClick: () => { setSelectorModal("warehouse"); setSelectorSearch(""); }, children: _jsx(Icon, { name: "search" }) })] })) : null] }), _jsxs("div", { className: "document-party-summary", children: [_jsxs("span", { children: ["Code: ", currentDocumentClient?.code ?? currentDocumentSupplier?.code ?? "-"] }), _jsx("strong", { children: currentDocumentClient?.companyName ?? currentDocumentSupplier?.companyName ?? "Aucun partenaire" }), _jsx("span", { children: currentDocumentClient?.address ?? currentDocumentSupplier?.address ?? "Adresse non renseignee" }), _jsx("span", { children: currentDocumentClient?.city ?? currentDocumentSupplier?.city ?? "Tunisie" }), _jsxs("span", { children: ["M.F: ", currentDocumentClient?.taxRegistration ?? currentDocumentSupplier?.taxRegistration ?? companyProfile?.taxRegistration ?? "-"] }), currentDocumentClient ? _jsxs("span", { children: ["Solde: ", money(currentDocumentClient.currentBalance)] }) : null, currentDocumentClient ? _jsxs("span", { className: clientCreditExceeded ? "warning-text" : undefined, children: ["Encours: ", money(clientEncours)] }) : null, _jsxs("span", { children: ["Depot: ", currentDocumentWarehouse?.name ?? "Non choisi"] }), clientCreditExceeded ? _jsx("span", { className: "warning-text", children: "Attention: limite credit depassee" }) : null] }), _jsxs("div", { className: "document-approval-card", children: [_jsxs("div", { className: "document-approval-head", children: [_jsx("span", { children: "Acces saisie" }), _jsx("strong", { children: documentEditAuthorized ? "BL debloque" : "Autorisation BL" })] }), _jsxs("div", { className: "document-approval-grid", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Utilisateur" }), _jsxs("select", { value: documentValidationUserId, disabled: documentValidationLoading || documentLocked, onChange: (event) => handleDocumentValidationUserChange(event.target.value), children: [_jsx("option", { value: "", children: "Selectionner" }), users.filter((item) => item.isActive).map((item) => (_jsx("option", { value: item.id, children: item.fullName }, item.id)))] })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Mot de passe" }), _jsx("input", { type: "password", value: documentValidationPassword, disabled: documentValidationLoading || documentLocked, onChange: (event) => setDocumentValidationPassword(event.target.value), onKeyDown: (event) => {
                                                                                                                    if (event.key === "Enter" && !documentLocked) {
                                                                                                                        event.preventDefault();
                                                                                                                        void confirmDocumentEditingAccess();
                                                                                                                    }
                                                                                                                }, placeholder: "Mot de passe" })] })] }), _jsxs("div", { className: "document-approval-actions", children: [_jsxs("button", { className: "button secondary compact-button", type: "button", disabled: documentValidationLoading || documentLocked, onClick: () => void confirmDocumentEditingAccess(), children: [_jsx(Icon, { name: "unlock" }), documentValidationLoading ? "Verification..." : "Autoriser saisie"] }), documentEditAuthorized && documentAuthorizedByName ? (_jsxs("div", { className: "document-approval-status", children: [_jsx("strong", { children: "Saisie autorisee" }), _jsx("span", { children: documentAuthorizedByName })] })) : null] }), _jsx("div", { className: "document-approval-note", children: _jsx("span", { children: "Tant que l'autorisation n'est pas validee, seule la saisie client reste accessible." }) })] })] })] }), _jsxs("div", { className: `document-strip ${documentEntryLocked ? "document-section-locked" : ""}`, children: [_jsxs("div", { children: [_jsx("span", { children: "Numero" }), _jsx("strong", { children: selectedDocument?.documentNumber ?? "Nouveau document" })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(documentGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "TVA" }), _jsx("strong", { children: money(documentTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(documentNetAmount) })] })] }), _jsxs("div", { className: `document-finance-grid ${documentEntryLocked ? "document-section-locked" : ""}`, children: [_jsxs("article", { className: "document-finance-panel", children: [_jsxs("div", { className: "document-finance-head", children: [_jsx("span", { children: "Finance" }), _jsx("strong", { children: "Calcul document" })] }), _jsxs("div", { className: "document-finance-body", children: [_jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(documentGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Remises" }), _jsx("strong", { children: money(documentDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total HTVA" }), _jsx("strong", { children: money(documentSubtotal) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TVA" }), _jsx("strong", { children: money(documentTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Timbre" }), _jsx("strong", { children: money(documentStampAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TTC" }), _jsx("strong", { children: money(documentNetAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Net Achat" }), _jsx("strong", { children: money(documentCostAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Marge benef." }), _jsx("strong", { children: money(documentMarginAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Marge nette" }), _jsxs("strong", { children: [documentMarginRate.toFixed(2), "%"] })] }), _jsxs("div", { children: [_jsx("span", { children: "Remise globale" }), _jsxs("strong", { children: [documentDiscountRate.toFixed(2), "%"] })] })] })] }), _jsxs("article", { className: "document-finance-panel compact-tax-panel", children: [_jsxs("div", { className: "document-finance-head", children: [_jsx("span", { children: "TVA" }), _jsx("strong", { children: "Assiette HTVA" })] }), _jsx("div", { className: "table-wrap compact-finance-table", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux" }), _jsx("th", { children: "Assiette" }), _jsx("th", { children: "Montant TVA" })] }) }), _jsx("tbody", { children: documentTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(0), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `tax-top-standalone-${row.rate}`))) })] }) }), _jsxs("div", { className: "document-finance-foot", children: [_jsxs("span", { children: ["Taux moyen: ", documentAverageTaxRate.toFixed(2), "%"] }), _jsxs("span", { children: ["Depot: ", currentDocumentWarehouse?.code ?? "-"] })] })] })] }), _jsxs("div", { className: `document-ops-grid ${documentEntryLocked ? "document-section-locked" : ""}`, children: [_jsxs("div", { children: [_jsx("span", { children: "Articles" }), _jsx("strong", { children: documentDistinctProducts })] }), _jsxs("div", { children: [_jsx("span", { children: "Quantite totale" }), _jsx("strong", { children: documentTotalQuantity })] }), _jsxs("div", { children: [_jsx("span", { children: "Ruptures" }), _jsx("strong", { className: documentShortageCount > 0 ? "warning-text" : undefined, children: documentShortageCount })] }), _jsxs("div", { children: [_jsx("span", { children: "Depot actif" }), _jsx("strong", { children: currentDocumentWarehouse?.name ?? "Non choisi" })] }), _jsxs("div", { children: [_jsx("span", { children: "Solde client" }), _jsx("strong", { children: currentDocumentClient ? money(currentDocumentClient.currentBalance) : money(0) })] }), _jsxs("div", { children: [_jsx("span", { children: "Statut document" }), _jsx("strong", { children: documentStatus })] })] }), _jsxs("div", { className: "document-entry-grid", children: [_jsxs("div", { className: "line-action-panel", children: [_jsx("button", { type: "button", title: "Ajouter ligne", disabled: documentEntryLocked, onClick: () => setDocumentForm({ ...documentForm, lines: [...documentForm.lines, { ...emptyInvoiceLine }] }), children: _jsx(Icon, { name: "add-line" }) }), _jsx("button", { type: "button", title: "Supprimer ligne", disabled: documentEntryLocked || documentForm.lines.length <= 1, onClick: () => documentForm.lines.length > 1 ? setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, index) => index !== selectedDocumentLineIndex) }) : undefined, children: _jsx(Icon, { name: "remove-line" }) }), _jsx("button", { type: "button", title: "Recherche article", disabled: documentEntryLocked, onClick: () => openProductSelector(selectedDocumentLineIndex), children: _jsx(Icon, { name: "search" }) }), _jsx("button", { type: "button", title: "Appliquer remise", disabled: documentEntryLocked, onClick: () => updateSelectedDocumentLine({ discountAmount: String(Number(documentForm.lines[selectedDocumentLineIndex]?.discountAmount || 0) + 1) }), children: _jsx(Icon, { name: "discount" }) }), _jsx("button", { type: "button", title: "Changer TVA", disabled: documentEntryLocked, onClick: () => updateSelectedDocumentLine({ taxRate: String(nextDeliveryTaxRate(Number(documentForm.lines[selectedDocumentLineIndex]?.taxRate || 0))) }), children: _jsx(Icon, { name: "tax" }) }), _jsx("button", { type: "button", title: `Conditionnement: ${documentLineDiagnostics[selectedDocumentLineIndex]?.packaging ?? "-"}`, disabled: true, children: _jsx(Icon, { name: "package" }) })] }), _jsx("div", { className: `table-wrap dense-entry-wrap ${documentEntryLocked ? "document-section-locked" : ""}`, children: _jsxs("table", { className: "dense-entry-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "N" }), _jsx("th", { children: "Code Article" }), _jsx("th", { children: "Designation" }), _jsx("th", { children: "Depot" }), _jsx("th", { children: "Qte" }), _jsx("th", { children: "En Stock" }), _jsx("th", { children: "Prix U.HT" }), _jsx("th", { children: "Remise" }), _jsx("th", { children: "TVA%" }), _jsx("th", { children: "P.U.TTC" }), _jsx("th", { children: "Prix Total HT" }), _jsx("th", {})] }) }), _jsx("tbody", { children: documentForm.lines.map((line, index) => {
                                                                                                const product = products.find((item) => item.id === line.productId) ?? null;
                                                                                                const diagnostics = documentLineDiagnostics[index];
                                                                                                const quantity = Number(line.quantity || 0);
                                                                                                const unitPrice = Number(line.unitPrice || 0);
                                                                                                const discount = Number(line.discountAmount || 0);
                                                                                                const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
                                                                                                const unitTtc = unitHt * (1 + Number(line.taxRate || 0) / 100);
                                                                                                const lineTotal = Math.max(quantity * unitPrice - discount, 0);
                                                                                                return (_jsxs("tr", { className: `${selectedDocumentLineIndex === index ? "table-row-active" : ""}${diagnostics?.stockShortage ? " table-row-warning" : ""}`, onClick: () => setSelectedDocumentLineIndex(index), children: [_jsx("td", { className: "line-number-cell", children: index + 1 }), _jsx("td", { children: _jsxs("div", { className: "line-code-cell", children: [_jsx("input", { ref: (element) => {
                                                                                                                            documentCodeRefs.current[index] = element;
                                                                                                                        }, className: "dense-code-input", value: line.entryCode, disabled: documentEntryLocked, onFocus: () => setSelectedDocumentLineIndex(index), onChange: (event) => updateDocumentLine(index, "entryCode", event.target.value.toUpperCase()), onBlur: () => applyProductCodeToDocumentLine(index), onKeyDown: (event) => {
                                                                                                                            if (event.key === "Enter") {
                                                                                                                                event.preventDefault();
                                                                                                                                applyProductCodeToDocumentLine(index);
                                                                                                                            }
                                                                                                                        }, placeholder: "Code / barcode" }), _jsx("button", { className: "field-icon-button line-search-button", type: "button", title: "Recherche article", disabled: documentEntryLocked, onClick: () => openProductSelector(index), children: _jsx(Icon, { name: "search" }) })] }) }), _jsx("td", { children: _jsxs("div", { className: "line-designation", children: [_jsx("strong", { children: product ? product.name : "-" }), _jsx("span", { children: product ? `${product.code}${product.barcode ? ` / ${product.barcode}` : ""}  |  ${diagnostics?.packaging ?? product.unitLabel}  |  Stock depot: ${diagnostics?.availableStock ?? 0}` : "Aucun article selectionne" })] }) }), _jsx("td", { children: currentDocumentWarehouse?.code ?? "-" }), _jsx("td", { children: _jsx("input", { ref: (element) => {
                                                                                                                    documentQuantityRefs.current[index] = element;
                                                                                                                }, className: "dense-qty-input", type: "number", value: line.quantity, disabled: documentEntryLocked, onFocus: () => setSelectedDocumentLineIndex(index), onChange: (event) => updateDocumentLine(index, "quantity", event.target.value), onKeyDown: (event) => {
                                                                                                                    if (event.key === "Enter") {
                                                                                                                        event.preventDefault();
                                                                                                                        commitDocumentLine(index);
                                                                                                                    }
                                                                                                                    if (event.key === "Tab" && !event.shiftKey && Number(line.quantity || 0) > 0) {
                                                                                                                        commitDocumentLine(index);
                                                                                                                    }
                                                                                                                } }) }), _jsx("td", { children: _jsx("span", { className: diagnostics?.stockShortage ? "warning-text" : undefined, children: diagnostics?.availableStock ?? 0 }) }), _jsx("td", { children: _jsx("input", { className: "dense-qty-input", disabled: documentEntryLocked, type: "number", value: line.unitPrice, onFocus: () => setSelectedDocumentLineIndex(index), onChange: (event) => updateDocumentLine(index, "unitPrice", event.target.value), onKeyDown: (event) => {
                                                                                                                    if (event.key === "Enter") {
                                                                                                                        event.preventDefault();
                                                                                                                        focusDocumentQuantity(index);
                                                                                                                    }
                                                                                                                } }) }), _jsx("td", { children: _jsx("input", { className: "dense-qty-input", disabled: documentEntryLocked, type: "number", value: line.discountAmount, onFocus: () => setSelectedDocumentLineIndex(index), onChange: (event) => updateDocumentLine(index, "discountAmount", event.target.value), onKeyDown: (event) => {
                                                                                                                    if (event.key === "Enter") {
                                                                                                                        event.preventDefault();
                                                                                                                        commitDocumentLine(index);
                                                                                                                    }
                                                                                                                } }) }), _jsxs("td", { children: [Number(line.taxRate || 0).toFixed(2), "%"] }), _jsx("td", { children: money(unitTtc) }), _jsx("td", { children: money(lineTotal) }), _jsx("td", { children: documentForm.lines.length > 1 ? _jsx("button", { className: "button ghost compact-button", disabled: documentEntryLocked, type: "button", onClick: () => setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, lineIndex) => lineIndex !== index) }), children: "X" }) : null })] }, `doc-line-standalone-${index}`));
                                                                                            }) })] }) })] }), _jsxs("div", { className: "document-main-actions", children: [_jsxs("button", { className: "button secondary", disabled: documentEntryLocked, type: "button", onClick: () => void mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Document updated" : "Document draft saved"), children: [_jsx(Icon, { name: "save" }), "Enregistrer"] }), selectedDocumentId && selectedDocument?.status === "DRAFT" ? _jsxs("button", { className: "button primary", disabled: !canValidateSelectedDocument || documentValidationLoading || (documentRequiresAuthorization && !documentEditAuthorized), type: "button", onClick: () => void confirmDocumentValidation(), children: [_jsx(Icon, { name: "validate" }), documentValidationLoading ? "Verification..." : "Valider"] }) : null, selectedDocumentId && selectedDocument?.status === "DRAFT" ? _jsxs("button", { className: "button ghost", type: "button", onClick: () => void mutate(async () => { await api.cancelBusinessDocument(selectedDocumentId); }, "Document cancelled"), children: [_jsx(Icon, { name: "cancel" }), "Annuler"] }) : null, selectedDocumentId && selectedDocument?.type === "DELIVERY_NOTE" && selectedDocument.status === "VALIDATED" ? _jsxs("button", { className: "button secondary", type: "button", onClick: () => void mutate(async () => { const generated = await api.generateBusinessDocument(selectedDocumentId, "SALES_INVOICE"); loadDocumentIntoEditor(generated); }, "Facture generated"), children: [_jsx(Icon, { name: "invoice" }), "Generer Facture"] }) : null] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Commentaire" }), _jsx("textarea", { disabled: documentEntryLocked, value: documentForm.notes, onChange: (event) => setDocumentForm({ ...documentForm, notes: event.target.value }), rows: 3 })] }), documentLineDiagnostics.some((line) => line.stockShortage) ? _jsx("p", { className: "warning-text", children: "Stock insuffisant dans le depot selectionne. Validation bloquee tant que les quantites depassent le stock disponible." }) : null] }) }), _jsxs("section", { className: "content-grid document-bottom-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Detail TVA" }), _jsx("h3", { children: "Ventilation fiscale" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux TVA" }), _jsx("th", { children: "Mt HT" }), _jsx("th", { children: "Mt TVA" })] }) }), _jsx("tbody", { children: documentTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(2), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `tax-standalone-${row.rate}`))) })] }) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Totaux" }), _jsx("h3", { children: "Synthese document" }), _jsxs("div", { className: "totals-box", children: [_jsxs("div", { children: [_jsx("span", { children: "Tot Brut" }), _jsx("strong", { children: money(documentGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot Remise" }), _jsx("strong", { children: money(documentDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot HT" }), _jsx("strong", { children: money(documentSubtotal) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot TVA" }), _jsx("strong", { children: money(documentTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Fodec" }), _jsx("strong", { children: fiscalSettings?.fodecEnabled ? `${fiscalSettings.fodecRate}%` : "0.00" })] }), _jsxs("div", { children: [_jsx("span", { children: "Timbre" }), _jsx("strong", { children: fiscalSettings?.stampDutyEnabled ? money(Number(fiscalSettings.stampDutyAmount)) : money(0) })] }), _jsxs("div", { className: "totals-net", children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(documentNetAmount) })] })] })] })] })] })) : (_jsx("section", { className: "route-page-shell", children: _jsxs("div", { className: "route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel", style: getFloatingWindowStyle("document-editor"), onMouseDown: () => focusFloatingWindow("document-editor"), children: [_jsxs("div", { className: "modal-header floating-window-header", onMouseDown: (event) => beginFloatingWindowDrag("document-editor", event), children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Documents" }), _jsx("h3", { children: selectedDocument?.documentNumber ?? "Nouveau document" })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: closeDocumentEditor, children: _jsx(Icon, { name: "close" }) })] }), _jsx("section", { className: "document-workspace", children: _jsxs("article", { className: "panel form-panel", children: [_jsxs("div", { className: "document-toolbar", children: [_jsx("button", { className: "toolbar-icon", type: "button", title: "Nouveau document", onClick: () => openNewDocumentEditor("DELIVERY_NOTE"), children: _jsx(Icon, { name: "new" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Enregistrer", disabled: documentEntryLocked, onClick: () => void mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Delivery note updated" : "Delivery note draft saved"), children: _jsx(Icon, { name: "save" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Supprimer", disabled: !selectedDocumentId || documentLocked, onClick: () => selectedDocumentId && selectedDocument?.status === "DRAFT"
                                                                                        ? void mutate(async () => {
                                                                                            await api.deleteBusinessDocument(selectedDocumentId);
                                                                                            setSelectedDocumentId(null);
                                                                                            setShowDocumentHistory(false);
                                                                                            setDocumentForm(createDocumentForm("DELIVERY_NOTE"));
                                                                                        }, "Draft document deleted")
                                                                                        : undefined, children: _jsx(Icon, { name: "delete" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Apercu impression", disabled: !selectedDocument, onClick: () => selectedDocument ? openInternalPreview({ kind: "business-document", id: selectedDocument.id }) : undefined, children: _jsx(Icon, { name: "print" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Recherche document", onClick: () => setShowDocumentLookup(true), children: _jsx(Icon, { name: "search" }) }), _jsx("div", { className: "toolbar-search", children: _jsx("input", { value: search, onChange: (event) => setSearch(event.target.value), onKeyDown: (event) => {
                                                                                            if (event.key === "Enter" && filteredBusinessDocuments[0]) {
                                                                                                event.preventDefault();
                                                                                                loadDocumentIntoEditor(filteredBusinessDocuments[0]);
                                                                                            }
                                                                                        }, placeholder: "Recherche document" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Document precedent", onClick: () => previousDocument ? loadDocumentIntoEditor(previousDocument) : undefined, children: _jsx(Icon, { name: "prev" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Document suivant", onClick: () => nextDocument ? loadDocumentIntoEditor(nextDocument) : undefined, children: _jsx(Icon, { name: "next" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Voir chaine documentaire", disabled: !selectedDocument, onClick: () => setShowDocumentChain(true), children: _jsx(Icon, { name: "chain" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Historique", disabled: !selectedDocument, onClick: () => setShowDocumentHistory(true), children: _jsx(Icon, { name: "history" }) }), _jsx("span", { className: `status-chip ${documentStatus.toLowerCase()}`, children: documentStatus })] }), _jsxs("div", { className: "document-header-grid", children: [_jsxs("div", { className: "document-identity-card", children: [_jsx("p", { className: "eyebrow", children: "Document" }), _jsx("h3", { children: documentTypeOptions.find((option) => option.value === documentForm.type)?.label ?? documentForm.type }), _jsxs("div", { className: "document-number-line", children: [_jsx("span", { children: "Numero" }), _jsx("strong", { children: selectedDocument?.documentNumber ?? "-" })] }), _jsxs("div", { className: "document-meta-inline", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Type" }), _jsx("select", { disabled: documentEntryLocked, value: documentForm.type, onChange: (event) => setDocumentForm({
                                                                                                                ...createDocumentForm(event.target.value),
                                                                                                                issueDate: documentForm.issueDate || currentDateValue(),
                                                                                                                dueDate: documentForm.dueDate,
                                                                                                                clientId: documentForm.clientId,
                                                                                                                supplierId: documentForm.supplierId,
                                                                                                                warehouseId: documentForm.warehouseId,
                                                                                                                notes: documentForm.notes,
                                                                                                            }), children: documentTypeOptions.map((item) => _jsx("option", { value: item.value, children: item.label }, item.value)) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Date" }), _jsx("input", { lang: "fr-TN", disabled: documentEntryLocked, type: "date", value: documentForm.issueDate, onChange: (event) => setDocumentForm({ ...documentForm, issueDate: event.target.value }) }), _jsx("small", { className: "field-help", children: formatBusinessDate(documentForm.issueDate) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Echeance" }), _jsx("input", { lang: "fr-TN", disabled: documentEntryLocked, type: "date", value: documentForm.dueDate, onChange: (event) => setDocumentForm({ ...documentForm, dueDate: event.target.value }) }), _jsx("small", { className: "field-help", children: documentForm.dueDate ? formatBusinessDate(documentForm.dueDate) : "Date libre" })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Agent" }), _jsx("input", { value: currentAgentName, readOnly: true })] })] })] }), _jsxs("div", { className: "document-party-card", children: [_jsxs("div", { className: "document-party-lines", children: [["QUOTATION", "CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "PROFORMA_INVOICE", "CREDIT_NOTE"].includes(documentForm.type) ? (_jsxs("div", { className: "document-client-selector", children: [_jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Code client" }), _jsx("input", { disabled: documentLocked, value: documentClientCode, onChange: (event) => setDocumentClientCode(event.target.value.toUpperCase()), onBlur: () => applyClientCodeSelection(documentClientCode), onKeyDown: (event) => {
                                                                                                                                if (event.key === "Enter") {
                                                                                                                                    event.preventDefault();
                                                                                                                                    applyClientCodeSelection(documentClientCode);
                                                                                                                                }
                                                                                                                            }, placeholder: "41100000" })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche client", disabled: documentLocked, onClick: () => { setSelectorModal("client"); setSelectorSearch(documentClientCode); }, children: _jsx(Icon, { name: "search" }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Client" }), _jsx("input", { readOnly: true, value: currentDocumentClient ? `${currentDocumentClient.companyName}` : "", placeholder: "Selectionner un client" })] })] })) : null, ["SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(documentForm.type) ? (_jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Fournisseur" }), _jsxs("select", { disabled: documentEntryLocked, value: documentForm.supplierId, onChange: (event) => setDocumentForm({ ...documentForm, supplierId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), suppliers.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.companyName] }, item.id))] })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche fournisseur", disabled: documentEntryLocked, onClick: () => { setSelectorModal("supplier"); setSelectorSearch(""); }, children: _jsx(Icon, { name: "search" }) })] })) : null, ["CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(documentForm.type) ? (_jsxs("div", { className: "selector-field", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Depot" }), _jsxs("select", { disabled: documentEntryLocked, value: documentForm.warehouseId, onChange: (event) => setDocumentForm({ ...documentForm, warehouseId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), warehouses.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.name] }, item.id))] })] }), _jsx("button", { className: "field-icon-button", type: "button", title: "Recherche depot", disabled: documentEntryLocked, onClick: () => { setSelectorModal("warehouse"); setSelectorSearch(""); }, children: _jsx(Icon, { name: "search" }) })] })) : null] }), _jsxs("div", { className: "document-party-summary", children: [_jsxs("span", { children: ["Code: ", currentDocumentClient?.code ?? currentDocumentSupplier?.code ?? "-"] }), _jsx("strong", { children: currentDocumentClient?.companyName ?? currentDocumentSupplier?.companyName ?? "Aucun partenaire" }), _jsx("span", { children: currentDocumentClient?.address ?? currentDocumentSupplier?.address ?? "Adresse non renseignee" }), _jsx("span", { children: currentDocumentClient?.city ?? currentDocumentSupplier?.city ?? "Tunisie" }), _jsxs("span", { children: ["M.F: ", currentDocumentClient?.taxRegistration ?? currentDocumentSupplier?.taxRegistration ?? companyProfile?.taxRegistration ?? "-"] }), currentDocumentClient ? _jsxs("span", { children: ["Solde: ", money(currentDocumentClient.currentBalance)] }) : null, currentDocumentClient ? _jsxs("span", { className: clientCreditExceeded ? "warning-text" : undefined, children: ["Encours: ", money(clientEncours)] }) : null, _jsxs("span", { children: ["Depot: ", currentDocumentWarehouse?.name ?? "Non choisi"] }), clientCreditExceeded ? _jsx("span", { className: "warning-text", children: "Attention: limite credit depassee" }) : null] }), _jsxs("div", { className: "document-approval-card", children: [_jsxs("div", { className: "document-approval-head", children: [_jsx("span", { children: "Acces saisie" }), _jsx("strong", { children: documentEditAuthorized ? "BL debloque" : "Autorisation BL" })] }), _jsxs("div", { className: "document-approval-grid", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Utilisateur" }), _jsxs("select", { value: documentValidationUserId, disabled: documentValidationLoading || documentLocked, onChange: (event) => handleDocumentValidationUserChange(event.target.value), children: [_jsx("option", { value: "", children: "Selectionner" }), users.filter((item) => item.isActive).map((item) => (_jsx("option", { value: item.id, children: item.fullName }, item.id)))] })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Mot de passe" }), _jsx("input", { type: "password", value: documentValidationPassword, disabled: documentValidationLoading || documentLocked, onChange: (event) => setDocumentValidationPassword(event.target.value), onKeyDown: (event) => {
                                                                                                                        if (event.key === "Enter" && !documentLocked) {
                                                                                                                            event.preventDefault();
                                                                                                                            void confirmDocumentEditingAccess();
                                                                                                                        }
                                                                                                                    }, placeholder: "Mot de passe" })] })] }), _jsxs("div", { className: "document-approval-actions", children: [_jsxs("button", { className: "button secondary compact-button", type: "button", disabled: documentValidationLoading || documentLocked, onClick: () => void confirmDocumentEditingAccess(), children: [_jsx(Icon, { name: "unlock" }), documentValidationLoading ? "Verification..." : "Autoriser saisie"] }), documentEditAuthorized && documentAuthorizedByName ? (_jsxs("div", { className: "document-approval-status", children: [_jsx("strong", { children: "Saisie autorisee" }), _jsx("span", { children: documentAuthorizedByName })] })) : null] }), _jsx("div", { className: "document-approval-note", children: _jsx("span", { children: "Tant que l'autorisation n'est pas validee, seule la saisie client reste accessible." }) })] })] })] }), _jsxs("div", { className: `document-strip ${documentEntryLocked ? "document-section-locked" : ""}`, children: [_jsxs("div", { children: [_jsx("span", { children: "Numero" }), _jsx("strong", { children: selectedDocument?.documentNumber ?? "Nouveau document" })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(documentGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "TVA" }), _jsx("strong", { children: money(documentTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(documentNetAmount) })] })] }), _jsxs("div", { className: `document-finance-grid ${documentEntryLocked ? "document-section-locked" : ""}`, children: [_jsxs("article", { className: "document-finance-panel", children: [_jsxs("div", { className: "document-finance-head", children: [_jsx("span", { children: "Finance" }), _jsx("strong", { children: "Calcul document" })] }), _jsxs("div", { className: "document-finance-body", children: [_jsxs("div", { children: [_jsx("span", { children: "Total Brut" }), _jsx("strong", { children: money(documentGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total Remises" }), _jsx("strong", { children: money(documentDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total HTVA" }), _jsx("strong", { children: money(documentSubtotal) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TVA" }), _jsx("strong", { children: money(documentTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Timbre" }), _jsx("strong", { children: money(documentStampAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Total TTC" }), _jsx("strong", { children: money(documentNetAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Net Achat" }), _jsx("strong", { children: money(documentCostAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Marge benef." }), _jsx("strong", { children: money(documentMarginAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Marge nette" }), _jsxs("strong", { children: [documentMarginRate.toFixed(2), "%"] })] }), _jsxs("div", { children: [_jsx("span", { children: "Remise globale" }), _jsxs("strong", { children: [documentDiscountRate.toFixed(2), "%"] })] })] })] }), _jsxs("article", { className: "document-finance-panel compact-tax-panel", children: [_jsxs("div", { className: "document-finance-head", children: [_jsx("span", { children: "TVA" }), _jsx("strong", { children: "Assiette HTVA" })] }), _jsx("div", { className: "table-wrap compact-finance-table", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux" }), _jsx("th", { children: "Assiette" }), _jsx("th", { children: "Montant TVA" })] }) }), _jsx("tbody", { children: documentTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(0), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `tax-top-floating-${row.rate}`))) })] }) }), _jsxs("div", { className: "document-finance-foot", children: [_jsxs("span", { children: ["Taux moyen: ", documentAverageTaxRate.toFixed(2), "%"] }), _jsxs("span", { children: ["Depot: ", currentDocumentWarehouse?.code ?? "-"] })] })] })] }), _jsxs("div", { className: `document-ops-grid ${documentEntryLocked ? "document-section-locked" : ""}`, children: [_jsxs("div", { children: [_jsx("span", { children: "Articles" }), _jsx("strong", { children: documentDistinctProducts })] }), _jsxs("div", { children: [_jsx("span", { children: "Quantite totale" }), _jsx("strong", { children: documentTotalQuantity })] }), _jsxs("div", { children: [_jsx("span", { children: "Ruptures" }), _jsx("strong", { className: documentShortageCount > 0 ? "warning-text" : undefined, children: documentShortageCount })] }), _jsxs("div", { children: [_jsx("span", { children: "Depot actif" }), _jsx("strong", { children: currentDocumentWarehouse?.name ?? "Non choisi" })] }), _jsxs("div", { children: [_jsx("span", { children: "Solde client" }), _jsx("strong", { children: currentDocumentClient ? money(currentDocumentClient.currentBalance) : money(0) })] }), _jsxs("div", { children: [_jsx("span", { children: "Statut document" }), _jsx("strong", { children: documentStatus })] })] }), _jsxs("div", { className: "document-entry-grid", children: [_jsxs("div", { className: "line-action-panel", children: [_jsx("button", { type: "button", title: "Ajouter ligne", disabled: documentEntryLocked, onClick: () => setDocumentForm({ ...documentForm, lines: [...documentForm.lines, { ...emptyInvoiceLine }] }), children: _jsx(Icon, { name: "add-line" }) }), _jsx("button", { type: "button", title: "Supprimer ligne", disabled: documentEntryLocked || documentForm.lines.length <= 1, onClick: () => documentForm.lines.length > 1 ? setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, index) => index !== selectedDocumentLineIndex) }) : undefined, children: _jsx(Icon, { name: "remove-line" }) }), _jsx("button", { type: "button", title: "Recherche article", disabled: documentEntryLocked, onClick: () => openProductSelector(selectedDocumentLineIndex), children: _jsx(Icon, { name: "search" }) }), _jsx("button", { type: "button", title: "Appliquer remise", disabled: documentEntryLocked, onClick: () => updateSelectedDocumentLine({ discountAmount: String(Number(documentForm.lines[selectedDocumentLineIndex]?.discountAmount || 0) + 1) }), children: _jsx(Icon, { name: "discount" }) }), _jsx("button", { type: "button", title: "Changer TVA", disabled: documentEntryLocked, onClick: () => updateSelectedDocumentLine({ taxRate: String(nextDeliveryTaxRate(Number(documentForm.lines[selectedDocumentLineIndex]?.taxRate || 0))) }), children: _jsx(Icon, { name: "tax" }) }), _jsx("button", { type: "button", title: `Conditionnement: ${documentLineDiagnostics[selectedDocumentLineIndex]?.packaging ?? "-"}`, disabled: true, children: _jsx(Icon, { name: "package" }) })] }), _jsx("div", { className: `table-wrap dense-entry-wrap ${documentEntryLocked ? "document-section-locked" : ""}`, children: _jsxs("table", { className: "dense-entry-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "N" }), _jsx("th", { children: "Code Article" }), _jsx("th", { children: "Designation" }), _jsx("th", { children: "Qte" }), _jsx("th", { children: "Prix Unit Brut" }), _jsx("th", { children: "Remise" }), _jsx("th", { children: "Prix Unit HT" }), _jsx("th", { children: "Prix Total HT" }), _jsx("th", {})] }) }), _jsx("tbody", { children: documentForm.lines.map((line, index) => {
                                                                                                    const product = products.find((item) => item.id === line.productId) ?? null;
                                                                                                    const diagnostics = documentLineDiagnostics[index];
                                                                                                    const quantity = Number(line.quantity || 0);
                                                                                                    const unitPrice = Number(line.unitPrice || 0);
                                                                                                    const discount = Number(line.discountAmount || 0);
                                                                                                    const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
                                                                                                    const unitTtc = unitHt * (1 + Number(line.taxRate || 0) / 100);
                                                                                                    const lineTotal = Math.max(quantity * unitPrice - discount, 0);
                                                                                                    return (_jsxs("tr", { className: `${selectedDocumentLineIndex === index ? "table-row-active" : ""}${diagnostics?.stockShortage ? " table-row-warning" : ""}`, onClick: () => setSelectedDocumentLineIndex(index), children: [_jsx("td", { className: "line-number-cell", children: index + 1 }), _jsx("td", { children: _jsxs("div", { className: "line-code-cell", children: [_jsx("input", { ref: (element) => {
                                                                                                                                documentCodeRefs.current[index] = element;
                                                                                                                            }, className: "dense-code-input", value: line.entryCode, disabled: documentEntryLocked, onFocus: () => setSelectedDocumentLineIndex(index), onChange: (event) => updateDocumentLine(index, "entryCode", event.target.value.toUpperCase()), onBlur: () => applyProductCodeToDocumentLine(index), onKeyDown: (event) => {
                                                                                                                                if (event.key === "Enter") {
                                                                                                                                    event.preventDefault();
                                                                                                                                    applyProductCodeToDocumentLine(index);
                                                                                                                                }
                                                                                                                            }, placeholder: "Code / barcode" }), _jsx("button", { className: "field-icon-button line-search-button", type: "button", title: "Recherche article", disabled: documentEntryLocked, onClick: () => openProductSelector(index), children: _jsx(Icon, { name: "search" }) })] }) }), _jsx("td", { children: _jsxs("div", { className: "line-designation", children: [_jsx("strong", { children: product ? product.name : "-" }), _jsx("span", { children: product ? `${product.code}${product.barcode ? ` / ${product.barcode}` : ""}  |  ${diagnostics?.packaging ?? product.unitLabel}  |  Stock depot: ${diagnostics?.availableStock ?? 0}` : "Aucun article selectionne" })] }) }), _jsx("td", { children: currentDocumentWarehouse?.code ?? "-" }), _jsx("td", { children: _jsx("input", { ref: (element) => {
                                                                                                                        documentQuantityRefs.current[index] = element;
                                                                                                                    }, className: "dense-qty-input", type: "number", value: line.quantity, disabled: documentEntryLocked, onFocus: () => setSelectedDocumentLineIndex(index), onChange: (event) => updateDocumentLine(index, "quantity", event.target.value), onKeyDown: (event) => {
                                                                                                                        if (event.key === "Enter") {
                                                                                                                            event.preventDefault();
                                                                                                                            commitDocumentLine(index);
                                                                                                                        }
                                                                                                                        if (event.key === "Tab" && !event.shiftKey && Number(line.quantity || 0) > 0) {
                                                                                                                            commitDocumentLine(index);
                                                                                                                        }
                                                                                                                    } }) }), _jsx("td", { children: _jsx("span", { className: diagnostics?.stockShortage ? "warning-text" : undefined, children: diagnostics?.availableStock ?? 0 }) }), _jsx("td", { children: _jsx("input", { className: "dense-qty-input", disabled: documentEntryLocked, type: "number", value: line.unitPrice, onFocus: () => setSelectedDocumentLineIndex(index), onChange: (event) => updateDocumentLine(index, "unitPrice", event.target.value), onKeyDown: (event) => {
                                                                                                                        if (event.key === "Enter") {
                                                                                                                            event.preventDefault();
                                                                                                                            focusDocumentQuantity(index);
                                                                                                                        }
                                                                                                                    } }) }), _jsx("td", { children: _jsx("input", { className: "dense-qty-input", disabled: documentEntryLocked, type: "number", value: line.discountAmount, onFocus: () => setSelectedDocumentLineIndex(index), onChange: (event) => updateDocumentLine(index, "discountAmount", event.target.value), onKeyDown: (event) => {
                                                                                                                        if (event.key === "Enter") {
                                                                                                                            event.preventDefault();
                                                                                                                            commitDocumentLine(index);
                                                                                                                        }
                                                                                                                    } }) }), _jsxs("td", { children: [Number(line.taxRate || 0).toFixed(2), "%"] }), _jsx("td", { children: money(unitTtc) }), _jsx("td", { children: money(lineTotal) }), _jsx("td", { children: documentForm.lines.length > 1 ? _jsx("button", { className: "button ghost compact-button", disabled: documentEntryLocked, type: "button", onClick: () => setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, lineIndex) => lineIndex !== index) }), children: "X" }) : null })] }, `doc-line-${index}`));
                                                                                                }) })] }) })] }), _jsxs("div", { className: "document-main-actions", children: [_jsxs("button", { className: "button secondary", disabled: documentEntryLocked, type: "button", onClick: () => void mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Document updated" : "Document draft saved"), children: [_jsx(Icon, { name: "save" }), "Enregistrer"] }), selectedDocumentId && selectedDocument?.status === "DRAFT" ? _jsxs("button", { className: "button primary", disabled: !canValidateSelectedDocument || documentValidationLoading || (documentRequiresAuthorization && !documentEditAuthorized), type: "button", onClick: () => void confirmDocumentValidation(), children: [_jsx(Icon, { name: "validate" }), documentValidationLoading ? "Verification..." : "Valider"] }) : null, selectedDocumentId && selectedDocument?.status === "DRAFT" ? _jsxs("button", { className: "button ghost", type: "button", onClick: () => void mutate(async () => { await api.cancelBusinessDocument(selectedDocumentId); }, "Document cancelled"), children: [_jsx(Icon, { name: "cancel" }), "Annuler"] }) : null, selectedDocumentId && selectedDocument?.type === "DELIVERY_NOTE" && selectedDocument.status === "VALIDATED" ? _jsxs("button", { className: "button secondary", type: "button", onClick: () => void mutate(async () => { const generated = await api.generateBusinessDocument(selectedDocumentId, "SALES_INVOICE"); loadDocumentIntoEditor(generated); }, "Facture generated"), children: [_jsx(Icon, { name: "invoice" }), "Generer Facture"] }) : null] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Commentaire" }), _jsx("textarea", { disabled: documentEntryLocked, value: documentForm.notes, onChange: (event) => setDocumentForm({ ...documentForm, notes: event.target.value }), rows: 3 })] }), documentLineDiagnostics.some((line) => line.stockShortage) ? _jsx("p", { className: "warning-text", children: "Stock insuffisant dans le depot selectionne. Validation bloquee tant que les quantites depassent le stock disponible." }) : null] }) }), _jsxs("section", { className: "content-grid document-bottom-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Detail TVA" }), _jsx("h3", { children: "Ventilation fiscale" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Taux TVA" }), _jsx("th", { children: "Mt HT" }), _jsx("th", { children: "Mt TVA" })] }) }), _jsx("tbody", { children: documentTaxBreakdown.map((row) => (_jsxs("tr", { children: [_jsxs("td", { children: [row.rate.toFixed(2), "%"] }), _jsx("td", { children: money(row.baseAmount) }), _jsx("td", { children: money(row.taxAmount) })] }, `tax-${row.rate}`))) })] }) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Totaux" }), _jsx("h3", { children: "Synthese document" }), _jsxs("div", { className: "totals-box", children: [_jsxs("div", { children: [_jsx("span", { children: "Tot Brut" }), _jsx("strong", { children: money(documentGrossAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot Remise" }), _jsx("strong", { children: money(documentDiscountAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot HT" }), _jsx("strong", { children: money(documentSubtotal) })] }), _jsxs("div", { children: [_jsx("span", { children: "Tot TVA" }), _jsx("strong", { children: money(documentTaxAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Fodec" }), _jsx("strong", { children: fiscalSettings?.fodecEnabled ? `${fiscalSettings.fodecRate}%` : "0.00" })] }), _jsxs("div", { children: [_jsx("span", { children: "Timbre" }), _jsx("strong", { children: fiscalSettings?.stampDutyEnabled ? money(Number(fiscalSettings.stampDutyAmount)) : money(0) })] }), _jsxs("div", { className: "totals-net", children: [_jsx("span", { children: "Net" }), _jsx("strong", { children: money(documentNetAmount) })] })] })] })] })] }) }))) : null, showDocumentLookup ? (_jsx("div", { className: "modal-overlay", children: _jsxs("div", { className: "modal-dialog lookup-dialog", children: [_jsxs("div", { className: "modal-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Documents" }), _jsx("h3", { children: "Recherche document" })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => setShowDocumentLookup(false), children: _jsx(Icon, { name: "close" }) })] }), _jsx("div", { className: "toolbar-search modal-search", children: _jsx("input", { value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Numero, type, client..." }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "No." }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Partie" }), _jsx("th", { children: "Status" }), _jsx("th", { children: "Total" }), _jsx("th", {})] }) }), _jsx("tbody", { children: filteredBusinessDocuments.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: item.documentNumber }), _jsx("td", { children: documentTypeOptions.find((option) => option.value === item.type)?.label ?? item.type }), _jsx("td", { children: item.clientName ?? item.supplierName ?? "-" }), _jsx("td", { children: item.status }), _jsx("td", { children: money(item.totalAmount) }), _jsx("td", { children: _jsx("button", { className: "button secondary compact-button", type: "button", onClick: () => { loadDocumentIntoEditor(item); setShowDocumentLookup(false); }, children: "Ouvrir" }) })] }, item.id))) })] }) })] }) })) : null, selectedDocument && showDocumentChain ? (_jsx("div", { className: "modal-overlay", children: _jsxs("div", { className: "modal-dialog", children: [_jsxs("div", { className: "modal-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Chaine documentaire" }), _jsx("h3", { children: selectedDocument.documentNumber })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => setShowDocumentChain(false), children: _jsx(Icon, { name: "close" }) })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Type lien" }), _jsx("th", { children: "Document source" }), _jsx("th", { children: "Document cible" }), _jsx("th", { children: "Date" })] }) }), _jsxs("tbody", { children: [linkedDocuments.map((link) => (_jsxs("tr", { children: [_jsx("td", { children: link.linkType }), _jsx("td", { children: link.sourceDocumentNumber }), _jsx("td", { children: link.targetDocumentNumber }), _jsx("td", { children: new Date(link.createdAt).toLocaleString("fr-TN") })] }, link.id))), linkedDocuments.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 4, children: "Aucun document lie." }) }) : null] })] }) })] }) })) : null, selectedDocument && showDocumentHistory ? (_jsx("div", { className: "modal-overlay", children: _jsxs("div", { className: "modal-dialog", children: [_jsxs("div", { className: "modal-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Historique" }), _jsx("h3", { children: selectedDocument.documentNumber })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => setShowDocumentHistory(false), children: _jsx(Icon, { name: "close" }) })] }), _jsxs("div", { className: "detail-grid", children: [_jsxs("div", { children: [_jsx("span", { children: "Type" }), _jsx("strong", { children: documentTypeOptions.find((option) => option.value === selectedDocument.type)?.label ?? selectedDocument.type })] }), _jsxs("div", { children: [_jsx("span", { children: "Status" }), _jsx("strong", { children: selectedDocument.status })] }), _jsxs("div", { children: [_jsx("span", { children: "Cree le" }), _jsx("strong", { children: new Date(selectedDocument.createdAt).toLocaleString("fr-TN") })] }), _jsxs("div", { children: [_jsx("span", { children: "Derniere maj" }), _jsx("strong", { children: new Date(selectedDocument.updatedAt).toLocaleString("fr-TN") })] }), _jsxs("div", { children: [_jsx("span", { children: "Cree par" }), _jsx("strong", { children: selectedDocument.createdByName ?? "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Valide par" }), _jsx("strong", { children: selectedDocument.validatedByName ?? "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Depot" }), _jsx("strong", { children: selectedDocument.warehouseName ?? "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Total" }), _jsx("strong", { children: money(selectedDocument.totalAmount) })] }), _jsxs("div", { children: [_jsx("span", { children: "Documents lies" }), _jsx("strong", { children: linkedDocuments.length })] })] })] }) })) : null, selectorModal ? (_jsx("div", { className: "modal-overlay", children: _jsxs("div", { className: "modal-dialog selector-dialog", children: [_jsxs("div", { className: "modal-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Selection" }), _jsx("h3", { children: selectorDialogTitle() })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: closeSelector, children: _jsx(Icon, { name: "close" }) })] }), _jsx("div", { className: "toolbar-search modal-search", children: _jsx("input", { ref: selectorSearchRef, value: selectorSearch, onChange: (event) => setSelectorSearch(event.target.value), onKeyDown: (event) => {
                                                                        if (event.key !== "Enter") {
                                                                            return;
                                                                        }
                                                                        event.preventDefault();
                                                                        submitSelectorFirstResult();
                                                                    }, placeholder: selectorPlaceholder() }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Code" }), _jsx("th", { children: "Designation" }), _jsx("th", { children: selectorColumnLabel() }), _jsx("th", {})] }) }), _jsxs("tbody", { children: [selectorModal === "client" || selectorModal === "sales-client" ? selectorClients.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.companyName }), _jsx("td", { children: item.city ?? "-" }), _jsx("td", { children: _jsx("button", { className: "button secondary compact-button", type: "button", onClick: () => {
                                                                                                    if (selectorModal === "sales-client") {
                                                                                                        applySalesClientSelection(item);
                                                                                                        return;
                                                                                                    }
                                                                                                    setDocumentForm({ ...documentForm, clientId: item.id });
                                                                                                    setDocumentClientCode(item.code);
                                                                                                    closeSelector();
                                                                                                }, children: "Choisir" }) })] }, item.id))) : null, selectorModal === "supplier" || selectorModal === "purchase-supplier" ? selectorSuppliers.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.companyName }), _jsx("td", { children: item.city ?? "-" }), _jsx("td", { children: _jsx("button", { className: "button secondary compact-button", type: "button", onClick: () => {
                                                                                                    if (selectorModal === "purchase-supplier") {
                                                                                                        applyPurchaseSupplierSelection(item);
                                                                                                        return;
                                                                                                    }
                                                                                                    setDocumentForm({ ...documentForm, supplierId: item.id });
                                                                                                    closeSelector();
                                                                                                }, children: "Choisir" }) })] }, item.id))) : null, selectorModal === "warehouse" || selectorModal === "purchase-warehouse" || selectorModal === "sales-warehouse" ? selectorWarehouses.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.name }), _jsx("td", { children: item.location ?? "-" }), _jsx("td", { children: _jsx("button", { className: "button secondary compact-button", type: "button", onClick: () => {
                                                                                                    if (selectorModal === "purchase-warehouse") {
                                                                                                        applyPurchaseWarehouseSelection(item);
                                                                                                        return;
                                                                                                    }
                                                                                                    if (selectorModal === "sales-warehouse") {
                                                                                                        applySalesWarehouseSelection(item);
                                                                                                        return;
                                                                                                    }
                                                                                                    setDocumentForm({ ...documentForm, warehouseId: item.id });
                                                                                                    closeSelector();
                                                                                                }, children: "Choisir" }) })] }, item.id))) : null, selectorModal === "product" || selectorModal === "purchase-product" || selectorModal === "sales-product" ? selectorProducts.map((item) => {
                                                                                    const selectorWarehouseId = resolveSelectorWarehouseId();
                                                                                    const stockInCurrentWarehouse = selectorWarehouseId ? (stockByWarehouseProduct.get(`${selectorWarehouseId}:${item.id}`)?.quantity ?? 0) : item.totalStock;
                                                                                    return (_jsxs("tr", { children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.name }), _jsxs("td", { children: [item.barcode ?? "-", " / ", stockInCurrentWarehouse] }), _jsx("td", { children: _jsx("button", { className: "button secondary compact-button", type: "button", onClick: () => {
                                                                                                        if (selectorModal === "purchase-product") {
                                                                                                            applyProductSelectionToPurchaseLine(item, purchaseSearchLineIndex ?? purchaseSelectedLineIndex);
                                                                                                            return;
                                                                                                        }
                                                                                                        if (selectorModal === "sales-product") {
                                                                                                            applyProductSelectionToSalesLine(item, salesSearchLineIndex ?? salesSelectedLineIndex);
                                                                                                            return;
                                                                                                        }
                                                                                                        applyProductSelectionToDocumentLine(item, documentSearchLineIndex ?? selectedDocumentLineIndex);
                                                                                                    }, children: "Choisir" }) })] }, item.id));
                                                                                }) : null] })] }) })] }) })) : null, active === "documents" && showPrintPreview ? (_jsx("div", { className: "modal-overlay print-preview-overlay", children: _jsxs("div", { className: "modal-dialog print-preview-dialog", children: [_jsxs("div", { className: "modal-header print-preview-actions", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Apercu impression" }), _jsx("h3", { children: previewDocumentNumber })] }), _jsxs("div", { className: "print-toolbar-controls", children: [_jsx("button", { className: "toolbar-icon", type: "button", onClick: () => void handleInternalPrint(), title: "Imprimer", children: _jsx(Icon, { name: "print" }) }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => void handleInternalExportPdf(), title: "Exporter PDF", children: _jsx(Icon, { name: "export" }) }), _jsxs("label", { className: "compact-inline-field", children: [_jsx("span", { children: "Page" }), _jsx("select", { value: String(activePrintPage?.pageNumber ?? 1), onChange: (event) => setPrintPageIndex(Number(event.target.value) - 1), children: printPreviewPages.map((page) => _jsx("option", { value: page.pageNumber, children: page.pageNumber }, page.pageNumber)) })] }), _jsxs("label", { className: "compact-inline-field", children: [_jsx("span", { children: "Copies" }), _jsx("input", { type: "number", min: "1", value: printCopies, onChange: (event) => setPrintCopies(event.target.value) })] }), _jsxs("label", { className: "compact-inline-field", children: [_jsx("span", { children: "Orientation" }), _jsxs("select", { value: printOrientation, onChange: (event) => setPrintOrientation(event.target.value), children: [_jsx("option", { value: "portrait", children: "Portrait" }), _jsx("option", { value: "landscape", children: "Paysage" })] })] }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Zoom -", onClick: () => setPrintZoom((current) => Math.max(0.7, Number((current - 0.1).toFixed(2)))), children: _jsx(Icon, { name: "zoom-out" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Zoom +", onClick: () => setPrintZoom((current) => Math.min(1.6, Number((current + 0.1).toFixed(2)))), children: _jsx(Icon, { name: "zoom-in" }) }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: closeInternalPreview, title: "Fermer", children: _jsx(Icon, { name: "close" }) })] })] }), _jsxs("div", { className: "print-preview-layout", children: [_jsx("aside", { className: "print-thumbnails", children: printPreviewPages.map((page, index) => (_jsx("button", { type: "button", className: index === printPageIndex ? "thumbnail-card active" : "thumbnail-card", onClick: () => setPrintPageIndex(index), children: _jsxs("div", { className: "thumbnail-sheet", children: [_jsx("strong", { children: previewDocumentNumber || "DOC" }), _jsx("span", { children: previewDocumentLabel }), _jsxs("span", { children: ["Page ", page.pageNumber] })] }) }, page.pageNumber))) }), _jsx("div", { className: "print-preview-canvas", children: _jsxs("div", { className: `print-sheet ${printOrientation}`, style: { transform: `scale(${printZoom})`, transformOrigin: "top center" }, children: [_jsxs("div", { className: "print-sheet-header", children: [_jsxs("div", { children: [_jsx("h2", { children: companyProfile?.companyName ?? "Societe" }), _jsxs("p", { children: [companyProfile?.addressLine1 ?? "", " ", companyProfile?.city ?? ""] }), _jsxs("p", { children: ["MF: ", companyProfile?.taxRegistration ?? "-"] })] }), _jsxs("div", { className: "right-align", children: [_jsx("h2", { children: previewDocumentLabel }), _jsx("p", { children: previewDocumentNumber }), _jsxs("p", { children: ["Date: ", previewIssueDate] })] })] }), _jsxs("div", { className: "print-sheet-parties", children: [_jsxs("div", { children: [_jsx("strong", { children: previewPartyRole }), _jsx("p", { children: previewPartyName }), _jsx("p", { children: previewPartyAddress }), _jsx("p", { children: previewPartyCity })] }), _jsxs("div", { children: [_jsx("strong", { children: "Depot" }), _jsx("p", { children: previewWarehouseName }), _jsxs("p", { children: ["Agent: ", currentAgentName] }), _jsxs("p", { children: ["MF: ", previewPartyTaxRegistration] })] })] }), renderPrintPreviewBody()] }) })] })] }) })) : null] })) : null, active !== "documents" && showPrintPreview ? (_jsx("div", { className: "modal-overlay print-preview-overlay", children: _jsxs("div", { className: "modal-dialog print-preview-dialog", children: [_jsxs("div", { className: "modal-header print-preview-actions", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Apercu impression" }), _jsx("h3", { children: previewDocumentNumber })] }), _jsxs("div", { className: "print-toolbar-controls", children: [_jsx("button", { className: "toolbar-icon", type: "button", onClick: () => void handleInternalPrint(), title: "Imprimer", children: _jsx(Icon, { name: "print" }) }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => void handleInternalExportPdf(), title: "Exporter PDF", children: _jsx(Icon, { name: "export" }) }), _jsxs("label", { className: "compact-inline-field", children: [_jsx("span", { children: "Page" }), _jsx("select", { value: String(activePrintPage?.pageNumber ?? 1), onChange: (event) => setPrintPageIndex(Number(event.target.value) - 1), children: printPreviewPages.map((page) => _jsx("option", { value: page.pageNumber, children: page.pageNumber }, page.pageNumber)) })] }), _jsxs("label", { className: "compact-inline-field", children: [_jsx("span", { children: "Copies" }), _jsx("input", { type: "number", min: "1", value: printCopies, onChange: (event) => setPrintCopies(event.target.value) })] }), _jsxs("label", { className: "compact-inline-field", children: [_jsx("span", { children: "Orientation" }), _jsxs("select", { value: printOrientation, onChange: (event) => setPrintOrientation(event.target.value), children: [_jsx("option", { value: "portrait", children: "Portrait" }), _jsx("option", { value: "landscape", children: "Paysage" })] })] }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Zoom -", onClick: () => setPrintZoom((current) => Math.max(0.7, Number((current - 0.1).toFixed(2)))), children: _jsx(Icon, { name: "zoom-out" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Zoom +", onClick: () => setPrintZoom((current) => Math.min(1.6, Number((current + 0.1).toFixed(2)))), children: _jsx(Icon, { name: "zoom-in" }) }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: closeInternalPreview, title: "Fermer", children: _jsx(Icon, { name: "close" }) })] })] }), _jsxs("div", { className: "print-preview-layout", children: [_jsx("aside", { className: "print-thumbnails", children: printPreviewPages.map((page, index) => (_jsx("button", { type: "button", className: index === printPageIndex ? "thumbnail-card active" : "thumbnail-card", onClick: () => setPrintPageIndex(index), children: _jsxs("div", { className: "thumbnail-sheet", children: [_jsx("strong", { children: previewDocumentNumber || "DOC" }), _jsx("span", { children: previewDocumentLabel }), _jsxs("span", { children: ["Page ", page.pageNumber] })] }) }, page.pageNumber))) }), _jsx("div", { className: "print-preview-canvas", children: _jsxs("div", { className: `print-sheet ${printOrientation}`, style: { transform: `scale(${printZoom})`, transformOrigin: "top center" }, children: [_jsxs("div", { className: "print-sheet-header", children: [_jsxs("div", { children: [_jsx("h2", { children: companyProfile?.companyName ?? "Societe" }), _jsxs("p", { children: [companyProfile?.addressLine1 ?? "", " ", companyProfile?.city ?? ""] }), _jsxs("p", { children: ["MF: ", companyProfile?.taxRegistration ?? "-"] })] }), _jsxs("div", { className: "right-align", children: [_jsx("h2", { children: previewDocumentLabel }), _jsx("p", { children: previewDocumentNumber }), _jsxs("p", { children: ["Date: ", previewIssueDate] })] })] }), _jsxs("div", { className: "print-sheet-parties", children: [_jsxs("div", { children: [_jsx("strong", { children: previewPartyRole }), _jsx("p", { children: previewPartyName }), _jsx("p", { children: previewPartyAddress }), _jsx("p", { children: previewPartyCity })] }), _jsxs("div", { children: [_jsx("strong", { children: "Depot" }), _jsx("p", { children: previewWarehouseName }), _jsxs("p", { children: ["Agent: ", currentAgentName] }), _jsxs("p", { children: ["MF: ", previewPartyTaxRegistration] })] })] }), renderPrintPreviewBody()] }) })] })] }) })) : null, active === "settings" ? (_jsx(_Fragment, { children: _jsxs("section", { className: "module-grid", children: [_jsxs("article", { className: "panel form-panel", children: [_jsx("p", { className: "eyebrow", children: "Societe" }), _jsx("h3", { children: "Profil entreprise" }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Raison sociale", value: companyProfileForm.companyName, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, companyName: value }) }), _jsx(Field, { label: "Nom commercial", value: companyProfileForm.tradeName, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, tradeName: value }) }), _jsx(Field, { label: "Adresse 1", value: companyProfileForm.addressLine1, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, addressLine1: value }) }), _jsx(Field, { label: "Adresse 2", value: companyProfileForm.addressLine2, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, addressLine2: value }) }), _jsx(Field, { label: "Ville", value: companyProfileForm.city, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, city: value }) }), _jsx(Field, { label: "Region", value: companyProfileForm.region, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, region: value }) }), _jsx(Field, { label: "Code postal", value: companyProfileForm.postalCode, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, postalCode: value }) }), _jsx(Field, { label: "Pays", value: companyProfileForm.country, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, country: value }) }), _jsx(Field, { label: "Telephone", value: companyProfileForm.phone, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, phone: value }) }), _jsx(Field, { label: "Email", value: companyProfileForm.email, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, email: value }) }), _jsx(Field, { label: "Site web", value: companyProfileForm.website, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, website: value }) }), _jsx(Field, { label: "Matricule fiscale", value: companyProfileForm.taxRegistration, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, taxRegistration: value }) }), _jsx(Field, { label: "RC / Registre", value: companyProfileForm.registerNumber, onChange: (value) => setCompanyProfileForm({ ...companyProfileForm, registerNumber: value }) }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Depot par defaut" }), _jsxs("select", { value: companyProfileForm.defaultWarehouseId, onChange: (event) => setCompanyProfileForm({ ...companyProfileForm, defaultWarehouseId: event.target.value }), children: [_jsx("option", { value: "", children: "Selectionner" }), warehouses.map((item) => _jsx("option", { value: item.id, children: item.name }, item.id))] })] })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => {
                                                                        await api.updateCompanyProfile({
                                                                            ...companyProfileForm,
                                                                            tradeName: companyProfileForm.tradeName || null,
                                                                            addressLine1: companyProfileForm.addressLine1 || null,
                                                                            addressLine2: companyProfileForm.addressLine2 || null,
                                                                            city: companyProfileForm.city || null,
                                                                            region: companyProfileForm.region || null,
                                                                            postalCode: companyProfileForm.postalCode || null,
                                                                            phone: companyProfileForm.phone || null,
                                                                            email: companyProfileForm.email || null,
                                                                            website: companyProfileForm.website || null,
                                                                            taxRegistration: companyProfileForm.taxRegistration || null,
                                                                            registerNumber: companyProfileForm.registerNumber || null,
                                                                            defaultWarehouseId: companyProfileForm.defaultWarehouseId || null,
                                                                        });
                                                                    }, "Company profile saved"), children: "Save Company Profile" }) })] }), _jsxs("article", { className: "panel form-panel", children: [_jsx("p", { className: "eyebrow", children: "Fiscalite" }), _jsx("h3", { children: "Parametres Tunisie" }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Devise", value: fiscalSettingsForm.currencyCode, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, currencyCode: value.toUpperCase() }) }), _jsx(Field, { label: "Locale", value: fiscalSettingsForm.localeCode, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, localeCode: value }) }), _jsx(Field, { label: "TVA normale %", type: "number", value: fiscalSettingsForm.defaultVatRate, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, defaultVatRate: value }) }), _jsx(Field, { label: "TVA reduite %", type: "number", value: fiscalSettingsForm.reducedVatRate, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, reducedVatRate: value }) }), _jsx(Field, { label: "TVA super reduite %", type: "number", value: fiscalSettingsForm.superReducedVatRate, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, superReducedVatRate: value }) }), _jsx(Field, { label: "Timbre fiscal", type: "number", value: fiscalSettingsForm.stampDutyAmount, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, stampDutyAmount: value }) }), _jsx(Field, { label: "FODEC %", type: "number", value: fiscalSettingsForm.fodecRate, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, fodecRate: value }) }), _jsx(Field, { label: "Validite devis (jours)", type: "number", value: fiscalSettingsForm.quotationValidityDays, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, quotationValidityDays: value }) }), _jsx(Field, { label: "Delai paiement (jours)", type: "number", value: fiscalSettingsForm.paymentTermsDays, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, paymentTermsDays: value }) }), _jsx(Field, { label: "Prefixe facture", value: fiscalSettingsForm.invoicePrefix, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, invoicePrefix: value.toUpperCase() }) }), _jsx(Field, { label: "Prefixe BL", value: fiscalSettingsForm.deliveryPrefix, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, deliveryPrefix: value.toUpperCase() }) }), _jsx(Field, { label: "Prefixe FA", value: fiscalSettingsForm.supplierInvoicePrefix, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, supplierInvoicePrefix: value.toUpperCase() }) }), _jsx(Field, { label: "Prefixe devis", value: fiscalSettingsForm.quotationPrefix, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, quotationPrefix: value.toUpperCase() }) }), _jsx(Field, { label: "Prefixe commande FRS", value: fiscalSettingsForm.purchaseOrderPrefix, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, purchaseOrderPrefix: value.toUpperCase() }) }), _jsx(Field, { label: "Prefixe commande CLT", value: fiscalSettingsForm.clientOrderPrefix, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, clientOrderPrefix: value.toUpperCase() }) }), _jsx(ToggleField, { label: "Activer timbre", value: fiscalSettingsForm.stampDutyEnabled, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, stampDutyEnabled: value }) }), _jsx(ToggleField, { label: "Activer FODEC", value: fiscalSettingsForm.fodecEnabled, onChange: (value) => setFiscalSettingsForm({ ...fiscalSettingsForm, fodecEnabled: value }) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => {
                                                                        await api.updateFiscalSettings({
                                                                            currencyCode: fiscalSettingsForm.currencyCode,
                                                                            localeCode: fiscalSettingsForm.localeCode,
                                                                            defaultVatRate: Number(fiscalSettingsForm.defaultVatRate),
                                                                            reducedVatRate: Number(fiscalSettingsForm.reducedVatRate),
                                                                            superReducedVatRate: Number(fiscalSettingsForm.superReducedVatRate),
                                                                            fodecEnabled: fiscalSettingsForm.fodecEnabled,
                                                                            fodecRate: Number(fiscalSettingsForm.fodecRate),
                                                                            stampDutyEnabled: fiscalSettingsForm.stampDutyEnabled,
                                                                            stampDutyAmount: Number(fiscalSettingsForm.stampDutyAmount),
                                                                            quotationValidityDays: Number(fiscalSettingsForm.quotationValidityDays),
                                                                            paymentTermsDays: Number(fiscalSettingsForm.paymentTermsDays),
                                                                            invoicePrefix: fiscalSettingsForm.invoicePrefix,
                                                                            deliveryPrefix: fiscalSettingsForm.deliveryPrefix,
                                                                            supplierInvoicePrefix: fiscalSettingsForm.supplierInvoicePrefix,
                                                                            quotationPrefix: fiscalSettingsForm.quotationPrefix,
                                                                            purchaseOrderPrefix: fiscalSettingsForm.purchaseOrderPrefix,
                                                                            clientOrderPrefix: fiscalSettingsForm.clientOrderPrefix,
                                                                        });
                                                                    }, "Fiscal settings saved"), children: "Save Fiscal Settings" }) }), _jsx("p", { className: "panel-subtle", children: "These defaults are configurable because Tunisian fiscal handling can vary by regime, document type, and business sector." })] })] }) })) : null, active === "reports" && salesReport && purchaseReport && paymentReport && balanceReport ? (_jsxs(_Fragment, { children: [_jsxs("section", { className: "metrics-grid", children: [_jsxs("article", { className: "metric-card", children: [_jsx("span", { className: "trend up", children: "sales" }), _jsx("h3", { children: "Sales Report" }), _jsx("strong", { children: money(salesReport.totals.totalAmount) }), _jsxs("p", { children: [salesReport.totals.count, " invoices, ", money(salesReport.totals.balanceAmount), " unpaid"] })] }), _jsxs("article", { className: "metric-card", children: [_jsx("span", { className: "trend stable", children: "purchase" }), _jsx("h3", { children: "Purchase Report" }), _jsx("strong", { children: money(purchaseReport.totals.totalAmount) }), _jsxs("p", { children: [purchaseReport.totals.count, " invoices, ", money(purchaseReport.totals.balanceAmount), " open"] })] }), _jsxs("article", { className: "metric-card", children: [_jsx("span", { className: "trend up", children: "cash" }), _jsx("h3", { children: "Inbound Payments" }), _jsx("strong", { children: money(paymentReport.inboundAmount) }), _jsxs("p", { children: [paymentReport.count, " payments recorded in total"] })] }), _jsxs("article", { className: "metric-card", children: [_jsx("span", { className: "trend down", children: "balance" }), _jsx("h3", { children: "Receivables" }), _jsx("strong", { children: money(balanceReport.receivablesTotal) }), _jsxs("p", { children: [balanceReport.overdueReceivables, " overdue receivable invoices"] })] })] }), _jsxs("section", { className: "content-grid", children: [_jsxs("article", { className: "panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Exports" }), _jsx("h3", { children: "Download reports" })] }), _jsxs("div", { className: "workspace-actions", children: [_jsx("a", { className: "button secondary", href: api.salesReportExcel(), children: "Sales Excel" }), _jsx("a", { className: "button secondary", href: api.purchaseReportExcel(), children: "Purchase Excel" }), _jsx("a", { className: "button secondary", href: api.paymentReportExcel(), children: "Payment Excel" })] })] }), _jsx("p", { className: "panel-subtle", children: "Use these exports for accounting follow-up, debt review, and period-end analysis." })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Balances" }), _jsx("h3", { children: "Clients and suppliers" }), _jsxs("ul", { className: "stack-list", children: [balanceReport.clients.slice(0, 4).map((item) => _jsxs("li", { children: [_jsxs("div", { children: [_jsx("strong", { children: item.name }), _jsx("span", { children: item.code })] }), _jsxs("div", { className: "right-align", children: [_jsx("strong", { children: money(item.balance) }), _jsx("span", { children: item.paymentTerms ?? "-" })] })] }, `client-${item.id}`)), balanceReport.suppliers.slice(0, 4).map((item) => _jsxs("li", { children: [_jsxs("div", { children: [_jsx("strong", { children: item.name }), _jsx("span", { children: item.code })] }), _jsxs("div", { className: "right-align", children: [_jsx("strong", { children: money(item.balance) }), _jsx("span", { children: item.paymentTerms ?? "-" })] })] }, `supplier-${item.id}`))] })] })] }), _jsxs("section", { className: "content-grid", children: [_jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Sales" }), _jsx("h3", { children: "Latest invoices" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Invoice" }), _jsx("th", { children: "Client" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Balance" })] }) }), _jsx("tbody", { children: salesReport.invoices.slice(0, 6).map((item) => _jsxs("tr", { children: [_jsx("td", { children: item.invoiceNumber }), _jsx("td", { children: item.clientName }), _jsx("td", { children: money(item.totalAmount) }), _jsx("td", { children: money(item.balanceDue) })] }, item.id)) })] }) })] }), _jsxs("article", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Purchases" }), _jsx("h3", { children: "Latest supplier invoices" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Invoice" }), _jsx("th", { children: "Supplier" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Balance" })] }) }), _jsx("tbody", { children: purchaseReport.invoices.slice(0, 6).map((item) => _jsxs("tr", { children: [_jsx("td", { children: item.invoiceNumber }), _jsx("td", { children: item.supplierName }), _jsx("td", { children: money(item.totalAmount) }), _jsx("td", { children: money(item.balanceDue) })] }, item.id)) })] }) })] })] })] })) : null, active === "categories" ? (_jsxs("section", { className: "module-grid", children: [_jsxs("article", { className: "panel form-panel", children: [_jsx("p", { className: "eyebrow", children: "Category Form" }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Code", value: categoryForm.code, onChange: (value) => setCategoryForm({ ...categoryForm, code: value }) }), _jsx(Field, { label: "Name", value: categoryForm.name, onChange: (value) => setCategoryForm({ ...categoryForm, name: value }) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => { editingCategoryId ? await api.updateCategory(editingCategoryId, categoryForm) : await api.createCategory(categoryForm); setCategoryForm(emptyCategory); setEditingCategoryId(null); }, "Category saved"), children: "Save Category" }) })] }), _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Categories" }), _jsx("h3", { children: "Item structure" })] }), _jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Code" }), _jsx("th", { children: "Name" }), _jsx("th", { children: "Products" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: filteredCategories.map((item) => _jsxs("tr", { children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.name }), _jsx("td", { children: item.productCount }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { type: "button", onClick: () => { setEditingCategoryId(item.id); setCategoryForm({ code: item.code, name: item.name, description: item.description ?? "", isActive: item.isActive }); }, children: "Edit" }), _jsx("button", { type: "button", onClick: () => void mutate(() => api.deleteCategory(item.id), "Category deleted"), children: "Delete" })] })] }, item.id)) })] }) })] })] })) : null, active === "warehouses" ? (_jsxs("section", { className: "module-grid", children: [_jsxs("article", { className: "panel form-panel", children: [_jsx("p", { className: "eyebrow", children: "Warehouse Form" }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Code", value: warehouseForm.code, onChange: (value) => setWarehouseForm({ ...warehouseForm, code: value }) }), _jsx(Field, { label: "Name", value: warehouseForm.name, onChange: (value) => setWarehouseForm({ ...warehouseForm, name: value }) }), _jsx(Field, { label: "Location", value: warehouseForm.location, onChange: (value) => setWarehouseForm({ ...warehouseForm, location: value }) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => { editingWarehouseId ? await api.updateWarehouse(editingWarehouseId, warehouseForm) : await api.createWarehouse(warehouseForm); setWarehouseForm(emptyWarehouse); setEditingWarehouseId(null); }, "Warehouse saved"), children: "Save Warehouse" }) })] }), _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Warehouses" }), _jsx("h3", { children: "Storage locations" })] }), _jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Code" }), _jsx("th", { children: "Name" }), _jsx("th", { children: "Location" }), _jsx("th", { children: "Items" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: filteredWarehouses.map((item) => _jsxs("tr", { children: [_jsx("td", { children: item.code }), _jsx("td", { children: item.name }), _jsx("td", { children: item.location ?? "-" }), _jsx("td", { children: item.itemCount }), _jsxs("td", { className: "row-actions", children: [_jsx("button", { type: "button", onClick: () => { setEditingWarehouseId(item.id); setWarehouseForm({ code: item.code, name: item.name, location: item.location ?? "", notes: item.notes ?? "", isActive: item.isActive }); }, children: "Edit" }), _jsx("button", { type: "button", onClick: () => void mutate(() => api.deleteWarehouse(item.id), "Warehouse deleted"), children: "Delete" })] })] }, item.id)) })] }) })] })] })) : null, active === "products" && !isStandaloneFeatureWindow ? (_jsxs("section", { className: "section-overview", children: [_jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "section-toolbar", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Articles" }), _jsx("h3", { children: "Liste des articles" })] }), _jsxs("div", { className: "workspace-actions", children: [_jsxs("button", { className: "button secondary compact-button", type: "button", onClick: () => openProductEditor(), children: [_jsx(Icon, { name: "new" }), "Nouveau"] }), _jsxs("button", { className: "button secondary compact-button", type: "button", onClick: () => { setProductImportOpen(true); setProductImportRows([]); setProductImportResult(null); }, children: [_jsx(Icon, { name: "import" }), "Import CSV"] }), _jsxs("a", { className: "button secondary compact-button", href: api.exportProductsCsv(), children: [_jsx(Icon, { name: "export" }), "Export CSV"] }), _jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Recherche code, designation, code-barres" })] })] }), _jsxs("div", { className: "products-summary-strip", children: [_jsxs("div", { children: [_jsx("span", { children: "Articles actifs" }), _jsx("strong", { children: filteredProducts.filter((item) => item.isActive).length })] }), _jsxs("div", { children: [_jsx("span", { children: "Articles affiches" }), _jsx("strong", { children: filteredProducts.length })] }), _jsxs("div", { children: [_jsx("span", { children: "Stock total" }), _jsx("strong", { children: filteredProducts.reduce((sum, item) => sum + item.totalStock, 0) })] }), _jsxs("div", { children: [_jsx("span", { children: "TVA dominante" }), _jsx("strong", { children: filteredProducts[0] ? `${filteredProducts[0].taxRate}%` : "-" })] })] }), _jsx("div", { className: "table-wrap article-table-wrap", children: _jsxs("table", { className: "article-registry-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Code Article" }), _jsx("th", { children: "Designation" }), _jsx("th", { children: "Categorie" }), _jsx("th", { children: "Code-barres" }), _jsx("th", { children: "Unite" }), _jsx("th", { children: "Cond." }), _jsx("th", { children: "Stock" }), _jsx("th", { children: "Prix Achat" }), _jsx("th", { children: "Prix Vente" }), _jsx("th", { children: "TVA" }), _jsx("th", { children: "Etat" }), _jsx("th", { children: "Actions" })] }) }), _jsxs("tbody", { children: [filteredProducts.map((item) => (_jsxs("tr", { className: productContextMenu?.productId === item.id ? "table-row-active" : "", onDoubleClick: () => openProductEditor(item), onContextMenu: (event) => openProductContextMenu(item, event), children: [_jsx("td", { children: item.code }), _jsx("td", { children: _jsxs("div", { className: "article-designation-cell", children: [_jsx("strong", { children: item.name }), _jsx("span", { children: item.description || item.categoryName })] }) }), _jsx("td", { children: item.categoryName }), _jsx("td", { children: item.barcode ?? "-" }), _jsx("td", { children: item.unitLabel }), _jsx("td", { children: item.packagingFormat ?? "-" }), _jsx("td", { children: item.totalStock }), _jsx("td", { children: money(item.purchasePrice) }), _jsx("td", { children: money(item.wholesalePrice) }), _jsxs("td", { children: [item.taxRate, "%"] }), _jsx("td", { children: _jsx("span", { className: item.isActive ? "status-chip validated" : "status-chip cancelled", children: item.isActive ? "ACTIF" : "INACTIF" }) }), _jsx("td", { className: "registry-actions-cell", children: _jsxs("div", { className: "registry-actions", children: [_jsx("button", { className: "icon-action-button", type: "button", title: "Ouvrir fiche article", onClick: () => openProductDetails(item), children: _jsx(Icon, { name: "open" }) }), _jsx("button", { className: "icon-action-button", type: "button", title: "Modifier", onClick: () => openProductEditor(item), children: _jsx(Icon, { name: "edit" }) }), _jsx("button", { className: "icon-action-button", type: "button", title: "Actions article", onClick: (event) => openProductContextMenu(item, event), children: _jsx(Icon, { name: "search" }) })] }) })] }, item.id))), filteredProducts.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 12, children: "Aucun article pour cette recherche." }) }) : null] })] }) })] }), productImportOpen ? (_jsx("div", { className: "modal-overlay", children: _jsxs("div", { className: "modal-dialog lookup-dialog", children: [_jsxs("div", { className: "modal-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Import CSV" }), _jsx("h3", { children: "Produits" })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => setProductImportOpen(false), children: _jsx(Icon, { name: "close" }) })] }), _jsxs("div", { className: "workspace-actions", children: [_jsxs("label", { className: "button secondary compact-button", children: [_jsx(Icon, { name: "import" }), "Choisir fichier CSV", _jsx("input", { type: "file", accept: ".csv,text/csv", hidden: true, onChange: (event) => {
                                                                                    const file = event.target.files?.[0];
                                                                                    if (!file) {
                                                                                        return;
                                                                                    }
                                                                                    void file.text().then((raw) => {
                                                                                        setProductImportRows(parseCsvRows(raw));
                                                                                        setProductImportResult(null);
                                                                                    });
                                                                                } })] }), _jsxs("button", { className: "button secondary compact-button", type: "button", onClick: () => {
                                                                            const sample = "code,barcode,designation,category_code,category_name,purchase_price,sale_price,retail_price,tax_rate,reorder_point,unit,packaging\nART001,6190000000012,Stylo Bleu,PAP,Papeterie,0.500,0.800,1.000,19,10,pcs,boite";
                                                                            const blob = new Blob([sample], { type: "text/csv;charset=utf-8" });
                                                                            const url = URL.createObjectURL(blob);
                                                                            const link = document.createElement("a");
                                                                            link.href = url;
                                                                            link.download = "products-template.csv";
                                                                            link.click();
                                                                            URL.revokeObjectURL(url);
                                                                        }, children: [_jsx(Icon, { name: "save" }), "Template CSV"] }), _jsxs("button", { className: "button primary compact-button", type: "button", disabled: productImportRows.length === 0 || productImportRows.some((row) => row.errors.length > 0), onClick: () => void mutate(async () => {
                                                                            const result = await api.importProducts({
                                                                                rows: productImportRows.map((row) => ({
                                                                                    code: row.code,
                                                                                    barcode: row.barcode || null,
                                                                                    name: row.name,
                                                                                    categoryCode: row.categoryCode,
                                                                                    categoryName: row.categoryName,
                                                                                    purchasePrice: Number(row.purchasePrice || 0),
                                                                                    wholesalePrice: Number(row.wholesalePrice || 0),
                                                                                    retailPrice: row.retailPrice ? Number(row.retailPrice) : null,
                                                                                    taxRate: Number(row.taxRate || 0),
                                                                                    reorderPoint: Number(row.reorderPoint || 0),
                                                                                    unitLabel: row.unitLabel || "pcs",
                                                                                    packagingFormat: row.packagingFormat || null,
                                                                                })),
                                                                            });
                                                                            setProductImportResult(result);
                                                                        }, "Product import completed"), children: [_jsx(Icon, { name: "import" }), "Importer"] })] }), productImportResult ? _jsxs("p", { className: "panel-subtle", children: [productImportResult.imported, " lignes traitees, ", productImportResult.created, " crees, ", productImportResult.updated, " mises a jour."] }) : null, _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Code" }), _jsx("th", { children: "Barcode" }), _jsx("th", { children: "Designation" }), _jsx("th", { children: "Categorie" }), _jsx("th", { children: "Achat" }), _jsx("th", { children: "Vente" }), _jsx("th", { children: "TVA" }), _jsx("th", { children: "Erreurs" })] }) }), _jsx("tbody", { children: productImportRows.map((row, index) => (_jsxs("tr", { children: [_jsx("td", { children: row.code }), _jsx("td", { children: row.barcode || "-" }), _jsx("td", { children: row.name }), _jsx("td", { children: row.categoryName }), _jsx("td", { children: row.purchasePrice }), _jsx("td", { children: row.wholesalePrice }), _jsx("td", { children: row.taxRate }), _jsx("td", { children: row.errors.join(", ") || "-" })] }, `import-row-${index}`))) })] }) })] }) })) : null, productContextMenu && selectedProductForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: productContextMenu.x, top: productContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductEditor(), children: [_jsx(Icon, { name: "new" }), _jsx("span", { children: "Nouveau article" }), _jsx("strong", { children: "F1" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductEditor(selectedProductForContext), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Modifier article" }), _jsx("strong", { children: "F2" })] }), _jsxs("button", { type: "button", className: "context-menu-item danger", onClick: () => void mutate(() => api.deleteProduct(selectedProductForContext.id), "Article supprime"), children: [_jsx(Icon, { name: "delete" }), _jsx("span", { children: "Supprimer article" }), _jsx("strong", { children: "Suppr" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductMovementHistory(selectedProductForContext.id), children: [_jsx(Icon, { name: "history" }), _jsx("span", { children: "Historique mouvements" }), _jsx("strong", { children: "Alt+H" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductStockDialog(selectedProductForContext.id, "ADJUSTMENT_IN"), children: [_jsx(Icon, { name: "add-line" }), _jsx("span", { children: "Entree en stock" }), _jsx("strong", { children: "Alt+E" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductStockDialog(selectedProductForContext.id, "ADJUSTMENT_OUT"), children: [_jsx(Icon, { name: "remove-line" }), _jsx("span", { children: "Sortie du stock" }), _jsx("strong", { children: "Alt+S" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductDetails(selectedProductForContext), children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "Voir fiche article" }), _jsx("strong", { children: "Alt+V" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductFamilyDialog(selectedProductForContext.id), children: [_jsx(Icon, { name: "package" }), _jsx("span", { children: "Affecter familles" }), _jsx("strong", { children: "Alt+A" })] })] })) : null, productHistoryProductId && selectedProductForHistory ? (_jsx("div", { className: "modal-overlay", children: _jsxs("div", { className: "modal-dialog lookup-dialog", children: [_jsxs("div", { className: "modal-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Historique article" }), _jsxs("h3", { children: [selectedProductForHistory.code, " - ", selectedProductForHistory.name] })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => setProductHistoryProductId(null), children: _jsx(Icon, { name: "close" }) })] }), _jsxs("div", { className: "article-history-summary", children: [_jsxs("div", { children: [_jsx("span", { children: "Stock total" }), _jsx("strong", { children: selectedProductForHistory.totalStock })] }), _jsxs("div", { children: [_jsx("span", { children: "Prix Achat" }), _jsx("strong", { children: money(selectedProductForHistory.purchasePrice) })] }), _jsxs("div", { children: [_jsx("span", { children: "Prix Vente" }), _jsx("strong", { children: money(selectedProductForHistory.wholesalePrice) })] }), _jsxs("div", { children: [_jsx("span", { children: "TVA" }), _jsxs("strong", { children: [selectedProductForHistory.taxRate, "%"] })] })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Date" }), _jsx("th", { children: "Depot" }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Qte" }), _jsx("th", { children: "Avant" }), _jsx("th", { children: "Apres" }), _jsx("th", { children: "Utilisateur" })] }) }), _jsxs("tbody", { children: [selectedProductMovementRows.map((item) => (_jsxs("tr", { children: [_jsx("td", { children: new Date(item.createdAt).toLocaleString("fr-TN") }), _jsx("td", { children: item.warehouseName }), _jsx("td", { children: item.type }), _jsx("td", { children: item.quantity }), _jsx("td", { children: item.previousQuantity }), _jsx("td", { children: item.newQuantity }), _jsx("td", { children: item.createdBy ?? "-" })] }, item.id))), selectedProductMovementRows.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 7, children: "Aucun mouvement pour cet article." }) }) : null] })] }) })] }) })) : null, productStockAction ? (_jsx("div", { className: "modal-overlay", children: _jsxs("div", { className: "modal-dialog product-stock-dialog", children: [_jsxs("div", { className: "modal-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Stock rapide" }), _jsx("h3", { children: productStockAction.mode === "ADJUSTMENT_IN" ? "Entree en stock" : "Sortie du stock" })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => setProductStockAction(null), children: _jsx(Icon, { name: "close" }) })] }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Article", value: `${products.find((item) => item.id === adjustmentForm.productId)?.code ?? ""} ${products.find((item) => item.id === adjustmentForm.productId)?.name ?? ""}`.trim(), onChange: () => undefined }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Depot" }), _jsxs("select", { value: adjustmentForm.warehouseId, onChange: (event) => setAdjustmentForm({ ...adjustmentForm, warehouseId: event.target.value }), children: [_jsx("option", { value: "", children: "Choisir depot" }), warehouses.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.name] }, item.id))] })] }), _jsx(Field, { label: "Quantite", type: "number", value: adjustmentForm.quantityDelta, onChange: (value) => setAdjustmentForm({ ...adjustmentForm, quantityDelta: value }) }), _jsx(Field, { label: "Note", value: adjustmentForm.notes, onChange: (value) => setAdjustmentForm({ ...adjustmentForm, notes: value }) })] }), _jsxs("div", { className: "form-actions", children: [_jsx("button", { className: "button secondary", type: "button", onClick: () => setProductStockAction(null), children: "Fermer" }), _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => {
                                                                            await api.adjustStock({ ...adjustmentForm, quantityDelta: Number(adjustmentForm.quantityDelta) });
                                                                            setProductStockAction(null);
                                                                            setAdjustmentForm(emptyAdjustment);
                                                                        }, productStockAction.mode === "ADJUSTMENT_IN" ? "Entree en stock enregistree" : "Sortie du stock enregistree"), children: "Valider" })] })] }) })) : null, productFamilyProductId && selectedProductForFamily ? (_jsx("div", { className: "modal-overlay", children: _jsxs("div", { className: "modal-dialog product-stock-dialog", children: [_jsxs("div", { className: "modal-header", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Famille article" }), _jsxs("h3", { children: [selectedProductForFamily.code, " - ", selectedProductForFamily.name] })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => setProductFamilyProductId(null), children: _jsx(Icon, { name: "close" }) })] }), _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Article", value: selectedProductForFamily.name, onChange: () => undefined }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Categorie / Famille" }), _jsxs("select", { value: productForm.categoryId || selectedProductForFamily.categoryId, onChange: (event) => setProductForm({ ...mapProductToForm(selectedProductForFamily), categoryId: event.target.value }), children: [_jsx("option", { value: "", children: "Choisir famille" }), categories.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.name] }, item.id))] })] })] }), _jsxs("div", { className: "form-actions", children: [_jsx("button", { className: "button secondary", type: "button", onClick: () => setProductFamilyProductId(null), children: "Fermer" }), _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => {
                                                                            const categoryId = productForm.categoryId || selectedProductForFamily.categoryId;
                                                                            await api.updateProduct(selectedProductForFamily.id, {
                                                                                ...mapProductToForm(selectedProductForFamily),
                                                                                categoryId,
                                                                                purchasePrice: Number(selectedProductForFamily.purchasePrice),
                                                                                wholesalePrice: Number(selectedProductForFamily.wholesalePrice),
                                                                                retailPrice: Number(selectedProductForFamily.retailPrice ?? 0),
                                                                                reorderPoint: Number(selectedProductForFamily.reorderPoint),
                                                                                taxRate: Number(selectedProductForFamily.taxRate),
                                                                            });
                                                                            setProductFamilyProductId(null);
                                                                            setProductForm(emptyProduct);
                                                                        }, "Famille article mise a jour"), children: "Affecter" })] })] }) })) : null] })) : null, clientContextMenu && selectedClientForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: clientContextMenu.x, top: clientContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: openNewClientEditor, children: [_jsx(Icon, { name: "new" }), _jsx("span", { children: "Nouveau client" }), _jsx("strong", { children: "F1" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openClientDetails(selectedClientForContext.id), children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "Voir fiche client" }), _jsx("strong", { children: "Enter" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openEditClientEditor(selectedClientForContext), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Modifier client" }), _jsx("strong", { children: "F2" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openClientDetails(selectedClientForContext.id), children: [_jsx(Icon, { name: "history" }), _jsx("span", { children: "Compte / historique" }), _jsx("strong", { children: "Alt+H" })] }), _jsxs("button", { type: "button", className: "context-menu-item danger", onClick: () => void mutate(() => api.deleteClient(selectedClientForContext.id), "Client deleted"), children: [_jsx(Icon, { name: "delete" }), _jsx("span", { children: "Supprimer client" }), _jsx("strong", { children: "Suppr" })] })] })) : null, supplierContextMenu && selectedSupplierForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: supplierContextMenu.x, top: supplierContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openSupplierEditor(), children: [_jsx(Icon, { name: "new" }), _jsx("span", { children: "Nouveau fournisseur" }), _jsx("strong", { children: "F1" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openSupplierEditor(selectedSupplierForContext), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Modifier fournisseur" }), _jsx("strong", { children: "F2" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openSupplierDetails(selectedSupplierForContext), children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "Voir fiche fournisseur" }), _jsx("strong", { children: "Alt+V" })] }), _jsxs("button", { type: "button", className: "context-menu-item danger", onClick: () => void mutate(() => api.deleteSupplier(selectedSupplierForContext.id), "Supplier deleted"), children: [_jsx(Icon, { name: "delete" }), _jsx("span", { children: "Supprimer fournisseur" }), _jsx("strong", { children: "Suppr" })] })] })) : null, documentContextMenu && selectedDocumentForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: documentContextMenu.x, top: documentContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openNewDocumentEditor("DELIVERY_NOTE"), children: [_jsx(Icon, { name: "new" }), _jsx("span", { children: "Nouveau BL" }), _jsx("strong", { children: "F1" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => void openBusinessDocument(selectedDocumentForContext.id, { separateWindow: true, mode: "view" }), children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "Ouvrir BL" }), _jsx("strong", { children: "Enter" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => void openBusinessDocument(selectedDocumentForContext.id, { separateWindow: true, mode: "edit" }), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Modifier BL" }), _jsx("strong", { children: "F2" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => void openBusinessDocument(selectedDocumentForContext.id, { preview: true, separateWindow: true, mode: "view" }), children: [_jsx(Icon, { name: "print" }), _jsx("span", { children: "Apercu impression" }), _jsx("strong", { children: "Ctrl+P" })] }), _jsxs("button", { type: "button", className: "context-menu-item", disabled: selectedDocumentForContext.status !== "VALIDATED", onClick: () => selectedDocumentForContext.status === "VALIDATED" ? void mutate(async () => { const generated = await api.generateBusinessDocument(selectedDocumentForContext.id, "SALES_INVOICE"); await openBusinessDocument(generated.id, { separateWindow: true, mode: "edit" }); }, "Facture generated") : undefined, children: [_jsx(Icon, { name: "invoice" }), _jsx("span", { children: "Generer facture" }), _jsx("strong", { children: "Alt+F" })] }), _jsxs("button", { type: "button", className: "context-menu-item danger", disabled: selectedDocumentForContext.status !== "DRAFT", onClick: () => selectedDocumentForContext.status === "DRAFT" ? void mutate(async () => { await api.cancelBusinessDocument(selectedDocumentForContext.id); }, "Bon de livraison annule") : undefined, children: [_jsx(Icon, { name: "cancel" }), _jsx("span", { children: "Annuler BL" }), _jsx("strong", { children: "Esc" })] })] })) : null, purchaseContextMenu && selectedPurchaseForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: purchaseContextMenu.x, top: purchaseContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openStandaloneSectionWindow("purchases"), children: [_jsx(Icon, { name: "new" }), _jsx("span", { children: "Nouvel achat" }), _jsx("strong", { children: "F1" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openPurchaseInvoiceOperation(selectedPurchaseForContext.id, { mode: "view", separateWindow: true }), children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "Voir facture achat" }), _jsx("strong", { children: "Entrer" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openPurchaseInvoiceOperation(selectedPurchaseForContext.id, { mode: "edit", separateWindow: true }), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Modifier facture achat" }), _jsx("strong", { children: "F2" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => setPurchaseForm({
                                                        supplierId: selectedPurchaseForContext.supplierId,
                                                        warehouseId: selectedPurchaseForContext.warehouseId,
                                                        issueDate: currentDateValue(),
                                                        dueDate: selectedPurchaseForContext.dueDate ? selectedPurchaseForContext.dueDate.slice(0, 10) : "",
                                                        status: "DRAFT",
                                                        notes: selectedPurchaseForContext.notes ?? "",
                                                        items: selectedPurchaseForContext.items.map((line) => ({
                                                            entryCode: line.productCode,
                                                            productId: line.productId,
                                                            quantity: String(line.quantity),
                                                            unitPrice: String(line.unitPrice),
                                                            discountAmount: String(line.discountAmount),
                                                            taxRate: String(line.taxRate),
                                                        })),
                                                    }), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Reprendre dans saisie" }), _jsx("strong", { children: "Alt+R" })] }), _jsxs("button", { type: "button", className: "context-menu-item", disabled: selectedPurchaseForContext.status !== "DRAFT", onClick: () => selectedPurchaseForContext.status === "DRAFT" ? void mutate(async () => { await api.validatePurchaseInvoice(selectedPurchaseForContext.id); }, "Facture achat validee") : undefined, children: [_jsx(Icon, { name: "validate" }), _jsx("span", { children: "Valider facture" }), _jsx("strong", { children: "Alt+V" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => void openPurchaseInvoiceInternalPdf(selectedPurchaseForContext.id), children: [_jsx(Icon, { name: "print" }), _jsx("span", { children: "Voir facture PDF" }), _jsx("strong", { children: "Ctrl+P" })] })] })) : null, salesContextMenu && selectedSalesForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: salesContextMenu.x, top: salesContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openStandaloneSectionWindow("sales"), children: [_jsx(Icon, { name: "new" }), _jsx("span", { children: "Nouvelle facture" }), _jsx("strong", { children: "F1" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openSalesInvoiceOperation(selectedSalesForContext.id, { mode: "view", separateWindow: true }), children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "Voir facture vente" }), _jsx("strong", { children: "Entrer" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openSalesInvoiceOperation(selectedSalesForContext.id, { mode: "edit", separateWindow: true }), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Modifier facture vente" }), _jsx("strong", { children: "F2" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => setSalesForm({
                                                        clientId: selectedSalesForContext.clientId,
                                                        warehouseId: selectedSalesForContext.warehouseId,
                                                        issueDate: currentDateValue(),
                                                        dueDate: selectedSalesForContext.dueDate ? selectedSalesForContext.dueDate.slice(0, 10) : "",
                                                        status: "DRAFT",
                                                        deliveryStatus: selectedSalesForContext.deliveryStatus,
                                                        notes: selectedSalesForContext.notes ?? "",
                                                        items: selectedSalesForContext.items.map((line) => ({
                                                            entryCode: line.productCode,
                                                            productId: line.productId,
                                                            quantity: String(line.quantity),
                                                            unitPrice: String(line.unitPrice),
                                                            discountAmount: String(line.discountAmount),
                                                            taxRate: String(line.taxRate),
                                                        })),
                                                    }), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Reprendre dans saisie" }), _jsx("strong", { children: "Alt+R" })] }), _jsxs("button", { type: "button", className: "context-menu-item", disabled: selectedSalesForContext.status !== "DRAFT", onClick: () => selectedSalesForContext.status === "DRAFT" ? void mutate(async () => { await api.validateSalesInvoice(selectedSalesForContext.id); }, "Facture vente validee") : undefined, children: [_jsx(Icon, { name: "validate" }), _jsx("span", { children: "Valider facture" }), _jsx("strong", { children: "Alt+V" })] }), _jsxs("button", { type: "button", className: "context-menu-item", disabled: selectedSalesForContext.status !== "POSTED", onClick: () => selectedSalesForContext.status === "POSTED" ? void mutate(async () => { await generateCreditNoteFromSalesInvoice(selectedSalesForContext.id); }, "Facture d'avoir generee") : undefined, children: [_jsx(Icon, { name: "invoice" }), _jsx("span", { children: "Generer avoir" }), _jsx("strong", { children: "Alt+A" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openInternalPreview({ kind: "sales-invoice", id: selectedSalesForContext.id }), children: [_jsx(Icon, { name: "print" }), _jsx("span", { children: "Voir facture PDF" }), _jsx("strong", { children: "Ctrl+P" })] })] })) : null, paymentContextMenu && selectedPaymentForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: paymentContextMenu.x, top: paymentContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: () => setPaymentForm(createPaymentForm()), children: [_jsx(Icon, { name: "new" }), _jsx("span", { children: "Nouveau reglement" }), _jsx("strong", { children: "F1" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openPaymentLinkedOperation(selectedPaymentForContext), children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "Ouvrir operation liee" }), _jsx("strong", { children: "Entrer" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => setPaymentForm({
                                                        ...createPaymentForm(),
                                                        direction: selectedPaymentForContext.direction,
                                                        clientId: selectedPaymentForContext.clientId ?? "",
                                                        supplierId: selectedPaymentForContext.supplierId ?? "",
                                                    }), children: [_jsx(Icon, { name: "edit" }), _jsx("span", { children: "Reprendre partenaire" }), _jsx("strong", { children: "Alt+R" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openPaymentOperation(selectedPaymentForContext.id), children: [_jsx(Icon, { name: "print" }), _jsx("span", { children: "Voir recu PDF" }), _jsx("strong", { children: "Ctrl+P" })] })] })) : null, stockContextMenu && selectedStockForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: stockContextMenu.x, top: stockContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductDetails(products.find((item) => item.id === selectedStockForContext.productId)), children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "Voir fiche article" }), _jsx("strong", { children: "Alt+V" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductMovementHistory(selectedStockForContext.productId), children: [_jsx(Icon, { name: "history" }), _jsx("span", { children: "Historique mouvements" }), _jsx("strong", { children: "Alt+H" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductStockDialog(selectedStockForContext.productId, "ADJUSTMENT_IN", selectedStockForContext.warehouseId), children: [_jsx(Icon, { name: "add-line" }), _jsx("span", { children: "Entree en stock" }), _jsx("strong", { children: "Alt+E" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => openProductStockDialog(selectedStockForContext.productId, "ADJUSTMENT_OUT", selectedStockForContext.warehouseId), children: [_jsx(Icon, { name: "remove-line" }), _jsx("span", { children: "Sortie du stock" }), _jsx("strong", { children: "Alt+S" })] })] })) : null, stockMovementContextMenu && selectedStockMovementForContext ? (_jsxs("div", { className: "context-menu-shell", style: { left: stockMovementContextMenu.x, top: stockMovementContextMenu.y }, children: [_jsxs("button", { type: "button", className: "context-menu-item", onClick: () => {
                                                        openInternalPreview({ kind: "stock-movement", id: selectedStockMovementForContext.id });
                                                        setStockMovementContextMenu(null);
                                                    }, children: [_jsx(Icon, { name: "print" }), _jsx("span", { children: "Print movement" })] }), _jsxs("button", { type: "button", className: "context-menu-item", onClick: () => {
                                                        openProductDetails(products.find((item) => item.id === selectedStockMovementForContext.productId));
                                                        setStockMovementContextMenu(null);
                                                    }, children: [_jsx(Icon, { name: "open" }), _jsx("span", { children: "View product card" })] })] })) : null, showClientEditor ? (_jsx("section", { className: "route-page-shell", children: _jsxs("div", { className: "route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel client-editor-window", style: getFloatingWindowStyle("client-editor"), onMouseDown: () => focusFloatingWindow("client-editor"), children: [_jsxs("div", { className: "modal-header floating-window-header", onMouseDown: (event) => beginFloatingWindowDrag("client-editor", event), children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Client" }), _jsx("h3", { children: editingClientId ? `Modif client ${clientForm.code}` : "Nv Client" })] }), _jsxs("div", { className: "workspace-actions", children: [_jsx("button", { className: "toolbar-icon", type: "button", title: "Nouveau client", onClick: openNewClientEditor, children: _jsx(Icon, { name: "new" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Fermer", onClick: closeClientEditor, children: _jsx(Icon, { name: "close" }) })] })] }), _jsxs("div", { className: "record-toolbar", children: [_jsx("button", { className: "toolbar-icon", type: "button", title: "Nouveau client", onClick: openNewClientEditor, children: _jsx(Icon, { name: "new" }) }), _jsx("button", { className: "toolbar-icon", type: "button", title: "Enregistrer client", onClick: () => void mutate(async () => {
                                                                    const payload = {
                                                                        ...clientForm,
                                                                        code: clientForm.code || null,
                                                                        creditLimit: Number(clientForm.creditLimit),
                                                                        currentBalance: Number(clientForm.currentBalance),
                                                                        paymentDueDays: Number(clientForm.paymentDueDays),
                                                                        deliveryDueDays: Number(clientForm.deliveryDueDays),
                                                                        extraDiscountRate: Number(clientForm.extraDiscountRate),
                                                                        openingBalance: Number(clientForm.openingBalance),
                                                                        withholdingRate: Number(clientForm.withholdingRate),
                                                                        exemptionValidUntil: clientForm.exemptionValidUntil || null,
                                                                    };
                                                                    editingClientId ? await api.updateClient(editingClientId, payload) : await api.createClient(payload);
                                                                    closeClientEditor();
                                                                }, "Client saved"), children: _jsx(Icon, { name: "save" }) }), _jsx("div", { className: "record-toolbar-title", children: "Fiche client tunisienne" })] }), _jsxs("div", { className: "record-summary-strip", children: [_jsxs("div", { children: [_jsx("span", { children: "Code" }), _jsx("strong", { children: clientForm.code || "Auto" })] }), _jsxs("div", { children: [_jsx("span", { children: "Etat" }), _jsx("strong", { children: clientForm.isBlocked ? "Bloque" : clientForm.isActive ? "Actif" : "Inactif" })] }), _jsxs("div", { children: [_jsx("span", { children: "Encours max" }), _jsx("strong", { children: money(Number(clientForm.creditLimit || 0)) })] }), _jsxs("div", { children: [_jsx("span", { children: "Solde actuel" }), _jsx("strong", { children: money(Number(clientForm.currentBalance || 0)) })] })] }), _jsxs("div", { className: "client-main-grid", children: [_jsx("div", { className: "client-primary-fields", children: _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Code client", value: clientForm.code, onChange: (value) => setClientForm({ ...clientForm, code: value }) }), _jsx(Field, { label: "Nom", value: clientForm.companyName, onChange: (value) => setClientForm({ ...clientForm, companyName: value }) }), _jsx(Field, { label: "Famille", value: clientForm.familyLabel, onChange: (value) => setClientForm({ ...clientForm, familyLabel: value }) }), _jsx(Field, { label: "Zone", value: clientForm.zoneLabel, onChange: (value) => setClientForm({ ...clientForm, zoneLabel: value }) }), _jsx(Field, { label: "Categorie Prix", value: clientForm.priceCategoryLabel, onChange: (value) => setClientForm({ ...clientForm, priceCategoryLabel: value }) }), _jsx(Field, { label: "Telephone", value: clientForm.phone, onChange: (value) => setClientForm({ ...clientForm, phone: value }) }), _jsx(Field, { label: "Fax", value: clientForm.fax, onChange: (value) => setClientForm({ ...clientForm, fax: value }) }), _jsx(Field, { label: "Email", value: clientForm.email, onChange: (value) => setClientForm({ ...clientForm, email: value }) }), _jsx(Field, { label: "Web", value: clientForm.website, onChange: (value) => setClientForm({ ...clientForm, website: value }) })] }) }), _jsxs("div", { className: "client-logo-block", children: [_jsx("div", { className: "client-logo-placeholder", children: clientForm.logoUrl ? "IMG" : "LOGO" }), _jsx(ToggleField, { label: "Actif", value: clientForm.isActive, onChange: (value) => setClientForm({ ...clientForm, isActive: value }) }), _jsxs("label", { className: "checkbox-field", children: [_jsx("input", { type: "checkbox", checked: clientForm.isBlocked, onChange: (event) => setClientForm({ ...clientForm, isBlocked: event.target.checked }) }), _jsx("span", { children: "Bloque" })] })] })] }), _jsx("div", { className: "tab-strip", children: [
                                                            ["details", "Details"],
                                                            ["contact", "Contact"],
                                                            ["remise", "Remise"],
                                                            ["champs", "Champs libres"],
                                                            ["fichiers", "Fichiers"],
                                                            ["historique", "Historique"],
                                                            ["comment", "Comment"],
                                                        ].map(([key, label]) => (_jsx("button", { type: "button", className: clientTab === key ? "tab-button active" : "tab-button", onClick: () => setClientTab(key), children: label }, key))) }), clientTab === "details" ? (_jsxs("div", { className: "client-tab-grid", children: [_jsxs("div", { className: "client-detail-box", children: [_jsx(Field, { label: "Echeance reglement", type: "number", value: clientForm.paymentDueDays, onChange: (value) => setClientForm({ ...clientForm, paymentDueDays: value }) }), _jsx(Field, { label: "Echeance livraison", type: "number", value: clientForm.deliveryDueDays, onChange: (value) => setClientForm({ ...clientForm, deliveryDueDays: value }) }), _jsx(Field, { label: "Remise supplementaire", type: "number", value: clientForm.extraDiscountRate, onChange: (value) => setClientForm({ ...clientForm, extraDiscountRate: value }) }), _jsx(Field, { label: "Solde initial", type: "number", value: clientForm.openingBalance, onChange: (value) => setClientForm({ ...clientForm, openingBalance: value }) }), _jsx(Field, { label: "Encours maximum", type: "number", value: clientForm.creditLimit, onChange: (value) => setClientForm({ ...clientForm, creditLimit: value }) }), _jsx(Field, { label: "Retenue", type: "number", value: clientForm.withholdingRate, onChange: (value) => setClientForm({ ...clientForm, withholdingRate: value }) }), _jsx(Field, { label: "Taxe", value: clientForm.taxLabel, onChange: (value) => setClientForm({ ...clientForm, taxLabel: value }) }), _jsx(Field, { label: "Matricule fiscale", value: clientForm.taxRegistration, onChange: (value) => setClientForm({ ...clientForm, taxRegistration: value }) }), _jsx(Field, { label: "Exoneration", value: clientForm.exemptionNumber, onChange: (value) => setClientForm({ ...clientForm, exemptionNumber: value }) }), _jsx(Field, { label: "Valable jusqu'au", type: "date", value: clientForm.exemptionValidUntil, onChange: (value) => setClientForm({ ...clientForm, exemptionValidUntil: value }) })] }), _jsxs("div", { className: "client-detail-box", children: [_jsxs("label", { className: "checkbox-field", children: [_jsx("input", { type: "checkbox", checked: clientForm.stampFiscalEnabled, onChange: (event) => setClientForm({ ...clientForm, stampFiscalEnabled: event.target.checked }) }), _jsx("span", { children: "Timbre fiscal" })] }), _jsxs("label", { className: "checkbox-field", children: [_jsx("input", { type: "checkbox", checked: clientForm.vatExempt, onChange: (event) => setClientForm({ ...clientForm, vatExempt: event.target.checked }) }), _jsx("span", { children: "Exonere de TVA" })] }), _jsxs("label", { className: "radio-field", children: [_jsx("input", { type: "radio", checked: clientForm.vatLiabilityStatus === "ASSUJETTI", onChange: () => setClientForm({ ...clientForm, vatLiabilityStatus: "ASSUJETTI" }) }), _jsx("span", { children: "Assujetti" })] }), _jsxs("label", { className: "radio-field", children: [_jsx("input", { type: "radio", checked: clientForm.vatLiabilityStatus === "NON_ASSUJETTI", onChange: () => setClientForm({ ...clientForm, vatLiabilityStatus: "NON_ASSUJETTI" }) }), _jsx("span", { children: "Non assujetti" })] }), _jsxs("label", { className: "radio-field", children: [_jsx("input", { type: "radio", checked: clientForm.vatLiabilityStatus === "EXONERE", onChange: () => setClientForm({ ...clientForm, vatLiabilityStatus: "EXONERE" }) }), _jsx("span", { children: "Exonere" })] }), _jsxs("label", { className: "checkbox-field", children: [_jsx("input", { type: "checkbox", checked: clientForm.allowTemporaryGlobalPrice, onChange: (event) => setClientForm({ ...clientForm, allowTemporaryGlobalPrice: event.target.checked }) }), _jsx("span", { children: "Passager global" })] }), _jsx(Field, { label: "Solde actuel", type: "number", value: clientForm.currentBalance, onChange: (value) => setClientForm({ ...clientForm, currentBalance: value }) }), _jsx(Field, { label: "Adresse principale", value: clientForm.address, onChange: (value) => setClientForm({ ...clientForm, address: value }) }), _jsx(Field, { label: "Ville", value: clientForm.city, onChange: (value) => setClientForm({ ...clientForm, city: value }) })] })] })) : null, clientTab === "contact" ? (_jsxs("div", { className: "client-tab-grid", children: [_jsxs("div", { className: "panel-subgrid", children: [_jsxs("div", { className: "panel-heading", children: [_jsx("div", { children: _jsx("h3", { children: "Adresses" }) }), _jsx("button", { className: "button secondary compact-button", type: "button", onClick: () => setClientForm({ ...clientForm, addresses: [...clientForm.addresses, createEmptyClientAddress()] }), children: "Ajouter" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Label" }), _jsx("th", { children: "Adresse" }), _jsx("th", { children: "Ville" }), _jsx("th", { children: "Pays" }), _jsx("th", {})] }) }), _jsx("tbody", { children: clientForm.addresses.map((address, index) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("input", { value: address.label, onChange: (event) => updateClientAddress(index, "label", event.target.value) }) }), _jsx("td", { children: _jsx("input", { value: address.addressLine1, onChange: (event) => updateClientAddress(index, "addressLine1", event.target.value) }) }), _jsx("td", { children: _jsx("input", { value: address.city, onChange: (event) => updateClientAddress(index, "city", event.target.value) }) }), _jsx("td", { children: _jsx("input", { value: address.country, onChange: (event) => updateClientAddress(index, "country", event.target.value) }) }), _jsx("td", { children: clientForm.addresses.length > 1 ? _jsx("button", { type: "button", onClick: () => setClientForm({ ...clientForm, addresses: clientForm.addresses.filter((_, itemIndex) => itemIndex !== index) }), children: "X" }) : null })] }, `address-${index}`))) })] }) })] }), _jsxs("div", { className: "panel-subgrid", children: [_jsxs("div", { className: "panel-heading", children: [_jsx("div", { children: _jsx("h3", { children: "Contacts" }) }), _jsx("button", { className: "button secondary compact-button", type: "button", onClick: () => setClientForm({ ...clientForm, contacts: [...clientForm.contacts, createEmptyClientContact()] }), children: "Ajouter" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Nom" }), _jsx("th", { children: "Fonction" }), _jsx("th", { children: "Telephone" }), _jsx("th", { children: "Email" }), _jsx("th", {})] }) }), _jsx("tbody", { children: clientForm.contacts.map((contact, index) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("input", { value: contact.fullName, onChange: (event) => updateClientContact(index, "fullName", event.target.value) }) }), _jsx("td", { children: _jsx("input", { value: contact.roleLabel, onChange: (event) => updateClientContact(index, "roleLabel", event.target.value) }) }), _jsx("td", { children: _jsx("input", { value: contact.phone, onChange: (event) => updateClientContact(index, "phone", event.target.value) }) }), _jsx("td", { children: _jsx("input", { value: contact.email, onChange: (event) => updateClientContact(index, "email", event.target.value) }) }), _jsx("td", { children: clientForm.contacts.length > 1 ? _jsx("button", { type: "button", onClick: () => setClientForm({ ...clientForm, contacts: clientForm.contacts.filter((_, itemIndex) => itemIndex !== index) }), children: "X" }) : null })] }, `contact-${index}`))) })] }) })] })] })) : null, clientTab === "remise" ? (_jsxs("div", { className: "client-tab-grid", children: [_jsx(Field, { label: "Categorie prix", value: clientForm.priceCategoryLabel, onChange: (value) => setClientForm({ ...clientForm, priceCategoryLabel: value }) }), _jsx(Field, { label: "Remise supplementaire", type: "number", value: clientForm.extraDiscountRate, onChange: (value) => setClientForm({ ...clientForm, extraDiscountRate: value }) })] })) : null, clientTab === "champs" ? (_jsxs("div", { className: "client-tab-grid", children: [_jsx(Field, { label: "Famille", value: clientForm.familyLabel, onChange: (value) => setClientForm({ ...clientForm, familyLabel: value }) }), _jsx(Field, { label: "Zone", value: clientForm.zoneLabel, onChange: (value) => setClientForm({ ...clientForm, zoneLabel: value }) })] })) : null, clientTab === "fichiers" ? _jsx("p", { className: "panel-subtle", children: "Zone reservee pour pieces jointes et documents client." }) : null, clientTab === "historique" ? _jsx("p", { className: "panel-subtle", children: "Historique commercial, factures, reglements et mouvements client a enrichir avec les prochains modules." }) : null, clientTab === "comment" ? _jsxs("label", { className: "field", children: [_jsx("span", { children: "Commentaire" }), _jsx("textarea", { rows: 4, value: clientForm.comment, onChange: (event) => setClientForm({ ...clientForm, comment: event.target.value }) })] }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { className: "button secondary", type: "button", onClick: closeClientEditor, children: "Fermer" }), _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => {
                                                                    const payload = {
                                                                        ...clientForm,
                                                                        code: clientForm.code || null,
                                                                        creditLimit: Number(clientForm.creditLimit),
                                                                        currentBalance: Number(clientForm.currentBalance),
                                                                        paymentDueDays: Number(clientForm.paymentDueDays),
                                                                        deliveryDueDays: Number(clientForm.deliveryDueDays),
                                                                        extraDiscountRate: Number(clientForm.extraDiscountRate),
                                                                        openingBalance: Number(clientForm.openingBalance),
                                                                        withholdingRate: Number(clientForm.withholdingRate),
                                                                        exemptionValidUntil: clientForm.exemptionValidUntil || null,
                                                                    };
                                                                    editingClientId ? await api.updateClient(editingClientId, payload) : await api.createClient(payload);
                                                                    closeClientEditor();
                                                                }, "Client saved"), children: "Enregistrer" })] })] }) })) : null, showClientDetails && currentClientWorkspace ? (_jsx("section", { className: "route-page-shell", children: _jsxs("div", { className: "route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel", style: getFloatingWindowStyle("client-details"), onMouseDown: () => focusFloatingWindow("client-details"), children: [_jsxs("div", { className: "modal-header floating-window-header", onMouseDown: (event) => beginFloatingWindowDrag("client-details", event), children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Client" }), _jsx("h3", { children: currentClientWorkspace.companyName })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: () => closeStandaloneOrNavigate({ section: "clients", view: "overview", entityId: null, documentType: null }), children: _jsx(Icon, { name: "close" }) })] }), _jsxs("div", { className: "client-account-panel", children: [_jsxs("div", { className: "client-account-summary", children: [_jsxs("div", { children: [_jsx("span", { children: "Code" }), _jsx("strong", { children: currentClientWorkspace.code })] }), _jsxs("div", { children: [_jsx("span", { children: "Solde" }), _jsx("strong", { children: money(currentClientWorkspace.currentBalance) })] }), _jsxs("div", { children: [_jsx("span", { children: "Encours Max" }), _jsx("strong", { children: money(currentClientWorkspace.creditLimit) })] }), _jsxs("div", { children: [_jsx("span", { children: "Etat" }), _jsx("strong", { children: currentClientWorkspace.isBlocked ? "Bloque" : "Actif" })] })] }), _jsxs("div", { className: "client-account-grid", children: [_jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsxs("thead", { children: [_jsx("tr", { children: _jsx("th", { colSpan: 4, children: "Factures client" }) }), _jsxs("tr", { children: [_jsx("th", { children: "Facture" }), _jsx("th", { children: "Date" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Reste" })] })] }), _jsxs("tbody", { children: [currentClientInvoices.slice(0, 6).map((invoice) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openSalesInvoiceOperation(invoice.id, { mode: "view", separateWindow: true }), children: invoice.invoiceNumber }) }), _jsx("td", { children: new Date(invoice.issueDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: money(invoice.totalAmount) }), _jsx("td", { children: money(invoice.balanceDue) })] }, invoice.id))), currentClientInvoices.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 4, children: "Aucune facture." }) }) : null] })] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsxs("thead", { children: [_jsx("tr", { children: _jsx("th", { colSpan: 4, children: "Reglements" }) }), _jsxs("tr", { children: [_jsx("th", { children: "No." }), _jsx("th", { children: "Date" }), _jsx("th", { children: "Mode" }), _jsx("th", { children: "Montant" })] })] }), _jsxs("tbody", { children: [currentClientPayments.slice(0, 6).map((payment) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPaymentOperation(payment.id), children: payment.paymentNumber }) }), _jsx("td", { children: new Date(payment.paymentDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: payment.paymentMethodName }), _jsx("td", { children: money(payment.amount) })] }, payment.id))), currentClientPayments.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 4, children: "Aucun reglement." }) }) : null] })] }) })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsxs("thead", { children: [_jsx("tr", { children: _jsx("th", { colSpan: 5, children: "Historique compte client" }) }), _jsxs("tr", { children: [_jsx("th", { children: "Date" }), _jsx("th", { children: "Libelle" }), _jsx("th", { children: "Debit" }), _jsx("th", { children: "Credit" }), _jsx("th", { children: "Document" })] })] }), _jsxs("tbody", { children: [currentClientLedgerEntries.slice(0, 8).map((entry) => (_jsxs("tr", { children: [_jsx("td", { children: new Date(entry.entryDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: entry.description }), _jsx("td", { children: money(entry.debitAmount) }), _jsx("td", { children: money(entry.creditAmount) }), _jsx("td", { children: entry.documentId || entry.paymentId ? (_jsx("button", { className: "inline-link-button", type: "button", onClick: () => openAccountLedgerOperation(entry), children: entry.documentNumber ?? entry.paymentNumber ?? "Ouvrir operation" })) : (entry.documentNumber ?? entry.paymentNumber ?? "-") })] }, entry.id))), currentClientLedgerEntries.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 5, children: "Aucune ecriture." }) }) : null] })] }) })] })] }) })) : null, showSupplierEditor ? (_jsx("section", { className: "route-page-shell", children: _jsxs("div", { className: `route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel supplier-editor-window ${isSupplierReadOnlyView ? "read-only-editor-window" : ""}`, style: getFloatingWindowStyle("supplier-editor"), onMouseDown: () => focusFloatingWindow("supplier-editor"), children: [_jsxs("div", { className: "modal-header floating-window-header", onMouseDown: (event) => beginFloatingWindowDrag("supplier-editor", event), children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Fournisseur" }), _jsx("h3", { children: isSupplierReadOnlyView ? `Fiche fournisseur ${supplierForm.code}` : editingSupplierId ? `Modif fournisseur ${supplierForm.code}` : "Nv Fournisseur" })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: closeSupplierEditor, children: _jsx(Icon, { name: "close" }) })] }), _jsxs("div", { className: "record-toolbar", children: [_jsx("button", { className: "toolbar-icon", type: "button", title: "Nouveau fournisseur", onClick: () => openSupplierEditor(), children: _jsx(Icon, { name: "new" }) }), isSupplierReadOnlyView ? (_jsx("button", { className: "toolbar-icon", type: "button", title: "Modifier fournisseur", onClick: () => {
                                                                    const supplier = suppliers.find((item) => item.id === editingSupplierId);
                                                                    if (supplier) {
                                                                        openSupplierEditor(supplier);
                                                                    }
                                                                }, children: _jsx(Icon, { name: "edit" }) })) : (_jsx("button", { className: "toolbar-icon", type: "button", title: "Enregistrer fournisseur", onClick: () => void mutate(async () => {
                                                                    const payload = { ...supplierForm, currentBalance: Number(supplierForm.currentBalance) };
                                                                    editingSupplierId ? await api.updateSupplier(editingSupplierId, payload) : await api.createSupplier(payload);
                                                                    closeSupplierEditor();
                                                                }, "Supplier saved"), children: _jsx(Icon, { name: "save" }) })), _jsx("div", { className: "record-toolbar-title", children: isSupplierReadOnlyView ? "Consultation fournisseur" : "Fiche fournisseur" })] }), _jsxs("div", { className: "record-summary-strip", children: [_jsxs("div", { children: [_jsx("span", { children: "Code" }), _jsx("strong", { children: supplierForm.code || "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Ville" }), _jsx("strong", { children: supplierForm.city || "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Conditions" }), _jsx("strong", { children: supplierForm.paymentTerms || "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Solde" }), _jsx("strong", { children: money(Number(supplierForm.currentBalance || 0)) })] })] }), isSupplierReadOnlyView ? _jsx("div", { className: "read-only-banner", children: "Mode consultation. Utilisez Modifier pour changer cette fiche." }) : null, _jsx("fieldset", { className: "editor-fieldset", disabled: isSupplierReadOnlyView, children: _jsxs("div", { className: "form-grid", children: [_jsx(Field, { label: "Code", value: supplierForm.code, onChange: (value) => setSupplierForm({ ...supplierForm, code: value }) }), _jsx(Field, { label: "Societe", value: supplierForm.companyName, onChange: (value) => setSupplierForm({ ...supplierForm, companyName: value }) }), _jsx(Field, { label: "Contact", value: supplierForm.contactPerson, onChange: (value) => setSupplierForm({ ...supplierForm, contactPerson: value }) }), _jsx(Field, { label: "Telephone", value: supplierForm.phone, onChange: (value) => setSupplierForm({ ...supplierForm, phone: value }) }), _jsx(Field, { label: "Ville", value: supplierForm.city, onChange: (value) => setSupplierForm({ ...supplierForm, city: value }) }), _jsx(Field, { label: "Conditions reglement", value: supplierForm.paymentTerms, onChange: (value) => setSupplierForm({ ...supplierForm, paymentTerms: value }) }), _jsx(Field, { label: "Solde actuel", type: "number", value: supplierForm.currentBalance, onChange: (value) => setSupplierForm({ ...supplierForm, currentBalance: value }) }), _jsx(Field, { label: "Adresse", value: supplierForm.address, onChange: (value) => setSupplierForm({ ...supplierForm, address: value }) }), _jsx(Field, { label: "Email", value: supplierForm.email, onChange: (value) => setSupplierForm({ ...supplierForm, email: value }) }), _jsx(Field, { label: "Matricule fiscale", value: supplierForm.taxRegistration, onChange: (value) => setSupplierForm({ ...supplierForm, taxRegistration: value }) }), _jsxs("label", { className: "field field-span-2", children: [_jsx("span", { children: "Notes" }), _jsx("textarea", { rows: 4, value: supplierForm.notes, onChange: (event) => setSupplierForm({ ...supplierForm, notes: event.target.value }) })] })] }) }), isSupplierReadOnlyView && currentSupplierWorkspace ? (_jsxs("div", { className: "client-account-panel supplier-account-panel", children: [_jsxs("div", { className: "client-account-summary", children: [_jsxs("div", { children: [_jsx("span", { children: "Code" }), _jsx("strong", { children: currentSupplierWorkspace.code })] }), _jsxs("div", { children: [_jsx("span", { children: "Solde" }), _jsx("strong", { children: money(currentSupplierWorkspace.currentBalance) })] }), _jsxs("div", { children: [_jsx("span", { children: "Conditions" }), _jsx("strong", { children: currentSupplierWorkspace.paymentTerms || "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Ville" }), _jsx("strong", { children: currentSupplierWorkspace.city || "Tunisie" })] })] }), _jsxs("div", { className: "client-account-grid", children: [_jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsxs("thead", { children: [_jsx("tr", { children: _jsx("th", { colSpan: 4, children: "Factures fournisseur" }) }), _jsxs("tr", { children: [_jsx("th", { children: "Facture" }), _jsx("th", { children: "Date" }), _jsx("th", { children: "Total" }), _jsx("th", { children: "Reste" })] })] }), _jsxs("tbody", { children: [currentSupplierInvoices.slice(0, 6).map((invoice) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPurchaseInvoiceOperation(invoice.id, { mode: "view", separateWindow: true }), children: invoice.invoiceNumber }) }), _jsx("td", { children: new Date(invoice.issueDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: money(invoice.totalAmount) }), _jsx("td", { children: money(invoice.balanceDue) })] }, invoice.id))), currentSupplierInvoices.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 4, children: "Aucune facture." }) }) : null] })] }) }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsxs("thead", { children: [_jsx("tr", { children: _jsx("th", { colSpan: 4, children: "Reglements" }) }), _jsxs("tr", { children: [_jsx("th", { children: "No." }), _jsx("th", { children: "Date" }), _jsx("th", { children: "Mode" }), _jsx("th", { children: "Montant" })] })] }), _jsxs("tbody", { children: [currentSupplierPayments.slice(0, 6).map((payment) => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("button", { className: "inline-link-button", type: "button", onClick: () => openPaymentOperation(payment.id), children: payment.paymentNumber }) }), _jsx("td", { children: new Date(payment.paymentDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: payment.paymentMethodName }), _jsx("td", { children: money(payment.amount) })] }, payment.id))), currentSupplierPayments.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 4, children: "Aucun reglement." }) }) : null] })] }) })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsxs("thead", { children: [_jsx("tr", { children: _jsx("th", { colSpan: 5, children: "Historique compte fournisseur" }) }), _jsxs("tr", { children: [_jsx("th", { children: "Date" }), _jsx("th", { children: "Libelle" }), _jsx("th", { children: "Debit" }), _jsx("th", { children: "Credit" }), _jsx("th", { children: "Document" })] })] }), _jsxs("tbody", { children: [currentSupplierLedgerEntries.slice(0, 8).map((entry) => (_jsxs("tr", { children: [_jsx("td", { children: new Date(entry.entryDate).toLocaleDateString("fr-TN") }), _jsx("td", { children: entry.description }), _jsx("td", { children: money(entry.debitAmount) }), _jsx("td", { children: money(entry.creditAmount) }), _jsx("td", { children: entry.documentId || entry.paymentId ? (_jsx("button", { className: "inline-link-button", type: "button", onClick: () => openAccountLedgerOperation(entry), children: entry.documentNumber ?? entry.paymentNumber ?? "Ouvrir operation" })) : (entry.documentNumber ?? entry.paymentNumber ?? "-") })] }, entry.id))), currentSupplierLedgerEntries.length === 0 ? _jsx("tr", { children: _jsx("td", { colSpan: 5, children: "Aucune ecriture." }) }) : null] })] }) })] })) : null] }) })) : null, showProductEditor ? (_jsx("section", { className: "route-page-shell", children: _jsxs("div", { className: `route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel product-editor-window ${isProductReadOnlyView ? "read-only-editor-window" : ""}`, style: getFloatingWindowStyle("product-editor"), onMouseDown: () => focusFloatingWindow("product-editor"), children: [_jsxs("div", { className: "modal-header floating-window-header", onMouseDown: (event) => beginFloatingWindowDrag("product-editor", event), children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Produit" }), _jsx("h3", { children: isProductReadOnlyView ? `Fiche article ${productForm.code || ""}` : editingProductId ? `Modif article ${productForm.code || ""}` : "Nv Article" })] }), _jsx("button", { className: "toolbar-icon", type: "button", onClick: closeProductEditor, children: _jsx(Icon, { name: "close" }) })] }), _jsxs("div", { className: "record-toolbar", children: [_jsx("button", { className: "toolbar-icon", type: "button", title: "Nouveau article", onClick: () => openProductEditor(), children: _jsx(Icon, { name: "new" }) }), isProductReadOnlyView ? (_jsx("button", { className: "toolbar-icon", type: "button", title: "Modifier article", onClick: () => {
                                                                    const product = products.find((item) => item.id === editingProductId);
                                                                    if (product) {
                                                                        openProductEditor(product);
                                                                    }
                                                                }, children: _jsx(Icon, { name: "edit" }) })) : (_jsx("button", { className: "toolbar-icon", type: "button", title: "Enregistrer article", onClick: () => void mutate(async () => {
                                                                    const payload = { ...productForm, purchasePrice: Number(productForm.purchasePrice), wholesalePrice: Number(productForm.wholesalePrice), retailPrice: Number(productForm.retailPrice), reorderPoint: Number(productForm.reorderPoint), taxRate: Number(productForm.taxRate) };
                                                                    editingProductId ? await api.updateProduct(editingProductId, payload) : await api.createProduct(payload);
                                                                    closeProductEditor();
                                                                }, "Product saved"), children: _jsx(Icon, { name: "save" }) })), _jsx("div", { className: "record-toolbar-title", children: isProductReadOnlyView ? "Consultation article" : "Fiche article" })] }), _jsxs("div", { className: "record-summary-strip", children: [_jsxs("div", { children: [_jsx("span", { children: "Code" }), _jsx("strong", { children: productForm.code || "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Code-barres" }), _jsx("strong", { children: productForm.barcode || "-" })] }), _jsxs("div", { children: [_jsx("span", { children: "Prix vente" }), _jsx("strong", { children: money(Number(productForm.wholesalePrice || 0)) })] }), _jsxs("div", { children: [_jsx("span", { children: "TVA" }), _jsxs("strong", { children: [Number(productForm.taxRate || 0), "%"] })] })] }), isProductReadOnlyView ? _jsx("div", { className: "read-only-banner", children: "Mode consultation. Utilisez Modifier pour changer cette fiche article." }) : null, _jsx("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: _jsxs("div", { className: "product-sheet-grid", children: [_jsx("div", { className: "product-sheet-main", children: _jsxs("div", { className: "product-identity-grid", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Code" }), _jsx("input", { value: productForm.code, onChange: (event) => setProductForm({ ...productForm, code: event.target.value }) })] }), _jsxs("label", { className: "field compact-field field-span-2", children: [_jsx("span", { children: "Designation" }), _jsx("input", { value: productForm.name, onChange: (event) => setProductForm({ ...productForm, name: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Nature" }), _jsxs("select", { value: "BIEN", onChange: () => undefined, children: [_jsx("option", { value: "BIEN", children: "Bien" }), _jsx("option", { value: "SERVICE", children: "Service" })] })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "G. Famille" }), _jsxs("select", { value: productForm.categoryId, onChange: (event) => setProductForm({ ...productForm, categoryId: event.target.value }), children: [_jsx("option", { value: "", children: "Choisir" }), categories.map((item) => _jsx("option", { value: item.id, children: item.name }, item.id))] })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Unite" }), _jsx("input", { value: productForm.unitLabel, onChange: (event) => setProductForm({ ...productForm, unitLabel: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Conditionnement" }), _jsx("input", { value: productForm.packagingFormat, onChange: (event) => setProductForm({ ...productForm, packagingFormat: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Code-barres" }), _jsx("input", { value: productForm.barcode, onChange: (event) => setProductForm({ ...productForm, barcode: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Stock depot" }), _jsx("input", { value: currentEditingProduct ? `${currentEditingProduct.totalStock}` : "0", readOnly: true })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Etat" }), _jsxs("select", { value: productForm.isActive ? "active" : "inactive", onChange: (event) => setProductForm({ ...productForm, isActive: event.target.value === "active" }), children: [_jsx("option", { value: "active", children: "Actif" }), _jsx("option", { value: "inactive", children: "Inactif" })] })] })] }) }), _jsxs("aside", { className: "product-sheet-side", children: [_jsxs("div", { className: "product-barcode-card", children: [_jsx("p", { children: "Code a barres" }), _jsx("strong", { children: productForm.barcode || "----------" })] }), _jsxs("div", { className: "product-image-card", children: [_jsx("div", { className: "product-image-placeholder", children: productForm.code ? productForm.code.slice(0, 6) : "ARTICLE" }), _jsxs("div", { className: "product-side-meta", children: [_jsx("span", { children: currentEditingProduct ? `Stock: ${currentEditingProduct.totalStock}` : "Nouveau produit" }), _jsx("span", { children: currentEditingProductCategoryName }), _jsxs("label", { className: "checkbox-field compact-checkbox", children: [_jsx("input", { type: "checkbox", checked: !productForm.isActive, onChange: (event) => setProductForm({ ...productForm, isActive: !event.target.checked }) }), _jsx("span", { children: "Bloque" })] })] })] })] })] }) }), _jsx("div", { className: "tab-strip product-tab-strip", children: [
                                                            ["tarifs", "Tarifs"],
                                                            ["complement", "Complement"],
                                                            ["notes", "Notes"],
                                                        ].map(([key, label]) => (_jsx("button", { type: "button", className: productTab === key ? "tab-button active" : "tab-button", onClick: () => setProductTab(key), children: label }, key))) }), productTab === "tarifs" ? (_jsxs("div", { className: "product-tarif-layout", children: [_jsx("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: _jsxs("div", { className: "product-tarif-grid", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Prix Achat HT" }), _jsx("input", { type: "number", value: productForm.purchasePrice, onChange: (event) => setProductForm({ ...productForm, purchasePrice: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Prix Vente HT" }), _jsx("input", { type: "number", value: productForm.wholesalePrice, onChange: (event) => setProductForm({ ...productForm, wholesalePrice: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Prix Retail" }), _jsx("input", { type: "number", value: productForm.retailPrice, onChange: (event) => setProductForm({ ...productForm, retailPrice: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "TVA Vente" }), _jsx("input", { type: "number", value: productForm.taxRate, onChange: (event) => setProductForm({ ...productForm, taxRate: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Seuil alerte" }), _jsx("input", { type: "number", value: productForm.reorderPoint, onChange: (event) => setProductForm({ ...productForm, reorderPoint: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Marge approx." }), _jsx("input", { readOnly: true, value: Number(productForm.wholesalePrice || 0) > 0 ? `${Math.max((((Number(productForm.wholesalePrice || 0) - Number(productForm.purchasePrice || 0)) / Math.max(Number(productForm.wholesalePrice || 1), 1)) * 100), 0).toFixed(2)} %` : "0 %" })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Prix Vente TTC" }), _jsx("input", { readOnly: true, value: money(Number(productForm.wholesalePrice || 0) * (1 + Number(productForm.taxRate || 0) / 100)) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Prix Retail TTC" }), _jsx("input", { readOnly: true, value: money(Number(productForm.retailPrice || 0) * (1 + Number(productForm.taxRate || 0) / 100)) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Etat article" }), _jsx("input", { readOnly: true, value: productForm.isActive ? "Actif" : "Inactif" })] })] }) }), _jsxs("div", { className: "product-pricing-card", children: [_jsx("h4", { children: "Lecture rapide" }), _jsxs("div", { children: [_jsx("span", { children: "Achat" }), _jsx("strong", { children: money(Number(productForm.purchasePrice || 0)) })] }), _jsxs("div", { children: [_jsx("span", { children: "Vente grossiste" }), _jsx("strong", { children: money(Number(productForm.wholesalePrice || 0)) })] }), _jsxs("div", { children: [_jsx("span", { children: "Vente detail" }), _jsx("strong", { children: money(Number(productForm.retailPrice || 0)) })] }), _jsxs("div", { children: [_jsx("span", { children: "TTC approx." }), _jsx("strong", { children: money(Number(productForm.wholesalePrice || 0) * (1 + Number(productForm.taxRate || 0) / 100)) })] })] })] })) : null, productTab === "complement" ? (_jsxs("div", { className: "product-complement-layout", children: [_jsx("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: _jsxs("div", { className: "compact-form-grid product-complement-grid", children: [_jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Unite" }), _jsx("input", { value: productForm.unitLabel, onChange: (event) => setProductForm({ ...productForm, unitLabel: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Conditionnement" }), _jsx("input", { value: productForm.packagingFormat, onChange: (event) => setProductForm({ ...productForm, packagingFormat: event.target.value }) })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Famille" }), _jsxs("select", { value: productForm.categoryId, onChange: (event) => setProductForm({ ...productForm, categoryId: event.target.value }), children: [_jsx("option", { value: "", children: "Choisir" }), categories.map((item) => _jsx("option", { value: item.id, children: item.name }, item.id))] })] }), _jsxs("label", { className: "field compact-field", children: [_jsx("span", { children: "Etat article" }), _jsxs("select", { value: productForm.isActive ? "active" : "inactive", onChange: (event) => setProductForm({ ...productForm, isActive: event.target.value === "active" }), children: [_jsx("option", { value: "active", children: "Actif" }), _jsx("option", { value: "inactive", children: "Inactif" })] })] })] }) }), _jsxs("div", { className: "product-complement-note", children: [_jsx("h4", { children: "Lecture article" }), _jsx("p", { children: "Cette fiche reste compacte pour une saisie rapide en grossiste: code, designation, famille, tarifs, TVA et conditionnement visibles sans trop de champs hauts." })] })] })) : null, productTab === "notes" ? (_jsx("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: _jsxs("label", { className: "field compact-field product-notes-panel", children: [_jsx("span", { children: "Description / aide" }), _jsx("textarea", { rows: 4, value: productForm.description, onChange: (event) => setProductForm({ ...productForm, description: event.target.value }) })] }) })) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { className: "button secondary", type: "button", onClick: closeProductEditor, children: "Fermer" }), isProductReadOnlyView ? (_jsx("button", { className: "button primary", type: "button", onClick: () => {
                                                                    const product = products.find((item) => item.id === editingProductId);
                                                                    if (product) {
                                                                        openProductEditor(product);
                                                                    }
                                                                }, children: "Modifier" })) : (_jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => {
                                                                    const payload = { ...productForm, purchasePrice: Number(productForm.purchasePrice), wholesalePrice: Number(productForm.wholesalePrice), retailPrice: Number(productForm.retailPrice), reorderPoint: Number(productForm.reorderPoint), taxRate: Number(productForm.taxRate) };
                                                                    editingProductId ? await api.updateProduct(editingProductId, payload) : await api.createProduct(payload);
                                                                    closeProductEditor();
                                                                }, "Product saved"), children: "Enregistrer" }))] })] }) })) : null, active === "stock" ? (_jsxs(_Fragment, { children: [_jsxs("section", { className: "module-grid stock-grid", children: [_jsxs("article", { className: "panel form-panel", children: [_jsx("p", { className: "eyebrow", children: "Stock Adjustment" }), _jsxs("div", { className: "form-grid", children: [_jsxs("label", { className: "field", children: [_jsx("span", { children: "Product" }), _jsxs("select", { value: adjustmentForm.productId, onChange: (event) => setAdjustmentForm({ ...adjustmentForm, productId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), products.map((item) => _jsxs("option", { value: item.id, children: [item.code, " - ", item.name] }, item.id))] })] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Warehouse" }), _jsxs("select", { value: adjustmentForm.warehouseId, onChange: (event) => setAdjustmentForm({ ...adjustmentForm, warehouseId: event.target.value }), children: [_jsx("option", { value: "", children: "Select" }), warehouses.map((item) => _jsx("option", { value: item.id, children: item.name }, item.id))] })] }), _jsxs("label", { className: "field", children: [_jsx("span", { children: "Type" }), _jsxs("select", { value: adjustmentForm.type, onChange: (event) => setAdjustmentForm({ ...adjustmentForm, type: event.target.value }), children: [_jsx("option", { value: "OPENING_BALANCE", children: "Opening Balance" }), _jsx("option", { value: "ADJUSTMENT_IN", children: "Adjustment In" }), _jsx("option", { value: "ADJUSTMENT_OUT", children: "Adjustment Out" }), _jsx("option", { value: "RETURN_IN", children: "Return In" }), _jsx("option", { value: "RETURN_OUT", children: "Return Out" })] })] }), _jsx(Field, { label: "Quantity Delta", type: "number", value: adjustmentForm.quantityDelta, onChange: (value) => setAdjustmentForm({ ...adjustmentForm, quantityDelta: value }) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "button primary", type: "button", onClick: () => void mutate(async () => { await api.adjustStock({ ...adjustmentForm, quantityDelta: Number(adjustmentForm.quantityDelta) }); setAdjustmentForm(emptyAdjustment); }, "Stock adjusted"), children: "Apply Adjustment" }) })] }), _jsxs("article", { className: "panel table-panel", children: [_jsxs("div", { className: "panel-heading", children: [_jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Stock Levels" }), _jsx("h3", { children: "Warehouse quantities" })] }), _jsx("input", { className: "server-input compact search-input", value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search" })] }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Product" }), _jsx("th", { children: "Warehouse" }), _jsx("th", { children: "Qty" }), _jsx("th", { children: "Reserved" }), _jsx("th", { children: "Reorder" })] }) }), _jsx("tbody", { children: filteredLevels.map((item) => _jsxs("tr", { className: stockContextMenu?.productId === item.productId && stockContextMenu?.warehouseId === item.warehouseId ? "table-row-active" : "", onContextMenu: (event) => openStockContextMenu(item, event), children: [_jsx("td", { children: item.productName }), _jsx("td", { children: item.warehouseName }), _jsx("td", { children: item.quantity }), _jsx("td", { children: item.reservedQuantity }), _jsx("td", { children: item.reorderPoint })] }, item.id)) })] }) })] })] }), _jsxs("section", { className: "panel", children: [_jsx("p", { className: "eyebrow", children: "Stock Movements" }), _jsx("h3", { children: "Movement history" }), _jsx("div", { className: "table-wrap", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Date" }), _jsx("th", { children: "Product" }), _jsx("th", { children: "Warehouse" }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Qty" }), _jsx("th", { children: "Before" }), _jsx("th", { children: "After" })] }) }), _jsx("tbody", { children: filteredMovements.map((item) => _jsxs("tr", { className: stockMovementContextMenu?.movementId === item.id ? "table-row-active" : "", onContextMenu: (event) => openStockMovementContextMenu(item, event), children: [_jsx("td", { children: new Date(item.createdAt).toLocaleString() }), _jsx("td", { children: item.productName }), _jsx("td", { children: item.warehouseName }), _jsx("td", { children: item.type }), _jsx("td", { children: item.quantity }), _jsx("td", { children: item.previousQuantity }), _jsx("td", { children: item.newQuantity })] }, item.id)) })] }) })] })] })) : null] })] }) })] })] }));
}
export default App;
