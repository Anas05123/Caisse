# Phase 14 - French Operator Language Report

## Scope
This phase cleans up visible operator language in the ERP. It is a text/UI-only phase.

## What changed
- Replaced remaining English success/error messages in common operator flows.
- Translated BL save, delete, cancel, and generate-invoice toast messages.
- Translated product-code lookup errors.
- Translated server update and connection fallback messages.
- Translated supplier list labels, actions, and pagination.
- Translated category and warehouse form/list labels.
- Translated category, warehouse, client, supplier, and product-import confirmation messages.
- Translated the remaining stock context action label for opening a product card.

## Why this matters
The software is meant for Tunisian grossiste staff. Mixed English/French labels slow users down and make the app feel unfinished. This pass makes daily messages easier to understand without changing any ERP rules.

## Files changed
- `apps/web/src/App.tsx`
- `apps/web/src/api.ts`
- `apps/desktop/src/main.ts`
- `docs/PHASE_14_FRENCH_OPERATOR_LANGUAGE_REPORT.md`
- `docs/ui/UI_IMPLEMENTATION_STATUS.md`

## Not changed
- No React state flow change.
- No API endpoint behavior change.
- No PostgreSQL or Prisma schema change.
- No stock movement logic.
- No payment logic.
- No document numbering logic.
- No invoice, TVA, timbre, or fiscal calculation change.
- No production deployment.

## Verification
- Run `npm run check:web`
- Run `npm run check:desktop`
- Run `npm run build:web`
- Open BL, suppliers, categories, warehouses, product import, and server settings.
- Confirm visible labels and toast messages are now French/operator-friendly.

