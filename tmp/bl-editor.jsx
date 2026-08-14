                    isStandaloneDocumentWindow ? (
                      <>
                        <section className="bl-window" onKeyDown={handleBlKeyDown}>
                          <header className="bl-window-head">
                            <div className="bl-window-title">
                              <span className="bl-window-icon"><Icon name="documents" /></span>
                              <div className="bl-window-title-text">
                                <h2>Bon de Livraison</h2>
                                <span className="bl-doc-number">{selectedDocument?.documentNumber ?? "Nouveau BL"}</span>
                              </div>
                              <span className={`status-chip ${documentStatus.toLowerCase()}`}>{documentStatus}</span>
                            </div>
                            <div className="bl-window-head-right">
                              <span className="bl-agent">{currentAgentName}</span>
                              <button className="bl-btn bl-btn-ghost" type="button" title="Fermer la fenetre" onClick={closeDocumentEditor}><Icon name="close" /></button>
                            </div>
                          </header>

                          <div className="bl-toolbar">
                            <button className="bl-btn" type="button" title="Nouveau BL" onClick={() => { if (selectedDocumentId) { void openNewDocumentEditor("DELIVERY_NOTE"); } else { startNewDocumentEditorLocal("DELIVERY_NOTE"); } }}><Icon name="new" />Nouveau</button>
                            <button className="bl-btn" type="button" disabled={documentEntryLocked} onClick={() => void mutate(saveDocumentDraftWithExtras, selectedDocumentId ? "BL enregistre" : "Brouillon BL enregistre", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="save" />Enregistrer</button>
                            <button className="bl-btn bl-btn-validate" type="button" disabled={!canValidateSelectedDocument || documentValidationLoading || (documentRequiresAuthorization && !documentEditAuthorized)} onClick={() => void confirmDocumentValidation()}><Icon name="validate" />{documentValidationLoading ? "Verification..." : "Valider"}</button>
                            <button className="bl-btn" type="button" disabled={!selectedDocument} onClick={() => selectedDocument ? openInternalPreview({ kind: "business-document", id: selectedDocument.id }) : undefined}><Icon name="print" />Imprimer</button>
                            <button className="bl-btn" type="button" disabled={!selectedDocument} onClick={() => selectedDocument ? openInternalPreview({ kind: "business-document", id: selectedDocument.id }) : undefined}><Icon name="export" />PDF</button>
                            <button className="bl-btn" type="button" disabled={!selectedDocumentId} onClick={() => void mutate(duplicateCurrentDocument, "Document duplique", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}><Icon name="duplicate" />Copier</button>
                            <button className="bl-btn" type="button" disabled={!selectedDocument} onClick={() => setShowDocumentHistory(true)}><Icon name="history" />Historique</button>
                            <span className="bl-toolbar-spacer" />
                            <button className="bl-btn bl-btn-close" type="button" onClick={closeDocumentEditor}><Icon name="close" />Fermer</button>
                          </div>

                          {documentRequiresAuthorization && documentStatus === "DRAFT" ? (
                            <div className="bl-approval">
                              <div className="bl-approval-info">
                                <span className={documentEditAuthorized ? "bl-approval-ok" : "bl-approval-lock"}><Icon name={documentEditAuthorized ? "validate" : "unlock"} /></span>
                                {documentEditAuthorized ? (
                                  <strong>Saisie autorisee par {documentAuthorizedByName ?? "un responsable"}</strong>
                                ) : (
                                  <strong>Acces saisie requis - ce BL necessite une autorisation pour etre saisi.</strong>
                                )}
                              </div>
                              {!documentEditAuthorized ? (
                                <div className="bl-approval-form">
                                  <select value={documentValidationUserId} disabled={documentValidationLoading || documentLocked} onChange={(event) => handleDocumentValidationUserChange(event.target.value)}>
                                    <option value="">Utilisateur...</option>
                                    {users.filter((item) => item.isActive).map((item) => (
                                      <option key={item.id} value={item.id}>{item.fullName}</option>
                                    ))}
                                  </select>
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
                                  <button className="bl-btn bl-btn-small" type="button" disabled={documentValidationLoading || documentLocked} onClick={() => void confirmDocumentEditingAccess()}><Icon name="unlock" />{documentValidationLoading ? "Verification..." : "Autoriser saisie"}</button>
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          <div className="bl-info-grid">
                            <section className="bl-panel">
                              <h3 className="bl-panel-title">Informations Client</h3>
                              <label className="bl-field">
                                <span>Client *</span>
                                <div className="bl-input-with-actions">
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
                                    placeholder="Code client / 41100000"
                                  />
                                  <button type="button" title="Rechercher client" disabled={documentLocked} onClick={() => { setSelectorModal("client"); setSelectorSearch(documentClientCode); }}><Icon name="search" /></button>
                                  <button type="button" title="Nouveau client" onClick={() => openNewClientEditor()}><Icon name="new" /></button>
                                </div>
                              </label>
                              <div className="bl-client-name">{currentDocumentClient?.companyName ?? "Selectionner un client"}</div>
                              <div className="bl-client-info">
                                <div><span>Adresse</span><strong>{currentDocumentClient?.address ?? "-"}</strong></div>
                                <div><span>Telephone</span><strong>{currentDocumentClient?.phone ?? "-"}</strong></div>
                                <div><span>M.F</span><strong>{currentDocumentClient?.taxRegistration ?? "-"}</strong></div>
                              </div>
                              <div className="bl-client-balance">
                                <div><span>Solde actuel</span><strong>{currentDocumentClient ? money(currentDocumentClient.currentBalance) : money(0)}</strong></div>
                                <div><span>Limite de credit</span><strong>{currentDocumentClient ? money(currentDocumentClient.creditLimit) : money(0)}</strong></div>
                              </div>
                              {currentDocumentClient ? (
                                <div className="bl-credit-warning">
                                  {clientCreditExceeded ? <span className="bl-credit-alert">&#9888; Solde depasse la limite de credit actuelle</span> : null}
                                  {clientOvershootAfterBl > 0 ? <span className="bl-credit-alert">&#9888; Apres ce BL, depassement de {money(clientOvershootAfterBl)}</span> : null}
                                  <button className="bl-link" type="button" onClick={() => setDocumentTab("clients")}>Details</button>
                                </div>
                              ) : null}
                            </section>

                            <section className="bl-panel">
                              <h3 className="bl-panel-title">Informations Document</h3>
                              <div className="bl-doc-grid">
                                <label className="bl-field">
                                  <span>Numero BL</span>
                                  <input readOnly value={selectedDocument?.documentNumber ?? "Nouveau BL"} />
                                </label>
                                <label className="bl-field">
                                  <span>Du *</span>
                                  <input lang="fr-TN" disabled={documentEntryLocked} type="date" value={documentForm.issueDate} onChange={(event) => setDocumentForm({ ...documentForm, issueDate: event.target.value })} />
                                </label>
                                <label className="bl-field bl-field-wide">
                                  <span>Unite de vente</span>
                                  <input readOnly value={companyProfile?.companyName ?? "-"} />
                                </label>
                                <label className="bl-field">
                                  <span>Operateur de saisie</span>
                                  <input readOnly value={currentAgentName} />
                                </label>
                                <label className="bl-field">
                                  <span>Agent commercial</span>
                                  <select value={deliveryExtras.agentCommercialId} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, agentCommercialId: event.target.value })}>
                                    <option value="">Selectionner...</option>
                                    {users.filter((item) => item.isActive).map((item) => (
                                      <option key={item.id} value={item.id}>{item.fullName}</option>
                                    ))}
                                  </select>
                                </label>
                                <label className="bl-field">
                                  <span>N/Ref</span>
                                  <input value={deliveryExtras.nRef} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, nRef: event.target.value })} />
                                </label>
                                <label className="bl-field">
                                  <span>V/Ref</span>
                                  <input value={deliveryExtras.vRef} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, vRef: event.target.value })} />
                                </label>
                              </div>
                            </section>

                            <section className="bl-panel">
                              <h3 className="bl-panel-title">Informations Livraison</h3>
                              <div className="bl-doc-grid">
                                <label className="bl-field">
                                  <span>Bon de pointage</span>
                                  <input value={deliveryExtras.bonPointage} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, bonPointage: event.target.value })} />
                                </label>
                                <label className="bl-field">
                                  <span>Commande N&deg;</span>
                                  <input value={deliveryExtras.commandeNo} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, commandeNo: event.target.value })} />
                                </label>
                                <label className="bl-field">
                                  <span>Devis N&deg;</span>
                                  <input value={deliveryExtras.devisNo} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, devisNo: event.target.value })} />
                                </label>
                                <label className="bl-field">
                                  <span>Mode livraison</span>
                                  <select value={deliveryExtras.modeLivraison} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, modeLivraison: event.target.value })}>
                                    <option value="Transport societe">Transport societe</option>
                                    <option value="Enlevement client">Enlevement client</option>
                                    <option value="Transporteur">Transporteur</option>
                                    <option value="Autre">Autre</option>
                                  </select>
                                </label>
                                <label className="bl-field">
                                  <span>Date livraison</span>
                                  <input type="date" value={deliveryExtras.dateLivraison} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, dateLivraison: event.target.value })} />
                                </label>
                                <label className="bl-field">
                                  <span>Depot *</span>
                                  <select value={documentForm.warehouseId} disabled={documentEntryLocked} onChange={(event) => setDocumentForm({ ...documentForm, warehouseId: event.target.value })}>
                                    <option value="">Select</option>
                                    {warehouses.map((item) => (
                                      <option key={item.id} value={item.id}>{item.code} - {item.name}</option>
                                    ))}
                                  </select>
                                </label>
                                <label className="bl-field">
                                  <span>Chauffeur</span>
                                  <input value={deliveryExtras.chauffeur} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, chauffeur: event.target.value })} />
                                </label>
                                <label className="bl-field">
                                  <span>Vehicule</span>
                                  <input value={deliveryExtras.vehicule} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, vehicule: event.target.value })} />
                                </label>
                              </div>
                            </section>

                            <section className="bl-panel">
                              <h3 className="bl-panel-title">Options d'edition</h3>
                              <label className="bl-field">
                                <span>Nombre de copies</span>
                                <input type="number" min="1" max="9" value={deliveryExtras.copies} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, copies: event.target.value })} />
                              </label>
                              <div className="bl-options">
                                <div className="bl-option-row">
                                  <span className="bl-option-label">Code</span>
                                  <label className="bl-radio"><input type="radio" name="bl-code" checked={deliveryExtras.withCode} onChange={() => setDeliveryExtras({ ...deliveryExtras, withCode: true })} />Avec</label>
                                  <label className="bl-radio"><input type="radio" name="bl-code" checked={!deliveryExtras.withCode} onChange={() => setDeliveryExtras({ ...deliveryExtras, withCode: false })} />Sans</label>
                                </div>
                                <div className="bl-option-row">
                                  <span className="bl-option-label">Solde client</span>
                                  <label className="bl-radio"><input type="radio" name="bl-solde" checked={deliveryExtras.withClientBalance} onChange={() => setDeliveryExtras({ ...deliveryExtras, withClientBalance: true })} />Edition</label>
                                  <label className="bl-radio"><input type="radio" name="bl-solde" checked={!deliveryExtras.withClientBalance} onChange={() => setDeliveryExtras({ ...deliveryExtras, withClientBalance: false })} />Sans</label>
                                </div>
                                <div className="bl-option-row">
                                  <span className="bl-option-label">Edition</span>
                                  <label className="bl-radio"><input type="radio" name="bl-edition" checked={deliveryExtras.editionNet} onChange={() => setDeliveryExtras({ ...deliveryExtras, editionNet: true })} />Net</label>
                                  <label className="bl-radio"><input type="radio" name="bl-edition" checked={!deliveryExtras.editionNet} onChange={() => setDeliveryExtras({ ...deliveryExtras, editionNet: false })} />Brut</label>
                                </div>
                                <div className="bl-option-row">
                                  <span className="bl-option-label">Valeur</span>
                                  <label className="bl-radio"><input type="radio" name="bl-valeur" checked={deliveryExtras.withValue} onChange={() => setDeliveryExtras({ ...deliveryExtras, withValue: true })} />Avec</label>
                                  <label className="bl-radio"><input type="radio" name="bl-valeur" checked={!deliveryExtras.withValue} onChange={() => setDeliveryExtras({ ...deliveryExtras, withValue: false })} />Sans</label>
                                </div>
                              </div>
                            </section>
                          </div>

                          <div className="bl-tabs">
                            {[
                              ["clients", "Clients"],
                              ["reglements", "Reglements"],
                              ["references", "References Pieces"],
                              ["finance", "Finance"],
                              ["capacites", "Capacites"],
                              ["commande", "Commande"],
                              ["adresse", "Adresse de Livraison"],
                              ["retenue", "Retenue"],
                            ].map(([key, label]) => (
                              <button key={key} type="button" className={documentTab === key ? "bl-tab bl-tab-active" : "bl-tab"} onClick={() => setDocumentTab(key)}>{label}</button>
                            ))}
                          </div>

                          <div className="bl-tab-body">
                            {documentTab === "clients" ? (
                              <div className="bl-tab-grid">
                                <div><span>Code</span><strong>{currentDocumentClient?.code ?? "-"}</strong></div>
                                <div><span>Raison sociale</span><strong>{currentDocumentClient?.companyName ?? "-"}</strong></div>
                                <div><span>Adresse</span><strong>{currentDocumentClient?.address ?? "-"}</strong></div>
                                <div><span>Ville / Region</span><strong>{[currentDocumentClient?.city, currentDocumentClient?.region].filter(Boolean).join(", ") || "-"}</strong></div>
                                <div><span>Telephone</span><strong>{currentDocumentClient?.phone ?? "-"}</strong></div>
                                <div><span>Matricule fiscal</span><strong>{currentDocumentClient?.taxRegistration ?? "-"}</strong></div>
                                <div><span>Solde actuel</span><strong>{currentDocumentClient ? money(currentDocumentClient.currentBalance) : money(0)}</strong></div>
                                <div><span>Limite de credit</span><strong>{currentDocumentClient ? money(currentDocumentClient.creditLimit) : money(0)}</strong></div>
                                <div><span>Encours restant</span><strong>{money(clientEncours)}</strong></div>
                                <div><span>Famille</span><strong>{currentDocumentClient?.familyLabel ?? "-"}</strong></div>
                              </div>
                            ) : null}
                            {documentTab === "reglements" ? (
                              <div className="bl-tab-table-wrap">
                                {clientPayments.length > 0 ? (
                                  <table className="bl-mini-table">
                                    <thead><tr><th>N&deg; reglement</th><th>Date</th><th>Mode</th><th>Montant</th><th>Notes</th></tr></thead>
                                    <tbody>
                                      {clientPayments.slice(0, 12).map((payment) => (
                                        <tr key={payment.id}>
                                          <td>{payment.paymentNumber}</td>
                                          <td>{new Date(payment.paymentDate).toLocaleDateString("fr-TN")}</td>
                                          <td>{payment.paymentMethodName}</td>
                                          <td>{money(payment.amount)}</td>
                                          <td>{payment.notes ?? "-"}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                ) : (
                                  <p className="bl-tab-empty">Aucun reglement enregistre pour ce client.</p>
                                )}
                              </div>
                            ) : null}
                            {documentTab === "references" ? (
                              <div className="bl-tab-grid">
                                <label className="bl-field"><span>N/Ref</span><input value={deliveryExtras.nRef} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, nRef: event.target.value })} /></label>
                                <label className="bl-field"><span>V/Ref</span><input value={deliveryExtras.vRef} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, vRef: event.target.value })} /></label>
                                {linkedDocuments.length > 0 ? (
                                  <div className="bl-linked-docs">
                                    <span className="bl-section-label">Documents lies</span>
                                    {linkedDocuments.map((link) => {
                                      const linkedId = link.sourceDocumentId === selectedDocumentId ? link.targetDocumentId : link.sourceDocumentId;
                                      const linkedRecord = businessDocuments.find((item) => item.id === linkedId);
                                      const linkedNumber = link.sourceDocumentId === selectedDocumentId ? link.targetDocumentNumber : link.sourceDocumentNumber;
                                      return (
                                        <div key={link.id} className="bl-linked-doc">
                                          <span>{linkedNumber}</span>
                                          <span>{link.linkType}</span>
                                          {linkedRecord ? <button type="button" onClick={() => loadDocumentIntoEditor(linkedRecord, "view")}>Ouvrir</button> : null}
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                            {documentTab === "finance" ? (
                              <div className="bl-finance">
                                <div className="bl-finance-totals">
                                  <div><span>Total Brut</span><strong>{money(documentGrossAmount)}</strong></div>
                                  <div><span>Total Remises</span><strong>{money(documentDiscountAmount)}</strong></div>
                                  <div><span>Total HT/VA</span><strong>{money(documentSubtotal)}</strong></div>
                                  <div><span>Total TVA</span><strong>{money(documentTaxAmount)}</strong></div>
                                  <div><span>Timbre</span><strong>{money(documentStampAmount)}</strong></div>
                                  <div><span>Total TTC</span><strong>{money(documentNetAmount)}</strong></div>
                                  {canSeeCostAndMargin ? (
                                    <>
                                      <div><span>Net Achat</span><strong>{money(documentCostAmount)}</strong></div>
                                      <div><span>Marge benef.</span><strong>{money(documentMarginAmount)}</strong></div>
                                      <div><span>Marge nette</span><strong>{documentMarginRate.toFixed(2)}%</strong></div>
                                    </>
                                  ) : null}
                                  <div><span>Taux TVA moyen</span><strong>{documentAverageTaxRate.toFixed(2)}%</strong></div>
                                </div>
                                <div className="bl-finance-tax">
                                  <table className="bl-mini-table">
                                    <thead><tr><th>Taux</th><th>Assiette HT/VA</th><th>Montant TVA</th></tr></thead>
                                    <tbody>
                                      {documentTaxBreakdown.map((row) => (
                                        <tr key={`bl-tax-${row.rate}`}><td>{row.rate.toFixed(0)}%</td><td>{money(row.baseAmount)}</td><td>{money(row.taxAmount)}</td></tr>
                                      ))}
                                      {documentTaxBreakdown.length === 0 ? <tr><td colSpan={3}>Aucune ligne taxable</td></tr> : null}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            ) : null}
                            {documentTab === "capacites" ? (
                              <div className="bl-tab-grid">
                                <div><span>Limite de credit</span><strong>{currentDocumentClient ? money(currentDocumentClient.creditLimit) : money(0)}</strong></div>
                                <div><span>Solde actuel</span><strong>{currentDocumentClient ? money(currentDocumentClient.currentBalance) : money(0)}</strong></div>
                                <div><span>Encours restant</span><strong>{money(clientEncours)}</strong></div>
                                <div><span>Depassement prevu apres BL</span><strong className={clientOvershootAfterBl > 0 ? "warning-text" : undefined}>{clientOvershootAfterBl > 0 ? money(clientOvershootAfterBl) : money(0)}</strong></div>
                                <div><span>Conditionnement / Unite</span><strong>{documentLineDiagnostics.find((line) => line.product)?.packaging ?? "-"}</strong></div>
                                <div><span>Delai de paiement</span><strong>{currentDocumentClient ? `${currentDocumentClient.paymentDueDays} jours` : "-"}</strong></div>
                                <div><span>Delai de livraison</span><strong>{currentDocumentClient ? `${currentDocumentClient.deliveryDueDays} jours` : "-"}</strong></div>
                              </div>
                            ) : null}
                            {documentTab === "commande" ? (
                              <div className="bl-tab-grid">
                                <label className="bl-field"><span>Commande N&deg;</span><input value={deliveryExtras.commandeNo} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, commandeNo: event.target.value })} /></label>
                                <div><span>Commande source</span><strong>{linkedOrderDocument?.sourceDocumentNumber ?? "-"}</strong></div>
                                <div><span>Devis source</span><strong>{linkedQuotationDocument?.sourceDocumentNumber ?? "-"}</strong></div>
                                <div><span>Facture generee</span><strong>{linkedInvoiceDocument?.targetDocumentNumber ?? "-"}</strong></div>
                                <div><span>Depot</span><strong>{currentDocumentWarehouse?.name ?? "-"}</strong></div>
                              </div>
                            ) : null}
                            {documentTab === "adresse" ? (
                              <div className="bl-tab-grid">
                                <label className="bl-field bl-field-wide"><span>Adresse de livraison</span><input value={deliveryExtras.adresseLivraison} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, adresseLivraison: event.target.value })} placeholder={currentDocumentClient?.address ?? "Adresse client par defaut"} /></label>
                                <div><span>Adresse client</span><strong>{currentDocumentClient?.address ?? "-"}</strong></div>
                                <div><span>Ville</span><strong>{currentDocumentClient?.city ?? "-"}</strong></div>
                                <div><span>Chauffeur</span><strong>{deliveryExtras.chauffeur || "-"}</strong></div>
                                <div><span>Vehicule</span><strong>{deliveryExtras.vehicule || "-"}</strong></div>
                              </div>
                            ) : null}
                            {documentTab === "retenue" ? (
                              <div className="bl-tab-grid">
                                <label className="bl-field"><span>Retenue (%)</span><input type="number" min="0" max="100" value={deliveryExtras.retenue} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, retenue: event.target.value })} /></label>
                                <div><span>Montant retenu</span><strong>{money(documentNetAmount * (Number(deliveryExtras.retenue || 0) / 100))}</strong></div>
                                <div><span>Net apres retenue</span><strong>{money(documentNetAmount * (1 - Number(deliveryExtras.retenue || 0) / 100))}</strong></div>
                              </div>
                            ) : null}
                          </div>

                          <div className="bl-transform-row">
                            <div className="bl-transform">
                              <span className="bl-section-label">Transformation</span>
                              <select value={deliveryExtras.generateTarget} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, generateTarget: event.target.value })}>
                                <option value="SALES_INVOICE">Generer une Facture</option>
                                <option value="DELIVERY_NOTE">Generer un BL</option>
                              </select>
                              <span className="bl-transform-num">Facture N&deg;: {linkedInvoiceDocument?.targetDocumentNumber ?? "-"}</span>
                              <button
                                className="bl-btn bl-btn-small"
                                type="button"
                                disabled={!(selectedDocument && selectedDocument.type === "DELIVERY_NOTE" && selectedDocument.status === "VALIDATED")}
                                onClick={() => void mutate(async () => {
                                  const generated = await api.generateBusinessDocument(selectedDocumentId, deliveryExtras.generateTarget);
                                  loadDocumentIntoEditor(generated);
                                }, "Facture generee", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])}
                              >
                                <Icon name="invoice" />Generer
                              </button>
                            </div>
                            <div className="bl-global-discounts">
                              <span className="bl-section-label">Remises globales</span>
                              <label className="bl-field bl-field-inline"><span>Fourniture</span><input type="number" value={deliveryExtras.remiseFourniture} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, remiseFourniture: event.target.value })} /></label>
                              <label className="bl-field bl-field-inline"><span>Para</span><input type="number" value={deliveryExtras.remisePara} disabled={documentEntryLocked} onChange={(event) => setDeliveryExtras({ ...deliveryExtras, remisePara: event.target.value })} /></label>
                            </div>
                          </div>

                          <section className="bl-lines">
                            <header className="bl-lines-head">
                              <h3>Lignes Articles</h3>
                              <div className="bl-lines-search">
                                <Icon name="search" />
                                <input
                                  value={blSearch}
                                  onChange={(event) => setBlSearch(event.target.value)}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                      event.preventDefault();
                                      addProductFromBlSearch();
                                    }
                                    if (event.key === "Escape") {
                                      setBlSearch("");
                                    }
                                  }}
                                  placeholder="Rechercher article (code, designation, code-barres...)"
                                />
                                {blSearch.trim().length > 0 ? (() => {
                                  const term = blSearch.trim().toLowerCase();
                                  const matches = products
                                    .filter((item) => item.code.toLowerCase().includes(term) || (item.barcode && item.barcode.toLowerCase().includes(term)) || item.name.toLowerCase().includes(term))
                                    .slice(0, 8);
                                  return matches.length > 0 ? (
                                    <div className="bl-search-drop">
                                      {matches.map((item) => (
                                        <button key={item.id} type="button" onClick={() => { setBlSearch(item.code); addProductFromBlSearch(); }}>
                                          <span className="bl-search-code">{item.code}</span>
                                          <span className="bl-search-name">{item.name}</span>
                                          <span className="bl-search-stock">{item.totalStock}</span>
                                        </button>
                                      ))}
                                    </div>
                                  ) : null;
                                })() : null}
                              </div>
                              <button className="bl-btn bl-btn-add" type="button" disabled={documentEntryLocked} onClick={() => openProductSelector(Math.max(documentForm.lines.length - 1, 0))}><Icon name="add-line" />Ajouter (F3)</button>
                              <button className="bl-btn" type="button" disabled={documentEntryLocked || documentForm.lines.length <= 1} onClick={removeSelectedDocumentLine}><Icon name="remove-line" />Retirer</button>
                            </header>
                            <div className="bl-lines-table-wrap">
                              <table className="bl-lines-table">
                                <thead>
                                  <tr>
                                    <th>#</th>
                                    <th>Code Article</th>
                                    <th>Code a Barre</th>
                                    <th className="bl-col-designation">Designation</th>
                                    <th>Depot</th>
                                    <th>Qte/Grp.</th>
                                    <th>Grp.</th>
                                    <th>Quantite</th>
                                    <th>En Stock</th>
                                    <th>Prix U. HT</th>
                                    <th>Remise</th>
                                    <th>Total HT</th>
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
                                    const lineTotal = Math.max(quantity * unitPrice - discount, 0);
                                    return (
                                      <tr key={`bl-line-${index}`} className={`${selectedDocumentLineIndex === index ? "table-row-active" : ""}${diagnostics?.stockShortage ? " table-row-warning" : ""}`} onClick={() => setSelectedDocumentLineIndex(index)}>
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
                                          </div>
                                        </td>
                                        <td className="bl-cell-barcode">{product?.barcode ?? "-"}</td>
                                        <td>
                                          <div className="line-designation">
                                            <strong>{product ? product.name : "-"}</strong>
                                            <span>{product ? `${diagnostics?.packaging ?? product.unitLabel}  |  Stock total: ${product.totalStock}` : "Aucun article selectionne"}</span>
                                          </div>
                                        </td>
                                        <td>{currentDocumentWarehouse?.code ?? "-"}</td>
                                        <td>{diagnostics?.packaging ?? "-"}</td>
                                        <td>1</td>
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
                                        <td><span className={diagnostics?.stockShortage ? "warning-text" : undefined}>{diagnostics?.availableStock ?? 0}</span></td>
                                        <td>
                                          <input
                                            className="dense-qty-input"
                                            disabled={documentEntryLocked}
                                            type="number"
                                            value={line.unitPrice}
                                            onFocus={() => setSelectedDocumentLineIndex(index)}
                                            onChange={(event) => updateDocumentLine(index, "unitPrice", event.target.value)}
                                            onKeyDown={(event) => {
                                              if (event.key === "Enter") {
                                                event.preventDefault();
                                                focusDocumentQuantity(index);
                                              }
                                            }}
                                          />
                                        </td>
                                        <td>
                                          <input
                                            className="dense-qty-input"
                                            disabled={documentEntryLocked}
                                            type="number"
                                            value={line.discountAmount}
                                            onFocus={() => setSelectedDocumentLineIndex(index)}
                                            onChange={(event) => updateDocumentLine(index, "discountAmount", event.target.value)}
                                            onKeyDown={(event) => {
                                              if (event.key === "Enter") {
                                                event.preventDefault();
                                                commitDocumentLine(index);
                                              }
                                            }}
                                          />
                                        </td>
                                        <td className="bl-cell-total">{money(lineTotal)}</td>
                                        <td>
                                          {documentForm.lines.length > 1 ? <button className="button ghost compact-button" disabled={documentEntryLocked} type="button" onClick={(event) => { event.stopPropagation(); setDocumentForm({ ...documentForm, lines: documentForm.lines.filter((_, lineIndex) => lineIndex !== index) }); }}>X</button> : null}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                            {documentLineDiagnostics.some((line) => line.stockShortage) ? (
                              <p className="bl-lines-warning">Stock insuffisant dans le depot selectionne. Validation bloquee tant que les quantites depassent le stock disponible.</p>
                            ) : null}
                          </section>

                          <label className="bl-field bl-comment">
                            <span>Commentaire</span>
                            <textarea disabled={documentEntryLocked} value={documentForm.notes} onChange={(event) => setDocumentForm({ ...documentForm, notes: event.target.value })} rows={2} />
                          </label>

                          <footer className="bl-summary">
                            <div><span>Total Lignes</span><strong>{documentDistinctProducts}</strong></div>
                            <div><span>Total Quantite</span><strong>{documentTotalQuantity}</strong></div>
                            <div><span>Total HT</span><strong>{money(documentSubtotal)}</strong></div>
                            <div><span>TVA</span><strong>{money(documentTaxAmount)}</strong></div>
                            <div><span>Net a payer</span><strong>{money(documentNetAmount)}</strong></div>
                            {documentShortageCount > 0 ? <div className="bl-summary-warn"><span>Ruptures</span><strong>{documentShortageCount}</strong></div> : null}
                          </footer>
                        </section>
                      </>
