# Phase 37 - Keyboard Navigation Report

## Scope

Phase 37 made the advertised keyboard shortcuts active in the frontend.

This phase did not change:
- API contracts
- database schema
- stock movements
- payment posting
- document numbering
- fiscal or TVA calculations

## What Changed

- Added a post-login workspace shortcut handler.
- Added real `Ctrl+S` save behavior for the active editable window:
  - BL/document editor
  - purchase invoice editor
  - sales invoice editor
  - client editor
  - supplier editor
  - product editor
- Added real `Ctrl+P` print-preview behavior where a selected/saved document exists:
  - BL/document editor
  - purchase invoice
  - sales invoice
- Added `Ctrl+N` for new record/document behavior:
  - new client when in Clients
  - new supplier when in Suppliers
  - new product when in Products
  - new BL by default elsewhere
- Added `Ctrl+F` to open a new sales invoice.
- Added `Ctrl+A` to open a new purchase invoice.
- Added `F3` behavior:
  - focuses product/article entry when inside the BL editor
  - otherwise opens Articles
- Added `F4` to open Clients.
- Added `F6` to open Stock.
- Added Escape behavior:
  - closes print preview
  - closes selector popup
  - closes standalone Electron window when applicable
- Updated dashboard shortcut labels so `Ctrl+S` is reserved for save and stock uses `F6`.

## Files Changed

- `apps/web/src/App.tsx`
- `docs/PHASE_37_KEYBOARD_NAVIGATION_REPORT.md`
- `docs/ui/UI_IMPLEMENTATION_STATUS.md`

## How To Test

1. Open the local app and login.
2. Open a new BL.
3. Press `F3` and confirm the product/code input receives focus.
4. Press `Ctrl+S` and confirm the BL save action runs.
5. Save/open an existing document, then press `Ctrl+P` and confirm internal preview opens.
6. Press `Escape` and confirm preview or selector closes.
7. From dashboard, press `F4` for Clients and `F6` for Stock.

## Verification Commands

- `npm run check:web`
- `npm run check:desktop`
- `npm run build:web`

## Remaining Notes

This phase does not add advanced grid arrow-key editing. That can be a later table-navigation phase after live operator testing.
