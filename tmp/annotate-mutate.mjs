import fs from "node:fs";

const path = "apps/web/src/App.tsx";
let src = fs.readFileSync(path, "utf8");

// Each entry: [search, replace, expectedCount]
const edits = [
  // Product saves (2 sites)
  ['mutate(() => saveProductForm(), "Article enregistre")',
   'mutate(() => saveProductForm(), "Article enregistre", ["products", "categories", "dashboard"])', 2],

  // Roles
  ['}, "Role saved")', '}, "Role saved", ["roles"])', 1],
  ['mutate(() => api.deleteRole(item.id), "Role deleted")',
   'mutate(() => api.deleteRole(item.id), "Role deleted", ["roles"])', 1],

  // Users
  ['}, "User saved")', '}, "User saved", ["users"])', 1],

  // Clients
  ['mutate(() => api.deleteClient(item.id), "Client deleted")',
   'mutate(() => api.deleteClient(item.id), "Client deleted", ["clients", "dashboard"])', 1],
  ['mutate(() => api.deleteClient(selectedClientForContext.id), "Client deleted")',
   'mutate(() => api.deleteClient(selectedClientForContext.id), "Client deleted", ["clients", "dashboard"])', 1],

  // Suppliers
  ['mutate(() => api.deleteSupplier(item.id), "Supplier deleted")',
   'mutate(() => api.deleteSupplier(item.id), "Supplier deleted", ["suppliers", "dashboard"])', 1],
  ['mutate(() => api.deleteSupplier(selectedSupplierForContext.id), "Supplier deleted")',
   'mutate(() => api.deleteSupplier(selectedSupplierForContext.id), "Supplier deleted", ["suppliers", "dashboard"])', 1],
  ['}, "Supplier saved")', '}, "Supplier saved", ["suppliers"])', 1],

  // Purchase invoice save (2 sites) + validate (2 sites)
  ['"Facture achat enregistree"',
   '"Facture achat enregistree", ["purchaseInvoices", "suppliers", "stockLevels", "stockMovements", "accountLedger", "dashboard"]', 2],
  ['}, "Facture achat validee")',
   '}, "Facture achat validee", ["purchaseInvoices", "suppliers", "stockLevels", "stockMovements", "accountLedger", "dashboard"])', 2],

  // Sales invoice save (2 sites) + validate (2 sites)
  ['"Facture vente enregistree"',
   '"Facture vente enregistree", ["salesInvoices", "clients", "stockLevels", "stockMovements", "accountLedger", "dashboard"]', 2],
  ['}, "Facture vente validee")',
   '}, "Facture vente validee", ["salesInvoices", "clients", "stockLevels", "stockMovements", "accountLedger", "dashboard"])', 2],

  // Credit notes (2 sites)
  ['}, "Facture d\'avoir generee")',
   '}, "Facture d\'avoir generee", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])', 2],

  // Payment
  ['}, "Reglement enregistre")',
   '}, "Reglement enregistre", ["payments", "salesInvoices", "purchaseInvoices", "clients", "suppliers", "accountLedger", "dashboard"])', 1],

  // Business documents: cancel (2), generate (3), draft save (2x2), delete (2)
  ['}, "Bon de livraison annule")',
   '}, "Bon de livraison annule", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])', 2],
  ['}, "Facture generated")',
   '}, "Facture generated", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])', 4],
  ['mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Delivery note updated" : "Delivery note draft saved")',
   'mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Delivery note updated" : "Delivery note draft saved", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])', 2],
  ['mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Document updated" : "Document draft saved")',
   'mutate(saveCurrentDocumentDraft, selectedDocumentId ? "Document updated" : "Document draft saved", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])', 2],
  ['}, "Document cancelled")',
   '}, "Document cancelled", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])', 2],
  ['}, "Draft document deleted")',
   '}, "Draft document deleted", ["businessDocuments", "deliveryNoteRegistry", "dashboard"])', 2],

  // Settings
  ['}, "Company profile saved")', '}, "Company profile saved", ["companyProfile"])', 1],
  ['}, "Fiscal settings saved")', '}, "Fiscal settings saved", ["fiscalSettings"])', 1],

  // Categories
  ['}, "Category saved")', '}, "Category saved", ["categories", "dashboard"])', 1],
  ['mutate(() => api.deleteCategory(item.id), "Category deleted")',
   'mutate(() => api.deleteCategory(item.id), "Category deleted", ["categories", "dashboard"])', 1],

  // Warehouses
  ['}, "Warehouse saved")', '}, "Warehouse saved", ["warehouses"])', 1],
  ['mutate(() => api.deleteWarehouse(item.id), "Warehouse deleted")',
   'mutate(() => api.deleteWarehouse(item.id), "Warehouse deleted", ["warehouses", "dashboard"])', 1],

  // Products: import, delete, family assignment
  ['}, "Product import completed")',
   '}, "Product import completed", ["products", "categories", "dashboard"])', 1],
  ['mutate(() => api.deleteProduct(selectedProductForContext.id), "Article supprime")',
   'mutate(() => api.deleteProduct(selectedProductForContext.id), "Article supprime", ["products", "categories", "dashboard"])', 1],
  ['}, "Famille article mise a jour")', '}, "Famille article mise a jour", ["products", "categories"])', 1],

  // Stock adjustments (2 sites)
  [': "Sortie du stock enregistree")',
   ': "Sortie du stock enregistree", ["stockLevels", "stockMovements", "dashboard"])', 1],
  ['}, "Stock adjusted")', '}, "Stock adjusted", ["stockLevels", "stockMovements", "dashboard"])', 1],
];

let failures = 0;
for (const [search, replace, expected] of edits) {
  const count = src.split(search).length - 1;
  if (count !== expected) {
    console.error(`MISMATCH: expected ${expected} of "${search.slice(0, 60)}..." but found ${count}`);
    failures += 1;
    continue;
  }
  src = src.split(search).join(replace);
  console.log(`ok (${count}x): ${search.slice(0, 70)}`);
}

if (failures > 0) {
  console.error(`\n${failures} replacement(s) failed — file NOT written.`);
  process.exit(1);
}

fs.writeFileSync(path, src);
console.log(`\nAll ${edits.length} edit groups applied. File written.`);
