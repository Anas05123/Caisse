// @ts-nocheck

import { useEffect, useMemo, useRef, useState, Fragment, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";
import { createApi, defaultApiBaseUrl } from "./api";

const SESSION_KEY = "grossiste_session";
const SESSION_MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours: after this, login is required again

interface StoredSessionPayload {
  session: SessionState;
  expiresAt: number;
}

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
  { key: "dashboard", label: "Tableau de bord", icon: "dashboard" },
  { key: "accounting", label: "Comptabilite", icon: "accounting" },
  { key: "clients", label: "Clients", icon: "clients" },
  { key: "suppliers", label: "Fournisseurs", icon: "suppliers" },
  { key: "products", label: "Articles", icon: "products" },
  { key: "purchases", label: "Achats", icon: "purchases" },
  { key: "sales", label: "Ventes", icon: "sales" },
  { key: "payments", label: "Reglements", icon: "payments" },
  { key: "stock", label: "Stock", icon: "stock" },
  { key: "documents", label: "BL", icon: "documents" },
  { key: "reports", label: "Rapports", icon: "reports" },
  { key: "settings", label: "Parametres", icon: "settings-nav" },
  { key: "categories", label: "Categories", icon: "categories" },
  { key: "warehouses", label: "Depots", icon: "warehouses" },
  { key: "roles", label: "Roles", icon: "roles" },
  { key: "users", label: "Utilisateurs", icon: "users-nav" },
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

function mapPurchaseInvoiceToForm(invoice: PurchaseInvoiceRecord) {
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

function mapSalesInvoiceToForm(invoice: SalesInvoiceRecord) {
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
] as const;
const deliveryNoteTaxRates = [0, 10, 16, 22] as const;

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

function nextDeliveryTaxRate(currentRate: number) {
  const currentIndex = deliveryNoteTaxRates.findIndex((rate) => rate === currentRate);
  return deliveryNoteTaxRates[(currentIndex + 1 + deliveryNoteTaxRates.length) % deliveryNoteTaxRates.length];
}

function readLaunchParamsFromLocation(): LaunchParams {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("section");
  const documentId = params.get("documentId");
  const preview = params.get("preview") === "1";
  const mode = params.get("mode") === "edit" ? "edit" : "view";
  const newDocument = params.get("newDocument") === "1";
  const documentType = params.get("documentType") || "DELIVERY_NOTE";
  const standalone = params.get("standalone") === "1";
  const requestedView = params.get("view");
  const view: RouteView = requestedView === "new" || requestedView === "edit" || requestedView === "view" ? requestedView : "overview";
  const entityId = params.get("entityId");

  return {
    section: requested && navItems.some((item) => item.key === requested) ? requested as Section : "dashboard",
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

function buildDashboardHash(route: DashboardRoute) {
  const parts = ["dashboard", route.section];

  if (route.view !== "overview") {
    parts.push(route.view);
  }

  if (route.entityId) {
    parts.push(route.entityId);
  } else if (route.section === "documents" && route.view === "new" && route.documentType) {
    parts.push(route.documentType);
  }

  return `#/${parts.join("/")}`;
}

function readDashboardRouteFromHash(defaultSection: Section): DashboardRoute {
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
  const section = segments[1] && navItems.some((item) => item.key === segments[1]) ? segments[1] as Section : defaultSection;
  const rawView = segments[2];
  const view: RouteView = rawView === "new" || rawView === "edit" || rawView === "view" ? rawView : "overview";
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
const launcherTiles: Array<{ key: Section; title: string; subtitle: string }> = [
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

function configureMoneyFormat(localeCode?: string | null, currencyCode?: string | null) {
  activeLocaleCode = localeCode || "fr-TN";
  activeCurrencyCode = currencyCode || "TND";
}

function money(value: number) {
  return new Intl.NumberFormat(activeLocaleCode, { style: "currency", currency: activeCurrencyCode }).format(value);
}

function formatBusinessDate(value?: string | null) {
  if (!value) {
    return "--/--/----";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("fr-TN");
}

function documentTypeLabel(type: string) {
  return documentTypeOptions.find((option) => option.value === type)?.label ?? type;
}

function statusLabelFr(status: string): string {
  switch (status) {
    case "DRAFT":
      return "Brouillon";
    case "VALIDATED":
      return "Validee";
    case "CANCELLED":
      return "Annulee";
    case "PAID":
      return "Payee";
    case "PARTIALLY_PAID":
      return "Partielle";
    case "OPEN":
      return "En attente";
    case "SHIPPED":
      return "Expediee";
    case "CLOSED":
      return "Cloturee";
    default:
      return status;
  }
}

function dashboardMetricValue(metrics: Array<{ key: string; value: string }>, keys: string[], fallback: string | number = 0) {
  return metrics.find((metric) => keys.includes(metric.key))?.value ?? fallback;
}

const caisseQuickActions: Array<{ key: string; section: Section; title: string; icon: string }> = [
  { key: "new-article", section: "products", title: "Nouvel article", icon: "products" },
  { key: "new-client", section: "clients", title: "Nouveau client", icon: "clients" },
  { key: "new-supplier", section: "suppliers", title: "Nouveau fournisseur", icon: "suppliers" },
  { key: "new-bl", section: "documents", title: "Nouveau BL", icon: "documents" },
  { key: "stock-entry", section: "stock", title: "Entree de stock", icon: "package" },
  { key: "inventory", section: "stock", title: "Inventaire", icon: "stock" },
];

function Icon(props: { name: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (props.name) {
    case "new":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M12 5v14M5 12h14" /></svg>;
    case "save":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M5 4h11l3 3v13H5z" /><path {...common} d="M8 4v6h8V4M8 20v-6h8v6" /></svg>;
    case "delete":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 7h16M9 7V4h6v3M8 7l1 13h6l1-13" /></svg>;
    case "print":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M7 9V4h10v5M7 17H5V10h14v7h-2M7 14h10v6H7z" /></svg>;
    case "open":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M14 5h5v5" /><path {...common} d="M10 14 19 5" /><path {...common} d="M19 14v5H5V5h5" /></svg>;
    case "edit":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m4 20 4.5-1 9-9-3.5-3.5-9 9L4 20Z" /><path {...common} d="m13 7 3.5 3.5" /></svg>;
    case "export":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M12 14V4" /><path {...common} d="m8 8 4-4 4 4" /><path {...common} d="M5 19h14" /></svg>;
    case "search":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="11" cy="11" r="6" /><path {...common} d="m20 20-4.2-4.2" /></svg>;
    case "barcode":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M5 6v12M8 6v12M12 6v12M15 6v12M18 6v12" /><path {...common} d="M4 18h16" /></svg>;
    case "paperclip":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4.5a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14.5 6" /></svg>;
    case "message":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 5h16v11H9l-5 4z" /><path {...common} d="M8 9h8M8 12h5" /></svg>;
    case "import":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M12 4v10" /><path {...common} d="m8 10 4 4 4-4" /><path {...common} d="M5 19h14" /></svg>;
    case "prev":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m15 18-6-6 6-6" /></svg>;
    case "next":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m9 6 6 6-6 6" /></svg>;
    case "validate":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m5 12 4 4 10-10" /></svg>;
    case "unlock":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M8 11V8a4 4 0 1 1 8 0v3" /><rect {...common} x="6" y="11" width="12" height="9" rx="2" /><path {...common} d="M12 14v3" /></svg>;
    case "cancel":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M6 6l12 12M18 6 6 18" /></svg>;
    case "history":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M3 12a9 9 0 1 0 3-6.7" /><path {...common} d="M3 4v5h5M12 8v5l3 2" /></svg>;
    case "chain":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M10 13a4 4 0 0 1 0-6l2-2a4 4 0 1 1 6 6l-1 1" /><path {...common} d="M14 11a4 4 0 0 1 0 6l-2 2a4 4 0 1 1-6-6l1-1" /></svg>;
    case "invoice":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M6 3h9l3 3v15l-3-1-3 1-3-1-3 1z" /><path {...common} d="M9 10h6M9 14h6" /></svg>;
    case "add-line":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 7h8M4 12h8M4 17h8M18 10v8M14 14h8" /></svg>;
    case "remove-line":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 7h8M4 12h8M4 17h8M14 14h8" /></svg>;
    case "duplicate":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M9 9h10v10H9z" /><path {...common} d="M5 15H4V5h10v1" /></svg>;
    case "discount":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M19 5 5 19M7 7h.01M17 17h.01" /><circle {...common} cx="7" cy="7" r="2" /><circle {...common} cx="17" cy="17" r="2" /></svg>;
    case "tax":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 6h16M7 6v12M17 6v12M4 18h16M10 10h4M10 14h4" /></svg>;
    case "package":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m12 3 8 4-8 4-8-4 8-4ZM4 7v10l8 4 8-4V7" /><path {...common} d="M12 11v10" /></svg>;
    case "close":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M6 6l12 12M18 6 6 18" /></svg>;
    case "zoom-in":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="11" cy="11" r="6" /><path {...common} d="M11 8v6M8 11h6M20 20l-4.2-4.2" /></svg>;
    case "zoom-out":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="11" cy="11" r="6" /><path {...common} d="M8 11h6M20 20l-4.2-4.2" /></svg>;
    case "dashboard":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" /></svg>;
    case "accounting":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M6 4h12v16H6z" /><path {...common} d="M9 8h6M9 12h6M9 16h3" /><path {...common} d="M15 16h2" /></svg>;
    case "clients":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="8" r="3.5" /><path {...common} d="M5 19a7 7 0 0 1 14 0" /></svg>;
    case "suppliers":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 10h11v9H4zM15 13h3l2 2v4h-5zM7 10V7h5v3" /><circle {...common} cx="8" cy="19" r="1.5" /><circle {...common} cx="17" cy="19" r="1.5" /></svg>;
    case "products":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m12 3 8 4-8 4-8-4 8-4ZM4 7v10l8 4 8-4V7" /><path {...common} d="M12 11v10" /></svg>;
    case "purchases":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 6h16v12H4z" /><path {...common} d="M8 10h8M8 14h5" /><path {...common} d="M16 3v6" /><path {...common} d="M13 6h6" /></svg>;
    case "sales":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 6h16v12H4z" /><path {...common} d="M8 10h8M8 14h5" /><path {...common} d="M16 21v-6" /><path {...common} d="M13 18h6" /></svg>;
    case "payments":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M3 7h18v10H3z" /><path {...common} d="M7 12h10" /><path {...common} d="M12 9v6" /></svg>;
    case "stock":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M5 19V8l7-4 7 4v11" /><path {...common} d="M9 19v-6h6v6" /></svg>;
    case "documents":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M6 3h9l3 3v15H6z" /><path {...common} d="M9 10h6M9 14h6M9 18h4" /></svg>;
    case "reports":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M5 19V5" /><path {...common} d="M5 19h14" /><path {...common} d="M9 16v-4M13 16V8M17 16v-6" /></svg>;
    case "settings-nav":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="12" r="3" /><path {...common} d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 1 1-4 0v-.2a1 1 0 0 0-.6-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 1 1 0-4h.2a1 1 0 0 0 .9-.6 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2 1 1 0 0 0 .6-.9V4a2 2 0 1 1 4 0v.2a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1 1 1 0 0 0 .9.6H20a2 2 0 1 1 0 4h-.2a1 1 0 0 0-.4 1.8" /></svg>;
    case "categories":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 6h7v5H4zM13 6h7v5h-7zM4 13h7v5H4zM13 13h7v5h-7z" /></svg>;
    case "warehouses":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M3 10 12 4l9 6v10H3z" /><path {...common} d="M7 20v-6h10v6" /></svg>;
    case "roles":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M12 3 4 7v5c0 5 3.4 7.7 8 9 4.6-1.3 8-4 8-9V7l-8-4Z" /><path {...common} d="m9.5 12 1.7 1.7 3.3-3.4" /></svg>;
    case "users-nav":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="9" cy="8" r="3" /><path {...common} d="M3 19a6 6 0 0 1 12 0" /><path {...common} d="M17 8h4M19 6v4" /></svg>;
    case "notifications":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path {...common} d="M10 21h4" /></svg>;
    case "logout":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M10 17v2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-8a1 1 0 0 0-1 1v2" /><path {...common} d="M15 12H3" /><path {...common} d="m6 9-3 3 3 3" /></svg>;
    case "chevron-left":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m15 18-6-6 6-6" /></svg>;
    case "chevron-right":
      return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="m9 6 6 6-6 6" /></svg>;
    default:
      return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="12" r="8" /></svg>;
  }
}

function Field(props: { label: string; value: string; onChange: (value: string) => void; type?: string; disabled?: boolean; readOnly?: boolean }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <input
        type={props.type ?? "text"}
        value={props.value}
        disabled={props.disabled}
        readOnly={props.readOnly}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}

function ToggleField(props: { label: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <select
        value={props.value ? "active" : "inactive"}
        disabled={props.disabled}
        onChange={(event) => props.onChange(event.target.value === "active")}
      >
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>
    </label>
  );
}

function readStoredSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as StoredSessionPayload | SessionState;

    // Sessions stored before the expiry feature (plain { token, user } payload) are not trusted.
    if (!parsed || typeof parsed !== "object" || !("session" in parsed) || typeof parsed.expiresAt !== "number") {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }

    if (Date.now() >= parsed.expiresAt) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }

    return parsed.session;
  } catch {
    return null;
  }
}

function writeStoredSession(session: SessionState | null) {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }

  const payload: StoredSessionPayload = {
    session,
    expiresAt: Date.now() + SESSION_MAX_AGE_MS,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
}

function readIsLoginWindow(): boolean {
  return new URLSearchParams(window.location.search).get("window") === "login";
}

function ProductEditor(props: {
  product: ProductRecord | null;
  isProductReadOnlyView: boolean;
  categories: CategoryRecord[];
  suppliers: SupplierRecord[];
  warehouses: WarehouseRecord[];
  stockLevels: StockLevelRecord[];
  api: ReturnType<typeof createApi>;
  mutate: (work: () => Promise<void>, nextMessage: string) => Promise<void>;
  openProductEditor: (product?: ProductRecord) => void;
  closeProductEditor: () => void;
  floatingStyle: CSSProperties;
  onPanelMouseDown: () => void;
  onHeaderMouseDown: (event: ReactMouseEvent<HTMLElement>) => void;
  onError: (message: string) => void;
}) {
  const {
    product,
    isProductReadOnlyView,
    categories,
    suppliers,
    warehouses,
    stockLevels,
    api,
    mutate,
    openProductEditor,
    closeProductEditor,
    floatingStyle,
    onPanelMouseDown,
    onHeaderMouseDown,
    onError,
  } = props;
  const [productForm, setProductForm] = useState(() => (product ? mapProductToForm(product) : { ...emptyProduct }));
  const [productFormErrors, setProductFormErrors] = useState<Partial<Record<keyof typeof emptyProduct, string>>>({});
  const [productTab, setProductTab] = useState<"tarifs" | "complement" | "notes" | "fournisseurs" | "champs" | "fichiers" | "historique" | "commentaires">("tarifs");
  const [productRemiseAchatMode, setProductRemiseAchatMode] = useState<"prix_fixe" | "taux_plafond" | "grille" | "par_fournisseur">("prix_fixe");
  const [productRemiseVenteMode, setProductRemiseVenteMode] = useState<"prix_fixe" | "taux_plafond" | "grille" | "par_client">("prix_fixe");
  const editingProductId = product?.id ?? null;
  const currentEditingProduct = product;
  const currentEditingProductCategoryName = productForm.categoryId
    ? categories.find((item) => item.id === productForm.categoryId)?.name ?? "-"
    : "-";
  const currentProductStockLevels = currentEditingProduct
    ? stockLevels.filter((item) => item.productId === currentEditingProduct.id)
    : [];
  const currentProductReserved = currentProductStockLevels.reduce((sum, item) => sum + (item.reservedQuantity || 0), 0);
  const currentProductTotalStock = currentEditingProduct?.totalStock ?? 0;
  const currentProductAvailable = Math.max(0, currentProductTotalStock - currentProductReserved);
  const currentProductDefaultWarehouse = warehouses.length > 0 ? warehouses[0]?.name : "-";

  function validateProductForm() {
    const errors = {};
    const code = productForm.code.trim();
    const name = productForm.name.trim();
    if (!code) {
      errors.code = "Le code article est obligatoire.";
    } else if (code.length > 32) {
      errors.code = "Le code article ne peut pas depasser 32 caracteres.";
    }
    if (!name) {
      errors.name = "La designation est obligatoire.";
    } else if (name.length < 2) {
      errors.name = "La designation est trop courte.";
    }
    if (!productForm.categoryId) {
      errors.categoryId = "Veuillez choisir une categorie.";
    }
    const purchasePrice = Number(productForm.purchasePrice);
    const wholesalePrice = Number(productForm.wholesalePrice);
    const retailPrice = Number(productForm.retailPrice);
    const reorderPoint = Number(productForm.reorderPoint);
    const taxRate = Number(productForm.taxRate);
    if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
      errors.purchasePrice = "Le prix d'achat doit etre positif.";
    }
    if (!Number.isFinite(wholesalePrice) || wholesalePrice < 0) {
      errors.wholesalePrice = "Le prix de vente doit etre positif.";
    }
    if (!Number.isFinite(retailPrice) || retailPrice < 0) {
      errors.retailPrice = "Le prix detail doit etre positif.";
    }
    if (!Number.isFinite(reorderPoint) || reorderPoint < 0) {
      errors.reorderPoint = "Le stock minimum doit etre positif.";
    }
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      errors.taxRate = "La TVA doit etre comprise entre 0 et 100.";
    }
    if (Number.isFinite(wholesalePrice) && Number.isFinite(purchasePrice) && wholesalePrice > 0 && purchasePrice > wholesalePrice) {
      errors.wholesalePrice = "Le prix de vente est inferieur au prix d'achat.";
    }
    return errors;
  }

  async function saveProductForm() {
    const fieldErrors = validateProductForm();
    setProductFormErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      onError("Veuillez corriger les champs surlignes avant d'enregistrer.");
      return;
    }
    const payload = {
      ...productForm,
      code: productForm.code.trim(),
      name: productForm.name.trim(),
      barcode: productForm.barcode.trim() || null,
      description: productForm.description.trim() || null,
      packagingFormat: productForm.packagingFormat.trim() || null,
      purchasePrice: Number(productForm.purchasePrice),
      wholesalePrice: Number(productForm.wholesalePrice),
      retailPrice: Number(productForm.retailPrice),
      reorderPoint: Number(productForm.reorderPoint),
      taxRate: Number(productForm.taxRate)
    };
    editingProductId ? await api.updateProduct(editingProductId, payload) : await api.createProduct(payload);
    closeProductEditor();
  }

  const summaryCardsJsx = useMemo(() => (<div className="product-summary-cards"><div className="product-summary-card"><span className="product-summary-icon"><Icon name="products" /></span><span>Code</span><strong>{productForm.code || "\u2014"}</strong></div><div className="product-summary-card"><span className="product-summary-icon"><Icon name="barcode" /></span><span>Code-barres</span><strong>{productForm.barcode || "\u2014"}</strong></div><div className="product-summary-card"><span className="product-summary-icon"><Icon name="payments" /></span><span>Prix Vente</span><strong>{money(Number(productForm.wholesalePrice || 0) * (1 + Number(productForm.taxRate || 0) / 100))}</strong></div><div className="product-summary-card"><span className="product-summary-icon"><Icon name="tax" /></span><span>TVA</span><strong>{Number(productForm.taxRate || 0)}%</strong></div></div>), [productForm.code, productForm.barcode, productForm.wholesalePrice, productForm.taxRate]);

const tabStripJsx = useMemo(() => (<div className="product-tab-strip" role="tablist"><button type="button" className={productTab === "tarifs" ? "active" : ""} onClick={() => setProductTab("tarifs")}><Icon name="tax" /><span>Tarifs</span></button><button type="button" className={productTab === "complement" ? "active" : ""} onClick={() => setProductTab("complement")}><Icon name="add-line" /><span>Complement</span></button><button type="button" className={productTab === "notes" ? "active" : ""} onClick={() => setProductTab("notes")}><Icon name="documents" /><span>Notes</span></button><button type="button" className={productTab === "fournisseurs" ? "active" : ""} onClick={() => setProductTab("fournisseurs")}><Icon name="suppliers" /><span>Fournisseurs</span></button><button type="button" className={productTab === "champs" ? "active" : ""} onClick={() => setProductTab("champs")}><Icon name="edit" /><span>Champs libres</span></button><button type="button" className={productTab === "fichiers" ? "active" : ""} onClick={() => setProductTab("fichiers")}><Icon name="paperclip" /><span>Fichiers</span></button><button type="button" className={productTab === "historique" ? "active" : ""} onClick={() => setProductTab("historique")}><Icon name="history" /><span>Historique</span></button><button type="button" className={productTab === "commentaires" ? "active" : ""} onClick={() => setProductTab("commentaires")}><Icon name="message" /><span>Commentaires</span></button></div>), [productTab]);

const tabContentJsx = useMemo(() => (<div className="product-tab-content">{productTab === "tarifs" ? <fieldset className="editor-fieldset" disabled={isProductReadOnlyView}><div className="product-tarif-workspace"><div className="product-tarif-main"><div className="product-tarif-sections"><div className="product-tarif-section"><h4 className="product-tarif-section-title">Prix d'achat</h4><div className="product-tarif-grid"><label className={`field compact-field ${productFormErrors.purchasePrice ? "has-error" : ""}`}><span>{"Prix A HT "}<em className="required-marker" aria-hidden="true">*</em></span><input type="number" min="0" step="0.001" value={productForm.purchasePrice} onChange={event => {
                  setProductForm(prev => ({
                    ...prev,
                    purchasePrice: event.target.value
                  }));
                  if (productFormErrors.purchasePrice) setProductFormErrors({
                    ...productFormErrors,
                    purchasePrice: void 0
                  });
                }} />{productFormErrors.purchasePrice ? <small className="field-error">{productFormErrors.purchasePrice}</small> : null}</label><label className="field compact-field"><span>Prix A 2 HT</span><input readOnly={true} value="\u2014" title="Non pris en charge" /></label><label className="field compact-field"><span>Prix A 3 HT</span><input readOnly={true} value="\u2014" title="Non pris en charge" /></label><label className="field compact-field"><span>PMP</span><input readOnly={true} value="\u2014" title="Non pris en charge" /></label><label className="field compact-field"><span>Fodec</span><input readOnly={true} value="\u2014" title="Non pris en charge" /></label><label className="field compact-field"><span>TVA Achat (%)</span><input readOnly={true} value={Number(productForm.taxRate || 0)} /></label><label className="field compact-field"><span>Prix A TTC</span><input readOnly={true} value={money(Number(productForm.purchasePrice || 0) * (1 + Number(productForm.taxRate || 0) / 100))} /></label><label className="field compact-field"><span>Prix A 2 TTC</span><input readOnly={true} value="\u2014" title="Non pris en charge" /></label><label className="field compact-field"><span>Prix A 3 TTC</span><input readOnly={true} value="\u2014" title="Non pris en charge" /></label></div></div><div className="product-tarif-section"><h4 className="product-tarif-section-title">Prix de vente</h4><div className="product-tarif-grid"><label className={`field compact-field ${productFormErrors.wholesalePrice ? "has-error" : ""}`}><span>{"Prix Vente HT (grossiste) "}<em className="required-marker" aria-hidden="true">*</em></span><input type="number" min="0" step="0.001" value={productForm.wholesalePrice} onChange={event => {
                  setProductForm(prev => ({
                    ...prev,
                    wholesalePrice: event.target.value
                  }));
                  if (productFormErrors.wholesalePrice) setProductFormErrors({
                    ...productFormErrors,
                    wholesalePrice: void 0
                  });
                }} />{productFormErrors.wholesalePrice ? <small className="field-error">{productFormErrors.wholesalePrice}</small> : null}</label><label className={`field compact-field ${productFormErrors.retailPrice ? "has-error" : ""}`}><span>Prix Retail (detail)</span><input type="number" min="0" step="0.001" value={productForm.retailPrice} onChange={event => {
                  setProductForm(prev => ({
                    ...prev,
                    retailPrice: event.target.value
                  }));
                  if (productFormErrors.retailPrice) setProductFormErrors({
                    ...productFormErrors,
                    retailPrice: void 0
                  });
                }} />{productFormErrors.retailPrice ? <small className="field-error">{productFormErrors.retailPrice}</small> : null}</label><label className={`field compact-field ${productFormErrors.taxRate ? "has-error" : ""}`}><span>TVA Vente (%)</span><input type="number" min="0" max="100" step="0.01" value={productForm.taxRate} onChange={event => {
                  setProductForm(prev => ({
                    ...prev,
                    taxRate: event.target.value
                  }));
                  if (productFormErrors.taxRate) setProductFormErrors({
                    ...productFormErrors,
                    taxRate: void 0
                  });
                }} />{productFormErrors.taxRate ? <small className="field-error">{productFormErrors.taxRate}</small> : null}</label><label className={`field compact-field ${productFormErrors.reorderPoint ? "has-error" : ""}`}><span>{"Seuil alerte "}<em className="required-marker" aria-hidden="true">*</em></span><input type="number" min="0" step="1" value={productForm.reorderPoint} onChange={event => {
                  setProductForm(prev => ({
                    ...prev,
                    reorderPoint: event.target.value
                  }));
                  if (productFormErrors.reorderPoint) setProductFormErrors({
                    ...productFormErrors,
                    reorderPoint: void 0
                  });
                }} />{productFormErrors.reorderPoint ? <small className="field-error">{productFormErrors.reorderPoint}</small> : null}</label></div></div></div><div className="product-pricing-columns"><div className="product-pricing-column"><h4 className="product-tarif-section-title">Normal (grossiste)</h4><div className="product-pricing-row"><span>Base calcul</span><strong>Prix achat</strong></div><div className="product-pricing-row"><span>Prix achat</span><strong>{money(Number(productForm.purchasePrice || 0))}</strong></div><div className="product-pricing-row"><span>Marge %</span><strong>{Number(productForm.wholesalePrice || 0) > 0 ? `${Math.max((Number(productForm.wholesalePrice || 0) - Number(productForm.purchasePrice || 0)) / Math.max(Number(productForm.wholesalePrice || 1), 1) * 100, 0).toFixed(2)} %` : "0 %"}</strong></div><div className="product-pricing-row"><span>Marge</span><strong>{money(Math.max(Number(productForm.wholesalePrice || 0) - Number(productForm.purchasePrice || 0), 0))}</strong></div><div className="product-pricing-row"><span>Prix V.H</span><strong>{money(Number(productForm.wholesalePrice || 0))}</strong></div><div className="product-pricing-row"><span>Prix Vente</span><strong>{money(Number(productForm.wholesalePrice || 0))}</strong></div><div className="product-pricing-row"><span>Prix V TTC</span><strong>{money(Number(productForm.wholesalePrice || 0) * (1 + Number(productForm.taxRate || 0) / 100))}</strong></div></div><div className="product-pricing-column"><h4 className="product-tarif-section-title">Revendeur (detail)</h4><div className="product-pricing-row"><span>Base calcul</span><strong>Prix achat</strong></div><div className="product-pricing-row"><span>Prix achat</span><strong>{money(Number(productForm.purchasePrice || 0))}</strong></div><div className="product-pricing-row"><span>Marge %</span><strong>{Number(productForm.retailPrice || 0) > 0 ? `${Math.max((Number(productForm.retailPrice || 0) - Number(productForm.purchasePrice || 0)) / Math.max(Number(productForm.retailPrice || 1), 1) * 100, 0).toFixed(2)} %` : "0 %"}</strong></div><div className="product-pricing-row"><span>Marge</span><strong>{money(Math.max(Number(productForm.retailPrice || 0) - Number(productForm.purchasePrice || 0), 0))}</strong></div><div className="product-pricing-row"><span>Prix V.H</span><strong>{money(Number(productForm.retailPrice || 0))}</strong></div><div className="product-pricing-row"><span>Prix Vente</span><strong>{money(Number(productForm.retailPrice || 0))}</strong></div><div className="product-pricing-row"><span>Prix V TTC</span><strong>{money(Number(productForm.retailPrice || 0) * (1 + Number(productForm.taxRate || 0) / 100))}</strong></div></div></div></div><div className="product-remise-side"><div className="product-remise-block"><h4 className="product-tarif-section-title">Remise achat</h4><label className="field compact-field"><span>Mode</span><select value={productRemiseAchatMode} onChange={event => setProductRemiseAchatMode(event.target.value)}><option value="prix_fixe">Prix fixe</option><option value="taux_plafond">Taux plafond</option><option value="grille">Grille de remise</option><option value="par_fournisseur">Par fournisseur</option></select></label>{productRemiseAchatMode === "prix_fixe" ? <label className="field compact-field"><span>Prix fixe (DT)</span><input value="" onChange={() => void 0} placeholder="Non configure" /></label> : null}{productRemiseAchatMode === "taux_plafond" ? <label className="field compact-field"><span>Taux plafond (%)</span><input value="" onChange={() => void 0} placeholder="Non configure" /></label> : null}{productRemiseAchatMode === "grille" ? <p className="product-card-empty">Grille de remise non configuree.</p> : null}{productRemiseAchatMode === "par_fournisseur" ? <p className="product-card-empty">Remise par fournisseur non configuree.</p> : null}<p className="product-note-meta">Non persistee dans la base actuelle.</p></div><div className="product-remise-block"><h4 className="product-tarif-section-title">Remise vente</h4><label className="field compact-field"><span>Mode</span><select value={productRemiseVenteMode} onChange={event => setProductRemiseVenteMode(event.target.value)}><option value="prix_fixe">Prix fixe</option><option value="taux_plafond">Taux plafond</option><option value="grille">Grille de remise</option><option value="par_client">Par client</option></select></label>{productRemiseVenteMode === "prix_fixe" ? <label className="field compact-field"><span>Prix fixe (DT)</span><input value="" onChange={() => void 0} placeholder="Non configure" /></label> : null}{productRemiseVenteMode === "taux_plafond" ? <label className="field compact-field"><span>Taux plafond (%)</span><input value="" onChange={() => void 0} placeholder="Non configure" /></label> : null}{productRemiseVenteMode === "grille" ? <p className="product-card-empty">Grille de remise non configuree.</p> : null}{productRemiseVenteMode === "par_client" ? <p className="product-card-empty">Remise par client non configuree.</p> : null}<p className="product-note-meta">Non persistee dans la base actuelle.</p></div></div></div></fieldset> : null}{productTab === "complement" ? <fieldset className="editor-fieldset" disabled={isProductReadOnlyView}><div className="product-complement-grid"><label className="field compact-field"><span>Marque</span><input value="" onChange={() => void 0} placeholder="Non sauvegarde" /></label><label className="field compact-field"><span>Pays d'origine</span><input value="" onChange={() => void 0} placeholder="Non sauvegarde" /></label><label className="field compact-field"><span>Code douane</span><input value="" onChange={() => void 0} placeholder="Non sauvegarde" /></label><label className="field compact-field"><span>Poids (KG)</span><input type="number" min="0" step="0.001" value="" onChange={() => void 0} placeholder="Non sauvegarde" /></label></div><p className="product-note-meta">Champs non persistes dans la base actuelle.</p></fieldset> : null}{productTab === "notes" ? <fieldset className="editor-fieldset" disabled={isProductReadOnlyView}><label className="field compact-field product-notes-panel"><span>Description / notes</span><textarea rows={3} value={productForm.description} onChange={event => setProductForm(prev => ({
        ...prev,
        description: event.target.value
      }))} /></label>{currentEditingProduct ? <p className="product-note-meta">{"Cree le "}{new Date(currentEditingProduct.createdAt).toLocaleDateString("fr-FR")}{currentEditingProduct.updatedAt ? ` - Modifie le ${new Date(currentEditingProduct.updatedAt).toLocaleDateString("fr-FR")}` : ""}</p> : null}</fieldset> : null}{productTab === "fournisseurs" ? <fieldset className="editor-fieldset" disabled={isProductReadOnlyView}>{suppliers.length > 0 ? <Fragment><ul className="product-supplier-list">{suppliers.slice(0, 10).map(item => <li key={item.id}><span className="product-supplier-name">{item.name}</span><span className="product-supplier-ref">{item.code || "-"}</span></li>)}</ul>{suppliers.length > 10 ? <p className="product-note-meta">{"\u2026 et "}{suppliers.length - 10}{" autres fournisseurs."}</p> : null}</Fragment> : <p className="product-card-empty">Aucun fournisseur lie a cet article.</p>}</fieldset> : null}{productTab === "champs" ? <fieldset className="editor-fieldset" disabled={isProductReadOnlyView}><div className="product-champs-grid"><div className="product-champ-row"><span>Couleur</span><strong>—</strong></div><div className="product-champ-row"><span>Capacite</span><strong>—</strong></div><div className="product-champ-row"><span>Materiau</span><strong>—</strong></div><div className="product-champ-row"><span>Norme</span><strong>—</strong></div></div><p className="product-note-meta">Champs libres non persistes dans la base actuelle.</p></fieldset> : null}{productTab === "fichiers" ? <fieldset className="editor-fieldset" disabled={isProductReadOnlyView}><p className="product-card-empty">Aucun fichier joint.</p><button className="product-add-file" type="button" title="Ajout de fichier bientot disponible">+ Ajouter un fichier</button></fieldset> : null}{productTab === "historique" ? currentEditingProduct ? <fieldset className="editor-fieldset" disabled={isProductReadOnlyView}><ul className="product-history-list"><li><span className="product-history-action">Article cree</span><span className="product-history-value">{currentEditingProduct.code || "-"}</span><span className="product-history-meta">{new Date(currentEditingProduct.createdAt).toLocaleString("fr-FR")}</span></li>{currentEditingProduct.updatedAt && new Date(currentEditingProduct.updatedAt).getTime() !== new Date(currentEditingProduct.createdAt).getTime() ? <li><span className="product-history-action">Article modifie</span><span className="product-history-value">{currentEditingProduct.code || "-"}</span><span className="product-history-meta">{new Date(currentEditingProduct.updatedAt).toLocaleString("fr-FR")}</span></li> : null}</ul><p className="product-note-meta">Historique detaille non disponible dans la base actuelle.</p></fieldset> : <div className="product-tab-empty">Nouvel article - aucun historique.</div> : null}{productTab === "commentaires" ? <div className="product-tab-empty">Aucun commentaire.</div> : null}</div>), [productTab, isProductReadOnlyView, productFormErrors, suppliers, currentEditingProduct, productRemiseAchatMode, productRemiseVenteMode, productForm.description, productForm.purchasePrice, productForm.reorderPoint, productForm.retailPrice, productForm.taxRate, productForm.wholesalePrice]);

const infoSidebarJsx = useMemo(() => (<div className="product-col-right"><div className="product-side-card product-barcode-card"><span className="product-card-title">Code-barres</span><div className="product-barcode-graphic" aria-hidden="true" /><span className="product-barcode-number">{productForm.barcode || "-"}</span></div><div className="product-side-card product-image-card"><span className="product-card-title">Image produit</span><div className="product-image-placeholder">{productForm.code ? productForm.code.slice(0, 6) : "ARTICLE"}</div></div><div className="product-side-card product-stock-card"><span className="product-card-title">Informations stock</span><div className="product-side-row"><span>Stock depot</span><strong>{currentProductTotalStock}</strong></div><div className="product-side-row"><span>Reserve</span><strong>{currentProductReserved}</strong></div><div className="product-side-row"><span>Disponible</span><strong>{currentProductAvailable}</strong></div><div className="product-side-row"><span>TVA Achat</span><strong>{productForm.taxRate || 0}%</strong></div></div><div className="product-side-card product-classification-card"><span className="product-card-title">Classification</span><div className="product-side-row"><span>G. Famille</span><strong>{currentEditingProductCategoryName}</strong></div><div className="product-side-row"><span>Famille</span><strong>{currentEditingProductCategoryName}</strong></div><div className="product-side-row"><span>S. Famille</span><strong>-</strong></div><label className="checkbox-field compact-checkbox"><input type="checkbox" checked={!productForm.isActive} onChange={event => setProductForm(prev => ({
        ...prev,
        isActive: !event.target.checked
      }))} /><span>Bloque</span></label></div></div>), [productForm.barcode, productForm.code, productForm.isActive, productForm.taxRate, currentProductTotalStock, currentProductReserved, currentProductAvailable, currentEditingProductCategoryName]);

