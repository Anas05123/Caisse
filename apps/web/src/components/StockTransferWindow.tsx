import React, { useState, useEffect, useRef, useMemo } from "react";
import type {
  ProductRecord,
  WarehouseRecord,
  StockLevelRecord,
  StockTransferInput,
} from "@grossiste/shared";
import "../styles/stock-management.css";

export interface StockTransferLineItem {
  id: string;
  entryCode: string;
  productId: string;
  productCode: string;
  productBarcode: string;
  productName: string;
  unitLabel: string;
  stockSource: number;
  quantity: number;
  stockSourceAfter: number;
  stockDest: number;
  stockDestAfter: number;
  notes: string;
}

export interface StockTransferWindowProps {
  products: ProductRecord[];
  warehouses: WarehouseRecord[];
  stockLevels: StockLevelRecord[];
  onSave: (payload: StockTransferInput) => Promise<void>;
  onClose: () => void;
  onRefreshData?: () => void;
}

export const StockTransferWindow: React.FC<StockTransferWindowProps> = ({
  products,
  warehouses,
  stockLevels,
  onSave,
  onClose,
  onRefreshData,
}) => {
  const [sourceWarehouseId, setSourceWarehouseId] = useState<string>(
    warehouses[0]?.id ?? ""
  );
  const [destinationWarehouseId, setDestinationWarehouseId] = useState<string>(
    warehouses[1]?.id ?? warehouses[0]?.id ?? ""
  );
  const [transferNumber, setTransferNumber] = useState<string>(
    () => `TR-${Date.now().toString().slice(-6)}`
  );
  const [transferDate, setTransferDate] = useState<string>(
    () => new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState<string>("");

  const createEmptyLine = (idx: number = 0): StockTransferLineItem => ({
    id: `line-${Date.now()}-${idx}`,
    entryCode: "",
    productId: "",
    productCode: "",
    productBarcode: "",
    productName: "",
    unitLabel: "Pièce",
    stockSource: 0,
    quantity: 1,
    stockSourceAfter: 0,
    stockDest: 0,
    stockDestAfter: 0,
    notes: "",
  });

  const [lines, setLines] = useState<StockTransferLineItem[]>(() => [createEmptyLine(0)]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const codeRefs = useRef<(HTMLInputElement | null)[]>([]);

  const stockMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const lvl of stockLevels) {
      map.set(`${lvl.productId}_${lvl.warehouseId}`, lvl.quantity);
    }
    return map;
  }, [stockLevels]);

  function getStock(productId: string, warehouseId: string): number {
    return stockMap.get(`${productId}_${warehouseId}`) ?? 0;
  }

  // Autofocus the first line code input on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      if (codeRefs.current[0]) {
        codeRefs.current[0].focus();
        codeRefs.current[0].select();
      }
    }, 60);
    return () => clearTimeout(timer);
  }, []);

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

  function applyProductToLine(lineIndex: number, product: ProductRecord) {
    const stockSource = getStock(product.id, sourceWarehouseId);
    const stockDest = getStock(product.id, destinationWarehouseId);
    const qty = lines[lineIndex]?.quantity || 1;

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
        stockSource,
        quantity: qty,
        stockSourceAfter: stockSource - qty,
        stockDest,
        stockDestAfter: stockDest + qty,
        notes: "",
      };

      if (lineIndex === next.length - 1) {
        next.push(createEmptyLine(next.length));
      }

      return next;
    });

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
    let matched = products.find(
      (p) => p.code.toLowerCase() === q || (p.barcode && p.barcode.toLowerCase() === q)
    );

    if (!matched) {
      matched = products.find((p) => p.code.toLowerCase().startsWith(q));
    }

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
    field: keyof StockTransferLineItem,
    value: unknown
  ) {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;

        const updated = { ...line, [field]: value };
        if (field === "quantity") {
          const qty = Number(updated.quantity) || 0;
          updated.stockSourceAfter = updated.stockSource - qty;
          updated.stockDestAfter = updated.stockDest + qty;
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

  // Recalculate stock metrics when warehouses change
  useEffect(() => {
    setLines((prev) =>
      prev.map((line) => {
        if (!line.productId) return line;
        const stockSource = getStock(line.productId, sourceWarehouseId);
        const stockDest = getStock(line.productId, destinationWarehouseId);
        return {
          ...line,
          stockSource,
          stockSourceAfter: stockSource - line.quantity,
          stockDest,
          stockDestAfter: stockDest + line.quantity,
        };
      })
    );
  }, [sourceWarehouseId, destinationWarehouseId, stockMap]);

  async function handleSubmit() {
    setErrorMessage(null);
    if (sourceWarehouseId === destinationWarehouseId) {
      setErrorMessage("Le dépôt source et le dépôt destination doivent être différents");
      return;
    }

    const validLines = lines.filter((l) => l.productId && l.quantity > 0);

    if (validLines.length === 0) {
      setErrorMessage("Veuillez saisir au moins un article valide à transférer");
      return;
    }

    for (const line of validLines) {
      if (line.stockSourceAfter < 0) {
        setErrorMessage(
          `Stock insuffisant dans le dépôt source pour l'article ${line.productCode} (${line.productName}). Disponible: ${line.stockSource}, Demandé: ${line.quantity}`
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload: StockTransferInput = {
        sourceWarehouseId,
        destinationWarehouseId,
        transferNumber,
        notes: notes || undefined,
        transferDate,
        lines: validLines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          notes: l.notes || undefined,
        })),
      };

      await onSave(payload);
      if (onRefreshData) onRefreshData();
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Erreur lors du transfert de stock"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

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
                  <polyline points="17 1 21 5 17 9" />
                  <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                  <polyline points="7 23 3 19 7 15" />
                  <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                </svg>
              </span>
              <span className="title-text">Transfert Inter-Dépôts</span>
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
                <span>{isSubmitting ? "Transfert en cours..." : "Valider le Transfert"}</span>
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

        {/* FORM HEADER */}
        <div className="stock-doc-form-card">
          <div className="stock-doc-form-grid">
            <div className="stock-doc-field">
              <label>N° Transfert</label>
              <input
                type="text"
                value={transferNumber}
                onChange={(e) => setTransferNumber(e.target.value)}
              />
            </div>

            <div className="stock-doc-field">
              <label>Date</label>
              <input
                type="date"
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
              />
            </div>

            <div className="stock-doc-field">
              <label>Dépôt Source</label>
              <select
                value={sourceWarehouseId}
                onChange={(e) => setSourceWarehouseId(e.target.value)}
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} - {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="stock-doc-field">
              <label>Dépôt Cible</label>
              <select
                value={destinationWarehouseId}
                onChange={(e) => setDestinationWarehouseId(e.target.value)}
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} - {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="stock-doc-field" style={{ gridColumn: "span 4" }}>
              <label>Notes / Motif</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Raison du transfert inter-dépôts..."
              />
            </div>
          </div>
        </div>

        {/* DOMINANT "LIGNES ARTICLES" SECTION */}
        <div className="stock-doc-lines-section">
          <div className="stock-doc-lines-toolbar">
            <div className="stock-doc-lines-search-row">
              <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#2563eb" }}>
                ARTICLES À TRANSFÉRER
              </span>
              <div style={{ position: "relative", flex: 1, maxWidth: "450px" }}>
                <input
                  ref={searchInputRef}
                  type="text"
                  className="stock-search-input"
                  placeholder="Recherche rapide (ou saisir directement dans le tableau, F3)..."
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
                          Dispo source: {getStock(prod.id, sourceWarehouseId)}{" "}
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
                  <th style={{ width: "140px" }}>Code Article</th>
                  <th>Désignation</th>
                  <th style={{ width: "100px", textAlign: "right" }}>Stock Source</th>
                  <th style={{ width: "110px", textAlign: "center" }}>
                    Qté à Transférer
                  </th>
                  <th style={{ width: "110px", textAlign: "right" }}>Source Après</th>
                  <th style={{ width: "100px", textAlign: "right" }}>Stock Cible</th>
                  <th style={{ width: "110px", textAlign: "right" }}>Cible Après</th>
                  <th style={{ width: "70px" }}>Unité</th>
                  <th style={{ width: "50px", textAlign: "center" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => {
                  const isShortage = line.productId && line.stockSourceAfter < 0;
                  const isLastEmpty = index === lines.length - 1 && !line.productId;

                  return (
                    <tr
                      key={line.id}
                      style={{ background: isShortage ? "#fef2f2" : undefined }}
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
                      <td style={{ fontWeight: 600 }}>
                        {line.productName || (
                          <span style={{ color: "#94a3b8", fontStyle: "italic", fontSize: "11px" }}>
                            Saisir code article ou scanner
                          </span>
                        )}
                      </td>
                      <td
                        style={{
                          textAlign: "right",
                          fontWeight: 700,
                          color: "#475569",
                        }}
                      >
                        {line.productId ? line.stockSource : "—"}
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
                            color: "#0369a1",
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
                        {line.productId ? line.stockSourceAfter : "—"}
                        {isShortage && (
                          <span
                            title="Stock insuffisant dans le dépôt source !"
                            style={{ marginLeft: "4px", color: "#dc2626" }}
                          >
                            ⚠️
                          </span>
                        )}
                      </td>
                      <td
                        style={{
                          textAlign: "right",
                          fontWeight: 700,
                          color: "#475569",
                        }}
                      >
                        {line.productId ? line.stockDest : "—"}
                      </td>
                      <td
                        style={{
                          textAlign: "right",
                          fontWeight: 800,
                          color: "#16a34a",
                        }}
                      >
                        {line.productId ? line.stockDestAfter : "—"}
                      </td>
                      <td style={{ color: "#64748b" }}>{line.unitLabel}</td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="client-side-action-btn client-side-action-btn--delete"
                          title="Supprimer"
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
              <span>Total Quantités à Transférer : </span>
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
