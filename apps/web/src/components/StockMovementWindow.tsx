import React, { useState, useEffect, useRef, useMemo } from "react";
import type {
  ProductRecord,
  WarehouseRecord,
  StockLevelRecord,
  StockMovementType,
  StockMovementBatchInput,
} from "@grossiste/shared";
import "../styles/stock-management.css";

export interface StockMovementLineItem {
  id: string;
  entryCode: string;
  productId: string;
  productCode: string;
  productBarcode: string;
  productName: string;
  unitLabel: string;
  warehouseId: string;
  stockBefore: number;
  quantity: number;
  stockAfter: number;
  unitPrice: number;
  notes: string;
}

export interface StockMovementWindowProps {
  initialType?: StockMovementType;
  products: ProductRecord[];
  warehouses: WarehouseRecord[];
  stockLevels: StockLevelRecord[];
  onSave: (payload: StockMovementBatchInput) => Promise<void>;
  onClose: () => void;
  onRefreshData?: () => void;
}

export const StockMovementWindow: React.FC<StockMovementWindowProps> = ({
  initialType = "PURCHASE_IN",
  products,
  warehouses,
  stockLevels,
  onSave,
  onClose,
  onRefreshData,
}) => {
  const [movementType, setMovementType] = useState<StockMovementType>(initialType);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>(
    warehouses[0]?.id ?? ""
  );
  const [documentNumber, setDocumentNumber] = useState<string>(() => {
    const prefix =
      initialType === "PURCHASE_IN"
        ? "REC"
        : initialType === "SALE_OUT"
        ? "SRT"
        : initialType === "ADJUSTMENT_IN" || initialType === "ADJUSTMENT_OUT"
        ? "AJST"
        : "MVT";
    return `${prefix}-${Date.now().toString().slice(-6)}`;
  });
  const [movementDate, setMovementDate] = useState<string>(
    () => new Date().toISOString().slice(0, 10)
  );
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [globalMotif, setGlobalMotif] = useState<string>("");

  const createEmptyLine = (idx: number = 0): StockMovementLineItem => ({
    id: `line-${Date.now()}-${idx}`,
    entryCode: "",
    productId: "",
    productCode: "",
    productBarcode: "",
    productName: "",
    unitLabel: "Pièce",
    warehouseId: selectedWarehouseId,
    stockBefore: 0,
    quantity: 1,
    stockAfter: 0,
    unitPrice: 0,
    notes: "",
  });

  const [lines, setLines] = useState<StockMovementLineItem[]>(() => [createEmptyLine(0)]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const codeRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Map of stock level by productId_warehouseId for quick lookup
  const stockMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const lvl of stockLevels) {
      map.set(`${lvl.productId}_${lvl.warehouseId}`, lvl.quantity);
    }
    return map;
  }, [stockLevels]);

  const isIncoming = [
    "OPENING_BALANCE",
    "PURCHASE_IN",
    "RETURN_IN",
    "TRANSFER_IN",
    "ADJUSTMENT_IN",
  ].includes(movementType);

  function getProductStock(productId: string, warehouseId: string): number {
    return stockMap.get(`${productId}_${warehouseId}`) ?? 0;
  }

  // Focus the first line code input on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      if (codeRefs.current[0]) {
        codeRefs.current[0].focus();
        codeRefs.current[0].select();
      }
    }, 60);
    return () => clearTimeout(timer);
  }, []);

  // Keyboard shortcut F3 to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F3") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Product suggestions for search bar
  const productSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return products
      .filter(
        (p) =>
          p.code.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.toLowerCase().includes(q)) ||
          p.name.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [products, searchQuery]);

  function applyProductToLine(lineIndex: number, product: ProductRecord) {
    const currentStock = getProductStock(product.id, selectedWarehouseId);
    const qty = lines[lineIndex]?.quantity || 1;
    const stockAfter = isIncoming ? currentStock + qty : currentStock - qty;

    setLines((prev) => {
      const next = [...prev];
      next[lineIndex] = {
        ...next[lineIndex],
        entryCode: product.code,
        productId: product.id,
        productCode: product.code,
        productBarcode: product.barcode || "-",
        productName: product.name,
        unitLabel: product.unitLabel || "Pièce",
        warehouseId: selectedWarehouseId,
        stockBefore: currentStock,
        quantity: qty,
        stockAfter,
        unitPrice: product.purchasePrice || 0,
        notes: next[lineIndex]?.notes || globalMotif,
      };

      // If this was the last line, append a new blank line ready for the next entry
      if (lineIndex === next.length - 1) {
        next.push(createEmptyLine(next.length));
      }

      return next;
    });

    // Move cursor to the next line's code entry
    setTimeout(() => {
      const nextIndex = lineIndex + 1;
      if (codeRefs.current[nextIndex]) {
        codeRefs.current[nextIndex]?.focus();
        codeRefs.current[nextIndex]?.select();
      }
    }, 50);
  }

  function applyProductEntry(index: number, codeOverride?: string) {
    const raw = (codeOverride ?? lines[index]?.entryCode ?? "").trim();
    if (!raw) return;

    const q = raw.toLowerCase();
    // 1. Exact match by code or barcode
    let matched = products.find(
      (p) => p.code.toLowerCase() === q || (p.barcode && p.barcode.toLowerCase() === q)
    );

    // 2. Starts with code
    if (!matched) {
      matched = products.find((p) => p.code.toLowerCase().startsWith(q));
    }

    // 3. Name match
    if (!matched) {
      matched = products.find((p) => p.name.toLowerCase().includes(q));
    }

    if (matched) {
      applyProductToLine(index, matched);
    } else {
      setErrorMessage(`Article non trouvé pour le code "${raw}"`);
    }
  }

  function handleAddProductFromSearch(product: ProductRecord) {
    // Find first empty line or append
    const emptyIndex = lines.findIndex((l) => !l.productId);
    if (emptyIndex >= 0) {
      applyProductToLine(emptyIndex, product);
    } else {
      const newIndex = lines.length;
      setLines((prev) => [...prev, createEmptyLine(newIndex)]);
      setTimeout(() => {
        applyProductToLine(newIndex, product);
      }, 20);
    }
    setSearchQuery("");
  }

  function handleUpdateLine(
    id: string,
    field: keyof StockMovementLineItem,
    value: unknown
  ) {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;

        const updated = { ...line, [field]: value };
        if (field === "quantity" || field === "warehouseId") {
          const qty = Number(updated.quantity) || 0;
          const wId = updated.warehouseId || selectedWarehouseId;
          const before = updated.productId ? getProductStock(updated.productId, wId) : 0;
          updated.stockBefore = before;
          updated.stockAfter = isIncoming ? before + qty : before - qty;
        }
        return updated;
      })
    );
  }

  function handleDeleteLine(id: string) {
    setLines((prev) => {
      const remaining = prev.filter((line) => line.id !== id);
      return remaining.length === 0 ? [createEmptyLine(0)] : remaining;
    });
  }

  async function handleSubmit() {
    setErrorMessage(null);

    // Only submit valid filled lines
    const validLines = lines.filter((l) => l.productId && l.quantity > 0);

    if (validLines.length === 0) {
      setErrorMessage("Veuillez saisir au moins un article valide dans le mouvement");
      return;
    }

    if (!selectedWarehouseId) {
      setErrorMessage("Veuillez sélectionner un dépôt");
      return;
    }

    // Check for negative stock on outgoing movements
    if (!isIncoming) {
      for (const line of validLines) {
        if (line.stockAfter < 0) {
          setErrorMessage(
            `Stock insuffisant pour l'article ${line.productCode} (${line.productName}). Disponible: ${line.stockBefore}, Demandé: ${line.quantity}`
          );
          return;
        }
      }
    }

    setIsSubmitting(true);
    try {
      const payload: StockMovementBatchInput = {
        movementType,
        defaultWarehouseId: selectedWarehouseId,
        referenceNumber: documentNumber || undefined,
        notes: globalMotif || referenceNumber || undefined,
        movementDate,
        lines: validLines.map((l) => ({
          productId: l.productId,
          warehouseId: l.warehouseId || selectedWarehouseId,
          quantity: l.quantity,
          notes: l.notes || undefined,
          unitPrice: l.unitPrice || undefined,
        })),
      };

      await onSave(payload);
      if (onRefreshData) onRefreshData();
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Erreur lors de la validation du mouvement"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const titleText =
    movementType === "PURCHASE_IN"
      ? "Réception Marchandises / Entrée Stock"
      : movementType === "SALE_OUT"
      ? "Sortie de Stock"
      : movementType === "RETURN_IN"
      ? "Retour Client (Entrée Stock)"
      : movementType === "RETURN_OUT"
      ? "Retour Fournisseur (Sortie Stock)"
      : movementType === "ADJUSTMENT_IN"
      ? "Ajustement Positif (Entrée)"
      : movementType === "ADJUSTMENT_OUT"
      ? "Ajustement Négatif (Sortie)"
      : "Nouveau Mouvement de Stock";

  const filledLinesCount = lines.filter((l) => l.productId).length;

  return (
    <div className="stock-doc-window-backdrop">
      <div className="stock-doc-window-shell">
        {/* UNIFIED ACTION HEADER */}
        <div className="stock-doc-header-toolbar">
          <div className="stock-doc-title-and-actions">
            <div className="stock-doc-title-badge">
              <span className="title-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                  <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
              </span>
              <span className="title-text">{titleText}</span>
            </div>

            <div className="stock-doc-actions-group">
              <button
                type="button"
                className="btn-toolbar-action btn-stock-action-green"
                disabled={isSubmitting}
                onClick={handleSubmit}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>{isSubmitting ? "Validation..." : "Valider & Enregistrer"}</span>
              </button>

              <button
                type="button"
                className="btn-toolbar-action btn-toolbar-action--cancel"
                onClick={onClose}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                <span>Annuler</span>
              </button>
            </div>
          </div>
        </div>

        {/* NOTIFICATION BANNERS */}
        {errorMessage && (
          <div
            className="client-modal-alert client-modal-alert--error"
            style={{ margin: "10px 14px 0" }}
          >
            <span>⚠️ {errorMessage}</span>
          </div>
        )}

        {/* DOCUMENT HEADER FORM */}
        <div className="stock-doc-form-card">
          <div className="stock-doc-form-grid">
            <div className="stock-doc-field">
              <label>N° Mouvement</label>
              <input
                type="text"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                placeholder="Auto-généré"
              />
            </div>

            <div className="stock-doc-field">
              <label>Date</label>
              <input
                type="date"
                value={movementDate}
                onChange={(e) => setMovementDate(e.target.value)}
              />
            </div>

            <div className="stock-doc-field">
              <label>Type Mouvement</label>
              <select
                value={movementType}
                onChange={(e) => setMovementType(e.target.value as StockMovementType)}
              >
                <option value="PURCHASE_IN">Réception / Entrée</option>
                <option value="SALE_OUT">Sortie de stock</option>
                <option value="ADJUSTMENT_IN">Ajustement Positif (+)</option>
                <option value="ADJUSTMENT_OUT">Ajustement Négatif (-)</option>
                <option value="RETURN_IN">Retour Client (+)</option>
                <option value="RETURN_OUT">Retour Fournisseur (-)</option>
                <option value="OPENING_BALANCE">Stock Initial</option>
              </select>
            </div>

            <div className="stock-doc-field">
              <label>Dépôt Principal</label>
              <select
                value={selectedWarehouseId}
                onChange={(e) => setSelectedWarehouseId(e.target.value)}
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} - {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="stock-doc-field">
              <label>N° Référence</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Ex: FAC-001, BL-99..."
              />
            </div>

            <div className="stock-doc-field" style={{ gridColumn: "span 3" }}>
              <label>Motif / Notes</label>
              <input
                type="text"
                value={globalMotif}
                onChange={(e) => setGlobalMotif(e.target.value)}
                placeholder="Raison du mouvement (ex: Réception commande fournisseur, inventaire périodique...)"
              />
            </div>
          </div>
        </div>

        {/* DOMINANT "LIGNES ARTICLES" SECTION */}
        <div className="stock-doc-lines-section">
          <div className="stock-doc-lines-toolbar">
            <div className="stock-doc-lines-search-row">
              <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#2563eb" }}>
                LIGNES ARTICLES
              </span>
              <div style={{ position: "relative", flex: 1, maxWidth: "450px" }}>
                <input
                  ref={searchInputRef}
                  type="text"
                  className="stock-search-input"
                  placeholder="Recherche rapide (ou saisir directement dans le tableau ci-dessous, F3)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {productSuggestions.length > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
                      zIndex: 20,
                      maxHeight: "220px",
                      overflowY: "auto",
                      marginTop: "3px",
                    }}
                  >
                    {productSuggestions.map((prod) => (
                      <div
                        key={prod.id}
                        onClick={() => handleAddProductFromSearch(prod)}
                        style={{
                          padding: "6px 10px",
                          borderBottom: "1px solid #f1f5f9",
                          cursor: "pointer",
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "11.5px",
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.background = "#eff6ff")
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.background = "#ffffff")
                        }
                      >
                        <div>
                          <strong style={{ color: "#0f172a" }}>{prod.code}</strong>{" "}
                          - {prod.name}
                        </div>
                        <div style={{ color: "#64748b", fontWeight: 600 }}>
                          Stock: {getProductStock(prod.id, selectedWarehouseId)}{" "}
                          {prod.unitLabel}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{ fontSize: "11px", color: "#64748b" }}>
              {filledLinesCount} article(s) saisi(s)
            </div>
          </div>

          <div className="stock-doc-lines-table-wrap">
            <table className="stock-doc-lines-table">
              <thead>
                <tr>
                  <th style={{ width: "40px" }}>#</th>
                  <th style={{ width: "140px" }}>Code Article (Entrée)</th>
                  <th style={{ width: "120px" }}>Code à Barre</th>
                  <th>Désignation</th>
                  <th style={{ width: "160px" }}>Dépôt</th>
                  <th style={{ width: "90px", textAlign: "right" }}>Stock Avant</th>
                  <th style={{ width: "100px", textAlign: "center" }}>
                    {isIncoming ? "Qté Entrée (+)" : "Qté Sortie (-)"}
                  </th>
                  <th style={{ width: "90px", textAlign: "right" }}>Stock Après</th>
                  <th style={{ width: "80px" }}>Unité</th>
                  <th style={{ width: "180px" }}>Motif</th>
                  <th style={{ width: "50px", textAlign: "center" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => {
                  const isShortage = line.productId && !isIncoming && line.stockAfter < 0;
                  const isLastEmpty = index === lines.length - 1 && !line.productId;

                  return (
                    <tr
                      key={line.id}
                      style={{
                        background: isShortage ? "#fef2f2" : undefined,
                      }}
                    >
                      <td style={{ fontWeight: 600, color: "#64748b" }}>
                        {isLastEmpty ? "+" : index + 1}
                      </td>
                      <td>
                        <input
                          ref={(el) => {
                            codeRefs.current[index] = el;
                          }}
                          type="text"
                          className="stock-doc-line-input stock-code-entry"
                          value={line.entryCode || line.productCode}
                          placeholder={isLastEmpty ? "Code / Scanner..." : "Code"}
                          onChange={(e) =>
                            handleUpdateLine(
                              line.id,
                              "entryCode",
                              e.target.value.toUpperCase()
                            )
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              applyProductEntry(index);
                            }
                          }}
                          onBlur={() => {
                            if (line.entryCode && !line.productId) {
                              applyProductEntry(index);
                            }
                          }}
                        />
                      </td>
                      <td style={{ color: "#64748b", fontSize: "11px" }}>
                        {line.productBarcode || "—"}
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        {line.productName || (
                          <span style={{ color: "#94a3b8", fontStyle: "italic", fontSize: "11px" }}>
                            Saisir code article ou scanner
                          </span>
                        )}
                      </td>
                      <td>
                        <select
                          className="stock-doc-line-input"
                          value={line.warehouseId}
                          onChange={(e) =>
                            handleUpdateLine(
                              line.id,
                              "warehouseId",
                              e.target.value
                            )
                          }
                        >
                          {warehouses.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td
                        style={{
                          textAlign: "right",
                          fontWeight: 700,
                          color: "#475569",
                        }}
                      >
                        {line.productId ? line.stockBefore : "—"}
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0.001"
                          step="any"
                          className="stock-doc-line-input"
                          style={{
                            textAlign: "center",
                            fontWeight: 700,
                            color: isIncoming ? "#15803d" : "#b91c1c",
                          }}
                          value={line.quantity}
                          onChange={(e) =>
                            handleUpdateLine(
                              line.id,
                              "quantity",
                              Math.max(0, parseFloat(e.target.value) || 0)
                            )
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              if (index === lines.length - 1) {
                                setLines((prev) => [...prev, createEmptyLine(prev.length)]);
                              }
                              setTimeout(() => {
                                codeRefs.current[index + 1]?.focus();
                                codeRefs.current[index + 1]?.select();
                              }, 50);
                            }
                          }}
                        />
                      </td>
                      <td
                        style={{
                          textAlign: "right",
                          fontWeight: 800,
                          color: isShortage ? "#dc2626" : "#0f172a",
                        }}
                      >
                        {line.productId ? line.stockAfter : "—"}
                        {isShortage && (
                          <span
                            title="Stock insuffisant !"
                            style={{ marginLeft: "4px", color: "#dc2626" }}
                          >
                            ⚠️
                          </span>
                        )}
                      </td>
                      <td style={{ color: "#64748b" }}>{line.unitLabel}</td>
                      <td>
                        <input
                          type="text"
                          className="stock-doc-line-input"
                          placeholder="Motif spécifique..."
                          value={line.notes}
                          onChange={(e) =>
                            handleUpdateLine(line.id, "notes", e.target.value)
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="client-side-action-btn client-side-action-btn--delete"
                          title="Supprimer la ligne"
                          onClick={() => handleDeleteLine(line.id)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="stock-doc-footer-summary">
            <div>
              <span>Articles Valides : </span>
              <strong>{filledLinesCount}</strong>
            </div>
            <div>
              <span>Total Quantités : </span>
              <strong>
                {lines
                  .filter((l) => l.productId)
                  .reduce((sum, l) => sum + Number(l.quantity || 0), 0)}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
