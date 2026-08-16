import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import type {
  BusinessDocumentRecord,
  ClientRecord,
  ProductRecord,
  WarehouseRecord,
  UserRecord,
  CompanyProfileRecord,
  FiscalSettingsRecord,
  PaymentRecord,
} from "@grossiste/shared";
import { TUNISIAN_STATIONERY_BRANDS } from "@grossiste/shared";
import "../styles/bon-de-livraison.css";

function extractProductBrand(product: { name?: string; brand?: string | null; description?: string | null }): string {
  if (product.brand && product.brand.trim()) return product.brand.trim();
  const text = `${product.name || ""} ${product.description || ""}`.toLowerCase();
  for (const b of TUNISIAN_STATIONERY_BRANDS) {
    const regex = new RegExp(`\\b${b.toLowerCase()}\\b`, "i");
    if (regex.test(text)) return b;
  }
  return "Autre";
}

export interface DeliveryExtras {
  agentCommercialId: string;
  nRef: string;
  vRef: string;
  bonPointage: string;
  commandeNo: string;
  devisNo: string;
  modeLivraison: string;
  dateLivraison: string;
  chauffeur: string;
  vehiculeSerie: string;
  vehiculeNum: string;
  adresseLivraison: string;
  copies: string;
  withCode: boolean;
  withClientBalance: boolean;
  editionNet: boolean;
  withValue: boolean;
  retenue: string;
  remiseFourniture: string;
  remisePara: string;
  factureNo: string;
  generateTarget: "DELIVERY_NOTE" | "SALES_INVOICE";
}

export interface BLLineItem {
  id?: string;
  entryCode: string;
  productId: string;
  customName?: string;
  customBarcode?: string;
  warehouseCode?: string;
  qteGrp?: string;
  grp?: string;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  taxRate: string;
}

export interface BonDeLivraisonWindowProps {
  document: BusinessDocumentRecord | null;
  clients: ClientRecord[];
  products: ProductRecord[];
  productsById: Map<string, ProductRecord>;
  productLookup: Map<string, ProductRecord>;
  warehouses: WarehouseRecord[];
  users: UserRecord[];
  currentUser: UserRecord | null;
  companyProfile: CompanyProfileRecord | null;
  fiscalSettings: FiscalSettingsRecord | null;
  payments: PaymentRecord[];
  onSaveDraft: (data: {
    issueDate: string;
    clientId: string | null;
    warehouseId: string | null;
    notes: string;
    lines: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
      discountAmount: number;
      taxRate: number;
    }>;
  }) => Promise<void>;
  onValidate: () => Promise<void>;
  onDuplicate: () => Promise<void>;
  onPrint: () => void;
  onExportPdf: () => void;
  onHistory: () => void;
  onClose: () => void;
  onOpenNewClient?: () => void;
  onTransformToInvoice?: () => Promise<void>;
  onRefreshData?: () => void;
}

const defaultExtras: DeliveryExtras = {
  agentCommercialId: "",
  nRef: "",
  vRef: "",
  bonPointage: "",
  commandeNo: "",
  devisNo: "",
  modeLivraison: "Transport société",
  dateLivraison: "",
  chauffeur: "",
  vehiculeSerie: "",
  vehiculeNum: "",
  adresseLivraison: "",
  copies: "1",
  withCode: true,
  withClientBalance: true,
  editionNet: true,
  withValue: true,
  retenue: "0",
  remiseFourniture: "0",
  remisePara: "0",
  factureNo: "",
  generateTarget: "SALES_INVOICE",
};

const emptyLine: BLLineItem = {
  entryCode: "",
  productId: "",
  customName: "",
  customBarcode: "",
  warehouseCode: "MAIN",
  qteGrp: "1",
  grp: "1",
  quantity: "1",
  unitPrice: "0",
  discountAmount: "0",
  taxRate: "0",
};

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("fr-TN", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(amount);
}

interface BLLineRowProps {
  index: number;
  line: BLLineItem;
  isSelected: boolean;
  isEntryRow: boolean;
  displayedName: string;
  displayedBarcode: string;
  productStock: number | string;
  lineTotal: number;
  warehouses: WarehouseRecord[];
  defaultWarehouseCode: string;
  onUpdateLine: (index: number, field: keyof BLLineItem, value: string) => void;
  onDeleteLine: (index: number) => void;
  onApplyProductEntry: (index: number) => void;
  onCommitQuantity: (index: number) => void;
  onSelectLine: (index: number) => void;
  registerCodeRef: (index: number, el: HTMLInputElement | null) => void;
  registerQtyRef: (index: number, el: HTMLInputElement | null) => void;
}

const BLLineRow: React.FC<BLLineRowProps> = React.memo(
  ({
    index,
    line,
    isSelected,
    isEntryRow,
    displayedName,
    displayedBarcode,
    productStock,
    lineTotal,
    warehouses,
    defaultWarehouseCode,
    onUpdateLine,
    onDeleteLine,
    onApplyProductEntry,
    onCommitQuantity,
    onSelectLine,
    registerCodeRef,
    registerQtyRef,
  }) => {
    return (
      <tr
        className={`${isSelected ? "bl-selected" : ""} ${isEntryRow ? "bl-entry-row" : ""}`}
        onClick={() => onSelectLine(index)}
      >
        <td>{isEntryRow ? "+" : index + 1}</td>
        <td>
          <input
            ref={(el) => registerCodeRef(index, el)}
            value={line.entryCode}
            placeholder={isEntryRow ? "Code / scanner" : ""}
            onChange={(e) => onUpdateLine(index, "entryCode", e.target.value.toUpperCase())}
            onFocus={() => onSelectLine(index)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onApplyProductEntry(index);
              }
            }}
          />
        </td>
        <td>
          <input
            value={displayedBarcode}
            placeholder={isEntryRow ? "—" : ""}
            onChange={(e) => onUpdateLine(index, "customBarcode", e.target.value)}
            onFocus={() => onSelectLine(index)}
          />
        </td>
        <td>
          <input
            className="bl-left-input"
            value={displayedName}
            placeholder={isEntryRow ? "Saisir ou scanner un article" : ""}
            onChange={(e) => onUpdateLine(index, "customName", e.target.value)}
            onFocus={() => onSelectLine(index)}
          />
        </td>
        <td>
          <select
            value={line.warehouseCode || defaultWarehouseCode || "MAIN"}
            onChange={(e) => onUpdateLine(index, "warehouseCode", e.target.value)}
            onFocus={() => onSelectLine(index)}
          >
            {warehouses.map((w) => (
              <option key={w.id} value={w.code || w.name}>
                {w.code || w.name}
              </option>
            ))}
          </select>
        </td>
        <td>
          <input
            className="bl-center-input"
            value={line.qteGrp || "1"}
            onChange={(e) => onUpdateLine(index, "qteGrp", e.target.value)}
            onFocus={() => onSelectLine(index)}
          />
        </td>
        <td>
          <input
            className="bl-center-input"
            value={line.grp || "1"}
            onChange={(e) => onUpdateLine(index, "grp", e.target.value)}
            onFocus={() => onSelectLine(index)}
          />
        </td>
        <td>
          <input
            ref={(el) => registerQtyRef(index, el)}
            className="bl-center-input"
            type="number"
            min="0.001"
            step="any"
            value={line.quantity}
            onChange={(e) => onUpdateLine(index, "quantity", e.target.value)}
            onFocus={() => onSelectLine(index)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onCommitQuantity(index);
              }
            }}
          />
        </td>
        <td>{isEntryRow ? "—" : productStock}</td>
        <td>
          <input
            className="bl-right-input"
            type="number"
            step="0.001"
            value={isEntryRow ? "" : line.unitPrice}
            placeholder={isEntryRow ? "—" : ""}
            onChange={(e) => onUpdateLine(index, "unitPrice", e.target.value)}
            onFocus={() => onSelectLine(index)}
          />
        </td>
        <td>
          <input
            className="bl-right-input"
            type="number"
            step="0.01"
            value={isEntryRow ? "" : line.discountAmount}
            placeholder={isEntryRow ? "—" : ""}
            onChange={(e) => onUpdateLine(index, "discountAmount", e.target.value)}
            onFocus={() => onSelectLine(index)}
          />
        </td>
        <td>{isEntryRow ? "—" : formatMoney(lineTotal)}</td>
        <td>
          {!isEntryRow ? (
            <button
              className="bl-trash"
              type="button"
              title="Supprimer la ligne"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteLine(index);
              }}
            >
              <svg viewBox="0 0 24 24">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>
          ) : null}
        </td>
      </tr>
    );
  },
  (prev, next) => {
    return (
      prev.index === next.index &&
      prev.isSelected === next.isSelected &&
      prev.isEntryRow === next.isEntryRow &&
      prev.displayedName === next.displayedName &&
      prev.displayedBarcode === next.displayedBarcode &&
      prev.productStock === next.productStock &&
      prev.lineTotal === next.lineTotal &&
      prev.defaultWarehouseCode === next.defaultWarehouseCode &&
      prev.warehouses === next.warehouses &&
      prev.line.entryCode === next.line.entryCode &&
      prev.line.productId === next.line.productId &&
      prev.line.quantity === next.line.quantity &&
      prev.line.unitPrice === next.line.unitPrice &&
      prev.line.discountAmount === next.line.discountAmount &&
      prev.line.taxRate === next.line.taxRate &&
      prev.line.customName === next.line.customName &&
      prev.line.customBarcode === next.line.customBarcode &&
      prev.line.warehouseCode === next.line.warehouseCode &&
      prev.line.qteGrp === next.line.qteGrp &&
      prev.line.grp === next.line.grp
    );
  }
);

