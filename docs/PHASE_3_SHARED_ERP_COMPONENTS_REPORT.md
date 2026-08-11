# Phase 3 - Shared ERP Components Extraction

Date: 2026-07-21

## Scope Completed

This phase continued the frontend UI architecture cleanup by extracting repeated, non-business-specific ERP shell pieces into reusable React components.

The goal was to make the app easier to maintain without changing operational workflows, database behavior, financial calculations, stock logic, document lifecycle, or fiscal rules.

## Files Changed

- `apps/web/src/components/shell.tsx`
- `apps/web/src/App.tsx`
- `docs/PHASE_3_SHARED_ERP_COMPONENTS_REPORT.md`

## What Was Added

- `SidebarNav`
  - Reusable main sidebar component.
  - Owns brand block, user block, module navigation, runtime/server display, and sign-out action.

- `ServerConnectionActions`
  - Reusable top-header server control area.
  - Owns API URL input, update server action, PDF link, and Excel link.

- `DashboardInfoCards`
  - Reusable dashboard information-card renderer.
  - Used for connected user/company information and Tunisian fiscal summary.

## Integration Done

- The main authenticated dashboard now renders the sidebar through `SidebarNav`.
- The connected-server header now renders its action controls through `ServerConnectionActions`.
- The simplified dashboard info cards now render through `DashboardInfoCards`.
- The big blue/cyan module launcher from the previous UI update remains active through `ModuleTileGrid`.

## Explicitly Not Changed

- No Prisma schema changes.
- No database migrations.
- No API route or API service changes.
- No stock logic changes.
- No payment logic changes.
- No BL, invoice, avoir, purchase, or document validation logic changes.
- No Tunisian TVA, timbre, FODEC, or money calculation changes.
- No Electron packaging changes.
- No deployment changes.

## Verification

- `npm run check:web` passed.

## Notes For Next Phase

The remaining major frontend issue is still the size and complexity of `App.tsx`. The next safe phase should extract one screen family at a time, starting with the document workspace or client/product editor structure, while keeping all business logic unchanged.

