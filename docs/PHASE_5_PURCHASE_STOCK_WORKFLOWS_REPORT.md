# Phase 5 - Purchase And Stock Workflows Report

## Scope

This phase improved the daily purchase and stock workflow screens without changing API contracts, Prisma schema, stock posting rules, payment logic, financial calculations, fiscal calculations, or document lifecycle behavior.

The work stayed limited to frontend workflow organization and reporting documentation.

## Files Changed

- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/ui/UI_IMPLEMENTATION_STATUS.md`
- `docs/PHASE_5_PURCHASE_STOCK_WORKFLOWS_REPORT.md`

## What Changed

### Dashboard Workflow Shortcuts

Added purchase and stock actions to the daily shortcut strip:

- `Bon reception`
- `Consultation stock`

These use the existing navigation and editor-opening functions.

### Purchase Registry

Improved the purchase overview screen:

- French ERP wording for the purchase registry.
- Clearer search placeholder for purchase number, supplier, and depot.
- Clearer new purchase button label.
- Renamed registry columns to supplier-friendly French labels.
- Added a compact footer showing:
  - number of documents
  - total amount
  - paid amount
  - remaining supplier balance

### Purchase Line Grid

Aligned the purchase entry grid with its header columns:

- added depot display per line
- added available stock display per line
- added TVA display per line
- added TTC unit price display per line
- removed the extra unmatched HT display cell

This is a UI alignment fix only. It does not change purchase item payloads or calculations.

### Stock Consultation

Improved the stock screen into a clearer operational workspace:

- Added summary cards for filtered stock levels:
  - articles filtered
  - available quantity
  - reserved quantity
  - low-stock count
- Reworded manual stock adjustment fields in French.
- Reworded stock level and stock movement tables in French.
- Added low-stock row highlighting and an `A commander` status.
- Added movement count and moved quantity summary in the movement history header.

## Not Changed

- No database or Prisma schema change.
- No backend route change.
- No stock transaction change.
- No purchase validation behavior change.
- No payment or supplier balance posting change.
- No fiscal or TVA formula change.
- No production deployment.

## Verification

Passed:

- `npm run check:web`
- `npm run build:web`

Note: the first build attempt failed because the read-only sandbox blocked Vite from writing temporary build files. The same command passed after rerunning with filesystem write approval.

## Review Notes

Because this phase touched purchase and stock UI, a stock/finance review should still inspect the visual changes before using them as a final business release. No financial or stock posting code was changed in this phase.

## Suggested Next Phase

Phase 6 should focus on payments and reports:

- payment list readability
- payment allocation workflow clarity
- report workspace consistency
- internal preview/export entry points
