import React, { useState, useEffect, useRef } from "react";
import type { SupplierRecord, VatLiabilityStatus } from "@grossiste/shared";
import { TUNISIAN_GOVERNORATES } from "@grossiste/shared";
import "../styles/nouveau-client.css";

export interface SupplierAddressRecord {
  id: string;
  type: string;
  label: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone: string;
  email: string;
  isPrimary: boolean;
}

export interface SupplierContactRecord {
  id: string;
  fullName: string;
  firstName: string;
  roleLabel: string;
  phone: string;
  mobile: string;
  email: string;
  fax: string;
  notes: string;
}

export interface SupplierDiscountRule {
  id: string;
  target: string;
  scope: "Générale" | "Famille" | "Article" | "Exceptionnelle";
  type: "PERCENT" | "AMOUNT";
  value: number;
  startDate: string;
  endDate: string;
}

export interface SupplierCustomField {
  id: string;
  label: string;
  type: "TEXT" | "NUMBER" | "DATE" | "BOOLEAN";
  value: string;
}

export interface SupplierAttachedFile {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadDate: string;
  url?: string;
}

export interface NouveauFournisseurWindowProps {
  supplier?: SupplierRecord | null;
  isReadOnly?: boolean;
  isStandalone?: boolean;
  onClose: () => void;
  onSaved?: (supplier: SupplierRecord) => void;
  onOpenNew?: () => void;
  api: {
    getNextSupplierCode: () => Promise<{ code: string }>;
    createSupplier: (payload: Record<string, unknown>) => Promise<SupplierRecord>;
    updateSupplier: (id: string, payload: Record<string, unknown>) => Promise<SupplierRecord>;
  };
  mutate?: (fn: () => Promise<void>, message?: string, keys?: string[]) => Promise<void>;
}

