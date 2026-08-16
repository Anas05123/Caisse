import React, { useState, useMemo, useEffect } from "react";
import type {
  ProductRecord,
  WarehouseRecord,
  StockLevelRecord,
  StockMovementRecord,
  StockSummaryMetrics,
  CategoryRecord,
  StockMovementBatchInput,
  BrandStockSummaryRecord,
} from "@grossiste/shared";
import { TUNISIAN_STATIONERY_BRANDS } from "@grossiste/shared";
import "../styles/stock-management.css";

export const KNOWN_STATIONERY_BRANDS = [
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
  "Stabilo",
  "Milan",
  "Rotring",
  "UHU",
  "Tesa",
  "Double A",
] as const;

export function extractProductBrand(product: {
  name?: string;
  brand?: string | null;
  description?: string | null;
}): string {
  if (product.brand && product.brand.trim()) {
    return product.brand.trim();
  }
  const text = `${product.name || ""} ${product.description || ""}`.toLowerCase();
  for (const b of KNOWN_STATIONERY_BRANDS) {
    const regex = new RegExp(`\\b${b.toLowerCase()}\\b`, "i");
    if (regex.test(text)) {
      return b;
    }
  }
  return "Autre";
}

export interface StockManagementWorkspaceProps {
  products: ProductRecord[];
  warehouses: WarehouseRecord[];
  categories: CategoryRecord[];
  stockLevels: StockLevelRecord[];
  stockMovements: StockMovementRecord[];
  stockSummary: StockSummaryMetrics | null;
  onOpenNewMovement: () => void;
  onOpenReception: () => void;
  onOpenTransfer: () => void;
  onOpenInventory: () => void;
  onOpenDocument?: (docType: string, docId: string) => void;
  onSaveAdjustment?: (payload: StockMovementBatchInput) => Promise<void>;
  onExportCsv: () => void;
  onRefresh: () => void;
}

