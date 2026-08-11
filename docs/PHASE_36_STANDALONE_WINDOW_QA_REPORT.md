# Phase 36 - Standalone Window QA Report

## Scope

Phase 36 focused on standalone-window readiness and verification for the local Electron app.

This phase did not change:
- API behavior
- Prisma schema
- database migrations
- stock logic
- payment logic
- document numbering
- TVA or fiscal calculations

## What Was Checked

- Verified the web workspace still type-checks after recent standalone-window UI work.
- Verified the Electron desktop shell still type-checks.
- Reviewed the current standalone editor structure for:
  - Bon de Livraison
  - sales invoice
  - purchase invoice
  - client editor
  - supplier editor
  - product editor

## Verification Commands

- `npm run check:web`
- `npm run check:desktop`

## Result

Both checks passed.

## Remaining Manual QA

The following still needs live visual verification inside the installed/local Electron app:

- Open a new BL window and confirm it fits the office monitor.
- Open existing BL view/edit windows and confirm no content is hidden.
- Open sales and purchase invoice windows.
- Open client, supplier, and product editor windows.
- Confirm Escape closes only the current standalone popup/window where expected.

## Notes

This phase intentionally avoided any functional or financial change. It is a verification and stabilization checkpoint before deeper workflow changes.