export function NouveauFournisseurWindow({
  supplier,
  isReadOnly = false,
  isStandalone = false,
  onClose,
  onSaved,
  onOpenNew,
  api,
  mutate,
}: NouveauFournisseurWindowProps) {
  // 1. Core Supplier Identification & Main Info
  const [code, setCode] = useState(supplier?.code ?? "");
  const [companyName, setCompanyName] = useState(supplier?.companyName ?? "");
  const [familyLabel, setFamilyLabel] = useState("Fournisseur Local");
  const [categoryLabel, setCategoryLabel] = useState("Normal");
  const [zoneLabel, setZoneLabel] = useState(supplier?.region ?? "Tunis");
  const [phone, setPhone] = useState(supplier?.phone ?? "");
  const [phone2, setPhone2] = useState("");
  const [fax, setFax] = useState("");
  const [email, setEmail] = useState(supplier?.email ?? "");
  const [website, setWebsite] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [isActive, setIsActive] = useState(supplier?.isActive ?? true);
  const [isBlocked, setIsBlocked] = useState(false);

  // 2. Window Controls
  const [isMaximized, setIsMaximized] = useState(false);

  // 3. Tab Navigation
  const [activeTab, setActiveTab] = useState<"details" | "contact" | "remise" | "champs" | "fichiers" | "historique" | "commentaire">("details");

  // 4. Commercial & Financial Parameters
  const [paymentDueDays, setPaymentDueDays] = useState(30);
  const [deliveryDueDays, setDeliveryDueDays] = useState(0);
  const [extraDiscountRate, setExtraDiscountRate] = useState(0);
  const [openingBalance, setOpeningBalance] = useState(0);
  const [currentBalance, setCurrentBalance] = useState(supplier?.currentBalance ?? 0);
  const [creditLimit, setCreditLimit] = useState(0);
  const [withholdingRate, setWithholdingRate] = useState(1.5);
  const [paymentMethod, setPaymentMethod] = useState("Virement");
  const [currency, setCurrency] = useState("TND");
  const [paymentTerms, setPaymentTerms] = useState(supplier?.paymentTerms ?? "Virement 60j");

  // 5. Tax Information (TAXE)
  const [stampFiscalEnabled, setStampFiscalEnabled] = useState(true);
  const [vatLiabilityStatus, setVatLiabilityStatus] = useState<VatLiabilityStatus>("ASSUJETTI");
  const [taxRegistration, setTaxRegistration] = useState(supplier?.taxRegistration ?? "");
  const [tvaCode, setTvaCode] = useState("000");
  const [exemptionNumber, setExemptionNumber] = useState("");
  const [exemptionValidUntil, setExemptionValidUntil] = useState("");
  const [allowTemporaryGlobalPrice, setAllowTemporaryGlobalPrice] = useState(false);

  // 6. Bank Info (Coordonnées Bancaires)
  const [bankName, setBankName] = useState("BIAT");
  const [bankRib, setBankRib] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [selectedAccountingAccount, setSelectedAccountingAccount] = useState("401100");

  // 7. Multi-Address List
  const [addresses, setAddresses] = useState<SupplierAddressRecord[]>(() => {
    if (supplier?.address || supplier?.city) {
      return [
        {
          id: "addr-1",
          type: "Siège",
          label: "Siège Social & Facturation",
          addressLine1: supplier.address ?? "",
          addressLine2: "",
          city: supplier.city ?? "Tunis",
          region: supplier.region ?? "Tunis",
          postalCode: "1000",
          country: "Tunisie",
          phone: supplier.phone ?? "",
          email: supplier.email ?? "",
          isPrimary: true,
        },
      ];
    }
    return [
      {
        id: "addr-1",
        type: "Siège",
        label: "Adresse Principale / Siège",
        addressLine1: "",
        addressLine2: "",
        city: "Tunis",
        region: "Tunis",
        postalCode: "1000",
        country: "Tunisie",
        phone: "",
        email: "",
        isPrimary: true,
      },
    ];
  });

  // 8. Multiple Contacts List
  const [contacts, setContacts] = useState<SupplierContactRecord[]>(() => {
    if (supplier?.contactPerson) {
      return [
        {
          id: "cnt-1",
          fullName: supplier.contactPerson,
          firstName: "",
          roleLabel: "Commercial / Responsable Compte",
          phone: supplier.phone ?? "",
          mobile: "",
          email: supplier.email ?? "",
          fax: "",
          notes: "Contact principal",
        },
      ];
    }
    return [
      {
        id: "cnt-1",
        fullName: "",
        firstName: "",
        roleLabel: "Responsable Commercial",
        phone: "",
        mobile: "",
        email: "",
        fax: "",
        notes: "",
      },
    ];
  });

  // 9. Discount Rules (Remises Achats Fournisseur)
  const [discountRules, setDiscountRules] = useState<SupplierDiscountRule[]>([
    {
      id: "disc-1",
      target: "Remise Générale Fournisseur",
      scope: "Générale",
      type: "PERCENT",
      value: 0,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: "2026-12-31",
    },
  ]);

  // 10. Custom Fields (Champs Libres)
  const [customFields, setCustomFields] = useState<SupplierCustomField[]>([
    { id: "cf-1", label: "Régime Douanier", type: "TEXT", value: "Droit Commun" },
    { id: "cf-2", label: "Code Distributeur / Fabricant", type: "TEXT", value: "" },
    { id: "cf-3", label: "Compte Auxiliaire Fournisseur", type: "TEXT", value: "" },
    { id: "cf-4", label: "Incoterm / Conditions Transport", type: "TEXT", value: "DDP / Rendu Entrepôt" },
  ]);

  // 11. Attached Files (Pièces Jointes)
  const [attachedFiles, setAttachedFiles] = useState<SupplierAttachedFile[]>([]);

  // 12. Internal Notes & Comments
  const [comment, setComment] = useState(supplier?.notes ?? "");

  // 13. UI & Feedback States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const companyNameInputRef = useRef<HTMLInputElement>(null);

  // Auto-fetch Next Supplier Code on mount if creating a new supplier
  useEffect(() => {
    if (!supplier && !code) {
      let isMounted = true;
      api
        .getNextSupplierCode()
        .then((res) => {
          if (isMounted && res?.code) {
            setCode(res.code);
          }
        })
        .catch(() => {
          if (isMounted) setCode("40100001");
        });
      return () => {
        isMounted = false;
      };
    }
  }, [supplier, code, api]);

  // Sync state if supplier prop changes
  useEffect(() => {
    if (supplier) {
      setCode(supplier.code);
      setCompanyName(supplier.companyName);
      setPhone(supplier.phone ?? "");
      setEmail(supplier.email ?? "");
      setZoneLabel(supplier.region ?? "Tunis");
      setTaxRegistration(supplier.taxRegistration ?? "");
      setPaymentTerms(supplier.paymentTerms ?? "Virement 60j");
      setCurrentBalance(supplier.currentBalance ?? 0);
      setIsActive(supplier.isActive ?? true);
      setComment(supplier.notes ?? "");

      if (supplier.address || supplier.city) {
        setAddresses([
          {
            id: "addr-1",
            type: "Siège",
            label: "Siège Social & Facturation",
            addressLine1: supplier.address ?? "",
            addressLine2: "",
            city: supplier.city ?? "Tunis",
            region: supplier.region ?? "Tunis",
            postalCode: "1000",
            country: "Tunisie",
            phone: supplier.phone ?? "",
            email: supplier.email ?? "",
            isPrimary: true,
          },
        ]);
      }
      if (supplier.contactPerson) {
        setContacts([
          {
            id: "cnt-1",
            fullName: supplier.contactPerson,
            firstName: "",
            roleLabel: "Responsable Commercial",
            phone: supplier.phone ?? "",
            mobile: "",
            email: supplier.email ?? "",
            fax: "",
            notes: "Contact principal",
          },
        ]);
      }
    }
  }, [supplier]);

  // Keyboard Shortcuts: Ctrl+S (Enregistrer), Escape (Fermer)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!isReadOnly && !isSubmitting) {
          void handleSave(false);
        }
      } else if (event.key === "Escape") {
        event.preventDefault();
        if (showCommentModal) {
          setShowCommentModal(false);
        } else if (showHistoryModal) {
          setShowHistoryModal(false);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isReadOnly, isSubmitting, showCommentModal, showHistoryModal, code, companyName]);

  // Logo Upload Handler
  function handleLogoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  // Address Handlers
  function handleAddAddress() {
    setAddresses((prev) => [
      ...prev,
      {
        id: `addr-${Date.now()}`,
        type: "Dépôt / Usine",
        label: `Dépôt / Entrepôt ${prev.length + 1}`,
        addressLine1: "",
        addressLine2: "",
        city: "Tunis",
        region: "Grand Tunis",
        postalCode: "",
        country: "Tunisie",
        phone: "",
        email: "",
        isPrimary: false,
      },
    ]);
  }

  function handleUpdateAddress(index: number, field: keyof SupplierAddressRecord, value: unknown) {
    setAddresses((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function handleDeleteAddress(index: number) {
    if (addresses.length <= 1) return;
    setAddresses((prev) => prev.filter((_, i) => i !== index));
  }

  // Contact Handlers
  function handleAddContact() {
    setContacts((prev) => [
      ...prev,
      {
        id: `cnt-${Date.now()}`,
        fullName: "",
        firstName: "",
        roleLabel: "Commercial",
        phone: "",
        mobile: "",
        email: "",
        fax: "",
        notes: "",
      },
    ]);
  }

  function handleUpdateContact(index: number, field: keyof SupplierContactRecord, value: string) {
    setContacts((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function handleDeleteContact(index: number) {
    if (contacts.length <= 1) return;
    setContacts((prev) => prev.filter((_, i) => i !== index));
  }

  // Discount Matrix Handlers
  function handleAddDiscount() {
    setDiscountRules((prev) => [
      ...prev,
      {
        id: `disc-${Date.now()}`,
        target: "Nouvelle Famille / Article",
        scope: "Famille",
        type: "PERCENT",
        value: 5,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: "2026-12-31",
      },
    ]);
  }

  function handleDeleteDiscount(index: number) {
    setDiscountRules((prev) => prev.filter((_, i) => i !== index));
  }

  // File Attachment Handlers
  function handleAttachFile(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const newEntries: SupplierAttachedFile[] = Array.from(files).map((f) => ({
      id: `file-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: f.name,
      type: f.type || "Document Fournisseur",
      size: `${(f.size / 1024).toFixed(1)} Ko`,
      uploadDate: new Date().toLocaleDateString("fr-FR"),
    }));

    setAttachedFiles((prev) => [...prev, ...newEntries]);
  }

  // Form Save Handler
  async function handleSave(andNew: boolean = false) {
    setErrorMessage(null);
    setSuccessMessage(null);

    let finalCode = code.trim().toUpperCase();
    if (!finalCode) {
      try {
        const nextCodeRes = await api.getNextSupplierCode();
        if (nextCodeRes?.code) {
          finalCode = nextCodeRes.code;
          setCode(finalCode);
        } else {
          finalCode = "40100001";
        }
      } catch {
        finalCode = "40100001";
      }
    }

    if (!companyName.trim()) {
      setErrorMessage("La raison sociale / nom du fournisseur est obligatoire.");
      companyNameInputRef.current?.focus();
      return;
    }

    const primaryAddress = addresses.find((a) => a.isPrimary) || addresses[0];
    const primaryContact = contacts[0];

    const payload: Record<string, unknown> = {
      code: finalCode,
      companyName: companyName.trim(),
      contactPerson: primaryContact?.fullName?.trim() || null,
      phone: phone.trim() || primaryAddress?.phone?.trim() || null,
      email: email.trim() || primaryContact?.email?.trim() || null,
      address: primaryAddress?.addressLine1?.trim() || null,
      city: primaryAddress?.city?.trim() || null,
      region: zoneLabel.trim() || null,
      taxRegistration: taxRegistration.trim() || null,
      paymentTerms: paymentTerms.trim() || null,
      currentBalance: Number(currentBalance) || 0,
      notes: comment.trim() || null,
      isActive: !isBlocked && isActive,
    };

    setIsSubmitting(true);
    try {
      let saved: SupplierRecord;
      if (supplier?.id) {
        saved = await api.updateSupplier(supplier.id, payload);
      } else {
        saved = await api.createSupplier(payload);
      }

      if (mutate) {
        await mutate(async () => {}, "Fournisseur enregistré avec succès", ["suppliers", "dashboard"]);
      }

      if (onSaved) {
        onSaved(saved);
      }

      if (andNew) {
        setSuccessMessage("Fournisseur enregistré avec succès. Prêt pour un nouveau fournisseur.");
        setCode("");
        setCompanyName("");
        setPhone("");
        setPhone2("");
        setFax("");
        setEmail("");
        setWebsite("");
        setLogoUrl("");
        setIsBlocked(false);
        setOpeningBalance(0);
        setCurrentBalance(0);
        setCreditLimit(0);
        setTaxRegistration("");
        setComment("");
        setAddresses([
          {
            id: "addr-1",
            type: "Siège",
            label: "Adresse Principale / Siège",
            addressLine1: "",
            addressLine2: "",
            city: "Tunis",
            region: "Grand Tunis",
            postalCode: "1000",
            country: "Tunisie",
            phone: "",
            email: "",
            isPrimary: true,
          },
        ]);
        setContacts([
          {
            id: "cnt-1",
            fullName: "",
            firstName: "",
            roleLabel: "Responsable Commercial",
            phone: "",
            mobile: "",
            email: "",
            fax: "",
            notes: "",
          },
        ]);

        void api.getNextSupplierCode().then((res) => {
          if (res?.code) setCode(res.code);
        });

        if (onOpenNew) {
          onOpenNew();
        }
      } else {
        setTimeout(() => {
          onClose();
        }, 250);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur lors de l'enregistrement du fournisseur";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={`client-window-backdrop ${isStandalone ? "standalone-fullscreen" : ""}`}>
      <div className={`client-window-shell ${isMaximized ? "is-maximized" : ""}`}>
        {/* 1. SINGLE UNIFIED ACTION HEADER (DARK NAVY BAR) */}
        <div className="client-action-toolbar">
          <div className="client-header-title-and-actions">
            {/* Title Badge */}
            <div className="client-window-title-badge">
              <span className="title-icon" style={{ background: "#0284c7" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <rect x="1" y="3" width="15" height="13" />
                  <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                  <circle cx="5.5" cy="18.5" r="2.5" />
                  <circle cx="18.5" cy="18.5" r="2.5" />
                </svg>
              </span>
              <span className="title-text">
                {isReadOnly
                  ? `Fiche Fournisseur — ${code || companyName}`
                  : supplier?.id
                  ? `Modifier Fiche Fournisseur — ${code || companyName}`
                  : "Fournisseur — Nouvelle fiche fournisseur"}
              </span>
            </div>

            {/* Action Buttons Group */}
            <div className="client-actions-group">
              <button
                type="button"
                className="btn-toolbar-action btn-toolbar-action--save"
                disabled={isReadOnly || isSubmitting}
                onClick={() => handleSave(false)}
                title="Enregistrer les modifications (Ctrl + S)"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                  <polyline points="17 21 17 13 7 13 7 21" />
                  <polyline points="7 3 7 8 15 8" />
                </svg>
                <span>{isSubmitting ? "Enregistrement..." : "Enregistrer"}</span>
              </button>

              {!isReadOnly && (
                <button
                  type="button"
                  className="btn-toolbar-action btn-toolbar-action--save-new"
                  disabled={isSubmitting}
                  onClick={() => handleSave(true)}
                  title="Enregistrer et préparer une nouvelle fiche"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <line x1="12" y1="11" x2="12" y2="17" />
                    <line x1="9" y1="14" x2="15" y2="14" />
                  </svg>
                  <span>Enregistrer &amp; Nouveau</span>
                </button>
              )}

              <button
                type="button"
                className="btn-toolbar-action btn-toolbar-action--cancel"
                onClick={onClose}
                title="Annuler et fermer (Échap)"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                <span>{isReadOnly ? "Fermer" : "Annuler"}</span>
              </button>

              <button
                type="button"
                className="btn-toolbar-action"
                style={{ background: "#1e293b", borderColor: "#334155", color: "#cbd5e1" }}
                onClick={() => setShowHistoryModal(true)}
                title="Consulter l'historique d'activité"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>Historique</span>
              </button>
            </div>
          </div>

          {/* Right Window Controls */}
          <div className="client-window-ctrls">
            <button
              type="button"
              className="client-window-ctrl-btn"
              title="Réduire"
              onClick={onClose}
            >
              _
            </button>
            <button
              type="button"
              className="client-window-ctrl-btn"
              title={isMaximized ? "Restaurer" : "Agrandir"}
              onClick={() => setIsMaximized((prev) => !prev)}
            >
              {isMaximized ? "❐" : "□"}
            </button>
            <button
              type="button"
              className="client-window-ctrl-btn client-window-ctrl-btn--close"
              title="Fermer"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </div>

        {/* 2. NOTIFICATION BANNERS */}
        {errorMessage && (
          <div className="client-modal-alert client-modal-alert--error" style={{ margin: "8px 14px 0" }}>
            <span>⚠️ {errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="client-modal-alert client-modal-alert--success" style={{ margin: "8px 14px 0" }}>
            <span>✓ {successMessage}</span>
          </div>
        )}

        {/* Warning if Blocked */}
        {isBlocked && (
          <div
            className="client-modal-alert"
            style={{
              margin: "8px 14px 0",
              background: "#fff1f2",
              color: "#be123c",
              border: "1px solid #fecdd3",
              fontWeight: 700,
            }}
          >
            <span>⛔ FOURNISSEUR BLOQUÉ : La création de bons de commande et réceptions d'achat est suspendue pour ce fournisseur.</span>
          </div>
        )}

        {/* 3. MAIN SCROLLABLE CONTENT BODY */}
        <div className="client-window-body">
          {/* SECTION 1: INFORMATIONS FOURNISSEUR */}
          <div className="client-section-card">
            <div className="client-main-split-layout">
              {/* LEFT: MAIN FORM FIELDS */}
              <div>
                <h4 className="client-section-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <rect x="1" y="3" width="15" height="13" />
                    <polygon points="16 8 20 8 23 11 23 16 16 16 8" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                  </svg>
                  <span>INFORMATIONS FOURNISSEUR</span>
                </h4>

                <div className="client-main-fields-grid">
                  {/* Row 1: Code & Raison Sociale */}
                  <div className="client-field">
                    <label className="client-field-label">
                      Code fournisseur<span className="required-star">*</span>
                    </label>
                    <div className="client-field-input-wrap">
                      <input
                        type="text"
                        className="client-field-input has-icon is-readonly"
                        value={code || "AUTO"}
                        readOnly
                        placeholder="40100001"
                      />
                      <span className="client-input-icon" title="Code généré automatiquement">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                      </span>
                    </div>
                  </div>

                  <div className="client-field">
                    <label className="client-field-label">
                      Nom / Raison sociale<span className="required-star">*</span>
                    </label>
                    <div className="client-field-input-wrap">
                      <input
                        ref={companyNameInputRef}
                        type="text"
                        className="client-field-input"
                        style={{ fontWeight: 700 }}
                        placeholder="Ex: STE INDUSTRIELLE TUNISIENNE DE PAPETERIE"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        autoFocus
                        disabled={isReadOnly}
                      />
                    </div>
                  </div>

                  {/* Row 2: Famille & Catégorie */}
                  <div className="client-field">
                    <label className="client-field-label">Famille</label>
                    <div className="client-select-wrap">
                      <select
                        className="client-select"
                        value={familyLabel}
                        onChange={(e) => setFamilyLabel(e.target.value)}
                        disabled={isReadOnly}
                      >
                        <option value="Fournisseur Local">Fournisseur Local</option>
                        <option value="Fournisseur Import">Fournisseur Import</option>
                        <option value="Papeterie & Scolaire">Papeterie & Scolaire</option>
                        <option value="Bureautique & Informatique">Bureautique & Informatique</option>
                        <option value="Consommables & Emballages">Consommables & Emballages</option>
                        <option value="Fabricant & Industrie">Fabricant & Industrie</option>
                        <option value="Prestataire & Services">Prestataire & Services</option>
                      </select>
                      <button type="button" className="client-btn-search" title="Rechercher Famille">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="client-field">
                    <label className="client-field-label">Catégorie</label>
                    <div className="client-select-wrap">
                      <select
                        className="client-select"
                        value={categoryLabel}
                        onChange={(e) => setCategoryLabel(e.target.value)}
                        disabled={isReadOnly}
                      >
                        <option value="Normal">Normal</option>
                        <option value="Grossiste">Grossiste</option>
                        <option value="Importateur Direct">Importateur Direct</option>
                        <option value="Fabricant">Fabricant</option>
                        <option value="Distributeur Exclusif">Distributeur Exclusif</option>
                        <option value="Sous-traitant">Sous-traitant</option>
                      </select>
                      <button type="button" className="client-btn-search" title="Rechercher Catégorie">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Row 3: Téléphones & Fax */}
                  <div className="client-field">
                    <label className="client-field-label">Téléphone</label>
                    <div className="client-field-input-wrap">
                      <input
                        type="text"
                        className="client-field-input has-icon"
                        placeholder="71 000 000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        disabled={isReadOnly}
                      />
                      <span className="client-input-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                        </svg>
                      </span>
                    </div>
                  </div>

                  <div className="client-field">
                    <label className="client-field-label">Téléphone 2</label>
                    <div className="client-field-input-wrap">
                      <input
                        type="text"
                        className="client-field-input has-icon"
                        placeholder="98 000 000 (Mobile)"
                        value={phone2}
                        onChange={(e) => setPhone2(e.target.value)}
                        disabled={isReadOnly}
                      />
                      <span className="client-input-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                          <line x1="12" y1="18" x2="12.01" y2="18" />
                        </svg>
                      </span>
                    </div>
                  </div>

                  {/* Row 4: Fax & Email */}
                  <div className="client-field">
                    <label className="client-field-label">Fax</label>
                    <div className="client-field-input-wrap">
                      <input
                        type="text"
                        className="client-field-input has-icon"
                        placeholder="71 000 001"
                        value={fax}
                        onChange={(e) => setFax(e.target.value)}
                        disabled={isReadOnly}
                      />
                      <span className="client-input-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="6 9 6 2 18 2 18 9" />
                          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                          <rect x="6" y="14" width="12" height="8" />
                        </svg>
                      </span>
                    </div>
                  </div>

                  <div className="client-field">
                    <label className="client-field-label">Email</label>
                    <div className="client-field-input-wrap">
                      <input
                        type="email"
                        className="client-field-input has-icon"
                        placeholder="contact@fournisseur.tn"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isReadOnly}
                      />
                      <span className="client-input-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                          <polyline points="22,6 12,13 2,6" />
                        </svg>
                      </span>
                    </div>
                  </div>

                  {/* Row 5: Site Web & Zone */}
                  <div className="client-field">
                    <label className="client-field-label">Site Web</label>
                    <div className="client-field-input-wrap">
                      <input
                        type="text"
                        className="client-field-input has-icon"
                        placeholder="www.fournisseur.tn"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        disabled={isReadOnly}
                      />
                      <span className="client-input-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="2" y1="12" x2="22" y2="12" />
                          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                        </svg>
                      </span>
                    </div>
                  </div>

                  <div className="client-field">
                    <label className="client-field-label">Gouvernorat</label>
                    <div className="client-select-wrap">
                      <select
                        className="client-select"
                        value={zoneLabel}
                        onChange={(e) => setZoneLabel(e.target.value)}
                        disabled={isReadOnly}
                      >
                        {TUNISIAN_GOVERNORATES.map((gov) => (
                          <option key={gov} value={gov}>
                            {gov}
                          </option>
                        ))}
                      </select>
                      <button type="button" className="client-btn-search" title="Rechercher Gouvernorat">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: LOGO & COMMERCIAL CONTEXT CARD */}
              <div>
                <h4 className="client-section-title">
                  <span>LOGO &amp; STATUT</span>
                </h4>

                <div className="client-logo-card">
                  <div className="client-logo-preview-box">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo fournisseur" />
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                        <strong>Logo Fournisseur</strong>
                        <span>Formats : JPG, PNG (Max 2 Mo)</span>
                      </>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: "none" }}
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handleLogoUpload}
                    disabled={isReadOnly}
                  />

                  <div className="client-logo-footer">
                    <label className="client-checkbox-blocked" style={{ color: isBlocked ? "#dc2626" : "inherit" }}>
                      <input
                        type="checkbox"
                        checked={isBlocked}
                        onChange={(e) => setIsBlocked(e.target.checked)}
                        disabled={isReadOnly}
                      />
                      <span>Bloqué</span>
                    </label>

                    <div className="client-logo-btn-group">
                      <button
                        type="button"
                        className="client-logo-btn client-logo-btn--add"
                        title="Ajouter image logo"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isReadOnly}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                      </button>

                      {logoUrl && (
                        <button
                          type="button"
                          className="client-logo-btn client-logo-btn--delete"
                          title="Supprimer logo"
                          onClick={() => setLogoUrl("")}
                          disabled={isReadOnly}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Immediate Commercial Context Summary */}
                  <div
                    style={{
                      marginTop: "8px",
                      paddingTop: "6px",
                      borderTop: "1px solid #f1f5f9",
                      display: "flex",
                      flexDirection: "column",
                      gap: "3px",
                      fontSize: "11px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Solde Dû :</span>
                      <strong style={{ color: currentBalance > 0 ? "#dc2626" : "#16a34a" }}>
                        {Number(currentBalance).toLocaleString("fr-TN", { minimumFractionDigits: 3 })} DT
                      </strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Encours Max :</span>
                      <strong>{Number(creditLimit).toLocaleString("fr-TN", { minimumFractionDigits: 3 })} DT</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. TABS STRIP & TAB CONTENT PANELS */}
          <div>
            {/* TABS NAVIGATION BAR */}
            <div className="client-tabs-strip">
              <button
                type="button"
                className={`client-tab-item ${activeTab === "details" ? "is-active" : ""}`}
                onClick={() => setActiveTab("details")}
              >
                Détails &amp; Adresses
              </button>
              <button
                type="button"
                className={`client-tab-item ${activeTab === "contact" ? "is-active" : ""}`}
                onClick={() => setActiveTab("contact")}
              >
                Contact ({contacts.filter((c) => c.fullName).length})
              </button>
              <button
                type="button"
                className={`client-tab-item ${activeTab === "remise" ? "is-active" : ""}`}
                onClick={() => setActiveTab("remise")}
              >
                Remise ({discountRules.length})
              </button>
              <button
                type="button"
                className={`client-tab-item ${activeTab === "champs" ? "is-active" : ""}`}
                onClick={() => setActiveTab("champs")}
              >
                Champs Libres
              </button>
              <button
                type="button"
                className={`client-tab-item ${activeTab === "fichiers" ? "is-active" : ""}`}
                onClick={() => setActiveTab("fichiers")}
              >
                Fichiers ({attachedFiles.length})
              </button>
              <button
                type="button"
                className={`client-tab-item ${activeTab === "historique" ? "is-active" : ""}`}
                onClick={() => setActiveTab("historique")}
              >
                Historique
              </button>
              <button
                type="button"
                className={`client-tab-item ${activeTab === "commentaire" ? "is-active" : ""}`}
                onClick={() => setActiveTab("commentaire")}
              >
                Commentaire {comment ? "(1)" : ""}
              </button>
            </div>

            {/* TAB CONTENT PANE */}
            <div className="client-tab-pane">
              {/* TAB 1: DÉTAILS & ADRESSES */}
              {activeTab === "details" && (
                <div className="client-details-grid">
                  {/* LEFT COLUMN: PARAMÈTRES COMMERCIAUX */}
                  <div className="client-details-column">
                    <div className="client-subgroup">
                      <h5 className="client-subgroup-title">PARAMÈTRES COMMERCIAUX</h5>
                      <div className="client-details-fields-stack">
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "96px", minWidth: "96px" }}>Échéance Règl.</label>
                            <div className="client-unit-input-wrap">
                              <input
                                type="number"
                                min="0"
                                className="client-field-input"
                                value={paymentDueDays}
                                onChange={(e) => setPaymentDueDays(Number(e.target.value) || 0)}
                                disabled={isReadOnly}
                              />
                              <span className="client-unit-badge">Jours</span>
                            </div>
                          </div>

                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "96px", minWidth: "96px" }}>Échéance Livr.</label>
                            <div className="client-unit-input-wrap">
                              <input
                                type="number"
                                min="0"
                                className="client-field-input"
                                value={deliveryDueDays}
                                onChange={(e) => setDeliveryDueDays(Number(e.target.value) || 0)}
                                disabled={isReadOnly}
                              />
                              <span className="client-unit-badge">Jours</span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "96px", minWidth: "96px" }}>Remise Fourn.</label>
                            <div className="client-unit-input-wrap">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                className="client-field-input"
                                value={extraDiscountRate}
                                onChange={(e) => setExtraDiscountRate(parseFloat(e.target.value) || 0)}
                                disabled={isReadOnly}
                              />
                              <span className="client-unit-badge">%</span>
                            </div>
                          </div>

                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "96px", minWidth: "96px" }}>Retenue Source</label>
                            <div className="client-unit-input-wrap">
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                className="client-field-input"
                                value={withholdingRate}
                                onChange={(e) => setWithholdingRate(parseFloat(e.target.value) || 0)}
                                disabled={isReadOnly}
                              />
                              <span className="client-unit-badge">%</span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "96px", minWidth: "96px" }}>Solde Initial</label>
                            <div className="client-unit-input-wrap">
                              <input
                                type="number"
                                step="0.001"
                                className="client-field-input"
                                value={openingBalance}
                                onChange={(e) => setOpeningBalance(parseFloat(e.target.value) || 0)}
                                disabled={isReadOnly}
                              />
                              <span className="client-unit-badge">DT</span>
                            </div>
                          </div>

                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "96px", minWidth: "96px" }}>Encours Max</label>
                            <div className="client-unit-input-wrap">
                              <input
                                type="number"
                                step="0.001"
                                min="0"
                                className="client-field-input"
                                value={creditLimit}
                                onChange={(e) => setCreditLimit(parseFloat(e.target.value) || 0)}
                                disabled={isReadOnly}
                              />
                              <span className="client-unit-badge">DT</span>
                            </div>
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label" style={{ width: "96px", minWidth: "96px" }}>Mode Règl.</label>
                          <div className="client-select-wrap">
                            <select
                              className="client-select"
                              value={paymentMethod}
                              onChange={(e) => setPaymentMethod(e.target.value)}
                              disabled={isReadOnly}
                            >
                              <option value="Virement">Virement Bancaire</option>
                              <option value="Chèque">Chèque</option>
                              <option value="Espèces">Espèces</option>
                              <option value="Traite">Traite / Effet</option>
                              <option value="Billet à ordre">Billet à ordre</option>
                              <option value="Prélèvement">Prélèvement</option>
                            </select>
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label" style={{ width: "96px", minWidth: "96px" }}>Conditions</label>
                          <div className="client-field-input-wrap">
                            <input
                              type="text"
                              className="client-field-input"
                              placeholder="Ex: 60 jours fin de mois"
                              value={paymentTerms}
                              onChange={(e) => setPaymentTerms(e.target.value)}
                              disabled={isReadOnly}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT COLUMN: ADRESSES, COORDONNÉES BANCAIRES, COMPTE & TAXE */}
                  <div className="client-details-column">
                    {/* ADRESSES MULTIPLES */}
                    <div className="client-subgroup">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e2e8f0", paddingBottom: "3px" }}>
                        <h5 className="client-subgroup-title" style={{ border: "none", margin: 0 }}>
                          ADRESSES FOURNISSEUR
                        </h5>
                        {!isReadOnly && (
                          <button
                            type="button"
                            className="client-side-action-btn client-side-action-btn--add"
                            title="Ajouter une adresse"
                            onClick={handleAddAddress}
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <line x1="12" y1="5" x2="12" y2="19" />
                              <line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                          </button>
                        )}
                      </div>

                      <div className="client-address-table-container" style={{ marginTop: "4px" }}>
                        <div className="client-address-table-wrap">
                          <table className="client-erp-table">
                            <thead>
                              <tr>
                                <th>Type</th>
                                <th>Adresse</th>
                                <th>Ville</th>
                                <th>Gouvernorat</th>
                                <th>CP</th>
                                <th style={{ textAlign: "center" }}>Principal</th>
                                <th></th>
                              </tr>
                            </thead>
                            <tbody>
                              {addresses.map((addr, idx) => (
                                <tr key={addr.id || idx}>
                                  <td style={{ width: "95px" }}>
                                    <select
                                      className="client-select"
                                      style={{ height: "28px", fontSize: "12px", padding: "0 4px" }}
                                      value={addr.type}
                                      onChange={(e) => handleUpdateAddress(idx, "type", e.target.value)}
                                      disabled={isReadOnly}
                                    >
                                      <option value="Siège">Siège</option>
                                      <option value="Facturation">Facturation</option>
                                      <option value="Livraison">Livraison</option>
                                      <option value="Dépôt / Usine">Dépôt / Usine</option>
                                    </select>
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      className="client-field-input"
                                      style={{ height: "28px", fontSize: "12px" }}
                                      placeholder="Rue, Zone industrielle..."
                                      value={addr.addressLine1}
                                      onChange={(e) => handleUpdateAddress(idx, "addressLine1", e.target.value)}
                                      disabled={isReadOnly}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      className="client-field-input"
                                      style={{ height: "28px", fontSize: "12px" }}
                                      placeholder="Ville..."
                                      value={addr.city}
                                      onChange={(e) => handleUpdateAddress(idx, "city", e.target.value)}
                                      disabled={isReadOnly}
                                    />
                                  </td>
                                  <td>
                                    <select
                                      className="client-select"
                                      style={{ height: "28px", fontSize: "12px", padding: "0 4px" }}
                                      value={addr.region}
                                      onChange={(e) => handleUpdateAddress(idx, "region", e.target.value)}
                                      disabled={isReadOnly}
                                    >
                                      {TUNISIAN_GOVERNORATES.map((gov) => (
                                        <option key={gov} value={gov}>
                                          {gov}
                                        </option>
                                      ))}
                                    </select>
                                  </td>
                                  <td style={{ width: "55px" }}>
                                    <input
                                      type="text"
                                      className="client-field-input"
                                      style={{ height: "28px", fontSize: "12px", width: "55px" }}
                                      placeholder="1000"
                                      value={addr.postalCode}
                                      onChange={(e) => handleUpdateAddress(idx, "postalCode", e.target.value)}
                                      disabled={isReadOnly}
                                    />
                                  </td>
                                  <td style={{ textAlign: "center", width: "40px" }}>
                                    <input
                                      type="checkbox"
                                      checked={addr.isPrimary}
                                      onChange={(e) => {
                                        setAddresses((prev) =>
                                          prev.map((a, i) => ({ ...a, isPrimary: i === idx ? e.target.checked : false }))
                                        );
                                      }}
                                      disabled={isReadOnly}
                                    />
                                  </td>
                                  <td style={{ width: "24px" }}>
                                    {addresses.length > 1 && !isReadOnly && (
                                      <button
                                        type="button"
                                        className="client-side-action-btn client-side-action-btn--delete"
                                        title="Supprimer"
                                        onClick={() => handleDeleteAddress(idx)}
                                      >
                                        ✕
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* COORDONNÉES BANCAIRES & COMPTE COMPTABLE */}
                    <div className="client-subgroup" style={{ marginTop: "4px" }}>
                      <h5 className="client-subgroup-title">COORDONNÉES BANCAIRES &amp; COMPTE AUXILIAIRE</h5>
                      <div className="client-details-fields-stack">
                        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1.4fr", gap: "10px" }}>
                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "60px", minWidth: "60px" }}>Banque</label>
                            <div className="client-select-wrap">
                              <select
                                className="client-select"
                                value={bankName}
                                onChange={(e) => setBankName(e.target.value)}
                                disabled={isReadOnly}
                              >
                                <option value="BIAT">BIAT</option>
                                <option value="Attijari Bank">Attijari Bank</option>
                                <option value="BNA">BNA (Banque Nationale Agricole)</option>
                                <option value="STB">STB Bank</option>
                                <option value="BH Bank">BH Bank (Banque de l'Habitat)</option>
                                <option value="Amen Bank">Amen Bank</option>
                                <option value="UIB">UIB (Union Internationale de Banques)</option>
                                <option value="UBCI">UBCI</option>
                                <option value="ATB">ATB (Arab Tunisian Bank)</option>
                                <option value="BT">BT (Banque de Tunisie)</option>
                                <option value="Zitouna Bank">Banque Zitouna</option>
                                <option value="Poste Tunisienne">Poste Tunisienne (CCP)</option>
                              </select>
                            </div>
                          </div>

                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "45px", minWidth: "45px" }}>RIB</label>
                            <div className="client-field-input-wrap">
                              <input
                                type="text"
                                className="client-field-input"
                                placeholder="08 000 0000000000000 00"
                                value={bankRib}
                                onChange={(e) => setBankRib(e.target.value.replace(/\s+/g, ""))}
                                disabled={isReadOnly}
                              />
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1.4fr", gap: "10px" }}>
                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "60px", minWidth: "60px" }}>Titulaire</label>
                            <div className="client-field-input-wrap">
                              <input
                                type="text"
                                className="client-field-input"
                                placeholder="Nom du titulaire..."
                                value={bankAccountHolder || companyName}
                                onChange={(e) => setBankAccountHolder(e.target.value)}
                                disabled={isReadOnly}
                              />
                            </div>
                          </div>

                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "50px", minWidth: "50px" }}>Compte</label>
                            <div className="client-select-wrap">
                              <select
                                className="client-select"
                                value={selectedAccountingAccount}
                                onChange={(e) => setSelectedAccountingAccount(e.target.value)}
                                disabled={isReadOnly}
                              >
                                <option value="401100">401100 — Exploitation</option>
                                <option value="401200">401200 — Import</option>
                                <option value="401300">401300 — Services</option>
                                <option value="404000">404000 — Immob.</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* SECTION: TAXE (FISCALITÉ TUNISIENNE) */}
                    <div className="client-subgroup" style={{ marginTop: "4px" }}>
                      <h5 className="client-subgroup-title">TAXE &amp; FISCALITÉ</h5>
                      <div className="client-details-fields-stack">
                        <div className="client-tax-row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
                          <label className="client-checkbox-label" style={{ whiteSpace: "nowrap" }}>
                            <input
                              type="checkbox"
                              checked={stampFiscalEnabled}
                              onChange={(e) => setStampFiscalEnabled(e.target.checked)}
                              disabled={isReadOnly}
                            />
                            <span>Timbre fiscal</span>
                          </label>

                          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                            <label className="client-radio-label">
                              <input
                                type="radio"
                                name="supplierVatStatus"
                                checked={vatLiabilityStatus === "ASSUJETTI"}
                                onChange={() => setVatLiabilityStatus("ASSUJETTI")}
                                disabled={isReadOnly}
                              />
                              <span>Assujetti</span>
                            </label>

                            <label className="client-radio-label">
                              <input
                                type="radio"
                                name="supplierVatStatus"
                                checked={vatLiabilityStatus === "NON_ASSUJETTI"}
                                onChange={() => setVatLiabilityStatus("NON_ASSUJETTI")}
                                disabled={isReadOnly}
                              />
                              <span>Non assujetti</span>
                            </label>

                            <label className="client-radio-label">
                              <input
                                type="radio"
                                name="supplierVatStatus"
                                checked={vatLiabilityStatus === "EXONERE"}
                                onChange={() => setVatLiabilityStatus("EXONERE")}
                                disabled={isReadOnly}
                              />
                              <span>Exonéré</span>
                            </label>
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "10px" }}>
                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "90px", minWidth: "90px" }}>Matricule Fisc.</label>
                            <div className="client-field-input-wrap">
                              <input
                                type="text"
                                className="client-field-input"
                                placeholder="1234567/A/M/000"
                                value={taxRegistration}
                                onChange={(e) => setTaxRegistration(e.target.value.toUpperCase())}
                                disabled={isReadOnly}
                              />
                            </div>
                          </div>

                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "65px", minWidth: "65px" }}>Code TVA</label>
                            <div className="client-field-input-wrap">
                              <input
                                type="text"
                                className="client-field-input"
                                placeholder="000"
                                value={tvaCode}
                                onChange={(e) => setTvaCode(e.target.value.toUpperCase())}
                                disabled={isReadOnly}
                              />
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "10px" }}>
                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "90px", minWidth: "90px" }}>Exonération</label>
                            <div className="client-field-input-wrap">
                              <input
                                type="text"
                                className="client-field-input"
                                placeholder="N° Certificat..."
                                value={exemptionNumber}
                                onChange={(e) => setExemptionNumber(e.target.value)}
                                disabled={isReadOnly}
                              />
                            </div>
                          </div>

                          <div className="client-field">
                            <label className="client-field-label" style={{ width: "65px", minWidth: "65px" }}>Validité</label>
                            <div className="client-field-input-wrap">
                              <input
                                type="date"
                                className="client-field-input"
                                value={exemptionValidUntil}
                                onChange={(e) => setExemptionValidUntil(e.target.value)}
                                disabled={isReadOnly}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="client-tax-row">
                          <label className="client-checkbox-label">
                            <input
                              type="checkbox"
                              checked={allowTemporaryGlobalPrice}
                              onChange={(e) => setAllowTemporaryGlobalPrice(e.target.checked)}
                              disabled={isReadOnly}
                            />
                            <span>Passage Global</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CONTACTS */}
              {activeTab === "contact" && (
                <div className="client-subgroup">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <h5 className="client-subgroup-title" style={{ margin: 0, border: "none" }}>
                      INTERLOCUTEURS ET CONTACTS CHEZ LE FOURNISSEUR
                    </h5>
                    {!isReadOnly && (
                      <button
                        type="button"
                        className="btn-toolbar-action btn-toolbar-action--save"
                        style={{ height: "26px", fontSize: "11px" }}
                        onClick={handleAddContact}
                      >
                        + Ajouter un contact
                      </button>
                    )}
                  </div>

                  <table className="client-erp-table">
                    <thead>
                      <tr>
                        <th style={{ width: "35px" }}>#</th>
                        <th>Nom &amp; Prénom <span className="req">*</span></th>
                        <th>Fonction</th>
                        <th>Téléphone</th>
                        <th>Mobile</th>
                        <th>Email</th>
                        <th>Fax</th>
                        <th>Observations</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {contacts.map((cnt, idx) => (
                        <tr key={cnt.id || idx}>
                          <td style={{ textAlign: "center", color: "#64748b" }}>{idx + 1}</td>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="Nom de l'interlocuteur..."
                              value={cnt.fullName}
                              onChange={(e) => handleUpdateContact(idx, "fullName", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="Commercial, Comptabilité..."
                              value={cnt.roleLabel}
                              onChange={(e) => handleUpdateContact(idx, "roleLabel", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="71 000 000"
                              value={cnt.phone}
                              onChange={(e) => handleUpdateContact(idx, "phone", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="98 000 000"
                              value={cnt.mobile}
                              onChange={(e) => handleUpdateContact(idx, "mobile", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="email"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="contact@fournisseur.tn"
                              value={cnt.email}
                              onChange={(e) => handleUpdateContact(idx, "email", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="71 000 001"
                              value={cnt.fax}
                              onChange={(e) => handleUpdateContact(idx, "fax", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="Horaires, remarques..."
                              value={cnt.notes}
                              onChange={(e) => handleUpdateContact(idx, "notes", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            {contacts.length > 1 && !isReadOnly && (
                              <button
                                type="button"
                                className="client-side-action-btn client-side-action-btn--delete"
                                title="Supprimer"
                                onClick={() => handleDeleteContact(idx)}
                              >
                                ✕
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 3: REMISE */}
              {activeTab === "remise" && (
                <div className="client-subgroup">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <h5 className="client-subgroup-title" style={{ margin: 0, border: "none" }}>
                      GRILLE DE REMISES ACHATS FOURNISSEUR (CONDITIONS TARIFAIRES)
                    </h5>
                    {!isReadOnly && (
                      <button
                        type="button"
                        className="btn-toolbar-action btn-toolbar-action--save"
                        style={{ height: "26px", fontSize: "11px" }}
                        onClick={handleAddDiscount}
                      >
                        + Ajouter une règle de remise
                      </button>
                    )}
                  </div>

                  <table className="client-erp-table">
                    <thead>
                      <tr>
                        <th>Cible / Famille / Article</th>
                        <th style={{ width: "130px" }}>Portée</th>
                        <th style={{ width: "120px" }}>Type</th>
                        <th style={{ width: "110px" }}>Valeur</th>
                        <th style={{ width: "140px" }}>Date Début</th>
                        <th style={{ width: "140px" }}>Date Fin</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {discountRules.map((disc, idx) => (
                        <tr key={disc.id || idx}>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              value={disc.target}
                              onChange={(e) => {
                                const next = [...discountRules];
                                next[idx].target = e.target.value;
                                setDiscountRules(next);
                              }}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <select
                              className="client-select"
                              style={{ height: "26px" }}
                              value={disc.scope}
                              onChange={(e) => {
                                const next = [...discountRules];
                                next[idx].scope = e.target.value as SupplierDiscountRule["scope"];
                                setDiscountRules(next);
                              }}
                              disabled={isReadOnly}
                            >
                              <option value="Générale">Générale</option>
                              <option value="Famille">Par Famille</option>
                              <option value="Article">Par Article</option>
                              <option value="Exceptionnelle">Exceptionnelle</option>
                            </select>
                          </td>
                          <td>
                            <select
                              className="client-select"
                              style={{ height: "26px" }}
                              value={disc.type}
                              onChange={(e) => {
                                const next = [...discountRules];
                                next[idx].type = e.target.value as "PERCENT" | "AMOUNT";
                                setDiscountRules(next);
                              }}
                              disabled={isReadOnly}
                            >
                              <option value="PERCENT">% Pourcentage</option>
                              <option value="AMOUNT">DT Montant fixe</option>
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.01"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              value={disc.value}
                              onChange={(e) => {
                                const next = [...discountRules];
                                next[idx].value = Number(e.target.value) || 0;
                                setDiscountRules(next);
                              }}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="date"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              value={disc.startDate}
                              onChange={(e) => {
                                const next = [...discountRules];
                                next[idx].startDate = e.target.value;
                                setDiscountRules(next);
                              }}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="date"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              value={disc.endDate}
                              onChange={(e) => {
                                const next = [...discountRules];
                                next[idx].endDate = e.target.value;
                                setDiscountRules(next);
                              }}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            {!isReadOnly && (
                              <button
                                type="button"
                                className="client-side-action-btn client-side-action-btn--delete"
                                title="Supprimer"
                                onClick={() => handleDeleteDiscount(idx)}
                              >
                                ✕
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 4: CHAMPS LIBRES */}
              {activeTab === "champs" && (
                <div className="client-subgroup">
                  <h5 className="client-subgroup-title">CHAMPS LIBRES &amp; ATTRIBUTS PERSONNALISÉS</h5>
                  <div className="client-details-fields-stack" style={{ maxWidth: "620px", marginTop: "8px" }}>
                    {customFields.map((cf, idx) => (
                      <div className="client-field" key={cf.id || idx}>
                        <label className="client-field-label" style={{ width: "190px", minWidth: "190px" }}>
                          {cf.label}
                        </label>
                        <div className="client-field-input-wrap">
                          <input
                            type="text"
                            className="client-field-input"
                            value={cf.value}
                            onChange={(e) => {
                              const next = [...customFields];
                              next[idx].value = e.target.value;
                              setCustomFields(next);
                            }}
                            disabled={isReadOnly}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: FICHIERS */}
              {activeTab === "fichiers" && (
                <div className="client-subgroup">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <h5 className="client-subgroup-title" style={{ margin: 0, border: "none" }}>
                      PIÈCES JOINTES &amp; DOCUMENTS ADMINISTRATIFS (RNE, MF, CONTRATS, RIB...)
                    </h5>
                    {!isReadOnly && (
                      <>
                        <input
                          type="file"
                          ref={attachmentInputRef}
                          style={{ display: "none" }}
                          multiple
                          onChange={handleAttachFile}
                        />
                        <button
                          type="button"
                          className="btn-toolbar-action btn-toolbar-action--save"
                          style={{ height: "26px", fontSize: "11px" }}
                          onClick={() => attachmentInputRef.current?.click()}
                        >
                          + Joindre un fichier
                        </button>
                      </>
                    )}
                  </div>

                  <table className="client-erp-table">
                    <thead>
                      <tr>
                        <th>Nom du fichier</th>
                        <th>Type de document</th>
                        <th>Taille</th>
                        <th>Date d'ajout</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attachedFiles.length === 0 ? (
                        <tr>
                          <td colSpan={5}>
                            <div className="client-table-empty">
                              <span>Aucun document attaché. Cliquez sur &quot;+ Joindre un fichier&quot; pour ajouter un contrat, une copie de patente ou un RIB.</span>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        attachedFiles.map((file, idx) => (
                          <tr key={file.id || idx}>
                            <td>
                              <strong>📄 {file.name}</strong>
                            </td>
                            <td>{file.type}</td>
                            <td>{file.size}</td>
                            <td>{file.uploadDate}</td>
                            <td>
                              <button
                                type="button"
                                className="client-side-action-btn client-side-action-btn--delete"
                                title="Supprimer le fichier"
                                onClick={() => setAttachedFiles((prev) => prev.filter((_, i) => i !== idx))}
                                disabled={isReadOnly}
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 6: HISTORIQUE */}
              {activeTab === "historique" && (
                <div className="client-subgroup">
                  <h5 className="client-subgroup-title">JOURNAL D'ACTIVITÉ &amp; HISTORIQUE DU FOURNISSEUR</h5>
                  <table className="client-erp-table" style={{ marginTop: "6px" }}>
                    <thead>
                      <tr>
                        <th style={{ width: "140px" }}>Date &amp; Heure</th>
                        <th style={{ width: "120px" }}>Utilisateur</th>
                        <th style={{ width: "160px" }}>Action</th>
                        <th style={{ width: "160px" }}>Document Associé</th>
                        <th>Détail / Motif</th>
                      </tr>
                    </thead>
                    <tbody>
                      {supplier ? (
                        <>
                          <tr>
                            <td>{new Date(supplier.createdAt).toLocaleString("fr-FR")}</td>
                            <td>Administrateur</td>
                            <td><span className="status-chip validated" style={{ padding: "2px 6px", fontSize: "10px" }}>Création</span></td>
                            <td>Fiche Fournisseur</td>
                            <td>Création initiale de la fiche fournisseur ({supplier.code})</td>
                          </tr>
                          {Number(supplier.currentBalance) > 0 && (
                            <tr>
                              <td>{new Date().toLocaleDateString("fr-FR")}</td>
                              <td>Système</td>
                              <td><span className="status-chip pending" style={{ padding: "2px 6px", fontSize: "10px" }}>Solde Dû</span></td>
                              <td>Grand Livre</td>
                              <td>Solde en cours : {Number(supplier.currentBalance).toFixed(3)} DT</td>
                            </tr>
                          )}
                        </>
                      ) : (
                        <tr>
                          <td colSpan={5}>
                            <div className="client-table-empty">
                              <span>L'historique des modifications, réceptions et règlements pour ce fournisseur s'enregistrera automatiquement ici.</span>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TAB 7: COMMENTAIRE */}
              {activeTab === "commentaire" && (
                <div className="client-subgroup">
                  <h5 className="client-subgroup-title">NOTES &amp; OBSERVATIONS INTERNES</h5>
                  <div style={{ marginTop: "8px" }}>
                    <textarea
                      rows={6}
                      className="client-field-input"
                      style={{ width: "100%", height: "130px", padding: "8px", resize: "vertical", boxSizing: "border-box" }}
                      placeholder="Saisissez ici des notes internes sur ce fournisseur (qualité de livraison, remises de fin d'année, interlocuteurs privilégiés, accords particuliers)..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      disabled={isReadOnly}
                    />
                    <p style={{ margin: "6px 0 0", fontSize: "11px", color: "#64748b" }}>
                      * Ces informations sont strictement internes et n'apparaissent pas sur les documents imprimés.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5. FOOTER STATUS BAR */}
        <div className="client-window-footer">
          <div className="client-footer-links">
            <button
              type="button"
              className="client-footer-link-btn"
              onClick={() => setShowHistoryModal(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>Historique</span>
            </button>

            <button
              type="button"
              className="client-footer-link-btn"
              onClick={() => setShowCommentModal(true)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Commentaire {comment ? "(1)" : ""}</span>
            </button>
          </div>

          <div style={{ color: "#64748b", fontSize: "11.5px" }}>
            {supplier?.createdAt ? `Créé le ${new Date(supplier.createdAt).toLocaleDateString("fr-FR")}` : "Nouveau fournisseur non enregistré"}
          </div>
        </div>

        {/* COMMENTAIRE MODAL POPUP */}
        {showCommentModal && (
          <div className="client-window-backdrop" style={{ zIndex: 10050 }}>
            <div className="client-section-card" style={{ width: "500px", maxWidth: "90vw" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h4 className="client-section-title" style={{ margin: 0 }}>
                  Commentaire interne fournisseur
                </h4>
                <button
                  type="button"
                  className="client-window-ctrl-btn"
                  onClick={() => setShowCommentModal(false)}
                >
                  ✕
                </button>
              </div>
              <textarea
                className="client-field-input"
                style={{ width: "100%", height: "120px", padding: "8px", resize: "vertical", boxSizing: "border-box" }}
                placeholder="Saisissez des remarques internes ou conditions particulières pour ce fournisseur..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                disabled={isReadOnly}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                <button
                  type="button"
                  className="btn-toolbar-action btn-toolbar-action--save"
                  onClick={() => setShowCommentModal(false)}
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HISTORIQUE MODAL POPUP */}
        {showHistoryModal && (
          <div className="client-window-backdrop" style={{ zIndex: 10050 }}>
            <div className="client-section-card" style={{ width: "540px", maxWidth: "90vw" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h4 className="client-section-title" style={{ margin: 0 }}>
                  Historique du compte fournisseur
                </h4>
                <button
                  type="button"
                  className="client-window-ctrl-btn"
                  onClick={() => setShowHistoryModal(false)}
                >
                  ✕
                </button>
              </div>
              <div style={{ fontSize: "12px", color: "#334155", display: "flex", flexDirection: "column", gap: "8px" }}>
                <div>
                  <strong>Code :</strong> {code || "En cours de génération"}
                </div>
                <div>
                  <strong>Raison Sociale :</strong> {companyName || "—"}
                </div>
                <div>
                  <strong>Solde Actuel Dû :</strong> {Number(supplier?.currentBalance ?? 0).toFixed(3)} DT
                </div>
                <div>
                  <strong>Plafond d'Engagement :</strong> {Number(creditLimit || 0).toFixed(3)} DT
                </div>
                <div>
                  <strong>Conditions de Règlement :</strong> {paymentTerms || "Virement 60j"}
                </div>
                <div>
                  <strong>Date d'enregistrement :</strong>{" "}
                  {supplier?.createdAt ? new Date(supplier.createdAt).toLocaleString("fr-FR") : "Non enregistré"}
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
                <button
                  type="button"
                  className="btn-toolbar-action btn-toolbar-action--save"
                  onClick={() => setShowHistoryModal(false)}
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