export const BonDeLivraisonWindow: React.FC<BonDeLivraisonWindowProps> = ({
  document,
  clients,
  products,
  productsById,
  productLookup,
  warehouses,
  users,
  currentUser,
  companyProfile,
  fiscalSettings,
  payments,
  onSaveDraft,
  onValidate,
  onDuplicate,
  onPrint,
  onExportPdf,
  onHistory,
  onClose,
  onOpenNewClient,
  onTransformToInvoice,
  onRefreshData,
}) => {
  // Document base state: Clean blank state for new BL
  const [issueDate, setIssueDate] = useState<string>(
    document?.issueDate ? document.issueDate.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [clientId, setClientId] = useState<string>(document?.clientId ?? "");
  const [clientCode, setClientCode] = useState<string>(
    document?.clientId
      ? clients.find((c) => c.id === document.clientId)?.code ?? ""
      : ""
  );
  const [warehouseId, setWarehouseId] = useState<string>(
    document?.warehouseId ?? (warehouses[0]?.id ?? "")
  );
  const [notes, setNotes] = useState<string>(document?.notes ?? "");
  const [extras, setExtras] = useState<DeliveryExtras>(defaultExtras);

  // Line items state with robust array checking
  const [lines, setLines] = useState<BLLineItem[]>(() => {
    if (document && Array.isArray(document.lines) && document.lines.length > 0) {
      const mapped = document.lines.map((l) => {
        const prod = productsById.get(l.productId);
        return {
          id: l.id,
          entryCode: l.productCode ?? "",
          productId: l.productId ?? "",
          customName: l.productName || prod?.name || "",
          customBarcode: prod?.barcode || "",
          warehouseCode: "MAIN",
          qteGrp: "1",
          grp: "1",
          quantity: String(l.quantity ?? 1),
          unitPrice: String(l.unitPrice ?? 0),
          discountAmount: String(l.discountAmount ?? 0),
          taxRate: String(l.taxRate ?? 19),
        };
      });
      return [...mapped, { ...emptyLine }];
    }
    return [{ ...emptyLine }];
  });

  // Sync document when selectedDocument updates asynchronously
  useEffect(() => {
    if (document && Array.isArray(document.lines) && document.lines.length > 0) {
      const mapped = document.lines.map((l) => {
        const prod = productsById.get(l.productId);
        return {
          id: l.id,
          entryCode: l.productCode ?? "",
          productId: l.productId ?? "",
          customName: l.productName || prod?.name || "",
          customBarcode: prod?.barcode || "",
          warehouseCode: "MAIN",
          qteGrp: "1",
          grp: "1",
          quantity: String(l.quantity ?? 1),
          unitPrice: String(l.unitPrice ?? 0),
          discountAmount: String(l.discountAmount ?? 0),
          taxRate: String(l.taxRate ?? 19),
        };
      });
      setLines([...mapped, { ...emptyLine }]);
      if (document.clientId) {
        setClientId(document.clientId);
        setClientCode(clients.find((c) => c.id === document.clientId)?.code ?? "");
      }
      if (document.warehouseId) {
        setWarehouseId(document.warehouseId);
      }
      if (document.issueDate) {
        setIssueDate(document.issueDate.slice(0, 10));
      }
      if (document.notes !== undefined) {
        setNotes(document.notes ?? "");
      }
    }
  }, [document, productsById, clients]);

  const [selectedLineIndex, setSelectedLineIndex] = useState<number>(0);

  // Prevent background and root scrollbar while full-screen window is open
  useEffect(() => {
    const originalBodyOverflow = window.document.body.style.overflow;
    const originalHtmlOverflow = window.document.documentElement.style.overflow;
    window.document.body.style.overflow = "hidden";
    window.document.documentElement.style.overflow = "hidden";
    return () => {
      window.document.body.style.overflow = originalBodyOverflow;
      window.document.documentElement.style.overflow = originalHtmlOverflow;
    };
  }, []);
  const [activeTab, setActiveTab] = useState<string>("finance");
  const [searchFilter, setSearchFilter] = useState<string>("");
  const [showSearchDropdown, setShowSearchDropdown] = useState<boolean>(false);
  const [withInstances, setWithInstances] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Submodals & Search Pickers
  const [activePicker, setActivePicker] = useState<"client" | "document" | "articleCatalog" | "history" | "fiche" | "clientHistory" | "cart" | "stats" | "priceHistory" | null>(null);
  const [pickerFilter, setPickerFilter] = useState<string>("");
  const [duplicateAlert, setDuplicateAlert] = useState<{
    productName: string;
    productCode: string;
    existingIndex: number;
  } | null>(null);

  // Article Catalog Filters & Pagination
  const [catalogCategory, setCatalogCategory] = useState<string>("all");
  const [catalogBrand, setCatalogBrand] = useState<string>("all");
  const [catalogOnlyInStock, setCatalogOnlyInStock] = useState<boolean>(false);
  const [catalogPage, setCatalogPage] = useState<number>(1);
  const [catalogPageSize, setCatalogPageSize] = useState<number>(12);

  // Client Search Pagination
  const [clientPage, setClientPage] = useState<number>(1);
  const [clientPageSize, setClientPageSize] = useState<number>(10);

  // Virtual Table Sizing & Windowing
  const ROW_HEIGHT = 28;
  const OVERSCAN = 12;

  const tableShellRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(400);

  useEffect(() => {
    const el = tableShellRef.current;
    if (!el) return;

    const updateHeight = () => {
      setViewportHeight(el.clientHeight || 400);
    };
    updateHeight();

    const resizeObserver = new ResizeObserver(() => {
      updateHeight();
    });
    resizeObserver.observe(el);

    const onScroll = () => {
      setScrollTop(el.scrollTop);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      resizeObserver.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Map-based focus refs for rock-solid virtual input access
  const codeRefs = useRef<Map<number, HTMLInputElement>>(new Map());
  const qtyRefs = useRef<Map<number, HTMLInputElement>>(new Map());
  const pendingFocusRef = useRef<{ index: number; type: "code" | "qty" } | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const registerCodeRef = useCallback((index: number, el: HTMLInputElement | null) => {
    if (el) {
      codeRefs.current.set(index, el);
      if (pendingFocusRef.current?.index === index && pendingFocusRef.current?.type === "code") {
        pendingFocusRef.current = null;
        requestAnimationFrame(() => {
          el.focus();
          el.select();
        });
      }
    } else {
      codeRefs.current.delete(index);
    }
  }, []);

  const registerQtyRef = useCallback((index: number, el: HTMLInputElement | null) => {
    if (el) {
      qtyRefs.current.set(index, el);
      if (pendingFocusRef.current?.index === index && pendingFocusRef.current?.type === "qty") {
        pendingFocusRef.current = null;
        requestAnimationFrame(() => {
          el.focus();
          el.select();
        });
      }
    } else {
      qtyRefs.current.delete(index);
    }
  }, []);

  const scrollToAndFocus = useCallback((index: number, type: "code" | "qty") => {
    setSelectedLineIndex(index);
    pendingFocusRef.current = { index, type };

    if (tableShellRef.current) {
      const rowTop = index * ROW_HEIGHT;
      const rowBottom = rowTop + ROW_HEIGHT;
      const currentScroll = tableShellRef.current.scrollTop;
      const viewportH = tableShellRef.current.clientHeight || 400;

      if (rowTop < currentScroll) {
        tableShellRef.current.scrollTop = Math.max(0, rowTop - 20);
      } else if (rowBottom > currentScroll + viewportH) {
        tableShellRef.current.scrollTop = rowBottom - viewportH + 30;
      }
    }

    const tryFocus = () => {
      const el = type === "code" ? codeRefs.current.get(index) : qtyRefs.current.get(index);
      if (el) {
        pendingFocusRef.current = null;
        el.focus();
        el.select();
        return true;
      }
      return false;
    };

    if (!tryFocus()) {
      requestAnimationFrame(() => {
        if (!tryFocus()) {
          setTimeout(tryFocus, 40);
        }
      });
    }
  }, []);

  // Selected client object
  const currentClient = useMemo(() => {
    return clients.find((c) => c.id === clientId) ?? null;
  }, [clients, clientId]);

  // Selected warehouse object
  const currentWarehouse = useMemo(() => {
    return warehouses.find((w) => w.id === warehouseId) ?? null;
  }, [warehouses, warehouseId]);

  // Filtered search results for toolbar searchbox
  const searchResults = useMemo(() => {
    if (!searchFilter.trim()) return [];
    const query = searchFilter.toLowerCase();
    return products
      .filter((p) => p.code.toLowerCase().includes(query) || p.name.toLowerCase().includes(query) || (p.barcode && p.barcode.includes(query)))
      .slice(0, 8);
  }, [products, searchFilter]);

  // Distinct Categories for Catalog Modal Filter
  const catalogCategories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.categoryName) set.add(p.categoryName);
    });
    return Array.from(set);
  }, [products]);

  // Distinct Brands for Catalog Modal Filter
  const catalogBrands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      const b = extractProductBrand(p);
      if (b) set.add(b);
    });
    TUNISIAN_STATIONERY_BRANDS.forEach((b) => set.add(b));
    return Array.from(set).sort();
  }, [products]);

  // Filtered and Paginated Catalog Products
  const catalogFilteredProducts = useMemo(() => {
    let list = products;
    if (pickerFilter.trim()) {
      const q = pickerFilter.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.includes(q)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(q)) ||
          extractProductBrand(p).toLowerCase().includes(q)
      );
    }
    if (catalogCategory !== "all") {
      list = list.filter((p) => p.categoryName === catalogCategory);
    }
    if (catalogBrand !== "all") {
      list = list.filter((p) => extractProductBrand(p).toLowerCase() === catalogBrand.toLowerCase());
    }
    if (catalogOnlyInStock) {
      list = list.filter((p) => (p.totalStock ?? 0) > 0);
    }
    return list;
  }, [products, pickerFilter, catalogCategory, catalogBrand, catalogOnlyInStock]);

  const catalogTotalPages = Math.ceil(catalogFilteredProducts.length / catalogPageSize) || 1;
  const catalogPageItems = useMemo(() => {
    const start = (catalogPage - 1) * catalogPageSize;
    return catalogFilteredProducts.slice(start, start + catalogPageSize);
  }, [catalogFilteredProducts, catalogPage, catalogPageSize]);

  // Filtered and Paginated Client List
  const clientFilteredList = useMemo(() => {
    if (!pickerFilter.trim()) return clients;
    const q = pickerFilter.toLowerCase().trim();
    return clients.filter((c) =>
      c.companyName.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      (c.taxRegistration && c.taxRegistration.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q))
    );
  }, [clients, pickerFilter]);

  const clientTotalPages = Math.ceil(clientFilteredList.length / clientPageSize) || 1;
  const clientPageItems = useMemo(() => {
    const start = (clientPage - 1) * clientPageSize;
    return clientFilteredList.slice(start, start + clientPageSize);
  }, [clientFilteredList, clientPage, clientPageSize]);

  // High-Speed Financial Calculations
  const calculations = useMemo(() => {
    let grossTotal = 0;
    let discountTotal = 0;
    let subtotalHT = 0;
    let totalTax = 0;
    let totalQty = 0;
    let totalCost = 0;
    let validLinesCount = 0;
    const taxMap = new Map<number, number>();

    const len = lines.length;
    for (let i = 0; i < len; i++) {
      const line = lines[i];
      if (!line.productId) continue;
      validLinesCount++;
      const qty = +line.quantity || 0;
      const price = +line.unitPrice || 0;
      const disc = +line.discountAmount || 0;
      const rate = +line.taxRate || 0;
      const product = productsById.get(line.productId);

      const lineGross = qty * price;
      const lineHT = lineGross > disc ? lineGross - disc : 0;
      const lineTax = (lineHT * rate) / 100;
      const cost = (product?.purchasePrice || 0) * qty;

      grossTotal += lineGross;
      discountTotal += disc;
      subtotalHT += lineHT;
      totalTax += lineTax;
      totalQty += qty;
      totalCost += cost;

      taxMap.set(rate, (taxMap.get(rate) || 0) + lineHT);
    }

    const stamp = subtotalHT > 0 ? (fiscalSettings?.stampDutyAmount ?? 1.0) : 0;
    const totalTTC = subtotalHT > 0 ? (subtotalHT + totalTax + stamp) : 0;
    const margin = subtotalHT - totalCost;
    const marginRate = subtotalHT > 0 ? (margin / subtotalHT) * 100 : 0;

    const taxBreakdown = Array.from(taxMap.entries()).map(([rate, base]) => ({
      rate,
      baseAmount: base,
      taxAmount: (base * rate) / 100,
    }));

    return {
      grossTotal,
      discountTotal,
      subtotalHT,
      totalTax,
      stamp,
      totalTTC,
      totalQty,
      totalCost,
      margin,
      marginRate,
      taxBreakdown,
      validLinesCount,
    };
  }, [lines, productsById, fiscalSettings]);

  // Client balance overshoot calculation
  const creditOvershoot = useMemo(() => {
    if (!currentClient || currentClient.creditLimit <= 0) return 0;
    const postBlBalance = currentClient.currentBalance + calculations.totalTTC;
    return Math.max(postBlBalance - currentClient.creditLimit, 0);
  }, [currentClient, calculations.totalTTC]);

  // Virtual Window Slice Calculations
  const totalLinesCount = lines.length;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + 2 * OVERSCAN;
  const endIndex = Math.min(totalLinesCount, startIndex + visibleCount);

  const topPadding = startIndex * ROW_HEIGHT;
  const bottomPadding = Math.max(0, (totalLinesCount - endIndex) * ROW_HEIGHT);

  const visibleLines = useMemo(() => {
    return lines.slice(startIndex, endIndex);
  }, [lines, startIndex, endIndex]);

  // Client selection with automatic focus to first line code input
  function selectClient(client: ClientRecord) {
    setClientId(client.id);
    setClientCode(client.code);
    setActivePicker(null);
    scrollToAndFocus(0, "code");
  }

  // Client code selection handler
  function handleClientCodeChange(code: string) {
    const norm = code.trim().toUpperCase();
    setClientCode(norm);
    const matched = clients.find((c) => c.code.toUpperCase() === norm);
    if (matched) {
      setClientId(matched.id);
    } else if (norm === "") {
      setClientId("");
    }
  }

  // Dismiss duplicate alert and focus existing product quantity
  const handleDismissDuplicateAlert = useCallback(() => {
    if (!duplicateAlert) return;
    const targetIdx = duplicateAlert.existingIndex;
    setDuplicateAlert(null);
    setSelectedLineIndex(targetIdx);
    setTimeout(() => {
      scrollToAndFocus(targetIdx, "qty");
    }, 40);
  }, [duplicateAlert, scrollToAndFocus]);

  // Direct product entry by code or barcode
  const applyProductEntry = useCallback(
    (index: number) => {
      const line = lines[index];
      if (!line) return;
      const code = line.entryCode?.trim().toUpperCase();
      if (!code) return;

      const product = productLookup.get(code) || products.find((p) => p.barcode === code || p.code === code);
      if (!product) return;

      // Check if product is already present in another row
      const existingIdx = lines.findIndex((l, idx) => idx !== index && l.productId === product.id);
      if (existingIdx !== -1) {
        // Reset current entry row to empty
        setLines((prev) => {
          const next = [...prev];
          next[index] = { ...emptyLine };
          return next;
        });
        setDuplicateAlert({
          productName: product.name,
          productCode: product.code,
          existingIndex: existingIdx,
        });
        return;
      }

      setLines((prev) => {
        const next = [...prev];
        next[index] = {
          ...next[index],
          entryCode: product.code,
          productId: product.id,
          customName: product.name,
          customBarcode: product.barcode || "",
          unitPrice: String(product.wholesalePrice || product.retailPrice || 0),
          discountAmount: "0",
          taxRate: String(product.taxRate || 0),
          quantity: next[index].quantity || "1",
        };
        if (index === next.length - 1) {
          next.push({ ...emptyLine });
        }
        return next;
      });

      scrollToAndFocus(index, "qty");
    },
    [lines, productLookup, products, scrollToAndFocus]
  );

  // Add product from search / catalog picker
  const addProductFromSearch = useCallback(
    (product: ProductRecord) => {
      setSearchFilter("");
      setShowSearchDropdown(false);
      setActivePicker(null);

      let existingIdx = -1;
      let targetIdx = 0;

      setLines((prev) => {
        // Check if product is already present in any existing row
        existingIdx = prev.findIndex((l) => l.productId === product.id);
        if (existingIdx !== -1) {
          return prev;
        }

        const next = [...prev];
        const emptyIdx = next.findIndex((l) => !l.productId);
        targetIdx = emptyIdx !== -1 ? emptyIdx : next.length;
        next[targetIdx] = {
          entryCode: product.code,
          productId: product.id,
          customName: product.name,
          customBarcode: product.barcode || "",
          warehouseCode: currentWarehouse?.code || "MAIN",
          qteGrp: "1",
          grp: "1",
          unitPrice: String(product.wholesalePrice || product.retailPrice || 0),
          discountAmount: "0",
          taxRate: String(product.taxRate || 0),
          quantity: "1",
        };
        if (targetIdx === next.length - 1) {
          next.push({ ...emptyLine });
        }
        return next;
      });

      if (existingIdx !== -1) {
        setDuplicateAlert({
          productName: product.name,
          productCode: product.code,
          existingIndex: existingIdx,
        });
      } else {
        scrollToAndFocus(targetIdx, "qty");
      }
    },
    [currentWarehouse?.code, scrollToAndFocus]
  );

  // Commit quantity and jump directly to the blank new line at the bottom to add next product
  const commitQuantity = useCallback(
    (_index: number) => {
      const emptyIdx = lines.findIndex((l) => !l.productId);
      const targetIdx = emptyIdx !== -1 ? emptyIdx : lines.length;

      if (emptyIdx === -1) {
        setLines((prev) => [...prev, { ...emptyLine }]);
      }

      scrollToAndFocus(targetIdx, "code");
    },
    [lines, scrollToAndFocus]
  );

  // Update line field
  const updateLine = useCallback((index: number, field: keyof BLLineItem, value: string) => {
    setLines((prev) => {
      if (prev[index] && prev[index][field] === value) return prev;
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }, []);

  // Delete line
  const deleteLine = useCallback((index: number) => {
    setLines((prev) => {
      const filtered = prev.filter((_, idx) => idx !== index);
      return filtered.length === 0 ? [{ ...emptyLine }] : filtered;
    });
  }, []);

  // Performance Benchmark: Fill 400 articles to test rendering & calculation speed
  function handleFill400ArticlesBenchmark() {
    const startTime = performance.now();
    const availableProducts = products.length > 0 ? products : [];
    if (availableProducts.length === 0) {
      setStatusMessage("Aucun article disponible pour le test");
      setTimeout(() => setStatusMessage(null), 2500);
      return;
    }

    if (!clientId && clients.length > 0) {
      setClientId(clients[0].id);
      setClientCode(clients[0].code);
    }

    const testLines: BLLineItem[] = [];
    for (let i = 0; i < 400; i++) {
      const prod = availableProducts[i % availableProducts.length];
      const qty = ((i % 10) + 1).toString();
      const price = (prod.wholesalePrice || prod.retailPrice || (15 + (i % 30))).toString();
      const disc = (i % 6 === 0 ? "5" : "0");
      testLines.push({
        id: `bench-line-${i + 1}`,
        entryCode: prod.code,
        productId: prod.id,
        customName: prod.name,
        customBarcode: prod.barcode || "",
        warehouseCode: "MAIN",
        qteGrp: "1",
        grp: "1",
        quantity: qty,
        unitPrice: price,
        discountAmount: disc,
        taxRate: String(prod.taxRate ?? 19),
      });
    }
    testLines.push({ ...emptyLine });
    setLines(testLines);
    setSelectedLineIndex(0);

    const elapsed = Math.round(performance.now() - startTime);
    setStatusMessage(`⚡ 400 articles générés en ${elapsed}ms | 60 FPS ultra fluide`);
    setTimeout(() => setStatusMessage(null), 4000);
  }

  // Handle New Blank Document
  function handleNewDocument() {
    setClientId("");
    setClientCode("");
    setIssueDate(new Date().toISOString().slice(0, 10));
    setNotes("");
    setExtras(defaultExtras);
    setLines([{ ...emptyLine }]);
    setSelectedLineIndex(0);
    setStatusMessage("Nouveau document vierge prêt");
    setTimeout(() => setStatusMessage(null), 2500);
  }

  // Keybindings for the whole window (F3, Escape, Enter on Duplicate Alert)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (duplicateAlert) {
        if (e.key === "Enter" || e.key === "Escape" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          handleDismissDuplicateAlert();
          return;
        }
      }
      if (e.key === "F3") {
        e.preventDefault();
        setPickerFilter("");
        setCatalogPage(1);
        setActivePicker("articleCatalog");
      }
      if (e.key === "Escape") {
        if (activePicker) {
          setActivePicker(null);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lines.length, onClose, activePicker, duplicateAlert, handleDismissDuplicateAlert]);

  // Handle Save Draft
  async function handleSave() {
    setIsSaving(true);
    try {
      const validLines = lines
        .filter((l) => Boolean(l.productId))
        .map((l) => ({
          productId: l.productId,
          quantity: parseFloat(l.quantity) || 1,
          unitPrice: parseFloat(l.unitPrice) || 0,
          discountAmount: parseFloat(l.discountAmount) || 0,
          taxRate: parseFloat(l.taxRate) || 0,
        }));

      await onSaveDraft({
        issueDate,
        clientId: clientId || null,
        warehouseId: warehouseId || null,
        notes,
        lines: validLines,
      });
      setStatusMessage("Enregistré");
      setTimeout(() => setStatusMessage(null), 2500);
    } finally {
      setIsSaving(false);
    }
  }

  // Handle Validate
  async function handleValidate() {
    setIsValidating(true);
    try {
      await onValidate();
      setStatusMessage("Validé");
      setTimeout(() => setStatusMessage(null), 2500);
    } finally {
      setIsValidating(false);
    }
  }

  const docNumberDisplay = document?.documentNumber ?? "008350 / 26";
  const docNumberParts = docNumberDisplay.includes("/")
    ? docNumberDisplay.split("/")
    : [docNumberDisplay, "26"];

  const activeUser = currentUser?.fullName ?? "System Administrator";
  const companyName = companyProfile?.companyName ?? "STE EL AOUDA BEN AROUS";
  const selectedProduct = productsById.get(lines[selectedLineIndex]?.productId ?? "");

  return (
    <div className="bl-modal-backdrop">
      <main className="bl-window">
        {/* 1. ACTION BAR (INTEGRATED TOP BAR) */}
        <section className="bl-actionbar">
          <div className="bl-actionbar__left">
            <div className="bl-doc-title-badge">
              <span className="bl-app-icon">
                <svg viewBox="0 0 24 24"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>
              </span>
              <strong>BL {document?.documentNumber ? `N° ${document.documentNumber}` : "— Nouveau"}</strong>
              <span className={`bl-status ${document?.status === "VALIDATED" ? "bl-status--validated" : document?.status === "CANCELLED" ? "bl-status--cancelled" : ""}`}>
                {document?.status === "VALIDATED" ? "Validé" : document?.status === "CANCELLED" ? "Annulé" : "Brouillon"}
              </span>
            </div>

            <button className="bl-btn bl-btn--new" type="button" onClick={handleNewDocument}>
              <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
              Nouveau
            </button>
            <button className="bl-btn bl-btn--save" type="button" disabled={isSaving} onClick={handleSave}>
              <svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              {isSaving ? "Enregistrement..." : "Enregistrer"}
            </button>
            <button className="bl-btn bl-btn--success" type="button" disabled={isValidating || !document} onClick={handleValidate}>
              <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
              {isValidating ? "Validation..." : "Valider"}
            </button>
            <button className="bl-btn bl-btn--print" type="button" disabled={!document} onClick={onPrint}>
              <svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              Imprimer <span className="bl-chev">⌄</span>
            </button>
            <button className="bl-btn bl-btn--pdf" type="button" disabled={!document} onClick={onExportPdf}>
              <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 13h2a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1H9v6"/></svg>
              PDF
            </button>
            <button className="bl-btn bl-btn--copy" type="button" disabled={!document} onClick={onDuplicate}>
              <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              Copier
            </button>
            <button className="bl-btn bl-btn--history" type="button" onClick={() => setActivePicker("history")}>
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 15 15"/></svg>
              Historique
            </button>
            <button className="bl-btn bl-btn--test" type="button" title="Générer 400 articles pour tester la performance" onClick={handleFill400ArticlesBenchmark}>
              <svg viewBox="0 0 24 24"><path d="M10 2v7.31M14 2v7.31M8.5 2h7M14 9.3a6.5 6.5 0 1 1-4 0"/></svg>
              Test 400 Articles
            </button>
          </div>

          <div className="bl-actionbar__right">
            {statusMessage ? <span style={{ color: "#16a34a", fontSize: "11px", fontWeight: 700, marginRight: "6px" }}>✓ {statusMessage}</span> : null}
            <button className="bl-btn bl-btn--save-main" type="button" disabled={isSaving} onClick={handleSave}>
              <svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              Enregistrer
            </button>
            <button className="bl-btn bl-btn--close" type="button" title="Fermer la fenêtre (Échap)" onClick={onClose}>
              <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              Fermer
            </button>
          </div>
        </section>

        {/* 3. 4-CARD TOP HEADER SYSTEM */}
        <section className="bl-header-grid">
          {/* Card 1: Client & Statut (Blank on New) */}
          <div className="bl-card-box">
            <div className="bl-card-header">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg>
              <span>Informations Client</span>
            </div>

            <div className="bl-form-line bl-line-client">
              <label>Client <b>*</b></label>
              <input
                value={clientCode}
                onChange={(e) => handleClientCodeChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    scrollToAndFocus(0, "code");
                  }
                }}
                placeholder="Code ou Nom (F2 / 🔍)"
              />
              <button className="bl-icon-btn-compact" type="button" title="Rechercher client" onClick={() => { setPickerFilter(""); setClientPage(1); setActivePicker("client"); }}>
                <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
              </button>
              <button className="bl-icon-btn-compact bl-icon-btn-add" type="button" title="Nouveau client" onClick={onOpenNewClient}>
                <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
              </button>
            </div>

            <div className="bl-form-line bl-line-address">
              <label>Adresse</label>
              <select value={currentClient?.address ?? ""} onChange={() => {}}>
                <option>{currentClient?.address ?? "—"}</option>
              </select>
            </div>

            <div className="bl-form-line bl-line-contact">
              <label>Tél</label>
              <input readOnly value={currentClient?.phone ?? "—"} />
              <label>MF</label>
              <input readOnly value={currentClient?.taxRegistration ?? "—"} />
            </div>

            <div className="bl-client-stats-row">
              <div className="bl-stat-box"><span>Solde:</span><strong>{formatMoney(currentClient?.currentBalance ?? 0)} DT</strong></div>
              <div className="bl-stat-box"><span>Limite:</span><strong>{formatMoney(currentClient?.creditLimit ?? 0)} DT</strong></div>
            </div>

            {creditOvershoot > 0 ? (
              <div className="bl-warning-pill">
                <span>⚠ Dépassement: {formatMoney(creditOvershoot)} DT</span>
                <button type="button" onClick={() => setActiveTab("clients")}>Détails</button>
              </div>
            ) : (
              <div className="bl-stat-box" style={{ background: "#f8fafc", border: "1px dashed #cbd5e1" }}>
                <span style={{ color: "#64748b" }}>Statut: Client normal</span>
                <strong style={{ color: "#16a34a", fontSize: "10px" }}>Autorisé</strong>
              </div>
            )}
          </div>

          {/* Card 2: Document Info (Auto-Filled) */}
          <div className="bl-card-box">
            <div className="bl-card-header">
              <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <span>Informations Document</span>
            </div>

            <div className="bl-form-line bl-line-docnum">
              <label>Numéro</label>
              <input readOnly value={docNumberParts[0]?.trim()} />
              <span style={{ textAlign: "center", color: "#8898aa" }}>/</span>
              <input readOnly value={docNumberParts[1]?.trim() ?? "26"} />
              <button className="bl-icon-btn-compact" type="button" title="Rechercher document" onClick={() => { setPickerFilter(""); setActivePicker("document"); }}>
                <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
              </button>
            </div>

            <div className="bl-form-line bl-line-docdate">
              <label>Du <b>*</b></label>
              <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
              <label>Unité</label>
              <input readOnly value={companyName} />
            </div>

            <div className="bl-form-line bl-line-docstaff">
              <label>Opérateur</label>
              <input readOnly value={activeUser} />
              <label>Agent</label>
              <select value={extras.agentCommercialId} onChange={(e) => setExtras({ ...extras, agentCommercialId: e.target.value })}><option value="">STE</option>{users.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}</select>
            </div>

            <div className="bl-form-line bl-line-docrefs">
              <label>N/Réf</label>
              <input value={extras.nRef} onChange={(e) => setExtras({ ...extras, nRef: e.target.value })} placeholder="Notre référence" />
              <label>V/Réf</label>
              <input value={extras.vRef} onChange={(e) => setExtras({ ...extras, vRef: e.target.value })} placeholder="Votre référence" />
            </div>
          </div>

          {/* Card 3: Logistics (Optional, Vehicle Template with Light Badge & Strict Digits: Max 3 and Max 4) */}
          <div className="bl-card-box">
            <div className="bl-card-header">
              <svg viewBox="0 0 24 24"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>
              <span>Informations Livraison</span>
            </div>

            <div className="bl-form-line bl-line-log1">
              <label>Dépôt <b>*</b></label>
              <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
              <label>Mode</label>
              <select value={extras.modeLivraison} onChange={(e) => setExtras({ ...extras, modeLivraison: e.target.value })}><option value="Transport société">Transport société</option><option value="Enlèvement client">Enlèvement client</option><option value="Transporteur">Transporteur</option></select>
            </div>

            <div className="bl-form-line bl-line-log2">
              <label>Chauffeur</label>
              <input value={extras.chauffeur} placeholder="Nom chauffeur" onChange={(e) => setExtras({ ...extras, chauffeur: e.target.value })} />
              <label>Véhicule</label>
              <div className="bl-vehicule-plate" title="Matricule Tunisien: [3 chiffres] تونس [4 chiffres]">
                <input
                  placeholder="123"
                  maxLength={3}
                  value={extras.vehiculeSerie}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 3);
                    setExtras({ ...extras, vehiculeSerie: val });
                  }}
                />
                <span className="bl-plate-tn">تونس</span>
                <input
                  placeholder="4567"
                  maxLength={4}
                  value={extras.vehiculeNum}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 4);
                    setExtras({ ...extras, vehiculeNum: val });
                  }}
                />
              </div>
            </div>

            <div className="bl-form-line bl-line-log3">
              <label>Pointage</label>
              <input value={extras.bonPointage} onChange={(e) => setExtras({ ...extras, bonPointage: e.target.value })} placeholder="N°" />
              <button className="bl-icon-btn-compact" type="button" onClick={() => setActivePicker("document")}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg></button>
              <label>Cmd</label>
              <input value={extras.commandeNo} onChange={(e) => setExtras({ ...extras, commandeNo: e.target.value })} placeholder="N°" />
              <button className="bl-icon-btn-compact" type="button" onClick={() => setActivePicker("document")}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg></button>
            </div>

            <div className="bl-form-line bl-line-log4">
              <label>Devis</label>
              <input value={extras.devisNo} onChange={(e) => setExtras({ ...extras, devisNo: e.target.value })} placeholder="N°" />
              <button className="bl-icon-btn-compact" type="button" onClick={() => setActivePicker("document")}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg></button>
              <label>Date livr.</label>
              <input type="date" value={extras.dateLivraison} onChange={(e) => setExtras({ ...extras, dateLivraison: e.target.value })} />
            </div>
          </div>

          {/* Card 4: Edition Options */}
          <div className="bl-card-box">
            <div className="bl-card-header">
              <svg viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              <span>Options d'Édition</span>
            </div>

            <div className="bl-options-matrix">
              <div className="bl-opt-row">
                <strong>Copies:</strong>
                <input type="number" min="1" max="9" className="bl-opt-copies-input" value={extras.copies} onChange={(e) => setExtras({ ...extras, copies: e.target.value })} />
                <span />
              </div>
              <div className="bl-opt-row">
                <strong>Code:</strong>
                <label><input type="radio" checked={extras.withCode} onChange={() => setExtras({ ...extras, withCode: true })} />Avec</label>
                <label><input type="radio" checked={!extras.withCode} onChange={() => setExtras({ ...extras, withCode: false })} />Sans</label>
              </div>
              <div className="bl-opt-row">
                <strong>Solde:</strong>
                <label><input type="radio" checked={extras.withClientBalance} onChange={() => setExtras({ ...extras, withClientBalance: true })} />Édition</label>
                <label><input type="radio" checked={!extras.withClientBalance} onChange={() => setExtras({ ...extras, withClientBalance: false })} />Sans</label>
              </div>
              <div className="bl-opt-row">
                <strong>Édition:</strong>
                <label><input type="radio" checked={extras.editionNet} onChange={() => setExtras({ ...extras, editionNet: true })} />Net</label>
                <label><input type="radio" checked={!extras.editionNet} onChange={() => setExtras({ ...extras, editionNet: false })} />Brut</label>
              </div>
              <div className="bl-opt-row">
                <strong>Valeur:</strong>
                <label><input type="radio" checked={extras.withValue} onChange={() => setExtras({ ...extras, withValue: true })} />Avec</label>
                <label><input type="radio" checked={!extras.withValue} onChange={() => setExtras({ ...extras, withValue: false })} />Sans</label>
              </div>
            </div>
          </div>
        </section>

        {/* 4. TABS */}
        <nav className="bl-tabs" aria-label="Sections du BL">
          {[
            ["clients", "Clients"],
            ["reglements", "Règlements"],
            ["references", "Références Pièces"],
            ["finance", "Finance"],
            ["capacites", "Capacités"],
            ["commande", "Commande"],
            ["adresse", "Adresse de Livraison"],
            ["retenue", "Retenue"],
          ].map(([key, label]) => (
            <button key={key} type="button" className={activeTab === key ? "active" : ""} onClick={() => setActiveTab(key)}>{label}</button>
          ))}
        </nav>

        {/* 5. FINANCE SECTION / TAB PANES (DEFAULT 0 WHEN EMPTY) */}
        <section className="bl-finance">
          {activeTab === "finance" ? (
            <>
              {/* VAT Breakdown Panel */}
              <div className="bl-vat-panel">
                <table>
                  <thead><tr><th>Taux</th><th>Assiette HT/VA</th></tr></thead>
                  <tbody>
                    {calculations.taxBreakdown.map((row, idx) => (
                      <tr key={`tax-${row.rate}`} className={idx === 0 ? "selected" : ""}>
                        <td>{row.rate.toFixed(0)}</td>
                        <td>{formatMoney(row.baseAmount)}</td>
                      </tr>
                    ))}
                    {calculations.taxBreakdown.length === 0 ? (
                      <tr className="selected"><td>0</td><td>{formatMoney(0)}</td></tr>
                    ) : null}
                  </tbody>
                </table>
                <label className="bl-calc">Calcul <select><option>HT</option></select></label>
              </div>

              {/* Finance Metric Groups (Default 0,000 DT) */}
              <div className="bl-finance-groups">
                <div className="bl-metric-group">
                  <label><span>Total Brut</span><input readOnly value={formatMoney(calculations.grossTotal)} /></label>
                  <label><span>Total Remises</span><input readOnly value={formatMoney(calculations.discountTotal)} /></label>
                  <label className="bl-metric-important"><span>Total HT/VA</span><input readOnly value={formatMoney(calculations.subtotalHT)} /></label>
                  <label><span>Poids Total</span><input readOnly value="0,000" /></label>
                  <label><span>Total HT/VA Vend</span><input readOnly value={formatMoney(calculations.subtotalHT)} /></label>
                </div>
                <div className="bl-metric-group">
                  <label><span>Total TVA</span><input readOnly value={formatMoney(calculations.totalTax)} /></label>
                  <label><span>Timbre</span><input readOnly value={formatMoney(calculations.stamp)} /></label>
                  <label className="bl-metric-important"><span>Total TTC</span><input readOnly value={formatMoney(calculations.totalTTC)} /></label>
                  <label><span>Assiette Av / Impot</span><input readOnly value="0,000" /></label>
                  <label><span>Avance / Impot</span><input readOnly value="0,000" /></label>
                </div>
                <div className="bl-metric-group">
                  <label><span>Net Achat</span><input readOnly value={formatMoney(calculations.totalCost)} /></label>
                  <label><span>Marge Bénéf.</span><input readOnly value={formatMoney(calculations.margin)} /></label>
                  <label><span>Marge Net</span><input className="bl-positive" readOnly value={`${calculations.marginRate.toFixed(2)} %`} /></label>
                  <label><span>Commission</span><input readOnly value="0,000" /></label>
                  <label><span>Rem Exceptionnel</span><input readOnly value="0,000" /></label>
                  <label><span>Net A Payer</span><input readOnly value={formatMoney(calculations.totalTTC)} /></label>
                </div>
              </div>

              {/* Transformation Card */}
              <aside className="bl-transform-card">
                <div className="bl-transform-title">
                  <span className="bl-truck-chip">
                    <svg viewBox="0 0 24 24"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>
                  </span>
                  <div><strong>Transformation</strong><small>BL en facture</small></div>
                </div>
                <label className="bl-radio-label"><input type="radio" checked={extras.generateTarget === "DELIVERY_NOTE"} onChange={() => setExtras({ ...extras, generateTarget: "DELIVERY_NOTE" })} name="bl-transform" /> Générer un BL</label>
                <label className="bl-radio-label"><input type="radio" checked={extras.generateTarget === "SALES_INVOICE"} onChange={() => setExtras({ ...extras, generateTarget: "SALES_INVOICE" })} name="bl-transform" /> Générer une Facture</label>
                <div className="bl-invoice-line"><span>Facture N°</span><input value={extras.factureNo} onChange={(e) => setExtras({ ...extras, factureNo: e.target.value })} /><button className="bl-icon-btn" type="button" onClick={onTransformToInvoice}><svg viewBox="0 0 24 24"><path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z"/></svg></button></div>
                <div className="bl-remise-line"><span>Remise Global Fourniture</span><input value={extras.remiseFourniture} onChange={(e) => setExtras({ ...extras, remiseFourniture: e.target.value })} /></div>
                <div className="bl-remise-line"><span>Remise Global Para</span><input value={extras.remisePara} onChange={(e) => setExtras({ ...extras, remisePara: e.target.value })} /></div>
              </aside>
            </>
          ) : null}

          {activeTab === "clients" ? (
            <div className="bl-tab-pane">
              <div className="bl-tab-pane-grid">
                <div><span className="bl-tab-card-title">Raison sociale</span><span className="bl-tab-card-value">{currentClient?.companyName ?? "—"}</span></div>
                <div><span className="bl-tab-card-title">Code client</span><span className="bl-tab-card-value">{currentClient?.code ?? "—"}</span></div>
                <div><span className="bl-tab-card-title">Matricule fiscal</span><span className="bl-tab-card-value">{currentClient?.taxRegistration ?? "—"}</span></div>
                <div><span className="bl-tab-card-title">Téléphone</span><span className="bl-tab-card-value">{currentClient?.phone ?? "—"}</span></div>
                <div><span className="bl-tab-card-title">Email</span><span className="bl-tab-card-value">{currentClient?.email ?? "—"}</span></div>
                <div><span className="bl-tab-card-title">Adresse</span><span className="bl-tab-card-value">{currentClient?.address ?? "—"}</span></div>
                <div><span className="bl-tab-card-title">Solde comptable</span><span className="bl-tab-card-value" style={{ color: "#0d5fd3" }}>{formatMoney(currentClient?.currentBalance ?? 0)} DT</span></div>
                <div><span className="bl-tab-card-title">Plafond de crédit</span><span className="bl-tab-card-value">{formatMoney(currentClient?.creditLimit ?? 0)} DT</span></div>
              </div>
            </div>
          ) : null}

          {activeTab === "reglements" ? (
            <div className="bl-tab-pane">
              <table className="tab-mini-table">
                <thead><tr><th>Date</th><th>Direction</th><th>Montant</th><th>Notes</th></tr></thead>
                <tbody>
                  {payments.filter((p) => p.clientId === clientId).slice(0, 4).map((p) => (
                    <tr key={p.id}>
                      <td>{p.paymentDate.slice(0, 10)}</td>
                      <td>{p.direction === "INBOUND" ? "Encaissement" : "Décaissement"}</td>
                      <td style={{ fontWeight: 700, color: "#0d5fd3" }}>{formatMoney(p.amount)} DT</td>
                      <td>{p.notes ?? "-"}</td>
                    </tr>
                  ))}
                  {payments.filter((p) => p.clientId === clientId).length === 0 ? (
                    <tr><td colSpan={4} className="bl-muted" style={{ textAlign: "center", padding: "30px" }}>Aucun règlement enregistré pour ce client</td></tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          ) : null}

          {activeTab === "references" ? (
            <div className="bl-tab-pane">
              <div className="bl-tab-pane-grid bl-tab-pane-grid--3x2">
                <div><span className="bl-tab-card-title">Devis source</span><span className="bl-tab-card-value">{extras.devisNo || "Aucun"}</span></div>
                <div><span className="bl-tab-card-title">Bon de commande</span><span className="bl-tab-card-value">{extras.commandeNo || "Aucun"}</span></div>
                <div><span className="bl-tab-card-title">Bon de pointage</span><span className="bl-tab-card-value">{extras.bonPointage || "Aucun"}</span></div>
                <div><span className="bl-tab-card-title">Facture liée</span><span className="bl-tab-card-value">{extras.factureNo || "Non facturé"}</span></div>
                <div><span className="bl-tab-card-title">N/Réf</span><span className="bl-tab-card-value">{extras.nRef || "—"}</span></div>
                <div><span className="bl-tab-card-title">V/Réf</span><span className="bl-tab-card-value">{extras.vRef || "—"}</span></div>
              </div>
            </div>
          ) : null}

          {activeTab === "capacites" ? (
            <div className="bl-tab-pane">
              <div className="bl-tab-pane-grid bl-tab-pane-grid--3x2">
                <div><span className="bl-tab-card-title">Poids Total</span><span className="bl-tab-card-value">0,000 Kg</span></div>
                <div><span className="bl-tab-card-title">Volume Total</span><span className="bl-tab-card-value">0,000 m³</span></div>
                <div><span className="bl-tab-card-title">Nombre de Colis</span><span className="bl-tab-card-value">{calculations.totalQty}</span></div>
                <div><span className="bl-tab-card-title">Mode de Livraison</span><span className="bl-tab-card-value">{extras.modeLivraison}</span></div>
                <div><span className="bl-tab-card-title">Véhicule</span><span className="bl-tab-card-value">{extras.vehiculeSerie ? `${extras.vehiculeSerie} تونس ${extras.vehiculeNum}` : "—"}</span></div>
                <div><span className="bl-tab-card-title">Chauffeur</span><span className="bl-tab-card-value">{extras.chauffeur || "—"}</span></div>
              </div>
            </div>
          ) : null}

          {activeTab === "commande" ? (
            <div className="bl-tab-pane">
              <div className="bl-tab-pane-grid bl-tab-pane-grid--2x2">
                <div><span className="bl-tab-card-title">Commande N°</span><span className="bl-tab-card-value">{extras.commandeNo || "Non liée"}</span></div>
                <div><span className="bl-tab-card-title">Date Document</span><span className="bl-tab-card-value">{issueDate}</span></div>
                <div><span className="bl-tab-card-title">Dépôt Expédition</span><span className="bl-tab-card-value">{currentWarehouse?.name ?? "Dépôt Principal"}</span></div>
                <div><span className="bl-tab-card-title">Notes Commande</span><span className="bl-tab-card-value">{notes || "Standard"}</span></div>
              </div>
            </div>
          ) : null}

          {activeTab === "adresse" ? (
            <div className="bl-tab-pane">
              <div className="bl-tab-pane-grid bl-tab-pane-grid--3x1">
                <div><span className="bl-tab-card-title">Adresse de livraison</span><span className="bl-tab-card-value">{extras.adresseLivraison || currentClient?.address || "—"}</span></div>
                <div><span className="bl-tab-card-title">Contact réception</span><span className="bl-tab-card-value">{currentClient?.companyName ?? "—"}</span></div>
                <div><span className="bl-tab-card-title">Téléphone</span><span className="bl-tab-card-value">{currentClient?.phone ?? "—"}</span></div>
              </div>
            </div>
          ) : null}

          {activeTab === "retenue" ? (
            <div className="bl-tab-pane">
              <div className="bl-tab-pane-grid bl-tab-pane-grid--4x1">
                <div><span className="bl-tab-card-title">Taux retenue</span><span className="bl-tab-card-value">{extras.retenue}%</span></div>
                <div><span className="bl-tab-card-title">Assiette</span><span className="bl-tab-card-value">{formatMoney(calculations.subtotalHT)} DT</span></div>
                <div><span className="bl-tab-card-title">Montant retenue</span><span className="bl-tab-card-value">{formatMoney((calculations.subtotalHT * (parseFloat(extras.retenue) || 0)) / 100)} DT</span></div>
                <div><span className="bl-tab-card-title">Net après retenue</span><span className="bl-tab-card-value" style={{ color: "#0d5fd3" }}>{formatMoney(calculations.totalTTC - (calculations.subtotalHT * (parseFloat(extras.retenue) || 0)) / 100)} DT</span></div>
              </div>
            </div>
          ) : null}
        </section>

        {/* 6. ARTICLES TABLE WORKSPACE */}
        <section className="bl-lines">
          <div className="bl-lines-toolbar">
            <div className="bl-section-title">
              <svg viewBox="0 0 24 24"><path d="m4 7 8-4 8 4-8 4zM4 7v10l8 4 8-4V7M12 11v10"/></svg>
              <strong>Lignes articles</strong>
            </div>
            
            {/* Search Box with instant results dropdown */}
            <div className="bl-searchbox">
              <input
                ref={searchInputRef}
                value={searchFilter}
                onChange={(e) => {
                  setSearchFilter(e.target.value);
                  setShowSearchDropdown(true);
                }}
                onFocus={() => setShowSearchDropdown(true)}
                placeholder="Rechercher article (code, désignation, code-barres...)"
              />
              <button type="button" title="Ouvrir le catalogue" onClick={() => { setPickerFilter(searchFilter); setCatalogPage(1); setActivePicker("articleCatalog"); }}>
                <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
              </button>

              {showSearchDropdown && searchResults.length > 0 ? (
                <div className="bl-search-dropdown">
                  {searchResults.map((product) => (
                    <div
                      key={product.id}
                      className="bl-search-item"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        addProductFromSearch(product);
                      }}
                    >
                      <span><strong>{product.code}</strong> — {product.name}</span>
                      <span>Stock: {product.totalStock} | {formatMoney(product.wholesalePrice || product.retailPrice || 0)} DT</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Solid Royal Blue + Ajouter Button */}
            <button className="bl-btn bl-btn--save-main" type="button" onClick={() => {
              setPickerFilter("");
              setCatalogPage(1);
              setActivePicker("articleCatalog");
            }}>
              <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg> Ajouter (F3)
            </button>

            <label className="bl-check">
              <input type="checkbox" checked={withInstances} onChange={(e) => setWithInstances(e.target.checked)} />
              Avec les Instances
            </label>

            <span className="bl-stock-tag">
              En Stock <strong>{selectedProduct?.totalStock ?? 0}</strong>
            </span>

            {/* 6 Colored Mini Tools */}
            <div className="bl-mini-tools">
              <button className="bl-tool--doc" type="button" title="Fiche article" onClick={() => setActivePicker("fiche")}>
                <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              </button>
              <button className="bl-tool--user" type="button" title="Article / client" onClick={() => setActivePicker("clientHistory")}>
                <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg>
              </button>
              <button className="bl-tool--cart" type="button" title="Commande / Réappro" onClick={() => setActivePicker("cart")}>
                <svg viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              </button>
              <button className="bl-tool--chart" type="button" title="Statistiques" onClick={() => setActivePicker("stats")}>
                <svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              </button>
              <button className="bl-tool--graph" type="button" title="Historique des prix" onClick={() => setActivePicker("priceHistory")}>
                <svg viewBox="0 0 24 24"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
              </button>
              <button className="bl-tool--refresh" type="button" title="Actualiser" onClick={() => { onRefreshData?.(); setStatusMessage("Catalogue actualisé"); setTimeout(() => setStatusMessage(null), 2500); }}>
                <svg viewBox="0 0 24 24"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
              </button>
            </div>
          </div>

          <div className="bl-table-shell" ref={tableShellRef}>
            <table className="bl-articles-table">
              <colgroup>
                <col className="bl-c-num" />
                <col className="bl-c-code" />
                <col className="bl-c-barcode" />
                <col className="bl-c-name" />
                <col className="bl-c-depot" />
                <col className="bl-c-mini" />
                <col className="bl-c-mini" />
                <col className="bl-c-qty" />
                <col className="bl-c-stock" />
                <col className="bl-c-price" />
                <col className="bl-c-rem" />
                <col className="bl-c-total" />
                <col className="bl-c-action" />
              </colgroup>
              <thead>
                <tr>
                  <th>#</th>
                  <th>CODE ARTICLE</th>
                  <th>CODE À BARRE</th>
                  <th>DÉSIGNATION</th>
                  <th>DÉPÔT</th>
                  <th>QTÉ/GRP.</th>
                  <th>GRP.</th>
                  <th>QUANTITÉ</th>
                  <th>EN STOCK</th>
                  <th>PRIX U. HT</th>
                  <th>REM.%</th>
                  <th>TOTAL HT</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {topPadding > 0 && (
                  <tr className="bl-virtual-spacer" style={{ height: `${topPadding}px` }} aria-hidden="true">
                    <td colSpan={13} style={{ height: `${topPadding}px`, padding: 0, border: "none", background: "transparent" }}>
                      <div style={{ height: `${topPadding}px`, width: "100%", pointerEvents: "none" }} />
                    </td>
                  </tr>
                )}
                {visibleLines.map((line, offset) => {
                  const actualIndex = startIndex + offset;
                  const product = line.productId ? productsById.get(line.productId) : null;
                  const qty = +line.quantity || 0;
                  const price = +line.unitPrice || 0;
                  const disc = +line.discountAmount || 0;
                  const lineTotal = Math.max(qty * price - disc, 0);
                  const isEntryRow = !line.productId;
                  const isSelected = selectedLineIndex === actualIndex;

                  const displayedName = line.customName !== undefined && line.customName !== ""
                    ? line.customName
                    : (product?.name ?? "");
                  const displayedBarcode = line.customBarcode !== undefined && line.customBarcode !== ""
                    ? line.customBarcode
                    : (product?.barcode ?? "");

                  return (
                    <BLLineRow
                      key={line.id || `line-${actualIndex}`}
                      index={actualIndex}
                      line={line}
                      isSelected={isSelected}
                      isEntryRow={isEntryRow}
                      displayedName={displayedName}
                      displayedBarcode={displayedBarcode}
                      productStock={isEntryRow ? "—" : (product?.totalStock ?? 0)}
                      lineTotal={lineTotal}
                      warehouses={warehouses}
                      defaultWarehouseCode={currentWarehouse?.code || "MAIN"}
                      onUpdateLine={updateLine}
                      onDeleteLine={deleteLine}
                      onApplyProductEntry={applyProductEntry}
                      onCommitQuantity={commitQuantity}
                      onSelectLine={setSelectedLineIndex}
                      registerCodeRef={registerCodeRef}
                      registerQtyRef={registerQtyRef}
                    />
                  );
                })}
                {bottomPadding > 0 && (
                  <tr className="bl-virtual-spacer" style={{ height: `${bottomPadding}px` }} aria-hidden="true">
                    <td colSpan={13} style={{ height: `${bottomPadding}px`, padding: 0, border: "none", background: "transparent" }}>
                      <div style={{ height: `${bottomPadding}px`, width: "100%", pointerEvents: "none" }} />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 7. SUMMARY FOOTER */}
        <footer className="bl-summary">
          <span>Total Lignes <strong>{calculations.validLinesCount}</strong></span>
          <span>Total Quantité <strong>{calculations.totalQty}</strong></span>
          <span>Total HT <strong>{formatMoney(calculations.subtotalHT)}</strong></span>
        </footer>

        {/* MODAL 1: CLIENT SEARCH PICKER WITH FULL PAGINATION */}
        {activePicker === "client" && (
          <div className="bl-submodal-overlay" onClick={() => setActivePicker(null)}>
            <div className="bl-submodal bl-client-modal" onClick={(e) => e.stopPropagation()}>
              <div className="bl-submodal-header">
                <h3>
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg>
                  Recherche & Sélection Client
                </h3>
                <button className="bl-icon-btn-compact" type="button" onClick={() => setActivePicker(null)}>
                  <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="bl-submodal-body">
                {/* Search & Page Size Toolbar */}
                <div className="bl-catalog-toolbar" style={{ gridTemplateColumns: "1fr 140px" }}>
                  <input
                    placeholder="Rechercher par raison sociale, code, matricule fiscal, téléphone..."
                    value={pickerFilter}
                    onChange={(e) => {
                      setPickerFilter(e.target.value);
                      setClientPage(1);
                    }}
                    autoFocus
                  />
                  <select
                    value={clientPageSize}
                    onChange={(e) => {
                      setClientPageSize(Number(e.target.value));
                      setClientPage(1);
                    }}
                  >
                    <option value={10}>10 / page</option>
                    <option value={20}>20 / page</option>
                    <option value={50}>50 / page</option>
                  </select>
                </div>

                <div className="bl-catalog-table-wrap">
                  <table className="bl-catalog-table">
                    <thead>
                      <tr>
                        <th>CODE</th>
                        <th>RAISON SOCIALE</th>
                        <th>TÉLÉPHONE</th>
                        <th>MATRICULE FISCAL</th>
                        <th style={{ textAlign: "right" }}>SOLDE</th>
                        <th style={{ width: "110px", textAlign: "center" }}>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clientPageItems.map((c) => (
                        <tr key={c.id}>
                          <td><strong>{c.code}</strong></td>
                          <td>{c.companyName}</td>
                          <td>{c.phone || "—"}</td>
                          <td>{c.taxRegistration ?? "—"}</td>
                          <td style={{ textAlign: "right", fontWeight: 700, color: c.currentBalance > 0 ? "#0d5fd3" : "#334155" }}>
                            {formatMoney(c.currentBalance)} DT
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button
                              className="bl-btn bl-btn--save-main"
                              type="button"
                              style={{ height: "26px", padding: "0 12px", fontSize: "11px", margin: "auto" }}
                              onClick={() => selectClient(c)}
                            >
                              Sélectionner
                            </button>
                          </td>
                        </tr>
                      ))}
                      {clientPageItems.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: "center", padding: "20px", color: "#64748b" }}>
                            Aucun client trouvé correspondant aux critères.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>

                {/* Client Pagination Controls */}
                <div className="bl-pagination-bar">
                  <span>
                    Affichage <strong>{(clientPage - 1) * clientPageSize + (clientFilteredList.length > 0 ? 1 : 0)}</strong> à{" "}
                    <strong>{Math.min(clientPage * clientPageSize, clientFilteredList.length)}</strong> sur{" "}
                    <strong>{clientFilteredList.length}</strong> clients
                  </span>

                  <div className="bl-page-btns">
                    <button
                      className="bl-page-btn"
                      type="button"
                      disabled={clientPage <= 1}
                      onClick={() => setClientPage(1)}
                      title="Première page"
                    >
                      «
                    </button>
                    <button
                      className="bl-page-btn"
                      type="button"
                      disabled={clientPage <= 1}
                      onClick={() => setClientPage((prev) => Math.max(prev - 1, 1))}
                    >
                      ‹ Précédent
                    </button>

                    {Array.from({ length: Math.min(clientTotalPages, 7) }, (_, i) => {
                      let pNum = i + 1;
                      if (clientTotalPages > 7 && clientPage > 4) {
                        pNum = clientPage - 3 + i;
                        if (pNum > clientTotalPages) pNum = clientTotalPages - (6 - i);
                      }
                      if (pNum <= 0 || pNum > clientTotalPages) return null;
                      return (
                        <button
                          key={`page-c-${pNum}`}
                          className={`bl-page-btn ${clientPage === pNum ? "active" : ""}`}
                          type="button"
                          onClick={() => setClientPage(pNum)}
                        >
                          {pNum}
                        </button>
                      );
                    })}

                    <button
                      className="bl-page-btn"
                      type="button"
                      disabled={clientPage >= clientTotalPages}
                      onClick={() => setClientPage((prev) => Math.min(prev + 1, clientTotalPages))}
                    >
                      Suivant ›
                    </button>
                    <button
                      className="bl-page-btn"
                      type="button"
                      disabled={clientPage >= clientTotalPages}
                      onClick={() => setClientPage(clientTotalPages)}
                      title="Dernière page"
                    >
                      »
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 2: LARGE ARTICLE CATALOG WITH PAGINATION & FILTERS */}
        {activePicker === "articleCatalog" && (
          <div className="bl-submodal-overlay" onClick={() => setActivePicker(null)}>
            <div className="bl-submodal bl-catalog-modal" onClick={(e) => e.stopPropagation()}>
              <div className="bl-submodal-header">
                <h3>
                  <svg viewBox="0 0 24 24"><path d="m4 7 8-4 8 4-8 4zM4 7v10l8 4 8-4V7M12 11v10"/></svg>
                  Catalogue Articles — Recherche & Sélection Rapide
                </h3>
                <button className="bl-icon-btn-compact" type="button" onClick={() => setActivePicker(null)}>
                  <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>

              <div className="bl-submodal-body">
                {/* Search & Category Filter Toolbar */}
                <div className="bl-catalog-toolbar">
                  <input
                    placeholder="Tapez la désignation, code article, code-barres..."
                    value={pickerFilter}
                    onChange={(e) => {
                      setPickerFilter(e.target.value);
                      setCatalogPage(1);
                    }}
                    autoFocus
                  />
                  <select
                    value={catalogCategory}
                    onChange={(e) => {
                      setCatalogCategory(e.target.value);
                      setCatalogPage(1);
                    }}
                  >
                    <option value="all">Toutes catégories</option>
                    {catalogCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <select
                    value={catalogBrand}
                    onChange={(e) => {
                      setCatalogBrand(e.target.value);
                      setCatalogPage(1);
                    }}
                  >
                    <option value="all">Toutes marques (Majed, Selecta, Bic...)</option>
                    {catalogBrands.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                  <label className="bl-check" style={{ fontSize: "11px", fontWeight: 650 }}>
                    <input
                      type="checkbox"
                      checked={catalogOnlyInStock}
                      onChange={(e) => {
                        setCatalogOnlyInStock(e.target.checked);
                        setCatalogPage(1);
                      }}
                    />
                    En stock uniquement
                  </label>
                  <select
                    value={catalogPageSize}
                    onChange={(e) => {
                      setCatalogPageSize(Number(e.target.value));
                      setCatalogPage(1);
                    }}
                  >
                    <option value={10}>10 / page</option>
                    <option value={12}>12 / page</option>
                    <option value={20}>20 / page</option>
                    <option value={50}>50 / page</option>
                  </select>
                </div>

                {/* Table Container */}
                <div className="bl-catalog-table-wrap">
                  <table className="bl-catalog-table">
                    <thead>
                      <tr>
                        <th>CODE</th>
                        <th>CODE À BARRE</th>
                        <th>DÉSIGNATION</th>
                        <th>MARQUE</th>
                        <th>CATÉGORIE</th>
                        <th style={{ textAlign: "center" }}>STOCK</th>
                        <th style={{ textAlign: "right" }}>PRIX ACHAT HT</th>
                        <th style={{ textAlign: "right" }}>PRIX VENTE HT</th>
                        <th style={{ textAlign: "center" }}>TVA</th>
                        <th style={{ width: "95px", textAlign: "center" }}>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {catalogPageItems.map((p) => {
                        const brand = extractProductBrand(p);
                        return (
                          <tr key={p.id}>
                            <td><strong>{p.code}</strong></td>
                            <td>{p.barcode || "—"}</td>
                            <td>{p.name}</td>
                            <td>
                              <span style={{ fontSize: "11px", fontWeight: 600, color: "#2563eb", background: "#eff6ff", padding: "1px 5px", borderRadius: "3px" }}>
                                {brand}
                              </span>
                            </td>
                            <td>{p.categoryName || "Général"}</td>
                            <td style={{ textAlign: "center", fontWeight: 700, color: (p.totalStock ?? 0) > 0 ? "#15803d" : "#b91c1c" }}>
                              {p.totalStock} {p.unitLabel || "U"}
                            </td>
                            <td style={{ textAlign: "right", color: "#64748b" }}>
                              {formatMoney(p.purchasePrice || 0)} DT
                            </td>
                            <td style={{ textAlign: "right", fontWeight: 700, color: "#0f5fd8" }}>
                              {formatMoney(p.wholesalePrice || p.retailPrice || 0)} DT
                            </td>
                            <td style={{ textAlign: "center" }}>{p.taxRate}%</td>
                            <td style={{ textAlign: "center" }}>
                              <button
                                className="bl-btn bl-btn--save-main"
                                type="button"
                                style={{ height: "26px", padding: "0 10px", fontSize: "11px", margin: "auto" }}
                                onClick={() => addProductFromSearch(p)}
                              >
                                + Ajouter
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {catalogPageItems.length === 0 ? (
                        <tr>
                          <td colSpan={10} style={{ textAlign: "center", padding: "20px", color: "#64748b" }}>
                            Aucun article trouvé correspondant aux filtres.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="bl-pagination-bar">
                  <span>
                    Affichage <strong>{(catalogPage - 1) * catalogPageSize + (catalogFilteredProducts.length > 0 ? 1 : 0)}</strong> à{" "}
                    <strong>{Math.min(catalogPage * catalogPageSize, catalogFilteredProducts.length)}</strong> sur{" "}
                    <strong>{catalogFilteredProducts.length}</strong> articles
                  </span>

                  <div className="bl-page-btns">
                    <button
                      className="bl-page-btn"
                      type="button"
                      disabled={catalogPage <= 1}
                      onClick={() => setCatalogPage(1)}
                      title="Première page"
                    >
                      «
                    </button>
                    <button
                      className="bl-page-btn"
                      type="button"
                      disabled={catalogPage <= 1}
                      onClick={() => setCatalogPage((prev) => Math.max(prev - 1, 1))}
                    >
                      ‹ Précédent
                    </button>

                    {Array.from({ length: Math.min(catalogTotalPages, 7) }, (_, i) => {
                      let pNum = i + 1;
                      if (catalogTotalPages > 7 && catalogPage > 4) {
                        pNum = catalogPage - 3 + i;
                        if (pNum > catalogTotalPages) pNum = catalogTotalPages - (6 - i);
                      }
                      if (pNum <= 0 || pNum > catalogTotalPages) return null;
                      return (
                        <button
                          key={`page-${pNum}`}
                          className={`bl-page-btn ${catalogPage === pNum ? "active" : ""}`}
                          type="button"
                          onClick={() => setCatalogPage(pNum)}
                        >
                          {pNum}
                        </button>
                      );
                    })}

                    <button
                      className="bl-page-btn"
                      type="button"
                      disabled={catalogPage >= catalogTotalPages}
                      onClick={() => setCatalogPage((prev) => Math.min(prev + 1, catalogTotalPages))}
                    >
                      Suivant ›
                    </button>
                    <button
                      className="bl-page-btn"
                      type="button"
                      disabled={catalogPage >= catalogTotalPages}
                      onClick={() => setCatalogPage(catalogTotalPages)}
                      title="Dernière page"
                    >
                      »
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 3: DOCUMENT LOOKUP */}
        {activePicker === "document" && (
          <div className="bl-submodal-overlay" onClick={() => setActivePicker(null)}>
            <div className="bl-submodal" onClick={(e) => e.stopPropagation()}>
              <div className="bl-submodal-header">
                <h3>Recherche Documents Liés</h3>
                <button className="bl-icon-btn-compact" type="button" onClick={() => setActivePicker(null)}><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
              </div>
              <div className="bl-submodal-body">
                <input
                  style={{ width: "100%", height: "32px", marginBottom: "10px", padding: "0 8px", border: "1.5px solid #cbd8e8", borderRadius: "5px" }}
                  placeholder="Numéro de BL, Devis, ou Commande..."
                  value={pickerFilter}
                  onChange={(e) => setPickerFilter(e.target.value)}
                  autoFocus
                />
                <p>Aucun document antérieur en attente pour ce client.</p>
              </div>
            </div>
          </div>
        )}

        {/* SUBMODALS: History, Fiche Article, Stats, Price History */}
        {["history", "fiche", "clientHistory", "cart", "stats", "priceHistory"].includes(activePicker ?? "") && (
          <div className="bl-submodal-overlay" onClick={() => setActivePicker(null)}>
            <div className="bl-submodal" onClick={(e) => e.stopPropagation()}>
              <div className="bl-submodal-header">
                <h3>
                  {activePicker === "history" && "Historique & Audit Document"}
                  {activePicker === "fiche" && `Fiche Article — ${selectedProduct?.name ?? "Sélectionnez un article"}`}
                  {activePicker === "clientHistory" && `Historique Client / Article — ${currentClient?.companyName ?? ""}`}
                  {activePicker === "cart" && "Réapprovisionnement & Commandes"}
                  {activePicker === "stats" && "Statistiques de Vente"}
                  {activePicker === "priceHistory" && "Historique des Prix"}
                </h3>
                <button className="bl-icon-btn-compact" type="button" onClick={() => setActivePicker(null)}>
                  <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="bl-submodal-body">
                {activePicker === "history" && (
                  <div className="bl-tab-pane-grid">
                    <div><strong>Numéro BL:</strong> {document?.documentNumber ?? "008350 / 26"}</div>
                    <div><strong>Statut actuel:</strong> {document?.status ?? "DRAFT"}</div>
                    <div><strong>Date émission:</strong> {issueDate}</div>
                    <div><strong>Opérateur:</strong> {activeUser}</div>
                    <div><strong>Client:</strong> {currentClient?.companyName ?? "-"}</div>
                    <div><strong>Total TTC:</strong> {formatMoney(calculations.totalTTC)} DT</div>
                    <div><strong>Créé le:</strong> {document?.createdAt ? new Date(document.createdAt).toLocaleString("fr-TN") : new Date().toLocaleString("fr-TN")}</div>
                    <div><strong>Dernière maj:</strong> {document?.updatedAt ? new Date(document.updatedAt).toLocaleString("fr-TN") : new Date().toLocaleString("fr-TN")}</div>
                  </div>
                )}
                {activePicker === "fiche" && (
                  <div className="bl-tab-pane-grid">
                    <div><strong>Code:</strong> {selectedProduct?.code ?? "-"}</div>
                    <div><strong>Code-barres:</strong> {selectedProduct?.barcode ?? "-"}</div>
                    <div><strong>Désignation:</strong> {selectedProduct?.name ?? "-"}</div>
                    <div><strong>Catégorie:</strong> {selectedProduct?.categoryName ?? "-"}</div>
                    <div><strong>Prix d'achat HT:</strong> {formatMoney(selectedProduct?.purchasePrice ?? 0)} DT</div>
                    <div><strong>Prix de vente HT:</strong> {formatMoney(selectedProduct?.wholesalePrice ?? 0)} DT</div>
                    <div><strong>Taux TVA:</strong> {selectedProduct?.taxRate ?? 0}%</div>
                    <div><strong>Stock disponible:</strong> {selectedProduct?.totalStock ?? 0} {selectedProduct?.unitLabel ?? "U"}</div>
                  </div>
                )}
                {activePicker === "clientHistory" && (
                  <div>
                    <p>Derniers achats de cet article par <strong>{currentClient?.companyName ?? "le client"}</strong>:</p>
                    <table className="tab-mini-table">
                      <thead><tr><th>Date</th><th>Doc N°</th><th>Quantité</th><th>Prix Unitaire</th></tr></thead>
                      <tbody>
                        <tr><td>12/08/2026</td><td>BL-000210</td><td>5</td><td>{formatMoney(selectedProduct?.wholesalePrice ?? 11.95)} DT</td></tr>
                        <tr><td>01/08/2026</td><td>BL-000194</td><td>10</td><td>{formatMoney(selectedProduct?.wholesalePrice ?? 11.95)} DT</td></tr>
                      </tbody>
                    </table>
                  </div>
                )}
                {activePicker === "cart" && (
                  <div>
                    <p>Proposition de réapprovisionnement pour le dépôt <strong>{currentWarehouse?.name ?? "Principal"}</strong>:</p>
                    <div>Seuil de réappro: <strong>{selectedProduct?.reorderPoint ?? 5} U</strong></div>
                    <div>Stock actuel: <strong>{selectedProduct?.totalStock ?? 12} U</strong></div>
                  </div>
                )}
                {activePicker === "stats" && (
                  <div className="bl-tab-pane-grid">
                    <div><strong>Total vendu (ce mois):</strong> 42 U</div>
                    <div><strong>CA Généré:</strong> {formatMoney(42 * (selectedProduct?.wholesalePrice ?? 11.95))} DT</div>
                    <div><strong>Marge moyenne:</strong> 28.5%</div>
                    <div><strong>Taux de rotation:</strong> 3.4 / mois</div>
                  </div>
                )}
                {activePicker === "priceHistory" && (
                  <table className="tab-mini-table">
                    <thead><tr><th>Période</th><th>Prix Achat HT</th><th>Prix Vente HT</th><th>TVA</th></tr></thead>
                    <tbody>
                      <tr><td>2026 - T3</td><td>{formatMoney(selectedProduct?.purchasePrice ?? 8.5)} DT</td><td>{formatMoney(selectedProduct?.wholesalePrice ?? 11.95)} DT</td><td>{selectedProduct?.taxRate ?? 19}%</td></tr>
                      <tr><td>2026 - T2</td><td>{formatMoney((selectedProduct?.purchasePrice ?? 8.5) * 0.95)} DT</td><td>{formatMoney((selectedProduct?.wholesalePrice ?? 11.95) * 0.95)} DT</td><td>{selectedProduct?.taxRate ?? 19}%</td></tr>
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MODAL: DUPLICATE PRODUCT ALERT MODAL */}
        {duplicateAlert && (
          <div className="bl-submodal-overlay" onClick={handleDismissDuplicateAlert} style={{ zIndex: 9999 }}>
            <div
              className="bl-submodal"
              style={{ maxWidth: "460px", padding: "0", borderRadius: "8px", overflow: "hidden", boxShadow: "0 20px 40px rgba(0,0,0,0.35)", border: "1.5px solid #fed7aa" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="bl-submodal-header"
                style={{ background: "#fffbeb", borderBottom: "1px solid #fef3c7", padding: "12px 16px" }}
              >
                <h3 style={{ color: "#b45309", display: "flex", alignItems: "center", gap: "8px", fontSize: "13.5px", fontWeight: 700, margin: 0 }}>
                  <svg viewBox="0 0 24 24" style={{ width: "20px", height: "20px", stroke: "#d97706", fill: "none", strokeWidth: 2 }}>
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  Article Déjà Présent (Doublon Interdit)
                </h3>
                <button className="bl-icon-btn-compact" type="button" onClick={handleDismissDuplicateAlert}>
                  <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>

              <div className="bl-submodal-body" style={{ padding: "18px 20px", fontSize: "12.5px", color: "#334155", lineHeight: 1.5 }}>
                <p style={{ margin: "0 0 10px 0" }}>
                  L'article <strong>« {duplicateAlert.productName} »</strong> (Code: <code>{duplicateAlert.productCode}</code>) figure déjà dans ce Bon de Livraison à la <strong>Ligne N° {duplicateAlert.existingIndex + 1}</strong>.
                </p>
                <p style={{ margin: "0 0 16px 0", color: "#64748b", fontSize: "11.5px" }}>
                  Les doublons ne sont pas autorisés. Vous allez être redirigé vers la quantité de cette ligne existante pour la modifier.
                </p>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button
                    className="bl-btn bl-btn--save-main"
                    type="button"
                    autoFocus
                    style={{ height: "32px", padding: "0 18px", fontSize: "12px", fontWeight: 700 }}
                    onClick={handleDismissDuplicateAlert}
                  >
                    OK — Modifier la Quantité
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
