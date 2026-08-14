function ProductEditor(props) {
  _s();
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
    onError
  } = props;
  const [productForm2, setProductForm] = useState(() => product ? mapProductToForm(product) : { ...emptyProduct });
  const [productFormErrors, setProductFormErrors2] = useState({});
  const [productTab, setProductTab] = useState("tarifs");
  const [productRemiseAchatMode, setProductRemiseAchatMode] = useState("prix_fixe");
  const [productRemiseVenteMode, setProductRemiseVenteMode] = useState("prix_fixe");
  const editingProductId = product?.id ?? null;
  const currentEditingProduct = product;
  const currentEditingProductCategoryName = productForm2.categoryId ? categories.find((item) => item.id === productForm2.categoryId)?.name ?? "-" : "-";
  const currentProductStockLevels = currentEditingProduct ? stockLevels.filter((item) => item.productId === currentEditingProduct.id) : [];
  const currentProductReserved = currentProductStockLevels.reduce((sum, item) => sum + (item.reservedQuantity || 0), 0);
  const currentProductTotalStock = currentEditingProduct?.totalStock ?? 0;
  const currentProductAvailable = Math.max(0, currentProductTotalStock - currentProductReserved);
  const currentProductDefaultWarehouse = warehouses.length > 0 ? warehouses[0]?.name : "-";
  function validateProductForm() {
    const errors = {};
    const code = productForm2.code.trim();
    const name = productForm2.name.trim();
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
    if (!productForm2.categoryId) {
      errors.categoryId = "Veuillez choisir une categorie.";
    }
    const purchasePrice = Number(productForm2.purchasePrice);
    const wholesalePrice = Number(productForm2.wholesalePrice);
    const retailPrice = Number(productForm2.retailPrice);
    const reorderPoint = Number(productForm2.reorderPoint);
    const taxRate = Number(productForm2.taxRate);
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
    setProductFormErrors2(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      onError("Veuillez corriger les champs surlignes avant d'enregistrer.");
      return;
    }
    const payload = {
      ...productForm2,
      code: productForm2.code.trim(),
      name: productForm2.name.trim(),
      barcode: productForm2.barcode.trim() || null,
      description: productForm2.description.trim() || null,
      packagingFormat: productForm2.packagingFormat.trim() || null,
      purchasePrice: Number(productForm2.purchasePrice),
      wholesalePrice: Number(productForm2.wholesalePrice),
      retailPrice: Number(productForm2.retailPrice),
      reorderPoint: Number(productForm2.reorderPoint),
      taxRate: Number(productForm2.taxRate)
    };
    editingProductId ? await api.updateProduct(editingProductId, payload) : await api.createProduct(payload);
    closeProductEditor();
  }
  return /* @__PURE__ */ jsxDEV("section", { className: "route-page-shell", children: /* @__PURE__ */ jsxDEV("div", { className: `route-page-panel workspace-modal workspace-modal-wide floating-workspace-panel product-editor-window ${isProductReadOnlyView ? "read-only-editor-window" : ""}`, style: floatingStyle, onMouseDown: onPanelMouseDown, children: [
    /* @__PURE__ */ jsxDEV("div", { className: "modal-header floating-window-header", onMouseDown: (event) => onHeaderMouseDown(event), children: [
      /* @__PURE__ */ jsxDEV("div", { className: "product-header-brand", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "product-header-icon", children: /* @__PURE__ */ jsxDEV(Icon, { name: "products" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 905,
          columnNumber: 63
        }, this) }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 905,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("div", { children: [
          /* @__PURE__ */ jsxDEV("p", { className: "eyebrow", children: "Produit" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 906,
            columnNumber: 30
          }, this),
          /* @__PURE__ */ jsxDEV("h3", { children: isProductReadOnlyView ? `Fiche article ${productForm2.code || ""}` : editingProductId ? `Modif article ${productForm2.code || ""}` : "Nv Article" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 906,
            columnNumber: 64
          }, this)
        ] }, void 0, true, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 906,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 904,
        columnNumber: 23
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "toolbar-icon", type: "button", onClick: closeProductEditor, children: /* @__PURE__ */ jsxDEV(Icon, { name: "close" }, void 0, false, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 908,
        columnNumber: 97
      }, this) }, void 0, false, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 908,
        columnNumber: 23
      }, this)
    ] }, void 0, true, {
      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
      lineNumber: 903,
      columnNumber: 21
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "record-toolbar", children: [
      /* @__PURE__ */ jsxDEV("button", { className: "product-toolbar-action", type: "button", title: "Nouveau article", onClick: () => openProductEditor(), children: [
        /* @__PURE__ */ jsxDEV(Icon, { name: "new" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 911,
          columnNumber: 135
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: "Nouveau" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 911,
          columnNumber: 153
        }, this)
      ] }, void 0, true, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 911,
        columnNumber: 23
      }, this),
      isProductReadOnlyView ? /* @__PURE__ */ jsxDEV("button", { className: "product-toolbar-action", type: "button", title: "Modifier article", onClick: () => {
        const product2 = product2;
        if (product2) {
          openProductEditor(product2);
        }
      }, children: [
        /* @__PURE__ */ jsxDEV(Icon, { name: "edit" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 918,
          columnNumber: 4
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: "Modifier" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 918,
          columnNumber: 23
        }, this)
      ] }, void 0, true, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 913,
        columnNumber: 1
      }, this) : /* @__PURE__ */ jsxDEV("button", { className: "product-toolbar-save", type: "button", title: "Enregistrer article", onClick: () => void mutate(() => saveProductForm(), "Article enregistre"), children: [
        /* @__PURE__ */ jsxDEV(Icon, { name: "save" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 920,
          columnNumber: 151
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: "Enregistrer" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 920,
          columnNumber: 170
        }, this)
      ] }, void 0, true, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 920,
        columnNumber: 1
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "record-toolbar-title", children: isProductReadOnlyView ? "Consultation article" : "Fiche article" }, void 0, false, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 922,
        columnNumber: 23
      }, this),
      /* @__PURE__ */ jsxDEV("button", { className: "product-more-actions", type: "button", title: "Plus d'actions", children: [
        /* @__PURE__ */ jsxDEV("span", { children: "plus d'actions" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 923,
          columnNumber: 99
        }, this),
        /* @__PURE__ */ jsxDEV(Icon, { name: "chevron-down" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 923,
          columnNumber: 126
        }, this)
      ] }, void 0, true, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 923,
        columnNumber: 23
      }, this)
    ] }, void 0, true, {
      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
      lineNumber: 910,
      columnNumber: 21
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "product-editor-body", children: [
      isProductReadOnlyView ? /* @__PURE__ */ jsxDEV("div", { className: "read-only-banner", children: "Mode consultation. Utilisez Modifier pour changer cette fiche article." }, void 0, false, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 926,
        columnNumber: 44
      }, this) : null,
      /* @__PURE__ */ jsxDEV("div", { className: "product-summary-cards", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "product-summary-card", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "product-summary-icon", children: /* @__PURE__ */ jsxDEV(Icon, { name: "products" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 928,
            columnNumber: 100
          }, this) }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 928,
            columnNumber: 61
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: "Code" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 928,
            columnNumber: 130
          }, this),
          /* @__PURE__ */ jsxDEV("strong", { children: productForm2.code || "—" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 928,
            columnNumber: 147
          }, this)
        ] }, void 0, true, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 928,
          columnNumber: 23
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "product-summary-card", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "product-summary-icon", children: /* @__PURE__ */ jsxDEV(Icon, { name: "barcode" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 929,
            columnNumber: 100
          }, this) }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 929,
            columnNumber: 61
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: "Code-barres" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 929,
            columnNumber: 129
          }, this),
          /* @__PURE__ */ jsxDEV("strong", { children: productForm2.barcode || "—" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 929,
            columnNumber: 153
          }, this)
        ] }, void 0, true, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 929,
          columnNumber: 23
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "product-summary-card", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "product-summary-icon", children: /* @__PURE__ */ jsxDEV(Icon, { name: "payments" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 930,
            columnNumber: 100
          }, this) }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 930,
            columnNumber: 61
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: "Prix Vente" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 930,
            columnNumber: 130
          }, this),
          /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.wholesalePrice || 0) * (1 + Number(productForm2.taxRate || 0) / 100)) }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 930,
            columnNumber: 153
          }, this)
        ] }, void 0, true, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 930,
          columnNumber: 23
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "product-summary-card", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "product-summary-icon", children: /* @__PURE__ */ jsxDEV(Icon, { name: "tax" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 931,
            columnNumber: 100
          }, this) }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 931,
            columnNumber: 61
          }, this),
          /* @__PURE__ */ jsxDEV("span", { children: "TVA" }, void 0, false, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 931,
            columnNumber: 125
          }, this),
          /* @__PURE__ */ jsxDEV("strong", { children: [
            Number(productForm2.taxRate || 0),
            "%"
          ] }, void 0, true, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 931,
            columnNumber: 141
          }, this)
        ] }, void 0, true, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 931,
          columnNumber: 23
        }, this)
      ] }, void 0, true, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 927,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "product-layout", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "product-col-main", children: [
          /* @__PURE__ */ jsxDEV("div", { className: "product-identity-grid", children: [
            /* @__PURE__ */ jsxDEV("label", { className: `field compact-field product-field-primary ${productFormErrors.code ? "has-error" : ""}`, children: [
              /* @__PURE__ */ jsxDEV("span", { children: [
                "Code ",
                /* @__PURE__ */ jsxDEV("em", { className: "required-marker", "aria-hidden": "true", children: "*" }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 937,
                  columnNumber: 40
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 937,
                columnNumber: 29
              }, this),
              /* @__PURE__ */ jsxDEV("input", { value: productForm2.code, onChange: (event) => {
                setProductForm({ ...productForm2, code: event.target.value });
                if (productFormErrors.code) setProductFormErrors2({ ...productFormErrors, code: void 0 });
              } }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 938,
                columnNumber: 29
              }, this),
              productFormErrors.code ? /* @__PURE__ */ jsxDEV("small", { className: "field-error", children: productFormErrors.code }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 939,
                columnNumber: 53
              }, this) : null
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 936,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("label", { className: `field compact-field product-field-primary field-span-4 ${productFormErrors.name ? "has-error" : ""}`, children: [
              /* @__PURE__ */ jsxDEV("span", { children: [
                "Designation ",
                /* @__PURE__ */ jsxDEV("em", { className: "required-marker", "aria-hidden": "true", children: "*" }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 942,
                  columnNumber: 47
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 942,
                columnNumber: 29
              }, this),
              /* @__PURE__ */ jsxDEV("input", { value: productForm2.name, onChange: (event) => {
                setProductForm({ ...productForm2, name: event.target.value });
                if (productFormErrors.name) setProductFormErrors2({ ...productFormErrors, name: void 0 });
              } }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 943,
                columnNumber: 29
              }, this),
              productFormErrors.name ? /* @__PURE__ */ jsxDEV("small", { className: "field-error", children: productFormErrors.name }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 944,
                columnNumber: 53
              }, this) : null
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 941,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Nature" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 946,
                columnNumber: 66
              }, this),
              /* @__PURE__ */ jsxDEV("select", { value: "BIEN", onChange: () => void 0, children: [
                /* @__PURE__ */ jsxDEV("option", { value: "BIEN", children: "Bien" }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 946,
                  columnNumber: 130
                }, this),
                /* @__PURE__ */ jsxDEV("option", { value: "SERVICE", children: "Service" }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 946,
                  columnNumber: 164
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 946,
                columnNumber: 85
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 946,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("label", { className: `field compact-field ${productFormErrors.categoryId ? "has-error" : ""}`, children: [
              /* @__PURE__ */ jsxDEV("span", { children: [
                "G. Famille ",
                /* @__PURE__ */ jsxDEV("em", { className: "required-marker", "aria-hidden": "true", children: "*" }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 948,
                  columnNumber: 46
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 948,
                columnNumber: 29
              }, this),
              /* @__PURE__ */ jsxDEV("select", { value: productForm2.categoryId, onChange: (event) => {
                setProductForm({ ...productForm2, categoryId: event.target.value });
                if (productFormErrors.categoryId) setProductFormErrors2({ ...productFormErrors, categoryId: void 0 });
              }, children: [
                /* @__PURE__ */ jsxDEV("option", { value: "", children: "Choisir" }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 949,
                  columnNumber: 251
                }, this),
                categories.map((item) => /* @__PURE__ */ jsxDEV("option", { value: item.id, children: item.name }, item.id, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 949,
                  columnNumber: 308
                }, this))
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 949,
                columnNumber: 29
              }, this),
              productFormErrors.categoryId ? /* @__PURE__ */ jsxDEV("small", { className: "field-error", children: productFormErrors.categoryId }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 950,
                columnNumber: 59
              }, this) : null
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 947,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-readonly-value", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Famille" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 952,
                columnNumber: 67
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: currentEditingProductCategoryName }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 952,
                columnNumber: 87
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 952,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-readonly-value", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "S. Famille" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 953,
                columnNumber: 67
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: "-" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 953,
                columnNumber: 90
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 953,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Unite" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 954,
                columnNumber: 66
              }, this),
              /* @__PURE__ */ jsxDEV("input", { value: productForm2.unitLabel, onChange: (event) => setProductForm({ ...productForm2, unitLabel: event.target.value }) }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 954,
                columnNumber: 84
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 954,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Conditionnement" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 955,
                columnNumber: 66
              }, this),
              /* @__PURE__ */ jsxDEV("input", { value: productForm2.packagingFormat, onChange: (event) => setProductForm({ ...productForm2, packagingFormat: event.target.value }) }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 955,
                columnNumber: 94
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 955,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Code-barres" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 956,
                columnNumber: 66
              }, this),
              /* @__PURE__ */ jsxDEV("input", { value: productForm2.barcode, onChange: (event) => setProductForm({ ...productForm2, barcode: event.target.value }) }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 956,
                columnNumber: 90
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 956,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-readonly-value", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Stock depot" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 957,
                columnNumber: 67
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: currentProductTotalStock }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 957,
                columnNumber: 91
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 957,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-readonly-value", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Depot par defaut" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 958,
                columnNumber: 67
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: currentProductDefaultWarehouse }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 958,
                columnNumber: 96
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 958,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-readonly-value", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Etat" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 959,
                columnNumber: 67
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: productForm2.isActive ? "Actif" : "Inactif" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 959,
                columnNumber: 84
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 959,
              columnNumber: 27
            }, this)
          ] }, void 0, true, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 935,
            columnNumber: 25
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "product-tab-strip", role: "tablist", children: [
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: productTab === "tarifs" ? "active" : "", onClick: () => setProductTab("tarifs"), children: [
              /* @__PURE__ */ jsxDEV(Icon, { name: "tax" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 962,
                columnNumber: 131
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Tarifs" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 962,
                columnNumber: 149
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 962,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: productTab === "complement" ? "active" : "", onClick: () => setProductTab("complement"), children: [
              /* @__PURE__ */ jsxDEV(Icon, { name: "add-line" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 963,
                columnNumber: 139
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Complement" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 963,
                columnNumber: 162
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 963,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: productTab === "notes" ? "active" : "", onClick: () => setProductTab("notes"), children: [
              /* @__PURE__ */ jsxDEV(Icon, { name: "documents" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 964,
                columnNumber: 129
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Notes" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 964,
                columnNumber: 153
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 964,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: productTab === "fournisseurs" ? "active" : "", onClick: () => setProductTab("fournisseurs"), children: [
              /* @__PURE__ */ jsxDEV(Icon, { name: "suppliers" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 965,
                columnNumber: 143
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Fournisseurs" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 965,
                columnNumber: 167
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 965,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: productTab === "champs" ? "active" : "", onClick: () => setProductTab("champs"), children: [
              /* @__PURE__ */ jsxDEV(Icon, { name: "edit" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 966,
                columnNumber: 131
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Champs libres" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 966,
                columnNumber: 150
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 966,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: productTab === "fichiers" ? "active" : "", onClick: () => setProductTab("fichiers"), children: [
              /* @__PURE__ */ jsxDEV(Icon, { name: "paperclip" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 967,
                columnNumber: 135
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Fichiers" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 967,
                columnNumber: 159
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 967,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: productTab === "historique" ? "active" : "", onClick: () => setProductTab("historique"), children: [
              /* @__PURE__ */ jsxDEV(Icon, { name: "history" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 968,
                columnNumber: 139
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Historique" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 968,
                columnNumber: 161
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 968,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("button", { type: "button", className: productTab === "commentaires" ? "active" : "", onClick: () => setProductTab("commentaires"), children: [
              /* @__PURE__ */ jsxDEV(Icon, { name: "message" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 969,
                columnNumber: 143
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Commentaires" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 969,
                columnNumber: 165
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 969,
              columnNumber: 27
            }, this)
          ] }, void 0, true, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 961,
            columnNumber: 45
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "product-tab-content", children: [
            productTab === "tarifs" ? /* @__PURE__ */ jsxDEV("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: /* @__PURE__ */ jsxDEV("div", { className: "product-tarif-workspace", children: [
              /* @__PURE__ */ jsxDEV("div", { className: "product-tarif-main", children: [
                /* @__PURE__ */ jsxDEV("div", { className: "product-tarif-sections", children: [
                  /* @__PURE__ */ jsxDEV("div", { className: "product-tarif-section", children: [
                    /* @__PURE__ */ jsxDEV("h4", { className: "product-tarif-section-title", children: "Prix d'achat" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 978,
                      columnNumber: 35
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-tarif-grid", children: [
                      /* @__PURE__ */ jsxDEV("label", { className: `field compact-field ${productFormErrors.purchasePrice ? "has-error" : ""}`, children: [
                        /* @__PURE__ */ jsxDEV("span", { children: [
                          "Prix A HT ",
                          /* @__PURE__ */ jsxDEV("em", { className: "required-marker", "aria-hidden": "true", children: "*" }, void 0, false, {
                            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                            lineNumber: 981,
                            columnNumber: 55
                          }, this)
                        ] }, void 0, true, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 981,
                          columnNumber: 39
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { type: "number", min: "0", step: "0.001", value: productForm2.purchasePrice, onChange: (event) => {
                          setProductForm({ ...productForm2, purchasePrice: event.target.value });
                          if (productFormErrors.purchasePrice) setProductFormErrors2({ ...productFormErrors, purchasePrice: void 0 });
                        } }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 982,
                          columnNumber: 39
                        }, this),
                        productFormErrors.purchasePrice ? /* @__PURE__ */ jsxDEV("small", { className: "field-error", children: productFormErrors.purchasePrice }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 983,
                          columnNumber: 72
                        }, this) : null
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 980,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "Prix A 2 HT" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 985,
                          columnNumber: 76
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { readOnly: true, value: "—", title: "Non pris en charge" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 985,
                          columnNumber: 100
                        }, this)
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 985,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "Prix A 3 HT" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 986,
                          columnNumber: 76
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { readOnly: true, value: "—", title: "Non pris en charge" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 986,
                          columnNumber: 100
                        }, this)
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 986,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "PMP" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 987,
                          columnNumber: 76
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { readOnly: true, value: "—", title: "Non pris en charge" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 987,
                          columnNumber: 92
                        }, this)
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 987,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "Fodec" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 988,
                          columnNumber: 76
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { readOnly: true, value: "—", title: "Non pris en charge" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 988,
                          columnNumber: 94
                        }, this)
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 988,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "TVA Achat (%)" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 989,
                          columnNumber: 76
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { readOnly: true, value: Number(productForm2.taxRate || 0) }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 989,
                          columnNumber: 102
                        }, this)
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 989,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "Prix A TTC" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 990,
                          columnNumber: 76
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { readOnly: true, value: money(Number(productForm2.purchasePrice || 0) * (1 + Number(productForm2.taxRate || 0) / 100)) }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 990,
                          columnNumber: 99
                        }, this)
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 990,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "Prix A 2 TTC" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 991,
                          columnNumber: 76
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { readOnly: true, value: "—", title: "Non pris en charge" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 991,
                          columnNumber: 101
                        }, this)
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 991,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "Prix A 3 TTC" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 992,
                          columnNumber: 76
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { readOnly: true, value: "—", title: "Non pris en charge" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 992,
                          columnNumber: 101
                        }, this)
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 992,
                        columnNumber: 37
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 979,
                      columnNumber: 35
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 977,
                    columnNumber: 33
                  }, this),
                  /* @__PURE__ */ jsxDEV("div", { className: "product-tarif-section", children: [
                    /* @__PURE__ */ jsxDEV("h4", { className: "product-tarif-section-title", children: "Prix de vente" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 996,
                      columnNumber: 35
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-tarif-grid", children: [
                      /* @__PURE__ */ jsxDEV("label", { className: `field compact-field ${productFormErrors.wholesalePrice ? "has-error" : ""}`, children: [
                        /* @__PURE__ */ jsxDEV("span", { children: [
                          "Prix Vente HT (grossiste) ",
                          /* @__PURE__ */ jsxDEV("em", { className: "required-marker", "aria-hidden": "true", children: "*" }, void 0, false, {
                            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                            lineNumber: 999,
                            columnNumber: 71
                          }, this)
                        ] }, void 0, true, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 999,
                          columnNumber: 39
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { type: "number", min: "0", step: "0.001", value: productForm2.wholesalePrice, onChange: (event) => {
                          setProductForm({ ...productForm2, wholesalePrice: event.target.value });
                          if (productFormErrors.wholesalePrice) setProductFormErrors2({ ...productFormErrors, wholesalePrice: void 0 });
                        } }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1e3,
                          columnNumber: 39
                        }, this),
                        productFormErrors.wholesalePrice ? /* @__PURE__ */ jsxDEV("small", { className: "field-error", children: productFormErrors.wholesalePrice }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1001,
                          columnNumber: 73
                        }, this) : null
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 998,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: `field compact-field ${productFormErrors.retailPrice ? "has-error" : ""}`, children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "Prix Retail (detail)" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1004,
                          columnNumber: 39
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { type: "number", min: "0", step: "0.001", value: productForm2.retailPrice, onChange: (event) => {
                          setProductForm({ ...productForm2, retailPrice: event.target.value });
                          if (productFormErrors.retailPrice) setProductFormErrors2({ ...productFormErrors, retailPrice: void 0 });
                        } }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1005,
                          columnNumber: 39
                        }, this),
                        productFormErrors.retailPrice ? /* @__PURE__ */ jsxDEV("small", { className: "field-error", children: productFormErrors.retailPrice }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1006,
                          columnNumber: 70
                        }, this) : null
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1003,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: `field compact-field ${productFormErrors.taxRate ? "has-error" : ""}`, children: [
                        /* @__PURE__ */ jsxDEV("span", { children: "TVA Vente (%)" }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1009,
                          columnNumber: 39
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { type: "number", min: "0", max: "100", step: "0.01", value: productForm2.taxRate, onChange: (event) => {
                          setProductForm({ ...productForm2, taxRate: event.target.value });
                          if (productFormErrors.taxRate) setProductFormErrors2({ ...productFormErrors, taxRate: void 0 });
                        } }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1010,
                          columnNumber: 39
                        }, this),
                        productFormErrors.taxRate ? /* @__PURE__ */ jsxDEV("small", { className: "field-error", children: productFormErrors.taxRate }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1011,
                          columnNumber: 66
                        }, this) : null
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1008,
                        columnNumber: 37
                      }, this),
                      /* @__PURE__ */ jsxDEV("label", { className: `field compact-field ${productFormErrors.reorderPoint ? "has-error" : ""}`, children: [
                        /* @__PURE__ */ jsxDEV("span", { children: [
                          "Seuil alerte ",
                          /* @__PURE__ */ jsxDEV("em", { className: "required-marker", "aria-hidden": "true", children: "*" }, void 0, false, {
                            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                            lineNumber: 1014,
                            columnNumber: 58
                          }, this)
                        ] }, void 0, true, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1014,
                          columnNumber: 39
                        }, this),
                        /* @__PURE__ */ jsxDEV("input", { type: "number", min: "0", step: "1", value: productForm2.reorderPoint, onChange: (event) => {
                          setProductForm({ ...productForm2, reorderPoint: event.target.value });
                          if (productFormErrors.reorderPoint) setProductFormErrors2({ ...productFormErrors, reorderPoint: void 0 });
                        } }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1015,
                          columnNumber: 39
                        }, this),
                        productFormErrors.reorderPoint ? /* @__PURE__ */ jsxDEV("small", { className: "field-error", children: productFormErrors.reorderPoint }, void 0, false, {
                          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                          lineNumber: 1016,
                          columnNumber: 71
                        }, this) : null
                      ] }, void 0, true, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1013,
                        columnNumber: 37
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 997,
                      columnNumber: 35
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 995,
                    columnNumber: 33
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 976,
                  columnNumber: 33
                }, this),
                /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-columns", children: [
                  /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-column", children: [
                    /* @__PURE__ */ jsxDEV("h4", { className: "product-tarif-section-title", children: "Normal (grossiste)" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1023,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Base calcul" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1024,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: "Prix achat" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1024,
                        columnNumber: 98
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1024,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Prix achat" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1025,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.purchasePrice || 0)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1025,
                        columnNumber: 97
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1025,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Marge %" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1026,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: Number(productForm2.wholesalePrice || 0) > 0 ? `${Math.max((Number(productForm2.wholesalePrice || 0) - Number(productForm2.purchasePrice || 0)) / Math.max(Number(productForm2.wholesalePrice || 1), 1) * 100, 0).toFixed(2)} %` : "0 %" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1026,
                        columnNumber: 94
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1026,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Marge" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1027,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Math.max(Number(productForm2.wholesalePrice || 0) - Number(productForm2.purchasePrice || 0), 0)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1027,
                        columnNumber: 92
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1027,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Prix V.H" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1028,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.wholesalePrice || 0)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1028,
                        columnNumber: 95
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1028,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Prix Vente" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1029,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.wholesalePrice || 0)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1029,
                        columnNumber: 97
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1029,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Prix V TTC" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1030,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.wholesalePrice || 0) * (1 + Number(productForm2.taxRate || 0) / 100)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1030,
                        columnNumber: 97
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1030,
                      columnNumber: 37
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1022,
                    columnNumber: 35
                  }, this),
                  /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-column", children: [
                    /* @__PURE__ */ jsxDEV("h4", { className: "product-tarif-section-title", children: "Revendeur (detail)" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1033,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Base calcul" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1034,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: "Prix achat" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1034,
                        columnNumber: 98
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1034,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Prix achat" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1035,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.purchasePrice || 0)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1035,
                        columnNumber: 97
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1035,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Marge %" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1036,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: Number(productForm2.retailPrice || 0) > 0 ? `${Math.max((Number(productForm2.retailPrice || 0) - Number(productForm2.purchasePrice || 0)) / Math.max(Number(productForm2.retailPrice || 1), 1) * 100, 0).toFixed(2)} %` : "0 %" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1036,
                        columnNumber: 94
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1036,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Marge" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1037,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Math.max(Number(productForm2.retailPrice || 0) - Number(productForm2.purchasePrice || 0), 0)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1037,
                        columnNumber: 92
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1037,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Prix V.H" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1038,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.retailPrice || 0)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1038,
                        columnNumber: 95
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1038,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Prix Vente" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1039,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.retailPrice || 0)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1039,
                        columnNumber: 97
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1039,
                      columnNumber: 37
                    }, this),
                    /* @__PURE__ */ jsxDEV("div", { className: "product-pricing-row", children: [
                      /* @__PURE__ */ jsxDEV("span", { children: "Prix V TTC" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1040,
                        columnNumber: 74
                      }, this),
                      /* @__PURE__ */ jsxDEV("strong", { children: money(Number(productForm2.retailPrice || 0) * (1 + Number(productForm2.taxRate || 0) / 100)) }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1040,
                        columnNumber: 97
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1040,
                      columnNumber: 37
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1032,
                    columnNumber: 35
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1021,
                  columnNumber: 33
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 975,
                columnNumber: 33
              }, this),
              /* @__PURE__ */ jsxDEV("div", { className: "product-remise-side", children: [
                /* @__PURE__ */ jsxDEV("div", { className: "product-remise-block", children: [
                  /* @__PURE__ */ jsxDEV("h4", { className: "product-tarif-section-title", children: "Remise achat" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1046,
                    columnNumber: 37
                  }, this),
                  /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                    /* @__PURE__ */ jsxDEV("span", { children: "Mode" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1048,
                      columnNumber: 39
                    }, this),
                    /* @__PURE__ */ jsxDEV("select", { value: productRemiseAchatMode, onChange: (event) => setProductRemiseAchatMode(event.target.value), children: [
                      /* @__PURE__ */ jsxDEV("option", { value: "prix_fixe", children: "Prix fixe" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1050,
                        columnNumber: 41
                      }, this),
                      /* @__PURE__ */ jsxDEV("option", { value: "taux_plafond", children: "Taux plafond" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1051,
                        columnNumber: 41
                      }, this),
                      /* @__PURE__ */ jsxDEV("option", { value: "grille", children: "Grille de remise" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1052,
                        columnNumber: 41
                      }, this),
                      /* @__PURE__ */ jsxDEV("option", { value: "par_fournisseur", children: "Par fournisseur" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1053,
                        columnNumber: 41
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1049,
                      columnNumber: 39
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1047,
                    columnNumber: 37
                  }, this),
                  productRemiseAchatMode === "prix_fixe" ? /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                    /* @__PURE__ */ jsxDEV("span", { children: "Prix fixe (DT)" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1056,
                      columnNumber: 114
                    }, this),
                    /* @__PURE__ */ jsxDEV("input", { value: "", onChange: () => void 0, placeholder: "Non configure" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1056,
                      columnNumber: 141
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1056,
                    columnNumber: 75
                  }, this) : null,
                  productRemiseAchatMode === "taux_plafond" ? /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                    /* @__PURE__ */ jsxDEV("span", { children: "Taux plafond (%)" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1057,
                      columnNumber: 117
                    }, this),
                    /* @__PURE__ */ jsxDEV("input", { value: "", onChange: () => void 0, placeholder: "Non configure" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1057,
                      columnNumber: 146
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1057,
                    columnNumber: 78
                  }, this) : null,
                  productRemiseAchatMode === "grille" ? /* @__PURE__ */ jsxDEV("p", { className: "product-card-empty", children: "Grille de remise non configuree." }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1058,
                    columnNumber: 72
                  }, this) : null,
                  productRemiseAchatMode === "par_fournisseur" ? /* @__PURE__ */ jsxDEV("p", { className: "product-card-empty", children: "Remise par fournisseur non configuree." }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1059,
                    columnNumber: 81
                  }, this) : null,
                  /* @__PURE__ */ jsxDEV("p", { className: "product-note-meta", children: "Non persistee dans la base actuelle." }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1060,
                    columnNumber: 37
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1045,
                  columnNumber: 35
                }, this),
                /* @__PURE__ */ jsxDEV("div", { className: "product-remise-block", children: [
                  /* @__PURE__ */ jsxDEV("h4", { className: "product-tarif-section-title", children: "Remise vente" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1063,
                    columnNumber: 37
                  }, this),
                  /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                    /* @__PURE__ */ jsxDEV("span", { children: "Mode" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1065,
                      columnNumber: 39
                    }, this),
                    /* @__PURE__ */ jsxDEV("select", { value: productRemiseVenteMode, onChange: (event) => setProductRemiseVenteMode(event.target.value), children: [
                      /* @__PURE__ */ jsxDEV("option", { value: "prix_fixe", children: "Prix fixe" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1067,
                        columnNumber: 41
                      }, this),
                      /* @__PURE__ */ jsxDEV("option", { value: "taux_plafond", children: "Taux plafond" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1068,
                        columnNumber: 41
                      }, this),
                      /* @__PURE__ */ jsxDEV("option", { value: "grille", children: "Grille de remise" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1069,
                        columnNumber: 41
                      }, this),
                      /* @__PURE__ */ jsxDEV("option", { value: "par_client", children: "Par client" }, void 0, false, {
                        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                        lineNumber: 1070,
                        columnNumber: 41
                      }, this)
                    ] }, void 0, true, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1066,
                      columnNumber: 39
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1064,
                    columnNumber: 37
                  }, this),
                  productRemiseVenteMode === "prix_fixe" ? /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                    /* @__PURE__ */ jsxDEV("span", { children: "Prix fixe (DT)" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1073,
                      columnNumber: 114
                    }, this),
                    /* @__PURE__ */ jsxDEV("input", { value: "", onChange: () => void 0, placeholder: "Non configure" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1073,
                      columnNumber: 141
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1073,
                    columnNumber: 75
                  }, this) : null,
                  productRemiseVenteMode === "taux_plafond" ? /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                    /* @__PURE__ */ jsxDEV("span", { children: "Taux plafond (%)" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1074,
                      columnNumber: 117
                    }, this),
                    /* @__PURE__ */ jsxDEV("input", { value: "", onChange: () => void 0, placeholder: "Non configure" }, void 0, false, {
                      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                      lineNumber: 1074,
                      columnNumber: 146
                    }, this)
                  ] }, void 0, true, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1074,
                    columnNumber: 78
                  }, this) : null,
                  productRemiseVenteMode === "grille" ? /* @__PURE__ */ jsxDEV("p", { className: "product-card-empty", children: "Grille de remise non configuree." }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1075,
                    columnNumber: 72
                  }, this) : null,
                  productRemiseVenteMode === "par_client" ? /* @__PURE__ */ jsxDEV("p", { className: "product-card-empty", children: "Remise par client non configuree." }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1076,
                    columnNumber: 76
                  }, this) : null,
                  /* @__PURE__ */ jsxDEV("p", { className: "product-note-meta", children: "Non persistee dans la base actuelle." }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1077,
                    columnNumber: 37
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1062,
                  columnNumber: 35
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1044,
                columnNumber: 33
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 974,
              columnNumber: 31
            }, this) }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 973,
              columnNumber: 1
            }, this) : null,
            productTab === "complement" ? /* @__PURE__ */ jsxDEV("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: [
              /* @__PURE__ */ jsxDEV("div", { className: "product-complement-grid", children: [
                /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                  /* @__PURE__ */ jsxDEV("span", { children: "Marque" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1086,
                    columnNumber: 72
                  }, this),
                  /* @__PURE__ */ jsxDEV("input", { value: "", onChange: () => void 0, placeholder: "Non sauvegarde" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1086,
                    columnNumber: 91
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1086,
                  columnNumber: 33
                }, this),
                /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                  /* @__PURE__ */ jsxDEV("span", { children: "Pays d'origine" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1087,
                    columnNumber: 72
                  }, this),
                  /* @__PURE__ */ jsxDEV("input", { value: "", onChange: () => void 0, placeholder: "Non sauvegarde" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1087,
                    columnNumber: 99
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1087,
                  columnNumber: 33
                }, this),
                /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                  /* @__PURE__ */ jsxDEV("span", { children: "Code douane" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1088,
                    columnNumber: 72
                  }, this),
                  /* @__PURE__ */ jsxDEV("input", { value: "", onChange: () => void 0, placeholder: "Non sauvegarde" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1088,
                    columnNumber: 96
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1088,
                  columnNumber: 33
                }, this),
                /* @__PURE__ */ jsxDEV("label", { className: "field compact-field", children: [
                  /* @__PURE__ */ jsxDEV("span", { children: "Poids (KG)" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1089,
                    columnNumber: 72
                  }, this),
                  /* @__PURE__ */ jsxDEV("input", { type: "number", min: "0", step: "0.001", value: "", onChange: () => void 0, placeholder: "Non sauvegarde" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1089,
                    columnNumber: 95
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1089,
                  columnNumber: 33
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1085,
                columnNumber: 31
              }, this),
              /* @__PURE__ */ jsxDEV("p", { className: "product-note-meta", children: "Champs non persistes dans la base actuelle." }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1091,
                columnNumber: 31
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1084,
              columnNumber: 1
            }, this) : null,
            productTab === "notes" ? /* @__PURE__ */ jsxDEV("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: [
              /* @__PURE__ */ jsxDEV("label", { className: "field compact-field product-notes-panel", children: [
                /* @__PURE__ */ jsxDEV("span", { children: "Description / notes" }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1096,
                  columnNumber: 90
                }, this),
                /* @__PURE__ */ jsxDEV("textarea", { rows: 3, value: productForm2.description, onChange: (event) => setProductForm({ ...productForm2, description: event.target.value }) }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1096,
                  columnNumber: 122
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1096,
                columnNumber: 31
              }, this),
              currentEditingProduct ? /* @__PURE__ */ jsxDEV("p", { className: "product-note-meta", children: [
                "Cree le ",
                new Date(currentEditingProduct.createdAt).toLocaleDateString("fr-FR"),
                currentEditingProduct.updatedAt ? ` - Modifie le ${new Date(currentEditingProduct.updatedAt).toLocaleDateString("fr-FR")}` : ""
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1097,
                columnNumber: 54
              }, this) : null
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1095,
              columnNumber: 1
            }, this) : null,
            productTab === "fournisseurs" ? /* @__PURE__ */ jsxDEV("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: suppliers.length > 0 ? /* @__PURE__ */ jsxDEV(Fragment, { children: [
              /* @__PURE__ */ jsxDEV("ul", { className: "product-supplier-list", children: suppliers.slice(0, 10).map((item) => /* @__PURE__ */ jsxDEV("li", { children: [
                /* @__PURE__ */ jsxDEV("span", { className: "product-supplier-name", children: item.name }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1105,
                  columnNumber: 90
                }, this),
                /* @__PURE__ */ jsxDEV("span", { className: "product-supplier-ref", children: item.code || "-" }, void 0, false, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1105,
                  columnNumber: 148
                }, this)
              ] }, item.id, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1105,
                columnNumber: 72
              }, this)) }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1104,
                columnNumber: 35
              }, this),
              suppliers.length > 10 ? /* @__PURE__ */ jsxDEV("p", { className: "product-note-meta", children: [
                "… et ",
                suppliers.length - 10,
                " autres fournisseurs."
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1107,
                columnNumber: 56
              }, this) : null
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1103,
              columnNumber: 1
            }, this) : /* @__PURE__ */ jsxDEV("p", { className: "product-card-empty", children: "Aucun fournisseur lie a cet article." }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1110,
              columnNumber: 1
            }, this) }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1101,
              columnNumber: 1
            }, this) : null,
            productTab === "champs" ? /* @__PURE__ */ jsxDEV("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: [
              /* @__PURE__ */ jsxDEV("div", { className: "product-champs-grid", children: [
                /* @__PURE__ */ jsxDEV("div", { className: "product-champ-row", children: [
                  /* @__PURE__ */ jsxDEV("span", { children: "Couleur" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1117,
                    columnNumber: 68
                  }, this),
                  /* @__PURE__ */ jsxDEV("strong", { children: "—" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1117,
                    columnNumber: 88
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1117,
                  columnNumber: 33
                }, this),
                /* @__PURE__ */ jsxDEV("div", { className: "product-champ-row", children: [
                  /* @__PURE__ */ jsxDEV("span", { children: "Capacite" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1118,
                    columnNumber: 68
                  }, this),
                  /* @__PURE__ */ jsxDEV("strong", { children: "—" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1118,
                    columnNumber: 89
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1118,
                  columnNumber: 33
                }, this),
                /* @__PURE__ */ jsxDEV("div", { className: "product-champ-row", children: [
                  /* @__PURE__ */ jsxDEV("span", { children: "Materiau" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1119,
                    columnNumber: 68
                  }, this),
                  /* @__PURE__ */ jsxDEV("strong", { children: "—" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1119,
                    columnNumber: 89
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1119,
                  columnNumber: 33
                }, this),
                /* @__PURE__ */ jsxDEV("div", { className: "product-champ-row", children: [
                  /* @__PURE__ */ jsxDEV("span", { children: "Norme" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1120,
                    columnNumber: 68
                  }, this),
                  /* @__PURE__ */ jsxDEV("strong", { children: "—" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1120,
                    columnNumber: 86
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1120,
                  columnNumber: 33
                }, this)
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1116,
                columnNumber: 31
              }, this),
              /* @__PURE__ */ jsxDEV("p", { className: "product-note-meta", children: "Champs libres non persistes dans la base actuelle." }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1122,
                columnNumber: 31
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1115,
              columnNumber: 1
            }, this) : null,
            productTab === "fichiers" ? /* @__PURE__ */ jsxDEV("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: [
              /* @__PURE__ */ jsxDEV("p", { className: "product-card-empty", children: "Aucun fichier joint." }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1127,
                columnNumber: 31
              }, this),
              /* @__PURE__ */ jsxDEV("button", { className: "product-add-file", type: "button", title: "Ajout de fichier bientot disponible", children: "+ Ajouter un fichier" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1128,
                columnNumber: 31
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1126,
              columnNumber: 1
            }, this) : null,
            productTab === "historique" ? currentEditingProduct ? /* @__PURE__ */ jsxDEV("fieldset", { className: "editor-fieldset", disabled: isProductReadOnlyView, children: [
              /* @__PURE__ */ jsxDEV("ul", { className: "product-history-list", children: [
                /* @__PURE__ */ jsxDEV("li", { children: [
                  /* @__PURE__ */ jsxDEV("span", { className: "product-history-action", children: "Article cree" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1136,
                    columnNumber: 37
                  }, this),
                  /* @__PURE__ */ jsxDEV("span", { className: "product-history-value", children: currentEditingProduct.code || "-" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1137,
                    columnNumber: 37
                  }, this),
                  /* @__PURE__ */ jsxDEV("span", { className: "product-history-meta", children: new Date(currentEditingProduct.createdAt).toLocaleString("fr-FR") }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1138,
                    columnNumber: 37
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1135,
                  columnNumber: 35
                }, this),
                currentEditingProduct.updatedAt && new Date(currentEditingProduct.updatedAt).getTime() !== new Date(currentEditingProduct.createdAt).getTime() ? /* @__PURE__ */ jsxDEV("li", { children: [
                  /* @__PURE__ */ jsxDEV("span", { className: "product-history-action", children: "Article modifie" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1142,
                    columnNumber: 39
                  }, this),
                  /* @__PURE__ */ jsxDEV("span", { className: "product-history-value", children: currentEditingProduct.code || "-" }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1143,
                    columnNumber: 39
                  }, this),
                  /* @__PURE__ */ jsxDEV("span", { className: "product-history-meta", children: new Date(currentEditingProduct.updatedAt).toLocaleString("fr-FR") }, void 0, false, {
                    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                    lineNumber: 1144,
                    columnNumber: 39
                  }, this)
                ] }, void 0, true, {
                  fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                  lineNumber: 1141,
                  columnNumber: 1
                }, this) : null
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1134,
                columnNumber: 33
              }, this),
              /* @__PURE__ */ jsxDEV("p", { className: "product-note-meta", children: "Historique detaille non disponible dans la base actuelle." }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1148,
                columnNumber: 33
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1133,
              columnNumber: 1
            }, this) : /* @__PURE__ */ jsxDEV("div", { className: "product-tab-empty", children: "Nouvel article - aucun historique." }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1151,
              columnNumber: 1
            }, this) : null,
            productTab === "commentaires" ? /* @__PURE__ */ jsxDEV("div", { className: "product-tab-empty", children: "Aucun commentaire." }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1155,
              columnNumber: 1
            }, this) : null
          ] }, void 0, true, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 971,
            columnNumber: 25
          }, this)
        ] }, void 0, true, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 934,
          columnNumber: 23
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "product-col-right", children: [
          /* @__PURE__ */ jsxDEV("div", { className: "product-side-card product-barcode-card", children: [
            /* @__PURE__ */ jsxDEV("span", { className: "product-card-title", children: "Code-barres" }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1161,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-barcode-graphic", "aria-hidden": "true" }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1162,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("span", { className: "product-barcode-number", children: productForm2.barcode || "-" }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1163,
              columnNumber: 27
            }, this)
          ] }, void 0, true, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 1160,
            columnNumber: 25
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "product-side-card product-image-card", children: [
            /* @__PURE__ */ jsxDEV("span", { className: "product-card-title", children: "Image produit" }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1166,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-image-placeholder", children: productForm2.code ? productForm2.code.slice(0, 6) : "ARTICLE" }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1167,
              columnNumber: 27
            }, this)
          ] }, void 0, true, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 1165,
            columnNumber: 25
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "product-side-card product-stock-card", children: [
            /* @__PURE__ */ jsxDEV("span", { className: "product-card-title", children: "Informations stock" }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1170,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-side-row", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Stock depot" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1171,
                columnNumber: 61
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: currentProductTotalStock }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1171,
                columnNumber: 85
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1171,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-side-row", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Reserve" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1172,
                columnNumber: 61
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: currentProductReserved }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1172,
                columnNumber: 81
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1172,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-side-row", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Disponible" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1173,
                columnNumber: 61
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: currentProductAvailable }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1173,
                columnNumber: 84
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1173,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-side-row", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "TVA Achat" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1174,
                columnNumber: 61
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: [
                productForm2.taxRate || 0,
                "%"
              ] }, void 0, true, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1174,
                columnNumber: 83
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1174,
              columnNumber: 27
            }, this)
          ] }, void 0, true, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 1169,
            columnNumber: 25
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "product-side-card product-classification-card", children: [
            /* @__PURE__ */ jsxDEV("span", { className: "product-card-title", children: "Classification" }, void 0, false, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1177,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-side-row", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "G. Famille" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1178,
                columnNumber: 61
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: currentEditingProductCategoryName }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1178,
                columnNumber: 84
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1178,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-side-row", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "Famille" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1179,
                columnNumber: 61
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: currentEditingProductCategoryName }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1179,
                columnNumber: 81
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1179,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "product-side-row", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "S. Famille" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1180,
                columnNumber: 61
              }, this),
              /* @__PURE__ */ jsxDEV("strong", { children: "-" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1180,
                columnNumber: 84
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1180,
              columnNumber: 27
            }, this),
            /* @__PURE__ */ jsxDEV("label", { className: "checkbox-field compact-checkbox", children: [
              /* @__PURE__ */ jsxDEV("input", { type: "checkbox", checked: !productForm2.isActive, onChange: (event) => setProductForm({ ...productForm2, isActive: !event.target.checked }) }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1182,
                columnNumber: 29
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Bloque" }, void 0, false, {
                fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
                lineNumber: 1183,
                columnNumber: 29
              }, this)
            ] }, void 0, true, {
              fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
              lineNumber: 1181,
              columnNumber: 27
            }, this)
          ] }, void 0, true, {
            fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
            lineNumber: 1176,
            columnNumber: 25
          }, this)
        ] }, void 0, true, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 1159,
          columnNumber: 23
        }, this)
      ] }, void 0, true, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 933,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "form-actions", children: [
        /* @__PURE__ */ jsxDEV("button", { className: "button secondary", type: "button", onClick: closeProductEditor, children: "Fermer" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 1189,
          columnNumber: 23
        }, this),
        isProductReadOnlyView ? /* @__PURE__ */ jsxDEV("button", { className: "product-save-big", type: "button", onClick: () => {
          const product2 = product2;
          if (product2) {
            openProductEditor(product2);
          }
        }, children: "Modifier" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 1191,
          columnNumber: 1
        }, this) : /* @__PURE__ */ jsxDEV("button", { className: "product-save-big", type: "button", onClick: () => void mutate(() => saveProductForm(), "Article enregistre"), children: "Enregistrer" }, void 0, false, {
          fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
          lineNumber: 1198,
          columnNumber: 1
        }, this)
      ] }, void 0, true, {
        fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
        lineNumber: 1188,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
      lineNumber: 925,
      columnNumber: 21
    }, this)
  ] }, void 0, true, {
    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
    lineNumber: 902,
    columnNumber: 19
  }, this) }, void 0, false, {
    fileName: "C:/Users/Anas/Desktop/All folders without exception/ALL ASSETS/Application for caisse/apps/web/src/App.tsx",
    lineNumber: 901,
    columnNumber: 1
  }, this);
}