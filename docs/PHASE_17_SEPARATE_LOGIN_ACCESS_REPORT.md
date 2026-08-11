# Phase 17 - Separate Login Access Report

## Scope

This phase focused on the first access screen only.

The goal was to make login feel like a real desktop ERP entry screen before the operator reaches the dashboard.

## What changed

- Added a standalone login page shown before the dashboard shell.
- Changed the visible login fields from email-based wording to:
  - `Identifiant`
  - `Mot de passe`
- Kept the normal dashboard layout after successful authentication.
- Added support for operator identifiers in the API login flow while keeping compatibility with existing email login calls.
- Mapped the common operator identifier `ADMIN` to the existing admin account for the current database setup.
- Added French operator-facing login errors.

## Files changed

- `apps/web/src/App.tsx`
- `apps/web/src/api.ts`
- `apps/web/src/styles.css`
- `apps/api/src/modules/auth/auth.schemas.ts`
- `apps/api/src/modules/auth/auth.service.ts`
- `apps/api/src/routes/auth.routes.ts`
- `docs/ui/UI_IMPLEMENTATION_STATUS.md`
- `docs/PHASE_17_SEPARATE_LOGIN_ACCESS_REPORT.md`

## What did not change

This phase did not modify:

- Prisma schema
- database tables
- passwords stored in the database
- stock logic
- BL lifecycle logic
- invoices
- payments
- accounting calculations
- Tunisian fiscal rules

## Verification

Commands run:

- `npm run check:web`
- `npm run check --workspace api`
- `npm run build:web`
- `npm run build:api`

Result:

- All checks passed.
- Both web and API production builds passed.

## Operator test

Use:

- Identifiant: `ADMIN`
- Mot de passe: `55`

Expected result:

- The operator sees the standalone login page first.
- After successful login, the normal ERP dashboard opens.

## Remaining notes

- The current identifier support is compatibility-based and maps `ADMIN` to the existing admin email account.
- A future database phase can add a dedicated `username` or `loginCode` field if the business wants strict operator IDs independent from email.
