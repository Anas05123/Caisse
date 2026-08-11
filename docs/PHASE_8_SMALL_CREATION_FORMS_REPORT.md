# Phase 8 - Small And Simple Creation Forms Report

## Scope

Phase 8 focused on creation and editing forms for daily master data:

- Clients
- Fournisseurs
- Articles

This phase is UI-only. It does not change the PostgreSQL schema, Prisma models, API routes, stock logic, fiscal calculations, document numbering, payments, or permissions.

## Added Or Improved

- Added focused save helpers for client, supplier, and product forms so repeated save logic is no longer duplicated in toolbar and footer actions.
- Added visible footer actions for daily data entry:
  - Annuler
  - Enregistrer
  - Enregistrer et nouveau for new records
- Improved French success messages for saved clients, suppliers, and articles.
- Collapsed advanced client sections behind an "Options avancees" panel so the first screen stays simple.
- Kept client fiscal, addresses, contacts, history, files, discounts, and comments available without crowding the first view.
- Added a focused editor window style for clients, suppliers, and products:
  - smaller practical width
  - maximum viewport height
  - visible sticky footer actions
  - clearer field grouping
  - better mobile fallback
- Kept product pricing and fiscal fields visible for article creation while preserving existing article business payloads.
- Added a visible supplier form footer, which was missing compared with clients and products.

## Files Changed

- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/ui/UI_IMPLEMENTATION_STATUS.md`
- `docs/PHASE_8_SMALL_CREATION_FORMS_REPORT.md`

## Business Logic Notes

- No product, client, supplier, stock, document, payment, TVA, timbre, or accounting logic was changed.
- Existing API methods are still used:
  - `api.createClient`
  - `api.updateClient`
  - `api.createSupplier`
  - `api.updateSupplier`
  - `api.createProduct`
  - `api.updateProduct`
- The new "Enregistrer et nouveau" action saves through the same API and then resets the form for the next entry.

## Verification

- `npm run check:web`

## Remaining Notes

- Live Electron visual verification is still recommended because standalone windows can behave differently from the browser.
- Validation errors are still mainly returned by the backend; a later phase can map backend validation fields into inline French field messages.
