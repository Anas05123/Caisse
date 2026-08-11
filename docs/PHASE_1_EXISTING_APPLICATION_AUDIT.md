# Phase 1 - Existing Application Audit

Audit date: 2026-07-21

## Scope and outcome

This phase inspected the existing repository only. No application source, Prisma schema, business rule, fiscal calculation, stock workflow, packaging configuration, or deployment configuration was changed.

The repository already contains substantial uncommitted work. Future phases must preserve that work and should start from a reviewed baseline before broad refactoring.

## 1. Verified technology stack

| Area | Current implementation |
| --- | --- |
| Repository | npm workspaces monorepo, version `0.1.0` |
| Frontend | React `^19.0.0`, React DOM `^19.0.0`, Vite `^6.2.0`, TypeScript `^5.8.2` |
| Desktop | Electron `35.1.5`, Electron Builder `^26.0.12`, TypeScript |
| API | Express `^4.21.2`, TypeScript, Zod `^3.24.2` |
| Database | PostgreSQL; local Docker Compose uses PostgreSQL 16 |
| ORM | Prisma / Prisma Client `^6.6.0` |
| Shared contracts | `packages/shared`, imported by the web and API workspaces |
| Documents | PDFKit `^0.15.0`, ExcelJS `^4.4.0`, CSV export in the inventory module |
| API tests | Vitest `^3.2.4` |

Repository layout:

- `apps/web`: React renderer used in the browser and Electron.
- `apps/desktop`: Electron main/preload process and Windows installer configuration.
- `apps/api`: Express API, Prisma schema/seed, services, routes, reports, and API tests.
- `packages/shared`: frontend/backend record and domain contracts.

## 2. Routing and application composition

The frontend does not use React Router. `apps/web/src/App.tsx` implements custom navigation with:

- URL query parameters for Electron standalone launches.
- Hash-based dashboard state.
- `history.pushState`, `history.replaceState`, and browser history handling.
- One large application component that currently owns most screens, forms, dialogs, selectors, print previews, context menus, and workflow state.

The current main sections are dashboard, accounting, clients, suppliers, products, purchases, sales, payments, stock, documents, reports, settings, categories, warehouses, roles, and users.

Electron currently opens major sections in separate native `BrowserWindow` instances through `desktop:open-section-window`. This is different from the future specification's internal browser window manager. That replacement belongs to a later phase and was not started here.

## 3. Authentication and sessions

Verified behavior:

- Login uses email/password with bcrypt password hashes.
- A successful login creates an opaque 48-byte random database session token.
- Sessions are stored in the `AppSession` table, expire after 14 days, and support revocation on logout.
- The API accepts tokens only through `Authorization: Bearer ...`.
- Query-string authentication is rejected by an automated test.
- The web renderer stores the active session, including its token, in `localStorage`.
- Inactive users and revoked or expired sessions are rejected.

Security limitation: a long-lived bearer token in `localStorage` remains exposed to successful script injection. A later security phase must choose and test a safer browser/desktop session design without breaking Electron or multi-PC operation.

## 4. Authorization and roles

The API has backend-enforced permission middleware, not only hidden frontend buttons. Existing permissions cover:

- dashboard viewing;
- client and supplier management;
- product and stock management;
- sales, purchases, and payments;
- accounting reports;
- roles and users;
- categories and warehouses;
- settings.

Business-document permissions are selected from the document type, and generated-document operations inspect source and target types.

Current limitations:

- Permissions are broad module-level permissions rather than action-level policies.
- No verified warehouse/establishment data scope is enforced per user.
- No separate permissions were found for exports, margins/purchase prices, document cancellation, or document deletion.
- No multi-company/tenant boundary was found.
- The seed creates an administrator password of `55`; this is unsafe outside isolated development.

## 5. Database and ORM inventory

Prisma defines 12 enums and 27 application models:

- Security: `Role`, `Permission`, `RolePermission`, `User`, `AppSession`.
- Partners: `Client`, `ClientAddress`, `ClientContact`, `Supplier`.
- Catalogue/stock: `Category`, `Warehouse`, `Product`, `StockLevel`, `StockMovement`.
- Legacy commerce: `PaymentMethod`, `PurchaseInvoice`, `PurchaseInvoiceItem`, `SalesInvoice`, `SalesInvoiceItem`, `Payment`.
- Unified document workflow: `BusinessDocument`, `BusinessDocumentLine`, `BusinessDocumentLink`.
- Accounting/settings: `AccountLedgerEntry`, `CompanyProfile`, `FiscalSettings`.

The schema has unique constraints for key codes, barcodes, document numbers, invoice numbers, payment numbers, and stock per product/warehouse. It also has indexes for common partner, product, stock, document, invoice, and ledger lookups.

Important deployment gap: the repository currently contains `schema.prisma` and `seed.ts`, but no checked-in `apps/api/prisma/migrations` directory. Production schema evolution therefore cannot currently be reproduced safely from versioned migrations alone.