return (
    <section className="route-page-shell"><div className={`route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel product-editor-window ${isProductReadOnlyView ? "read-only-editor-window" : ""}`} style={floatingStyle} onMouseDown={onPanelMouseDown}><div className="modal-header floating-window-header" onMouseDown={event => onHeaderMouseDown(event)}><div className="product-header-brand"><span className="product-header-icon"><Icon name="products" /></span><div><p className="eyebrow">Produit</p><h3>{isProductReadOnlyView ? `Fiche article ${productForm.code || ""}` : editingProductId ? `Modif article ${productForm.code || ""}` : "Nv Article"}</h3></div></div><button className="toolbar-icon" type="button" onClick={closeProductEditor}><Icon name="close" /></button></div><div className="record-toolbar"><button className="product-toolbar-action" type="button" title="Nouveau article" onClick={() => openProductEditor()}><Icon name="new" /><span>Nouveau</span></button>{isProductReadOnlyView ? <button className="product-toolbar-action" type="button" title="Modifier article" onClick={() => {
            if (product) {
              openProductEditor(product);
            }
          }}><Icon name="edit" /><span>Modifier</span></button> : <button className="product-toolbar-save" type="button" title="Enregistrer article" onClick={() => void mutate(() => saveProductForm(), "Article enregistre", ["products", "categories", "dashboard"])}><Icon name="save" /><span>Enregistrer</span></button>}<div className="record-toolbar-title">{isProductReadOnlyView ? "Consultation article" : "Fiche article"}</div><button className="product-more-actions" type="button" title="Plus d'actions"><span>plus d'actions</span><Icon name="chevron-down" /></button></div><div className="product-editor-body">{isProductReadOnlyView ? <div className="read-only-banner">Mode consultation. Utilisez Modifier pour changer cette fiche article.</div> : null}{summaryCardsJsx}<div className="product-layout"><div className="product-col-main"><div className="product-identity-grid"><label className={`field compact-field product-field-primary ${productFormErrors.code ? "has-error" : ""}`}><span>{"Code "}<em className="required-marker" aria-hidden="true">*</em></span><input value={productForm.code} onChange={event => {
                    setProductForm({
                      ...productForm,
                      code: event.target.value
                    });
                    if (productFormErrors.code) setProductFormErrors({
                      ...productFormErrors,
                      code: void 0
                    });
                  }} />{productFormErrors.code ? <small className="field-error">{productFormErrors.code}</small> : null}</label><label className={`field compact-field product-field-primary field-span-4 ${productFormErrors.name ? "has-error" : ""}`}><span>{"Designation "}<em className="required-marker" aria-hidden="true">*</em></span><input value={productForm.name} onChange={event => {
                    setProductForm({
                      ...productForm,
                      name: event.target.value
                    });
                    if (productFormErrors.name) setProductFormErrors({
                      ...productFormErrors,
                      name: void 0
                    });
                  }} />{productFormErrors.name ? <small className="field-error">{productFormErrors.name}</small> : null}</label><label className="field compact-field"><span>Nature</span><select value="BIEN" onChange={() => void 0}><option value="BIEN">Bien</option><option value="SERVICE">Service</option></select></label><label className={`field compact-field ${productFormErrors.categoryId ? "has-error" : ""}`}><span>{"G. Famille "}<em className="required-marker" aria-hidden="true">*</em></span><select value={productForm.categoryId} onChange={event => {
                    setProductForm({
                      ...productForm,
                      categoryId: event.target.value
                    });
                    if (productFormErrors.categoryId) setProductFormErrors({
                      ...productFormErrors,
                      categoryId: void 0
                    });
                  }}><option value="">Choisir</option>{categories.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select>{productFormErrors.categoryId ? <small className="field-error">{productFormErrors.categoryId}</small> : null}</label><div className="product-readonly-value"><span>Famille</span><strong>{currentEditingProductCategoryName}</strong></div><div className="product-readonly-value"><span>S. Famille</span><strong>-</strong></div><label className="field compact-field"><span>Unite</span><input value={productForm.unitLabel} onChange={event => setProductForm({
                    ...productForm,
                    unitLabel: event.target.value
                  })} /></label><label className="field compact-field"><span>Conditionnement</span><input value={productForm.packagingFormat} onChange={event => setProductForm({
                    ...productForm,
                    packagingFormat: event.target.value
                  })} /></label><label className="field compact-field"><span>Code-barres</span><input value={productForm.barcode} onChange={event => setProductForm({
                    ...productForm,
                    barcode: event.target.value
                  })} /></label><div className="product-readonly-value"><span>Stock depot</span><strong>{currentProductTotalStock}</strong></div><div className="product-readonly-value"><span>Depot par defaut</span><strong>{currentProductDefaultWarehouse}</strong></div><div className="product-readonly-value"><span>Etat</span><strong>{productForm.isActive ? "Actif" : "Inactif"}</strong></div></div>{tabStripJsx}{tabContentJsx}</div>{infoSidebarJsx}</div><div className="form-actions"><button className="button secondary" type="button" onClick={closeProductEditor}>Fermer</button>{isProductReadOnlyView ? <button className="product-save-big" type="button" onClick={() => {
              if (product) {
                openProductEditor(product);
              }
            }}>Modifier</button> : <button className="product-save-big" type="button" onClick={() => void mutate(() => saveProductForm(), "Article enregistre", ["products", "categories", "dashboard"])}>Enregistrer</button>}</div></div></div></section>
  );
}

