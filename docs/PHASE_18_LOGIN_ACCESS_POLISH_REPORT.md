# Phase 18 - Login Access Polish Report

## Scope

This phase continued the separate ERP login screen work.

The goal was to improve daily operator use without changing the dashboard, database, documents, stock, payments, or fiscal behavior.

## What changed

- Converted the login inputs into a real submit form.
- Pressing `Enter` now submits the login cleanly from either field.
- Added `autocomplete` metadata for the identifier and password fields.
- Made the login close button perform an action:
  - in desktop mode it closes the current Electron window;
  - in browser mode it shows a clear message that the tab can be closed.
- Added a login shortcut hint:
  - `Entree: valider`
  - `F2: serveur`
- Added `F2` keyboard support to open or close the server settings section.
- Added small styling for login shortcut hints.

## Files changed

- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`
- `docs/PHASE_18_LOGIN_ACCESS_POLISH_REPORT.md`

## What did not change

This phase did not modify:

- Prisma schema
- API authentication rules
- user passwords
- roles or permissions
- BL behavior
- stock behavior
- payment behavior
- accounting or Tunisian fiscal calculations

## Verification

Required checks:

- `npm run check:web`
- `npm run build:web`

Expected manual checks:

1. Open the app while logged out.
2. Confirm the separate login window appears.
3. Press `Enter` from the password field and confirm login submits.
4. Press `F2` and confirm server settings open/close.
5. In desktop mode, click `x` and confirm the login window closes.
