import fs from "node:fs";

const path = "apps/web/src/App.tsx";
const raw = fs.readFileSync(path, "utf8");
const lines = raw.split(/\r?\n/);

function findLine(pred, from = 0) {
  for (let i = from; i < lines.length; i++) {
    if (pred(lines[i])) return i;
  }
  throw new Error("not found");
}

// ---- 1. Locate the editor JSX block --------------------------------------
const startIdx = findLine((l) => l.trim().startsWith("{showProductEditor ? ("));
// next line must be the <section className="route-page-shell">
const stockIdx = findLine((l) => l.trim().startsWith('{active === "stock" ? ('));
// find the "} : null}" line right before the stock section
let endIdx = -1;
for (let i = stockIdx - 1; i >= startIdx; i--) {
  if (lines[i].trim() === ") : null}") {
    endIdx = i;
    break;
  }
}
if (endIdx === -1) throw new Error("editor block end not found");

const block = lines.slice(startIdx, endIdx + 1);

// ---- 2. Transform the JSX identifiers ------------------------------------
const transformed = block.map((line) => {
  let l = line;
  l = l.split('getFloatingWindowStyle("product-editor")').join("floatingStyle");
  l = l.split('onMouseDown={() => focusFloatingWindow("product-editor")}').join("onMouseDown={onPanelMouseDown}");
  l = l.split('beginFloatingWindowDrag("product-editor", event)').join("onHeaderMouseDown(event)");
  l = l.split("persistProductForm").join("saveProductForm");
  l = l.split("products.find((item) => item.id === editingProductId)").join("product");
  return l;
});

// ---- 3. Build the component source ----------------------------------------
const component = [
  "function ProductEditor(props: {",
  "  product: ProductRecord | null;",
  "  isProductReadOnlyView: boolean;",
  "  categories: CategoryRecord[];",
  "  suppliers: SupplierRecord[];",
  "  warehouses: WarehouseRecord[];",
  "  stockLevels: StockLevelRecord[];",
  "  api: ReturnType<typeof createApi>;",
  "  mutate: (work: () => Promise<void>, nextMessage: string) => Promise<void>;",
  "  openProductEditor: (product?: ProductRecord) => void;",
  "  closeProductEditor: () => void;",
  "  floatingStyle: CSSProperties;",
  "  onPanelMouseDown: () => void;",
  "  onHeaderMouseDown: (event: ReactMouseEvent<HTMLElement>) => void;",
  "  onError: (message: string) => void;",
  "}) {",
  "  const {",
  "    product,",
  "    isProductReadOnlyView,",
  "    categories,",
  "    suppliers,",
  "    warehouses,",
  "    stockLevels,",
  "    api,",
  "    mutate,",
  "    openProductEditor,",
  "    closeProductEditor,",
  "    floatingStyle,",
  "    onPanelMouseDown,",
  "    onHeaderMouseDown,",
  "    onError,",
  "  } = props;",
  "  const [productForm, setProductForm] = useState(() => (product ? mapProductToForm(product) : { ...emptyProduct }));",
  '  const [productFormErrors, setProductFormErrors] = useState<Partial<Record<keyof typeof emptyProduct, string>>>({});',
  '  const [productTab, setProductTab] = useState<"tarifs" | "complement" | "notes" | "fournisseurs" | "champs" | "fichiers" | "historique" | "commentaires">("tarifs");',
  '  const [productRemiseAchatMode, setProductRemiseAchatMode] = useState<"prix_fixe" | "taux_plafond" | "grille" | "par_fournisseur">("prix_fixe");',
  '  const [productRemiseVenteMode, setProductRemiseVenteMode] = useState<"prix_fixe" | "taux_plafond" | "grille" | "par_client">("prix_fixe");',
  "  const editingProductId = product?.id ?? null;",
  "  const currentEditingProduct = product;",
  "  const currentEditingProductCategoryName = productForm.categoryId",
  "    ? categories.find((item) => item.id === productForm.categoryId)?.name ?? \"-\"",
  "    : \"-\";",
  "  const currentProductStockLevels = currentEditingProduct",
  "    ? stockLevels.filter((item) => item.productId === currentEditingProduct.id)",
  "    : [];",
  "  const currentProductReserved = currentProductStockLevels.reduce((sum, item) => sum + (item.reservedQuantity || 0), 0);",
  "  const currentProductTotalStock = currentEditingProduct?.totalStock ?? 0;",
  "  const currentProductAvailable = Math.max(0, currentProductTotalStock - currentProductReserved);",
  "  const currentProductDefaultWarehouse = warehouses.length > 0 ? warehouses[0]?.name : \"-\";",
  "",
  "  function validateProductForm() {",
  "    const errors: Partial<Record<keyof typeof emptyProduct, string>> = {};",
  "    const code = productForm.code.trim();",
  "    const name = productForm.name.trim();",
  "",
  "    if (!code) {",
  '      errors.code = "Le code article est obligatoire.";',
  "    } else if (code.length > 32) {",
  '      errors.code = "Le code article ne peut pas depasser 32 caracteres.";',
  "    }",
  "",
  "    if (!name) {",
  '      errors.name = "La designation est obligatoire.";',
  "    } else if (name.length < 2) {",
  '      errors.name = "La designation est trop courte.";',
  "    }",
  "",
  "    if (!productForm.categoryId) {",
  '      errors.categoryId = "Veuillez choisir une categorie.";',
  "    }",
  "",
  "    const purchasePrice = Number(productForm.purchasePrice);",
  "    const wholesalePrice = Number(productForm.wholesalePrice);",
  "    const retailPrice = Number(productForm.retailPrice);",
  "    const reorderPoint = Number(productForm.reorderPoint);",
  "    const taxRate = Number(productForm.taxRate);",
  "",
  "    if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {",
  '      errors.purchasePrice = "Le prix d\'achat doit etre positif.";',
  "    }",
  "    if (!Number.isFinite(wholesalePrice) || wholesalePrice < 0) {",
  '      errors.wholesalePrice = "Le prix de vente doit etre positif.";',
  "    }",
  "    if (!Number.isFinite(retailPrice) || retailPrice < 0) {",
  '      errors.retailPrice = "Le prix detail doit etre positif.";',
  "    }",
  "    if (!Number.isFinite(reorderPoint) || reorderPoint < 0) {",
  '      errors.reorderPoint = "Le stock minimum doit etre positif.";',
  "    }",
  "    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {",
  '      errors.taxRate = "La TVA doit etre comprise entre 0 et 100.";',
  "    }",
  "",
  "    if (Number.isFinite(wholesalePrice) && Number.isFinite(purchasePrice) && wholesalePrice > 0 && purchasePrice > wholesalePrice) {",
  '      errors.wholesalePrice = "Le prix de vente est inferieur au prix d\'achat.";',
  "    }",
  "",
  "    return errors;",
  "  }",
  "",
  "  async function saveProductForm() {",
  "    const fieldErrors = validateProductForm();",
  "    setProductFormErrors(fieldErrors);",
  "    if (Object.keys(fieldErrors).length > 0) {",
  '      onError("Veuillez corriger les champs surlignes avant d\'enregistrer.");',
  "      return;",
  "    }",
  "",
  "    const payload = {",
  "      ...productForm,",
  "      code: productForm.code.trim(),",
  "      name: productForm.name.trim(),",
  "      barcode: productForm.barcode.trim() || null,",
  "      description: productForm.description.trim() || null,",
  "      packagingFormat: productForm.packagingFormat.trim() || null,",
  "      purchasePrice: Number(productForm.purchasePrice),",
  "      wholesalePrice: Number(productForm.wholesalePrice),",
  "      retailPrice: Number(productForm.retailPrice),",
  "      reorderPoint: Number(productForm.reorderPoint),",
  "      taxRate: Number(productForm.taxRate),",
  "    };",
  "    editingProductId ? await api.updateProduct(editingProductId, payload) : await api.createProduct(payload);",
  "    closeProductEditor();",
  "  }",
  "",
  "  return (",
  ...transformed,
  "  );",
  "}",
  "",
];

