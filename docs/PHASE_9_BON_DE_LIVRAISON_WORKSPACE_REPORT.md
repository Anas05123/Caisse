# Phase 9 - Bon de Livraison Workspace

## Scope Completed

- Reworked the Bon de Livraison standalone workspace layout so the window uses a fixed ERP-style structure:
  - toolbar
  - document/client/authorization header
  - document summary strip
  - secondary detail tabs
  - bounded product line grid
- Simplified the BL product line table to the Phase 9 operational columns:
  - line number
  - article code / barcode
  - designation
  - quantity
  - unit / packaging
  - unit price HT
  - discount
  - TVA
  - total HT
  - remove action
- Kept warehouse stock visibility in the product designation helper text instead of separate wide columns, so operators still see depot stock without making the grid too crowded.
- Expanded the finance tab to show the important BL totals clearly:
  - total brut HT
  - remise
  - total net HT
  - total TVA
  - timbre fiscal
  - total TTC
  - montant regle
  - reste a payer
  - net achat
  - marge
- Tuned the standalone BL CSS so the header, finance/detail tabs, and article grid fit the desktop window better and avoid the previous oversized/empty scroll feeling.

## Files Changed

- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/PHASE_9_BON_DE_LIVRAISON_WORKSPACE_REPORT.md`

## Business Logic Preserved

- No Prisma schema changes.
- No database migration changes.
- No stock movement logic changes.
- No validation status logic changes.
- No document numbering logic changes.
- No fiscal calculation formula changes.
- No payment posting logic changes.

## Notes

- `Montant regle` is currently displayed as `0` because BL payment allocation is not yet a dedicated posted-payment workflow for delivery notes. The value is intentionally UI-only in this phase.
- The save error shown in the app screenshot references a Prisma raw-query `void` deserialization issue. The current source already uses `$executeRaw` for advisory-lock statements, so if the error persists after this source update, the local API process should be restarted/rebuilt to ensure it is not running an older compiled server copy.

## Recommended Next Phase

Phase 10 should focus on a dedicated operational polish pass:

- Make the same compact standalone-window pattern consistent for invoice, purchase, product, client, supplier, stock, payment, and report windows.
- Add a clear visible keyboard shortcut guide for BL operators.
- Add a small visual QA checklist for the Electron window sizes used by the target office PCs.
