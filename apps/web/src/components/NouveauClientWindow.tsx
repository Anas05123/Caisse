import React, { useState, useEffect, useRef } from "react";
import type { ClientRecord, ClientAddressRecord, ClientContactRecord, VatLiabilityStatus } from "@grossiste/shared";
import "../styles/nouveau-client.css";

export interface NouveauClientWindowProps {
  client?: ClientRecord | null;
  isReadOnly?: boolean;
  isStandalone?: boolean;
  onClose: () => void;
  onSaved?: (client: ClientRecord) => void;
  onOpenNew?: () => void;
  api: {
    getNextClientCode: () => Promise<{ code: string }>;
    createClient: (payload: Record<string, unknown>) => Promise<ClientRecord>;
    updateClient: (id: string, payload: Record<string, unknown>) => Promise<ClientRecord>;
  };
  mutate?: (fn: () => Promise<void>, message?: string, keys?: string[]) => Promise<void>;
}

export interface ClientDiscountRule {
  id: string;
  target: string;
  type: "PERCENT" | "AMOUNT";
  value: number;
  startDate: string;
  endDate: string;
}

export interface ClientCustomField {
  id: string;
  label: string;
  type: "TEXT" | "NUMBER" | "DATE" | "BOOLEAN";
  value: string;
}

export interface ClientAttachedFile {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadDate: string;
  url?: string;
}

