# Screen Inventory

| Route | Screen | Business purpose | Existing state | Problems | Required components | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| `dashboard` | Tableau de bord | Daily commercial overview | Partial | Good data presence, but inconsistent contrast and tile readability | AppShell, KPI cards, quick launch tiles, alerts tables | P1 |
| `documents` | Registre BL / documents commerciaux | Browse and open delivery notes and related sales documents | Partial | Registry and actions work, but standalone editor layout is unstable | PageHeader, filter bar, registry grid, action toolbar | P0 |
| `documents/new` via standalone launch params | Bon de livraison | Core grossiste sales shipping workflow | Partial | Dense workflow exists, but standalone full-window rendering is broken and visual hierarchy is inconsistent | DocumentToolbar, client selector, warehouse selector, line grid, totals panel, TVA panel | P0 |
| `sales` | Facture vente | Sales invoice creation and posting | Partial | Rich fields present, but visual balance and full-window layout need harmonization | Document editor pattern, finance panels, line grid, totals | P1 |
| `purchases` | Bon de reception / documents achat | Supplier ordering and reception | Partial | Functional but not yet unified with final ERP design language | Document editor pattern, supplier selector, stock effect panels | P1 |
| `clients` | Liste clients | Client management overview | Partial | Works, but needs stronger list-screen pattern and French consistency | List grid, search, filters, preview | P1 |
| `clients/new` / `clients/edit` | Fiche client | Client master data, fiscal and account settings | Partial | Good field coverage, but alignment, tabs, and readability need refinement | Record toolbar, tabs, form grid, account summary, history panels | P1 |
| `suppliers` | Liste fournisseurs | Supplier overview | Partial | Similar issues to client list | List grid, search, filters, preview | P1 |
| `suppliers/new` / `suppliers/edit` | Fiche fournisseur | Supplier master data and balances | Partial | Needs same redesign system as client sheet | Record toolbar, tabs, form grid, balance summary | P1 |
| `products` | Liste articles | Product catalog and lookup | Partial | Right-click and dense article workflow exist, but need stronger consistency and full French UI | ERP grid, context menu, filters, status badges | P1 |
| `products/new` / `products/edit` | Fiche article | Product pricing, stock, barcode and category management | Partial | Strong data coverage, but layout and density need better adaptation to full window size | Record toolbar, tabs, pricing panel, barcode area, stock summary | P1 |
| `stock` | Consultation stock | Stock by depot and movement review | Partial | Needs design-system cleanup and shared grid controls | Filter bar, stock grid, status badges, movement preview | P1 |
| `payments` | Reglements | Client/supplier payments and allocation | Partial | Functional structure exists, but needs visual clarity and stronger desktop consistency | List grid, totals summary, allocation panels | P1 |
| `reports` | Rapports | Operational exports and reporting | Partial | Needs consistent report workspace and clearer filters | Report filter bar, export buttons, results grid | P2 |
| `settings` | Parametres | Company, fiscal, and system setup | Partial | Needs standardized settings shell and readability improvements | Settings sections, field groups, state messages | P2 |
| `roles` / `users` | Administration | User and permission management | Partial | Needs consistent admin patterns and permission-aware UI | Admin grids, editor windows, status badges | P2 |
