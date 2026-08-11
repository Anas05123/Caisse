# Phase 19 - Server Recovery Screen Report

## Scope

This phase improved the screen shown after login when the API, server, or PostgreSQL connection cannot load the dashboard.

It is a frontend UX recovery phase only.

## What changed

- Replaced the old English fallback text with a French ERP recovery page.
- Added clear status wording: `Connexion serveur requise` and `Hors ligne`.
- Added an editable API server address field.
- Added direct recovery actions:
  - `Mettre a jour le serveur`
  - `Reessayer`
  - `Se deconnecter`
- Added simple operator instructions for checking:
  - API/PostgreSQL running
  - correct server URL
  - central server address for multiple PCs
- Added a retry helper that reloads the dashboard data without forcing the operator to log out.

## Files changed

- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/PHASE_19_SERVER_RECOVERY_SCREEN_REPORT.md`

## What did not change

This phase did not modify:

- API routes
- Prisma schema
- database tables
- authentication rules
- roles or permissions
- documents, BL, invoices, stock, payments, accounting, or fiscal calculations

## Verification

Required checks:

- `npm run check:web`
- `npm run build:web`

Expected manual checks:

1. Start the app with an invalid API URL.
2. Log in or use an existing session.
3. Confirm the French recovery page appears.
4. Correct the API URL and click `Mettre a jour le serveur`.
5. Confirm the dashboard loads when the API is reachable.
