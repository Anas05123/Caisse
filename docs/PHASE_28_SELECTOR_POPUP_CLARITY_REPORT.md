# Phase 28 - Selector Popup Clarity Report

## Scope

This phase improved the shared selector popup used to choose clients, suppliers, warehouses, and products.

It is a frontend UX phase only.

## What changed

- Added dialog semantics to the selector popup.
- Added a result count below the selector title.
- Added a simple operator hint explaining search and Enter behavior.
- Added a clear empty-state row when no records match the search.
- Kept selection behavior, filtering, and pagination logic unchanged.

## Files changed

- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/PHASE_28_SELECTOR_POPUP_CLARITY_REPORT.md`

## What did not change

This phase did not modify:

- selector data sources
- API routes
- Prisma schema
- documents
- stock
- payments
- accounting or fiscal calculations

## Verification

Required checks:

- `npm run check:web`
- `npm run build:web`