Architectural risk: legacy sales/purchase invoice tables and the newer unified business-document tables coexist. Their ownership boundaries and conversion rules must be documented before later workflow changes to avoid double stock or double ledger posting.

## 6. API modules, services, and routes

The API is split into these functional modules:

| Module | Main responsibility |
| --- | --- |
| `auth` | login, current session, logout, permission middleware |
| `partners` | clients, addresses/contacts, suppliers, client numbering |
| `reference` | roles, users, categories, warehouses |
| `inventory` | products, CSV import/export, stock levels, movements, adjustments |
| `commerce` | legacy purchase invoices, sales invoices, payments, PDFs |
| `documents` | unified documents, BL registry, validation, cancellation, chaining, ledger |
| `dashboard` | dashboard summary aggregation |
| `reports` | sales, purchases, payments, balances, accounting, PDF/Excel exports |
| `settings` | company profile and Tunisian fiscal settings |

All business routers are protected by authentication and route-level permission checks. Input bodies and queries are parsed with Zod schemas.

There is no separate controller layer; Express route handlers call module services directly. This is consistent across the current API and should be preserved unless a later approved architecture phase changes it.

## 7. Current frontend screens and components

Most frontend functionality is implemented in `apps/web/src/App.tsx`, supported by `api.ts` and a single large stylesheet. Existing functionality includes:

- login and server connection handling;
- dashboard and navigation sidebar;
- client, supplier, product, category, warehouse, role, and user management;
- purchases, sales invoices, payments, stock, and reports;
- unified document registry/editor including BL;
- searchable selector dialogs and context menus;
- CSV product import and export;
- internal print preview UI plus Electron printing/PDF export;
- client/supplier history and account ledger views;
- standalone Electron section windows and draggable in-app editor panels.

Maintenance concern: the concentration of many modules and thousands of lines of UI/state in one `App.tsx` creates high regression risk. Component extraction is appropriate later, but must preserve workflows and be delivered incrementally.

## 8. Dashboard and navigation baseline

The current dashboard is an analytics-heavy home screen. It contains:

- connected user and fiscal cards;
- client and supplier outstanding balances;
- a module launch grid;
- commercial KPI cards;
- low-stock data;
- top clients and recent stock movements.

The permanent sidebar exposes 16 sections and also displays the desktop/browser mode, API URL, and logout. The global header displays an editable API URL, update action, and global PDF/Excel actions.

These behaviors explain the crowded interface described in the master specification. Simplifying them belongs to Phases 2-5, not Phase 1.

## 9. Dialogs, windows, and responsive behavior

The renderer has custom modal overlays, lookup dialogs, print-preview dialogs, context menus, and draggable/focusable floating panels. Electron also creates independent native windows for standalone modules.

The CSS includes responsive media queries and several standalone-window rules. However:

- no automated responsive tests exist;
- native standalone windows have minimum dimensions that can be difficult on smaller screens;
- the app does not yet have a reusable internal window manager/taskbar/minimize/maximize state model;
- focus restoration, unsaved-change confirmation, and duplicate-window rules are not implemented as one consistent reusable system.

## 10. Search and pagination

Product, client, supplier, stock, invoice, document, and payment services support various search filters. Product lookup supports code and barcode in the renderer.

Pagination is currently mostly client-side:

- clients/suppliers and selectors are sliced into pages of 20 after complete arrays are loaded;
- product, client, and supplier list endpoints return arrays without page metadata;
- stock movement service limits results to 50, but this is a fixed cap rather than a full pagination contract.

The application therefore does not yet meet the future requirement for server-side product pagination with 2,000+ records.

## 11. Tests and CI

Existing automated tests:

- 4 Vitest files under the API workspace.
- 11 identified test cases covering authentication middleware, stock locking/non-negative stock, document idempotency/number locking, and payment locking/overpayment.
- No frontend component tests, Electron tests, or end-to-end tests were found.

The GitHub Actions workflow currently runs:

1. `npm install --include=dev`
2. `npm run check`
3. `npm run build`

The root scripts do not include a test aggregator, and CI does not explicitly run `npm run test --workspace api`. No lint script was found.

## 12. Seed and test data

`apps/api/prisma/seed.ts` creates permissions, roles, the administrator, references, sample partners, products, stock, company profile, and fiscal settings.

The normal seed also calls `createBulkTestData()` unconditionally and creates 500 clients plus 500 suppliers. This is not safely separated from production seeding. It also does not yet provide the requested dedicated performance dataset of 2,000 products and related workflow data.

## 13. Production and desktop configuration

Verified configuration:

- API host, port, application name, and one web origin are environment-driven.
- Browser API base defaults to `http://localhost:4000` unless `VITE_API_BASE_URL` is set.
- Electron API base defaults to `http://localhost:4000` unless `GROSSISTE_API_URL` is set.
- Electron persists an editable API base URL in its user-data directory.
- Local Docker Compose provides PostgreSQL only.
- The Windows installer packages the compiled Electron shell and web distribution; it does not package the API or database.
- Electron uses context isolation and disables Node integration in the main renderer.

Production gaps:

