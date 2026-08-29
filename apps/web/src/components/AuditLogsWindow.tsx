import React, { useEffect, useState, useTransition } from "react";
import type { AuditLogQueryFilters, AuditLogRecord, AuditLogsResponse } from "../api.js";
import "../styles/audit-logs.css";

interface AuditLogsWindowProps {
  api: {
    getAuditLogs: (filters?: AuditLogQueryFilters) => Promise<AuditLogsResponse>;
    getAuditLogById?: (id: string) => Promise<AuditLogRecord>;
  };
}

export function AuditLogsWindow({ api }: AuditLogsWindowProps) {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();

  // Filters
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [clientHostFilter, setClientHostFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Inspection modal
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);

  const fetchLogs = async (currentPage = page) => {
    setLoading(true);
    try {
      const response = await api.getAuditLogs({
        page: currentPage,
        pageSize: 25,
        search: search.trim() || undefined,
        action: actionFilter !== "ALL" ? actionFilter : undefined,
        entityType: entityFilter !== "ALL" ? entityFilter : undefined,
        clientHost: clientHostFilter.trim() || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });

      startTransition(() => {
        setLogs(response.items);
        setTotal(response.pagination.total);
        setPage(response.pagination.page);
        setTotalPages(response.pagination.totalPages || 1);
      });
    } catch (error) {
      console.error("Failed to load audit logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLogs(1);
  }, [actionFilter, entityFilter, dateFrom, dateTo]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchLogs(1);
  };

  // Quick stat helpers
  const priceChangesCount = logs.filter((l) => l.action.includes("PRICE")).length;
  const validationsCount = logs.filter((l) => l.action.includes("VALIDATED")).length;
  const loginsCount = logs.filter((l) => l.action.includes("LOGIN")).length;

  const renderActionBadge = (action: string) => {
    let className = "audit-action-badge";
    let label = action;

    if (action.includes("PRICE")) {
      className += " price-changed";
      label = "Changement de Prix";
    } else if (action.includes("VALIDATED")) {
      className += " validated";
      label = "Validation Document";
    } else if (action.includes("CANCEL")) {
      className += " cancelled";
      label = "Annulation";
    } else if (action.includes("CREATE")) {
      className += " created";
      label = "Création";
    } else if (action.includes("LOGIN")) {
      className += " login";
      label = "Connexion";
    }

    return <span className={className}>{label}</span>;
  };

  const renderInlineDiff = (log: AuditLogRecord) => {
    if (!log.oldValues && !log.newValues) {
      return <span style={{ color: "#94a3b8" }}>{log.details || "-"}</span>;
    }

    const oldPrice = log.oldValues?.wholesalePrice as number | undefined;
    const newPrice = log.newValues?.wholesalePrice as number | undefined;

    if (oldPrice !== undefined && newPrice !== undefined && oldPrice !== newPrice) {
      return (
        <div className="audit-diff-inline">
          <span className="audit-diff-old">{oldPrice.toFixed(3)} DT</span>
          <span className="audit-diff-arrow">&rarr;</span>
          <span className="audit-diff-new">{newPrice.toFixed(3)} DT</span>
        </div>
      );
    }

    return <span>{log.details || JSON.stringify(log.newValues || {})}</span>;
  };

  return (
    <div className="audit-logs-workspace">
      {/* Header */}
      <div className="audit-header">
        <div className="audit-title-group">
          <h2>🛡️ Journal d'Audit &amp; Traçabilité des Postes</h2>
          <p>Historique complet des actions ERP avec identification du poste PC, utilisateur et valeurs avant/après.</p>
        </div>
        <button
          className="audit-refresh-btn"
          onClick={() => fetchLogs(page)}
          disabled={loading}
          type="button"
        >
          {loading ? "Actualisation..." : "🔄 Actualiser"}
        </button>
      </div>

      {/* Stats Cards */}
      <div className="audit-stats-row">
        <div className="audit-stat-card">
          <span className="audit-stat-label">Total Événements</span>
          <span className="audit-stat-value">{total}</span>
        </div>
        <div className="audit-stat-card">
          <span className="audit-stat-label">Modifications Prix</span>
          <span className="audit-stat-value highlight-orange">{priceChangesCount}</span>
        </div>
        <div className="audit-stat-card">
          <span className="audit-stat-label">Validations Documents</span>
          <span className="audit-stat-value highlight-green">{validationsCount}</span>
        </div>
        <div className="audit-stat-card">
          <span className="audit-stat-label">Connexions Postes</span>
          <span className="audit-stat-value highlight-blue">{loginsCount}</span>
        </div>
      </div>

      {/* Filters Bar */}
      <form className="audit-filters-bar" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          className="audit-search-input"
          placeholder="Rechercher par article, document, utilisateur ou PC..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="audit-select"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        >
          <option value="ALL">Toutes les actions</option>
          <option value="PRODUCT_PRICE_CHANGED">Modifications de prix</option>
          <option value="PRODUCT_CREATED">Créations d'articles</option>
          <option value="PRODUCT_UPDATED">Mises à jour d'articles</option>
          <option value="DOCUMENT_VALIDATED">Validations de documents (BL/Facture)</option>
          <option value="DOCUMENT_CANCELLED">Annulations de documents</option>
          <option value="USER_LOGIN">Connexions utilisateurs</option>
        </select>

        <select
          className="audit-select"
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
        >
          <option value="ALL">Toutes les entités</option>
          <option value="Product">Articles &amp; Tarifs</option>
          <option value="BusinessDocument">Documents Commerciaux</option>
          <option value="StockMovement">Mouvements de Stock</option>
          <option value="User">Utilisateurs</option>
        </select>

        <input
          type="text"
          className="audit-search-input"
          style={{ maxWidth: "160px" }}
          placeholder="Nom du Poste (PC)..."
          value={clientHostFilter}
          onChange={(e) => setClientHostFilter(e.target.value)}
        />

        <input
          type="date"
          className="audit-date-input"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          title="Date début"
        />
        <input
          type="date"
          className="audit-date-input"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          title="Date fin"
        />

        <button className="audit-refresh-btn" type="submit">
          Filtrer
        </button>
      </form>

      {/* Audit Logs Table */}
      <div className="audit-table-wrapper">
        <table className="audit-table">
          <thead>
            <tr>
              <th>Date &amp; Heure</th>
              <th>Utilisateur</th>
              <th>Poste PC / IP</th>
              <th>Action</th>
              <th>Cible / Élément</th>
              <th>Détail / Modification</th>
              <th style={{ textAlign: "center" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "#94a3b8" }}>
                  {loading ? "Chargement des entrées d'audit..." : "Aucun événement d'audit trouvé pour ces critères."}
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td style={{ whiteSpace: "nowrap", fontFamily: "monospace", color: "#94a3b8" }}>
                    {new Date(log.createdAt).toLocaleString("fr-TN", {
                      dateStyle: "short",
                      timeStyle: "medium",
                    })}
                  </td>
                  <td>
                    <div className="audit-user-cell">
                      <span className="audit-user-name">{log.userFullName || "Système"}</span>
                      {log.userEmail && <span className="audit-user-email">{log.userEmail}</span>}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <span className="audit-pc-badge">💻 {log.clientHost || "Inconnu"}</span>
                      {log.clientIp && <span style={{ fontSize: "11px", color: "#64748b" }}>IP: {log.clientIp}</span>}
                    </div>
                  </td>
                  <td>{renderActionBadge(log.action)}</td>
                  <td>
                    <strong style={{ color: "#f8fafc" }}>{log.entityLabel || log.entityType}</strong>
                  </td>
                  <td>{renderInlineDiff(log)}</td>
                  <td style={{ textAlign: "center" }}>
                    <button
                      className="audit-view-btn"
                      onClick={() => setSelectedLog(log)}
                      type="button"
                    >
                      Détails
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="audit-pagination-bar">
        <span>
          Affichage page <strong>{page}</strong> sur <strong>{totalPages}</strong> ({total} entrées au total)
        </span>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            className="audit-page-btn"
            disabled={page <= 1 || loading}
            onClick={() => fetchLogs(page - 1)}
            type="button"
          >
            Précédent
          </button>
          <button
            className="audit-page-btn"
            disabled={page >= totalPages || loading}
            onClick={() => fetchLogs(page + 1)}
            type="button"
          >
            Suivant
          </button>
        </div>
      </div>

      {/* Detail Inspection Modal */}
      {selectedLog && (
        <div className="audit-modal-backdrop" onClick={() => setSelectedLog(null)}>
          <div className="audit-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="audit-modal-header">
              <h3>🔍 Inspection Détail de l'Action</h3>
              <button
                className="audit-modal-close"
                onClick={() => setSelectedLog(null)}
                type="button"
              >
                &times;
              </button>
            </div>

            <div className="audit-modal-body">
              <div className="audit-meta-grid">
                <div className="audit-meta-item">
                  <span className="audit-meta-label">Utilisateur</span>
                  <span className="audit-meta-value">{selectedLog.userFullName || "Système"} ({selectedLog.userEmail || "N/A"})</span>
                </div>
                <div className="audit-meta-item">
                  <span className="audit-meta-label">Poste PC Client</span>
                  <span className="audit-meta-value">{selectedLog.clientHost || "N/A"} ({selectedLog.clientIp || "N/A"})</span>
                </div>
                <div className="audit-meta-item">
                  <span className="audit-meta-label">Action Effectuée</span>
                  <span className="audit-meta-value">{selectedLog.action}</span>
                </div>
                <div className="audit-meta-item">
                  <span className="audit-meta-label">Date &amp; Heure</span>
                  <span className="audit-meta-value">{new Date(selectedLog.createdAt).toLocaleString("fr-TN")}</span>
                </div>
              </div>

              {selectedLog.details && (
                <div>
                  <h4 style={{ margin: "0 0 6px", fontSize: "12px", color: "#94a3b8" }}>RÉSUMÉ :</h4>
                  <p style={{ margin: 0, padding: "10px", background: "rgba(30, 41, 59, 0.5)", borderRadius: "6px", color: "#f8fafc" }}>
                    {selectedLog.details}
                  </p>
                </div>
              )}

              <div className="audit-diff-grid">
                <div className="audit-diff-box old-box">
                  <h4>🔴 Anciennes Valeurs (Avant)</h4>
                  <pre className="audit-json-pre">
                    {selectedLog.oldValues ? JSON.stringify(selectedLog.oldValues, null, 2) : "Aucune ancienne valeur"}
                  </pre>
                </div>
                <div className="audit-diff-box new-box">
                  <h4>🟢 Nouvelles Valeurs (Après)</h4>
                  <pre className="audit-json-pre">
                    {selectedLog.newValues ? JSON.stringify(selectedLog.newValues, null, 2) : "Aucune nouvelle valeur"}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
