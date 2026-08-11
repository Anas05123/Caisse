# Phase 22 - Loading Screen Polish Report

## Scope

This phase improved the first loading state shown while the ERP prepares the workspace.

It is a frontend UX phase only.

## What changed

- Replaced the bare loading heading with a centered ERP loading panel.
- Added a `GP` brand marker.
- Added French operator text explaining that the app is preparing the commercial dossier and checking the central server.
- Added a lightweight progress indicator.
- Kept the change isolated to the loading state before login/dashboard rendering.

## Files changed

- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/PHASE_22_LOADING_SCREEN_POLISH_REPORT.md`

## What did not change

This phase did not modify:

- API calls
- Prisma schema
- authentication rules
- documents
- BL
- stock
- payments
- accounting or fiscal calculations

## Verification

Required checks:

- `npm run check:web`
- `npm run build:web`
