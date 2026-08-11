# Phase 41 - Search Performance Fix

## Scope
- Reduced typing lag in large data screens.
- Focused on client, fournisseur, article, and stock searches.
- Improved the shared selector popup used by BL, facture, purchase, and sales flows.
- No backend, Prisma schema, stock logic, finance logic, or document calculations were changed.

## What Changed
- Added a separate draft search value for typed text.
- The app now filters only after the user clicks `Chercher` or presses `Enter`.
- Added `Reset` actions to quickly clear the applied search.
- Updated the selector popup so typing code/name/barcode does not re-filter the full list on every key press.
- Selector popup now supports:
  - type search text
  - click `Chercher`
  - press `Enter` to apply search
  - press `Enter` again to choose the first result

## Screens Affected
- Clients list
- Fournisseurs list
- Articles list
- Stock quantities list
- BL / facture selector popup for clients, fournisseurs, depots, and articles

## What Was Not Changed
- No database structure changes.
- No API contract changes.
- No document numbering changes.
- No payment, TVA, stock, or invoice calculation changes.

## Verification
- `npm run check:web` passed.
- `npm run build:web` passed.

## How To Test
1. Open the local desktop app in development.
2. Go to `Clients`, type a client name/code, and confirm nothing filters while typing.
3. Click `Chercher` or press `Enter`; results should update then.
4. Click `Reset`; the full list should return.
5. Repeat on `Fournisseurs`, `Articles`, and `Stock`.
6. Open a new BL or facture, click the product/client search popup, type a search, then click `Chercher`.
