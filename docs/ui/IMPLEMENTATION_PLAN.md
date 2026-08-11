# UI Implementation Plan

## Phase 1 - Audit and stabilization

Goals:

- document current UI structure
- identify unstable standalone-window behavior
- establish shared visual direction

Deliverables:

- `UI_AUDIT.md`
- `DESIGN_SYSTEM.md`
- `SCREEN_INVENTORY.md`
- `IMPLEMENTATION_PLAN.md`

## Phase 2 - Shell and layout foundation

Goals:

- stabilize standalone Electron windows
- normalize workspace, window shell, and body containers
- reduce conflicting full-width overrides
- preserve current business logic and routing-by-section behavior

Primary files:

- [apps/web/src/App.tsx](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\App.tsx)
- [apps/web/src/styles.css](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\styles.css)

## Phase 3 - Shared ERP components by extraction

Goals:

- identify repeated shell pieces inside `App.tsx`
- progressively extract non-business-specific UI blocks

Targets:

- toolbar rows
- summary strips
- document totals sections
- filter header patterns
- entity editor headers

## Phase 4 - Priority daily workflows

Priority screens:

1. Bon de livraison
2. Facture vente
3. Liste articles
4. Fiche article
5. Liste clients
6. Fiche client

Rules:

- do not alter backend request shapes unless strictly needed
- keep TND display exact
- preserve validation and lifecycle behavior

## Phase 5 - Purchase and stock workflows

Targets:

- bon de reception
- purchase invoice screens
- stock consultation
- stock movement review

## Phase 6 - Payments and reports

Targets:

- payment screens
- report workspace
- consistent export/preview entry points

## Immediate P0 milestone

Smallest safe implementation:

1. Fix standalone BL and editor window width behavior in localhost Electron
2. Normalize standalone window wrappers and scrolling behavior
3. Improve contrast and tab readability in the same pass where safe

Why this is first:

- It is blocking daily desktop use
- It does not require business-logic changes
- It reduces future UI regression noise

## Validation after each phase

- Run TypeScript checks
- Run frontend build
- Validate Electron launch path when relevant
- Record exact changed files in `UI_IMPLEMENTATION_STATUS.md`
