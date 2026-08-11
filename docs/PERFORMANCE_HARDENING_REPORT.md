# Performance Hardening Report

Date: 2026-07-27

## Scope

This pass focused on safe runtime performance improvements without changing database schema, document numbering, stock logic, fiscal calculations, or financial posting behavior.

## Weak Points Found And Actions Taken

1. Hidden modules were still filtering data while the user was in another section.
   - Risk: opening Articles or BL could feel slow because Purchases, Sales, Payments, Stock, Roles, and Users were still doing list work in the background.
   - Fix: gated major filtered lists by active section and memoized them.

2. Payment dashboard totals were recalculated outside the Payments screen.
   - Risk: every render paid for invoice and payment reductions even when the cashier was not using payments.
   - Fix: moved payment summaries into an active-only memoized calculation.

3. Product selector search rebuilt product search strings on every selector render.
   - Risk: searching articles from BL/Facture became slower with large catalogs.
   - Fix: product selector now reuses the existing product search index.

4. Selector popups filtered clients, suppliers, warehouses, and products at the same time.
   - Risk: opening one selector still scanned unrelated business lists.
   - Fix: selector filtering now runs only for the active selector type.

5. Product lookup in document diagnostics and line rendering previously used repeated full-list scans.
   - Risk: BL/Facture line editing became heavier as article count grew.
   - Fix: document, purchase, and sales lines now use indexed product lookup by ID.

6. Stock and product context actions still performed repeated product scans.
   - Risk: right-click actions and quick stock dialogs could feel delayed in large catalogs.
   - Fix: product context, stock context, history, family, and adjustment dialogs now use the product ID map.

7. Money formatting previously recreated formatters per value.
   - Risk: large tables with many amounts spent unnecessary CPU on formatting.
   - Status: already hardened in the current codebase with one cached money formatter.

8. Article table layout was expensive for large rows.
   - Risk: browser recalculated table widths frequently while paging/searching articles.
   - Status: already hardened in the current codebase with table layout and paint containment rules.

9. Main frontend file is still very large.
   - Risk: every future change is easier to break, and React has fewer natural memoization boundaries.
   - Remaining work: split `App.tsx` into feature modules and memoized route components.

10. Web bundle is still large.
   - Risk: first launch and updates can be slower on weaker office PCs.
   - Remaining work: add route-level code splitting or manual chunks.

## Files Changed In This Pass

- `apps/web/src/App.tsx`
- `docs/PERFORMANCE_HARDENING_REPORT.md`

## Verification

- `npm run check:web`
  - Result: passed.

- `npm run check`
  - Result: passed.
  - Covered API TypeScript, web TypeScript, and desktop TypeScript.

- `npm run test --workspace api`
  - Result: passed.
  - 4 test files passed.
  - 11 tests passed.

- `npm run build:web`
  - Result: passed.
  - Vite warning remains: one JS chunk is larger than 500 kB.

- `npm run build`
  - Result: passed.
  - Covered API build, web production build, and desktop TypeScript build.

## Remaining Recommended Performance Phases

1. Split `apps/web/src/App.tsx` into route-level components.
2. Add Vite/Rollup code splitting for heavy screens.
3. Move very large article/client/supplier searches to server-side pagination when the dataset grows beyond testing size.
4. Add a simple UI performance checklist for Articles, Clients, BL, Facture, and Suppliers after every major UI phase.
