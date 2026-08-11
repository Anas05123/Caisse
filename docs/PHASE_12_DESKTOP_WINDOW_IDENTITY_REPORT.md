# Phase 12 - Desktop Window Identity Report

## Scope
This phase improves the installed Electron desktop experience only. It does not change ERP business logic, API behavior, Prisma schema, accounting, stock, fiscal calculations, or document validation.

## What changed
- Added explicit Windows titles for standalone Electron windows.
- The main app now opens as `Accueil - Grossiste ERP`.
- Section windows now identify themselves clearly in the title bar and taskbar, for example:
  - `Bon de Livraison - Grossiste ERP`
  - `Facture Vente - Grossiste ERP`
  - `Documents commerciaux - Grossiste ERP`
  - `Articles - Grossiste ERP`
  - `Clients - Grossiste ERP`
  - `Fournisseurs - Grossiste ERP`
  - `Stock - Grossiste ERP`
  - `Reglements - Grossiste ERP`
- Prevented the renderer HTML page title from replacing the Electron window title, so the desktop window stays recognizable while navigating.

## Why this matters
Real ERP users often keep several operational windows open at once. Clear window titles make it easier to switch between BL, articles, clients, sales, stock, and reports without confusion.

## Files changed
- `apps/desktop/src/main.ts`
- `docs/PHASE_12_DESKTOP_WINDOW_IDENTITY_REPORT.md`
- `docs/ui/UI_IMPLEMENTATION_STATUS.md`

## Verification
- Run `npm run check:desktop`
- Open the desktop app.
- Open:
  - a new BL window
  - an articles window
  - a clients window
  - a sales/invoice window
- Confirm each window has a clear title in the Windows title bar and taskbar.

## Not changed
- No PostgreSQL or Prisma schema change.
- No API endpoint change.
- No stock movement change.
- No payment or accounting change.
- No invoice, TVA, timbre, or fiscal calculation change.
- No production deployment.

