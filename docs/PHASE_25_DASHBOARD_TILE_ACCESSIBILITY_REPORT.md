# Phase 25 - Dashboard Tile Accessibility Report

## Scope

This phase improved dashboard tile and shortcut clarity for operators.

It is a frontend shell UX phase only.

## What changed

- Added descriptive `title` text to dashboard module tiles.
- Added accessible labels to dashboard module tiles.
- Added descriptive `title` text to daily workflow shortcut cards.
- Added accessible labels that include shortcut information where available.
- Kept all existing click behavior unchanged.

## Files changed

- `apps/web/src/components/shell.tsx`
- `docs/PHASE_25_DASHBOARD_TILE_ACCESSIBILITY_REPORT.md`

## What did not change

This phase did not modify:

- navigation destinations
- window-opening behavior
- API calls
- Prisma schema
- documents
- stock
- payments
- accounting or fiscal calculations

## Verification

Required checks:

- `npm run check:web`
- `npm run build:web`