export const StockManagementWorkspace: React.FC<StockManagementWorkspaceProps> = ({
  products,
  warehouses,
  categories,
  stockLevels,
  stockMovements,
  stockSummary,
  onOpenNewMovement,
  onOpenReception,
  onOpenTransfer,
  onOpenInventory,
  onOpenDocument,
  onSaveAdjustment,
  onExportCsv,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<"levels" | "brands" | "movements">("levels");
  const [search, setSearch] = useState<string>("");
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("ALL");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("ALL");
  const [selectedBrand, setSelectedBrand] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  // Damaged Goods / Avarie Modal State
  const [showAvarieModal, setShowAvarieModal] = useState<boolean>(false);
  const [avarieProductId, setAvarieProductId] = useState<string>("");
  const [avarieWarehouseId, setAvarieWarehouseId] = useState<string>(warehouses[0]?.id || "");
  const [avarieQty, setAvarieQty] = useState<number>(1);
  const [avarieReason, setAvarieReason] = useState<string>("Avarie / Produit abîmé");
  const [avarieNotes, setAvarieNotes] = useState<string>("");
  const [avarieSearchQuery, setAvarieSearchQuery] = useState<string>("");
  const [isSubmittingAvarie, setIsSubmittingAvarie] = useState<boolean>(false);
  const [avarieMessage, setAvarieMessage] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Reset to page 1 on filter or tab change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, search, selectedWarehouseId, selectedCategoryId, selectedBrand, statusFilter]);

  // Products lookup map
  const productMap = useMemo(() => {
    const map = new Map<string, ProductRecord>();
    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      map.set(p.id, p);
    }
    return map;
  }, [products]);

  // Pre-index stock levels by productId in O(N) linear time
  const stockLevelsByProductId = useMemo(() => {
    const map = new Map<string, StockLevelRecord[]>();
    for (let i = 0; i < stockLevels.length; i++) {
      const lvl = stockLevels[i];
      const arr = map.get(lvl.productId);
      if (arr) {
        arr.push(lvl);
      } else {
        map.set(lvl.productId, [lvl]);
      }
    }
    return map;
  }, [stockLevels]);

  // Pre-index product brand and lowercase searchable string in O(N)
  const productMetaMap = useMemo(() => {
    const brandMap = new Map<string, string>();
    const searchIndexMap = new Map<string, string>();
    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      const b = extractProductBrand(p);
      brandMap.set(p.id, b);
      searchIndexMap.set(
        p.id,
        `${p.code} ${p.barcode || ""} ${p.name} ${p.categoryName || ""} ${b}`.toLowerCase()
      );
    }
    return { brandMap, searchIndexMap };
  }, [products]);

  // High-performance real-time calculated metrics fallback
  const calculatedMetrics = useMemo(() => {
    if (stockSummary) return stockSummary;

    let totalArticles = products.length;
    let articlesInStock = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalStockValue = 0;

    for (let i = 0; i < products.length; i++) {
      const product = products[i];
      const productLevels = stockLevelsByProductId.get(product.id) || [];
      let totalQty = 0;
      for (let j = 0; j < productLevels.length; j++) {
        totalQty += Number(productLevels[j].quantity || 0);
      }
      const purchasePrice = Number(product.purchasePrice || 0);
      const reorderPoint = Number(product.reorderPoint || 0);

      totalStockValue += totalQty * purchasePrice;

      if (totalQty > 0) {
        articlesInStock += 1;
        if (totalQty <= reorderPoint) {
          lowStockCount += 1;
        }
      } else {
        outOfStockCount += 1;
      }
    }

    return {
      totalArticles,
      articlesInStock,
      lowStockCount,
      outOfStockCount,
      totalStockValue,
    };
  }, [products, stockLevelsByProductId, stockSummary]);

  // High-performance real-time Brand stock health analysis
  const brandMetrics = useMemo(() => {
    const map = new Map<string, BrandStockSummaryRecord>();

    for (let i = 0; i < products.length; i++) {
      const product = products[i];
      const brand = productMetaMap.brandMap.get(product.id) || "Autre";
      const productLevels = stockLevelsByProductId.get(product.id) || [];
      let totalQty = 0;
      for (let j = 0; j < productLevels.length; j++) {
        totalQty += Number(productLevels[j].quantity || 0);
      }
      const purchasePrice = Number(product.purchasePrice || 0);
      const reorderPoint = Number(product.reorderPoint || 0);
      const val = totalQty * purchasePrice;

      let entry = map.get(brand);
      if (!entry) {
        entry = {
          brandName: brand,
          totalProducts: 0,
          inStockProducts: 0,
          totalStockQty: 0,
          totalStockValue: 0,
          lowStockCount: 0,
          outOfStockCount: 0,
        };
        map.set(brand, entry);
      }

      entry.totalProducts += 1;
      entry.totalStockQty += totalQty;
      entry.totalStockValue += val;

      if (totalQty > 0) {
        entry.inStockProducts += 1;
        if (totalQty <= reorderPoint) {
          entry.lowStockCount += 1;
        }
      } else {
        entry.outOfStockCount += 1;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalStockValue - a.totalStockValue);
  }, [products, stockLevelsByProductId, productMetaMap]);

  // Available brands in the system
  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    for (const b of brandMetrics) {
      set.add(b.brandName);
    }
    for (const b of TUNISIAN_STATIONERY_BRANDS) {
      set.add(b);
    }
    return Array.from(set).sort();
  }, [brandMetrics]);

  // High-speed Filtered Stock Levels
  const filteredLevels = useMemo(() => {
    const q = search.trim().toLowerCase();
    const brandFilterActive = selectedBrand !== "ALL";
    const catFilterActive = selectedCategoryId !== "ALL";
    const whFilterActive = selectedWarehouseId !== "ALL";

    const result: StockLevelRecord[] = [];
    for (let i = 0; i < stockLevels.length; i++) {
      const lvl = stockLevels[i];
      const product = productMap.get(lvl.productId);
      if (!product) continue;

      if (whFilterActive && lvl.warehouseId !== selectedWarehouseId) continue;
      if (catFilterActive && product.categoryId !== selectedCategoryId) continue;

      if (brandFilterActive) {
        const brand = productMetaMap.brandMap.get(product.id);
        if (brand?.toLowerCase() !== selectedBrand.toLowerCase()) continue;
      }

      const qty = Number(lvl.quantity || 0);
      const reorder = Number(lvl.reorderPoint || 0);
      if (statusFilter === "IN_STOCK" && qty <= 0) continue;
      if (statusFilter === "LOW_STOCK" && (qty <= 0 || qty > reorder)) continue;
      if (statusFilter === "OUT_OF_STOCK" && qty > 0) continue;

      if (q) {
        const searchTarget = productMetaMap.searchIndexMap.get(product.id) || "";
        if (!searchTarget.includes(q)) continue;
      }

      result.push(lvl);
    }
    return result;
  }, [stockLevels, productMap, productMetaMap, selectedWarehouseId, selectedCategoryId, selectedBrand, statusFilter, search]);

  // Filtered Stock Movements
  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    const whFilterActive = selectedWarehouseId !== "ALL";

    if (!whFilterActive && !q) return stockMovements;

    const result: StockMovementRecord[] = [];
    for (let i = 0; i < stockMovements.length; i++) {
      const m = stockMovements[i];
      if (whFilterActive && m.warehouseId !== selectedWarehouseId) continue;

      if (q) {
        const matchProd = m.productName.toLowerCase().includes(q);
        const matchCode = m.productCode?.toLowerCase().includes(q) ?? false;
        const matchRef = m.referenceId?.toLowerCase().includes(q) ?? false;
        const matchNotes = m.notes?.toLowerCase().includes(q) ?? false;
        if (!matchProd && !matchCode && !matchRef && !matchNotes) continue;
      }
      result.push(m);
    }
    return result;
  }, [stockMovements, selectedWarehouseId, search]);

  // Filtered suggestions for Avarie searchable picker
  const avarieProductSuggestions = useMemo(() => {
    if (!avarieSearchQuery.trim()) {
      return products.slice(0, 10);
    }
    const q = avarieSearchQuery.toLowerCase().trim();
    const matches: ProductRecord[] = [];
    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      const searchStr = productMetaMap.searchIndexMap.get(p.id) || "";
      if (searchStr.includes(q)) {
        matches.push(p);
        if (matches.length >= 15) break;
      }
    }
    return matches;
  }, [products, avarieSearchQuery, productMetaMap]);

  // Filtered Brands tab list
  const filteredBrandMetrics = useMemo(() => {
    if (!search.trim()) return brandMetrics;
    const q = search.toLowerCase().trim();
    return brandMetrics.filter((b) => b.brandName.toLowerCase().includes(q));
  }, [brandMetrics, search]);

  // Selected article detail
  const selectedProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return productMap.get(selectedProductId) ?? null;
  }, [selectedProductId, productMap]);

  const selectedProductLevels = useMemo(() => {
    if (!selectedProductId) return [];
    return stockLevels.filter((lvl) => lvl.productId === selectedProductId);
  }, [selectedProductId, stockLevels]);

  const selectedProductMovements = useMemo(() => {
    if (!selectedProductId) return [];
    return stockMovements
      .filter((m) => m.productId === selectedProductId)
      .slice(0, 10);
  }, [selectedProductId, stockMovements]);

  // Pagination calculation
  const totalItems =
    activeTab === "levels"
      ? filteredLevels.length
      : activeTab === "brands"
      ? filteredBrandMetrics.length
      : filteredMovements.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const paginatedLevels = useMemo(() => {
    return filteredLevels.slice(startIndex, endIndex);
  }, [filteredLevels, startIndex, endIndex]);

  const paginatedMovements = useMemo(() => {
    return filteredMovements.slice(startIndex, endIndex);
  }, [filteredMovements, startIndex, endIndex]);

  function formatMoney(amount: number): string {
    return `${amount.toLocaleString("fr-TN", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })} DT`;
  }

  function getStatusBadge(qty: number, reorder: number) {
    if (qty <= 0) {
      return <span className="stock-status-badge stock-status-badge--out">Rupture</span>;
    }
    if (qty <= reorder) {
      return <span className="stock-status-badge stock-status-badge--low">Stock Faible</span>;
    }
    return <span className="stock-status-badge stock-status-badge--normal">Normal</span>;
  }

  function getMovementBadge(type: string) {
    switch (type) {
      case "PURCHASE_IN":
        return <span className="movement-type-badge movement-type-badge--in">Réception</span>;
      case "SALE_OUT":
        return <span className="movement-type-badge movement-type-badge--out">Sortie BL</span>;
      case "TRANSFER_IN":
        return <span className="movement-type-badge movement-type-badge--transfer">Transfert (In)</span>;
      case "TRANSFER_OUT":
        return <span className="movement-type-badge movement-type-badge--transfer">Transfert (Out)</span>;
      case "ADJUSTMENT_IN":
        return <span className="movement-type-badge movement-type-badge--adj">Ajust. (+)</span>;
      case "ADJUSTMENT_OUT":
        return <span className="movement-type-badge movement-type-badge--adj">Ajust. (-)</span>;
      case "RETURN_IN":
        return <span className="movement-type-badge movement-type-badge--in">Retour Clt</span>;
      case "RETURN_OUT":
        return <span className="movement-type-badge movement-type-badge--out">Retour Fns</span>;
      default:
        return <span className="movement-type-badge">{type}</span>;
    }
  }

  // Handle Damaged Goods write-off
  async function handleSubmitAvarie(e: React.FormEvent) {
    e.preventDefault();
    if (!avarieProductId) {
      setAvarieMessage("Veuillez sélectionner un article.");
      return;
    }
    if (avarieQty <= 0) {
      setAvarieMessage("La quantité doit être supérieure à 0.");
      return;
    }

    const currentLvl = stockLevels.find(
      (lvl) => lvl.productId === avarieProductId && lvl.warehouseId === avarieWarehouseId
    );
    const available = Number(currentLvl?.quantity || 0);

    if (avarieQty > available) {
      setAvarieMessage(`Attention: La quantité (${avarieQty}) dépasse le stock disponible (${available}).`);
    }

    setIsSubmittingAvarie(true);
    setAvarieMessage(null);

    try {
      if (onSaveAdjustment) {
        await onSaveAdjustment({
          movementType: "ADJUSTMENT_OUT",
          defaultWarehouseId: avarieWarehouseId,
          referenceType: "AVARIE",
          notes: `${avarieReason}: ${avarieNotes.trim() || "Sortie de stock article dégradé / avarie"}`,
          lines: [
            {
              productId: avarieProductId,
              warehouseId: avarieWarehouseId,
              quantity: avarieQty,
              notes: avarieReason,
            },
          ],
        });
      }
      setAvarieMessage("✓ Sortie de stock pour avarie enregistrée avec succès !");
      setTimeout(() => {
        setAvarieMessage(null);
        setShowAvarieModal(false);
        setAvarieProductId("");
        setAvarieQty(1);
        setAvarieNotes("");
        onRefresh();
      }, 1200);
    } catch (err: any) {
      setAvarieMessage(`Erreur: ${err?.message || "Impossible d'enregistrer l'avarie"}`);
    } finally {
      setIsSubmittingAvarie(false);
    }
  }

  // Selected article for avarie
  const selectedAvarieProduct = useMemo(() => {
    return products.find((p) => p.id === avarieProductId) || null;
  }, [products, avarieProductId]);

  const selectedAvarieStock = useMemo(() => {
    if (!avarieProductId || !avarieWarehouseId) return 0;
    const lvl = stockLevels.find(
      (l) => l.productId === avarieProductId && l.warehouseId === avarieWarehouseId
    );
    return lvl ? Number(lvl.quantity || 0) : 0;
  }, [stockLevels, avarieProductId, avarieWarehouseId]);

  return (
    <div className="stock-workspace-root">
      {/* 1. TOP TOOLBAR */}
      <div className="stock-top-toolbar">
        <div className="stock-toolbar-title-group">
          <div className="stock-toolbar-icon-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </div>
          <div className="stock-toolbar-title-text">
            <h2>GESTION DU STOCK & MARQUES</h2>
            <p>Suivi des dépôts, marques tunisiennes (Majed, Selecta, Bic...), réceptions, transferts et avaries</p>
          </div>
        </div>

        <div className="stock-toolbar-actions-cluster">
          <button
            type="button"
            className="btn-stock-primary"
            onClick={onOpenNewMovement}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>+ Nouveau Mouvement</span>
          </button>

          <button
            type="button"
            className="btn-stock-primary btn-stock-action-green"
            onClick={onOpenReception}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>+ Réception</span>
          </button>

          {/* QUICK ACTION: DÉCLARER AVARIE / PRODUIT ABÎMÉ */}
          <button
            type="button"
            className="btn-stock-primary"
            style={{ background: "#dc2626", borderColor: "#b91c1c" }}
            onClick={() => {
              setAvarieProductId("");
              setAvarieQty(1);
              setAvarieNotes("");
              setAvarieMessage(null);
              setShowAvarieModal(true);
            }}
            title="Enregistrer un article cassé, mouillé, abîmé ou perdu pour déduire du stock"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>+ Déclarer Avarie / Perte</span>
          </button>

          <button
            type="button"
            className="btn-stock-primary"
            style={{ background: "#0284c7", borderColor: "#0369a1" }}
            onClick={onOpenTransfer}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="17 1 21 5 17 9" />
              <path d="M3 11V9a4 4 0 0 1 4-4h14" />
              <polyline points="7 23 3 19 7 15" />
              <path d="M21 13v2a4 4 0 0 1-4 4H3" />
            </svg>
            <span>+ Transfert</span>
          </button>

          <button
            type="button"
            className="btn-stock-secondary"
            onClick={onOpenInventory}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            <span>+ Inventaire / Ajust.</span>
          </button>

          {/* TAB 1: NIVEAUX STOCK */}
          <button
            type="button"
            className={`btn-stock-secondary ${activeTab === "levels" ? "is-active" : ""}`}
            onClick={() => setActiveTab("levels")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="9" y1="21" x2="9" y2="9" />
            </svg>
            <span>Niveaux de Stock</span>
          </button>

          {/* TAB 2: SUIVI PAR MARQUE & CATÉGORIE */}
          <button
            type="button"
            className={`btn-stock-secondary ${activeTab === "brands" ? "is-active" : ""}`}
            onClick={() => setActiveTab("brands")}
            style={activeTab === "brands" ? { background: "#eff6ff", borderColor: "#3b82f6", color: "#1d4ed8", fontWeight: 700 } : {}}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
              <line x1="7" y1="7" x2="7.01" y2="7" />
            </svg>
            <span>Suivi Marques & Familles</span>
          </button>

          {/* TAB 3: HISTORIQUE MOUVEMENTS */}
          <button
            type="button"
            className={`btn-stock-secondary ${activeTab === "movements" ? "is-active" : ""}`}
            onClick={() => setActiveTab("movements")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>Historique Mouvements</span>
          </button>

          <button
            type="button"
            className="btn-stock-secondary"
            onClick={onExportCsv}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span>Exporter</span>
          </button>

          <button
            type="button"
            className="btn-stock-secondary"
            onClick={onRefresh}
            title="Actualiser les données de stock"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* 2. COMPACT SUMMARY STRIP (REAL DATA) */}
      <div className="stock-summary-strip">
        <div className="stock-summary-card stock-summary-card--total">
          <span className="summary-label">Total Articles</span>
          <span className="summary-value">
            {calculatedMetrics.totalArticles.toLocaleString("fr-FR")}
          </span>
        </div>

        <div className="stock-summary-card stock-summary-card--instock">
          <span className="summary-label">Articles en Stock</span>
          <span className="summary-value" style={{ color: "#16a34a" }}>
            {calculatedMetrics.articlesInStock.toLocaleString("fr-FR")}
          </span>
        </div>

        <div className="stock-summary-card stock-summary-card--low">
          <span className="summary-label">Stock Faible</span>
          <span className="summary-value summary-value--low">
            {calculatedMetrics.lowStockCount.toLocaleString("fr-FR")}
          </span>
        </div>

        <div className="stock-summary-card stock-summary-card--out">
          <span className="summary-label">Rupture de Stock</span>
          <span className="summary-value summary-value--out">
            {calculatedMetrics.outOfStockCount.toLocaleString("fr-FR")}
          </span>
        </div>

        <div className="stock-summary-card stock-summary-card--value">
          <span className="summary-label">Valeur du Stock (Achat HT)</span>
          <span className="summary-value" style={{ color: "#4f46e5" }}>
            {formatMoney(calculatedMetrics.totalStockValue)}
          </span>
        </div>
      </div>

      {/* 3. SEARCH & FILTER STRIP */}
      <div className="stock-filter-strip">
        <div className="stock-search-wrap">
          <span className="stock-search-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            type="text"
            className="stock-search-input"
            placeholder={
              activeTab === "brands"
                ? "Rechercher une marque (Majed, Selecta, Bic, Deli...)..."
                : "Rechercher par Code, Code-barres, Désignation, Marque..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {activeTab !== "brands" && (
          <>
            <select
              className="stock-select-filter"
              value={selectedWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
            >
              <option value="ALL">Tous les Dépôts</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            <select
              className="stock-select-filter"
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
            >
              <option value="ALL">Toutes Catégories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* BRAND FILTER DROPDOWN */}
            <select
              className="stock-select-filter"
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
            >
              <option value="ALL">Toutes Marques (Majed, Selecta, Bic...)</option>
              {availableBrands.map((b) => (
                <option key={b} value={b}>
                  Marque: {b}
                </option>
              ))}
            </select>

            {activeTab === "levels" && (
              <select
                className="stock-select-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">Tous les Statuts</option>
                <option value="IN_STOCK">En Stock</option>
                <option value="LOW_STOCK">Stock Faible</option>
                <option value="OUT_OF_STOCK">Rupture</option>
              </select>
            )}
          </>
        )}

        <div style={{ fontSize: "11px", color: "#64748b", marginLeft: "auto" }}>
          {activeTab === "levels"
            ? `${filteredLevels.length} ligne(s) de stock`
            : activeTab === "brands"
            ? `${filteredBrandMetrics.length} marque(s) suivie(s)`
            : `${filteredMovements.length} mouvement(s)`}
        </div>
      </div>

      {/* 4. MAIN CONTENT TABS */}
      {activeTab === "brands" ? (
        /* ==================== TAB: BRANDS & HEALTH VIEW ==================== */
        <div className="stock-table-card">
          <div className="stock-table-header" style={{ justifyContent: "space-between" }}>
            <div className="stock-table-header-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
              <span>Suivi Global par Marque Papeterie (Majed, Selecta, Bic, Deli...)</span>
            </div>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Aperçu consolidé des stocks et alertes réapprovisionnement par marque
            </span>
          </div>

          {/* TOP BRANDS SUMMARY CARDS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", padding: "14px" }}>
            {brandMetrics.slice(0, 5).map((bm) => (
              <div
                key={bm.brandName}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  cursor: "pointer",
                  transition: "all 120ms ease",
                }}
                onClick={() => {
                  setSelectedBrand(bm.brandName);
                  setActiveTab("levels");
                }}
                title={`Cliquer pour voir tous les articles ${bm.brandName}`}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: "14px", color: "#0f172a" }}>{bm.brandName}</strong>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: bm.lowStockCount > 0 ? "#b45309" : "#16a34a", background: bm.lowStockCount > 0 ? "#fef3c7" : "#dcfce7", padding: "2px 6px", borderRadius: "4px" }}>
                    {bm.lowStockCount > 0 ? `⚠️ ${bm.lowStockCount} Alerte(s)` : "✓ Stock OK"}
                  </span>
                </div>
                <div style={{ fontSize: "11.5px", color: "#64748b" }}>
                  <strong>{bm.totalProducts}</strong> articles | <strong>{bm.totalStockQty}</strong> unités
                </div>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#2563eb" }}>
                  {formatMoney(bm.totalStockValue)}
                </div>
              </div>
            ))}
          </div>

          <div className="stock-table-wrap">
            <table className="stock-table">
              <thead>
                <tr>
                  <th>Marque</th>
                  <th className="text-right" style={{ width: "130px" }}>Articles Totaux</th>
                  <th className="text-right" style={{ width: "130px" }}>En Stock</th>
                  <th className="text-right" style={{ width: "140px" }}>Total Unités</th>
                  <th className="text-right" style={{ width: "160px" }}>Valeur Stock Achat</th>
                  <th className="text-center" style={{ width: "140px" }}>Stock Faible / Alerte</th>
                  <th className="text-center" style={{ width: "120px" }}>Rupture</th>
                  <th style={{ width: "220px", textAlign: "center" }}>Actions Rapides</th>
                </tr>
              </thead>
              <tbody>
                {filteredBrandMetrics.map((bm) => (
                  <tr key={bm.brandName}>
                    <td style={{ fontWeight: 700, fontSize: "13.5px", color: "#0f172a" }}>
                      🏷️ {bm.brandName}
                    </td>
                    <td className="text-right">{bm.totalProducts}</td>
                    <td className="text-right" style={{ color: "#16a34a", fontWeight: 600 }}>
                      {bm.inStockProducts}
                    </td>
                    <td className="text-right stock-table-qty-bold">{bm.totalStockQty}</td>
                    <td className="text-right" style={{ fontWeight: 700, color: "#2563eb" }}>
                      {formatMoney(bm.totalStockValue)}
                    </td>
                    <td className="text-center">
                      {bm.lowStockCount > 0 ? (
                        <span className="stock-status-badge stock-status-badge--low" style={{ fontWeight: 700 }}>
                          ⚠️ {bm.lowStockCount} Faible(s)
                        </span>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: "11px" }}>0</span>
                      )}
                    </td>
                    <td className="text-center">
                      {bm.outOfStockCount > 0 ? (
                        <span className="stock-status-badge stock-status-badge--out">
                          {bm.outOfStockCount} Rupture(s)
                        </span>
                      ) : (
                        <span style={{ color: "#94a3b8", fontSize: "11px" }}>0</span>
                      )}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <div style={{ display: "flex", gap: "6px", justifyContent: "center" }}>
                        <button
                          type="button"
                          className="btn-stock-secondary"
                          style={{ height: "24px", padding: "0 8px", fontSize: "11px" }}
                          onClick={() => {
                            setSelectedBrand(bm.brandName);
                            setStatusFilter("ALL");
                            setActiveTab("levels");
                          }}
                        >
                          🔍 Voir Articles
                        </button>
                        {bm.lowStockCount > 0 && (
                          <button
                            type="button"
                            className="btn-stock-primary"
                            style={{ height: "24px", padding: "0 8px", fontSize: "11px", background: "#d97706", borderColor: "#b45309" }}
                            onClick={() => {
                              setSelectedBrand(bm.brandName);
                              setStatusFilter("LOW_STOCK");
                              setActiveTab("levels");
                            }}
                            title="Voir uniquement les articles en alerte réapprovisionnement"
                          >
                            ⚠️ Alertes Réappro
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredBrandMetrics.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "20px", color: "#94a3b8" }}>
                      Aucune marque trouvée.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ==================== TAB: LEVELS & MOVEMENTS VIEW ==================== */
        <div className={`stock-content-split ${selectedProductId ? "has-detail" : ""}`}>
          {/* MAIN TABLE */}
          <div className="stock-table-card">
            <div className="stock-table-header">
              <div className="stock-table-header-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                  <line x1="9" y1="21" x2="9" y2="9" />
                </svg>
                <span>
                  {activeTab === "levels"
                    ? "Niveaux de Stock par Dépôt"
                    : "Historique Traçable des Mouvements"}
                </span>
              </div>
            </div>

            <div className="stock-table-wrap">
              {activeTab === "levels" ? (
                <table className="stock-table">
                  <thead>
                    <tr>
                      <th style={{ width: "100px" }}>Code</th>
                      <th style={{ width: "110px" }}>Code à Barre</th>
                      <th>Désignation</th>
                      <th style={{ width: "110px" }}>Marque</th>
                      <th style={{ width: "120px" }}>Catégorie</th>
                      <th style={{ width: "130px" }}>Dépôt</th>
                      <th className="text-right" style={{ width: "80px" }}>Stock</th>
                      <th className="text-right" style={{ width: "80px" }}>Seuil Min</th>
                      <th className="text-right" style={{ width: "80px" }}>Disponible</th>
                      <th className="text-right" style={{ width: "70px" }}>Réservé</th>
                      <th className="text-center" style={{ width: "100px" }}>Statut</th>
                      <th style={{ width: "60px", textAlign: "center" }}>Détail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLevels.map((lvl) => {
                      const isSelected = selectedProductId === lvl.productId;
                      const available = Number(lvl.quantity || 0) - Number(lvl.reservedQuantity || 0);
                      const prod = productMap.get(lvl.productId);
                      const brand = prod ? extractProductBrand(prod) : "Autre";

                      return (
                        <tr
                          key={lvl.id}
                          className={isSelected ? "is-selected" : ""}
                          onClick={() =>
                            setSelectedProductId(
                              selectedProductId === lvl.productId ? null : lvl.productId
                            )
                          }
                        >
                          <td className="stock-table-code">{lvl.productCode}</td>
                          <td style={{ color: "#64748b", fontSize: "11px" }}>
                            {lvl.productBarcode || "-"}
                          </td>
                          <td className="stock-table-name" title={lvl.productName}>
                            {lvl.productName}
                          </td>
                          <td>
                            <span style={{ fontSize: "11px", fontWeight: 600, color: "#3b82f6", background: "#eff6ff", padding: "2px 6px", borderRadius: "4px" }}>
                              {brand}
                            </span>
                          </td>
                          <td style={{ color: "#475569" }}>{lvl.categoryName}</td>
                          <td style={{ fontWeight: 600 }}>{lvl.warehouseName}</td>
                          <td
                            className="text-right stock-table-qty-bold"
                            style={{
                              color: lvl.quantity <= 0 ? "#dc2626" : "#0f172a",
                            }}
                          >
                            {lvl.quantity}
                          </td>
                          <td className="text-right" style={{ color: "#64748b" }}>
                            {lvl.reorderPoint}
                          </td>
                          <td className="text-right" style={{ fontWeight: 700, color: "#16a34a" }}>
                            {available}
                          </td>
                          <td className="text-right" style={{ color: "#64748b" }}>
                            {lvl.reservedQuantity}
                          </td>
                          <td className="text-center">
                            {getStatusBadge(lvl.quantity, lvl.reorderPoint)}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button
                              type="button"
                              className="btn-stock-secondary"
                              style={{ height: "24px", padding: "0 6px", fontSize: "11px" }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProductId(
                                  selectedProductId === lvl.productId ? null : lvl.productId
                                );
                              }}
                            >
                              {isSelected ? "Fermer" : "Voir"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredLevels.length === 0 && (
                      <tr>
                        <td colSpan={12}>
                          <div className="client-table-empty">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="8" x2="12" y2="12" />
                              <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                            <span>Aucun article ne correspond aux critères de recherche.</span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="stock-table">
                  <thead>
                    <tr>
                      <th style={{ width: "130px" }}>Date & Heure</th>
                      <th style={{ width: "110px" }}>Type</th>
                      <th>Article</th>
                      <th style={{ width: "130px" }}>Dépôt</th>
                      <th className="text-right" style={{ width: "90px" }}>Quantité</th>
                      <th className="text-center" style={{ width: "110px" }}>Avant → Après</th>
                      <th style={{ width: "130px" }}>Document / Réf</th>
                      <th>Motif / Notes</th>
                      <th style={{ width: "120px" }}>Utilisateur</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedMovements.map((m) => {
                      const isPlus = [
                        "PURCHASE_IN",
                        "RETURN_IN",
                        "TRANSFER_IN",
                        "ADJUSTMENT_IN",
                        "OPENING_BALANCE",
                      ].includes(m.type);

                      return (
                        <tr key={m.id}>
                          <td style={{ color: "#64748b" }}>
                            {new Date(m.createdAt).toLocaleString("fr-TN", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </td>
                          <td>{getMovementBadge(m.type)}</td>
                          <td style={{ fontWeight: 600 }}>{m.productName}</td>
                          <td>{m.warehouseName}</td>
                          <td
                            className="text-right"
                            style={{
                              fontWeight: 700,
                              color: isPlus ? "#16a34a" : "#dc2626",
                            }}
                          >
                            {isPlus ? `+${m.quantity}` : `-${m.quantity}`}
                          </td>
                          <td className="text-center" style={{ color: "#64748b", fontSize: "11.5px" }}>
                            {m.previousQuantity} →{" "}
                            <strong style={{ color: "#0f172a" }}>{m.newQuantity}</strong>
                          </td>
                          <td>
                            {m.referenceNumber ? (
                              <button
                                type="button"
                                className="stock-doc-link-btn"
                                onClick={() =>
                                  m.referenceType &&
                                  m.referenceId &&
                                  onOpenDocument?.(m.referenceType, m.referenceId)
                                }
                              >
                                {m.referenceNumber}
                              </button>
                            ) : (
                              m.referenceId || "-"
                            )}
                          </td>
                          <td style={{ color: "#475569", fontSize: "11.5px" }}>
                            {m.notes || "-"}
                          </td>
                          <td style={{ color: "#64748b", fontSize: "11px" }}>
                            {m.createdBy || "Système"}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredMovements.length === 0 && (
                      <tr>
                        <td colSpan={9}>
                          <div className="client-table-empty">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="8" x2="12" y2="12" />
                              <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                            <span>Aucun mouvement de stock enregistré.</span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>

            {/* PAGINATION BAR */}
            <div className="stock-pagination-bar">
              <span className="stock-page-info">
                Affichage <strong>{startIndex + (totalItems > 0 ? 1 : 0)}</strong> à{" "}
                <strong>{endIndex}</strong> sur <strong>{totalItems}</strong> éléments
              </span>

              <div className="stock-page-controls">
                <button
                  type="button"
                  className="stock-page-btn"
                  disabled={safeCurrentPage <= 1}
                  onClick={() => setCurrentPage(1)}
                  title="Première page"
                >
                  «
                </button>
                <button
                  type="button"
                  className="stock-page-btn"
                  disabled={safeCurrentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  title="Page précédente"
                >
                  ‹
                </button>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pNum = i + 1;
                  if (totalPages > 5) {
                    if (safeCurrentPage > 3) {
                      pNum = safeCurrentPage - 2 + i;
                    }
                    if (pNum + 4 > totalPages && totalPages >= 5) {
                      pNum = totalPages - 4 + i;
                    }
                  }
                  if (pNum < 1 || pNum > totalPages) return null;

                  return (
                    <button
                      key={pNum}
                      type="button"
                      className={`stock-page-btn ${pNum === safeCurrentPage ? "is-active" : ""}`}
                      onClick={() => setCurrentPage(pNum)}
                    >
                      {pNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  className="stock-page-btn"
                  disabled={safeCurrentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  title="Page suivante"
                >
                  ›
                </button>
                <button
                  type="button"
                  className="stock-page-btn"
                  disabled={safeCurrentPage >= totalPages}
                  onClick={() => setCurrentPage(totalPages)}
                  title="Dernière page"
                >
                  »
                </button>
              </div>
            </div>
          </div>

          {/* 5. ARTICLE STOCK DETAIL DRAWER */}
          {selectedProduct && (
            <div className="stock-detail-panel">
              <div className="stock-detail-header">
                <div className="stock-detail-title-cluster">
                  <h3>{selectedProduct.name}</h3>
                  <span>
                    Marque: <strong>{extractProductBrand(selectedProduct)}</strong> | Code:{" "}
                    <strong>{selectedProduct.code}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  className="stock-detail-close-btn"
                  onClick={() => setSelectedProductId(null)}
                  title="Fermer le panneau"
                >
                  ✕
                </button>
              </div>

              <div className="stock-detail-metrics-grid">
                <div className="stock-detail-metric-box">
                  <span className="metric-label">Stock Global</span>
                  <span className="metric-val" style={{ color: "#2563eb" }}>
                    {selectedProductLevels.reduce((s, l) => s + l.quantity, 0)}{" "}
                    {selectedProduct.unitLabel}
                  </span>
                </div>

                <div className="stock-detail-metric-box">
                  <span className="metric-label">Prix Achat HT</span>
                  <span className="metric-val">
                    {formatMoney(Number(selectedProduct.purchasePrice || 0))}
                  </span>
                </div>

                <div className="stock-detail-metric-box">
                  <span className="metric-label">Prix Vente HT</span>
                  <span className="metric-val" style={{ color: "#16a34a" }}>
                    {formatMoney(Number(selectedProduct.wholesalePrice || 0))}
                  </span>
                </div>

                <div className="stock-detail-metric-box">
                  <span className="metric-label">Seuil Réappro</span>
                  <span className="metric-val">
                    {selectedProduct.reorderPoint} {selectedProduct.unitLabel}
                  </span>
                </div>
              </div>

              {/* Warehouse Breakdown */}
              <div>
                <p className="stock-detail-subheading">Répartition par Dépôt</p>
                <div className="stock-detail-warehouses-card">
                  <table className="stock-table" style={{ fontSize: "11px" }}>
                    <thead>
                      <tr>
                        <th>Dépôt</th>
                        <th className="text-right">Stock</th>
                        <th className="text-right">Réservé</th>
                        <th className="text-right">Dispo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedProductLevels.map((lvl) => (
                        <tr key={lvl.id}>
                          <td style={{ fontWeight: 600 }}>{lvl.warehouseName}</td>
                          <td className="text-right" style={{ fontWeight: 700 }}>
                            {lvl.quantity}
                          </td>
                          <td className="text-right" style={{ color: "#64748b" }}>
                            {lvl.reservedQuantity}
                          </td>
                          <td className="text-right" style={{ fontWeight: 700, color: "#16a34a" }}>
                            {lvl.quantity - lvl.reservedQuantity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Recent movements for this product */}
              <div>
                <p className="stock-detail-subheading">Derniers Mouvements de l'Article</p>
                <div className="stock-detail-warehouses-card">
                  <table className="stock-table" style={{ fontSize: "11px" }}>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Dépôt</th>
                        <th className="text-right">Qté</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedProductMovements.map((m) => {
                        const isPlus = [
                          "PURCHASE_IN",
                          "RETURN_IN",
                          "TRANSFER_IN",
                          "ADJUSTMENT_IN",
                          "OPENING_BALANCE",
                        ].includes(m.type);

                        return (
                          <tr key={m.id}>
                            <td style={{ color: "#64748b" }}>
                              {new Date(m.createdAt).toLocaleDateString("fr-TN")}
                            </td>
                            <td>{getMovementBadge(m.type)}</td>
                            <td>{m.warehouseName}</td>
                            <td
                              className="text-right"
                              style={{
                                fontWeight: 700,
                                color: isPlus ? "#16a34a" : "#dc2626",
                              }}
                            >
                              {isPlus ? `+${m.quantity}` : `-${m.quantity}`}
                            </td>
                          </tr>
                        );
                      })}
                      {selectedProductMovements.length === 0 && (
                        <tr>
                          <td colSpan={4} style={{ textAlign: "center", color: "#94a3b8", padding: "8px" }}>
                            Aucun mouvement récent pour cet article.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: DÉCLARER AVARIE / PRODUIT ABÎMÉ ==================== */}
      {showAvarieModal && (
        <div className="bl-submodal-overlay" onClick={() => setShowAvarieModal(false)} style={{ zIndex: 9999 }}>
          <div
            className="bl-submodal"
            style={{ maxWidth: "520px", padding: 0, borderRadius: "8px", overflow: "hidden", boxShadow: "0 20px 40px rgba(0,0,0,0.35)", border: "1.5px solid #fca5a5" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bl-submodal-header" style={{ background: "#fef2f2", borderBottom: "1px solid #fee2e2", padding: "12px 16px" }}>
              <h3 style={{ color: "#b91c1c", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 700, margin: 0 }}>
                <svg viewBox="0 0 24 24" style={{ width: "20px", height: "20px", stroke: "#dc2626", fill: "none", strokeWidth: 2 }}>
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                Déclaration d'Avarie & Sortie de Stock
              </h3>
              <button className="bl-icon-btn-compact" type="button" onClick={() => setShowAvarieModal(false)}>
                <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <form onSubmit={handleSubmitAvarie} style={{ padding: "16px 20px" }}>
              <p style={{ margin: "0 0 14px 0", fontSize: "12px", color: "#64748b" }}>
                Enregistrez le retrait d'articles endommagés, mouillés, cassés ou défectueux pour maintenir un stock 100% exact.
              </p>

              {avarieMessage && (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    marginBottom: "12px",
                    fontSize: "12px",
                    fontWeight: 600,
                    background: avarieMessage.startsWith("✓") ? "#dcfce7" : "#fee2e2",
                    color: avarieMessage.startsWith("✓") ? "#15803d" : "#b91c1c",
                  }}
                >
                  {avarieMessage}
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {/* Warehouse Selection First so stock is accurate */}
                <div>
                  <label style={{ display: "block", fontSize: "11.5px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}>
                    1. Dépôt Source *
                  </label>
                  <select
                    value={avarieWarehouseId}
                    onChange={(e) => setAvarieWarehouseId(e.target.value)}
                    required
                    style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12.5px" }}
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Interactive Searchable Article Picker */}
                <div>
                  <label style={{ display: "block", fontSize: "11.5px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}>
                    2. Article Concerné *
                  </label>

                  {selectedAvarieProduct ? (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 12px",
                        background: "#eff6ff",
                        border: "1.5px solid #93c5fd",
                        borderRadius: "6px",
                      }}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontWeight: 800, color: "#1e3a8a", fontSize: "13px" }}>
                            [{selectedAvarieProduct.code}]
                          </span>
                          <strong style={{ color: "#0f172a", fontSize: "13px" }}>
                            {selectedAvarieProduct.name}
                          </strong>
                        </div>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "11.5px" }}>
                          <span style={{ background: "#dbeafe", color: "#1d4ed8", padding: "1px 6px", borderRadius: "4px", fontWeight: 600 }}>
                            {productMetaMap.brandMap.get(selectedAvarieProduct.id) || "Autre"}
                          </span>
                          <span style={{ color: selectedAvarieStock > 0 ? "#15803d" : "#b91c1c", fontWeight: 700 }}>
                            Stock en dépôt : {selectedAvarieStock} {selectedAvarieProduct.unitLabel || "U"}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAvarieProductId("");
                          setAvarieSearchQuery("");
                        }}
                        style={{
                          background: "#fff",
                          border: "1px solid #cbd5e1",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: 600,
                          cursor: "pointer",
                          color: "#64748b",
                        }}
                      >
                        Changer ✕
                      </button>
                    </div>
                  ) : (
                    <div style={{ position: "relative" }}>
                      <input
                        type="text"
                        placeholder="Rechercher par Code, Nom, Code-barres, Marque (Majed, Bic...)..."
                        value={avarieSearchQuery}
                        onChange={(e) => setAvarieSearchQuery(e.target.value)}
                        autoFocus
                        style={{
                          width: "100%",
                          height: "36px",
                          padding: "0 10px",
                          borderRadius: "6px",
                          border: "1.5px solid #3b82f6",
                          fontSize: "12.5px",
                          outline: "none",
                          boxShadow: "0 0 0 2px rgba(59, 130, 246, 0.15)",
                        }}
                      />
                      {/* Live Suggestions Dropdown */}
                      <div
                        style={{
                          position: "absolute",
                          top: "40px",
                          left: 0,
                          right: 0,
                          background: "#fff",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          maxHeight: "180px",
                          overflowY: "auto",
                          boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                          zIndex: 100,
                        }}
                      >
                        {avarieProductSuggestions.map((p) => {
                          const brand = productMetaMap.brandMap.get(p.id) || "Autre";
                          const pLevels = stockLevelsByProductId.get(p.id) || [];
                          const whLvl = pLevels.find((l) => l.warehouseId === avarieWarehouseId);
                          const curQty = Number(whLvl?.quantity || 0);

                          return (
                            <div
                              key={p.id}
                              onClick={() => {
                                setAvarieProductId(p.id);
                                setAvarieSearchQuery("");
                              }}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                padding: "8px 10px",
                                borderBottom: "1px solid #f1f5f9",
                                cursor: "pointer",
                                fontSize: "12px",
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                              onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                <span style={{ fontWeight: 700, color: "#2563eb", minWidth: "70px" }}>
                                  [{p.code}]
                                </span>
                                <span style={{ fontWeight: 600, color: "#0f172a" }}>{p.name}</span>
                                <span style={{ fontSize: "10.5px", background: "#f1f5f9", color: "#475569", padding: "1px 5px", borderRadius: "3px" }}>
                                  {brand}
                                </span>
                              </div>
                              <span
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  color: curQty > 0 ? "#16a34a" : "#dc2626",
                                }}
                              >
                                Stock: {curQty}
                              </span>
                            </div>
                          );
                        })}
                        {avarieProductSuggestions.length === 0 && (
                          <div style={{ padding: "12px", textAlign: "center", color: "#94a3b8", fontSize: "12px" }}>
                            Aucun article trouvé pour cette recherche.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quantity & Reason */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "10px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11.5px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}>
                      Qté à Retirer *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={avarieQty}
                      onChange={(e) => setAvarieQty(Math.max(1, Number(e.target.value)))}
                      required
                      style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "13px", fontWeight: 700 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "11.5px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}>
                      Motif de la Sortie *
                    </label>
                    <select
                      value={avarieReason}
                      onChange={(e) => setAvarieReason(e.target.value)}
                      style={{ width: "100%", height: "34px", padding: "0 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px" }}
                    >
                      <option value="Avarie / Produit abîmé">Avarie / Produit abîmé</option>
                      <option value="Rebut / Défaut de fabrication">Rebut / Défaut fabricant</option>
                      <option value="Perte / Casse magasin">Perte / Casse magasin</option>
                      <option value="Article détérioré (humidité, choc)">Article détérioré (humidité, choc)</option>
                      <option value="Régularisation inventaire (-)">Régularisation inventaire (-)</option>
                    </select>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label style={{ display: "block", fontSize: "11.5px", fontWeight: 700, color: "#334155", marginBottom: "4px" }}>
                    Détails & Commentaires (Optionnel)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Ex: Paquet de cahiers abîmé lors du déchargement..."
                    value={avarieNotes}
                    onChange={(e) => setAvarieNotes(e.target.value)}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "12px", fontFamily: "inherit", resize: "none" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
                <button
                  type="button"
                  className="btn-stock-secondary"
                  onClick={() => setShowAvarieModal(false)}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="btn-stock-primary"
                  style={{ background: "#dc2626", borderColor: "#b91c1c" }}
                  disabled={isSubmittingAvarie || !avarieProductId}
                >
                  {isSubmittingAvarie ? "Validation..." : "Valider la Sortie de Stock (-)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
