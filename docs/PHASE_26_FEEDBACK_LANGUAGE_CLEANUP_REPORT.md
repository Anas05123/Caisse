# Phase 26 - Feedback Language Cleanup Report

## Scope

This phase cleaned remaining generic English fallback messages in the frontend feedback flow.

It is a frontend UX phase only.

## What changed

- Replaced `Please sign in again.` with `Veuillez vous reconnecter.`
- Replaced the last frontend `Unknown error` fallback with `Erreur inconnue`.
- Kept existing backend/API error text passthrough unchanged.

## Files changed

- `apps/web/src/App.tsx`
- `docs/PHASE_26_FEEDBACK_LANGUAGE_CLEANUP_REPORT.md`

## What did not change

This phase did not modify:

- API routes
- Prisma schema
- authentication rules
- documents
- stock
- payments
- accounting or fiscal calculations

## Verification

Required checks:

- `npm run check:web`
- `npm run build:web`
