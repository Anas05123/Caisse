# Phase 23 - Dashboard Server And Export Controls Report

## Scope

This phase improved the dashboard header controls for server configuration and exports.

It is a frontend shell UX phase only.

## What changed

- Grouped server URL and update action into a clearly labeled `Serveur` control group.
- Grouped dashboard exports into a clearly labeled `Exports` control group.
- Kept the existing PDF and Excel export links unchanged.
- Kept the existing server update behavior unchanged.
- Added compact styling so the dashboard header remains readable.

## Files changed

- `apps/web/src/components/shell.tsx`
- `apps/web/src/styles.css`
- `docs/PHASE_23_DASHBOARD_SERVER_EXPORT_CONTROLS_REPORT.md`

## What did not change

This phase did not modify:

- export endpoints
- API routes
- Prisma schema
- server persistence behavior
- reports data
- documents
- stock
- payments
- accounting or fiscal calculations

## Verification

Required checks:

- `npm run check:web`
- `npm run build:web`