export function NouveauClientWindow({
  client,
  isReadOnly = false,
  isStandalone = false,
  onClose,
  onSaved,
  onOpenNew,
  api,
  mutate,
}: NouveauClientWindowProps) {
  // 1. Core Client Identification & Main Info
  const [code, setCode] = useState(client?.code ?? "");
  const [companyName, setCompanyName] = useState(client?.companyName ?? "");
  const [familyLabel, setFamilyLabel] = useState(client?.familyLabel ?? "Grossiste");
  const [zoneLabel, setZoneLabel] = useState(client?.zoneLabel ?? "Grand Tunis");
  const [priceCategoryLabel, setPriceCategoryLabel] = useState(client?.priceCategoryLabel ?? "Normal");
  const [phone, setPhone] = useState(client?.phone ?? "");
  const [fax, setFax] = useState(client?.fax ?? "");
  const [email, setEmail] = useState(client?.email ?? "");
  const [website, setWebsite] = useState(client?.website ?? "");
  const [logoUrl, setLogoUrl] = useState(client?.logoUrl ?? "");
  const [isBlocked, setIsBlocked] = useState(client?.isBlocked ?? false);
  const [isActive, setIsActive] = useState(client?.isActive ?? true);

  // 2. Tab Navigation
  const [activeTab, setActiveTab] = useState<"details" | "contact" | "remise" | "champs" | "fichiers">("details");

  // 3. Situation Financière (Détails Tab - Left)
  const [paymentDueDays, setPaymentDueDays] = useState(client?.paymentDueDays ?? 0);
  const [deliveryDueDays, setDeliveryDueDays] = useState(client?.deliveryDueDays ?? 0);
  const [extraDiscountRate, setExtraDiscountRate] = useState(client?.extraDiscountRate ?? 0);
  const [openingBalance, setOpeningBalance] = useState(client?.openingBalance ?? 0);
  const [creditLimit, setCreditLimit] = useState(client?.creditLimit ?? 0);
  const [withholdingRate, setWithholdingRate] = useState(client?.withholdingRate ?? 0);

  // 4. Taxe (Détails Tab - Left)
  const [stampFiscalEnabled, setStampFiscalEnabled] = useState(client?.stampFiscalEnabled ?? true);
  const [vatExempt, setVatExempt] = useState(client?.vatExempt ?? false);
  const [vatLiabilityStatus, setVatLiabilityStatus] = useState<VatLiabilityStatus>(client?.vatLiabilityStatus ?? "ASSUJETTI");
  const [taxRegistration, setTaxRegistration] = useState(client?.taxRegistration ?? "");
  const [exemptionNumber, setExemptionNumber] = useState(client?.exemptionNumber ?? "");
  const [exemptionValidUntil, setExemptionValidUntil] = useState(client?.exemptionValidUntil ?? "");
  const [allowTemporaryGlobalPrice, setAllowTemporaryGlobalPrice] = useState(client?.allowTemporaryGlobalPrice ?? false);

  // 5. Adresses (Détails Tab - Right)
  const [addresses, setAddresses] = useState<ClientAddressRecord[]>(() => {
    if (client?.addresses && client.addresses.length > 0) {
      return client.addresses;
    }
    return [
      {
        id: "addr-1",
        label: "Adresse Principale / Facturation",
        addressLine1: client?.address ?? "",
        addressLine2: "",
        city: client?.city ?? "",
        country: "Tunisie",
        phone: client?.phone ?? "",
        email: client?.email ?? "",
        isPrimary: true,
      },
    ];
  });

  // Secondary Delivery Address
  const [deliveryAddresses, setDeliveryAddresses] = useState<ClientAddressRecord[]>(() => {
    return [
      {
        id: "deliv-1",
        label: "Adresse de Livraison",
        addressLine1: "",
        addressLine2: "",
        city: "",
        country: "Tunisie",
        phone: "",
        email: "",
        isPrimary: false,
      },
    ];
  });

  // 6. Transfert vers Compte
  const [selectedAccount, setSelectedAccount] = useState("411100");

  // 7. Contacts (Contact Tab)
  const [contacts, setContacts] = useState<ClientContactRecord[]>(() => {
    if (client?.contacts && client.contacts.length > 0) {
      return client.contacts;
    }
    return [
      {
        id: "cnt-1",
        fullName: client?.contactPerson ?? "",
        roleLabel: "Responsable Achats / Gérant",
        phone: client?.phone ?? "",
        email: client?.email ?? "",
        notes: "Contact principal",
      },
    ];
  });

  // 8. Remises (Remise Tab)
  const [discountRules, setDiscountRules] = useState<ClientDiscountRule[]>([
    {
      id: "disc-1",
      target: "Toutes familles / Articles",
      type: "PERCENT",
      value: client?.extraDiscountRate ?? 0,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
    },
  ]);

  // 9. Champs Libres (Champs Libres Tab)
  const [customFields, setCustomFields] = useState<ClientCustomField[]>([
    { id: "cf-1", label: "Secteur d'activité", type: "TEXT", value: "Librairie / Papeterie" },
    { id: "cf-2", label: "Type Client", type: "TEXT", value: "Grossiste" },
    { id: "cf-3", label: "Commercial assigné", type: "TEXT", value: "Commercial Central" },
  ]);

  // 10. Fichiers (Fichiers Tab)
  const [attachedFiles, setAttachedFiles] = useState<ClientAttachedFile[]>([]);

  // 11. Commentaire & Historique
  const [comment, setComment] = useState(client?.comment ?? "");
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // 12. Modal & Window States
  const [isMaximized, setIsMaximized] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // Auto-generate next client code if creating a new client and code is empty
  useEffect(() => {
    if (!client && !code) {
      void api
        .getNextClientCode()
        .then((res) => {
          if (res?.code) {
            setCode(res.code);
          }
        })
        .catch(() => {
          setCode("41100001");
        });
    }
  }, [client, code, api]);

  // Handle Image Upload
  function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage("La taille du fichier ne doit pas dépasser 2 Mo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  // Handle Save
  async function handleSave(andNew = false) {
    if (!companyName.trim()) {
      setErrorMessage("Veuillez saisir le nom du client.");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        code: code.trim() || undefined,
        companyName: companyName.trim(),
        contactPerson: contacts[0]?.fullName || null,
        familyLabel: familyLabel.trim() || null,
        zoneLabel: zoneLabel.trim() || null,
        priceCategoryLabel: priceCategoryLabel.trim() || "Normal",
        phone: phone.trim() || null,
        fax: fax.trim() || null,
        email: email.trim() || null,
        website: website.trim() || null,
        address: addresses[0]?.addressLine1 || null,
        city: addresses[0]?.city || null,
        region: zoneLabel.trim() || null,
        taxRegistration: taxRegistration.trim() || null,
        creditLimit: Number(creditLimit) || 0,
        currentBalance: Number(client?.currentBalance ?? openingBalance ?? 0),
        paymentTerms: `${paymentDueDays} jours`,
        notes: comment.trim() || null,
        isActive,
        isBlocked,
        paymentDueDays: Number(paymentDueDays) || 0,
        deliveryDueDays: Number(deliveryDueDays) || 0,
        extraDiscountRate: Number(extraDiscountRate) || 0,
        openingBalance: Number(openingBalance) || 0,
        withholdingRate: Number(withholdingRate) || 0,
        taxLabel: "TVA 19%",
        stampFiscalEnabled,
        vatExempt,
        vatLiabilityStatus,
        exemptionNumber: exemptionNumber.trim() || null,
        exemptionValidUntil: exemptionValidUntil || null,
        allowTemporaryGlobalPrice,
        comment: comment.trim() || null,
        logoUrl: logoUrl || null,
        addresses: addresses.map((addr) => ({
          label: addr.label || "Adresse Principale",
          addressLine1: addr.addressLine1 || "",
          addressLine2: addr.addressLine2 || null,
          city: addr.city || "",
          country: addr.country || "Tunisie",
          phone: addr.phone || null,
          email: addr.email || null,
          isPrimary: addr.isPrimary ?? false,
        })),
        contacts: contacts.map((c) => ({
          fullName: c.fullName || "",
          roleLabel: c.roleLabel || null,
          phone: c.phone || null,
          email: c.email || null,
          notes: c.notes || null,
        })),
      };

      const saveOperation = async () => {
        let savedResult: ClientRecord;
        if (client?.id) {
          savedResult = await api.updateClient(client.id, payload);
        } else {
          savedResult = await api.createClient(payload);
        }
        if (onSaved) onSaved(savedResult);
      };

      if (mutate) {
        await mutate(saveOperation, client?.id ? "Client mis à jour" : "Client créé", ["clients", "dashboard"]);
      } else {
        await saveOperation();
      }

      setSuccessMessage(client?.id ? "Fiche client mise à jour avec succès !" : "Nouveau client enregistré avec succès !");

      if (andNew) {
        // Reset form for next client
        setCompanyName("");
        setPhone("");
        setFax("");
        setEmail("");
        setWebsite("");
        setLogoUrl("");
        setIsBlocked(false);
        setOpeningBalance(0);
        setCreditLimit(0);
        setAddresses([
          {
            id: "addr-1",
            label: "Adresse Principale / Facturation",
            addressLine1: "",
            addressLine2: "",
            city: "",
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
            roleLabel: "Responsable Achats / Gérant",
            phone: "",
            email: "",
            notes: "Contact principal",
          },
        ]);
        void api.getNextClientCode().then((res) => {
          if (res?.code) setCode(res.code);
        });
        if (onOpenNew) onOpenNew();
      } else {
        setTimeout(() => {
          onClose();
        }, 300);
      }
    } catch (err: any) {
      setErrorMessage(err?.message ?? "Erreur lors de l'enregistrement du client.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Address helper functions
  function handleAddAddress() {
    setAddresses((prev) => [
      ...prev,
      {
        id: `addr-${Date.now()}`,
        label: `Adresse ${prev.length + 1}`,
        addressLine1: "",
        addressLine2: "",
        city: "",
        country: "Tunisie",
        phone: "",
        email: "",
        isPrimary: false,
      },
    ]);
  }

  function handleUpdateAddress(index: number, field: keyof ClientAddressRecord, value: string | boolean) {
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

  // Contact helper functions
  function handleAddContact() {
    setContacts((prev) => [
      ...prev,
      {
        id: `cnt-${Date.now()}`,
        fullName: "",
        roleLabel: "",
        phone: "",
        email: "",
        notes: "",
      },
    ]);
  }

  function handleUpdateContact(index: number, field: keyof ClientContactRecord, value: string) {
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

  // Discount helper functions
  function handleAddDiscount() {
    setDiscountRules((prev) => [
      ...prev,
      {
        id: `disc-${Date.now()}`,
        target: "Nouvelle Catégorie / Article",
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

  // File attachments helper
  function handleAttachFile(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const newEntries: ClientAttachedFile[] = Array.from(files).map((f) => ({
      id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name: f.name,
      type: f.type || "Document",
      size: `${(f.size / 1024).toFixed(1)} Ko`,
      uploadDate: new Date().toLocaleDateString("fr-FR"),
    }));

    setAttachedFiles((prev) => [...prev, ...newEntries]);
  }

  return (
    <div className={`client-window-backdrop ${isStandalone ? "standalone-fullscreen" : ""}`}>
      <div className={`client-window-shell ${isMaximized ? "is-maximized" : ""}`}>
        {/* 1. TOP WINDOW BAR */}
        <div className="client-window-topbar">
          <div className="client-window-title-cluster">
            <span className="client-window-title-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <span className="client-window-title-text">
              {isReadOnly
                ? `Fiche Client — ${code || companyName}`
                : client?.id
                ? `Modifier Client — ${code}`
                : "Nouveau Client"}
            </span>
          </div>

          <div className="client-window-controls">
            <button
              type="button"
              className="client-window-ctrl-btn"
              title="Réduire"
              onClick={onClose}
            >
              —
            </button>
            <button
              type="button"
              className="client-window-ctrl-btn"
              title={isMaximized ? "Restaurer" : "Agrandir"}
              onClick={() => setIsMaximized(!isMaximized)}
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

        {/* 2. ACTION TOOLBAR (DARK NAVY BAR) */}
        <div className="client-action-toolbar">
          <div className="client-toolbar-group-left">
            <button
              type="button"
              className="btn-toolbar-action btn-toolbar-action--save"
              disabled={isReadOnly || isSubmitting}
              onClick={() => handleSave(false)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              <span>Enregistrer</span>
            </button>

            {!isReadOnly && (
              <button
                type="button"
                className="btn-toolbar-action btn-toolbar-action--save-new"
                disabled={isSubmitting}
                onClick={() => handleSave(true)}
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
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span>Annuler</span>
            </button>
          </div>

          <div className="client-toolbar-group-right">
            <button
              type="button"
              className="btn-toolbar-action btn-toolbar-action--help"
              onClick={() => alert("Module Nouveau Client : Gestion centralisée des informations client, adresses, contacts, remises et fiscalité tunisienne.")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span>Aide</span>
            </button>

            <button
              type="button"
              className="btn-toolbar-action btn-toolbar-action--close"
              onClick={onClose}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span>Fermer</span>
            </button>
          </div>
        </div>

        {/* NOTIFICATION BANNERS */}
        {errorMessage && (
          <div className="client-modal-alert client-modal-alert--error" style={{ margin: "10px 18px 0" }}>
            <span>⚠️ {errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="client-modal-alert client-modal-alert--success" style={{ margin: "10px 18px 0" }}>
            <span>✓ {successMessage}</span>
          </div>
        )}

        {/* 3. MAIN SCROLLABLE CONTENT BODY */}
        <div className="client-window-body">
          {/* INFORMATIONS PRINCIPALES & LOGO / IMAGE */}
          <div className="client-section-card">
            <div className="client-main-split-layout">
              {/* LEFT: FORM FIELDS */}
              <div>
                <h4 className="client-section-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>Informations Principales</span>
                </h4>

                <div className="client-main-fields-grid">
                  {/* Row 1 */}
                  <div className="client-field">
                    <label className="client-field-label">
                      Code client<span className="required-star">*</span>
                    </label>
                    <div className="client-field-input-wrap">
                      <input
                        type="text"
                        className="client-field-input has-icon is-readonly"
                        value={code || "AUTO"}
                        readOnly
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
                      Nom<span className="required-star">*</span>
                    </label>
                    <div className="client-field-input-wrap">
                      <input
                        type="text"
                        className="client-field-input"
                        placeholder="Nom ou Raison sociale..."
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        autoFocus
                        disabled={isReadOnly}
                      />
                    </div>
                  </div>

                  {/* Row 2 */}
                  <div className="client-field">
                    <label className="client-field-label">Famille</label>
                    <div className="client-select-wrap">
                      <select
                        className="client-select"
                        value={familyLabel}
                        onChange={(e) => setFamilyLabel(e.target.value)}
                        disabled={isReadOnly}
                      >
                        <option value="Grossiste">Grossiste</option>
                        <option value="Détaillant">Détaillant</option>
                        <option value="Librairie">Librairie</option>
                        <option value="Bureautique">Bureautique</option>
                        <option value="Administration">Administration</option>
                        <option value="Revendeur">Revendeur</option>
                        <option value="Passager">Passager</option>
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
                    <label className="client-field-label">Zone</label>
                    <div className="client-select-wrap">
                      <select
                        className="client-select"
                        value={zoneLabel}
                        onChange={(e) => setZoneLabel(e.target.value)}
                        disabled={isReadOnly}
                      >
                        <option value="Grand Tunis">Grand Tunis</option>
                        <option value="Sahel">Sahel (Sousse / Monastir)</option>
                        <option value="Cap Bon">Cap Bon (Nabeul)</option>
                        <option value="Nord-Ouest">Nord-Ouest</option>
                        <option value="Centre">Centre (Kairouan / Sidi Bouzid)</option>
                        <option value="Sud">Sud</option>
                        <option value="Sfax">Sfax</option>
                      </select>
                      <button type="button" className="client-btn-search" title="Rechercher Zone">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Row 3 */}
                  <div className="client-field">
                    <label className="client-field-label">
                      Catég. Prix<span className="required-star">*</span>
                    </label>
                    <div className="client-select-wrap">
                      <select
                        className="client-select"
                        value={priceCategoryLabel}
                        onChange={(e) => setPriceCategoryLabel(e.target.value)}
                        disabled={isReadOnly}
                      >
                        <option value="Normal">Normal</option>
                        <option value="Gros">Gros</option>
                        <option value="Demi-Gros">Demi-Gros</option>
                        <option value="Super-Gros">Super-Gros</option>
                        <option value="Comptant">Comptant</option>
                      </select>
                      <button type="button" className="client-btn-search" title="Rechercher Catégorie">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                      </button>
                    </div>
                  </div>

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

                  {/* Row 4 */}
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
                        placeholder="contact@societe.tn"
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

                  {/* Row 5 */}
                  <div className="client-field">
                    <label className="client-field-label">Web</label>
                    <div className="client-field-input-wrap">
                      <input
                        type="text"
                        className="client-field-input has-icon"
                        placeholder="www.societe.tn"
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
                </div>
              </div>

              {/* RIGHT: LOGO / IMAGE */}
              <div>
                <h4 className="client-section-title">
                  <span>LOGO / IMAGE</span>
                </h4>

                <div className="client-logo-card">
                  <div className="client-logo-preview-box">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo client" />
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                        <strong>Aucun logo</strong>
                        <span>Formats acceptés : JPG, PNG</span>
                        <span>Taille max : 2 Mo</span>
                      </>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: "none" }}
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handleImageUpload}
                    disabled={isReadOnly}
                  />

                  <div className="client-logo-footer">
                    <label className="client-checkbox-blocked">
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
                        title="Ajouter image"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isReadOnly}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                      </button>

                      {logoUrl && (
                        <>
                          <button
                            type="button"
                            className="client-logo-btn"
                            title="Aperçu"
                            onClick={() => window.open(logoUrl, "_blank")}
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <circle cx="11" cy="11" r="8" />
                              <line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                          </button>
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
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. TABS & TAB PANES */}
          <div>
            {/* TABS STRIP */}
            <div className="client-tabs-strip">
              <button
                type="button"
                className={`client-tab-item ${activeTab === "details" ? "is-active" : ""}`}
                onClick={() => setActiveTab("details")}
              >
                Détails
              </button>
              <button
                type="button"
                className={`client-tab-item ${activeTab === "contact" ? "is-active" : ""}`}
                onClick={() => setActiveTab("contact")}
              >
                Contact
              </button>
              <button
                type="button"
                className={`client-tab-item ${activeTab === "remise" ? "is-active" : ""}`}
                onClick={() => setActiveTab("remise")}
              >
                Remise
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
                Fichiers
              </button>
            </div>

            {/* TAB CONTENT PANE */}
            <div className="client-tab-pane">
              {/* TAB 1: DÉTAILS */}
              {activeTab === "details" && (
                <div className="client-details-grid">
                  {/* LEFT COLUMN: SITUATION FINANCIÈRE & TAXE */}
                  <div className="client-details-column">
                    {/* SITUATION FINANCIÈRE */}
                    <div className="client-subgroup">
                      <h5 className="client-subgroup-title">SITUATION FINANCIÈRE</h5>
                      <div className="client-details-fields-stack">
                        <div className="client-field">
                          <label className="client-field-label">Échéance Règlement</label>
                          <div className="client-unit-input-wrap">
                            <input
                              type="number"
                              className="client-field-input"
                              value={paymentDueDays}
                              onChange={(e) => setPaymentDueDays(Number(e.target.value) || 0)}
                              disabled={isReadOnly}
                            />
                            <span className="client-unit-badge">Jour(s)</span>
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label">Échéance Livraison</label>
                          <div className="client-unit-input-wrap">
                            <input
                              type="number"
                              className="client-field-input"
                              value={deliveryDueDays}
                              onChange={(e) => setDeliveryDueDays(Number(e.target.value) || 0)}
                              disabled={isReadOnly}
                            />
                            <span className="client-unit-badge">Jour(s)</span>
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label">Remise supplémentaire</label>
                          <div className="client-unit-input-wrap">
                            <input
                              type="number"
                              step="0.01"
                              className="client-field-input"
                              value={extraDiscountRate}
                              onChange={(e) => setExtraDiscountRate(Number(e.target.value) || 0)}
                              disabled={isReadOnly}
                            />
                            <span className="client-unit-badge">%</span>
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label">Solde Initial</label>
                          <div className="client-unit-input-wrap">
                            <input
                              type="number"
                              step="0.001"
                              className="client-field-input"
                              value={openingBalance}
                              onChange={(e) => setOpeningBalance(Number(e.target.value) || 0)}
                              disabled={isReadOnly}
                            />
                            <span className="client-unit-badge">DT</span>
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label">Encours maximum</label>
                          <div className="client-unit-input-wrap">
                            <input
                              type="number"
                              step="0.001"
                              className="client-field-input"
                              value={creditLimit}
                              onChange={(e) => setCreditLimit(Number(e.target.value) || 0)}
                              disabled={isReadOnly}
                            />
                            <span className="client-unit-badge">DT</span>
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label">Retenue</label>
                          <div className="client-unit-input-wrap">
                            <input
                              type="number"
                              step="0.001"
                              className="client-field-input"
                              value={withholdingRate}
                              onChange={(e) => setWithholdingRate(Number(e.target.value) || 0)}
                              disabled={isReadOnly}
                            />
                            <span className="client-unit-badge">DT</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* TAXE */}
                    <div className="client-subgroup" style={{ marginTop: "4px" }}>
                      <h5 className="client-subgroup-title">TAXE</h5>
                      <div className="client-details-fields-stack">
                        <div className="client-tax-row">
                          <label className="client-checkbox-label">
                            <input
                              type="checkbox"
                              checked={stampFiscalEnabled}
                              onChange={(e) => setStampFiscalEnabled(e.target.checked)}
                              disabled={isReadOnly}
                            />
                            <span>Timbre fiscal</span>
                          </label>
                        </div>

                        <div className="client-tax-row">
                          <label className="client-checkbox-label">
                            <input
                              type="checkbox"
                              checked={vatExempt}
                              onChange={(e) => setVatExempt(e.target.checked)}
                              disabled={isReadOnly}
                            />
                            <span>Exonéré de TVA</span>
                          </label>

                          <label className="client-radio-label">
                            <input
                              type="radio"
                              name="vatStatus"
                              checked={vatLiabilityStatus === "ASSUJETTI"}
                              onChange={() => setVatLiabilityStatus("ASSUJETTI")}
                              disabled={isReadOnly}
                            />
                            <span>Assujett.</span>
                          </label>

                          <label className="client-radio-label">
                            <input
                              type="radio"
                              name="vatStatus"
                              checked={vatLiabilityStatus === "NON_ASSUJETTI"}
                              onChange={() => setVatLiabilityStatus("NON_ASSUJETTI")}
                              disabled={isReadOnly}
                            />
                            <span>Non assujett.</span>
                          </label>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label">Matricule Fiscal</label>
                          <div className="client-field-input-wrap">
                            <input
                              type="text"
                              className="client-field-input"
                              placeholder="0000000/L/A/M/000"
                              value={taxRegistration}
                              onChange={(e) => setTaxRegistration(e.target.value)}
                              disabled={isReadOnly}
                            />
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label">Exonération</label>
                          <div className="client-field-input-wrap">
                            <input
                              type="text"
                              className="client-field-input"
                              placeholder="N° Certificat exonération..."
                              value={exemptionNumber}
                              onChange={(e) => setExemptionNumber(e.target.value)}
                              disabled={isReadOnly}
                            />
                          </div>
                        </div>

                        <div className="client-field">
                          <label className="client-field-label">Valable jusqu'au</label>
                          <div className="client-unit-input-wrap">
                            <input
                              type="date"
                              className="client-field-input"
                              value={exemptionValidUntil}
                              onChange={(e) => setExemptionValidUntil(e.target.value)}
                              disabled={isReadOnly}
                            />
                            <label className="client-checkbox-label" style={{ marginLeft: "10px", whiteSpace: "nowrap" }}>
                              <input
                                type="checkbox"
                                checked={allowTemporaryGlobalPrice}
                                onChange={(e) => setAllowTemporaryGlobalPrice(e.target.checked)}
                                disabled={isReadOnly}
                              />
                              <span>Passager Global</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT COLUMN: ADRESSES & TRANSFERT */}
                  <div className="client-details-column">
                    {/* ADRESSES */}
                    <div className="client-subgroup">
                      <h5 className="client-subgroup-title">ADRESSES</h5>
                      <div className="client-address-table-container">
                        <div className="client-address-side-actions">
                          <button
                            type="button"
                            className="client-side-action-btn client-side-action-btn--add"
                            title="Ajouter une adresse"
                            onClick={handleAddAddress}
                            disabled={isReadOnly}
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <line x1="12" y1="5" x2="12" y2="19" />
                              <line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                          </button>
                        </div>

                        <div className="client-address-table-wrap">
                          <table className="client-erp-table">
                            <thead>
                              <tr>
                                <th>Adresse</th>
                                <th>Ville</th>
                                <th>Pays</th>
                                <th>Code Postal</th>
                                <th style={{ textAlign: "center" }}>Par défaut</th>
                                <th></th>
                              </tr>
                            </thead>
                            <tbody>
                              {addresses.length === 0 ? (
                                <tr>
                                  <td colSpan={6}>
                                    <div className="client-table-empty">
                                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                        <circle cx="8.5" cy="8.5" r="1.5" />
                                        <polyline points="21 15 16 10 5 21" />
                                      </svg>
                                      <span>Aucune adresse ajoutée</span>
                                    </div>
                                  </td>
                                </tr>
                              ) : (
                                addresses.map((addr, idx) => (
                                  <tr key={addr.id || idx}>
                                    <td>
                                      <input
                                        type="text"
                                        className="client-field-input"
                                        style={{ height: "24px", fontSize: "11px" }}
                                        placeholder="Rue / Avenue..."
                                        value={addr.addressLine1}
                                        onChange={(e) => handleUpdateAddress(idx, "addressLine1", e.target.value)}
                                        disabled={isReadOnly}
                                      />
                                    </td>
                                    <td>
                                      <input
                                        type="text"
                                        className="client-field-input"
                                        style={{ height: "24px", fontSize: "11px" }}
                                        placeholder="Ville..."
                                        value={addr.city ?? ""}
                                        onChange={(e) => handleUpdateAddress(idx, "city", e.target.value)}
                                        disabled={isReadOnly}
                                      />
                                    </td>
                                    <td>
                                      <input
                                        type="text"
                                        className="client-field-input"
                                        style={{ height: "24px", fontSize: "11px" }}
                                        value={addr.country ?? "Tunisie"}
                                        onChange={(e) => handleUpdateAddress(idx, "country", e.target.value)}
                                        disabled={isReadOnly}
                                      />
                                    </td>
                                    <td>
                                      <input
                                        type="text"
                                        className="client-field-input"
                                        style={{ height: "24px", fontSize: "11px", width: "60px" }}
                                        placeholder="5000"
                                        value={addr.addressLine2 ?? ""}
                                        onChange={(e) => handleUpdateAddress(idx, "addressLine2", e.target.value)}
                                        disabled={isReadOnly}
                                      />
                                    </td>
                                    <td style={{ textAlign: "center" }}>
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
                                    <td>
                                      {addresses.length > 1 && (
                                        <button
                                          type="button"
                                          className="client-side-action-btn client-side-action-btn--delete"
                                          title="Supprimer"
                                          onClick={() => handleDeleteAddress(idx)}
                                          disabled={isReadOnly}
                                        >
                                          ✕
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* ADRESSE DE LIVRAISON (SECOND SUB-TABLE) */}
                    <div className="client-subgroup">
                      <h5 className="client-subgroup-title">ADRESSE DE LIVRAISON</h5>
                      <div className="client-address-table-container">
                        <div className="client-address-side-actions">
                          <button
                            type="button"
                            className="client-side-action-btn client-side-action-btn--add"
                            title="Ajouter adresse livraison"
                            onClick={() => {
                              setDeliveryAddresses((prev) => [
                                ...prev,
                                {
                                  id: `deliv-${Date.now()}`,
                                  label: "Adresse Livraison",
                                  addressLine1: "",
                                  addressLine2: "",
                                  city: "",
                                  country: "Tunisie",
                                  phone: "",
                                  email: "",
                                  isPrimary: false,
                                },
                              ]);
                            }}
                            disabled={isReadOnly}
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <line x1="12" y1="5" x2="12" y2="19" />
                              <line x1="5" y1="12" x2="19" y2="12" />
                            </svg>
                          </button>
                        </div>

                        <div className="client-address-table-wrap">
                          <table className="client-erp-table">
                            <thead>
                              <tr>
                                <th>Adresse</th>
                                <th>Ville</th>
                                <th>Pays</th>
                                <th>Code Postal</th>
                                <th></th>
                              </tr>
                            </thead>
                            <tbody>
                              {deliveryAddresses.map((deliv, idx) => (
                                <tr key={deliv.id || idx}>
                                  <td>
                                    <input
                                      type="text"
                                      className="client-field-input"
                                      style={{ height: "24px", fontSize: "11px" }}
                                      placeholder="Adresse de livraison..."
                                      value={deliv.addressLine1}
                                      onChange={(e) => {
                                        const next = [...deliveryAddresses];
                                        next[idx].addressLine1 = e.target.value;
                                        setDeliveryAddresses(next);
                                      }}
                                      disabled={isReadOnly}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      className="client-field-input"
                                      style={{ height: "24px", fontSize: "11px" }}
                                      placeholder="Ville..."
                                      value={deliv.city ?? ""}
                                      onChange={(e) => {
                                        const next = [...deliveryAddresses];
                                        next[idx].city = e.target.value;
                                        setDeliveryAddresses(next);
                                      }}
                                      disabled={isReadOnly}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      className="client-field-input"
                                      style={{ height: "24px", fontSize: "11px" }}
                                      value={deliv.country ?? "Tunisie"}
                                      onChange={(e) => {
                                        const next = [...deliveryAddresses];
                                        next[idx].country = e.target.value;
                                        setDeliveryAddresses(next);
                                      }}
                                      disabled={isReadOnly}
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      className="client-field-input"
                                      style={{ height: "24px", fontSize: "11px", width: "60px" }}
                                      placeholder="5000"
                                      value={deliv.addressLine2 ?? ""}
                                      onChange={(e) => {
                                        const next = [...deliveryAddresses];
                                        next[idx].addressLine2 = e.target.value;
                                        setDeliveryAddresses(next);
                                      }}
                                      disabled={isReadOnly}
                                    />
                                  </td>
                                  <td>
                                    {deliveryAddresses.length > 1 && (
                                      <button
                                        type="button"
                                        className="client-side-action-btn client-side-action-btn--delete"
                                        title="Supprimer"
                                        onClick={() => setDeliveryAddresses((prev) => prev.filter((_, i) => i !== idx))}
                                        disabled={isReadOnly}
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

                    {/* TRANSFERT VERS COMPTE */}
                    <div className="client-subgroup">
                      <h5 className="client-subgroup-title">TRANSFERT VERS COMPTE</h5>
                      <div className="client-transfer-box">
                        <select
                          className="client-transfer-select"
                          value={selectedAccount}
                          onChange={(e) => setSelectedAccount(e.target.value)}
                          disabled={isReadOnly}
                        >
                          <option value="411100">411100 — Clients Divers (Local)</option>
                          <option value="411200">411200 — Clients Grossistes</option>
                          <option value="411300">411300 — Clients Export</option>
                          <option value="411400">411400 — Clients Administrations Publiques</option>
                          <option value="416000">416000 — Clients Douteux ou Litigieux</option>
                        </select>
                        <button
                          type="button"
                          className="btn-transfer-action"
                          onClick={() => alert(`Transfert vers le compte comptable ${selectedAccount} configuré.`)}
                          disabled={isReadOnly}
                        >
                          <span>Transfert</span>
                          <span>&gt;</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CONTACT */}
              {activeTab === "contact" && (
                <div className="client-subgroup">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <h5 className="client-subgroup-title" style={{ margin: 0, border: "none" }}>
                      GESTION DES CONTACTS CLIENT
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
                        <th>Nom &amp; Prénom</th>
                        <th>Fonction</th>
                        <th>Téléphone</th>
                        <th>Email</th>
                        <th>Notes</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {contacts.map((cnt, idx) => (
                        <tr key={cnt.id || idx}>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="Nom complet..."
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
                              placeholder="Gérant, Comptable..."
                              value={cnt.roleLabel ?? ""}
                              onChange={(e) => handleUpdateContact(idx, "roleLabel", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="98 000 000"
                              value={cnt.phone ?? ""}
                              onChange={(e) => handleUpdateContact(idx, "phone", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="email"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="email@contact.tn"
                              value={cnt.email ?? ""}
                              onChange={(e) => handleUpdateContact(idx, "email", e.target.value)}
                              disabled={isReadOnly}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="client-field-input"
                              style={{ height: "26px" }}
                              placeholder="Remarque..."
                              value={cnt.notes ?? ""}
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
                      GRILLE DE REMISES PAR ARTICLE / CATÉGORIE
                    </h5>
                    {!isReadOnly && (
                      <button
                        type="button"
                        className="btn-toolbar-action btn-toolbar-action--save"
                        style={{ height: "26px", fontSize: "11px" }}
                        onClick={handleAddDiscount}
                      >
                        + Ajouter une remise
                      </button>
                    )}
                  </div>

                  <table className="client-erp-table">
                    <thead>
                      <tr>
                        <th>Article / Catégorie</th>
                        <th>Type</th>
                        <th>Valeur</th>
                        <th>Date Début</th>
                        <th>Date Fin</th>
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
                          <td style={{ width: "110px" }}>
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
                          <td style={{ width: "100px" }}>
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
                          <td style={{ width: "140px" }}>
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
                          <td style={{ width: "140px" }}>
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
                  <h5 className="client-subgroup-title">CHAMPS PERSONNALISÉS &amp; ATTRIBUTS ERP</h5>
                  <div className="client-details-fields-stack" style={{ maxWidth: "600px", marginTop: "8px" }}>
                    {customFields.map((cf, idx) => (
                      <div className="client-field" key={cf.id || idx}>
                        <label className="client-field-label" style={{ width: "160px", minWidth: "160px" }}>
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
                      PIÈCES JOINTES &amp; DOCUMENTS CLIENT (CONTRATS, MF, EXONÉRATION...)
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
                        <th>Type</th>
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
                              <span>Aucun document attaché. Cliquez sur &quot;+ Joindre un fichier&quot; pour ajouter un contrat ou une pièce fiscale.</span>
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
            </div>
          </div>
        </div>

        {/* 5. FOOTER (HISTORIQUE & COMMENTAIRE) */}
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
            {client?.createdAt ? `Créé le ${new Date(client.createdAt).toLocaleDateString("fr-FR")}` : "Nouveau document non enregistré"}
          </div>
        </div>

        {/* COMMENTAIRE MODAL POPUP */}
        {showCommentModal && (
          <div className="client-window-backdrop" style={{ zIndex: 10050 }}>
            <div className="client-section-card" style={{ width: "480px", maxWidth: "90vw" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h4 className="client-section-title" style={{ margin: 0 }}>
                  Commentaire interne client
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
                style={{ width: "100%", height: "120px", padding: "8px", resize: "vertical" }}
                placeholder="Saisissez des remarques ou instructions spécifiques pour ce client..."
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
            <div className="client-section-card" style={{ width: "520px", maxWidth: "90vw" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <h4 className="client-section-title" style={{ margin: 0 }}>
                  Historique du compte client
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
                  <strong>Code :</strong> {code || "En cours de création"}
                </div>
                <div>
                  <strong>Solde Actuel :</strong> {Number(client?.currentBalance ?? 0).toFixed(3)} DT
                </div>
                <div>
                  <strong>Encours Maximum :</strong> {Number(creditLimit || 0).toFixed(3)} DT
                </div>
                <div>
                  <strong>Date d'enregistrement :</strong>{" "}
                  {client?.createdAt ? new Date(client.createdAt).toLocaleString("fr-FR") : "Non enregistré"}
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
