# Phase 4 - Priority Daily Workflow UI Pass

Date: 2026-07-21

## Scope Completed

This phase improved the daily-use workflow entry points for the priority commercial screens without changing API contracts, database structure, document lifecycle, stock behavior, payment behavior, or financial/fiscal calculations.

Priority screens covered in this pass:

- Bon de livraison
- Facture vente
- Liste articles
- Liste clients
- Fiche client entry point

## Files Changed

- `apps/web/src/components/shell.tsx`
- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/PHASE_4_PRIORITY_DAILY_WORKFLOWS_REPORT.md`
- `docs/ui/UI_IMPLEMENTATION_STATUS.md`

## What Was Added

- `WorkflowShortcutGrid`
  - Reusable dashboard shortcut component for daily ERP actions.
  - Shows action title, short explanation, icon, and keyboard hint.

- Dashboard daily workflow shortcuts:
  - `Nouveau BL`
  - `Nouvelle facture`
  - `Liste articles`
  - `Liste clients`

## What Was Improved

- Main sidebar labels were converted to clearer French labels.
- Dashboard module labels were refined for Tunisian grossiste usage.
- Header server wording was translated from English to French.
- Client registry wording was changed from generic English to clear French office wording.
- Sales invoice registry wording was changed from generic English to French commercial wording.
- BL registry reset button was renamed to `Effacer`.
- Article list actions were clarified:
  - `Nouvel article`
  - `Exporter CSV`

## Explicitly Not Changed

- No Prisma schema changes.
- No database migrations.
- No API service or route changes.
- No stock movement logic changes.
- No payment posting logic changes.
- No BL validation logic changes.
- No invoice validation logic changes.
- No TVA, timbre, FODEC, TND formatting, or total calculations changed.
- No Electron packaging changes.
- No deployment changes.

## Verification

- `npm run check:web` passed.
- `npm run build:web` passed.

## Notes For Next Phase

The next safe UI phase should continue with the purchase and stock workflows:

- Bon de reception
- Purchase invoice screens
- Stock consultation
- Stock movement review

