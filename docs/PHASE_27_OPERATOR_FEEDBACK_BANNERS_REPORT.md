# Phase 27 - Operator Feedback Banners Report

## Scope

This phase improved the visibility and accessibility of success/error feedback banners.

It is a frontend UX phase only.

## What changed

- Added `role="alert"` to visible error banners.
- Added `role="status"` to visible success/info banners.
- Added clear `Erreur` and `Info` labels inside the feedback banners.
- Improved banner layout and contrast for dashboard, login, recovery, and standalone windows.

## Files changed

- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/PHASE_27_OPERATOR_FEEDBACK_BANNERS_REPORT.md`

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
