# Phase 2 - Reusable Application Shell Foundation

Date: 2026-07-21

## Scope Completed

This phase introduced the first reusable frontend shell layer for the existing ERP without changing database structure, API behavior, Prisma schema, financial calculations, stock logic, fiscal rules, or document persistence.

## Files Changed

- `apps/web/src/components/shell.tsx`
- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`

## What Was Added

- `DashboardWorkspace`: shared wrapper for the main dashboard shell and standalone feature windows.
- `CompactHeader`: shared compact header for the connected business workspace.
- `WorkspaceWindowManager`: shared stage wrapper for ERP workspace windows.
- `WorkspaceWindow`: shared window frame with optional title chrome.
- `ModuleTileGrid`: reusable dashboard/module tile launcher.
- `WorkspaceTaskbar`: reusable module taskbar foundation for future internal window management.

## Integration Done

- The main authenticated workspace now renders through `DashboardWorkspace`.
- The top connected-server header now renders through `CompactHeader`.
- The existing module content now sits inside `WorkspaceWindowManager` and `WorkspaceWindow`.
- Dashboard launcher tiles now render through `ModuleTileGrid`.
- A compact workspace taskbar is mounted for the main dashboard shell only.
- Standalone windows keep their clean focused layout and do not receive the taskbar.

## Explicitly Not Changed

- No Prisma schema changes.
- No database migrations.
- No API routes or services.
- No stock, payment, BL, invoice, TVA, or fiscal calculations.
- No authentication or permission behavior.
- No Electron packaging changes.
- No production deployment changes.

## Verification

- `npm run check:web` passed.
- `npm run check` passed for API, web, and desktop.
- `npm run build:web` passed.

## Notes For Next Phase

The app still has a very large `App.tsx`. The new shell components are a safe first layer, but later phases should progressively move modules into separate components. The next best step is Phase 3: cleaning the top header and dashboard controls without touching business workflows.
