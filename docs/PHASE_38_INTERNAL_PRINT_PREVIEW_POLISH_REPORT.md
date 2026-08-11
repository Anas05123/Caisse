# Phase 38 - Internal Print Preview Polish

## Scope
- Frontend-only polish for the existing internal print preview.
- No PDF calculation changes.
- No backend, Prisma, stock, payment, or fiscal changes.

## Added
- Added dialog semantics to the print preview overlay so it behaves more like a professional in-app preview window.
- Added a clear operator note: the preview is internal and does not leave the software.
- Added accessible labels for print, export PDF, zoom, and close actions.
- Added a visible zoom percentage between zoom controls.

## Changed
- Improved print preview toolbar readability with a small status line and zoom badge styling.

## Removed
- Nothing.

## Files Changed
- `apps/web/src/App.tsx`
- `apps/web/src/styles.css`

## Verification
- Passed: `npm run check:web`
- Passed: `npm run build:web`
- Note: Vite still reports the existing large chunk warning after build, but the build succeeds.

## Remaining
- Live Electron print preview visual check is still recommended.
- Printer-driver behavior must still be checked on the target office PCs.
