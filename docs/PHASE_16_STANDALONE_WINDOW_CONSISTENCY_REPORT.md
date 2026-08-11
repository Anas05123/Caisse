# Phase 16 - Standalone Window Consistency Report

Date: 2026-07-22

## Scope

This phase improved the visual consistency and operator ergonomics of standalone ERP windows.

The work was intentionally UI-only. It did not change API logic, Prisma schema, document numbering, stock logic, payment logic, fiscal calculations, or authentication behavior.

## What Changed

- Added a scoped standalone workspace sizing layer for desktop-style windows.
- Made standalone feature windows use the available viewport instead of creating page-level scrolling.
- Kept document, sales, and purchase windows inside a bounded internal workspace.
- Tightened toolbar spacing and made save/document action buttons easier to see.
- Improved dense table behavior with stable internal scrolling and clearer focus states.
- Made BL-style footer actions, comments, and alerts fit better inside the visible window.
- Added consistent tab behavior so tabs stay readable and horizontally scroll if needed.
- Made client, supplier, product, and client-account standalone windows use consistent height and internal scrolling.

## Files Changed

- `apps/web/src/styles.css`
- `docs/ui/UI_IMPLEMENTATION_STATUS.md`
- `docs/PHASE_16_STANDALONE_WINDOW_CONSISTENCY_REPORT.md`

## Business Logic Impact

None.

This phase did not modify:

- stock updates
- BL validation
- invoice generation
- payments
- totals
- TVA/fiscal rules
- document numbering
- database schema
- API endpoints

## Remaining Risks

- Needs live Electron visual verification on common office screen sizes.
- Some individual modules may still need dedicated layout passes if their form content is too large.
- This phase improves shared standalone behavior, but it does not redesign every individual form.

## Verification

Completed checks:

- `npm run check:web` - passed
- `npm run build:web` - passed after rerunning with write access for Vite temporary/cache and `dist` output
