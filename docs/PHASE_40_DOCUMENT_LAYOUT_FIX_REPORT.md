# Phase 40 - Document Window Layout Fix

## Scope
- Fixed the visible layout problems in standalone document windows, mainly Bon de Livraison.
- Applied the same compact standalone behavior foundation to sales and purchase facture windows.
- No API logic, database schema, financial calculations, stock logic, validation flow, or Prisma schema was changed.

## What Changed
- Added a final CSS override block in `apps/web/src/styles.css`.
- Forced standalone document windows to use the full available Electron window height without page-level clipping.
- Reorganized the BL standalone layout into visible rows:
  - toolbar
  - document/client/authorization header
  - document totals strip
  - client/reglement/reference/finance/stock/comment tabs
  - product entry grid
  - footer actions/comment/alerts
- Prevented the client and authorization panel from overflowing outside the right side of the window.
- Reduced field heights, toolbar button sizes, tab heights, finance card spacing, and grid row padding so more information fits on screen.
- Kept the product grid inside a bounded scrollable area instead of pushing the whole window down.
- Kept save/validate/cancel footer actions visible inside the standalone document window.

## What Was Removed
- Nothing was removed from business logic.
- No document fields, totals, tabs, or actions were removed.
- The change only hides low-value helper date text in compact standalone document windows to save space.

## Structure Changes
- No repository architecture changes.
- No Prisma schema changes.
- No backend route changes.
- No Electron main-process changes.

## Verification
- `npm run check:web` passed.
- `npm run build:web` passed.
- `npm run check:desktop` passed.

## Notes
- The build still shows the existing Vite large chunk warning. This is not caused by this layout fix.
- Final visual confirmation should be done in the local Electron app by opening:
  - Nouveau BL
  - existing BL
  - Facture vente
  - Facture achat
