# Phase 20 - Operator Language Cleanup Report

## Scope

This phase cleaned remaining operator-facing English text in the access and shell loading flow.

It is a frontend language cleanup only.

## What changed

- Replaced generic `Unknown error` fallbacks with `Erreur inconnue`.
- Replaced the logout success message `Session closed` with `Session fermee`.
- Replaced the loading title `Loading production workspace` with `Chargement de l'espace de travail`.
- Replaced the dashboard runtime label `Desktop app` with `Application bureau`.
- Kept `Mode navigateur` for browser mode.

## Files changed

- `apps/web/src/App.tsx`
- `docs/PHASE_20_OPERATOR_LANGUAGE_CLEANUP_REPORT.md`

## What did not change

This phase did not modify:

- API routes
- Prisma schema
- authentication rules
- role or permission logic
- documents
- BL
- invoices
- stock
- payments
- accounting or fiscal calculations

## Verification

Required checks:

- `npm run check:web`
- `npm run build:web`