// ---- 4. Insert the component before "function App() {" ---------------------
const appIdx = findLine((l) => l.trim() === "function App() {");
lines.splice(appIdx, 0, ...component);

// ---- 5. Replace the editor block with the component call ------------------
// (indices shifted by the insertion above)
const blockStart = startIdx; // same line indices since insertion happened after the block
const call = [
  '              {showProductEditor ? (',
  "                <ProductEditor",
  '                  key={editingProductId ?? "new"}',
  "                  product={editingProductId ? products.find((item) => item.id === editingProductId) ?? null : null}",
  "                  isProductReadOnlyView={isProductReadOnlyView}",
  "                  categories={categories}",
  "                  suppliers={suppliers}",
  "                  warehouses={warehouses}",
  "                  stockLevels={stockLevels}",
  "                  api={api}",
  "                  mutate={mutate}",
  "                  openProductEditor={openProductEditor}",
  "                  closeProductEditor={closeProductEditor}",
  '                  floatingStyle={getFloatingWindowStyle("product-editor")}',
  '                  onPanelMouseDown={() => focusFloatingWindow("product-editor")}',
  '                  onHeaderMouseDown={(event) => beginFloatingWindowDrag("product-editor", event)}',
  "                  onError={(nextMessage) => setError(nextMessage)}",
  "                />",
  "              ) : null}",
];
lines.splice(blockStart, endIdx - blockStart + 1, ...call);

fs.writeFileSync(path, lines.join("\r\n"), "utf8");
console.log(`OK: component inserted before App, editor block (${endIdx - blockStart + 1} lines) replaced with component call.`);