- no repository-level Render/deployment manifest was found;
- environment variables are not validated at startup;
- the normal employee UI exposes editable server configuration;
- there is no versioned migration directory;
- deployment relies on external platform configuration that is not fully reproducible from the repository.

## 14. Security middleware and error behavior

Present controls:

- authentication and backend permission middleware;
- Zod request validation;
- Prisma parameterization plus tagged raw SQL in locking paths;
- explicit CORS allowlist for the configured web origin and local Vite origins;
- opaque revocable sessions;
- Electron context isolation.

Gaps to address later:

- no explicit security-header middleware (for example CSP/Helmet policy);
- no login or expensive-endpoint rate limiting;
- no explicit audit-log model for login failures, edits, exports, cancellations, and permission changes;
- server error responses expose Prisma and internal exception messages;
- no verified production HTTPS/HSTS policy in repository configuration;
- no upload-size/type security workflow because attachment upload is not yet implemented;
- no dependency audit in CI.

## 15. PDF, Excel, CSV, and printing

The API generates:

- overview PDF;
- sales invoice PDF;
- purchase invoice PDF;
- payment receipt PDF;
- unified business-document PDF;
- overview, sales, purchase, and payment Excel workbooks;
- product CSV export.

The web client downloads these through authenticated fetch requests using bearer headers. Electron also provides native print and PDF-save IPC operations from the in-app preview markup. Export permissions currently follow broad module/report permissions rather than dedicated export permissions.

## 16. Document, stock, payment, and accounting workflows

Unified documents support quotations, client orders, delivery notes, sales invoices, proformas, credit notes, supplier orders, goods receipts, and supplier invoices. They have draft/validated/cancelled statuses, line records, links, and generation from source to target.

Verified safeguards include:

- Prisma transactions around sensitive operations;
- advisory locking for unified document numbering;
- row locking for stock updates and payment allocation;
- duplicate generation/idempotency tests;
- stock cannot become negative;
- validated document behavior is guarded;
- ledger entries are created for relevant validated documents and payments;
- client/supplier balances are updated with financial posting;
- BL stock impact is handled through document validation rather than draft editing.

The legacy commerce services also post purchase/sales invoices directly to stock, balances, and ledger entries. This parallel path must be treated carefully in later phases.

## 17. Highest-risk gaps found in Phase 1

1. **No versioned Prisma migrations**: a fresh or upgraded production database cannot be recreated reliably from source history.
2. **Unsafe production seed boundary**: the default seed inserts bulk test partners and uses the weak known administrator password `55`.
3. **Two financial/document persistence paths**: legacy invoices and unified documents can become inconsistent or double-posted if future work mixes them.
4. **Bearer token in local storage**: an XSS issue could expose a 14-day authenticated session.
5. **Internal database errors returned to users**: responses can disclose schema/query details and confuse non-technical operators.
6. **No audit-log subsystem**: sensitive edits, exports, cancellations, stock adjustments, and failed logins are not fully traceable.
7. **No server-side catalogue pagination**: large product/client datasets will increase memory, transfer size, and UI latency.
8. **CI does not execute tests explicitly**: type checks and builds can pass while transaction/concurrency regressions remain undetected.
9. **One very large frontend component**: unrelated UI changes can easily break BL, payment, stock, or partner workflows.
10. **Production configuration is partly manual**: editable API endpoints and platform-only settings make installation and support less predictable.

These are audit findings only; none was modified in this phase.

## 18. Incremental implementation plan

Recommended delivery sequence, preserving the master specification's intent:

1. Establish a clean reviewed baseline: preserve current edits, add migrations/test execution, and separate development seed data before broad UI work.
2. Build the reusable internal application shell/window state behind tests without changing business modules.
3. Replace the technical global header and expose only role-appropriate navigation.
4. Convert the dashboard to a simple role-aware task launcher.
5. Apply the accessible French visual system and terminology incrementally.
6. Migrate modules one at a time to the internal window manager, starting with a read-only list module.
7. Add consistent list/search/filter/error/pagination contracts, then implement server-side product pagination.
8. Migrate focused create/edit forms while keeping existing API contracts.
9. Migrate and regression-test the BL workspace only after stock/financial specialist review.
10. Complete production, performance, security, reliability, and end-to-end phases with measured acceptance evidence.

Every implementation phase should include a narrow file list, rollback note, relevant automated tests, and specialist review when stock, finance, documents, authentication, Prisma, or Tunisian fiscal behavior is involved.

## Phase 1 completion boundary

- Completed: repository inspection and documentation.
- Not started: application-shell redesign, dashboard redesign, internal window manager, module migrations, server-side pagination, performance seed, security changes, or business-workflow changes.
- Application code changed in this phase: none.

## Verification results

- `npm run check`: passed for API, web, and desktop TypeScript projects.
- `npm run test --workspace api`: passed after rerunning outside the read-only sandbox so Vitest could create temporary worker directories.
- API result: 4 test files passed, 11 tests passed.
- Production build: not run because this phase changed documentation only and the requested relevant type/test checks passed.