function App() {
  const [launchParams] = useState(() => readLaunchParamsFromLocation());

  const [isLoginWindow] = useState(() => readIsLoginWindow());

  const initialRoute = useMemo(() => {
    if (launchParams.standalone && launchParams.view !== "overview") {
      return {
        section: launchParams.section,
        view: launchParams.view,
        entityId: launchParams.entityId ?? launchParams.documentId,
        documentType: launchParams.documentType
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
        documentType: launchParams.documentType
      };
    }
    if (launchParams.documentId) {
      return {
        section: "documents",
        view: launchParams.mode === "edit" ? "edit" : "view",
        entityId: launchParams.documentId,
        documentType: null
      };
    }
    return {
      section: launchParams.section,
      view: "overview",
      entityId: null,
      documentType: null
    };
  }, [launchParams]);

  const [runtime, setRuntime] = useState(defaultRuntime);

  const [session, setSession] = useState(null);

  const [loading, setLoading] = useState(true);

  const [authLoading, setAuthLoading] = useState(false);

  const [error, setError] = useState(null);

  const [message, setMessage] = useState(null);

  const [serverUrl, setServerUrl] = useState(defaultApiBaseUrl);

  const [now, setNow] = useState(() => new Date());

  const [route, setRoute] = useState(initialRoute);

  const [search, setSearch] = useState("");

  const [productCategoryFilter, setProductCategoryFilter] = useState("all");

  const [productStatusFilter, setProductStatusFilter] = useState("all");

  const [productStockFilter, setProductStockFilter] = useState("all");

  const [productSortKey, setProductSortKey] = useState("code");

  const [productSortDir, setProductSortDir] = useState("asc");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [registryPages, setRegistryPages] = useState({});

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

  const [deliveryNoteRegistry, setDeliveryNoteRegistry] = useState({
    items: [],
    totals: {
      count: 0,
      subtotal: 0,
      taxAmount: 0,
      totalAmount: 0
    }
  });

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
    "document-editor": {
      ...floatingWindowDefaults["document-editor"],
      z: 70
    },
    "client-editor": {
      ...floatingWindowDefaults["client-editor"],
      z: 71
    },
    "client-details": {
      ...floatingWindowDefaults["client-details"],
      z: 72
    },
    "supplier-editor": {
      ...floatingWindowDefaults["supplier-editor"],
      z: 73
    },
    "product-editor": {
      ...floatingWindowDefaults["product-editor"],
      z: 74
    }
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

  const [productFamilyCategoryId, setProductFamilyCategoryId] = useState(null);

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
  const topFloatingWindowRef = useRef(null);

  const active = route.section;

  const api = useMemo(() => createApi(runtime.apiBaseUrl, session?.token), [runtime.apiBaseUrl, session?.token]);

  const productLookup = useMemo(() => {
    const entries = [];
    products.forEach(product => {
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
      } else {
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
        zIndex: state.z
      };
    }
    return {
      transform: `translate(${state.x}px, ${state.y}px)`,
      zIndex: state.z
    };
  }

  function focusFloatingWindow(id) {
    if (topFloatingWindowRef.current === id) {
      return;
    }
    topFloatingWindowRef.current = id;
    setFloatingWindows(current => ({
      ...current,
      [id]: {
        ...current[id],
        z: nextFloatingZRef.current++
      }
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
      originY: current.y
    };
    focusFloatingWindow(id);
    event.preventDefault();
  }

  useEffect(() => {
    if (!error) {
      return;
    }
    if (session && !dashboard) {
      return;
    }
    const timer = window.setTimeout(() => setError(null), 8e3);
    return () => window.clearTimeout(timer);
  }, [error, session, dashboard]);

  useEffect(() => {
    if (!message) {
      return;
    }
    const timer = window.setTimeout(() => setMessage(null), 5e3);
    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    function handlePointerMove(event) {
      const dragState = dragStateRef.current;
      if (!dragState) {
        return;
      }
      setFloatingWindows(current => {
        const nextX = Math.max(-24, dragState.originX + event.clientX - dragState.startX);
        const nextY = Math.max(-24, dragState.originY + event.clientY - dragState.startY);
        return {
          ...current,
          [dragState.id]: {
            ...current[dragState.id],
            x: nextX,
            y: nextY
          }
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
    const timer = window.setInterval(() => setNow(new Date()), 6e4);
    return () => window.clearInterval(timer);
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
      search: filters.search || void 0,
      dateFrom: filters.dateFrom || void 0,
      dateTo: filters.dateTo || void 0,
      settlementStatus: filters.settlementStatus || void 0
    };
  }

  async function reload(baseUrl, authToken) {
    const nextApi = createApi(baseUrl, authToken);
    const [dashboardData, accountingReportData, salesReportData, purchaseReportData, paymentReportData, balanceReportData, businessDocumentsData, deliveryNoteRegistryData, accountLedgerData, paymentMethodData, purchaseInvoiceData, salesInvoiceData, paymentData, roleData, userData, clientData, supplierData, categoryData, warehouseData, productData, stockLevelData, stockMovementData, companyProfileData, fiscalSettingsData] = await Promise.all([nextApi.getDashboardSummary(), nextApi.getAccountingReport(), nextApi.getSalesReport(), nextApi.getPurchaseReport(), nextApi.getPaymentReport(), nextApi.getBalanceReport(), nextApi.getBusinessDocuments(), nextApi.getDeliveryNoteRegistry(buildDeliveryNoteRegistryQuery(deliveryNoteFilters)), nextApi.getAccountLedger(), nextApi.getPaymentMethods(), nextApi.getPurchaseInvoices(), nextApi.getSalesInvoices(), nextApi.getPayments(), nextApi.getRoles(), nextApi.getUsers(), nextApi.getClients(), nextApi.getSuppliers(), nextApi.getCategories(), nextApi.getWarehouses(), nextApi.getProducts(), nextApi.getStockLevels(), nextApi.getStockMovements(), nextApi.getCompanyProfile(), nextApi.getFiscalSettings()]);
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
      defaultWarehouseId: companyProfileData.defaultWarehouseId ?? ""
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
      clientOrderPrefix: fiscalSettingsData.clientOrderPrefix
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
          if (isLoginWindow && window.desktopBridge) {
            void window.desktopBridge.showLoginWindow();
          }
          return;
        }
        setAuthLoading(true);
        const authApi = createApi(desktopRuntime.apiBaseUrl, storedSession.token);
        const me = await authApi.getMe();
        const nextSession = {
          token: storedSession.token,
          user: me.user
        };
        setSession(nextSession);
        writeStoredSession(nextSession);
        if (isLoginWindow && window.desktopBridge) {
          await window.desktopBridge.openDashboard();
          return;
        }
        if (isStandaloneFeatureWindow && active === "products") {
          const standaloneKeys = launchParams.view === "new" ? STANDALONE_PRODUCT_NEW_KEYS : STANDALONE_PRODUCT_EDIT_KEYS;
          await refetchDatasets(desktopRuntime.apiBaseUrl, storedSession.token, standaloneKeys);
        } else if (isStandaloneFeatureWindow && active === "categories") {
          await refetchDatasets(desktopRuntime.apiBaseUrl, storedSession.token, STANDALONE_CATEGORIES_KEYS);
        } else if (isStandaloneFeatureWindow && active === "stock") {
          await refetchDatasets(desktopRuntime.apiBaseUrl, storedSession.token, STANDALONE_STOCK_KEYS);
        } else {
          await reload(desktopRuntime.apiBaseUrl, storedSession.token);
        }
      } catch (bootstrapError) {
        writeStoredSession(null);
        setSession(null);
        clearWorkspace();
        setError(bootstrapError instanceof Error ? bootstrapError.message : "Unknown error");
      } finally {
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
    void api.getNextClientCode().then(result => {
      setClientForm(current => current.code ? current : {
        ...createEmptyClient(),
        code: normalizeClientCodeValue(result.code)
      });
    }).catch(() => void 0);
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
      const client = clients.find(item => item.id === route.entityId);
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
      const supplier = suppliers.find(item => item.id === route.entityId);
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
      const product = products.find(item => item.id === route.entityId);
      if (!product) {
        return;
      }
      setEditingProductId(product.id);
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
      const invoice = purchaseInvoices.find(item => item.id === route.entityId);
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
      const invoice = salesInvoices.find(item => item.id === route.entityId);
      if (!invoice) {
        return;
      }
      loadSalesInvoiceIntoEditor(invoice);
      if (launchParams.preview) {
        openInternalPreview({
          kind: "sales-invoice",
          id: invoice.id
        });
      }
    }
  }, [active, launchParams.preview, route.entityId, route.view, salesInvoices]);

  useEffect(() => {
    if (!session) {
      return;
    }
    void api.getDeliveryNoteRegistry(buildDeliveryNoteRegistryQuery(deliveryNoteFilters)).then(result => {
      setDeliveryNoteRegistry(result);
    }).catch(() => void 0);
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
    const existing = businessDocuments.find(item => item.id === launchParams.documentId);
    if (existing) {
      launchDocumentHandledRef.current = true;
      loadDocumentIntoEditor(existing, launchParams.mode === "edit" ? "edit" : "view");
      if (launchParams.preview) {
        openInternalPreview({
          kind: "business-document",
          id: launchParams.documentId
        });
      }
      return;
    }
    void api.getBusinessDocument(launchParams.documentId).then(document => {
      launchDocumentHandledRef.current = true;
      loadDocumentIntoEditor(document, launchParams.mode === "edit" ? "edit" : "view");
      if (launchParams.preview) {
        openInternalPreview({
          kind: "business-document",
          id: document.id
        });
      }
    }).catch(() => void 0);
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
      const existing = businessDocuments.find(item => item.id === route.entityId);
      if (existing) {
        loadDocumentIntoEditor(existing, route.view);
        return;
      }
      void api.getBusinessDocument(route.entityId).then(document => {
        loadDocumentIntoEditor(document, route.view);
      }).catch(() => void 0);
    }
  }, [active, api, businessDocuments, route.documentType, route.entityId, route.view, selectedDocumentId, session]);

  const ALL_DATASET_KEYS = [
    "dashboard", "accountingReport", "salesReport", "purchaseReport", "paymentReport",
    "balanceReport", "businessDocuments", "deliveryNoteRegistry", "accountLedger",
    "paymentMethods", "purchaseInvoices", "salesInvoices", "payments", "roles", "users",
    "clients", "suppliers", "categories", "warehouses", "products", "stockLevels",
    "stockMovements", "companyProfile", "fiscalSettings"
  ];
  // Standalone windows only render their editor over an invisible backdrop, so they only
  // need the datasets their form actually reads — the rest would just delay the window.
  const STANDALONE_PRODUCT_EDIT_KEYS = ["products", "categories", "suppliers", "warehouses", "stockLevels", "companyProfile", "fiscalSettings"];
  const STANDALONE_PRODUCT_NEW_KEYS = ["categories", "suppliers", "warehouses", "companyProfile", "fiscalSettings"];
  const STANDALONE_CATEGORIES_KEYS = ["categories", "companyProfile", "fiscalSettings"];
  const STANDALONE_STOCK_KEYS = ["products", "warehouses", "stockLevels", "stockMovements", "companyProfile", "fiscalSettings"];

  async function refetchDatasets(baseUrl, authToken, keys) {
    const nextApi = createApi(baseUrl, authToken);
    const fetchMap = {
      dashboard: () => nextApi.getDashboardSummary(),
      accountingReport: () => nextApi.getAccountingReport(),
      salesReport: () => nextApi.getSalesReport(),
      purchaseReport: () => nextApi.getPurchaseReport(),
      paymentReport: () => nextApi.getPaymentReport(),
      balanceReport: () => nextApi.getBalanceReport(),
      businessDocuments: () => nextApi.getBusinessDocuments(),
      deliveryNoteRegistry: () => nextApi.getDeliveryNoteRegistry(buildDeliveryNoteRegistryQuery(deliveryNoteFilters)),
      accountLedger: () => nextApi.getAccountLedger(),
      paymentMethods: () => nextApi.getPaymentMethods(),
      purchaseInvoices: () => nextApi.getPurchaseInvoices(),
      salesInvoices: () => nextApi.getSalesInvoices(),
      payments: () => nextApi.getPayments(),
      roles: () => nextApi.getRoles(),
      users: () => nextApi.getUsers(),
      clients: () => nextApi.getClients(),
      suppliers: () => nextApi.getSuppliers(),
      categories: () => nextApi.getCategories(),
      warehouses: () => nextApi.getWarehouses(),
      products: () => nextApi.getProducts(),
      stockLevels: () => nextApi.getStockLevels(),
      stockMovements: () => nextApi.getStockMovements(),
      companyProfile: () => nextApi.getCompanyProfile(),
      fiscalSettings: () => nextApi.getFiscalSettings()
    };
    const results = await Promise.all(keys.map((key) => fetchMap[key]().then((data) => ({ key, data }))));
    for (const { key, data } of results) {
      switch (key) {
        case "dashboard": setDashboard(data); break;
        case "accountingReport": setAccountingReport(data); break;
        case "salesReport": setSalesReport(data); break;
        case "purchaseReport": setPurchaseReport(data); break;
        case "paymentReport": setPaymentReport(data); break;
        case "balanceReport": setBalanceReport(data); break;
        case "businessDocuments": setBusinessDocuments(data); break;
        case "deliveryNoteRegistry": setDeliveryNoteRegistry(data); break;
        case "accountLedger": setAccountLedger(data); break;
        case "paymentMethods": setPaymentMethods(data); break;
        case "purchaseInvoices": setPurchaseInvoices(data); break;
        case "salesInvoices": setSalesInvoices(data); break;
        case "payments": setPayments(data); break;
        case "roles": setRoles(data); break;
        case "users": setUsers(data); break;
        case "clients": setClients(data); break;
        case "suppliers": setSuppliers(data); break;
        case "categories": setCategories(data); break;
        case "warehouses": setWarehouses(data); break;
        case "products": setProducts(data); break;
        case "stockLevels": setStockLevels(data); break;
        case "stockMovements": setStockMovements(data); break;
        case "companyProfile":
          setCompanyProfile(data);
          setCompanyProfileForm({
            companyName: data.companyName,
            tradeName: data.tradeName ?? "",
            addressLine1: data.addressLine1 ?? "",
            addressLine2: data.addressLine2 ?? "",
            city: data.city ?? "",
            region: data.region ?? "",
            postalCode: data.postalCode ?? "",
            country: data.country,
            phone: data.phone ?? "",
            email: data.email ?? "",
            website: data.website ?? "",
            taxRegistration: data.taxRegistration ?? "",
            registerNumber: data.registerNumber ?? "",
            defaultWarehouseId: data.defaultWarehouseId ?? ""
          });
          break;
        case "fiscalSettings":
          setFiscalSettings(data);
          configureMoneyFormat(data.localeCode, data.currencyCode);
          setFiscalSettingsForm({
            currencyCode: data.currencyCode,
            localeCode: data.localeCode,
            defaultVatRate: String(data.defaultVatRate),
            reducedVatRate: String(data.reducedVatRate),
            superReducedVatRate: String(data.superReducedVatRate),
            fodecEnabled: data.fodecEnabled,
            fodecRate: String(data.fodecRate),
            stampDutyEnabled: data.stampDutyEnabled,
            stampDutyAmount: String(data.stampDutyAmount),
            quotationValidityDays: String(data.quotationValidityDays),
            paymentTermsDays: String(data.paymentTermsDays),
            invoicePrefix: data.invoicePrefix,
            deliveryPrefix: data.deliveryPrefix,
            supplierInvoicePrefix: data.supplierInvoicePrefix,
            quotationPrefix: data.quotationPrefix,
            purchaseOrderPrefix: data.purchaseOrderPrefix,
            clientOrderPrefix: data.clientOrderPrefix
          });
          break;
      }
    }
  }

  async function mutate(work, nextMessage, refetchKeys = ALL_DATASET_KEYS) {
    if (!session) {
      setError("Please sign in again.");
      return;
    }
    try {
      setError(null);
      setMessage(null);
      await work();
      await refetchDatasets(runtime.apiBaseUrl, session.token, refetchKeys);
      setMessage(nextMessage);
    } catch (mutationError) {
      setError(mutationError instanceof Error ? mutationError.message : "Unknown error");
    }
  }

  function buildInvoiceItemsPayload(lines) {
    return lines.filter(line => line.productId && Number(line.quantity || 0) > 0).map(line => ({
      productId: line.productId,
      quantity: Number(line.quantity),
      unitPrice: Number(line.unitPrice),
      discountAmount: Number(line.discountAmount),
      taxRate: Number(line.taxRate)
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
      items: buildInvoiceItemsPayload(purchaseForm.items)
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
      items: buildInvoiceItemsPayload(salesForm.items)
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
      const nextRuntime = {
        ...runtime,
        apiBaseUrl: serverUrl.trim().replace(/\/$/, "")
      };
      setRuntime(nextRuntime);
      if (session) {
        await reload(nextRuntime.apiBaseUrl, session.token);
      }
      setMessage("Server updated");
    } catch (saveError) {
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
        password: loginPassword
      });
      const nextSession = {
        token: result.token,
        user: result.user
      };
      writeStoredSession(nextSession);
      setSession(nextSession);
      if (isLoginWindow && window.desktopBridge) {
        await window.desktopBridge.openDashboard();
        return;
      }
      await reload(runtime.apiBaseUrl, nextSession.token);
      setMessage(`Welcome back, ${result.user.fullName}.`);
    } catch (loginError) {
      writeStoredSession(null);
      setSession(null);
      clearWorkspace();
      setError(loginError instanceof Error ? loginError.message : "Login failed");
    } finally {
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
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Logout failed");
    } finally {
      writeStoredSession(null);
      setSession(null);
      clearWorkspace();
      navigateRoute({
        section: "dashboard",
        view: "overview",
        entityId: null,
        documentType: null
      }, {
        replace: true
      });
      setAuthLoading(false);
      setMessage("Session closed");
    }
  }

  function updatePurchaseLine(index, field, value) {
    setPurchaseForm({
      ...purchaseForm,
      items: purchaseForm.items.map((item, itemIndex) => itemIndex === index ? {
        ...item,
        [field]: value
      } : item)
    });
  }

  function updateSalesLine(index, field, value) {
    setSalesForm({
      ...salesForm,
      items: salesForm.items.map((item, itemIndex) => itemIndex === index ? {
        ...item,
        [field]: value
      } : item)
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
      setPurchaseForm(current => ({
        ...current,
        items: current.items.map((line, lineIndex) => lineIndex === index ? {
          ...emptyInvoiceLine
        } : line)
      }));
      setPurchaseSearchLineIndex(null);
      setPurchaseSelectedLineIndex(existingLineIndex);
      setMessage("Produit deja present dans le document");
      focusPurchaseQuantity(existingLineIndex);
      return;
    }
    setError(null);
    setPurchaseForm(current => ({
      ...current,
      items: current.items.map((line, lineIndex) => lineIndex === index ? {
        ...line,
        entryCode: product.code,
        productId: product.id,
        unitPrice: defaultInvoicePrice("purchase", product),
        discountAmount: line.discountAmount || "0",
        taxRate: String(product.taxRate)
      } : line)
    }));
    setPurchaseSearchLineIndex(null);
    setPurchaseSelectedLineIndex(index);
    focusPurchaseQuantity(index);
  }

  function applyProductSelectionToPurchaseLine(product, index) {
    const existingLineIndex = purchaseForm.items.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
    if (existingLineIndex >= 0) {
      setPurchaseForm(current => ({
        ...current,
        items: current.items.map((line, lineIndex) => lineIndex === index ? {
          ...emptyInvoiceLine
        } : line)
      }));
      setPurchaseSelectedLineIndex(existingLineIndex);
      setPurchaseSearchLineIndex(null);
      setSelectorModal(null);
      setMessage("Produit deja present dans le document");
      focusPurchaseQuantity(existingLineIndex);
      return;
    }
    setPurchaseForm(current => ({
      ...current,
      items: current.items.map((line, lineIndex) => lineIndex === index ? {
        ...line,
        entryCode: product.code,
        productId: product.id,
        unitPrice: defaultInvoicePrice("purchase", product),
        discountAmount: line.discountAmount || "0",
        taxRate: String(product.taxRate)
      } : line)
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
      setSalesForm(current => ({
        ...current,
        items: current.items.map((line, lineIndex) => lineIndex === index ? {
          ...emptyInvoiceLine
        } : line)
      }));
      setSalesSearchLineIndex(null);
      setSalesSelectedLineIndex(existingLineIndex);
      setMessage("Produit deja present dans le document");
      focusSalesQuantity(existingLineIndex);
      return;
    }
    setError(null);
    setSalesForm(current => ({
      ...current,
      items: current.items.map((line, lineIndex) => lineIndex === index ? {
        ...line,
        entryCode: product.code,
        productId: product.id,
        unitPrice: defaultInvoicePrice("sales", product),
        discountAmount: line.discountAmount || "0",
        taxRate: String(product.taxRate)
      } : line)
    }));
    setSalesSearchLineIndex(null);
    setSalesSelectedLineIndex(index);
    focusSalesQuantity(index);
  }

  function applyProductSelectionToSalesLine(product, index) {
    const existingLineIndex = salesForm.items.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
    if (existingLineIndex >= 0) {
      setSalesForm(current => ({
        ...current,
        items: current.items.map((line, lineIndex) => lineIndex === index ? {
          ...emptyInvoiceLine
        } : line)
      }));
      setSalesSelectedLineIndex(existingLineIndex);
      setSalesSearchLineIndex(null);
      setSelectorModal(null);
      setMessage("Produit deja present dans le document");
      focusSalesQuantity(existingLineIndex);
      return;
    }
    setSalesForm(current => ({
      ...current,
      items: current.items.map((line, lineIndex) => lineIndex === index ? {
        ...line,
        entryCode: product.code,
        productId: product.id,
        unitPrice: defaultInvoicePrice("sales", product),
        discountAmount: line.discountAmount || "0",
        taxRate: String(product.taxRate)
      } : line)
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
    setPurchaseForm(current => {
      const isLastLine = index === current.items.length - 1;
      if (isLastLine) {
        return {
          ...current,
          items: [...current.items, {
            ...emptyInvoiceLine
          }]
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
    setSalesForm(current => {
      const isLastLine = index === current.items.length - 1;
      if (isLastLine) {
        return {
          ...current,
          items: [...current.items, {
            ...emptyInvoiceLine
          }]
        };
      }
      return current;
    });
    const nextIndex = Math.min(index + 1, salesForm.items.length);
    setSalesSelectedLineIndex(nextIndex);
    focusSalesCode(nextIndex);
  }

  function updateDocumentLine(index, field, value) {
    setDocumentForm(current => ({
      ...current,
      lines: current.lines.map((item, itemIndex) => itemIndex === index ? {
        ...item,
        [field]: value
      } : item)
    }));
  }

  function updateClientAddress(index, field, value) {
    setClientForm(current => ({
      ...current,
      addresses: current.addresses.map((item, itemIndex) => itemIndex === index ? {
        ...item,
        [field]: value
      } : item)
    }));
  }

  function updateClientContact(index, field, value) {
    setClientForm(current => ({
      ...current,
      contacts: current.contacts.map((item, itemIndex) => itemIndex === index ? {
        ...item,
        [field]: value
      } : item)
    }));
  }

  function parseCsvRows(raw) {
    const [headerLine, ...dataLines] = raw.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (!headerLine) {
      return [];
    }
    const headers = headerLine.split(",").map(item => item.trim().toLowerCase());
    return dataLines.map(line => {
      const values = line.split(",").map(item => item.trim());
      const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
      const errors = [];
      if (!row.code) errors.push("Code article requis");
      if (!row.designation && !row.name) errors.push("Designation requise");
      if (!row.category_code && !row.category_name) errors.push("Categorie requise");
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
        errors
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
      setDocumentForm(current => ({
        ...current,
        lines: current.lines.map((line, lineIndex) => lineIndex === index ? {
          ...emptyInvoiceLine
        } : line)
      }));
      setDocumentSearchLineIndex(null);
      setSelectedDocumentLineIndex(existingLineIndex);
      setMessage("Produit deja present dans le document");
      focusDocumentQuantity(existingLineIndex);
      return;
    }
    setError(null);
    setDocumentForm(current => ({
      ...current,
      lines: current.lines.map((line, lineIndex) => lineIndex === index ? {
        ...line,
        entryCode: product.code,
        productId: product.id,
        unitPrice: defaultDocumentPrice(current.type, product),
        discountAmount: line.discountAmount || "0",
        taxRate: String(product.taxRate)
      } : line)
    }));
    setDocumentSearchLineIndex(null);
    setSelectedDocumentLineIndex(index);
    focusDocumentQuantity(index);
  }

  function applyProductSelectionToDocumentLine(product, index) {
    const existingLineIndex = documentForm.lines.findIndex((line, lineIndex) => lineIndex !== index && line.productId === product.id);
    if (existingLineIndex >= 0) {
      setDocumentForm(current => ({
        ...current,
        lines: current.lines.map((line, lineIndex) => lineIndex === index ? {
          ...emptyInvoiceLine
        } : line)
      }));
      setSelectedDocumentLineIndex(existingLineIndex);
      setDocumentSearchLineIndex(null);
      setSelectorModal(null);
      setMessage("Produit deja present dans le document");
      focusDocumentQuantity(existingLineIndex);
      return;
    }
    setDocumentForm(current => ({
      ...current,
      lines: current.lines.map((line, lineIndex) => lineIndex === index ? {
        ...line,
        entryCode: product.code,
        productId: product.id,
        unitPrice: defaultDocumentPrice(current.type, product),
        discountAmount: line.discountAmount || "0",
        taxRate: String(product.taxRate)
      } : line)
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
      setDocumentForm(current => ({
        ...current,
        clientId: ""
      }));
      return;
    }
    const matchedClient = clients.find(item => item.code.toUpperCase() === normalizedCode);
    if (!matchedClient) {
      setError(`Client code not found: ${normalizedCode}`);
      return;
    }
    setError(null);
    setDocumentForm(current => ({
      ...current,
      clientId: matchedClient.id
    }));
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
    setPurchaseForm(current => ({
      ...current,
      supplierId: supplier.id
    }));
    closeSelector();
  }

  function applyPurchaseWarehouseSelection(warehouse) {
    setPurchaseForm(current => ({
      ...current,
      warehouseId: warehouse.id
    }));
    closeSelector();
  }

  function applySalesClientSelection(client) {
    setSalesForm(current => ({
      ...current,
      clientId: client.id
    }));
    closeSelector();
  }

  function applySalesWarehouseSelection(warehouse) {
    setSalesForm(current => ({
      ...current,
      warehouseId: warehouse.id
    }));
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
    return selectorModal === "product" || selectorModal === "purchase-product" || selectorModal === "sales-product" ? "Barcode / Stock" : "Ville / Site";
  }

  function selectorPlaceholder() {
    return selectorModal === "product" || selectorModal === "purchase-product" || selectorModal === "sales-product" ? "Code, designation ou barcode" : "Recherche rapide";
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
      setDocumentForm({
        ...documentForm,
        clientId: selectorClients[0].id
      });
      setDocumentClientCode(selectorClients[0].code);
      closeSelector();
      return;
    }
    if ((selectorModal === "supplier" || selectorModal === "purchase-supplier") && selectorSuppliers[0]) {
      if (selectorModal === "purchase-supplier") {
        applyPurchaseSupplierSelection(selectorSuppliers[0]);
        return;
      }
      setDocumentForm({
        ...documentForm,
        supplierId: selectorSuppliers[0].id
      });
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
      setDocumentForm({
        ...documentForm,
        warehouseId: selectorWarehouses[0].id
      });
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
          mode: options.mode ?? "view"
        });
        return;
      }
      setError(null);
      const existing = businessDocuments.find(item => item.id === id);
      const document = existing ?? (await api.getBusinessDocument(id));
      loadDocumentIntoEditor(document, options?.mode === "edit" ? "edit" : "view");
      if (options?.preview) {
        openInternalPreview({
          kind: "business-document",
          id
        });
      }
    } catch (openError) {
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
    const approver = users.find(item => item.id === documentValidationUserId) ?? null;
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
          password: documentValidationPassword
        });
        approvalToken = authResult.token;
        approvedUserId = authResult.user.id;
        approvedUserName = authResult.user.fullName;
        setDocumentEditAuthorized(true);
        setDocumentAuthorizedUserId(authResult.user.id);
        setDocumentAuthorizedByName(authResult.user.fullName);
        setDocumentAuthorizationToken(authResult.token);
      }
      const approvalApi = createApi(runtime.apiBaseUrl, approvalToken ?? void 0);
      await approvalApi.validateBusinessDocument(selectedDocumentId);
      await reload(runtime.apiBaseUrl, session.token);
      const updatedDocument = await api.getBusinessDocument(selectedDocumentId);
      loadDocumentIntoEditor(updatedDocument, "view");
      setDocumentValidationPassword("");
      if (approvedUserId) {
        setDocumentValidationUserId(approvedUserId);
      }
      setMessage(`Document valide par ${approvedUserName ?? approver.fullName}`);
    } catch (validationError) {
      setError(validationError instanceof Error ? validationError.message : "Validation securisee impossible");
    } finally {
      setDocumentValidationLoading(false);
    }
  }

  async function confirmDocumentEditingAccess() {
    const approver = users.find(item => item.id === documentValidationUserId) ?? null;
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
        password: documentValidationPassword
      });
      setDocumentValidationUserId(authResult.user.id);
      setDocumentEditAuthorized(true);
      setDocumentAuthorizedUserId(authResult.user.id);
      setDocumentAuthorizedByName(authResult.user.fullName);
      setDocumentAuthorizationToken(authResult.token);
      setDocumentValidationPassword("");
      setMessage(`Saisie autorisee par ${authResult.user.fullName}`);
    } catch (authError) {
      setDocumentEditAuthorized(false);
      setDocumentAuthorizedUserId(null);
      setDocumentAuthorizedByName(null);
      setDocumentAuthorizationToken(null);
      setError(authError instanceof Error ? authError.message : "Autorisation de saisie refusee");
    } finally {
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
    if (pendingPurchasePreviewId && purchaseInvoices.some(invoice => invoice.id === pendingPurchasePreviewId)) {
      openInternalPreview({
        kind: "purchase-invoice",
        id: pendingPurchasePreviewId
      });
      setPendingPurchasePreviewId(null);
    }
  }, [pendingPurchasePreviewId, purchaseInvoices]);

  useEffect(() => {
    if (pendingSalesPreviewId && salesInvoices.some(invoice => invoice.id === pendingSalesPreviewId)) {
      openInternalPreview({
        kind: "sales-invoice",
        id: pendingSalesPreviewId
      });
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
    setDocumentForm(current => {
      const isLastLine = index === current.lines.length - 1;
      if (isLastLine) {
        return {
          ...current,
          lines: [...current.lines, {
            ...emptyInvoiceLine
          }]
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
      void window.desktopBridge.openSectionWindow("clients", {
        standalone: "1",
        view: "new"
      });
      return;
    }
    setEditingClientId(null);
    setClientTab("details");
    setClientForm(createEmptyClient());
    navigateRoute({
      section: "clients",
      view: "new",
      entityId: null,
      documentType: null
    });
    void api.getNextClientCode().then(result => setClientForm(current => ({
      ...current,
      code: normalizeClientCodeValue(result.code)
    }))).catch(() => void 0);
  }

  function openEditClientEditor(client) {
    if (window.desktopBridge && runtime.isDesktop) {
      void window.desktopBridge.openSectionWindow("clients", {
        standalone: "1",
        view: "edit",
        entityId: client.id
      });
      return;
    }
    setEditingClientId(client.id);
    setClientTab("details");
    setClientForm(mapClientToForm(client));
    navigateRoute({
      section: "clients",
      view: "edit",
      entityId: client.id,
      documentType: null
    });
  }

  function closeClientEditor() {
    setEditingClientId(null);
    setClientTab("details");
    setClientForm(createEmptyClient());
    closeStandaloneOrNavigate({
      section: "clients",
      view: "overview",
      entityId: null,
      documentType: null
    });
  }

  function openClientDetails(clientId) {
    if (window.desktopBridge && runtime.isDesktop) {
      void window.desktopBridge.openSectionWindow("clients", {
        standalone: "1",
        view: "view",
        entityId: clientId
      });
      return;
    }
    setClientWorkspaceId(clientId);
    navigateRoute({
      section: "clients",
      view: "view",
      entityId: clientId,
      documentType: null
    });
  }

  function openSupplierEditor(supplier) {
    if (window.desktopBridge && runtime.isDesktop) {
      void window.desktopBridge.openSectionWindow("suppliers", {
        standalone: "1",
        view: supplier ? "edit" : "new",
        ...(supplier ? {
          entityId: supplier.id
        } : {})
      });
      return;
    }
    if (supplier) {
      setEditingSupplierId(supplier.id);
      setSupplierForm(mapSupplierToForm(supplier));
      navigateRoute({
        section: "suppliers",
        view: "edit",
        entityId: supplier.id,
        documentType: null
      });
    } else {
      setEditingSupplierId(null);
      setSupplierForm(emptySupplier);
      navigateRoute({
        section: "suppliers",
        view: "new",
        entityId: null,
        documentType: null
      });
    }
  }

  function openSupplierDetails(supplier) {
    if (window.desktopBridge && runtime.isDesktop) {
      void window.desktopBridge.openSectionWindow("suppliers", {
        standalone: "1",
        view: "view",
        entityId: supplier.id
      });
      return;
    }
    setEditingSupplierId(supplier.id);
    setSupplierForm(mapSupplierToForm(supplier));
    navigateRoute({
      section: "suppliers",
      view: "view",
      entityId: supplier.id,
      documentType: null
    });
  }

  function closeSupplierEditor() {
    setEditingSupplierId(null);
    setSupplierForm(emptySupplier);
    closeStandaloneOrNavigate({
      section: "suppliers",
      view: "overview",
      entityId: null,
      documentType: null
    });
  }



  function openProductEditor(product?: ProductRecord) {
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
      navigateRoute({ section: "products", view: "edit", entityId: product.id, documentType: null });
    } else {
      setEditingProductId(null);
      navigateRoute({ section: "products", view: "new", entityId: null, documentType: null });
    }
  }

  function openProductDetails(product?: ProductRecord | null) {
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
    navigateRoute({ section: "products", view: "view", entityId: product.id, documentType: null });
  }

  function closeProductEditor() {
    setEditingProductId(null);
    closeStandaloneOrNavigate({ section: "products", view: "overview", entityId: null, documentType: null });
  }

  function openProductContextMenu(product: ProductRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setProductContextMenu({
      productId: product.id,
      x: Math.min(event.clientX, window.innerWidth - 280),
      y: Math.min(event.clientY, window.innerHeight - 360),
    });
  }

  function openClientContextMenu(client: ClientRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setClientContextMenu({
      clientId: client.id,
      x: Math.min(event.clientX, window.innerWidth - 280),
      y: Math.min(event.clientY, window.innerHeight - 320),
    });
  }

  function openSupplierContextMenu(supplier: SupplierRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setSupplierContextMenu({
      supplierId: supplier.id,
      x: Math.min(event.clientX, window.innerWidth - 280),
      y: Math.min(event.clientY, window.innerHeight - 300),
    });
  }

  function openDocumentContextMenu(document: DeliveryNoteRegistryRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setDocumentContextMenu({
      documentId: document.id,
      x: Math.min(event.clientX, window.innerWidth - 300),
      y: Math.min(event.clientY, window.innerHeight - 340),
    });
  }

  function openPurchaseContextMenu(invoice: PurchaseInvoiceRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setPurchaseContextMenu({
      invoiceId: invoice.id,
      x: Math.min(event.clientX, window.innerWidth - 300),
      y: Math.min(event.clientY, window.innerHeight - 320),
    });
  }

  function openSalesContextMenu(invoice: SalesInvoiceRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setSalesContextMenu({
      invoiceId: invoice.id,
      x: Math.min(event.clientX, window.innerWidth - 300),
      y: Math.min(event.clientY, window.innerHeight - 320),
    });
  }

  function openPaymentContextMenu(payment: PaymentRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setPaymentContextMenu({
      paymentId: payment.id,
      x: Math.min(event.clientX, window.innerWidth - 280),
      y: Math.min(event.clientY, window.innerHeight - 260),
    });
  }

  function openStandaloneSectionWindow(section: Section) {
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

  function loadPurchaseInvoiceIntoEditor(invoice: PurchaseInvoiceRecord) {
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

  async function openPurchaseInvoiceInternalPdf(invoiceId: string) {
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
    } catch (previewError) {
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

  function loadSalesInvoiceIntoEditor(invoice: SalesInvoiceRecord) {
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

  function openPurchaseInvoiceOperation(invoiceId: string, options?: { mode?: "view" | "edit"; separateWindow?: boolean; preview?: boolean }) {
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

  function openSalesInvoiceOperation(invoiceId: string, options?: { mode?: "view" | "edit"; separateWindow?: boolean; preview?: boolean }) {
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

  function openPaymentOperation(paymentId: string) {
    const payment = payments.find((item) => item.id === paymentId);
    if (!payment) {
      setError("Reglement introuvable.");
      return;
    }

    openInternalPreview({ kind: "payment", id: payment.id });
  }

  function assignPaymentReference(invoiceId: string) {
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

  function openSelectedPaymentReference(invoiceId: string) {
    if (paymentForm.direction === "INBOUND") {
      openSalesInvoiceOperation(invoiceId, { mode: "view", separateWindow: true });
      return;
    }

    openPurchaseInvoiceOperation(invoiceId, { mode: "view", separateWindow: true });
  }

  function openAccountLedgerOperation(entry: AccountLedgerEntryRecord) {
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

  function openPaymentLinkedOperation(payment: PaymentRecord) {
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

  function openPaymentPartnerOperation(payment: PaymentRecord) {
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

  async function generateCreditNoteFromSalesInvoice(invoiceId: string) {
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

  function openStockContextMenu(level: StockLevelRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setStockContextMenu({
      productId: level.productId,
      warehouseId: level.warehouseId,
      x: Math.min(event.clientX, window.innerWidth - 280),
      y: Math.min(event.clientY, window.innerHeight - 280),
    });
  }

  function openStockMovementContextMenu(movement: StockMovementRecord, event: ReactMouseEvent<HTMLElement>) {
    event.preventDefault();
    setStockMovementContextMenu({
      movementId: movement.id,
      x: Math.min(event.clientX, window.innerWidth - 280),
      y: Math.min(event.clientY, window.innerHeight - 280),
    });
  }

  function openProductMovementHistory(productId: string) {
    setProductContextMenu(null);
    setProductHistoryProductId(productId);
  }

  function openProductStockDialog(productId: string, mode: "ADJUSTMENT_IN" | "ADJUSTMENT_OUT", preferredWarehouseId = warehouses[0]?.id ?? "") {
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

  function openProductFamilyDialog(productId: string) {
    const product = products.find((item) => item.id === productId);
    setProductContextMenu(null);
    setProductFamilyProductId(productId);
    setProductFamilyCategoryId(product?.categoryId ?? null);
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

  function openSection(key: Section) {
    navigateRoute({ section: key, view: "overview", entityId: null, documentType: null });
    setSearch("");
  }

  function loadDocumentIntoEditor(document: BusinessDocumentRecord, viewMode: RouteView = "view") {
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

  function updateSelectedDocumentLine(patch: Partial<(typeof documentForm.lines)[number]>) {
    setDocumentForm((current) => ({
      ...current,
      lines: current.lines.map((line, index) => index === selectedDocumentLineIndex ? { ...line, ...patch } : line),
    }));
  }

  function nextDocumentTargets(type: BusinessDocumentRecord["type"]) {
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

  const normalizedSearch = search.trim().toLowerCase();
  const filteredRoles = useMemo(() => roles.filter((item) => `${item.code} ${item.name} ${item.description ?? ""}`.toLowerCase().includes(normalizedSearch)), [roles, normalizedSearch]);
  const filteredUsers = useMemo(() => users.filter((item) => `${item.fullName} ${item.email} ${item.roleName}`.toLowerCase().includes(normalizedSearch)), [users, normalizedSearch]);
  const filteredClients = useMemo(() => clients.filter((item) => `${item.code} ${item.companyName} ${item.city ?? ""}`.toLowerCase().includes(normalizedSearch)), [clients, normalizedSearch]);
  const filteredSuppliers = useMemo(() => suppliers.filter((item) => `${item.code} ${item.companyName} ${item.city ?? ""}`.toLowerCase().includes(normalizedSearch)), [suppliers, normalizedSearch]);
  const filteredPurchaseInvoices = useMemo(() => purchaseInvoices.filter((item) => `${item.invoiceNumber} ${item.supplierName} ${item.warehouseName}`.toLowerCase().includes(normalizedSearch)), [purchaseInvoices, normalizedSearch]);
  const filteredSalesInvoices = useMemo(() => salesInvoices.filter((item) => `${item.invoiceNumber} ${item.clientName} ${item.warehouseName}`.toLowerCase().includes(normalizedSearch)), [salesInvoices, normalizedSearch]);
  const filteredPayments = useMemo(() => payments.filter((item) => `${item.paymentNumber} ${item.clientName ?? ""} ${item.supplierName ?? ""} ${item.paymentMethodName}`.toLowerCase().includes(normalizedSearch)), [payments, normalizedSearch]);
  const filteredBusinessDocuments = useMemo(() => businessDocuments.filter((item) => `${item.documentNumber} ${item.type} ${item.clientName ?? ""} ${item.supplierName ?? ""}`.toLowerCase().includes(normalizedSearch)), [businessDocuments, normalizedSearch]);
  const filteredCategories = useMemo(() => categories.filter((item) => `${item.code} ${item.name}`.toLowerCase().includes(normalizedSearch)), [categories, normalizedSearch]);
  const filteredWarehouses = useMemo(() => warehouses.filter((item) => `${item.code} ${item.name} ${item.location ?? ""}`.toLowerCase().includes(normalizedSearch)), [warehouses, normalizedSearch]);
  const filteredProducts = useMemo(() => {
    const matchesSearch = (item) => `${item.code} ${item.name} ${item.categoryName} ${item.barcode ?? ""}`.toLowerCase().includes(normalizedSearch);
    const matchesCategory = (item) => productCategoryFilter === "all" || item.categoryName === productCategoryFilter;
    const matchesStatus = (item) => productStatusFilter === "all" || (productStatusFilter === "active" ? item.isActive : !item.isActive);
    const matchesStock = (item) => {
      if (productStockFilter === "all") {
        return true;
      }

      if (productStockFilter === "out") {
        return item.totalStock <= 0;
      }

      if (productStockFilter === "low") {
        return item.totalStock > 0 && item.totalStock <= item.reorderPoint;
      }

      return item.totalStock > item.reorderPoint;
    };

    const direction = productSortDir === "asc" ? 1 : -1;
    const sorted = products.filter((item) => matchesSearch(item) && matchesCategory(item) && matchesStatus(item) && matchesStock(item));

    sorted.sort((a, b) => {
      const aValue = productSortKey === "isActive" ? (a.isActive ? 1 : 0) : a[productSortKey];
      const bValue = productSortKey === "isActive" ? (b.isActive ? 1 : 0) : b[productSortKey];

      if (typeof aValue === "number" && typeof bValue === "number") {
        return (aValue - bValue) * direction;
      }

      return String(aValue ?? "").localeCompare(String(bValue ?? ""), "fr") * direction;
    });

    return sorted;
  }, [products, normalizedSearch, productCategoryFilter, productStatusFilter, productStockFilter, productSortKey, productSortDir]);

  const hasActiveProductFilters = productCategoryFilter !== "all" || productStatusFilter !== "all" || productStockFilter !== "all" || search.trim() !== "";

  const clearProductFilters = () => {
    setProductCategoryFilter("all");
    setProductStatusFilter("all");
    setProductStockFilter("all");
    setSearch("");
  };

  const toggleProductSort = (key: string) => {
    if (productSortKey === key) {
      setProductSortDir((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setProductSortKey(key);
      setProductSortDir("asc");
    }
  };

  const productSortArrow = (key: string) => (productSortKey === key ? (productSortDir === "asc" ? "↑" : "↓") : "");
  const filteredLevels = useMemo(() => stockLevels.filter((item) => `${item.productCode} ${item.productName} ${item.warehouseName}`.toLowerCase().includes(normalizedSearch)), [stockLevels, normalizedSearch]);
  const filteredMovements = useMemo(() => stockMovements.filter((item) => `${item.productName} ${item.warehouseName} ${item.type}`.toLowerCase().includes(normalizedSearch)), [stockMovements, normalizedSearch]);
  const registryPageSize = 50;
  const getRegistryPage = (key: string, total: number, size = registryPageSize) => {
    const pageCount = Math.max(1, Math.ceil(total / size));
    const page = Math.min(Math.max(registryPages[key] ?? 1, 1), pageCount);
    return { page, pageCount, start: (page - 1) * size, end: page * size, size };
  };
  const clientPage = getRegistryPage("clients", filteredClients.length);
  const supplierPage = getRegistryPage("suppliers", filteredSuppliers.length);
  const productPage = getRegistryPage("products", filteredProducts.length, 60);
  const categoryPage = getRegistryPage("categories", filteredCategories.length);
  const warehousePage = getRegistryPage("warehouses", filteredWarehouses.length);
  const pagedClients = filteredClients.slice(clientPage.start, clientPage.end);
  const pagedSuppliers = filteredSuppliers.slice(supplierPage.start, supplierPage.end);
  const pagedProducts = filteredProducts.slice(productPage.start, productPage.end);
  const pagedCategories = filteredCategories.slice(categoryPage.start, categoryPage.end);
  const pagedWarehouses = filteredWarehouses.slice(warehousePage.start, warehousePage.end);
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
    .filter((date): date is string => Boolean(date))
    .sort()[0] ?? null;
  const hasPaymentReference = Boolean(selectedPaymentInvoice || selectedPaymentClient || selectedPaymentSupplier);
  const paymentWouldOverpay = Boolean(
    hasPaymentReference
    && paymentAmountValue > 0
    && paymentAmountValue > selectedPaymentReferenceBalance,
  );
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
  const canSubmitPayment = Boolean(
    paymentForm.paymentMethodId
    && paymentForm.paymentDate
    && paymentAmountValue > 0
    && !paymentWouldOverpay
    && (
      paymentForm.direction === "INBOUND"
        ? (paymentForm.clientId || paymentForm.salesInvoiceId)
        : (paymentForm.supplierId || paymentForm.purchaseInvoiceId)
    ),
  );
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
  const stockByWarehouseProduct = new Map(
    stockLevels.map((item) => [`${item.warehouseId}:${item.productId}`, item]),
  );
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
  const canValidateSelectedDocument = Boolean(
    selectedDocumentId
    && selectedDocument?.status === "DRAFT"
    && documentForm.lines.some((line) => line.productId)
    && !documentLineDiagnostics.some((line) => line.stockShortage),
  );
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
  const canSubmitPurchase = Boolean(
    purchaseForm.supplierId
    && purchaseForm.warehouseId
    && purchaseForm.items.some((line) => line.productId && Number(line.quantity || 0) > 0),
  );
  const hasSalesStockShortage = salesLineDiagnostics.some((line) => line.stockShortage);
  const hasSalesRequiredFields = Boolean(
    salesForm.clientId
    && salesForm.warehouseId
    && salesForm.items.some((line) => line.productId && Number(line.quantity || 0) > 0),
  );
  const canSubmitSales = Boolean(
    hasSalesRequiredFields
    && (salesForm.status === "DRAFT" || !hasSalesStockShortage),
  );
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
    }, new Map<number, { rate: number; baseAmount: number; taxAmount: number }>()).values())
    : printPreviewSource?.kind === "purchase-invoice" && previewPurchaseInvoice
      ? Array.from(previewPurchaseInvoice.items.reduce((map, line) => {
        const entry = map.get(line.taxRate) ?? { rate: line.taxRate, baseAmount: 0, taxAmount: 0 };
        entry.baseAmount += line.lineSubtotal;
        entry.taxAmount += line.lineTaxAmount;
        map.set(line.taxRate, entry);
        return map;
      }, new Map<number, { rate: number; baseAmount: number; taxAmount: number }>()).values())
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

  function escapePrintHtml(value: string) {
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
      return (
        <div className="movement-preview-card">
          <div className="movement-preview-grid">
            <div><span>Code article</span><strong>{previewStockMovementProduct?.code ?? "-"}</strong></div>
            <div><span>Quantite</span><strong>{previewStockMovement.quantity}</strong></div>
            <div><span>Avant</span><strong>{previewStockMovement.previousQuantity}</strong></div>
            <div><span>Apres</span><strong>{previewStockMovement.newQuantity}</strong></div>
            <div><span>Type</span><strong>{previewStockMovement.type}</strong></div>
            <div><span>Reference</span><strong>{`${previewStockMovement.referenceType ?? "-"} ${previewStockMovement.referenceId ?? ""}`.trim()}</strong></div>
            <div className="movement-preview-notes"><span>Notes</span><strong>{previewStockMovement.notes ?? "Aucune note"}</strong></div>
          </div>
        </div>
      );
    }

    return (
      <>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Code</th>
                <th>Designation</th>
                <th>Qte</th>
                <th>PU Brut</th>
                <th>Remise</th>
                <th>PU HT</th>
                <th>Total HT</th>
              </tr>
            </thead>
            <tbody>
              {activePrintPage.lines.map((line, index) => (
                <tr key={`${line.code}-${line.name}-${line.quantity}-${index}`}>
                  <td>{printPageIndex * previewPageSize + index + 1}</td>
                  <td>{line.code}</td>
                  <td>{line.name}</td>
                  <td>{line.quantity}</td>
                  <td>{money(line.unitPrice)}</td>
                  <td>{money(line.discount)}</td>
                  <td>{money(line.unitHt)}</td>
                  <td>{money(line.lineHt)}</td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>

        {previewTaxBreakdown.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Taux</th>
                  <th>Mt HT</th>
                  <th>Mt TVA</th>
                </tr>
              </thead>
              <tbody>
                {previewTaxBreakdown.map((row) => (
                  <tr key={`preview-tax-${row.rate}`}>
                    <td>{row.rate.toFixed(2)}%</td>
                    <td>{money(row.baseAmount)}</td>
                    <td>{money(row.taxAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <div className="print-totals">
          <div><span>Total Brut</span><strong>{money(previewGrossAmount)}</strong></div>
          <div><span>Total Remise</span><strong>{money(previewDiscountAmount)}</strong></div>
          <div><span>Total HT</span><strong>{money(previewSubtotalAmount)}</strong></div>
          <div><span>Total TVA</span><strong>{money(previewTaxAmount)}</strong></div>
          <div><span>Net</span><strong>{money(previewNetAmount)}</strong></div>
        </div>
      </>
    );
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
    } catch (printError) {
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
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Erreur export PDF");
    }
  }

  function renderRegistryPagination(key: string, total: number, pageInfo: { page: number; pageCount: number; size: number }) {
    if (total <= pageInfo.size) {
      return null;
    }

    const first = (pageInfo.page - 1) * pageInfo.size + 1;
    const last = Math.min(pageInfo.page * pageInfo.size, total);
    const setPage = (page: number) => setRegistryPages((current) => ({
      ...current,
      [key]: Math.min(Math.max(page, 1), pageInfo.pageCount),
    }));

    return (
      <div className="registry-pagination">
        <span>Affichage {first}-{last} sur {total}</span>
        <div className="registry-pagination-actions">
          <button type="button" disabled={pageInfo.page <= 1} onClick={() => setPage(1)}>Debut</button>
          <button type="button" disabled={pageInfo.page <= 1} onClick={() => setPage(pageInfo.page - 1)}>Precedent</button>
          <strong>Page {pageInfo.page} / {pageInfo.pageCount}</strong>
          <button type="button" disabled={pageInfo.page >= pageInfo.pageCount} onClick={() => setPage(pageInfo.page + 1)}>Suivant</button>
          <button type="button" disabled={pageInfo.page >= pageInfo.pageCount} onClick={() => setPage(pageInfo.pageCount)}>Fin</button>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (active === "documents" && currentDocumentClient) {
      setDocumentClientCode(currentDocumentClient.code);
    }
  }, [active, currentDocumentClient]);

  useEffect(() => {
    setRegistryPages((current) => ({ ...current, [active]: 1 }));
  }, [active, normalizedSearch]);

  function renderBootScreen() {
    return (
      <main className="boot-screen">
        <div className="boot-pattern" aria-hidden="true" />
        <div className="boot-card">
          <div className="boot-logo-ring" aria-hidden="true">
            <div className="boot-logo"><Icon name="products" /></div>
          </div>
          <p className="boot-eyebrow">Grossiste ERP</p>
          <h1>Papeterie en gros</h1>
          {error ? (
            <div className="boot-error">
              <p className="boot-error-title">Connexion impossible</p>
              <p className="boot-error-message">{error}</p>
              <button className="button secondary boot-logout" type="button" onClick={() => void handleLogout()}>
                Fermer la session
              </button>
            </div>
          ) : (
            <>
              <div className="boot-progress" role="progressbar" aria-label="Chargement">
                <div className="boot-progress-bar" />
              </div>
              <p className="boot-status">
                Chargement de votre espace de travail
                <span className="boot-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span>
              </p>
            </>
          )}
        </div>
      </main>
    );
  }

  if (loading) {
    return renderBootScreen();
  }

  if (!session || isLoginWindow) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <div className="auth-card-header">

            <p className="auth-eyebrow-dark">Grossiste ERP</p>
            <h1>Connexion</h1>
            <p className="auth-sub">Entrez vos identifiants pour ouvrir l'espace de travail.</p>
          </div>

          {error ? <div className="inline-alert">{error}</div> : null}
          {message ? <div className="inline-success">{message}</div> : null}

          <form
            className="auth-form"
            onSubmit={(event) => {
              event.preventDefault();
              void handleLogin();
            }}
          >
            <label className="field">
              <span>Adresse e-mail</span>
              <input
                type="email"
                value={loginEmail}
                autoComplete="username"
                onChange={(event) => setLoginEmail(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Mot de passe</span>
              <input
                type="password"
                value={loginPassword}
                autoComplete="current-password"
                onChange={(event) => setLoginPassword(event.target.value)}
              />
            </label>
            <button className="button auth-submit" type="submit" disabled={authLoading}>
              {authLoading ? "Connexion en cours..." : "Se connecter"}
            </button>
          </form>

          <details className="auth-server-settings">
            <summary>Parametres du serveur</summary>
            <div className="auth-server-body">
              <label className="field">
                <span>Adresse API</span>
                <input className="server-input" value={serverUrl} onChange={(event) => setServerUrl(event.target.value)} />
              </label>
              <button className="button secondary auth-server-save" type="button" onClick={saveServer}>
                Mettre a jour
              </button>
              <p className="panel-subtle">Utilisez l'adresse du serveur central lorsque plusieurs PC accedent a la meme base de donnees.</p>
            </div>
          </details>
        </div>

        <div className="auth-page-footer">
          <span className="auth-mode-pill">{runtime.isDesktop ? "Application desktop" : "Mode navigateur"}</span>
          <span className="auth-locale">Tunisie</span>
        </div>
      </main>
    );
  }

  async function downloadExportBlob(exportPromise: Promise<Blob>, filename: string) {
    try {
      const blob = await exportPromise;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Export failed");
    }
  }

  if (!dashboard && !isStandaloneFeatureWindow) {
    return renderBootScreen();
  }

  const userInitials = session.user.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "AD";

  return (
    <main className={[
      isStandaloneFeatureWindow ? "app-shell standalone-app-shell" : "app-shell",
      sidebarCollapsed && !isStandaloneFeatureWindow ? "sidebar-is-collapsed" : "",
    ].filter(Boolean).join(" ")}>
      {!isStandaloneFeatureWindow ? (
        <aside className={sidebarCollapsed ? "sidebar collapsed" : "sidebar"}>
          <div className="sidebar-brand-lockup">
            <div className="brand-badge"><Icon name="products" /></div>
            <div className="sidebar-brand-copy">
              <strong>Commercial ERP</strong>
              <span>Grossiste Papeterie Tunisie</span>
            </div>
          </div>

          <div className="sidebar-user">
            <strong>{session.user.fullName}</strong>
            <span>{session.user.roleName}</span>
            <span>{session.user.email}</span>
          </div>

          <nav className="nav-list icon-list">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className={item.key === active ? "nav-item active" : "nav-item"}
                title={item.label}
                onClick={() => item.key === "dashboard" ? openSection(item.key) : openStandaloneSectionWindow(item.key)}
              >
                <span className="icon-glyph"><Icon name={item.icon} /></span>
                <span className="icon-text">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-meta-stack">
              <span>{runtime.isDesktop ? "Desktop app" : "Browser mode"}</span>
              <span>{runtime.apiBaseUrl}</span>
            </div>
            <button className="button secondary sidebar-button sidebar-logout-button" type="button" onClick={() => void handleLogout()}>
              <Icon name="logout" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>
      ) : null}

      <section className="workspace">
        {!isStandaloneFeatureWindow ? (
          <header className="workspace-header">
            <div className="workspace-title-block">
              <p className="eyebrow">Commercial ERP</p>
              <h1>Commercial ERP</h1>
              <p className="lead">Grossiste Papeterie Tunisie</p>
            </div>
            <label className="workspace-global-search">
              <Icon name="search" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher clients, articles, documents..." />
              <kbd>Ctrl + K</kbd>
            </label>
            <div className="workspace-status-cluster">
              <div className="workspace-clock">
                <strong>{now.toLocaleDateString("fr-FR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</strong>
                <span>{now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <button className="topbar-icon-button" type="button" title="Notifications">
                <Icon name="notifications" />
                <span className="notification-dot">!</span>
              </button>
              <div className="user-pill">
                <span className="user-avatar">{userInitials}</span>
                <div>
                  <strong>{session.user.fullName}</strong>
                  <span>{session.user.roleName}</span>
                </div>
                <Icon name="chevron-right" />
              </div>
            </div>
          </header>
        ) : null}

        {error ? <div className="inline-alert">{error}</div> : null}
        {message ? <div className="inline-success">{message}</div> : null}

        <section className="window-stage">
          <article className={isStandaloneFeatureWindow ? "window-shell standalone-window-shell" : "window-shell"}>
            {!isStandaloneFeatureWindow && active !== "dashboard" ? (
              <header className="window-bar">
                <div className="window-controls">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="window-title">
                  <strong>{activeWindow.label}</strong>
                  <span>{companyProfile?.companyName ?? "ERP Workspace Window"}</span>
                </div>
              </header>
            ) : null}

            <div className="window-body">
              {active === "dashboard" ? (
                <>
                  <section className="caisse-dashboard">
                    <header className="caisse-page-head">
                      <div>
                        <h2>Tableau de bord</h2>
                        <p>Vue d'ensemble de l'activite</p>
                      </div>
                      <div className="caisse-page-head-actions">
                        <span className="caisse-date-pill" aria-label="Date du jour">
                          <span className="caisse-date-pill-icon" aria-hidden="true">
                            <Icon name="history" />
                          </span>
                          {now.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })}
                        </span>
                        <button className="button ghost compact-button" type="button" title="Personnaliser le tableau de bord">
                          <Icon name="settings-nav" />
                          Personnaliser
                        </button>
                      </div>
                    </header>

                    <section className="caisse-panel" aria-label="Actions rapides">
                      <div className="caisse-panel-head">
                        <h3>Actions rapides</h3>
                      </div>
                      <div className="caisse-quick-grid">
                        {caisseQuickActions.map((action) => (
                          <button
                            key={action.key}
                            type="button"
                            className="caisse-quick-tile"
                            title={action.title}
                            onClick={() => openStandaloneSectionWindow(action.section)}
                          >
                            <span className="caisse-quick-icon" aria-hidden="true">
                              <Icon name={action.icon} />
                            </span>
                            <span className="caisse-quick-label">{action.title}</span>
                          </button>
                        ))}
                      </div>
                    </section>

                    <div className="caisse-dual-grid">
                      <section className="caisse-panel">
                        <div className="caisse-panel-head">
                          <div className="caisse-panel-title">
                            <span className="caisse-panel-title-icon is-alert" aria-hidden="true">
                              <Icon name="package" />
                            </span>
                            <h3>Stock faible</h3>
                          </div>
                          <button className="button ghost compact-button" type="button" onClick={() => openStandaloneSectionWindow("stock")}>Voir tout</button>
                        </div>
                        <div className="table-wrap">
                          <table className="caisse-table">
                            <thead>
                              <tr>
                                <th>Code</th>
                                <th>Designation</th>
                                <th>Stock actuel</th>
                                <th>Seuil min.</th>
                                <th>Statut</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboard.lowStock.length ? dashboard.lowStock.slice(0, 5).map((item) => {
                                const qty = Number(item.quantity ?? 0);
                                const min = Number(item.reorderPoint ?? 0);
                                const ratio = min > 0 ? qty / min : 1;
                                const statusLabel = ratio <= 0.5 ? "Critique" : "Faible";
                                return (
                                  <tr key={item.id}>
                                    <td className="caisse-code">{item.productCode ?? "-"}</td>
                                    <td>{item.productName}</td>
                                    <td className="caisse-num">{item.quantity}</td>
                                    <td className="caisse-num">{item.reorderPoint}</td>
                                    <td><span className={"status-chip soft " + (ratio <= 0.5 ? "cancelled" : "draft")}>{statusLabel}</span></td>
                                  </tr>
                                );
                              }) : (
                                <tr><td colSpan={5}>Aucun article sous seuil.</td></tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                        <div className="caisse-panel-foot">
                          <span>{dashboard.lowStock.length} articles</span>
                          <button className="caisse-link-button" type="button" onClick={() => openStandaloneSectionWindow("stock")}>
                            Voir tous les articles a stock faible
                            <span aria-hidden="true" className="caisse-link-arrow">&rarr;</span>
                          </button>
                        </div>
                      </section>

                      <section className="caisse-panel">
                        <div className="caisse-panel-head">
                          <div className="caisse-panel-title">
                            <span className="caisse-panel-title-icon" aria-hidden="true">
                              <Icon name="documents" />
                            </span>
                            <h3>Documents recents</h3>
                          </div>
                          <button className="button ghost compact-button" type="button" onClick={() => openStandaloneSectionWindow("documents")}>Voir tout</button>
                        </div>
                        <div className="table-wrap">
                          <table className="caisse-table">
                            <thead>
                              <tr>
                                <th>Type</th>
                                <th>Numero</th>
                                <th>Client</th>
                                <th>Date</th>
                                <th>Statut</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboard.recentDocuments.length ? dashboard.recentDocuments.slice(0, 5).map((item) => (
                                <tr key={item.id}>
                                  <td><span className="caisse-doc-type" aria-hidden="true"><Icon name="documents" /></span></td>
                                  <td className="caisse-code">{item.documentNumber}</td>
                                  <td>{item.partyName ?? item.warehouseName ?? "-"}</td>
                                  <td>{formatBusinessDate(item.issueDate)}</td>
                                  <td><span className={`status-chip soft ${item.status.toLowerCase()}`}>{statusLabelFr(item.status)}</span></td>
                                </tr>
                              )) : (
                                <tr><td colSpan={5}>Aucun document recent.</td></tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                        <div className="caisse-panel-foot">
                          <span>{dashboard.recentDocuments.length} documents</span>
                          <button className="caisse-link-button" type="button" onClick={() => openStandaloneSectionWindow("documents")}>
                            Tous les documents
                            <span aria-hidden="true" className="caisse-link-arrow">&rarr;</span>
                          </button>
                        </div>
                      </section>
                    </div>

                    <section className="caisse-panel" aria-label="Documents a traiter">
                      <div className="caisse-panel-head">
                        <div className="caisse-panel-title">
                          <span className="caisse-panel-title-icon" aria-hidden="true">
                            <Icon name="documents" />
                          </span>
                          <h3>Documents a traiter</h3>
                        </div>
                      </div>
                      <div className="caisse-status-grid">
                        <div className="caisse-status-tile">
                          <span className="caisse-status-tile-icon" aria-hidden="true"><Icon name="documents" /></span>
                          <div>
                            <p>BL a expedier</p>
                            <strong>{dashboardMetricValue(dashboard.metrics, ["pendingDelivery", "pending_deliveries", "bl_en_attente"])}</strong>
                          </div>
                        </div>
                        <div className="caisse-status-tile">
                          <span className="caisse-status-tile-icon" aria-hidden="true"><Icon name="documents" /></span>
                          <div>
                            <p>Brouillons</p>
                            <strong>{dashboard.documentStatusSummary.draft}</strong>
                          </div>
                        </div>
                        <div className="caisse-status-tile">
                          <span className="caisse-status-tile-icon is-warn" aria-hidden="true"><Icon name="history" /></span>
                          <div>
                            <p>A valider</p>
                            <strong>{dashboard.documentStatusSummary.draft}</strong>
                          </div>
                        </div>
                        <div className="caisse-status-tile">
                          <span className="caisse-status-tile-icon" aria-hidden="true"><Icon name="history" /></span>
                          <div>
                            <p>En attente</p>
                            <strong>{dashboardMetricValue(dashboard.metrics, ["documentsToProcess", "documents_to_process", "documents_a_traiter"], dashboard.documentStatusSummary.draft)}</strong>
                          </div>
                        </div>
                      </div>
                      <div className="caisse-panel-foot right">
                        <button className="caisse-link-button" type="button" onClick={() => openStandaloneSectionWindow("documents")}>
                          Voir tous les documents a traiter
                          <span aria-hidden="true" className="caisse-link-arrow">&rarr;</span>
                        </button>
                      </div>
                    </section>
                  </section>
                </>
              ) : null}

              {active === "accounting" && accountingReport && balanceReport ? (
                <>
                  <section className="metrics-grid">
                    <article className="metric-card">
                      <span className="trend stable">tva</span>
                      <h3>TVA collecte</h3>
                      <strong>{money(accountingReport.salesTaxDue)}</strong>
                      <p>Base ventes avec fiscalite configurable Tunisie.</p>
                    </article>
                    <article className="metric-card">
                      <span className="trend stable">achat</span>
                      <h3>TVA deductible</h3>
                      <strong>{money(accountingReport.purchaseTaxCredit)}</strong>
                      <p>Suivi achat pour declaration et controle.</p>
                    </article>
                    <article className="metric-card">
                      <span className={accountingReport.netVatDue >= 0 ? "trend down" : "trend up"}>net</span>
                      <h3>TVA nette</h3>
                      <strong>{money(accountingReport.netVatDue)}</strong>
                      <p>{accountingReport.vatRates.stampDutyEnabled ? `Timbre actif: ${money(accountingReport.vatRates.stampDutyAmount)}` : "Timbre desactive"}</p>
                    </article>
                    <article className="metric-card">
                      <span className="trend down">aged</span>
                      <h3>Encours clients</h3>
                      <strong>{money(balanceReport.receivablesTotal)}</strong>
                      <p>{balanceReport.overdueReceivables} factures clients echees.</p>
                    </article>
                  </section>

                  <section className="content-grid">
                    <article className="panel">
                      <p className="eyebrow">Balance Agee Clients</p>
                      <h3>30 / 60 / 90 jours</h3>
                      <div className="aging-grid">
                        <div><span>Courant</span><strong>{money(accountingReport.receivablesAging.current)}</strong></div>
                        <div><span>30 jours</span><strong>{money(accountingReport.receivablesAging.days30)}</strong></div>
                        <div><span>60 jours</span><strong>{money(accountingReport.receivablesAging.days60)}</strong></div>
                        <div><span>90+ jours</span><strong>{money(accountingReport.receivablesAging.days90)}</strong></div>
                      </div>
                    </article>
                    <article className="panel">
                      <p className="eyebrow">Balance Agee Fournisseurs</p>
                      <h3>30 / 60 / 90 jours</h3>
                      <div className="aging-grid">
                        <div><span>Courant</span><strong>{money(accountingReport.payablesAging.current)}</strong></div>
                        <div><span>30 jours</span><strong>{money(accountingReport.payablesAging.days30)}</strong></div>
                        <div><span>60 jours</span><strong>{money(accountingReport.payablesAging.days60)}</strong></div>
                        <div><span>90+ jours</span><strong>{money(accountingReport.payablesAging.days90)}</strong></div>
                      </div>
                    </article>
                  </section>

                  <section className="content-grid">
                    <article className="panel">
                      <p className="eyebrow">Factures clients echees</p>
                      <h3>Suivi recouvrement</h3>
                      <div className="table-wrap">
                        <table>
                          <thead><tr><th>Facture</th><th>Client</th><th>Echeance</th><th>Reste</th></tr></thead>
                          <tbody>
                            {accountingReport.overdueSalesInvoices.map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <button className="inline-link-button" type="button" onClick={() => openSalesInvoiceOperation(item.id, { mode: "view", separateWindow: true })}>
                                    {item.invoiceNumber}
                                  </button>
                                </td>
                                <td>{item.clientName}</td>
                                <td>{item.dueDate ? new Date(item.dueDate).toLocaleDateString("fr-TN") : "-"}</td>
                                <td>{money(item.balanceDue)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </article>
                    <article className="panel">
                      <p className="eyebrow">Factures fournisseurs echees</p>
                      <h3>Suivi paiement</h3>
                      <div className="table-wrap">
                        <table>
                          <thead><tr><th>Facture</th><th>Fournisseur</th><th>Echeance</th><th>Reste</th></tr></thead>
                          <tbody>
                            {accountingReport.overduePurchaseInvoices.map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <button className="inline-link-button" type="button" onClick={() => openPurchaseInvoiceOperation(item.id, { mode: "view", separateWindow: true })}>
                                    {item.invoiceNumber}
                                  </button>
                                </td>
                                <td>{item.supplierName}</td>
                                <td>{item.dueDate ? new Date(item.dueDate).toLocaleDateString("fr-TN") : "-"}</td>
                                <td>{money(item.balanceDue)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </article>
                    <article className="panel">
                      <p className="eyebrow">Grand livre partenaire</p>
                      <h3>Dernieres ecritures</h3>
                      <div className="table-wrap">
                        <table>
                          <thead><tr><th>Date</th><th>Compte</th><th>Libelle</th><th>Debit</th><th>Credit</th><th>Operation</th></tr></thead>
                          <tbody>
                            {accountLedger.slice(0, 10).map((item) => (
                              <tr key={item.id}>
                                <td>{new Date(item.entryDate).toLocaleDateString("fr-TN")}</td>
                                <td>{item.clientName ?? item.supplierName ?? "-"}</td>
                                <td>{item.description}</td>
                                <td>{money(item.debitAmount)}</td>
                                <td>{money(item.creditAmount)}</td>
                                <td>
                                  {item.documentId || item.paymentId ? (
                                    <button className="inline-link-button" type="button" onClick={() => openAccountLedgerOperation(item)}>
                                      {item.documentNumber ?? item.paymentNumber ?? "Ouvrir"}
                                    </button>
                                  ) : (
                                    "-"
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </article>
                  </section>
                </>
              ) : null}

              {active === "roles" ? (
                <section className="module-grid">
                  <article className="panel form-panel">
                    <p className="eyebrow">Role Form</p>
                    <h3>{editingRoleId ? "Edit role" : "Create role"}</h3>
                    <div className="form-grid">
                      <Field label="Code" value={roleForm.code} onChange={(value) => setRoleForm({ ...roleForm, code: value })} />
                      <Field label="Name" value={roleForm.name} onChange={(value) => setRoleForm({ ...roleForm, name: value })} />
                      <Field label="Description" value={roleForm.description} onChange={(value) => setRoleForm({ ...roleForm, description: value })} />
                    </div>
                    <div className="form-actions">
                      <button
                        className="button primary"
                        type="button"
                        onClick={() => void mutate(async () => {
                          editingRoleId ? await api.updateRole(editingRoleId, roleForm) : await api.createRole(roleForm);
                          setRoleForm(emptyRole);
                          setEditingRoleId(null);
                        }, "Role saved", ["roles"])}
                      >
                        Save Role
                      </button>
                    </div>
                  </article>

                  <article className="panel table-panel">
                    <div className="panel-heading">
                      <div><p className="eyebrow">Roles</p><h3>Access control</h3></div>
                      <input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" />
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr><th>Code</th><th>Name</th><th>Users</th><th>Type</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                          {filteredRoles.map((item) => (
                            <tr key={item.id}>
                              <td>{item.code}</td>
                              <td>{item.name}</td>
                              <td>{item.userCount}</td>
                              <td>{item.isSystem ? "System" : "Custom"}</td>
                              <td className="row-actions">
                                <button type="button" onClick={() => { setEditingRoleId(item.id); setRoleForm({ code: item.code, name: item.name, description: item.description ?? "" }); }}>Edit</button>
                                {!item.isSystem ? <button type="button" onClick={() => void mutate(() => api.deleteRole(item.id), "Role deleted", ["roles"])}>Delete</button> : null}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </article>
                </section>
              ) : null}

              {active === "users" ? (
                <section className="module-grid">
                  <article className="panel form-panel">
                    <p className="eyebrow">User Form</p>
                    <h3>{editingUserId ? "Edit user" : "Create user"}</h3>
                    <div className="form-grid">
                      <Field label="Full Name" value={userForm.fullName} onChange={(value) => setUserForm({ ...userForm, fullName: value })} />
                      <Field label="Email" value={userForm.email} onChange={(value) => setUserForm({ ...userForm, email: value })} type="email" />
                      <Field label={editingUserId ? "New Password" : "Password"} value={userForm.password} onChange={(value) => setUserForm({ ...userForm, password: value })} type="password" />
                      <label className="field">
                        <span>Role</span>
                        <select value={userForm.roleId} onChange={(event) => setUserForm({ ...userForm, roleId: event.target.value })}>
                          <option value="">Select</option>
                          {roles.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                      </label>
                      <ToggleField label="Status" value={userForm.isActive} onChange={(value) => setUserForm({ ...userForm, isActive: value })} />
                    </div>
                    <div className="form-actions">
                      <button
                        className="button primary"
                        type="button"
                        onClick={() => void mutate(async () => {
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
                          } else {
                            await api.createUser(userForm);
                          }

                          setUserForm(emptyUser);
                          setEditingUserId(null);
                        }, "User saved", ["users"])}
                      >
                        Save User
                      </button>
                    </div>
                    <p className="panel-subtle">For existing users, leave the password empty if you do not want to change it.</p>
                  </article>

                  <article className="panel table-panel">
                    <div className="panel-heading">
                      <div><p className="eyebrow">Users</p><h3>Multi-user accounts</h3></div>
                      <input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" />
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                          {filteredUsers.map((item) => (
                            <tr key={item.id}>
                              <td>{item.fullName}</td>
                              <td>{item.email}</td>
                              <td>{item.roleName}</td>
                              <td>{item.isActive ? "Active" : "Inactive"}</td>
                              <td>{item.lastLoginAt ? new Date(item.lastLoginAt).toLocaleString() : "Never"}</td>
                              <td className="row-actions">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingUserId(item.id);
                                    setUserForm({
                                      fullName: item.fullName,
                                      email: item.email,
                                      password: "",
                                      roleId: item.roleId,
                                      isActive: item.isActive,
                                    });
                                  }}
                                >
                                  Edit
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </article>
                </section>
              ) : null}

              {active === "clients" ? (
                <section className="section-overview">
                  <article className="panel table-panel">
                    <div className="section-toolbar">
                      <div>
                        <p className="eyebrow">Clients</p>
                        <h3>Central client registry</h3>
                      </div>
                      <div className="workspace-actions">
                        <input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by code, name, city" />
                        <button className="button secondary compact-button" type="button" onClick={openNewClientEditor}><Icon name="new" />Add Client</button>
                      </div>
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Code</th><th>Nom</th><th>Zone</th><th>Ville</th><th>Solde</th><th>Encours max</th><th>Bloque</th><th>Actions</th></tr></thead>
                        <tbody>
                          {pagedClients.map((item) => (
                            <tr key={item.id} className={clientContextMenu?.clientId === item.id ? "table-row-active" : ""} onContextMenu={(event) => openClientContextMenu(item, event)}>
                              <td>{item.code}</td>
                              <td>{item.companyName}</td>
                              <td>{item.zoneLabel ?? "-"}</td>
                              <td>{item.city ?? "-"}</td>
                              <td>{money(item.currentBalance)}</td>
                              <td>{money(item.creditLimit)}</td>
                              <td>{item.isBlocked ? "Oui" : "Non"}</td>
                              <td className="row-actions">
                                <button type="button" onClick={() => openClientDetails(item.id)}>View</button>
                                <button type="button" onClick={() => openEditClientEditor(item)}>Edit</button>
                                <button type="button" onClick={() => void mutate(() => api.deleteClient(item.id), "Client deleted", ["clients", "dashboard"])}>Delete</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {renderRegistryPagination("clients", filteredClients.length, clientPage)}
                  </article>
                </section>
              ) : null}

              {active === "suppliers" ? (
                <section className="section-overview">
                  <article className="panel table-panel">
                    <div className="section-toolbar">
                      <div><p className="eyebrow">Suppliers</p><h3>Supplier registry</h3></div>
                      <div className="workspace-actions">
                        <input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" />
                        <button className="button secondary compact-button" type="button" onClick={() => openSupplierEditor()}><Icon name="new" />Add Supplier</button>
                      </div>
                    </div>
                    <div className="table-wrap">
                      <table><thead><tr><th>Code</th><th>Company</th><th>City</th><th>Balance</th><th>Terms</th><th>Actions</th></tr></thead><tbody>
                        {pagedSuppliers.map((item) => <tr key={item.id} className={supplierContextMenu?.supplierId === item.id ? "table-row-active" : ""} onContextMenu={(event) => openSupplierContextMenu(item, event)}><td>{item.code}</td><td>{item.companyName}</td><td>{item.city ?? "-"}</td><td>{money(item.currentBalance)}</td><td>{item.paymentTerms ?? "-"}</td><td className="row-actions"><button type="button" onClick={() => openSupplierDetails(item)}>View</button><button type="button" onClick={() => openSupplierEditor(item)}>Edit</button><button type="button" onClick={() => void mutate(() => api.deleteSupplier(item.id), "Supplier deleted", ["suppliers", "dashboard"])}>Delete</button></td></tr>)}
                      </tbody></table>
                    </div>
                    {renderRegistryPagination("suppliers", filteredSuppliers.length, supplierPage)}
                  </article>
                </section>
              ) : null}

              {active === "purchases" ? (
                isStandalonePurchaseWindow ? (
                  <section className="module-grid standalone-purchase-workspace">
                    <article className="panel table-panel">
                      <div className="document-toolbar">
                        <button className="toolbar-icon" type="button" onClick={startNewPurchaseEditorLocal}><Icon name="new" /></button>
                        {isPurchaseReadOnlyView ? (
                          <button
                            className="toolbar-icon"
                            type="button"
                            title="Modifier facture achat"
                            onClick={() => route.entityId ? openPurchaseInvoiceOperation(route.entityId, { mode: "edit", separateWindow: false }) : undefined}
                          >
                            <Icon name="edit" />
                          </button>
                        ) : (
                          <button className="toolbar-icon" type="button" disabled={!canSubmitPurchase} onClick={() => void mutate(
                            () => submitPurchaseInvoice(purchaseForm.status),
                            purchaseForm.status === "DRAFT" ? "Brouillon achat enregistre" : "Facture achat enregistree", ["purchaseInvoices", "suppliers", "stockLevels", "stockMovements", "accountLedger", "dashboard"],
                          )}><Icon name="save" /></button>
                        )}
                        <button className="toolbar-icon" type="button" disabled={isPurchaseReadOnlyView || purchaseForm.items.length <= 1} onClick={() => {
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
                        }}><Icon name="delete" /></button>
                        <div className="toolbar-search">
                          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Recherche achat, fournisseur, numero" />
                        </div>
                        <button className="toolbar-icon" type="button" title="Apercu impression" disabled={!route.entityId} onClick={() => route.entityId ? void openPurchaseInvoiceInternalPdf(route.entityId) : undefined}><Icon name="print" /></button>
                      </div>

                      {isPurchaseReadOnlyView ? <div className="read-only-banner">Mode consultation. Utilisez Modifier pour reprendre cette facture achat.</div> : null}

                      <fieldset className="document-readonly-fieldset" disabled={isPurchaseReadOnlyView}>
                        <div className="document-header-grid">
                          <div className="panel compact-panel">
                            <p className="eyebrow">Achat fournisseur</p>
                            <h3>Facture Achat</h3>
                            <div className="form-grid">
                              <label className="field compact-field">
                                <span>Numero</span>
                                <input readOnly value="Nouvel achat" />
                              </label>
                              <label className="field compact-field">
                                <span>Date</span>
                                <input type="date" value={purchaseForm.issueDate} onChange={(event) => setPurchaseForm({ ...purchaseForm, issueDate: event.target.value })} />
                              </label>
                              <label className="field compact-field">
                                <span>Echeance</span>
                                <input type="date" value={purchaseForm.dueDate} onChange={(event) => setPurchaseForm({ ...purchaseForm, dueDate: event.target.value })} />
                              </label>
                              <label className="field compact-field">
                                <span>Etat</span>
                                <select value={purchaseForm.status} onChange={(event) => setPurchaseForm({ ...purchaseForm, status: event.target.value })}>
                                  <option value="DRAFT">Brouillon</option>
                                  <option value="POSTED">Validee</option>
                                </select>
                              </label>
                              <label className="field compact-field">
                                <span>Agent</span>
                                <input readOnly value={session.user.fullName} />
                              </label>
                            </div>
                          </div>

                          <div className="panel compact-panel document-party-panel">
                            <div className="document-party-grid">
                              <div className="selector-field">
                                <label className="field compact-field">
                                  <span>Fournisseur</span>
                                  <select value={purchaseForm.supplierId} onChange={(event) => setPurchaseForm({ ...purchaseForm, supplierId: event.target.value })}>
                                    <option value="">Select</option>
                                    {suppliers.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.companyName}</option>)}
                                  </select>
                                </label>
                                <button className="field-icon-button" type="button" title="Recherche fournisseur" onClick={() => { setSelectorSearch(""); setSelectorModal("purchase-supplier"); }}>
                                  <Icon name="search" />
                                </button>
                              </div>
                              <div className="selector-field">
                                <label className="field compact-field">
                                  <span>Depot</span>
                                  <select value={purchaseForm.warehouseId} onChange={(event) => setPurchaseForm({ ...purchaseForm, warehouseId: event.target.value })}>
                                    <option value="">Select</option>
                                    {warehouses.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}
                                  </select>
                                </label>
                                <button className="field-icon-button" type="button" title="Recherche depot" onClick={() => { setSelectorSearch(""); setSelectorModal("purchase-warehouse"); }}>
                                  <Icon name="search" />
                                </button>
                              </div>
                            </div>
                            <div className="document-party-summary">
                              <span>Code: {purchaseCurrentSupplier?.code ?? "-"}</span>
                              <strong>{purchaseCurrentSupplier?.companyName ?? "Aucun fournisseur"}</strong>
                              <span>{purchaseCurrentSupplier?.address ?? "Adresse non renseignee"}</span>
                              <span>{purchaseCurrentSupplier?.city ?? "Tunisie"}</span>
                              <span>M.F: {purchaseCurrentSupplier?.taxRegistration ?? companyProfile?.taxRegistration ?? "-"}</span>
                              <span>Solde: {money(purchaseCurrentSupplier?.currentBalance ?? 0)}</span>
                              <span>Depot: {purchaseCurrentWarehouse?.name ?? "Non choisi"}</span>
                            </div>
                          </div>
                        </div>

                        <div className="document-strip">
                          <div><span>Numero</span><strong>Nouvel achat</strong></div>
                          <div><span>Total Brut</span><strong>{money(purchaseGrossAmount)}</strong></div>
                          <div><span>TVA</span><strong>{money(purchaseTaxAmount)}</strong></div>
                          <div><span>Net</span><strong>{money(purchaseNetAmount)}</strong></div>
                        </div>

                        <div className="document-overview-band">
                          <div className="document-overview-chip">
                            <span>Fournisseur</span>
                            <strong>{purchaseCurrentSupplier?.companyName ?? "Aucun fournisseur"}</strong>
                          </div>
                          <div className="document-overview-chip">
                            <span>Depot actif</span>
                            <strong>{purchaseCurrentWarehouse?.name ?? "Non choisi"}</strong>
                          </div>
                          <div className="document-overview-chip">
                            <span>Lignes</span>
                            <strong>{purchaseDistinctProducts} article(s)</strong>
                          </div>
                          <div className="document-overview-chip">
                            <span>Quantite totale</span>
                            <strong>{purchaseTotalQuantity}</strong>
                          </div>
                        </div>

                        <div className="document-finance-grid">
                          <article className="document-finance-panel">
                            <div className="document-finance-head">
                              <span>Finance</span>
                              <strong>Calcul achat</strong>
                            </div>
                            <div className="document-finance-body">
                              <div><span>Total Brut</span><strong>{money(purchaseGrossAmount)}</strong></div>
                              <div><span>Total Remises</span><strong>{money(purchaseDiscountAmount)}</strong></div>
                              <div><span>Total HTVA</span><strong>{money(purchaseSubtotal)}</strong></div>
                              <div><span>Total TVA</span><strong>{money(purchaseTaxAmount)}</strong></div>
                              <div><span>Total TTC</span><strong>{money(purchaseNetAmount)}</strong></div>
                            </div>
                          </article>
                          <article className="document-finance-panel compact-tax-panel">
                            <div className="document-finance-head">
                              <span>TVA</span>
                              <strong>Ventilation achat</strong>
                            </div>
                            <div className="table-wrap compact-finance-table">
                              <table>
                                <thead><tr><th>Taux</th><th>Assiette</th><th>Montant TVA</th></tr></thead>
                                <tbody>
                                  {purchaseTaxBreakdown.map((row) => (
                                    <tr key={`purchase-tax-top-${row.rate}`}>
                                      <td>{row.rate.toFixed(0)}%</td>
                                      <td>{money(row.baseAmount)}</td>
                                      <td>{money(row.taxAmount)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <div className="document-finance-foot">
                              <span>Taux moyen: {purchaseAverageTaxRate.toFixed(2)}%</span>
                              <span>Solde fournisseur: {money(purchaseCurrentSupplier?.currentBalance ?? 0)}</span>
                            </div>
                          </article>
                        </div>

                        <div className="document-entry-grid">
                          <div className="line-action-panel">
                            <button type="button" title="Ajouter ligne" onClick={() => setPurchaseForm({ ...purchaseForm, items: [...purchaseForm.items, { ...emptyInvoiceLine }] })}><Icon name="add-line" /></button>
                            <button type="button" title="Supprimer ligne" disabled={purchaseForm.items.length <= 1} onClick={() => {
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
                            }}><Icon name="remove-line" /></button>
                            <button type="button" title="Recherche article" onClick={() => openPurchaseProductSelector(purchaseSelectedLineIndex)}><Icon name="search" /></button>
                            <button type="button" title="Appliquer remise" onClick={() => updatePurchaseLine(purchaseSelectedLineIndex, "discountAmount", String(Number(purchaseForm.items[purchaseSelectedLineIndex]?.discountAmount || 0) + 1))}><Icon name="discount" /></button>
                            <button type="button" title="Changer TVA" onClick={() => updatePurchaseLine(purchaseSelectedLineIndex, "taxRate", String(nextDeliveryTaxRate(Number(purchaseForm.items[purchaseSelectedLineIndex]?.taxRate || 0))))}><Icon name="tax" /></button>
                            <button type="button" title={`Conditionnement: ${purchaseLineDiagnostics[purchaseSelectedLineIndex]?.packaging ?? "-"}`} disabled><Icon name="package" /></button>
                          </div>

                          <div className="table-wrap dense-entry-wrap">
                            <table className="dense-entry-table">
                              <thead>
                                <tr>
                                  <th>N</th>
                                  <th>Code Article</th>
                                  <th>Designation</th>
                                  <th>Depot</th>
                                  <th>Qte</th>
                                  <th>En Stock</th>
                                  <th>Prix U.HT</th>
                                  <th>Remise</th>
                                  <th>TVA%</th>
                                  <th>P.U.TTC</th>
                                  <th>Prix Total HT</th>
                                  <th></th>
                                </tr>
                              </thead>
                              <tbody>
                                {purchaseForm.items.map((line, index) => {
                                  const product = products.find((item) => item.id === line.productId) ?? null;
                                  const diagnostics = purchaseLineDiagnostics[index];
                                  const quantity = Number(line.quantity || 0);
                                  const unitPrice = Number(line.unitPrice || 0);
                                  const discount = Number(line.discountAmount || 0);
                                  const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
                                  const lineTotal = Math.max(quantity * unitPrice - discount, 0);

                                  return (
                                    <tr key={`purchase-line-${index}`} className={purchaseSelectedLineIndex === index ? "table-row-active" : ""} onClick={() => setPurchaseSelectedLineIndex(index)}>
                                      <td className="line-number-cell">{index + 1}</td>
                                      <td>
                                        <div className="line-code-cell">
                                          <input
                                            ref={(element) => {
                                              purchaseCodeRefs.current[index] = element;
                                            }}
                                            className="dense-code-input"
                                            value={line.entryCode}
                                            onFocus={() => setPurchaseSelectedLineIndex(index)}
                                            onChange={(event) => updatePurchaseLine(index, "entryCode", event.target.value.toUpperCase())}
                                            onBlur={() => applyProductCodeToPurchaseLine(index)}
                                            onKeyDown={(event) => {
                                              if (event.key === "Enter") {
                                                event.preventDefault();
                                                applyProductCodeToPurchaseLine(index);
                                              }
                                            }}
                                            placeholder="Code / barcode"
                                          />
                                          <button className="field-icon-button line-search-button" type="button" title="Recherche article" onClick={() => openPurchaseProductSelector(index)}>
                                            <Icon name="search" />
                                          </button>
                                        </div>
                                      </td>
                                      <td>
                                        <div className="line-designation">
                                          <strong>{product ? product.name : "-"}</strong>
                                          <span>{product ? `${product.code}${product.barcode ? ` / ${product.barcode}` : ""}  |  ${diagnostics?.packaging ?? product.unitLabel}  |  Stock depot: ${diagnostics?.availableStock ?? 0}` : "Aucun article selectionne"}</span>
                                        </div>
                                      </td>
                                      <td>
                                        <input
                                          ref={(element) => {
                                            purchaseQuantityRefs.current[index] = element;
                                          }}
                                          className="dense-qty-input"
                                          type="number"
                                          value={line.quantity}
                                          onFocus={() => setPurchaseSelectedLineIndex(index)}
                                          onChange={(event) => updatePurchaseLine(index, "quantity", event.target.value)}
                                          onKeyDown={(event) => {
                                            if (event.key === "Enter") {
                                              event.preventDefault();
                                              commitPurchaseLine(index);
                                            }
                                            if (event.key === "Tab" && !event.shiftKey && Number(line.quantity || 0) > 0) {
                                              commitPurchaseLine(index);
                                            }
                                          }}
                                        />
                                      </td>
                                      <td>
                                        <input className="dense-qty-input" type="number" value={line.unitPrice} onFocus={() => setPurchaseSelectedLineIndex(index)} onChange={(event) => updatePurchaseLine(index, "unitPrice", event.target.value)} onKeyDown={(event) => {
                                          if (event.key === "Enter") {
                                            event.preventDefault();
                                            focusPurchaseQuantity(index);
                                          }
                                        }} />
                                      </td>
                                      <td>
                                        <input className="dense-qty-input" type="number" value={line.discountAmount} onFocus={() => setPurchaseSelectedLineIndex(index)} onChange={(event) => updatePurchaseLine(index, "discountAmount", event.target.value)} onKeyDown={(event) => {
                                          if (event.key === "Enter") {
                                            event.preventDefault();
                                            commitPurchaseLine(index);
                                          }
                                        }} />
                                      </td>
                                      <td>{money(unitHt)}</td>
                                      <td>{money(lineTotal)}</td>
                                      <td>
                                        {purchaseForm.items.length > 1 ? <button className="button ghost compact-button" type="button" onClick={() => {
                                          setPurchaseForm((current) => ({
                                            ...current,
                                            items: current.items.filter((_, lineIndex) => lineIndex !== index),
                                          }));
                                          const nextIndex = Math.max(0, Math.min(index - 1, purchaseForm.items.length - 2));
                                          setPurchaseSelectedLineIndex(nextIndex);
                                          focusPurchaseCode(nextIndex);
                                        }}>X</button> : null}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        <div className="document-main-actions">
                          <button className="button secondary" type="button" onClick={startNewPurchaseEditorLocal}><Icon name="new" />Nouveau</button>
                          {isPurchaseReadOnlyView ? (
                            <button className="button primary" type="button" onClick={() => route.entityId ? openPurchaseInvoiceOperation(route.entityId, { mode: "edit", separateWindow: false }) : undefined}><Icon name="edit" />Modifier</button>
                          ) : (
                            <button className="button primary" disabled={!canSubmitPurchase} type="button" onClick={() => void mutate(
                              () => submitPurchaseInvoice(purchaseForm.status),
                              purchaseForm.status === "DRAFT" ? "Brouillon achat enregistre" : "Facture achat enregistree", ["purchaseInvoices", "suppliers", "stockLevels", "stockMovements", "accountLedger", "dashboard"],
                            )}><Icon name="save" />Enregistrer</button>
                          )}
                        </div>
                        <label className="field">
                          <span>Commentaire</span>
                          <textarea value={purchaseForm.notes} onChange={(event) => setPurchaseForm({ ...purchaseForm, notes: event.target.value })} rows={3} />
                        </label>

                        <section className="content-grid document-bottom-grid">
                          <article className="panel">
                            <p className="eyebrow">Detail TVA</p>
                            <h3>Ventilation achat</h3>
                            <div className="table-wrap">
                              <table>
                                <thead><tr><th>Taux TVA</th><th>Mt HT</th><th>Mt TVA</th></tr></thead>
                                <tbody>
                                  {purchaseTaxBreakdown.map((row) => (
                                    <tr key={`purchase-tax-${row.rate}`}>
                                      <td>{row.rate.toFixed(2)}%</td>
                                      <td>{money(row.baseAmount)}</td>
                                      <td>{money(row.taxAmount)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </article>
                          <article className="panel">
                            <p className="eyebrow">Totaux</p>
                            <h3>Synthese achat</h3>
                            <div className="totals-box">
                              <div><span>Tot Brut</span><strong>{money(purchaseGrossAmount)}</strong></div>
                              <div><span>Tot Remise</span><strong>{money(purchaseDiscountAmount)}</strong></div>
                              <div><span>Tot HT</span><strong>{money(purchaseSubtotal)}</strong></div>
                              <div><span>Tot TVA</span><strong>{money(purchaseTaxAmount)}</strong></div>
                              <div className="totals-net"><span>Net</span><strong>{money(purchaseNetAmount)}</strong></div>
                            </div>
                          </article>
                        </section>
                      </fieldset>
                    </article>
                  </section>
                ) : (
                  <section className="section-overview">
                    <article className="panel table-panel">
                      <div className="panel-heading">
                        <div><p className="eyebrow">Purchases</p><h3>Supplier invoices</h3></div>
                        <div className="workspace-actions">
                          <input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" />
                          <button className="button secondary compact-button" type="button" onClick={() => openNewPurchaseEditor()}><Icon name="new" />Nouveau</button>
                        </div>
                      </div>
                      <div className="table-wrap">
                        <table><thead><tr><th>Invoice</th><th>Supplier</th><th>Date</th><th>Total</th><th>Paid</th><th>Etat</th><th>Paiement</th><th>Actions</th><th>Document</th></tr></thead><tbody>
                          {filteredPurchaseInvoices.map((item) => <tr key={item.id} className={purchaseContextMenu?.invoiceId === item.id ? "table-row-active" : ""} onContextMenu={(event) => openPurchaseContextMenu(item, event)}><td><button className="inline-link-button" type="button" onClick={() => openPurchaseInvoiceOperation(item.id, { mode: "view", separateWindow: true })}>{item.invoiceNumber}</button></td><td>{item.supplierName}</td><td>{new Date(item.issueDate).toLocaleDateString()}</td><td>{money(item.totalAmount)}</td><td>{money(item.paidAmount)}</td><td><span className={`status-chip ${item.status.toLowerCase()}`}>{item.status}</span></td><td>{item.paymentStatus}</td><td>{item.status === "DRAFT" ? <button type="button" onClick={() => void mutate(async () => { await api.validatePurchaseInvoice(item.id); }, "Facture achat validee", ["purchaseInvoices", "suppliers", "stockLevels", "stockMovements", "accountLedger", "dashboard"])}>Valider</button> : <span>-</span>}</td><td><button className="inline-link-button" type="button" onClick={() => openPurchaseInvoiceOperation(item.id, { mode: "view", separateWindow: true, preview: true })}>PDF</button></td></tr>)}
                        </tbody></table>
                      </div>
                    </article>
                  </section>
                )
              ) : null}

              {active === "sales" ? (
                isStandaloneSalesWindow ? (
                  <section className="module-grid">
                    <article className="panel table-panel">
                      <div className="document-toolbar">
                        <button className="toolbar-icon" type="button" onClick={startNewSalesEditorLocal}><Icon name="new" /></button>
                        {isSalesReadOnlyView ? (
                          <button
                            className="toolbar-icon"
                            type="button"
                            title="Modifier facture vente"
                            onClick={() => route.entityId ? openSalesInvoiceOperation(route.entityId, { mode: "edit", separateWindow: false }) : undefined}
                          >
                            <Icon name="edit" />
                          </button>
                        ) : (
                          <button className="toolbar-icon" type="button" disabled={!canSubmitSales} onClick={() => void mutate(
                            () => submitSalesInvoice(salesForm.status),
                            salesForm.status === "DRAFT" ? "Brouillon vente enregistre" : "Facture vente enregistree", ["salesInvoices", "clients", "stockLevels", "stockMovements", "accountLedger", "dashboard"],
                          )}><Icon name="save" /></button>
                        )}
                        <button className="toolbar-icon" type="button" disabled={isSalesReadOnlyView || salesForm.items.length <= 1} onClick={() => {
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
                        }}><Icon name="delete" /></button>
                        <div className="toolbar-search">
                          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Recherche vente, client, numero" />
                        </div>
                        <button className="toolbar-icon" type="button" title="Apercu impression" disabled={!route.entityId} onClick={() => route.entityId ? openInternalPreview({ kind: "sales-invoice", id: route.entityId }) : undefined}><Icon name="print" /></button>
                      </div>

                      {isSalesReadOnlyView ? <div className="read-only-banner">Mode consultation. Utilisez Modifier pour reprendre cette facture vente.</div> : null}

                      <fieldset className="document-readonly-fieldset" disabled={isSalesReadOnlyView}>
                        <div className="document-header-grid">
                          <div className="panel compact-panel">
                            <p className="eyebrow">Facture vente</p>
                            <h3>Facture grossiste</h3>
                            <div className="form-grid">
                              <label className="field compact-field">
                                <span>Numero</span>
                                <input readOnly value="Nouvelle facture" />
                              </label>
                              <label className="field compact-field">
                                <span>Date</span>
                                <input type="date" value={salesForm.issueDate} onChange={(event) => setSalesForm({ ...salesForm, issueDate: event.target.value })} />
                              </label>
                              <label className="field compact-field">
                                <span>Echeance</span>
                                <input type="date" value={salesForm.dueDate} onChange={(event) => setSalesForm({ ...salesForm, dueDate: event.target.value })} />
                              </label>
                              <label className="field compact-field">
                                <span>Etat</span>
                                <select value={salesForm.status} onChange={(event) => setSalesForm({ ...salesForm, status: event.target.value })}>
                                  <option value="DRAFT">Brouillon</option>
                                  <option value="POSTED">Validee</option>
                                </select>
                              </label>
                              <label className="field compact-field">
                                <span>Agent</span>
                                <input readOnly value={session.user.fullName} />
                              </label>
                            </div>
                          </div>

                          <div className="panel compact-panel document-party-panel">
                            <div className="document-party-grid">
                              <div className="selector-field">
                                <label className="field compact-field">
                                  <span>Client</span>
                                  <select value={salesForm.clientId} onChange={(event) => setSalesForm({ ...salesForm, clientId: event.target.value })}>
                                    <option value="">Select</option>
                                    {clients.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.companyName}</option>)}
                                  </select>
                                </label>
                                <button className="field-icon-button" type="button" title="Recherche client" onClick={() => { setSelectorSearch(""); setSelectorModal("sales-client"); }}>
                                  <Icon name="search" />
                                </button>
                              </div>
                              <div className="selector-field">
                                <label className="field compact-field">
                                  <span>Depot</span>
                                  <select value={salesForm.warehouseId} onChange={(event) => setSalesForm({ ...salesForm, warehouseId: event.target.value })}>
                                    <option value="">Select</option>
                                    {warehouses.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}
                                  </select>
                                </label>
                                <button className="field-icon-button" type="button" title="Recherche depot" onClick={() => { setSelectorSearch(""); setSelectorModal("sales-warehouse"); }}>
                                  <Icon name="search" />
                                </button>
                              </div>
                            </div>
                            <div className="document-party-summary">
                              <span>Code: {salesCurrentClient?.code ?? "-"}</span>
                              <strong>{salesCurrentClient?.companyName ?? "Aucun client"}</strong>
                              <span>{salesCurrentClient?.address ?? "Adresse non renseignee"}</span>
                              <span>{salesCurrentClient?.city ?? "Tunisie"}</span>
                              <span>M.F: {salesCurrentClient?.taxRegistration ?? companyProfile?.taxRegistration ?? "-"}</span>
                              <span>Solde: {money(salesCurrentClient?.currentBalance ?? 0)}</span>
                              <span className={salesCurrentClient && salesCurrentClient.currentBalance > salesCurrentClient.creditLimit ? "warning-text" : undefined}>Encours: {money(Math.max((salesCurrentClient?.creditLimit ?? 0) - (salesCurrentClient?.currentBalance ?? 0), 0))}</span>
                              <span>Depot: {salesCurrentWarehouse?.name ?? "Non choisi"}</span>
                              {salesCurrentClient && salesCurrentClient.currentBalance > salesCurrentClient.creditLimit ? <span className="warning-text">Attention: limite credit depassee</span> : null}
                            </div>
                          </div>
                        </div>

                        <div className="document-strip">
                          <div><span>Numero</span><strong>Nouvelle facture</strong></div>
                          <div><span>Total Brut</span><strong>{money(salesGrossAmount)}</strong></div>
                          <div><span>TVA</span><strong>{money(salesTaxAmount)}</strong></div>
                          <div><span>Net</span><strong>{money(salesNetAmount)}</strong></div>
                        </div>

                        <div className="document-overview-band">
                          <div className="document-overview-chip">
                            <span>Client</span>
                            <strong>{salesCurrentClient?.companyName ?? "Aucun client"}</strong>
                          </div>
                          <div className="document-overview-chip">
                            <span>Depot actif</span>
                            <strong>{salesCurrentWarehouse?.name ?? "Non choisi"}</strong>
                          </div>
                          <div className="document-overview-chip">
                            <span>Lignes</span>
                            <strong>{salesDistinctProducts} article(s)</strong>
                          </div>
                          <div className={`document-overview-chip ${hasSalesStockShortage ? "warning" : "success"}`}>
                            <span>Encours disponible</span>
                            <strong>{money(salesCreditHeadroom)}</strong>
                          </div>
                        </div>

                        <div className="document-finance-grid">
                          <article className="document-finance-panel">
                            <div className="document-finance-head">
                              <span>Finance</span>
                              <strong>Calcul vente</strong>
                            </div>
                            <div className="document-finance-body">
                              <div><span>Total Brut</span><strong>{money(salesGrossAmount)}</strong></div>
                              <div><span>Total Remises</span><strong>{money(salesDiscountAmount)}</strong></div>
                              <div><span>Total HTVA</span><strong>{money(salesSubtotal)}</strong></div>
                              <div><span>Total TVA</span><strong>{money(salesTaxAmount)}</strong></div>
                              <div><span>Total TTC</span><strong>{money(salesNetAmount)}</strong></div>
                              <div><span>Articles</span><strong>{salesDistinctProducts}</strong></div>
                              <div><span>Quantite totale</span><strong>{salesTotalQuantity}</strong></div>
                              <div><span>Depot</span><strong>{salesCurrentWarehouse?.code ?? "-"}</strong></div>
                              <div><span>Client solde</span><strong>{money(salesCurrentClient?.currentBalance ?? 0)}</strong></div>
                              <div><span>Ruptures</span><strong className={hasSalesStockShortage ? "warning-text" : undefined}>{salesLineDiagnostics.filter((line) => line.stockShortage).length}</strong></div>
                            </div>
                          </article>
                          <article className="document-finance-panel compact-tax-panel">
                            <div className="document-finance-head">
                              <span>TVA</span>
                              <strong>Ventilation vente</strong>
                            </div>
                            <div className="table-wrap compact-finance-table">
                              <table>
                                <thead><tr><th>Taux</th><th>Assiette</th><th>Montant TVA</th></tr></thead>
                                <tbody>
                                  {salesTaxBreakdown.map((row) => (
                                    <tr key={`sales-tax-top-${row.rate}`}>
                                      <td>{row.rate.toFixed(0)}%</td>
                                      <td>{money(row.baseAmount)}</td>
                                      <td>{money(row.taxAmount)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <div className="document-finance-foot">
                              <span>Taux moyen: {salesAverageTaxRate.toFixed(2)}%</span>
                              <span>Credit dispo: {money(salesCreditHeadroom)}</span>
                            </div>
                          </article>
                        </div>

                        <div className="document-entry-grid">
                          <div className="line-action-panel">
                            <button type="button" title="Ajouter ligne" onClick={() => setSalesForm({ ...salesForm, items: [...salesForm.items, { ...emptyInvoiceLine }] })}><Icon name="add-line" /></button>
                            <button type="button" title="Supprimer ligne" disabled={salesForm.items.length <= 1} onClick={() => {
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
                            }}><Icon name="remove-line" /></button>
                            <button type="button" title="Recherche article" onClick={() => openSalesProductSelector(salesSelectedLineIndex)}><Icon name="search" /></button>
                            <button type="button" title="Appliquer remise" onClick={() => updateSalesLine(salesSelectedLineIndex, "discountAmount", String(Number(salesForm.items[salesSelectedLineIndex]?.discountAmount || 0) + 1))}><Icon name="discount" /></button>
                            <button type="button" title="Changer TVA" onClick={() => updateSalesLine(salesSelectedLineIndex, "taxRate", String(nextDeliveryTaxRate(Number(salesForm.items[salesSelectedLineIndex]?.taxRate || 0))))}><Icon name="tax" /></button>
                            <button type="button" title={`Conditionnement: ${salesLineDiagnostics[salesSelectedLineIndex]?.packaging ?? "-"}`} disabled><Icon name="package" /></button>
                          </div>

                          <div className="table-wrap dense-entry-wrap">
                            <table className="dense-entry-table">
                              <thead>
                                <tr>
                                  <th>N</th>
                                  <th>Code Article</th>
                                  <th>Designation</th>
                                  <th>Qte</th>
                                  <th>Prix Unit Brut</th>
                                  <th>Remise</th>
                                  <th>Prix Unit HT</th>
                                  <th>Prix Total HT</th>
                                  <th></th>
                                </tr>
                              </thead>
                              <tbody>
                                {salesForm.items.map((line, index) => {
                                  const product = products.find((item) => item.id === line.productId) ?? null;
                                  const diagnostics = salesLineDiagnostics[index];
                                  const quantity = Number(line.quantity || 0);
                                  const unitPrice = Number(line.unitPrice || 0);
                                  const discount = Number(line.discountAmount || 0);
                                  const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
                                  const lineTotal = Math.max(quantity * unitPrice - discount, 0);

                                  return (
                                    <tr key={`sales-line-${index}`} className={`${salesSelectedLineIndex === index ? "table-row-active" : ""}${diagnostics?.stockShortage ? " table-row-warning" : ""}`} onClick={() => setSalesSelectedLineIndex(index)}>
                                      <td className="line-number-cell">{index + 1}</td>
                                      <td>
                                        <div className="line-code-cell">
                                          <input
                                            ref={(element) => {
                                              salesCodeRefs.current[index] = element;
                                            }}
                                            className="dense-code-input"
                                            value={line.entryCode}
                                            onFocus={() => setSalesSelectedLineIndex(index)}
                                            onChange={(event) => updateSalesLine(index, "entryCode", event.target.value.toUpperCase())}
                                            onBlur={() => applyProductCodeToSalesLine(index)}
                                            onKeyDown={(event) => {
                                              if (event.key === "Enter") {
                                                event.preventDefault();
                                                applyProductCodeToSalesLine(index);
                                              }
                                            }}
                                            placeholder="Code / barcode"
                                          />
                                          <button className="field-icon-button line-search-button" type="button" title="Recherche article" onClick={() => openSalesProductSelector(index)}>
                                            <Icon name="search" />
                                          </button>
                                        </div>
                                      </td>
                                      <td>
                                        <div className="line-designation">
                                          <strong>{product ? product.name : "-"}</strong>
                                          <span>{product ? `${product.code}${product.barcode ? ` / ${product.barcode}` : ""}  |  ${diagnostics?.packaging ?? product.unitLabel}  |  Stock depot: ${diagnostics?.availableStock ?? 0}` : "Aucun article selectionne"}</span>
                                        </div>
                                      </td>
                                      <td>
                                        <input
                                          ref={(element) => {
                                            salesQuantityRefs.current[index] = element;
                                          }}
                                          className="dense-qty-input"
                                          type="number"
                                          value={line.quantity}
                                          onFocus={() => setSalesSelectedLineIndex(index)}
                                          onChange={(event) => updateSalesLine(index, "quantity", event.target.value)}
                                          onKeyDown={(event) => {
                                            if (event.key === "Enter") {
                                              event.preventDefault();
                                              commitSalesLine(index);
                                            }
                                            if (event.key === "Tab" && !event.shiftKey && Number(line.quantity || 0) > 0) {
                                              commitSalesLine(index);
                                            }
                                          }}
                                        />
                                      </td>
                                      <td>
                                        <input className="dense-qty-input" type="number" value={line.unitPrice} onFocus={() => setSalesSelectedLineIndex(index)} onChange={(event) => updateSalesLine(index, "unitPrice", event.target.value)} onKeyDown={(event) => {
                                          if (event.key === "Enter") {
                                            event.preventDefault();
                                            focusSalesQuantity(index);
                                          }
                                        }} />
                                      </td>
                                      <td>
                                        <input className="dense-qty-input" type="number" value={line.discountAmount} onFocus={() => setSalesSelectedLineIndex(index)} onChange={(event) => updateSalesLine(index, "discountAmount", event.target.value)} onKeyDown={(event) => {
                                          if (event.key === "Enter") {
                                            event.preventDefault();
                                            commitSalesLine(index);
                                          }
                                        }} />
                                      </td>
                                      <td>{money(unitHt)}</td>
                                      <td>{money(lineTotal)}</td>
                                      <td>
                                        {salesForm.items.length > 1 ? <button className="button ghost compact-button" type="button" onClick={() => {
                                          setSalesForm((current) => ({
                                            ...current,
                                            items: current.items.filter((_, lineIndex) => lineIndex !== index),
                                          }));
                                          const nextIndex = Math.max(0, Math.min(index - 1, salesForm.items.length - 2));
                                          setSalesSelectedLineIndex(nextIndex);
                                          focusSalesCode(nextIndex);
                                        }}>X</button> : null}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        <div className="document-main-actions">
                          <button className="button secondary" type="button" onClick={startNewSalesEditorLocal}><Icon name="new" />Nouveau</button>
                          {isSalesReadOnlyView ? (
                            <button className="button primary" type="button" onClick={() => route.entityId ? openSalesInvoiceOperation(route.entityId, { mode: "edit", separateWindow: false }) : undefined}><Icon name="edit" />Modifier</button>
                          ) : (
                            <button className="button primary" disabled={!canSubmitSales} type="button" onClick={() => void mutate(
                              () => submitSalesInvoice(salesForm.status),
                              salesForm.status === "DRAFT" ? "Brouillon vente enregistre" : "Facture vente enregistree", ["salesInvoices", "clients", "stockLevels", "stockMovements", "accountLedger", "dashboard"],
                            )}><Icon name="save" />Enregistrer</button>
                          )}
                          {route.entityId && salesForm.status === "POSTED" ? (
                            <button
                              className="button secondary"
                              type="button"
                              onClick={() => void mutate(async () => {
                                await generateCreditNoteFromSalesInvoice(route.entityId);
                              }, "Facture d'avoir generee", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}
                            >
                              <Icon name="invoice" />Generer Avoir
                            </button>
                          ) : null}
                        </div>
                        <label className="field">
                          <span>Commentaire</span>
                          <textarea value={salesForm.notes} onChange={(event) => setSalesForm({ ...salesForm, notes: event.target.value })} rows={3} />
                        </label>
                        {hasSalesStockShortage ? <p className="warning-text">{salesForm.status === "POSTED" ? "Stock insuffisant dans le depot selectionne. Validation bloquee tant que les quantites depassent le stock disponible." : "Stock insuffisant detecte dans le depot selectionne. Enregistrez en brouillon puis validez apres reapprovisionnement."}</p> : null}

                        <section className="content-grid document-bottom-grid">
                          <article className="panel">
                            <p className="eyebrow">Detail TVA</p>
                            <h3>Ventilation vente</h3>
                            <div className="table-wrap">
                              <table>
                                <thead><tr><th>Taux TVA</th><th>Mt HT</th><th>Mt TVA</th></tr></thead>
                                <tbody>
                                  {salesTaxBreakdown.map((row) => (
                                    <tr key={`sales-tax-${row.rate}`}>
                                      <td>{row.rate.toFixed(2)}%</td>
                                      <td>{money(row.baseAmount)}</td>
                                      <td>{money(row.taxAmount)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </article>
                          <article className="panel">
                            <p className="eyebrow">Totaux</p>
                            <h3>Synthese facture</h3>
                            <div className="totals-box">
                              <div><span>Tot Brut</span><strong>{money(salesGrossAmount)}</strong></div>
                              <div><span>Tot Remise</span><strong>{money(salesDiscountAmount)}</strong></div>
                              <div><span>Tot HT</span><strong>{money(salesSubtotal)}</strong></div>
                              <div><span>Tot TVA</span><strong>{money(salesTaxAmount)}</strong></div>
                              <div><span>Timbre</span><strong>{fiscalSettings?.stampDutyEnabled ? money(Number(fiscalSettings.stampDutyAmount)) : money(0)}</strong></div>
                              <div className="totals-net"><span>Net</span><strong>{money(salesNetAmount)}</strong></div>
                            </div>
                          </article>
                        </section>
                      </fieldset>
                    </article>
                  </section>
                ) : (
                  <section className="section-overview">
                    <article className="panel table-panel">
                      <div className="panel-heading">
                        <div><p className="eyebrow">Sales</p><h3>Client invoices</h3></div>
                        <div className="workspace-actions">
                          <input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" />
                          <button className="button secondary compact-button" type="button" onClick={() => openNewSalesEditor()}><Icon name="new" />Nouveau</button>
                        </div>
                      </div>
                      <div className="table-wrap">
                        <table><thead><tr><th>Invoice</th><th>Client</th><th>Date</th><th>Total</th><th>Paid</th><th>Etat</th><th>Paiement</th><th>Delivery</th><th>Actions</th><th>Document</th></tr></thead><tbody>
                          {filteredSalesInvoices.map((item) => <tr key={item.id} className={salesContextMenu?.invoiceId === item.id ? "table-row-active" : ""} onContextMenu={(event) => openSalesContextMenu(item, event)}><td><button className="inline-link-button" type="button" onClick={() => openSalesInvoiceOperation(item.id, { mode: "view", separateWindow: true })}>{item.invoiceNumber}</button></td><td>{item.clientName}</td><td>{new Date(item.issueDate).toLocaleDateString()}</td><td>{money(item.totalAmount)}</td><td>{money(item.paidAmount)}</td><td><span className={`status-chip ${item.status.toLowerCase()}`}>{item.status}</span></td><td>{item.paymentStatus}</td><td>{item.deliveryStatus}</td><td>{item.status === "DRAFT" ? <button type="button" onClick={() => void mutate(async () => { await api.validateSalesInvoice(item.id); }, "Facture vente validee", ["salesInvoices", "clients", "stockLevels", "stockMovements", "accountLedger", "dashboard"])}>Valider</button> : <span>-</span>}</td><td><button className="inline-link-button" type="button" onClick={() => openSalesInvoiceOperation(item.id, { mode: "view", separateWindow: true, preview: true })}>PDF</button></td></tr>)}
                        </tbody></table>
                      </div>
                    </article>
                  </section>
                )
              ) : null}

              {active === "payments" ? (
                <section className="module-grid payments-grid">
                  <article className="panel payments-summary-panel">
                    <div className="panel-heading">
                      <div>
                        <p className="eyebrow">Reglements</p>
                        <h3>Situation financiere en temps reel</h3>
                      </div>
                    </div>
                    <div className="payments-kpi-grid">
                      <div className="payments-kpi-card">
                        <span>Encours clients</span>
                        <strong>{money(totalReceivablesOpen)}</strong>
                        <small>{openSalesInvoices.length} factures ouvertes</small>
                      </div>
                      <div className="payments-kpi-card">
                        <span>Dettes fournisseurs</span>
                        <strong>{money(totalPayablesOpen)}</strong>
                        <small>{openPurchaseInvoices.length} factures ouvertes</small>
                      </div>
                      <div className="payments-kpi-card">
                        <span>Recettes du mois</span>
                        <strong>{money(monthlyInboundAmount)}</strong>
                        <small>Reglements clients encaisses</small>
                      </div>
                      <div className="payments-kpi-card">
                        <span>Decaissements du mois</span>
                        <strong>{money(monthlyOutboundAmount)}</strong>
                        <small>Reglements fournisseurs payes</small>
                      </div>
                    </div>
                  </article>

                  <article className="panel form-panel payments-form-panel">
                    <p className="eyebrow">Saisie Reglement</p>
                    <h3>Encaissement et decaissement</h3>
                    <div className={`payments-direction-banner ${paymentForm.direction.toLowerCase()}`}>
                      <strong>{paymentForm.direction === "INBOUND" ? "Encaissement client" : "Decaissement fournisseur"}</strong>
                      <span>{paymentForm.direction === "INBOUND" ? "Affectez un paiement client sur une ou plusieurs factures de vente." : "Affectez un paiement fournisseur sur une ou plusieurs factures d'achat."}</span>
                    </div>

                    <div className="form-grid">
                      <label className="field">
                        <span>Direction</span>
                        <select value={paymentForm.direction} onChange={(event) => setPaymentForm({ ...createPaymentForm(), direction: event.target.value })}>
                          <option value="INBOUND">Encaissement Client</option>
                          <option value="OUTBOUND">Paiement Fournisseur</option>
                        </select>
                      </label>
                      <label className="field">
                        <span>Mode de reglement</span>
                        <select value={paymentForm.paymentMethodId} onChange={(event) => setPaymentForm({ ...paymentForm, paymentMethodId: event.target.value })}>
                          <option value="">Selectionner</option>
                          {paymentMethods.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                      </label>

                      {paymentForm.direction === "INBOUND" ? (
                        <>
                          <label className="field">
                            <span>Client</span>
                            <select value={paymentForm.clientId} onChange={(event) => setPaymentForm({ ...paymentForm, clientId: event.target.value, salesInvoiceId: "" })}>
                              <option value="">Selectionner</option>
                              {clients.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.companyName}</option>)}
                            </select>
                          </label>
                          <label className="field">
                            <span>Facture vente</span>
                            <select value={paymentForm.salesInvoiceId} onChange={(event) => {
                              const invoiceId = event.target.value;
                              const invoice = selectedInboundClientInvoices.find((item) => item.id === invoiceId);
                              setPaymentForm({
                                ...paymentForm,
                                salesInvoiceId: invoiceId,
                                amount: invoice ? String(invoice.balanceDue) : paymentForm.amount,
                              });
                            }}>
                              <option value="">Non specifiee</option>
                              {selectedInboundClientInvoices.map((item) => <option key={item.id} value={item.id}>{item.invoiceNumber} - Reste {money(item.balanceDue)}</option>)}
                            </select>
                          </label>
                        </>
                      ) : (
                        <>
                          <label className="field">
                            <span>Fournisseur</span>
                            <select value={paymentForm.supplierId} onChange={(event) => setPaymentForm({ ...paymentForm, supplierId: event.target.value, purchaseInvoiceId: "" })}>
                              <option value="">Selectionner</option>
                              {suppliers.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.companyName}</option>)}
                            </select>
                          </label>
                          <label className="field">
                            <span>Facture achat</span>
                            <select value={paymentForm.purchaseInvoiceId} onChange={(event) => {
                              const invoiceId = event.target.value;
                              const invoice = selectedOutboundSupplierInvoices.find((item) => item.id === invoiceId);
                              setPaymentForm({
                                ...paymentForm,
                                purchaseInvoiceId: invoiceId,
                                amount: invoice ? String(invoice.balanceDue) : paymentForm.amount,
                              });
                            }}>
                              <option value="">Non specifiee</option>
                              {selectedOutboundSupplierInvoices.map((item) => <option key={item.id} value={item.id}>{item.invoiceNumber} - Reste {money(item.balanceDue)}</option>)}
                            </select>
                          </label>
                        </>
                      )}

                      <Field label="Date reglement" type="date" value={paymentForm.paymentDate} onChange={(value) => setPaymentForm({ ...paymentForm, paymentDate: value })} />
                      <Field label="Montant" type="number" value={paymentForm.amount} onChange={(value) => setPaymentForm({ ...paymentForm, amount: value })} />

                      <label className="field payment-notes-field">
                        <span>Note</span>
                        <textarea rows={2} value={paymentForm.notes} onChange={(event) => setPaymentForm({ ...paymentForm, notes: event.target.value })} placeholder="Reference cheque, banque, remarque..." />
                      </label>
                    </div>

                    <div className="payment-insights-grid">
                      <div className="payment-insight-card">
                        <span>Partie selectionnee</span>
                        <strong>{paymentForm.direction === "INBOUND" ? (selectedPaymentClient?.companyName ?? "Aucun client") : (selectedPaymentSupplier?.companyName ?? "Aucun fournisseur")}</strong>
                        <small>Solde compte: {money(selectedPaymentPartnerBalance)}</small>
                      </div>
                      <div className="payment-insight-card">
                        <span>Encours exploitable</span>
                        <strong>{money(selectedPaymentPartnerOutstanding)}</strong>
                        <small>{(paymentForm.direction === "INBOUND" ? selectedInboundClientInvoices : selectedOutboundSupplierInvoices).length} factures ouvertes</small>
                      </div>
                      <div className="payment-insight-card">
                        <span>Reference reglee</span>
                        <strong>{selectedPaymentInvoice?.invoiceNumber ?? "Aucune"}</strong>
                        <small>Reste: {money(selectedPaymentReferenceBalance)}</small>
                      </div>
                      <div className="payment-insight-card">
                        <span>Apres reglement</span>
                        <strong>{money(paymentRemainingAfterEntry)}</strong>
                        <small>{paymentWouldOverpay ? "Montant superieur au solde" : "Solde residuel estime"}</small>
                      </div>
                    </div>

                    <div className="payment-insights-grid payment-secondary-grid">
                      <div className="payment-insight-card">
                        <span>Factures ouvertes</span>
                        <strong>{selectedPaymentInvoiceCount}</strong>
                        <small>{paymentForm.direction === "INBOUND" ? "Ventes client a solder" : "Achats fournisseur a solder"}</small>
                      </div>
                      <div className="payment-insight-card">
                        <span>Plus ancienne echeance</span>
                        <strong>{selectedPaymentOldestDueDate ? new Date(selectedPaymentOldestDueDate).toLocaleDateString("fr-TN") : "-"}</strong>
                        <small>{selectedPaymentOldestDueDate ? "Priorite de reglement" : "Aucune echeance ouverte"}</small>
                      </div>
                    </div>

                    <div className="payment-amount-shortcuts">
                      <button className="button ghost compact-button" type="button" disabled={!selectedPaymentReferenceBalance} onClick={() => setPaymentForm({ ...paymentForm, amount: String(selectedPaymentReferenceBalance) })}>Solde reference</button>
                      <button className="button ghost compact-button" type="button" disabled={!selectedPaymentPartnerOutstanding} onClick={() => setPaymentForm({ ...paymentForm, amount: String(selectedPaymentPartnerOutstanding) })}>Tout l'encours</button>
                    </div>

                    {paymentWouldOverpay ? <p className="warning-text">Le montant saisi depasse le solde disponible ({money(selectedPaymentReferenceBalance)}).</p> : null}

                    <div className="payment-open-invoices-panel">
                      <div className="panel-heading compact-panel-heading">
                        <div>
                          <p className="eyebrow">Factures ouvertes</p>
                          <h3>{paymentForm.direction === "INBOUND" ? "References client a regler" : "References fournisseur a regler"}</h3>
                        </div>
                      </div>
                      <div className="table-wrap payment-open-invoices-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Facture</th>
                              <th>Date</th>
                              <th>Echeance</th>
                              <th>Total</th>
                              <th>Reste</th>
                              <th>Statut</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedPaymentInvoices.slice(0, 10).map((invoice) => (
                              <tr key={invoice.id} className={selectedPaymentInvoice?.id === invoice.id ? "table-row-active" : ""}>
                                <td>{invoice.invoiceNumber}</td>
                                <td>{new Date(invoice.issueDate).toLocaleDateString("fr-TN")}</td>
                                <td>{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString("fr-TN") : "-"}</td>
                                <td>{money(invoice.totalAmount)}</td>
                                <td>{money(invoice.balanceDue)}</td>
                                <td><span className={`status-chip ${invoice.paymentStatus.toLowerCase()}`}>{invoice.paymentStatus}</span></td>
                                <td className="row-actions">
                                  <button type="button" onClick={() => assignPaymentReference(invoice.id)}>Choisir</button>
                                  <button type="button" onClick={() => openSelectedPaymentReference(invoice.id)}>Ouvrir</button>
                                </td>
                              </tr>
                            ))}
                            {selectedPaymentInvoices.length === 0 ? (
                              <tr>
                                <td colSpan={7}>
                                  {paymentForm.direction === "INBOUND"
                                    ? "Aucune facture client ouverte pour ce reglement."
                                    : "Aucune facture fournisseur ouverte pour ce reglement."}
                                </td>
                              </tr>
                            ) : null}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="form-actions">
                      <button className="button primary" type="button" disabled={!canSubmitPayment} onClick={() => void mutate(async () => {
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
                      }, "Reglement enregistre", ["payments", "salesInvoices", "purchaseInvoices", "clients", "suppliers", "accountLedger", "dashboard"])}>Enregistrer le reglement</button>
                    </div>
                  </article>

                  <article className="panel table-panel payments-table-panel">
                    <div className="panel-heading">
                      <div>
                        <p className="eyebrow">Historique</p>
                        <h3>Journal des reglements</h3>
                      </div>
                      <input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Numero, partie, mode" />
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>No.</th>
                            <th>Type</th>
                            <th>Partie</th>
                            <th>Facture</th>
                            <th>Mode</th>
                            <th>Montant</th>
                            <th>Date</th>
                            <th>Recu</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredPayments.map((item) => {
                            const linkedInvoice = item.salesInvoiceId
                              ? salesInvoiceById.get(item.salesInvoiceId) ?? null
                              : item.purchaseInvoiceId
                                ? purchaseInvoiceById.get(item.purchaseInvoiceId) ?? null
                                : null;

                            return (
                              <tr key={item.id} className={paymentContextMenu?.paymentId === item.id ? "table-row-active" : ""} onContextMenu={(event) => openPaymentContextMenu(item, event)}>
                                <td>{item.paymentNumber}</td>
                                <td><span className={`status-chip ${item.direction === "INBOUND" ? "validated" : "cancelled"}`}>{item.direction === "INBOUND" ? "ENTREE" : "SORTIE"}</span></td>
                                <td>
                                  {item.clientId || item.supplierId ? (
                                    <button className="inline-link-button" type="button" onClick={() => openPaymentPartnerOperation(item)}>
                                      {item.clientName ?? item.supplierName ?? "-"}
                                    </button>
                                  ) : (
                                    item.clientName ?? item.supplierName ?? "-"
                                  )}
                                </td>
                                <td>
                                  {item.salesInvoiceId || item.purchaseInvoiceId ? (
                                    <button className="inline-link-button" type="button" onClick={() => openPaymentLinkedOperation(item)}>
                                      {item.salesInvoiceNumber ?? item.purchaseInvoiceNumber ?? "-"}
                                    </button>
                                  ) : (
                                    item.salesInvoiceNumber ?? item.purchaseInvoiceNumber ?? "-"
                                  )}
                                  {linkedInvoice ? <div className="table-subtle">Reste actuel: {money(linkedInvoice.balanceDue)}</div> : null}
                                </td>
                                <td>{item.paymentMethodName}</td>
                                <td>{money(item.amount)}</td>
                                <td>{new Date(item.paymentDate).toLocaleDateString()}</td>
                                <td><button className="inline-link-button" type="button" onClick={() => openPaymentOperation(item.id)}>PDF</button></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </article>
                </section>
              ) : null}

              {active === "documents" ? (
                <>
                  {!isStandaloneDocumentWindow ? (
                    <section className="panel delivery-note-registry-panel">
                      <div className="registry-toolbar">
                        <div>
                          <p className="eyebrow">Liste Bon de Livraison</p>
                          <h3>Registre BL</h3>
                        </div>
                        <div className="workspace-actions">
                          <button className="button secondary compact-button" type="button" onClick={() => openNewDocumentEditor("DELIVERY_NOTE")}><Icon name="new" />Nouveau BL</button>
                          <label className="field compact-field registry-search-field">
                            <span>Recherche</span>
                            <input value={deliveryNoteFilterForm.search} onChange={(event) => setDeliveryNoteFilterForm({ ...deliveryNoteFilterForm, search: event.target.value })} placeholder="Numero, client, depot, montant, statut" />
                          </label>
                          <label className="field compact-field">
                            <span>Du</span>
                            <input type="date" value={deliveryNoteFilterForm.dateFrom} onChange={(event) => setDeliveryNoteFilterForm({ ...deliveryNoteFilterForm, dateFrom: event.target.value })} />
                          </label>
                          <label className="field compact-field">
                            <span>Au</span>
                            <input type="date" value={deliveryNoteFilterForm.dateTo} onChange={(event) => setDeliveryNoteFilterForm({ ...deliveryNoteFilterForm, dateTo: event.target.value })} />
                          </label>
                          <button className="button secondary compact-button" type="button" onClick={() => setDeliveryNoteFilters(deliveryNoteFilterForm)}><Icon name="search" />Chercher</button>
                          <button className="button ghost compact-button" type="button" onClick={() => { const reset = createDeliveryNoteRegistryFilters(); setDeliveryNoteFilterForm(reset); setDeliveryNoteFilters(reset); }}><Icon name="cancel" />Reset</button>
                        </div>
                      </div>

                      <div className="registry-tabs">
                        {[
                          { key: "", label: "Tout" },
                          { key: "UNPAID", label: "Non regles" },
                          { key: "PARTIAL", label: "Part. regles" },
                          { key: "PAID", label: "Tot. regles" },
                        ].map((tab) => (
                          <button
                            key={tab.key || "all"}
                            type="button"
                            className={deliveryNoteFilterForm.settlementStatus === tab.key ? "tab-button active" : "tab-button"}
                            onClick={() => {
                              const next = { ...deliveryNoteFilterForm, settlementStatus: tab.key };
                              setDeliveryNoteFilterForm(next);
                              setDeliveryNoteFilters(next);
                            }}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="table-wrap">
                        <table className="registry-table">
                          <thead>
                            <tr>
                              {[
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
                              ].map(([field, label]) => (
                                <th key={field}>
                                  <button
                                    type="button"
                                    className="sort-header-button"
                                    onClick={() => {
                                      if (deliveryNoteSortField === field) {
                                        setDeliveryNoteSortDirection((current) => current === "asc" ? "desc" : "asc");
                                      } else {
                                        setDeliveryNoteSortField(field as typeof deliveryNoteSortField);
                                        setDeliveryNoteSortDirection(field === "issueDate" ? "desc" : "asc");
                                      }
                                    }}
                                  >
                                    {label}
                                  </button>
                                </th>
                              ))}
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sortedDeliveryNoteRegistryItems.map((item) => (
                              <tr key={item.id} className={documentContextMenu?.documentId === item.id ? "table-row-active" : ""} onContextMenu={(event) => openDocumentContextMenu(item, event)}>
                                <td>{item.documentNumber}</td>
                                <td>{new Date(item.issueDate).toLocaleDateString("fr-TN")}</td>
                                <td>{item.clientCode ?? "-"}</td>
                                <td>{item.clientName ?? "-"}</td>
                                <td>{money(item.subtotal)}</td>
                                <td>{money(item.taxAmount)}</td>
                                <td>{money(item.totalAmount)}</td>
                                <td>{item.dueDate ? new Date(item.dueDate).toLocaleDateString("fr-TN") : "-"}</td>
                                <td>{item.warehouseName ?? "-"}</td>
                                <td><span className={`status-chip ${item.status.toLowerCase()}`}>{item.status}</span></td>
                                <td className="registry-actions-cell">
                                  <div className="registry-actions">
                                    <button className="icon-action-button" type="button" title="Voir" onClick={() => void openBusinessDocument(item.id, { separateWindow: true, mode: "view" })}><Icon name="open" /></button>
                                    <button className="icon-action-button" type="button" title="Editer" onClick={() => void openBusinessDocument(item.id, { separateWindow: true, mode: "edit" })}><Icon name="edit" /></button>
                                    <button className="icon-action-button" type="button" title="Apercu impression" onClick={() => void openBusinessDocument(item.id, { preview: true, separateWindow: true, mode: "view" })}><Icon name="print" /></button>
                                    <button className="icon-action-button" type="button" title="Annuler" disabled={item.status !== "DRAFT"} onClick={() => item.status === "DRAFT" ? void mutate(async () => { await api.cancelBusinessDocument(item.id); }, "Bon de livraison annule", ["businessDocuments", "deliveryNoteRegistry", "dashboard"]) : undefined}><Icon name="cancel" /></button>
                                    <button className="icon-action-button" type="button" title="Generer facture" disabled={item.status !== "VALIDATED"} onClick={() => item.status === "VALIDATED" ? void mutate(async () => { const generated = await api.generateBusinessDocument(item.id, "SALES_INVOICE"); await openBusinessDocument(generated.id, { separateWindow: true, mode: "edit" }); }, "Facture generated", ["businessDocuments", "deliveryNoteRegistry", "dashboard"]) : undefined}><Icon name="invoice" /></button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {sortedDeliveryNoteRegistryItems.length === 0 ? <tr><td colSpan={11}>Aucun BL pour les filtres selectionnes.</td></tr> : null}
                          </tbody>
                          <tfoot>
                            <tr>
                              <td colSpan={4}>Nombre de documents: {deliveryNoteRegistry.totals.count}</td>
                              <td>{money(deliveryNoteRegistry.totals.subtotal)}</td>
                              <td>{money(deliveryNoteRegistry.totals.taxAmount)}</td>
                              <td>{money(deliveryNoteRegistry.totals.totalAmount)}</td>
                              <td colSpan={4}></td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </section>
                  ) : null}

                  {showDocumentEditor ? (
                    isStandaloneDocumentWindow ? (
                      <>
                        <section className="document-workspace standalone-document-workspace">
                          <article className="panel form-panel">
                            <div className="document-toolbar">
                              <button className="toolbar-icon" type="button" title="Nouveau document" onClick={() => openNewDocumentEditor("DELIVERY_NOTE")}><Icon name="new" /></button>
                              <button className="toolbar-icon" type="button" title="Enregistrer" disabled={documentEntryLocked} onClick={() => void mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Delivery note updated" : "Delivery note draft saved", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="save" /></button>
                              <button
                                className="toolbar-icon"
                                type="button"
                                title="Supprimer"
                                disabled={!selectedDocumentId || documentLocked}
                                onClick={() => selectedDocumentId && selectedDocument?.status === "DRAFT"
                                  ? void mutate(async () => {
                                    await api.deleteBusinessDocument(selectedDocumentId);
                                    closeDocumentEditor();
                                  }, "Draft document deleted", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])
                                  : undefined}
                              >
                                <Icon name="delete" />
                              </button>
                              <button className="toolbar-icon" type="button" title="Apercu impression" disabled={!selectedDocument} onClick={() => selectedDocument ? openInternalPreview({ kind: "business-document", id: selectedDocument.id }) : undefined}><Icon name="print" /></button>
                              <button className="toolbar-icon" type="button" title="Recherche document" onClick={() => setShowDocumentLookup(true)}><Icon name="search" /></button>
                              <div className="toolbar-search">
                                <input
                                  value={search}
                                  onChange={(event) => setSearch(event.target.value)}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter" && filteredBusinessDocuments[0]) {
                                      event.preventDefault();
                                      loadDocumentIntoEditor(filteredBusinessDocuments[0]);
                                    }
                                  }}
                                  placeholder="Recherche document"
                                />
                              </div>
                              <button className="toolbar-icon" type="button" title="Document precedent" onClick={() => previousDocument ? loadDocumentIntoEditor(previousDocument) : undefined}><Icon name="prev" /></button>
                              <button className="toolbar-icon" type="button" title="Document suivant" onClick={() => nextDocument ? loadDocumentIntoEditor(nextDocument) : undefined}><Icon name="next" /></button>
                              <button className="toolbar-icon" type="button" title="Voir chaine documentaire" disabled={!selectedDocument} onClick={() => setShowDocumentChain(true)}><Icon name="chain" /></button>
                              <button className="toolbar-icon" type="button" title="Historique" disabled={!selectedDocument} onClick={() => setShowDocumentHistory(true)}><Icon name="history" /></button>
                              <span className={`status-chip ${documentStatus.toLowerCase()}`}>{documentStatus}</span>
                            </div>

                            <div className="document-header-grid">
                              <div className="document-identity-card">
                                <p className="eyebrow">Document</p>
                                <h3>{documentTypeOptions.find((option) => option.value === documentForm.type)?.label ?? documentForm.type}</h3>
                                <div className="document-number-line">
                                  <span>Numero</span>
                                  <strong>{selectedDocument?.documentNumber ?? "-"}</strong>
                                </div>
                                <div className="document-meta-inline">
                                  <label className="field compact-field">
                                    <span>Type</span>
                                    <select
                                      disabled={documentEntryLocked}
                                      value={documentForm.type}
                                      onChange={(event) => setDocumentForm({
                                        ...createDocumentForm(event.target.value),
                                        issueDate: documentForm.issueDate || currentDateValue(),
                                        dueDate: documentForm.dueDate,
                                        clientId: documentForm.clientId,
                                        supplierId: documentForm.supplierId,
                                        warehouseId: documentForm.warehouseId,
                                        notes: documentForm.notes,
                                      })}
                                    >
                                      {documentTypeOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                                    </select>
                                  </label>
                                  <label className="field compact-field">
                                    <span>Date</span>
                                    <input lang="fr-TN" disabled={documentEntryLocked} type="date" value={documentForm.issueDate} onChange={(event) => setDocumentForm({ ...documentForm, issueDate: event.target.value })} />
                                    <small className="field-help">{formatBusinessDate(documentForm.issueDate)}</small>
                                  </label>
                                  <label className="field compact-field">
                                    <span>Echeance</span>
                                    <input lang="fr-TN" disabled={documentEntryLocked} type="date" value={documentForm.dueDate} onChange={(event) => setDocumentForm({ ...documentForm, dueDate: event.target.value })} />
                                    <small className="field-help">{documentForm.dueDate ? formatBusinessDate(documentForm.dueDate) : "Date libre"}</small>
                                  </label>
                                  <label className="field compact-field">
                                    <span>Agent</span>
                                    <input value={currentAgentName} readOnly />
                                  </label>
                                </div>
                              </div>

                              <div className="document-party-card">
                                <div className="document-party-lines">
                                  {["QUOTATION", "CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "PROFORMA_INVOICE", "CREDIT_NOTE"].includes(documentForm.type) ? (
                                    <div className="document-client-selector">
                                      <div className="selector-field">
                                        <label className="field compact-field">
                                          <span>Code client</span>
                                          <input
                                            disabled={documentLocked}
                                            value={documentClientCode}
                                            onChange={(event) => setDocumentClientCode(event.target.value.toUpperCase())}
                                            onBlur={() => applyClientCodeSelection(documentClientCode)}
                                            onKeyDown={(event) => {
                                              if (event.key === "Enter") {
                                                event.preventDefault();
                                                applyClientCodeSelection(documentClientCode);
                                              }
                                            }}
                                            placeholder="41100000"
                                          />
                                        </label>
                                        <button className="field-icon-button" type="button" title="Recherche client" disabled={documentLocked} onClick={() => { setSelectorModal("client"); setSelectorSearch(documentClientCode); }}>
                                          <Icon name="search" />
                                        </button>
                                      </div>
                                      <label className="field compact-field">
                                        <span>Client</span>
                                        <input readOnly value={currentDocumentClient ? `${currentDocumentClient.companyName}` : ""} placeholder="Selectionner un client" />
                                      </label>
                                    </div>
                                  ) : null}
                                  {["SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(documentForm.type) ? (
                                    <div className="selector-field">
                                      <label className="field compact-field">
                                        <span>Fournisseur</span>
                                        <select disabled={documentEntryLocked} value={documentForm.supplierId} onChange={(event) => setDocumentForm({ ...documentForm, supplierId: event.target.value })}>
                                          <option value="">Select</option>
                                          {suppliers.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.companyName}</option>)}
                                        </select>
                                      </label>
                                      <button className="field-icon-button" type="button" title="Recherche fournisseur" disabled={documentEntryLocked} onClick={() => { setSelectorModal("supplier"); setSelectorSearch(""); }}>
                                        <Icon name="search" />
                                      </button>
                                    </div>
                                  ) : null}
                                  {["CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(documentForm.type) ? (
                                    <div className="selector-field">
                                      <label className="field compact-field">
                                        <span>Depot</span>
                                        <select disabled={documentEntryLocked} value={documentForm.warehouseId} onChange={(event) => setDocumentForm({ ...documentForm, warehouseId: event.target.value })}>
                                          <option value="">Select</option>
                                          {warehouses.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}
                                        </select>
                                      </label>
                                      <button className="field-icon-button" type="button" title="Recherche depot" disabled={documentEntryLocked} onClick={() => { setSelectorModal("warehouse"); setSelectorSearch(""); }}>
                                        <Icon name="search" />
                                      </button>
                                    </div>
                                  ) : null}
                                </div>
                                <div className="document-party-summary">
                                  <span>Code: {currentDocumentClient?.code ?? currentDocumentSupplier?.code ?? "-"}</span>
                                  <strong>{currentDocumentClient?.companyName ?? currentDocumentSupplier?.companyName ?? "Aucun partenaire"}</strong>
                                  <span>{currentDocumentClient?.address ?? currentDocumentSupplier?.address ?? "Adresse non renseignee"}</span>
                                  <span>{currentDocumentClient?.city ?? currentDocumentSupplier?.city ?? "Tunisie"}</span>
                                  <span>M.F: {currentDocumentClient?.taxRegistration ?? currentDocumentSupplier?.taxRegistration ?? companyProfile?.taxRegistration ?? "-"}</span>
                                  {currentDocumentClient ? <span>Solde: {money(currentDocumentClient.currentBalance)}</span> : null}
                                  {currentDocumentClient ? <span className={clientCreditExceeded ? "warning-text" : undefined}>Encours: {money(clientEncours)}</span> : null}
                                  <span>Depot: {currentDocumentWarehouse?.name ?? "Non choisi"}</span>
                                  {clientCreditExceeded ? <span className="warning-text">Attention: limite credit depassee</span> : null}
                                </div>
                                <div className="document-approval-card">
                                  <div className="document-approval-head">
                                    <span>Acces saisie</span>
                                    <strong>{documentEditAuthorized ? "BL debloque" : "Autorisation BL"}</strong>
                                  </div>
                                  <div className="document-approval-grid">
                                    <label className="field compact-field">
                                      <span>Utilisateur</span>
                                      <select value={documentValidationUserId} disabled={documentValidationLoading || documentLocked} onChange={(event) => handleDocumentValidationUserChange(event.target.value)}>
                                        <option value="">Selectionner</option>
                                        {users.filter((item) => item.isActive).map((item) => (
                                          <option key={item.id} value={item.id}>{item.fullName}</option>
                                        ))}
                                      </select>
                                    </label>
                                    <label className="field compact-field">
                                      <span>Mot de passe</span>
                                      <input
                                        type="password"
                                        value={documentValidationPassword}
                                        disabled={documentValidationLoading || documentLocked}
                                        onChange={(event) => setDocumentValidationPassword(event.target.value)}
                                        onKeyDown={(event) => {
                                          if (event.key === "Enter" && !documentLocked) {
                                            event.preventDefault();
                                            void confirmDocumentEditingAccess();
                                          }
                                        }}
                                        placeholder="Mot de passe"
                                      />
                                    </label>
                                  </div>
                                  <div className="document-approval-actions">
                                    <button className="button secondary compact-button" type="button" disabled={documentValidationLoading || documentLocked} onClick={() => void confirmDocumentEditingAccess()}>
                                      <Icon name="unlock" />{documentValidationLoading ? "Verification..." : "Autoriser saisie"}
                                    </button>
                                    {documentEditAuthorized && documentAuthorizedByName ? (
                                      <div className="document-approval-status">
                                        <strong>Saisie autorisee</strong>
                                        <span>{documentAuthorizedByName}</span>
                                      </div>
                                    ) : null}
                                  </div>
                                  <div className="document-approval-note">
                                    <span>Tant que l'autorisation n'est pas validee, seule la saisie client reste accessible.</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className={`document-strip ${documentEntryLocked ? "document-section-locked" : ""}`}>
                              <div>
                                <span>Numero</span>
                                <strong>{selectedDocument?.documentNumber ?? "Nouveau document"}</strong>
                              </div>
                              <div>
                                <span>Total Brut</span>
                                <strong>{money(documentGrossAmount)}</strong>
                              </div>
                              <div>
                                <span>TVA</span>
                                <strong>{money(documentTaxAmount)}</strong>
                              </div>
                              <div>
                                <span>Net</span>
                                <strong>{money(documentNetAmount)}</strong>
                              </div>
                            </div>

                            <div className={`document-finance-grid ${documentEntryLocked ? "document-section-locked" : ""}`}>
                              <article className="document-finance-panel">
                                <div className="document-finance-head">
                                  <span>Finance</span>
                                  <strong>Calcul document</strong>
                                </div>
                                <div className="document-finance-body">
                                  <div><span>Total Brut</span><strong>{money(documentGrossAmount)}</strong></div>
                                  <div><span>Total Remises</span><strong>{money(documentDiscountAmount)}</strong></div>
                                  <div><span>Total HTVA</span><strong>{money(documentSubtotal)}</strong></div>
                                  <div><span>Total TVA</span><strong>{money(documentTaxAmount)}</strong></div>
                                  <div><span>Timbre</span><strong>{money(documentStampAmount)}</strong></div>
                                  <div><span>Total TTC</span><strong>{money(documentNetAmount)}</strong></div>
                                  <div><span>Net Achat</span><strong>{money(documentCostAmount)}</strong></div>
                                  <div><span>Marge benef.</span><strong>{money(documentMarginAmount)}</strong></div>
                                  <div><span>Marge nette</span><strong>{documentMarginRate.toFixed(2)}%</strong></div>
                                  <div><span>Remise globale</span><strong>{documentDiscountRate.toFixed(2)}%</strong></div>
                                </div>
                              </article>
                              <article className="document-finance-panel compact-tax-panel">
                                <div className="document-finance-head">
                                  <span>TVA</span>
                                  <strong>Assiette HTVA</strong>
                                </div>
                                <div className="table-wrap compact-finance-table">
                                  <table>
                                    <thead><tr><th>Taux</th><th>Assiette</th><th>Montant TVA</th></tr></thead>
                                    <tbody>
                                      {documentTaxBreakdown.map((row) => (
                                        <tr key={`tax-top-standalone-${row.rate}`}>
                                          <td>{row.rate.toFixed(0)}%</td>
                                          <td>{money(row.baseAmount)}</td>
                                          <td>{money(row.taxAmount)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                                <div className="document-finance-foot">
                                  <span>Taux moyen: {documentAverageTaxRate.toFixed(2)}%</span>
                                  <span>Depot: {currentDocumentWarehouse?.code ?? "-"}</span>
                                </div>
                              </article>
                            </div>

                            <div className={`document-ops-grid ${documentEntryLocked ? "document-section-locked" : ""}`}>
                              <div><span>Articles</span><strong>{documentDistinctProducts}</strong></div>
                              <div><span>Quantite totale</span><strong>{documentTotalQuantity}</strong></div>
                              <div><span>Ruptures</span><strong className={documentShortageCount > 0 ? "warning-text" : undefined}>{documentShortageCount}</strong></div>
                              <div><span>Depot actif</span><strong>{currentDocumentWarehouse?.name ?? "Non choisi"}</strong></div>
                              <div><span>Solde client</span><strong>{currentDocumentClient ? money(currentDocumentClient.currentBalance) : money(0)}</strong></div>
                              <div><span>Statut document</span><strong>{documentStatus}</strong></div>
                            </div>

                            <div className="document-entry-grid">
                              <div className="line-action-panel">
                                <button type="button" title="Ajouter ligne" disabled={documentEntryLocked} onClick={() => setDocumentForm({ ...documentForm, lines: [...documentForm.lines, { ...emptyInvoiceLine }] })}><Icon name="add-line" /></button>
                                <button type="button" title="Supprimer ligne" disabled={documentEntryLocked || documentForm.lines.length <= 1} onClick={() => documentForm.lines.length > 1 ? setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, index) => index !== selectedDocumentLineIndex) }) : undefined}><Icon name="remove-line" /></button>
                                <button type="button" title="Recherche article" disabled={documentEntryLocked} onClick={() => openProductSelector(selectedDocumentLineIndex)}><Icon name="search" /></button>
                                <button type="button" title="Appliquer remise" disabled={documentEntryLocked} onClick={() => updateSelectedDocumentLine({ discountAmount: String(Number(documentForm.lines[selectedDocumentLineIndex]?.discountAmount || 0) + 1) })}><Icon name="discount" /></button>
                                <button type="button" title="Changer TVA" disabled={documentEntryLocked} onClick={() => updateSelectedDocumentLine({ taxRate: String(nextDeliveryTaxRate(Number(documentForm.lines[selectedDocumentLineIndex]?.taxRate || 0))) })}><Icon name="tax" /></button>
                                <button type="button" title={`Conditionnement: ${documentLineDiagnostics[selectedDocumentLineIndex]?.packaging ?? "-"}`} disabled><Icon name="package" /></button>
                              </div>

                              <div className={`table-wrap dense-entry-wrap ${documentEntryLocked ? "document-section-locked" : ""}`}>
                                <table className="dense-entry-table">
                                  <thead>
                                    <tr>
                                      <th>N</th>
                                      <th>Code Article</th>
                                      <th>Designation</th>
                                      <th>Depot</th>
                                      <th>Qte</th>
                                      <th>En Stock</th>
                                      <th>Prix U.HT</th>
                                      <th>Remise</th>
                                      <th>TVA%</th>
                                      <th>P.U.TTC</th>
                                      <th>Prix Total HT</th>
                                      <th></th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {documentForm.lines.map((line, index) => {
                                      const product = products.find((item) => item.id === line.productId) ?? null;
                                      const diagnostics = documentLineDiagnostics[index];
                                      const quantity = Number(line.quantity || 0);
                                      const unitPrice = Number(line.unitPrice || 0);
                                      const discount = Number(line.discountAmount || 0);
                                      const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
                                      const unitTtc = unitHt * (1 + Number(line.taxRate || 0) / 100);
                                      const lineTotal = Math.max(quantity * unitPrice - discount, 0);

                                      return (
                                        <tr key={`doc-line-standalone-${index}`} className={`${selectedDocumentLineIndex === index ? "table-row-active" : ""}${diagnostics?.stockShortage ? " table-row-warning" : ""}`} onClick={() => setSelectedDocumentLineIndex(index)}>
                                          <td className="line-number-cell">{index + 1}</td>
                                          <td>
                                            <div className="line-code-cell">
                                              <input
                                                ref={(element) => {
                                                  documentCodeRefs.current[index] = element;
                                                }}
                                                className="dense-code-input"
                                                value={line.entryCode}
                                                disabled={documentEntryLocked}
                                                onFocus={() => setSelectedDocumentLineIndex(index)}
                                                onChange={(event) => updateDocumentLine(index, "entryCode", event.target.value.toUpperCase())}
                                                onBlur={() => applyProductCodeToDocumentLine(index)}
                                                onKeyDown={(event) => {
                                                  if (event.key === "Enter") {
                                                    event.preventDefault();
                                                    applyProductCodeToDocumentLine(index);
                                                  }
                                                }}
                                                placeholder="Code / barcode"
                                              />
                                              <button className="field-icon-button line-search-button" type="button" title="Recherche article" disabled={documentEntryLocked} onClick={() => openProductSelector(index)}>
                                                <Icon name="search" />
                                              </button>
                                            </div>
                                          </td>
                                          <td>
                                            <div className="line-designation">
                                              <strong>{product ? product.name : "-"}</strong>
                                              <span>{product ? `${product.code}${product.barcode ? ` / ${product.barcode}` : ""}  |  ${diagnostics?.packaging ?? product.unitLabel}  |  Stock depot: ${diagnostics?.availableStock ?? 0}` : "Aucun article selectionne"}</span>
                                            </div>
                                          </td>
                                          <td>{currentDocumentWarehouse?.code ?? "-"}</td>
                                          <td>
                                            <input
                                              ref={(element) => {
                                                documentQuantityRefs.current[index] = element;
                                              }}
                                              className="dense-qty-input"
                                              type="number"
                                              value={line.quantity}
                                              disabled={documentEntryLocked}
                                              onFocus={() => setSelectedDocumentLineIndex(index)}
                                              onChange={(event) => updateDocumentLine(index, "quantity", event.target.value)}
                                              onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                  event.preventDefault();
                                                  commitDocumentLine(index);
                                                }
                                                if (event.key === "Tab" && !event.shiftKey && Number(line.quantity || 0) > 0) {
                                                  commitDocumentLine(index);
                                                }
                                              }}
                                            />
                                          </td>
                                          <td>
                                            <span className={diagnostics?.stockShortage ? "warning-text" : undefined}>{diagnostics?.availableStock ?? 0}</span>
                                          </td>
                                          <td>
                                            <input className="dense-qty-input" disabled={documentEntryLocked} type="number" value={line.unitPrice} onFocus={() => setSelectedDocumentLineIndex(index)} onChange={(event) => updateDocumentLine(index, "unitPrice", event.target.value)} onKeyDown={(event) => {
                                              if (event.key === "Enter") {
                                                event.preventDefault();
                                                focusDocumentQuantity(index);
                                              }
                                            }} />
                                          </td>
                                          <td>
                                            <input className="dense-qty-input" disabled={documentEntryLocked} type="number" value={line.discountAmount} onFocus={() => setSelectedDocumentLineIndex(index)} onChange={(event) => updateDocumentLine(index, "discountAmount", event.target.value)} onKeyDown={(event) => {
                                              if (event.key === "Enter") {
                                                event.preventDefault();
                                                commitDocumentLine(index);
                                              }
                                            }} />
                                          </td>
                                          <td>{Number(line.taxRate || 0).toFixed(2)}%</td>
                                          <td>{money(unitTtc)}</td>
                                          <td>{money(lineTotal)}</td>
                                          <td>
                                            {documentForm.lines.length > 1 ? <button className="button ghost compact-button" disabled={documentEntryLocked} type="button" onClick={() => setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, lineIndex) => lineIndex !== index) })}>X</button> : null}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                            <div className="document-main-actions">
                              <button className="button secondary" disabled={documentEntryLocked} type="button" onClick={() => void mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Document updated" : "Document draft saved", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="save" />Enregistrer</button>
                              {selectedDocumentId && selectedDocument?.status === "DRAFT" ? <button className="button primary" disabled={!canValidateSelectedDocument || documentValidationLoading || (documentRequiresAuthorization && !documentEditAuthorized)} type="button" onClick={() => void confirmDocumentValidation()}><Icon name="validate" />{documentValidationLoading ? "Verification..." : "Valider"}</button> : null}
                              {selectedDocumentId && selectedDocument?.status === "DRAFT" ? <button className="button ghost" type="button" onClick={() => void mutate(async () => { await api.cancelBusinessDocument(selectedDocumentId); }, "Document cancelled", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="cancel" />Annuler</button> : null}
                              {selectedDocumentId && selectedDocument?.type === "DELIVERY_NOTE" && selectedDocument.status === "VALIDATED" ? <button className="button secondary" type="button" onClick={() => void mutate(async () => { const generated = await api.generateBusinessDocument(selectedDocumentId, "SALES_INVOICE"); loadDocumentIntoEditor(generated); }, "Facture generated", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="invoice" />Generer Facture</button> : null}
                            </div>
                            <label className="field">
                              <span>Commentaire</span>
                              <textarea disabled={documentEntryLocked} value={documentForm.notes} onChange={(event) => setDocumentForm({ ...documentForm, notes: event.target.value })} rows={3} />
                            </label>
                            {documentLineDiagnostics.some((line) => line.stockShortage) ? <p className="warning-text">Stock insuffisant dans le depot selectionne. Validation bloquee tant que les quantites depassent le stock disponible.</p> : null}
                          </article>
                        </section>

                        <section className="content-grid document-bottom-grid">
                          <article className="panel">
                            <p className="eyebrow">Detail TVA</p>
                            <h3>Ventilation fiscale</h3>
                            <div className="table-wrap">
                              <table>
                                <thead><tr><th>Taux TVA</th><th>Mt HT</th><th>Mt TVA</th></tr></thead>
                                <tbody>
                                  {documentTaxBreakdown.map((row) => (
                                    <tr key={`tax-standalone-${row.rate}`}>
                                      <td>{row.rate.toFixed(2)}%</td>
                                      <td>{money(row.baseAmount)}</td>
                                      <td>{money(row.taxAmount)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </article>
                          <article className="panel">
                            <p className="eyebrow">Totaux</p>
                            <h3>Synthese document</h3>
                            <div className="totals-box">
                              <div><span>Tot Brut</span><strong>{money(documentGrossAmount)}</strong></div>
                              <div><span>Tot Remise</span><strong>{money(documentDiscountAmount)}</strong></div>
                              <div><span>Tot HT</span><strong>{money(documentSubtotal)}</strong></div>
                              <div><span>Tot TVA</span><strong>{money(documentTaxAmount)}</strong></div>
                              <div><span>Fodec</span><strong>{fiscalSettings?.fodecEnabled ? `${fiscalSettings.fodecRate}%` : "0.00"}</strong></div>
                              <div><span>Timbre</span><strong>{fiscalSettings?.stampDutyEnabled ? money(Number(fiscalSettings.stampDutyAmount)) : money(0)}</strong></div>
                              <div className="totals-net"><span>Net</span><strong>{money(documentNetAmount)}</strong></div>
                            </div>
                          </article>
                        </section>
                      </>
                    ) : (
                      <section className="route-page-shell">
                        <div className="route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel" style={getFloatingWindowStyle("document-editor")} onMouseDown={() => focusFloatingWindow("document-editor")}>
                          <div className="modal-header floating-window-header" onMouseDown={(event) => beginFloatingWindowDrag("document-editor", event)}>
                            <div>
                              <p className="eyebrow">Documents</p>
                              <h3>{selectedDocument?.documentNumber ?? "Nouveau document"}</h3>
                            </div>
                            <button className="toolbar-icon" type="button" onClick={closeDocumentEditor}><Icon name="close" /></button>
                          </div>
                          <section className="document-workspace">
                            <article className="panel form-panel">
                              <div className="document-toolbar">
                                <button className="toolbar-icon" type="button" title="Nouveau document" onClick={() => openNewDocumentEditor("DELIVERY_NOTE")}><Icon name="new" /></button>
                                <button className="toolbar-icon" type="button" title="Enregistrer" disabled={documentEntryLocked} onClick={() => void mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Delivery note updated" : "Delivery note draft saved", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="save" /></button>
                                <button
                                  className="toolbar-icon"
                                  type="button"
                                  title="Supprimer"
                                  disabled={!selectedDocumentId || documentLocked}
                                  onClick={() => selectedDocumentId && selectedDocument?.status === "DRAFT"
                                    ? void mutate(async () => {
                                      await api.deleteBusinessDocument(selectedDocumentId);
                                      setSelectedDocumentId(null);
                                      setShowDocumentHistory(false);
                                      setDocumentForm(createDocumentForm("DELIVERY_NOTE"));
                                    }, "Draft document deleted", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])
                                    : undefined}
                                >
                                  <Icon name="delete" />
                                </button>
                                <button className="toolbar-icon" type="button" title="Apercu impression" disabled={!selectedDocument} onClick={() => selectedDocument ? openInternalPreview({ kind: "business-document", id: selectedDocument.id }) : undefined}><Icon name="print" /></button>
                                <button className="toolbar-icon" type="button" title="Recherche document" onClick={() => setShowDocumentLookup(true)}><Icon name="search" /></button>
                                <div className="toolbar-search">
                                  <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    onKeyDown={(event) => {
                                      if (event.key === "Enter" && filteredBusinessDocuments[0]) {
                                        event.preventDefault();
                                        loadDocumentIntoEditor(filteredBusinessDocuments[0]);
                                      }
                                    }}
                                    placeholder="Recherche document"
                                  />
                                </div>
                                <button className="toolbar-icon" type="button" title="Document precedent" onClick={() => previousDocument ? loadDocumentIntoEditor(previousDocument) : undefined}><Icon name="prev" /></button>
                                <button className="toolbar-icon" type="button" title="Document suivant" onClick={() => nextDocument ? loadDocumentIntoEditor(nextDocument) : undefined}><Icon name="next" /></button>
                                <button className="toolbar-icon" type="button" title="Voir chaine documentaire" disabled={!selectedDocument} onClick={() => setShowDocumentChain(true)}><Icon name="chain" /></button>
                                <button className="toolbar-icon" type="button" title="Historique" disabled={!selectedDocument} onClick={() => setShowDocumentHistory(true)}><Icon name="history" /></button>
                                <span className={`status-chip ${documentStatus.toLowerCase()}`}>{documentStatus}</span>
                              </div>

                              <div className="document-header-grid">
                                <div className="document-identity-card">
                                  <p className="eyebrow">Document</p>
                                  <h3>{documentTypeOptions.find((option) => option.value === documentForm.type)?.label ?? documentForm.type}</h3>
                                  <div className="document-number-line">
                                    <span>Numero</span>
                                    <strong>{selectedDocument?.documentNumber ?? "-"}</strong>
                                  </div>
                                  <div className="document-meta-inline">
                                    <label className="field compact-field">
                                      <span>Type</span>
                                      <select
                                        disabled={documentEntryLocked}
                                        value={documentForm.type}
                                        onChange={(event) => setDocumentForm({
                                          ...createDocumentForm(event.target.value),
                                          issueDate: documentForm.issueDate || currentDateValue(),
                                          dueDate: documentForm.dueDate,
                                          clientId: documentForm.clientId,
                                          supplierId: documentForm.supplierId,
                                          warehouseId: documentForm.warehouseId,
                                          notes: documentForm.notes,
                                        })}
                                      >
                                        {documentTypeOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                                      </select>
                                    </label>
                                    <label className="field compact-field">
                                      <span>Date</span>
                                      <input lang="fr-TN" disabled={documentEntryLocked} type="date" value={documentForm.issueDate} onChange={(event) => setDocumentForm({ ...documentForm, issueDate: event.target.value })} />
                                      <small className="field-help">{formatBusinessDate(documentForm.issueDate)}</small>
                                    </label>
                                    <label className="field compact-field">
                                      <span>Echeance</span>
                                      <input lang="fr-TN" disabled={documentEntryLocked} type="date" value={documentForm.dueDate} onChange={(event) => setDocumentForm({ ...documentForm, dueDate: event.target.value })} />
                                      <small className="field-help">{documentForm.dueDate ? formatBusinessDate(documentForm.dueDate) : "Date libre"}</small>
                                    </label>
                                    <label className="field compact-field">
                                      <span>Agent</span>
                                      <input value={currentAgentName} readOnly />
                                    </label>
                                  </div>
                                </div>

                                <div className="document-party-card">
                                  <div className="document-party-lines">
                                    {["QUOTATION", "CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "PROFORMA_INVOICE", "CREDIT_NOTE"].includes(documentForm.type) ? (
                                      <div className="document-client-selector">
                                        <div className="selector-field">
                                          <label className="field compact-field">
                                            <span>Code client</span>
                                            <input
                                              disabled={documentLocked}
                                              value={documentClientCode}
                                              onChange={(event) => setDocumentClientCode(event.target.value.toUpperCase())}
                                              onBlur={() => applyClientCodeSelection(documentClientCode)}
                                              onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                  event.preventDefault();
                                                  applyClientCodeSelection(documentClientCode);
                                                }
                                              }}
                                              placeholder="41100000"
                                            />
                                          </label>
                                          <button className="field-icon-button" type="button" title="Recherche client" disabled={documentLocked} onClick={() => { setSelectorModal("client"); setSelectorSearch(documentClientCode); }}>
                                            <Icon name="search" />
                                          </button>
                                        </div>
                                        <label className="field compact-field">
                                          <span>Client</span>
                                          <input readOnly value={currentDocumentClient ? `${currentDocumentClient.companyName}` : ""} placeholder="Selectionner un client" />
                                        </label>
                                      </div>
                                    ) : null}
                                    {["SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(documentForm.type) ? (
                                      <div className="selector-field">
                                        <label className="field compact-field">
                                          <span>Fournisseur</span>
                                          <select disabled={documentEntryLocked} value={documentForm.supplierId} onChange={(event) => setDocumentForm({ ...documentForm, supplierId: event.target.value })}>
                                            <option value="">Select</option>
                                            {suppliers.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.companyName}</option>)}
                                          </select>
                                        </label>
                                        <button className="field-icon-button" type="button" title="Recherche fournisseur" disabled={documentEntryLocked} onClick={() => { setSelectorModal("supplier"); setSelectorSearch(""); }}>
                                          <Icon name="search" />
                                        </button>
                                      </div>
                                    ) : null}
                                    {["CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(documentForm.type) ? (
                                      <div className="selector-field">
                                        <label className="field compact-field">
                                          <span>Depot</span>
                                          <select disabled={documentEntryLocked} value={documentForm.warehouseId} onChange={(event) => setDocumentForm({ ...documentForm, warehouseId: event.target.value })}>
                                            <option value="">Select</option>
                                            {warehouses.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}
                                          </select>
                                        </label>
                                        <button className="field-icon-button" type="button" title="Recherche depot" disabled={documentEntryLocked} onClick={() => { setSelectorModal("warehouse"); setSelectorSearch(""); }}>
                                          <Icon name="search" />
                                        </button>
                                      </div>
                                    ) : null}
                                  </div>
                                  <div className="document-party-summary">
                                    <span>Code: {currentDocumentClient?.code ?? currentDocumentSupplier?.code ?? "-"}</span>
                                    <strong>{currentDocumentClient?.companyName ?? currentDocumentSupplier?.companyName ?? "Aucun partenaire"}</strong>
                                    <span>{currentDocumentClient?.address ?? currentDocumentSupplier?.address ?? "Adresse non renseignee"}</span>
                                    <span>{currentDocumentClient?.city ?? currentDocumentSupplier?.city ?? "Tunisie"}</span>
                                    <span>M.F: {currentDocumentClient?.taxRegistration ?? currentDocumentSupplier?.taxRegistration ?? companyProfile?.taxRegistration ?? "-"}</span>
                                    {currentDocumentClient ? <span>Solde: {money(currentDocumentClient.currentBalance)}</span> : null}
                                    {currentDocumentClient ? <span className={clientCreditExceeded ? "warning-text" : undefined}>Encours: {money(clientEncours)}</span> : null}
                                    <span>Depot: {currentDocumentWarehouse?.name ?? "Non choisi"}</span>
                                    {clientCreditExceeded ? <span className="warning-text">Attention: limite credit depassee</span> : null}
                                  </div>
                                  <div className="document-approval-card">
                                    <div className="document-approval-head">
                                      <span>Acces saisie</span>
                                      <strong>{documentEditAuthorized ? "BL debloque" : "Autorisation BL"}</strong>
                                    </div>
                                    <div className="document-approval-grid">
                                      <label className="field compact-field">
                                        <span>Utilisateur</span>
                                        <select value={documentValidationUserId} disabled={documentValidationLoading || documentLocked} onChange={(event) => handleDocumentValidationUserChange(event.target.value)}>
                                          <option value="">Selectionner</option>
                                          {users.filter((item) => item.isActive).map((item) => (
                                            <option key={item.id} value={item.id}>{item.fullName}</option>
                                          ))}
                                        </select>
                                      </label>
                                      <label className="field compact-field">
                                        <span>Mot de passe</span>
                                        <input
                                          type="password"
                                          value={documentValidationPassword}
                                          disabled={documentValidationLoading || documentLocked}
                                          onChange={(event) => setDocumentValidationPassword(event.target.value)}
                                          onKeyDown={(event) => {
                                            if (event.key === "Enter" && !documentLocked) {
                                              event.preventDefault();
                                              void confirmDocumentEditingAccess();
                                            }
                                          }}
                                          placeholder="Mot de passe"
                                        />
                                      </label>
                                    </div>
                                    <div className="document-approval-actions">
                                      <button className="button secondary compact-button" type="button" disabled={documentValidationLoading || documentLocked} onClick={() => void confirmDocumentEditingAccess()}>
                                        <Icon name="unlock" />{documentValidationLoading ? "Verification..." : "Autoriser saisie"}
                                      </button>
                                      {documentEditAuthorized && documentAuthorizedByName ? (
                                        <div className="document-approval-status">
                                          <strong>Saisie autorisee</strong>
                                          <span>{documentAuthorizedByName}</span>
                                        </div>
                                      ) : null}
                                    </div>
                                    <div className="document-approval-note">
                                      <span>Tant que l'autorisation n'est pas validee, seule la saisie client reste accessible.</span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className={`document-strip ${documentEntryLocked ? "document-section-locked" : ""}`}>
                                <div>
                                  <span>Numero</span>
                                  <strong>{selectedDocument?.documentNumber ?? "Nouveau document"}</strong>
                                </div>
                                <div>
                                  <span>Total Brut</span>
                                  <strong>{money(documentGrossAmount)}</strong>
                                </div>
                                <div>
                                  <span>TVA</span>
                                  <strong>{money(documentTaxAmount)}</strong>
                                </div>
                                <div>
                                  <span>Net</span>
                                  <strong>{money(documentNetAmount)}</strong>
                                </div>
                              </div>

                              <div className={`document-finance-grid ${documentEntryLocked ? "document-section-locked" : ""}`}>
                                <article className="document-finance-panel">
                                  <div className="document-finance-head">
                                    <span>Finance</span>
                                    <strong>Calcul document</strong>
                                  </div>
                                  <div className="document-finance-body">
                                    <div><span>Total Brut</span><strong>{money(documentGrossAmount)}</strong></div>
                                    <div><span>Total Remises</span><strong>{money(documentDiscountAmount)}</strong></div>
                                    <div><span>Total HTVA</span><strong>{money(documentSubtotal)}</strong></div>
                                    <div><span>Total TVA</span><strong>{money(documentTaxAmount)}</strong></div>
                                    <div><span>Timbre</span><strong>{money(documentStampAmount)}</strong></div>
                                    <div><span>Total TTC</span><strong>{money(documentNetAmount)}</strong></div>
                                    <div><span>Net Achat</span><strong>{money(documentCostAmount)}</strong></div>
                                    <div><span>Marge benef.</span><strong>{money(documentMarginAmount)}</strong></div>
                                    <div><span>Marge nette</span><strong>{documentMarginRate.toFixed(2)}%</strong></div>
                                    <div><span>Remise globale</span><strong>{documentDiscountRate.toFixed(2)}%</strong></div>
                                  </div>
                                </article>
                                <article className="document-finance-panel compact-tax-panel">
                                  <div className="document-finance-head">
                                    <span>TVA</span>
                                    <strong>Assiette HTVA</strong>
                                  </div>
                                  <div className="table-wrap compact-finance-table">
                                    <table>
                                      <thead><tr><th>Taux</th><th>Assiette</th><th>Montant TVA</th></tr></thead>
                                      <tbody>
                                        {documentTaxBreakdown.map((row) => (
                                          <tr key={`tax-top-floating-${row.rate}`}>
                                            <td>{row.rate.toFixed(0)}%</td>
                                            <td>{money(row.baseAmount)}</td>
                                            <td>{money(row.taxAmount)}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                  <div className="document-finance-foot">
                                    <span>Taux moyen: {documentAverageTaxRate.toFixed(2)}%</span>
                                    <span>Depot: {currentDocumentWarehouse?.code ?? "-"}</span>
                                  </div>
                                </article>
                              </div>

                              <div className={`document-ops-grid ${documentEntryLocked ? "document-section-locked" : ""}`}>
                                <div><span>Articles</span><strong>{documentDistinctProducts}</strong></div>
                                <div><span>Quantite totale</span><strong>{documentTotalQuantity}</strong></div>
                                <div><span>Ruptures</span><strong className={documentShortageCount > 0 ? "warning-text" : undefined}>{documentShortageCount}</strong></div>
                                <div><span>Depot actif</span><strong>{currentDocumentWarehouse?.name ?? "Non choisi"}</strong></div>
                                <div><span>Solde client</span><strong>{currentDocumentClient ? money(currentDocumentClient.currentBalance) : money(0)}</strong></div>
                                <div><span>Statut document</span><strong>{documentStatus}</strong></div>
                              </div>

                              <div className="document-entry-grid">
                                <div className="line-action-panel">
                                  <button type="button" title="Ajouter ligne" disabled={documentEntryLocked} onClick={() => setDocumentForm({ ...documentForm, lines: [...documentForm.lines, { ...emptyInvoiceLine }] })}><Icon name="add-line" /></button>
                                  <button type="button" title="Supprimer ligne" disabled={documentEntryLocked || documentForm.lines.length <= 1} onClick={() => documentForm.lines.length > 1 ? setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, index) => index !== selectedDocumentLineIndex) }) : undefined}><Icon name="remove-line" /></button>
                                  <button type="button" title="Recherche article" disabled={documentEntryLocked} onClick={() => openProductSelector(selectedDocumentLineIndex)}><Icon name="search" /></button>
                                  <button type="button" title="Appliquer remise" disabled={documentEntryLocked} onClick={() => updateSelectedDocumentLine({ discountAmount: String(Number(documentForm.lines[selectedDocumentLineIndex]?.discountAmount || 0) + 1) })}><Icon name="discount" /></button>
                                  <button type="button" title="Changer TVA" disabled={documentEntryLocked} onClick={() => updateSelectedDocumentLine({ taxRate: String(nextDeliveryTaxRate(Number(documentForm.lines[selectedDocumentLineIndex]?.taxRate || 0))) })}><Icon name="tax" /></button>
                                  <button type="button" title={`Conditionnement: ${documentLineDiagnostics[selectedDocumentLineIndex]?.packaging ?? "-"}`} disabled><Icon name="package" /></button>
                                </div>

                                <div className={`table-wrap dense-entry-wrap ${documentEntryLocked ? "document-section-locked" : ""}`}>
                                  <table className="dense-entry-table">
                                    <thead>
                                      <tr>
                                        <th>N</th>
                                        <th>Code Article</th>
                                        <th>Designation</th>
                                        <th>Qte</th>
                                        <th>Prix Unit Brut</th>
                                        <th>Remise</th>
                                        <th>Prix Unit HT</th>
                                        <th>Prix Total HT</th>
                                        <th></th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {documentForm.lines.map((line, index) => {
                                        const product = products.find((item) => item.id === line.productId) ?? null;
                                        const diagnostics = documentLineDiagnostics[index];
                                        const quantity = Number(line.quantity || 0);
                                        const unitPrice = Number(line.unitPrice || 0);
                                        const discount = Number(line.discountAmount || 0);
                                        const unitHt = quantity > 0 ? Math.max((quantity * unitPrice - discount) / quantity, 0) : unitPrice;
                                        const unitTtc = unitHt * (1 + Number(line.taxRate || 0) / 100);
                                        const lineTotal = Math.max(quantity * unitPrice - discount, 0);

                                        return (
                                          <tr key={`doc-line-${index}`} className={`${selectedDocumentLineIndex === index ? "table-row-active" : ""}${diagnostics?.stockShortage ? " table-row-warning" : ""}`} onClick={() => setSelectedDocumentLineIndex(index)}>
                                            <td className="line-number-cell">{index + 1}</td>
                                            <td>
                                              <div className="line-code-cell">
                                                <input
                                                  ref={(element) => {
                                                    documentCodeRefs.current[index] = element;
                                                  }}
                                                  className="dense-code-input"
                                                  value={line.entryCode}
                                                  disabled={documentEntryLocked}
                                                  onFocus={() => setSelectedDocumentLineIndex(index)}
                                                  onChange={(event) => updateDocumentLine(index, "entryCode", event.target.value.toUpperCase())}
                                                  onBlur={() => applyProductCodeToDocumentLine(index)}
                                                  onKeyDown={(event) => {
                                                    if (event.key === "Enter") {
                                                      event.preventDefault();
                                                      applyProductCodeToDocumentLine(index);
                                                    }
                                                  }}
                                                  placeholder="Code / barcode"
                                                />
                                                <button className="field-icon-button line-search-button" type="button" title="Recherche article" disabled={documentEntryLocked} onClick={() => openProductSelector(index)}>
                                                  <Icon name="search" />
                                                </button>
                                              </div>
                                            </td>
                                            <td>
                                              <div className="line-designation">
                                                <strong>{product ? product.name : "-"}</strong>
                                                <span>{product ? `${product.code}${product.barcode ? ` / ${product.barcode}` : ""}  |  ${diagnostics?.packaging ?? product.unitLabel}  |  Stock depot: ${diagnostics?.availableStock ?? 0}` : "Aucun article selectionne"}</span>
                                              </div>
                                            </td>
                                            <td>{currentDocumentWarehouse?.code ?? "-"}</td>
                                            <td>
                                              <input
                                                ref={(element) => {
                                                  documentQuantityRefs.current[index] = element;
                                                }}
                                                className="dense-qty-input"
                                                type="number"
                                                value={line.quantity}
                                                disabled={documentEntryLocked}
                                                onFocus={() => setSelectedDocumentLineIndex(index)}
                                                onChange={(event) => updateDocumentLine(index, "quantity", event.target.value)}
                                                onKeyDown={(event) => {
                                                  if (event.key === "Enter") {
                                                    event.preventDefault();
                                                    commitDocumentLine(index);
                                                  }
                                                  if (event.key === "Tab" && !event.shiftKey && Number(line.quantity || 0) > 0) {
                                                    commitDocumentLine(index);
                                                  }
                                                }}
                                              />
                                            </td>
                                            <td>
                                              <span className={diagnostics?.stockShortage ? "warning-text" : undefined}>{diagnostics?.availableStock ?? 0}</span>
                                            </td>
                                            <td>
                                              <input className="dense-qty-input" disabled={documentEntryLocked} type="number" value={line.unitPrice} onFocus={() => setSelectedDocumentLineIndex(index)} onChange={(event) => updateDocumentLine(index, "unitPrice", event.target.value)} onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                  event.preventDefault();
                                                  focusDocumentQuantity(index);
                                                }
                                              }} />
                                            </td>
                                            <td>
                                              <input className="dense-qty-input" disabled={documentEntryLocked} type="number" value={line.discountAmount} onFocus={() => setSelectedDocumentLineIndex(index)} onChange={(event) => updateDocumentLine(index, "discountAmount", event.target.value)} onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                  event.preventDefault();
                                                  commitDocumentLine(index);
                                                }
                                              }} />
                                            </td>
                                            <td>{Number(line.taxRate || 0).toFixed(2)}%</td>
                                            <td>{money(unitTtc)}</td>
                                            <td>{money(lineTotal)}</td>
                                            <td>
                                              {documentForm.lines.length > 1 ? <button className="button ghost compact-button" disabled={documentEntryLocked} type="button" onClick={() => setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, lineIndex) => lineIndex !== index) })}>X</button> : null}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                              <div className="document-main-actions">
                                <button className="button secondary" disabled={documentEntryLocked} type="button" onClick={() => void mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Document updated" : "Document draft saved", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="save" />Enregistrer</button>
                                {selectedDocumentId && selectedDocument?.status === "DRAFT" ? <button className="button primary" disabled={!canValidateSelectedDocument || documentValidationLoading || (documentRequiresAuthorization && !documentEditAuthorized)} type="button" onClick={() => void confirmDocumentValidation()}><Icon name="validate" />{documentValidationLoading ? "Verification..." : "Valider"}</button> : null}
                                {selectedDocumentId && selectedDocument?.status === "DRAFT" ? <button className="button ghost" type="button" onClick={() => void mutate(async () => { await api.cancelBusinessDocument(selectedDocumentId); }, "Document cancelled", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="cancel" />Annuler</button> : null}
                                {selectedDocumentId && selectedDocument?.type === "DELIVERY_NOTE" && selectedDocument.status === "VALIDATED" ? <button className="button secondary" type="button" onClick={() => void mutate(async () => { const generated = await api.generateBusinessDocument(selectedDocumentId, "SALES_INVOICE"); loadDocumentIntoEditor(generated); }, "Facture generated", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="invoice" />Generer Facture</button> : null}
                              </div>
                              <label className="field">
                                <span>Commentaire</span>
                                <textarea disabled={documentEntryLocked} value={documentForm.notes} onChange={(event) => setDocumentForm({ ...documentForm, notes: event.target.value })} rows={3} />
                              </label>
                              {documentLineDiagnostics.some((line) => line.stockShortage) ? <p className="warning-text">Stock insuffisant dans le depot selectionne. Validation bloquee tant que les quantites depassent le stock disponible.</p> : null}
                            </article>
                          </section>

                          <section className="content-grid document-bottom-grid">
                            <article className="panel">
                              <p className="eyebrow">Detail TVA</p>
                              <h3>Ventilation fiscale</h3>
                              <div className="table-wrap">
                                <table>
                                  <thead><tr><th>Taux TVA</th><th>Mt HT</th><th>Mt TVA</th></tr></thead>
                                  <tbody>
                                    {documentTaxBreakdown.map((row) => (
                                      <tr key={`tax-${row.rate}`}>
                                        <td>{row.rate.toFixed(2)}%</td>
                                        <td>{money(row.baseAmount)}</td>
                                        <td>{money(row.taxAmount)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </article>
                            <article className="panel">
                              <p className="eyebrow">Totaux</p>
                              <h3>Synthese document</h3>
                              <div className="totals-box">
                                <div><span>Tot Brut</span><strong>{money(documentGrossAmount)}</strong></div>
                                <div><span>Tot Remise</span><strong>{money(documentDiscountAmount)}</strong></div>
                                <div><span>Tot HT</span><strong>{money(documentSubtotal)}</strong></div>
                                <div><span>Tot TVA</span><strong>{money(documentTaxAmount)}</strong></div>
                                <div><span>Fodec</span><strong>{fiscalSettings?.fodecEnabled ? `${fiscalSettings.fodecRate}%` : "0.00"}</strong></div>
                                <div><span>Timbre</span><strong>{fiscalSettings?.stampDutyEnabled ? money(Number(fiscalSettings.stampDutyAmount)) : money(0)}</strong></div>
                                <div className="totals-net"><span>Net</span><strong>{money(documentNetAmount)}</strong></div>
                              </div>
                            </article>
                          </section>
                        </div>
                      </section>
                    )
                  ) : null}

                  {showDocumentLookup ? (
                    <div className="modal-overlay">
                      <div className="modal-dialog lookup-dialog">
                        <div className="modal-header">
                          <div>
                            <p className="eyebrow">Documents</p>
                            <h3>Recherche document</h3>
                          </div>
                          <button className="toolbar-icon" type="button" onClick={() => setShowDocumentLookup(false)}><Icon name="close" /></button>
                        </div>
                        <div className="toolbar-search modal-search">
                          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Numero, type, client..." />
                        </div>
                        <div className="table-wrap">
                          <table>
                            <thead><tr><th>No.</th><th>Type</th><th>Partie</th><th>Status</th><th>Total</th><th></th></tr></thead>
                            <tbody>
                              {filteredBusinessDocuments.map((item) => (
                                <tr key={item.id}>
                                  <td>{item.documentNumber}</td>
                                  <td>{documentTypeOptions.find((option) => option.value === item.type)?.label ?? item.type}</td>
                                  <td>{item.clientName ?? item.supplierName ?? "-"}</td>
                                  <td>{item.status}</td>
                                  <td>{money(item.totalAmount)}</td>
                                  <td><button className="button secondary compact-button" type="button" onClick={() => { loadDocumentIntoEditor(item); setShowDocumentLookup(false); }}>Ouvrir</button></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {selectedDocument && showDocumentChain ? (
                    <div className="modal-overlay">
                      <div className="modal-dialog">
                        <div className="modal-header">
                          <div>
                            <p className="eyebrow">Chaine documentaire</p>
                            <h3>{selectedDocument.documentNumber}</h3>
                          </div>
                          <button className="toolbar-icon" type="button" onClick={() => setShowDocumentChain(false)}><Icon name="close" /></button>
                        </div>
                        <div className="table-wrap">
                          <table>
                            <thead><tr><th>Type lien</th><th>Document source</th><th>Document cible</th><th>Date</th></tr></thead>
                            <tbody>
                              {linkedDocuments.map((link) => (
                                <tr key={link.id}>
                                  <td>{link.linkType}</td>
                                  <td>{link.sourceDocumentNumber}</td>
                                  <td>{link.targetDocumentNumber}</td>
                                  <td>{new Date(link.createdAt).toLocaleString("fr-TN")}</td>
                                </tr>
                              ))}
                              {linkedDocuments.length === 0 ? <tr><td colSpan={4}>Aucun document lie.</td></tr> : null}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {selectedDocument && showDocumentHistory ? (
                    <div className="modal-overlay">
                      <div className="modal-dialog">
                        <div className="modal-header">
                          <div>
                            <p className="eyebrow">Historique</p>
                            <h3>{selectedDocument.documentNumber}</h3>
                          </div>
                          <button className="toolbar-icon" type="button" onClick={() => setShowDocumentHistory(false)}><Icon name="close" /></button>
                        </div>
                        <div className="detail-grid">
                          <div><span>Type</span><strong>{documentTypeOptions.find((option) => option.value === selectedDocument.type)?.label ?? selectedDocument.type}</strong></div>
                          <div><span>Status</span><strong>{selectedDocument.status}</strong></div>
                          <div><span>Cree le</span><strong>{new Date(selectedDocument.createdAt).toLocaleString("fr-TN")}</strong></div>
                          <div><span>Derniere maj</span><strong>{new Date(selectedDocument.updatedAt).toLocaleString("fr-TN")}</strong></div>
                          <div><span>Cree par</span><strong>{selectedDocument.createdByName ?? "-"}</strong></div>
                          <div><span>Valide par</span><strong>{selectedDocument.validatedByName ?? "-"}</strong></div>
                          <div><span>Depot</span><strong>{selectedDocument.warehouseName ?? "-"}</strong></div>
                          <div><span>Total</span><strong>{money(selectedDocument.totalAmount)}</strong></div>
                          <div><span>Documents lies</span><strong>{linkedDocuments.length}</strong></div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {selectorModal ? (
                    <div className="modal-overlay">
                      <div className="modal-dialog selector-dialog">
                        <div className="modal-header">
                          <div>
                            <p className="eyebrow">Selection</p>
                            <h3>{selectorDialogTitle()}</h3>
                          </div>
                          <button className="toolbar-icon" type="button" onClick={closeSelector}><Icon name="close" /></button>
                        </div>
                        <div className="toolbar-search modal-search">
                          <input
                            ref={selectorSearchRef}
                            value={selectorSearch}
                            onChange={(event) => setSelectorSearch(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key !== "Enter") {
                                return;
                              }

                              event.preventDefault();
                              submitSelectorFirstResult();
                            }}
                            placeholder={selectorPlaceholder()}
                          />
                        </div>
                        <div className="table-wrap">
                          <table>
                            <thead><tr><th>Code</th><th>Designation</th><th>{selectorColumnLabel()}</th><th></th></tr></thead>
                            <tbody>
                              {selectorModal === "client" || selectorModal === "sales-client" ? selectorClients.map((item) => (
                                <tr key={item.id}>
                                  <td>{item.code}</td>
                                  <td>{item.companyName}</td>
                                  <td>{item.city ?? "-"}</td>
                                  <td><button className="button secondary compact-button" type="button" onClick={() => {
                                    if (selectorModal === "sales-client") {
                                      applySalesClientSelection(item);
                                      return;
                                    }

                                    setDocumentForm({ ...documentForm, clientId: item.id });
                                    setDocumentClientCode(item.code);
                                    closeSelector();
                                  }}>Choisir</button></td>
                                </tr>
                              )) : null}
                              {selectorModal === "supplier" || selectorModal === "purchase-supplier" ? selectorSuppliers.map((item) => (
                                <tr key={item.id}>
                                  <td>{item.code}</td>
                                  <td>{item.companyName}</td>
                                  <td>{item.city ?? "-"}</td>
                                  <td><button className="button secondary compact-button" type="button" onClick={() => {
                                    if (selectorModal === "purchase-supplier") {
                                      applyPurchaseSupplierSelection(item);
                                      return;
                                    }

                                    setDocumentForm({ ...documentForm, supplierId: item.id });
                                    closeSelector();
                                  }}>Choisir</button></td>
                                </tr>
                              )) : null}
                              {selectorModal === "warehouse" || selectorModal === "purchase-warehouse" || selectorModal === "sales-warehouse" ? selectorWarehouses.map((item) => (
                                <tr key={item.id}>
                                  <td>{item.code}</td>
                                  <td>{item.name}</td>
                                  <td>{item.location ?? "-"}</td>
                                  <td><button className="button secondary compact-button" type="button" onClick={() => {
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
                                  }}>Choisir</button></td>
                                </tr>
                              )) : null}
                              {selectorModal === "product" || selectorModal === "purchase-product" || selectorModal === "sales-product" ? selectorProducts.map((item) => {
                                const selectorWarehouseId = resolveSelectorWarehouseId();
                                const stockInCurrentWarehouse = selectorWarehouseId ? (stockByWarehouseProduct.get(`${selectorWarehouseId}:${item.id}`)?.quantity ?? 0) : item.totalStock;

                                return (
                                  <tr key={item.id}>
                                    <td>{item.code}</td>
                                    <td>{item.name}</td>
                                    <td>{item.barcode ?? "-"} / {stockInCurrentWarehouse}</td>
                                    <td><button className="button secondary compact-button" type="button" onClick={() => {
                                      if (selectorModal === "purchase-product") {
                                        applyProductSelectionToPurchaseLine(item, purchaseSearchLineIndex ?? purchaseSelectedLineIndex);
                                        return;
                                      }

                                      if (selectorModal === "sales-product") {
                                        applyProductSelectionToSalesLine(item, salesSearchLineIndex ?? salesSelectedLineIndex);
                                        return;
                                      }

                                      applyProductSelectionToDocumentLine(item, documentSearchLineIndex ?? selectedDocumentLineIndex);
                                    }}>Choisir</button></td>
                                  </tr>
                                );
                              }) : null}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {active === "documents" && showPrintPreview ? (
                    <div className="modal-overlay print-preview-overlay">
                      <div className="modal-dialog print-preview-dialog">
                        <div className="modal-header print-preview-actions">
                          <div>
                            <p className="eyebrow">Apercu impression</p>
                            <h3>{previewDocumentNumber}</h3>
                          </div>
                          <div className="print-toolbar-controls">
                            <button className="toolbar-icon" type="button" onClick={() => void handleInternalPrint()} title="Imprimer"><Icon name="print" /></button>
                            <button className="toolbar-icon" type="button" onClick={() => void handleInternalExportPdf()} title="Exporter PDF"><Icon name="export" /></button>
                            <label className="compact-inline-field">
                              <span>Page</span>
                              <select value={String(activePrintPage?.pageNumber ?? 1)} onChange={(event) => setPrintPageIndex(Number(event.target.value) - 1)}>
                                {printPreviewPages.map((page) => <option key={page.pageNumber} value={page.pageNumber}>{page.pageNumber}</option>)}
                              </select>
                            </label>
                            <label className="compact-inline-field">
                              <span>Copies</span>
                              <input type="number" min="1" value={printCopies} onChange={(event) => setPrintCopies(event.target.value)} />
                            </label>
                            <label className="compact-inline-field">
                              <span>Orientation</span>
                              <select value={printOrientation} onChange={(event) => setPrintOrientation(event.target.value as "portrait" | "landscape")}>
                                <option value="portrait">Portrait</option>
                                <option value="landscape">Paysage</option>
                              </select>
                            </label>
                            <button className="toolbar-icon" type="button" title="Zoom -" onClick={() => setPrintZoom((current) => Math.max(0.7, Number((current - 0.1).toFixed(2))))}><Icon name="zoom-out" /></button>
                            <button className="toolbar-icon" type="button" title="Zoom +" onClick={() => setPrintZoom((current) => Math.min(1.6, Number((current + 0.1).toFixed(2))))}><Icon name="zoom-in" /></button>
                            <button className="toolbar-icon" type="button" onClick={closeInternalPreview} title="Fermer"><Icon name="close" /></button>
                          </div>
                        </div>
                        <div className="print-preview-layout">
                          <aside className="print-thumbnails">
                            {printPreviewPages.map((page, index) => (
                              <button key={page.pageNumber} type="button" className={index === printPageIndex ? "thumbnail-card active" : "thumbnail-card"} onClick={() => setPrintPageIndex(index)}>
                                <div className="thumbnail-sheet">
                                  <strong>{previewDocumentNumber || "DOC"}</strong>
                                  <span>{previewDocumentLabel}</span>
                                  <span>Page {page.pageNumber}</span>
                                </div>
                              </button>
                            ))}
                          </aside>
                          <div className="print-preview-canvas">
                            <div className={`print-sheet ${printOrientation}`} style={{ transform: `scale(${printZoom})`, transformOrigin: "top center" }}>
                              <div className="print-sheet-header">
                                <div>
                                  <h2>{companyProfile?.companyName ?? "Societe"}</h2>
                                  <p>{companyProfile?.addressLine1 ?? ""} {companyProfile?.city ?? ""}</p>
                                  <p>MF: {companyProfile?.taxRegistration ?? "-"}</p>
                                </div>
                                <div className="right-align">
                                  <h2>{previewDocumentLabel}</h2>
                                  <p>{previewDocumentNumber}</p>
                                  <p>Date: {previewIssueDate}</p>
                                </div>
                              </div>
                              <div className="print-sheet-parties">
                                <div>
                                  <strong>{previewPartyRole}</strong>
                                  <p>{previewPartyName}</p>
                                  <p>{previewPartyAddress}</p>
                                  <p>{previewPartyCity}</p>
                                </div>
                                <div>
                                  <strong>Depot</strong>
                                  <p>{previewWarehouseName}</p>
                                  <p>Agent: {currentAgentName}</p>
                                  <p>MF: {previewPartyTaxRegistration}</p>
                                </div>
                              </div>
                              {renderPrintPreviewBody()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </>
              ) : null}

              {active !== "documents" && showPrintPreview ? (
                <div className="modal-overlay print-preview-overlay">
                  <div className="modal-dialog print-preview-dialog">
                    <div className="modal-header print-preview-actions">
                      <div>
                        <p className="eyebrow">Apercu impression</p>
                        <h3>{previewDocumentNumber}</h3>
                      </div>
                      <div className="print-toolbar-controls">
                        <button className="toolbar-icon" type="button" onClick={() => void handleInternalPrint()} title="Imprimer"><Icon name="print" /></button>
                        <button className="toolbar-icon" type="button" onClick={() => void handleInternalExportPdf()} title="Exporter PDF"><Icon name="export" /></button>
                        <label className="compact-inline-field">
                          <span>Page</span>
                          <select value={String(activePrintPage?.pageNumber ?? 1)} onChange={(event) => setPrintPageIndex(Number(event.target.value) - 1)}>
                            {printPreviewPages.map((page) => <option key={page.pageNumber} value={page.pageNumber}>{page.pageNumber}</option>)}
                          </select>
                        </label>
                        <label className="compact-inline-field">
                          <span>Copies</span>
                          <input type="number" min="1" value={printCopies} onChange={(event) => setPrintCopies(event.target.value)} />
                        </label>
                        <label className="compact-inline-field">
                          <span>Orientation</span>
                          <select value={printOrientation} onChange={(event) => setPrintOrientation(event.target.value as "portrait" | "landscape")}>
                            <option value="portrait">Portrait</option>
                            <option value="landscape">Paysage</option>
                          </select>
                        </label>
                        <button className="toolbar-icon" type="button" title="Zoom -" onClick={() => setPrintZoom((current) => Math.max(0.7, Number((current - 0.1).toFixed(2))))}><Icon name="zoom-out" /></button>
                        <button className="toolbar-icon" type="button" title="Zoom +" onClick={() => setPrintZoom((current) => Math.min(1.6, Number((current + 0.1).toFixed(2))))}><Icon name="zoom-in" /></button>
                        <button className="toolbar-icon" type="button" onClick={closeInternalPreview} title="Fermer"><Icon name="close" /></button>
                      </div>
                    </div>
                    <div className="print-preview-layout">
                      <aside className="print-thumbnails">
                        {printPreviewPages.map((page, index) => (
                          <button key={page.pageNumber} type="button" className={index === printPageIndex ? "thumbnail-card active" : "thumbnail-card"} onClick={() => setPrintPageIndex(index)}>
                            <div className="thumbnail-sheet">
                              <strong>{previewDocumentNumber || "DOC"}</strong>
                              <span>{previewDocumentLabel}</span>
                              <span>Page {page.pageNumber}</span>
                            </div>
                          </button>
                        ))}
                      </aside>
                      <div className="print-preview-canvas">
                        <div className={`print-sheet ${printOrientation}`} style={{ transform: `scale(${printZoom})`, transformOrigin: "top center" }}>
                          <div className="print-sheet-header">
                            <div>
                              <h2>{companyProfile?.companyName ?? "Societe"}</h2>
                              <p>{companyProfile?.addressLine1 ?? ""} {companyProfile?.city ?? ""}</p>
                              <p>MF: {companyProfile?.taxRegistration ?? "-"}</p>
                            </div>
                            <div className="right-align">
                              <h2>{previewDocumentLabel}</h2>
                              <p>{previewDocumentNumber}</p>
                              <p>Date: {previewIssueDate}</p>
                            </div>
                          </div>
                          <div className="print-sheet-parties">
                            <div>
                              <strong>{previewPartyRole}</strong>
                              <p>{previewPartyName}</p>
                              <p>{previewPartyAddress}</p>
                              <p>{previewPartyCity}</p>
                            </div>
                            <div>
                              <strong>Depot</strong>
                              <p>{previewWarehouseName}</p>
                              <p>Agent: {currentAgentName}</p>
                              <p>MF: {previewPartyTaxRegistration}</p>
                            </div>
                          </div>
                          {renderPrintPreviewBody()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {active === "settings" ? (
                <>
                  <section className="module-grid">
                    <article className="panel form-panel">
                      <p className="eyebrow">Societe</p>
                      <h3>Profil entreprise</h3>
                      <div className="form-grid">
                        <Field label="Raison sociale" value={companyProfileForm.companyName} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, companyName: value })} />
                        <Field label="Nom commercial" value={companyProfileForm.tradeName} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, tradeName: value })} />
                        <Field label="Adresse 1" value={companyProfileForm.addressLine1} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, addressLine1: value })} />
                        <Field label="Adresse 2" value={companyProfileForm.addressLine2} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, addressLine2: value })} />
                        <Field label="Ville" value={companyProfileForm.city} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, city: value })} />
                        <Field label="Region" value={companyProfileForm.region} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, region: value })} />
                        <Field label="Code postal" value={companyProfileForm.postalCode} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, postalCode: value })} />
                        <Field label="Pays" value={companyProfileForm.country} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, country: value })} />
                        <Field label="Telephone" value={companyProfileForm.phone} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, phone: value })} />
                        <Field label="Email" value={companyProfileForm.email} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, email: value })} />
                        <Field label="Site web" value={companyProfileForm.website} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, website: value })} />
                        <Field label="Matricule fiscale" value={companyProfileForm.taxRegistration} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, taxRegistration: value })} />
                        <Field label="RC / Registre" value={companyProfileForm.registerNumber} onChange={(value) => setCompanyProfileForm({ ...companyProfileForm, registerNumber: value })} />
                        <label className="field">
                          <span>Depot par defaut</span>
                          <select value={companyProfileForm.defaultWarehouseId} onChange={(event) => setCompanyProfileForm({ ...companyProfileForm, defaultWarehouseId: event.target.value })}>
                            <option value="">Selectionner</option>
                            {warehouses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                          </select>
                        </label>
                      </div>
                      <div className="form-actions">
                        <button className="button primary" type="button" onClick={() => void mutate(async () => {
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
                        }, "Company profile saved", ["companyProfile"])}>Save Company Profile</button>
                      </div>
                    </article>

                    <article className="panel form-panel">
                      <p className="eyebrow">Fiscalite</p>
                      <h3>Parametres Tunisie</h3>
                      <div className="form-grid">
                        <Field label="Devise" value={fiscalSettingsForm.currencyCode} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, currencyCode: value.toUpperCase() })} />
                        <Field label="Locale" value={fiscalSettingsForm.localeCode} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, localeCode: value })} />
                        <Field label="TVA normale %" type="number" value={fiscalSettingsForm.defaultVatRate} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, defaultVatRate: value })} />
                        <Field label="TVA reduite %" type="number" value={fiscalSettingsForm.reducedVatRate} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, reducedVatRate: value })} />
                        <Field label="TVA super reduite %" type="number" value={fiscalSettingsForm.superReducedVatRate} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, superReducedVatRate: value })} />
                        <Field label="Timbre fiscal" type="number" value={fiscalSettingsForm.stampDutyAmount} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, stampDutyAmount: value })} />
                        <Field label="FODEC %" type="number" value={fiscalSettingsForm.fodecRate} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, fodecRate: value })} />
                        <Field label="Validite devis (jours)" type="number" value={fiscalSettingsForm.quotationValidityDays} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, quotationValidityDays: value })} />
                        <Field label="Delai paiement (jours)" type="number" value={fiscalSettingsForm.paymentTermsDays} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, paymentTermsDays: value })} />
                        <Field label="Prefixe facture" value={fiscalSettingsForm.invoicePrefix} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, invoicePrefix: value.toUpperCase() })} />
                        <Field label="Prefixe BL" value={fiscalSettingsForm.deliveryPrefix} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, deliveryPrefix: value.toUpperCase() })} />
                        <Field label="Prefixe FA" value={fiscalSettingsForm.supplierInvoicePrefix} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, supplierInvoicePrefix: value.toUpperCase() })} />
                        <Field label="Prefixe devis" value={fiscalSettingsForm.quotationPrefix} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, quotationPrefix: value.toUpperCase() })} />
                        <Field label="Prefixe commande FRS" value={fiscalSettingsForm.purchaseOrderPrefix} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, purchaseOrderPrefix: value.toUpperCase() })} />
                        <Field label="Prefixe commande CLT" value={fiscalSettingsForm.clientOrderPrefix} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, clientOrderPrefix: value.toUpperCase() })} />
                        <ToggleField label="Activer timbre" value={fiscalSettingsForm.stampDutyEnabled} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, stampDutyEnabled: value })} />
                        <ToggleField label="Activer FODEC" value={fiscalSettingsForm.fodecEnabled} onChange={(value) => setFiscalSettingsForm({ ...fiscalSettingsForm, fodecEnabled: value })} />
                      </div>
                      <div className="form-actions">
                        <button className="button primary" type="button" onClick={() => void mutate(async () => {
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
                        }, "Fiscal settings saved", ["fiscalSettings"])}>Save Fiscal Settings</button>
                      </div>
                      <p className="panel-subtle">These defaults are configurable because Tunisian fiscal handling can vary by regime, document type, and business sector.</p>
                    </article>
                  </section>
                </>
              ) : null}

              {active === "reports" && salesReport && purchaseReport && paymentReport && balanceReport ? (
                <>
                  <section className="metrics-grid">
                    <article className="metric-card">
                      <span className="trend up">sales</span>
                      <h3>Sales Report</h3>
                      <strong>{money(salesReport.totals.totalAmount)}</strong>
                      <p>{salesReport.totals.count} invoices, {money(salesReport.totals.balanceAmount)} unpaid</p>
                    </article>
                    <article className="metric-card">
                      <span className="trend stable">purchase</span>
                      <h3>Purchase Report</h3>
                      <strong>{money(purchaseReport.totals.totalAmount)}</strong>
                      <p>{purchaseReport.totals.count} invoices, {money(purchaseReport.totals.balanceAmount)} open</p>
                    </article>
                    <article className="metric-card">
                      <span className="trend up">cash</span>
                      <h3>Inbound Payments</h3>
                      <strong>{money(paymentReport.inboundAmount)}</strong>
                      <p>{paymentReport.count} payments recorded in total</p>
                    </article>
                    <article className="metric-card">
                      <span className="trend down">balance</span>
                      <h3>Receivables</h3>
                      <strong>{money(balanceReport.receivablesTotal)}</strong>
                      <p>{balanceReport.overdueReceivables} overdue receivable invoices</p>
                    </article>
                  </section>

                  <section className="content-grid">
                    <article className="panel">
                      <div className="panel-heading">
                        <div><p className="eyebrow">Exports</p><h3>Download reports</h3></div>
                        <div className="workspace-actions">
                          <a className="button secondary" href="#" onClick={(event) => { event.preventDefault(); void downloadExportBlob(api.salesReportExcel(), "sales-report.xlsx"); }}>Sales Excel</a>
                          <a className="button secondary" href="#" onClick={(event) => { event.preventDefault(); void downloadExportBlob(api.purchaseReportExcel(), "purchase-report.xlsx"); }}>Purchase Excel</a>
                          <a className="button secondary" href="#" onClick={(event) => { event.preventDefault(); void downloadExportBlob(api.paymentReportExcel(), "payment-report.xlsx"); }}>Payment Excel</a>
                        </div>
                      </div>
                      <p className="panel-subtle">Use these exports for accounting follow-up, debt review, and period-end analysis.</p>
                    </article>

                    <article className="panel">
                      <p className="eyebrow">Balances</p>
                      <h3>Clients and suppliers</h3>
                      <ul className="stack-list">
                        {balanceReport.clients.slice(0, 4).map((item) => <li key={`client-${item.id}`}><div><strong>{item.name}</strong><span>{item.code}</span></div><div className="right-align"><strong>{money(item.balance)}</strong><span>{item.paymentTerms ?? "-"}</span></div></li>)}
                        {balanceReport.suppliers.slice(0, 4).map((item) => <li key={`supplier-${item.id}`}><div><strong>{item.name}</strong><span>{item.code}</span></div><div className="right-align"><strong>{money(item.balance)}</strong><span>{item.paymentTerms ?? "-"}</span></div></li>)}
                      </ul>
                    </article>
                  </section>

                  <section className="content-grid">
                    <article className="panel">
                      <p className="eyebrow">Sales</p>
                      <h3>Latest invoices</h3>
                      <div className="table-wrap">
                        <table><thead><tr><th>Invoice</th><th>Client</th><th>Total</th><th>Balance</th></tr></thead><tbody>
                          {salesReport.invoices.slice(0, 6).map((item) => <tr key={item.id}><td>{item.invoiceNumber}</td><td>{item.clientName}</td><td>{money(item.totalAmount)}</td><td>{money(item.balanceDue)}</td></tr>)}
                        </tbody></table>
                      </div>
                    </article>
                    <article className="panel">
                      <p className="eyebrow">Purchases</p>
                      <h3>Latest supplier invoices</h3>
                      <div className="table-wrap">
                        <table><thead><tr><th>Invoice</th><th>Supplier</th><th>Total</th><th>Balance</th></tr></thead><tbody>
                          {purchaseReport.invoices.slice(0, 6).map((item) => <tr key={item.id}><td>{item.invoiceNumber}</td><td>{item.supplierName}</td><td>{money(item.totalAmount)}</td><td>{money(item.balanceDue)}</td></tr>)}
                        </tbody></table>
                      </div>
                    </article>
                  </section>
                </>
              ) : null}

              {active === "categories" ? (
                <section className="module-grid">
                  <article className="panel form-panel">
                    <p className="eyebrow">Category Form</p>
                    <div className="form-grid">
                      <Field label="Code" value={categoryForm.code} onChange={(value) => setCategoryForm({ ...categoryForm, code: value })} />
                      <Field label="Name" value={categoryForm.name} onChange={(value) => setCategoryForm({ ...categoryForm, name: value })} />
                    </div>
                    <div className="form-actions"><button className="button primary" type="button" onClick={() => void mutate(async () => { editingCategoryId ? await api.updateCategory(editingCategoryId, categoryForm) : await api.createCategory(categoryForm); setCategoryForm(emptyCategory); setEditingCategoryId(null); }, "Category saved", ["categories", "dashboard"])}>Save Category</button></div>
                  </article>
                  <article className="panel table-panel">
                    <div className="panel-heading"><div><p className="eyebrow">Categories</p><h3>Item structure</h3></div><input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" /></div>
                    <div className="table-wrap"><table><thead><tr><th>Code</th><th>Name</th><th>Products</th><th>Actions</th></tr></thead><tbody>{pagedCategories.map((item) => <tr key={item.id}><td>{item.code}</td><td>{item.name}</td><td>{item.productCount}</td><td className="row-actions"><button type="button" onClick={() => { setEditingCategoryId(item.id); setCategoryForm({ code: item.code, name: item.name, description: item.description ?? "", isActive: item.isActive }); }}>Edit</button><button type="button" onClick={() => void mutate(() => api.deleteCategory(item.id), "Category deleted", ["categories", "dashboard"])}>Delete</button></td></tr>)}</tbody></table></div>
                    {renderRegistryPagination("categories", filteredCategories.length, categoryPage)}
                  </article>
                </section>
              ) : null}

              {active === "warehouses" ? (
                <section className="module-grid">
                  <article className="panel form-panel">
                    <p className="eyebrow">Warehouse Form</p>
                    <div className="form-grid">
                      <Field label="Code" value={warehouseForm.code} onChange={(value) => setWarehouseForm({ ...warehouseForm, code: value })} />
                      <Field label="Name" value={warehouseForm.name} onChange={(value) => setWarehouseForm({ ...warehouseForm, name: value })} />
                      <Field label="Location" value={warehouseForm.location} onChange={(value) => setWarehouseForm({ ...warehouseForm, location: value })} />
                    </div>
                    <div className="form-actions"><button className="button primary" type="button" onClick={() => void mutate(async () => { editingWarehouseId ? await api.updateWarehouse(editingWarehouseId, warehouseForm) : await api.createWarehouse(warehouseForm); setWarehouseForm(emptyWarehouse); setEditingWarehouseId(null); }, "Warehouse saved", ["warehouses"])}>Save Warehouse</button></div>
                  </article>
                  <article className="panel table-panel">
                    <div className="panel-heading"><div><p className="eyebrow">Warehouses</p><h3>Storage locations</h3></div><input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" /></div>
                    <div className="table-wrap"><table><thead><tr><th>Code</th><th>Name</th><th>Location</th><th>Items</th><th>Actions</th></tr></thead><tbody>{pagedWarehouses.map((item) => <tr key={item.id}><td>{item.code}</td><td>{item.name}</td><td>{item.location ?? "-"}</td><td>{item.itemCount}</td><td className="row-actions"><button type="button" onClick={() => { setEditingWarehouseId(item.id); setWarehouseForm({ code: item.code, name: item.name, location: item.location ?? "", notes: item.notes ?? "", isActive: item.isActive }); }}>Edit</button><button type="button" onClick={() => void mutate(() => api.deleteWarehouse(item.id), "Warehouse deleted", ["warehouses", "dashboard"])}>Delete</button></td></tr>)}</tbody></table></div>
                    {renderRegistryPagination("warehouses", filteredWarehouses.length, warehousePage)}
                  </article>
                </section>
              ) : null}

              {active === "products" ? (
                <section className="section-overview">
                  <article className="panel table-panel">
                    <div className="section-toolbar">
                      <div>
                        <p className="eyebrow">Articles</p>
                        <h3>Liste des articles</h3>
                      </div>
                      <div className="workspace-actions">
                        <button className="button secondary compact-button" type="button" onClick={() => openProductEditor()}><Icon name="new" />Nouveau</button>
                        <button className="button secondary compact-button" type="button" onClick={() => { setProductImportOpen(true); setProductImportRows([]); setProductImportResult(null); }}><Icon name="import" />Import CSV</button>
                        <a className="button secondary compact-button" href="#" onClick={(event) => { event.preventDefault(); void downloadExportBlob(api.exportProductsCsv(), "articles.csv"); }}><Icon name="export" />Export CSV</a>
                        <input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Recherche code, designation, code-barres" />
                      </div>
                    </div>
                    <div className="products-filters-bar">
                      <label className="field compact-field products-filter">
                        <span>Categorie</span>
                        <select value={productCategoryFilter} onChange={(event) => setProductCategoryFilter(event.target.value)}>
                          <option value="all">Toutes les categories</option>
                          {categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}
                        </select>
                      </label>
                      <label className="field compact-field products-filter">
                        <span>Etat</span>
                        <select value={productStatusFilter} onChange={(event) => setProductStatusFilter(event.target.value)}>
                          <option value="all">Tous les etats</option>
                          <option value="active">Actifs</option>
                          <option value="inactive">Inactifs</option>
                        </select>
                      </label>
                      <label className="field compact-field products-filter">
                        <span>Stock</span>
                        <select value={productStockFilter} onChange={(event) => setProductStockFilter(event.target.value)}>
                          <option value="all">Tout le stock</option>
                          <option value="out">En rupture</option>
                          <option value="low">Stock faible</option>
                          <option value="ok">Stock suffisant</option>
                        </select>
                      </label>
                      <div className="products-filter-results">
                        <span>{filteredProducts.length} article{filteredProducts.length > 1 ? "s" : ""} affiche{filteredProducts.length > 1 ? "s" : ""}</span>
                        {hasActiveProductFilters ? (
                          <button className="link-button" type="button" onClick={clearProductFilters}>Effacer les filtres</button>
                        ) : null}
                      </div>
                    </div>
                    <div className="products-summary-strip">
                      <div><span>Articles actifs</span><strong>{filteredProducts.filter((item) => item.isActive).length}</strong></div>
                      <div><span>Articles affiches</span><strong>{filteredProducts.length}</strong></div>
                      <div><span>Stock total</span><strong>{filteredProducts.reduce((sum, item) => sum + item.totalStock, 0)}</strong></div>
                      <div><span>Valeur stock (achat)</span><strong>{money(filteredProducts.reduce((sum, item) => sum + item.totalStock * item.purchasePrice, 0))}</strong></div>
                    </div>
                    <div className="table-wrap article-table-wrap">
                      <table className="article-registry-table">
                        <thead>
                          <tr>
                            <th><button className="article-sort-button" type="button" onClick={() => toggleProductSort("code")}>Code Article {productSortArrow("code")}</button></th>
                            <th><button className="article-sort-button" type="button" onClick={() => toggleProductSort("name")}>Designation {productSortArrow("name")}</button></th>
                            <th><button className="article-sort-button" type="button" onClick={() => toggleProductSort("categoryName")}>Categorie {productSortArrow("categoryName")}</button></th>
                            <th>Code-barres</th>
                            <th>Unite</th>
                            <th>Cond.</th>
                            <th className="num"><button className="article-sort-button" type="button" onClick={() => toggleProductSort("totalStock")}>Stock {productSortArrow("totalStock")}</button></th>
                            <th className="num"><button className="article-sort-button" type="button" onClick={() => toggleProductSort("purchasePrice")}>Prix Achat {productSortArrow("purchasePrice")}</button></th>
                            <th className="num"><button className="article-sort-button" type="button" onClick={() => toggleProductSort("wholesalePrice")}>Prix Vente {productSortArrow("wholesalePrice")}</button></th>
                            <th className="num"><button className="article-sort-button" type="button" onClick={() => toggleProductSort("taxRate")}>TVA {productSortArrow("taxRate")}</button></th>
                            <th><button className="article-sort-button" type="button" onClick={() => toggleProductSort("isActive")}>Etat {productSortArrow("isActive")}</button></th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pagedProducts.map((item) => (
                            <tr
                              key={item.id}
                              className={productContextMenu?.productId === item.id ? "table-row-active" : ""}
                              onDoubleClick={() => openProductEditor(item)}
                              onContextMenu={(event) => openProductContextMenu(item, event)}
                            >
                              <td>{item.code}</td>
                              <td>
                                <div className="article-designation-cell">
                                  <strong>{item.name}</strong>
                                  <span>{item.description || item.categoryName}</span>
                                </div>
                              </td>
                              <td>{item.categoryName}</td>
                              <td>{item.barcode ?? "-"}</td>
                              <td>{item.unitLabel}</td>
                              <td>{item.packagingFormat ?? "-"}</td>
                              <td className="num">{item.totalStock}</td>
                              <td className="num">{money(item.purchasePrice)}</td>
                              <td className="num">{money(item.wholesalePrice)}</td>
                              <td className="num">{item.taxRate}%</td>
                              <td><span className={item.isActive ? "status-chip validated" : "status-chip cancelled"}>{item.isActive ? "ACTIF" : "INACTIF"}</span></td>
                              <td className="registry-actions-cell">
                                <div className="registry-actions">
                                  <button className="icon-action-button" type="button" title="Ouvrir fiche article" onClick={() => openProductDetails(item)}><Icon name="open" /></button>
                                  <button className="icon-action-button" type="button" title="Modifier" onClick={() => openProductEditor(item)}><Icon name="edit" /></button>
                                  <button className="icon-action-button" type="button" title="Actions article" onClick={(event) => openProductContextMenu(item, event)}><Icon name="search" /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredProducts.length === 0 ? (
                            <tr>
                              <td colSpan={12}>
                                <div className="articles-empty-state">
                                  <strong>Aucun article trouve</strong>
                                  <span>Modifiez la recherche ou les filtres pour afficher des articles.</span>
                                  {hasActiveProductFilters ? (
                                    <button className="button secondary compact-button" type="button" onClick={clearProductFilters}>Effacer la recherche et les filtres</button>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          ) : null}
                        </tbody>
                        {filteredProducts.length > 0 ? (
                          <tfoot>
                            <tr className="article-totals-row">
                              <td colSpan={6}>Total sur {filteredProducts.length} article{filteredProducts.length > 1 ? "s" : ""}</td>
                              <td className="num">{filteredProducts.reduce((sum, item) => sum + item.totalStock, 0)}</td>
                              <td className="num">{money(filteredProducts.reduce((sum, item) => sum + item.totalStock * item.purchasePrice, 0))}</td>
                              <td className="num">{money(filteredProducts.reduce((sum, item) => sum + item.totalStock * item.wholesalePrice, 0))}</td>
                              <td colSpan={3} />
                            </tr>
                          </tfoot>
                        ) : null}
                      </table>
                    </div>
                    {renderRegistryPagination("products", filteredProducts.length, productPage)}
                  </article>
                  {productImportOpen ? (
                    <div className="modal-overlay">
                      <div className="modal-dialog lookup-dialog">
                        <div className="modal-header">
                          <div><p className="eyebrow">Import CSV</p><h3>Produits</h3></div>
                          <button className="toolbar-icon" type="button" onClick={() => setProductImportOpen(false)}><Icon name="close" /></button>
                        </div>
                        <div className="workspace-actions">
                          <label className="button secondary compact-button">
                            <Icon name="import" />Choisir fichier CSV
                            <input
                              type="file"
                              accept=".csv,text/csv"
                              hidden
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (!file) {
                                  return;
                                }

                                void file.text().then((raw) => {
                                  setProductImportRows(parseCsvRows(raw));
                                  setProductImportResult(null);
                                });
                              }}
                            />
                          </label>
                          <button className="button secondary compact-button" type="button" onClick={() => {
                            const sample = "code,barcode,designation,category_code,category_name,purchase_price,sale_price,retail_price,tax_rate,reorder_point,unit,packaging\nART001,6190000000012,Stylo Bleu,PAP,Papeterie,0.500,0.800,1.000,19,10,pcs,boite";
                            const blob = new Blob([sample], { type: "text/csv;charset=utf-8" });
                            const url = URL.createObjectURL(blob);
                            const link = document.createElement("a");
                            link.href = url;
                            link.download = "products-template.csv";
                            link.click();
                            URL.revokeObjectURL(url);
                          }}><Icon name="save" />Template CSV</button>
                          <button className="button primary compact-button" type="button" disabled={productImportRows.length === 0 || productImportRows.some((row) => row.errors.length > 0)} onClick={() => void mutate(async () => {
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
                          }, "Product import completed", ["products", "categories", "dashboard"])}><Icon name="import" />Importer</button>
                        </div>
                        {productImportResult ? <p className="panel-subtle">{productImportResult.imported} lignes traitees, {productImportResult.created} crees, {productImportResult.updated} mises a jour.</p> : null}
                        <div className="table-wrap">
                          <table>
                            <thead><tr><th>Code</th><th>Barcode</th><th>Designation</th><th>Categorie</th><th>Achat</th><th>Vente</th><th>TVA</th><th>Erreurs</th></tr></thead>
                            <tbody>
                              {productImportRows.map((row, index) => (
                                <tr key={`import-row-${index}`}>
                                  <td>{row.code}</td>
                                  <td>{row.barcode || "-"}</td>
                                  <td>{row.name}</td>
                                  <td>{row.categoryName}</td>
                                  <td>{row.purchasePrice}</td>
                                  <td>{row.wholesalePrice}</td>
                                  <td>{row.taxRate}</td>
                                  <td>{row.errors.join(", ") || "-"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {productContextMenu && selectedProductForContext ? (
                    <div className="context-menu-shell" style={{ left: productContextMenu.x, top: productContextMenu.y }}>
                      <button type="button" className="context-menu-item" onClick={() => openProductEditor()}>
                        <Icon name="new" />
                        <span>Nouveau article</span>
                        <strong>F1</strong>
                      </button>
                      <button type="button" className="context-menu-item" onClick={() => openProductEditor(selectedProductForContext)}>
                        <Icon name="edit" />
                        <span>Modifier article</span>
                        <strong>F2</strong>
                      </button>
                      <button type="button" className="context-menu-item danger" onClick={() => void mutate(() => api.deleteProduct(selectedProductForContext.id), "Article supprime", ["products", "categories", "dashboard"])}>
                        <Icon name="delete" />
                        <span>Supprimer article</span>
                        <strong>Suppr</strong>
                      </button>
                      <button type="button" className="context-menu-item" onClick={() => openProductMovementHistory(selectedProductForContext.id)}>
                        <Icon name="history" />
                        <span>Historique mouvements</span>
                        <strong>Alt+H</strong>
                      </button>
                      <button type="button" className="context-menu-item" onClick={() => openProductStockDialog(selectedProductForContext.id, "ADJUSTMENT_IN")}>
                        <Icon name="add-line" />
                        <span>Entree en stock</span>
                        <strong>Alt+E</strong>
                      </button>
                      <button type="button" className="context-menu-item" onClick={() => openProductStockDialog(selectedProductForContext.id, "ADJUSTMENT_OUT")}>
                        <Icon name="remove-line" />
                        <span>Sortie du stock</span>
                        <strong>Alt+S</strong>
                      </button>
                      <button type="button" className="context-menu-item" onClick={() => openProductDetails(selectedProductForContext)}>
                        <Icon name="open" />
                        <span>Voir fiche article</span>
                        <strong>Alt+V</strong>
                      </button>
                      <button type="button" className="context-menu-item" onClick={() => openProductFamilyDialog(selectedProductForContext.id)}>
                        <Icon name="package" />
                        <span>Affecter familles</span>
                        <strong>Alt+A</strong>
                      </button>
                    </div>
                  ) : null}

                  {productHistoryProductId && selectedProductForHistory ? (
                    <div className="modal-overlay">
                      <div className="modal-dialog lookup-dialog">
                        <div className="modal-header">
                          <div>
                            <p className="eyebrow">Historique article</p>
                            <h3>{selectedProductForHistory.code} - {selectedProductForHistory.name}</h3>
                          </div>
                          <button className="toolbar-icon" type="button" onClick={() => setProductHistoryProductId(null)}><Icon name="close" /></button>
                        </div>
                        <div className="article-history-summary">
                          <div><span>Stock total</span><strong>{selectedProductForHistory.totalStock}</strong></div>
                          <div><span>Prix Achat</span><strong>{money(selectedProductForHistory.purchasePrice)}</strong></div>
                          <div><span>Prix Vente</span><strong>{money(selectedProductForHistory.wholesalePrice)}</strong></div>
                          <div><span>TVA</span><strong>{selectedProductForHistory.taxRate}%</strong></div>
                        </div>
                        <div className="table-wrap">
                          <table>
                            <thead><tr><th>Date</th><th>Depot</th><th>Type</th><th>Qte</th><th>Avant</th><th>Apres</th><th>Utilisateur</th></tr></thead>
                            <tbody>
                              {selectedProductMovementRows.map((item) => (
                                <tr key={item.id}>
                                  <td>{new Date(item.createdAt).toLocaleString("fr-TN")}</td>
                                  <td>{item.warehouseName}</td>
                                  <td>{item.type}</td>
                                  <td>{item.quantity}</td>
                                  <td>{item.previousQuantity}</td>
                                  <td>{item.newQuantity}</td>
                                  <td>{item.createdBy ?? "-"}</td>
                                </tr>
                              ))}
                              {selectedProductMovementRows.length === 0 ? <tr><td colSpan={7}>Aucun mouvement pour cet article.</td></tr> : null}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {productStockAction ? (
                    <div className="modal-overlay">
                      <div className="modal-dialog product-stock-dialog">
                        <div className="modal-header">
                          <div>
                            <p className="eyebrow">Stock rapide</p>
                            <h3>{productStockAction.mode === "ADJUSTMENT_IN" ? "Entree en stock" : "Sortie du stock"}</h3>
                          </div>
                          <button className="toolbar-icon" type="button" onClick={() => setProductStockAction(null)}><Icon name="close" /></button>
                        </div>
                        <div className="form-grid">
                          <Field label="Article" value={`${products.find((item) => item.id === adjustmentForm.productId)?.code ?? ""} ${products.find((item) => item.id === adjustmentForm.productId)?.name ?? ""}`.trim()} onChange={() => undefined} />
                          <label className="field">
                            <span>Depot</span>
                            <select value={adjustmentForm.warehouseId} onChange={(event) => setAdjustmentForm({ ...adjustmentForm, warehouseId: event.target.value })}>
                              <option value="">Choisir depot</option>
                              {warehouses.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}
                            </select>
                          </label>
                          <Field label="Quantite" type="number" value={adjustmentForm.quantityDelta} onChange={(value) => setAdjustmentForm({ ...adjustmentForm, quantityDelta: value })} />
                          <Field label="Note" value={adjustmentForm.notes} onChange={(value) => setAdjustmentForm({ ...adjustmentForm, notes: value })} />
                        </div>
                        <div className="form-actions">
                          <button className="button secondary" type="button" onClick={() => setProductStockAction(null)}>Fermer</button>
                          <button className="button primary" type="button" onClick={() => void mutate(async () => {
                            await api.adjustStock({ ...adjustmentForm, quantityDelta: Number(adjustmentForm.quantityDelta) });
                            setProductStockAction(null);
                            setAdjustmentForm(emptyAdjustment);
                          }, productStockAction.mode === "ADJUSTMENT_IN" ? "Entree en stock enregistree" : "Sortie du stock enregistree", ["stockLevels", "stockMovements", "dashboard"])}>Valider</button>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {productFamilyProductId && selectedProductForFamily ? (
                    <div className="modal-overlay">
                      <div className="modal-dialog product-stock-dialog">
                        <div className="modal-header">
                          <div>
                            <p className="eyebrow">Famille article</p>
                            <h3>{selectedProductForFamily.code} - {selectedProductForFamily.name}</h3>
                          </div>
                          <button className="toolbar-icon" type="button" onClick={() => setProductFamilyProductId(null)}><Icon name="close" /></button>
                        </div>
                        <div className="form-grid">
                          <Field label="Article" value={selectedProductForFamily.name} onChange={() => undefined} />
                          <label className="field">
                            <span>Categorie / Famille</span>
                            <select value={productFamilyCategoryId || selectedProductForFamily.categoryId} onChange={(event) => setProductFamilyCategoryId(event.target.value)}>
                              <option value="">Choisir famille</option>
                              {categories.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}
                            </select>
                          </label>
                        </div>
                        <div className="form-actions">
                          <button className="button secondary" type="button" onClick={() => setProductFamilyProductId(null)}>Fermer</button>
                          <button className="button primary" type="button" onClick={() => void mutate(async () => {
                            const categoryId = productFamilyCategoryId || selectedProductForFamily.categoryId;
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
                            setProductFamilyCategoryId(null);
                          }, "Famille article mise a jour", ["products", "categories"])}>Affecter</button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {clientContextMenu && selectedClientForContext ? (
                <div className="context-menu-shell" style={{ left: clientContextMenu.x, top: clientContextMenu.y }}>
                  <button type="button" className="context-menu-item" onClick={openNewClientEditor}>
                    <Icon name="new" />
                    <span>Nouveau client</span>
                    <strong>F1</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openClientDetails(selectedClientForContext.id)}>
                    <Icon name="open" />
                    <span>Voir fiche client</span>
                    <strong>Enter</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openEditClientEditor(selectedClientForContext)}>
                    <Icon name="edit" />
                    <span>Modifier client</span>
                    <strong>F2</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openClientDetails(selectedClientForContext.id)}>
                    <Icon name="history" />
                    <span>Compte / historique</span>
                    <strong>Alt+H</strong>
                  </button>
                  <button type="button" className="context-menu-item danger" onClick={() => void mutate(() => api.deleteClient(selectedClientForContext.id), "Client deleted", ["clients", "dashboard"])}>
                    <Icon name="delete" />
                    <span>Supprimer client</span>
                    <strong>Suppr</strong>
                  </button>
                </div>
              ) : null}

              {supplierContextMenu && selectedSupplierForContext ? (
                <div className="context-menu-shell" style={{ left: supplierContextMenu.x, top: supplierContextMenu.y }}>
                  <button type="button" className="context-menu-item" onClick={() => openSupplierEditor()}>
                    <Icon name="new" />
                    <span>Nouveau fournisseur</span>
                    <strong>F1</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openSupplierEditor(selectedSupplierForContext)}>
                    <Icon name="edit" />
                    <span>Modifier fournisseur</span>
                    <strong>F2</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openSupplierDetails(selectedSupplierForContext)}>
                    <Icon name="open" />
                    <span>Voir fiche fournisseur</span>
                    <strong>Alt+V</strong>
                  </button>
                  <button type="button" className="context-menu-item danger" onClick={() => void mutate(() => api.deleteSupplier(selectedSupplierForContext.id), "Supplier deleted", ["suppliers", "dashboard"])}>
                    <Icon name="delete" />
                    <span>Supprimer fournisseur</span>
                    <strong>Suppr</strong>
                  </button>
                </div>
              ) : null}

              {documentContextMenu && selectedDocumentForContext ? (
                <div className="context-menu-shell" style={{ left: documentContextMenu.x, top: documentContextMenu.y }}>
                  <button type="button" className="context-menu-item" onClick={() => openNewDocumentEditor("DELIVERY_NOTE")}>
                    <Icon name="new" />
                    <span>Nouveau BL</span>
                    <strong>F1</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => void openBusinessDocument(selectedDocumentForContext.id, { separateWindow: true, mode: "view" })}>
                    <Icon name="open" />
                    <span>Ouvrir BL</span>
                    <strong>Enter</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => void openBusinessDocument(selectedDocumentForContext.id, { separateWindow: true, mode: "edit" })}>
                    <Icon name="edit" />
                    <span>Modifier BL</span>
                    <strong>F2</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => void openBusinessDocument(selectedDocumentForContext.id, { preview: true, separateWindow: true, mode: "view" })}>
                    <Icon name="print" />
                    <span>Apercu impression</span>
                    <strong>Ctrl+P</strong>
                  </button>
                  <button type="button" className="context-menu-item" disabled={selectedDocumentForContext.status !== "VALIDATED"} onClick={() => selectedDocumentForContext.status === "VALIDATED" ? void mutate(async () => { const generated = await api.generateBusinessDocument(selectedDocumentForContext.id, "SALES_INVOICE"); await openBusinessDocument(generated.id, { separateWindow: true, mode: "edit" }); }, "Facture generated", ["businessDocuments", "deliveryNoteRegistry", "dashboard"]) : undefined}>
                    <Icon name="invoice" />
                    <span>Generer facture</span>
                    <strong>Alt+F</strong>
                  </button>
                  <button type="button" className="context-menu-item danger" disabled={selectedDocumentForContext.status !== "DRAFT"} onClick={() => selectedDocumentForContext.status === "DRAFT" ? void mutate(async () => { await api.cancelBusinessDocument(selectedDocumentForContext.id); }, "Bon de livraison annule", ["businessDocuments", "deliveryNoteRegistry", "dashboard"]) : undefined}>
                    <Icon name="cancel" />
                    <span>Annuler BL</span>
                    <strong>Esc</strong>
                  </button>
                </div>
              ) : null}

              {purchaseContextMenu && selectedPurchaseForContext ? (
                <div className="context-menu-shell" style={{ left: purchaseContextMenu.x, top: purchaseContextMenu.y }}>
                  <button type="button" className="context-menu-item" onClick={() => openStandaloneSectionWindow("purchases")}>
                    <Icon name="new" />
                    <span>Nouvel achat</span>
                    <strong>F1</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openPurchaseInvoiceOperation(selectedPurchaseForContext.id, { mode: "view", separateWindow: true })}>
                    <Icon name="open" />
                    <span>Voir facture achat</span>
                    <strong>Entrer</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openPurchaseInvoiceOperation(selectedPurchaseForContext.id, { mode: "edit", separateWindow: true })}>
                    <Icon name="edit" />
                    <span>Modifier facture achat</span>
                    <strong>F2</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => setPurchaseForm({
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
                  })}>
                    <Icon name="edit" />
                    <span>Reprendre dans saisie</span>
                    <strong>Alt+R</strong>
                  </button>
                  <button type="button" className="context-menu-item" disabled={selectedPurchaseForContext.status !== "DRAFT"} onClick={() => selectedPurchaseForContext.status === "DRAFT" ? void mutate(async () => { await api.validatePurchaseInvoice(selectedPurchaseForContext.id); }, "Facture achat validee", ["purchaseInvoices", "suppliers", "stockLevels", "stockMovements", "accountLedger", "dashboard"]) : undefined}>
                    <Icon name="validate" />
                    <span>Valider facture</span>
                    <strong>Alt+V</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => void openPurchaseInvoiceInternalPdf(selectedPurchaseForContext.id)}>
                    <Icon name="print" />
                    <span>Voir facture PDF</span>
                    <strong>Ctrl+P</strong>
                  </button>
                </div>
              ) : null}

              {salesContextMenu && selectedSalesForContext ? (
                <div className="context-menu-shell" style={{ left: salesContextMenu.x, top: salesContextMenu.y }}>
                  <button type="button" className="context-menu-item" onClick={() => openStandaloneSectionWindow("sales")}>
                    <Icon name="new" />
                    <span>Nouvelle facture</span>
                    <strong>F1</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openSalesInvoiceOperation(selectedSalesForContext.id, { mode: "view", separateWindow: true })}>
                    <Icon name="open" />
                    <span>Voir facture vente</span>
                    <strong>Entrer</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openSalesInvoiceOperation(selectedSalesForContext.id, { mode: "edit", separateWindow: true })}>
                    <Icon name="edit" />
                    <span>Modifier facture vente</span>
                    <strong>F2</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => setSalesForm({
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
                  })}>
                    <Icon name="edit" />
                    <span>Reprendre dans saisie</span>
                    <strong>Alt+R</strong>
                  </button>
                  <button type="button" className="context-menu-item" disabled={selectedSalesForContext.status !== "DRAFT"} onClick={() => selectedSalesForContext.status === "DRAFT" ? void mutate(async () => { await api.validateSalesInvoice(selectedSalesForContext.id); }, "Facture vente validee", ["salesInvoices", "clients", "stockLevels", "stockMovements", "accountLedger", "dashboard"]) : undefined}>
                    <Icon name="validate" />
                    <span>Valider facture</span>
                    <strong>Alt+V</strong>
                  </button>
                  <button type="button" className="context-menu-item" disabled={selectedSalesForContext.status !== "POSTED"} onClick={() => selectedSalesForContext.status === "POSTED" ? void mutate(async () => { await generateCreditNoteFromSalesInvoice(selectedSalesForContext.id); }, "Facture d'avoir generee", ["businessDocuments", "deliveryNoteRegistry", "dashboard"]) : undefined}>
                    <Icon name="invoice" />
                    <span>Generer avoir</span>
                    <strong>Alt+A</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openInternalPreview({ kind: "sales-invoice", id: selectedSalesForContext.id })}>
                    <Icon name="print" />
                    <span>Voir facture PDF</span>
                    <strong>Ctrl+P</strong>
                  </button>
                </div>
              ) : null}

              {paymentContextMenu && selectedPaymentForContext ? (
                <div className="context-menu-shell" style={{ left: paymentContextMenu.x, top: paymentContextMenu.y }}>
                  <button type="button" className="context-menu-item" onClick={() => setPaymentForm(createPaymentForm())}>
                    <Icon name="new" />
                    <span>Nouveau reglement</span>
                    <strong>F1</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openPaymentLinkedOperation(selectedPaymentForContext)}>
                    <Icon name="open" />
                    <span>Ouvrir operation liee</span>
                    <strong>Entrer</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => setPaymentForm({
                    ...createPaymentForm(),
                    direction: selectedPaymentForContext.direction,
                    clientId: selectedPaymentForContext.clientId ?? "",
                    supplierId: selectedPaymentForContext.supplierId ?? "",
                  })}>
                    <Icon name="edit" />
                    <span>Reprendre partenaire</span>
                    <strong>Alt+R</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openPaymentOperation(selectedPaymentForContext.id)}>
                    <Icon name="print" />
                    <span>Voir recu PDF</span>
                    <strong>Ctrl+P</strong>
                  </button>
                </div>
              ) : null}

              {stockContextMenu && selectedStockForContext ? (
                <div className="context-menu-shell" style={{ left: stockContextMenu.x, top: stockContextMenu.y }}>
                  <button type="button" className="context-menu-item" onClick={() => openProductDetails(products.find((item) => item.id === selectedStockForContext.productId))}>
                    <Icon name="open" />
                    <span>Voir fiche article</span>
                    <strong>Alt+V</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openProductMovementHistory(selectedStockForContext.productId)}>
                    <Icon name="history" />
                    <span>Historique mouvements</span>
                    <strong>Alt+H</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openProductStockDialog(selectedStockForContext.productId, "ADJUSTMENT_IN", selectedStockForContext.warehouseId)}>
                    <Icon name="add-line" />
                    <span>Entree en stock</span>
                    <strong>Alt+E</strong>
                  </button>
                  <button type="button" className="context-menu-item" onClick={() => openProductStockDialog(selectedStockForContext.productId, "ADJUSTMENT_OUT", selectedStockForContext.warehouseId)}>
                    <Icon name="remove-line" />
                    <span>Sortie du stock</span>
                    <strong>Alt+S</strong>
                  </button>
                </div>
              ) : null}

              {stockMovementContextMenu && selectedStockMovementForContext ? (
                <div className="context-menu-shell" style={{ left: stockMovementContextMenu.x, top: stockMovementContextMenu.y }}>
                  <button
                    type="button"
                    className="context-menu-item"
                    onClick={() => {
                      openInternalPreview({ kind: "stock-movement", id: selectedStockMovementForContext.id });
                      setStockMovementContextMenu(null);
                    }}
                  >
                    <Icon name="print" />
                    <span>Print movement</span>
                  </button>
                  <button
                    type="button"
                    className="context-menu-item"
                    onClick={() => {
                      openProductDetails(products.find((item) => item.id === selectedStockMovementForContext.productId));
                      setStockMovementContextMenu(null);
                    }}
                  >
                    <Icon name="open" />
                    <span>View product card</span>
                  </button>
                </div>
              ) : null}

              {showSupplierEditor ? (
                <section className="route-page-shell">
                  <div className={`route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel supplier-editor-window ${isSupplierReadOnlyView ? "read-only-editor-window" : ""}`} style={getFloatingWindowStyle("supplier-editor")} onMouseDown={() => focusFloatingWindow("supplier-editor")}>
                    <div className="modal-header floating-window-header" onMouseDown={(event) => beginFloatingWindowDrag("supplier-editor", event)}>
                      <div><p className="eyebrow">Fournisseur</p><h3>{isSupplierReadOnlyView ? `Fiche fournisseur ${supplierForm.code}` : editingSupplierId ? `Modif fournisseur ${supplierForm.code}` : "Nv Fournisseur"}</h3></div>
                      <button className="toolbar-icon" type="button" onClick={closeSupplierEditor}><Icon name="close" /></button>
                    </div>
                    <div className="record-toolbar">
                      <button className="toolbar-icon" type="button" title="Nouveau fournisseur" onClick={() => openSupplierEditor()}><Icon name="new" /></button>
                      {isSupplierReadOnlyView ? (
                        <button className="toolbar-icon" type="button" title="Modifier fournisseur" onClick={() => {
                          const supplier = suppliers.find((item) => item.id === editingSupplierId);
                          if (supplier) {
                            openSupplierEditor(supplier);
                          }
                        }}><Icon name="edit" /></button>
                      ) : (
                        <button className="toolbar-icon" type="button" title="Enregistrer fournisseur" onClick={() => void mutate(async () => {
                          const payload = { ...supplierForm, currentBalance: Number(supplierForm.currentBalance) };
                          editingSupplierId ? await api.updateSupplier(editingSupplierId, payload) : await api.createSupplier(payload);
                          closeSupplierEditor();
                        }, "Supplier saved", ["suppliers"])}><Icon name="save" /></button>
                      )}
                      <div className="record-toolbar-title">{isSupplierReadOnlyView ? "Consultation fournisseur" : "Fiche fournisseur"}</div>
                    </div>
                    <div className="record-summary-strip">
                      <div><span>Code</span><strong>{supplierForm.code || "-"}</strong></div>
                      <div><span>Ville</span><strong>{supplierForm.city || "-"}</strong></div>
                      <div><span>Conditions</span><strong>{supplierForm.paymentTerms || "-"}</strong></div>
                      <div><span>Solde</span><strong>{money(Number(supplierForm.currentBalance || 0))}</strong></div>
                    </div>
                    {isSupplierReadOnlyView ? <div className="read-only-banner">Mode consultation. Utilisez Modifier pour changer cette fiche.</div> : null}
                    <fieldset className="editor-fieldset" disabled={isSupplierReadOnlyView}>
                      <div className="form-grid">
                        <Field label="Code" value={supplierForm.code} onChange={(value) => setSupplierForm({ ...supplierForm, code: value })} />
                        <Field label="Societe" value={supplierForm.companyName} onChange={(value) => setSupplierForm({ ...supplierForm, companyName: value })} />
                        <Field label="Contact" value={supplierForm.contactPerson} onChange={(value) => setSupplierForm({ ...supplierForm, contactPerson: value })} />
                        <Field label="Telephone" value={supplierForm.phone} onChange={(value) => setSupplierForm({ ...supplierForm, phone: value })} />
                        <Field label="Ville" value={supplierForm.city} onChange={(value) => setSupplierForm({ ...supplierForm, city: value })} />
                        <Field label="Conditions reglement" value={supplierForm.paymentTerms} onChange={(value) => setSupplierForm({ ...supplierForm, paymentTerms: value })} />
                        <Field label="Solde actuel" type="number" value={supplierForm.currentBalance} onChange={(value) => setSupplierForm({ ...supplierForm, currentBalance: value })} />
                        <Field label="Adresse" value={supplierForm.address} onChange={(value) => setSupplierForm({ ...supplierForm, address: value })} />
                        <Field label="Email" value={supplierForm.email} onChange={(value) => setSupplierForm({ ...supplierForm, email: value })} />
                        <Field label="Matricule fiscale" value={supplierForm.taxRegistration} onChange={(value) => setSupplierForm({ ...supplierForm, taxRegistration: value })} />
                        <label className="field field-span-2"><span>Notes</span><textarea rows={4} value={supplierForm.notes} onChange={(event) => setSupplierForm({ ...supplierForm, notes: event.target.value })} /></label>
                      </div>
                    </fieldset>
                    {isSupplierReadOnlyView && currentSupplierWorkspace ? (
                      <div className="client-account-panel supplier-account-panel">
                        <div className="client-account-summary">
                          <div><span>Code</span><strong>{currentSupplierWorkspace.code}</strong></div>
                          <div><span>Solde</span><strong>{money(currentSupplierWorkspace.currentBalance)}</strong></div>
                          <div><span>Conditions</span><strong>{currentSupplierWorkspace.paymentTerms || "-"}</strong></div>
                          <div><span>Ville</span><strong>{currentSupplierWorkspace.city || "Tunisie"}</strong></div>
                        </div>
                        <div className="client-account-grid">
                          <div className="table-wrap">
                            <table>
                              <thead><tr><th colSpan={4}>Factures fournisseur</th></tr><tr><th>Facture</th><th>Date</th><th>Total</th><th>Reste</th></tr></thead>
                              <tbody>
                                {currentSupplierInvoices.slice(0, 6).map((invoice) => (
                                  <tr key={invoice.id}>
                                    <td>
                                      <button
                                        className="inline-link-button"
                                        type="button"
                                        onClick={() => openPurchaseInvoiceOperation(invoice.id, { mode: "view", separateWindow: true })}
                                      >
                                        {invoice.invoiceNumber}
                                      </button>
                                    </td>
                                    <td>{new Date(invoice.issueDate).toLocaleDateString("fr-TN")}</td>
                                    <td>{money(invoice.totalAmount)}</td>
                                    <td>{money(invoice.balanceDue)}</td>
                                  </tr>
                                ))}
                                {currentSupplierInvoices.length === 0 ? <tr><td colSpan={4}>Aucune facture.</td></tr> : null}
                              </tbody>
                            </table>
                          </div>
                          <div className="table-wrap">
                            <table>
                              <thead><tr><th colSpan={4}>Reglements</th></tr><tr><th>No.</th><th>Date</th><th>Mode</th><th>Montant</th></tr></thead>
                              <tbody>
                                {currentSupplierPayments.slice(0, 6).map((payment) => (
                                  <tr key={payment.id}>
                                    <td>
                                      <button className="inline-link-button" type="button" onClick={() => openPaymentOperation(payment.id)}>
                                        {payment.paymentNumber}
                                      </button>
                                    </td>
                                    <td>{new Date(payment.paymentDate).toLocaleDateString("fr-TN")}</td>
                                    <td>{payment.paymentMethodName}</td>
                                    <td>{money(payment.amount)}</td>
                                  </tr>
                                ))}
                                {currentSupplierPayments.length === 0 ? <tr><td colSpan={4}>Aucun reglement.</td></tr> : null}
                              </tbody>
                            </table>
                          </div>
                        </div>
                        <div className="table-wrap">
                          <table>
                            <thead><tr><th colSpan={5}>Historique compte fournisseur</th></tr><tr><th>Date</th><th>Libelle</th><th>Debit</th><th>Credit</th><th>Document</th></tr></thead>
                            <tbody>
                              {currentSupplierLedgerEntries.slice(0, 8).map((entry) => (
                                <tr key={entry.id}>
                                  <td>{new Date(entry.entryDate).toLocaleDateString("fr-TN")}</td>
                                  <td>{entry.description}</td>
                                  <td>{money(entry.debitAmount)}</td>
                                  <td>{money(entry.creditAmount)}</td>
                                  <td>
                                    {entry.documentId || entry.paymentId ? (
                                      <button className="inline-link-button" type="button" onClick={() => openAccountLedgerOperation(entry)}>
                                        {entry.documentNumber ?? entry.paymentNumber ?? "Ouvrir operation"}
                                      </button>
                                    ) : (
                                      entry.documentNumber ?? entry.paymentNumber ?? "-"
                                    )}
                                  </td>
                                </tr>
                              ))}
                              {currentSupplierLedgerEntries.length === 0 ? <tr><td colSpan={5}>Aucune ecriture.</td></tr> : null}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </section>
              ) : null}

              {showProductEditor ? (
                <ProductEditor
                  key={editingProductId ?? "new"}
                  product={editingProductId ? products.find((item) => item.id === editingProductId) ?? null : null}
                  isProductReadOnlyView={isProductReadOnlyView}
                  categories={categories}
                  suppliers={suppliers}
                  warehouses={warehouses}
                  stockLevels={stockLevels}
                  api={api}
                  mutate={mutate}
                  openProductEditor={openProductEditor}
                  closeProductEditor={closeProductEditor}
                  floatingStyle={getFloatingWindowStyle("product-editor")}
                  onPanelMouseDown={() => focusFloatingWindow("product-editor")}
                    onHeaderMouseDown={(event) => beginFloatingWindowDrag("product-editor", event)}
                    onError={(nextMessage) => setError(nextMessage)}
                  />
              ) : null}

              {active === "stock" ? (
                <>
                  <section className="module-grid stock-grid">
                    <article className="panel form-panel">
                      <p className="eyebrow">Stock Adjustment</p>
                      <div className="form-grid">
                        <label className="field"><span>Product</span><select value={adjustmentForm.productId} onChange={(event) => setAdjustmentForm({ ...adjustmentForm, productId: event.target.value })}><option value="">Select</option>{products.map((item) => <option key={item.id} value={item.id}>{item.code} - {item.name}</option>)}</select></label>
                        <label className="field"><span>Warehouse</span><select value={adjustmentForm.warehouseId} onChange={(event) => setAdjustmentForm({ ...adjustmentForm, warehouseId: event.target.value })}><option value="">Select</option>{warehouses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                        <label className="field"><span>Type</span><select value={adjustmentForm.type} onChange={(event) => setAdjustmentForm({ ...adjustmentForm, type: event.target.value })}><option value="OPENING_BALANCE">Opening Balance</option><option value="ADJUSTMENT_IN">Adjustment In</option><option value="ADJUSTMENT_OUT">Adjustment Out</option><option value="RETURN_IN">Return In</option><option value="RETURN_OUT">Return Out</option></select></label>
                        <Field label="Quantity Delta" type="number" value={adjustmentForm.quantityDelta} onChange={(value) => setAdjustmentForm({ ...adjustmentForm, quantityDelta: value })} />
                      </div>
                      <div className="form-actions"><button className="button primary" type="button" onClick={() => void mutate(async () => { await api.adjustStock({ ...adjustmentForm, quantityDelta: Number(adjustmentForm.quantityDelta) }); setAdjustmentForm(emptyAdjustment); }, "Stock adjusted", ["stockLevels", "stockMovements", "dashboard"])}>Apply Adjustment</button></div>
                    </article>
                    <article className="panel table-panel">
                      <div className="panel-heading"><div><p className="eyebrow">Stock Levels</p><h3>Warehouse quantities</h3></div><input className="server-input compact search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" /></div>
                      <div className="table-wrap"><table><thead><tr><th>Product</th><th>Warehouse</th><th>Qty</th><th>Reserved</th><th>Reorder</th></tr></thead><tbody>{filteredLevels.map((item) => <tr key={item.id} className={stockContextMenu?.productId === item.productId && stockContextMenu?.warehouseId === item.warehouseId ? "table-row-active" : ""} onContextMenu={(event) => openStockContextMenu(item, event)}><td>{item.productName}</td><td>{item.warehouseName}</td><td>{item.quantity}</td><td>{item.reservedQuantity}</td><td>{item.reorderPoint}</td></tr>)}</tbody></table></div>
                    </article>
                  </section>
                  <section className="panel">
                    <p className="eyebrow">Stock Movements</p>
                    <h3>Movement history</h3>
                    <div className="table-wrap"><table><thead><tr><th>Date</th><th>Product</th><th>Warehouse</th><th>Type</th><th>Qty</th><th>Before</th><th>After</th></tr></thead><tbody>{filteredMovements.map((item) => <tr key={item.id} className={stockMovementContextMenu?.movementId === item.id ? "table-row-active" : ""} onContextMenu={(event) => openStockMovementContextMenu(item, event)}><td>{new Date(item.createdAt).toLocaleString()}</td><td>{item.productName}</td><td>{item.warehouseName}</td><td>{item.type}</td><td>{item.quantity}</td><td>{item.previousQuantity}</td><td>{item.newQuantity}</td></tr>)}</tbody></table></div>
                  </section>
                </>
              ) : null}
            </div>
          </article>
        </section>
      </section>
    </main>
  );
}

export default App;
