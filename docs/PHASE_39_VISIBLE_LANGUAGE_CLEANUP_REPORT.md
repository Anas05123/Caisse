# Phase 39 - Visible Language Cleanup

## Scope
- Small visible French-language cleanup in operator-facing UI.
- No business logic changes.
- No API contract changes.
- No database or Prisma changes.

## Added
- Nothing structural.

## Changed
- Replaced remaining visible `Select` options in the document editor with `Selectionner`.
- Replaced stock movement context-menu text `Print movement` with `Imprimer mouvement`.

## Removed
- Nothing.

## Files Changed
- `apps/web/src/App.tsx`

## Verification
- Passed: `npm run check:web`
- Passed: `npm run build:web`
- Note: Vite still reports the existing large chunk warning after build, but the build succeeds.

## Remaining
- Some backend or third-party error payloads may still arrive in English.
- A live UI pass should continue catching hidden conditional labels.
