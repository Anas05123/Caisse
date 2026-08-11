# UI Audit

## Scope

Audit date: July 19, 2026

Repository target:

- React + Vite + TypeScript frontend in [apps/web/src/App.tsx](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\App.tsx)
- Electron desktop shell in [apps/desktop/src/main.ts](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\desktop\src\main.ts)
- Shared styling concentrated in [apps/web/src/styles.css](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\styles.css)

## Current frontend structure

The current UI is functionally rich but heavily centralized:

- Most application rendering, state coordination, routing-by-section, dialogs, editor windows, and document workflows are inside a single large file: [apps/web/src/App.tsx](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\App.tsx)
- Styling is primarily concentrated in one large stylesheet: [apps/web/src/styles.css](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\styles.css)
- Electron creates separate application windows through [apps/desktop/src/main.ts](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\desktop\src\main.ts), but those windows still depend on the same web layout codepath

## Strengths already present

- Business workflows already exist for clients, suppliers, products, stock, payments, and business documents
- Desktop-specific window opening exists through Electron IPC
- Internal print preview and PDF/export infrastructure already exist
- The app already supports theme switching and standalone window launch parameters
- Delivery note and invoice editors already contain dense business fields, totals, and lookup actions

## High-risk UI and UX gaps

### 1. Monolithic frontend composition

Evidence:

- [apps/web/src/App.tsx](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\App.tsx)

Impact:

- High regression risk when touching one screen
- Hard to isolate BL, invoice, article, and account workflows
- Repeated UI logic is difficult to standardize

### 2. Stylesheet duplication and override conflicts

Evidence:

- [apps/web/src/styles.css](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\styles.css)

Impact:

- Multiple generations of styles coexist
- Standalone window rendering can collapse or become visually inconsistent
- Text contrast and tab behavior can regress unexpectedly

### 3. Standalone editor window layout is unstable

Evidence:

- Standalone launch logic in [apps/desktop/src/main.ts](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\desktop\src\main.ts)
- Standalone document branches in [apps/web/src/App.tsx](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\App.tsx)
- Conflicting standalone CSS in [apps/web/src/styles.css](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\styles.css)

Impact:

- New BL or similar windows can render as a narrow left strip
- Users lose confidence in desktop workflow
- Multi-window ERP behavior becomes unreliable

### 4. Inconsistent visual language

Current themes mix:

- dark shell styling
- red gradient headers
- white content panels
- several generations of rounded panel treatments

Impact:

- The interface feels partially modernized and partially legacy
- Some screens read clearly while others feel crowded or unfinished

### 5. French terminology is incomplete

Evidence:

- Navigation and headers mix French and English labels in several areas

Impact:

- Tunisian office users lose flow
- Training burden increases

### 6. Shared component boundaries are weak

Patterns exist visually, but not yet as well-separated shared UI building blocks:

- shell
- document toolbar
- document strips
- summary cards
- selectors
- standalone route pages

Impact:

- Same UX pattern is reimplemented in multiple places
- Fixes are slower and more fragile

### 7. Dense ERP screens are present but not yet harmonized

Examples:

- BL editor
- client editor
- product editor
- dashboard launch tiles

Impact:

- Some screens are dense and useful
- Others still show layout imbalance, whitespace issues, or weak text hierarchy

### 8. Text contrast and disabled-state readability are inconsistent

Impact:

- Some labels, helper text, and tab copy are too faint
- Older users will struggle more with fast data entry and scanning

### 9. Screen behavior differs between overview mode and standalone mode

Impact:

- A screen can look correct in the main shell but break in a separate window
- The UI architecture is not yet fully stable for Electron-first use

### 10. Documentation for UI system was missing

Before this phase there was no dedicated `docs/ui` implementation map.

Impact:

- Harder to coordinate redesign phases
- Harder to track what was preserved versus refactored

## Immediate P0 UI target

Before broader redesign:

1. Stabilize standalone desktop windows
2. Reduce conflicting standalone CSS overrides
3. Define one documented UI direction and component map
4. Keep existing business workflows intact while improving shell behavior

## Files most relevant to the first implementation pass

- [apps/web/src/App.tsx](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\App.tsx)
- [apps/web/src/styles.css](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\web\src\styles.css)
- [apps/desktop/src/main.ts](C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse\apps\desktop\src\main.ts)
