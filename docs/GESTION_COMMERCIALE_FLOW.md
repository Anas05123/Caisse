Act as the technical lead and business analyst for this repository.

The expected functional specification is located at:

docs/GESTION_COMMERCIALE_FLOW.md

Your job is to inspect the entire repository and determine whether the existing application implements the same Gestion Commerciale workflow.

Delegate focused inspections to the configured agents:

- api_database_engineer: database schema, API and transactions
- stock_finance_reviewer: stock, prices, totals, TVA, margins and payments
- electron_react_engineer: screens, navigation and user workflows
- qa_concurrency_tester: tests, edge cases and concurrent operations
- security_reviewer: authentication, permissions and audit trail
- deployment_engineer: installation, backups, recovery and production operation
- tunisia_business_analyst: Tunisian commercial rules and required documents
- product_data_analyst: reports, dashboards and statistics

Do not modify the application yet. This first task is analysis only.

For every workflow in the specification, trace the real implementation through:

1. User interface
2. Frontend state and validation
3. API endpoint
4. Business rules
5. Database tables and transactions
6. Stock or financial impact
7. Generated PDF or print output
8. Permissions and audit logging
9. Automated tests

Classify every feature as:

- COMPLETE: implemented correctly end to end
- PARTIAL: exists but some steps or protections are missing
- MISSING: not implemented
- INCORRECT: implementation conflicts with the expected workflow
- UNVERIFIED: insufficient evidence to confirm it

Pay particular attention to:

- Article and barcode management
- Client and supplier management
- Devis
- Commande client
- Bon de livraison
- Transformation of BL into facture
- Facture client
- Avoir client and sales returns
- Bon de commande fournisseur
- Bon de réception
- Facture fournisseur
- Avoir fournisseur and purchase returns
- Multi-depot stock
- Stock movements and inventory
- Transfers between depots
- Client and supplier payments
- Caisse, bank and treasury
- TVA, timbre, retenue à la source and TND three-decimal precision
- Discounts, margins and pricing
- Dashboards and reports
- Roles and permissions
- Audit history
- Backups and recovery
- Offline/server failure handling
- Document numbering
- Concurrent stock modifications

Verify document transformation rules carefully:

Devis -> Commande -> BL -> Facture -> Règlement
Commande fournisseur -> Réception -> Facture fournisseur -> Paiement
BL/Facture -> Retour/Avoir
Transfert -> Sortie depot source + Entrée depot destination

Check that transformations preserve traceability and do not duplicate stock or financial movements.

Check important technical risks:

- Money must use exact decimal arithmetic and support three decimal places for TND.
- Document numbers must remain unique during concurrent creation.
- Stock cannot become incorrect when two users sell the same article simultaneously.
- Finalized documents should not be silently editable.
- Cancelling a document must create controlled reversal movements.
- Permissions must be enforced by the API, not only by hiding frontend buttons.
- Every sensitive operation should produce an audit event.
- Seed scripts must not reset production passwords.
- Authentication tokens must not appear in URLs.
- Backup restoration must be documented and testable.

Create the following reports without editing production code:

docs/audit/FLOW_GAP_ANALYSIS.md
docs/audit/FEATURE_COVERAGE_MATRIX.md
docs/audit/DATA_MODEL_GAPS.md
docs/audit/SECURITY_AND_DEPLOYMENT_RISKS.md
docs/audit/IMPLEMENTATION_ROADMAP.md

The coverage matrix must contain:

| Domain | Feature | UI | API | Database | Business rules | Tests | Status | Evidence | Missing work |

For evidence, include exact file paths and relevant functions, routes, components or models. Do not mark anything COMPLETE without repository evidence.

The roadmap must organize fixes into:

- P0: data loss, security, incorrect stock or financial calculations
- P1: essential commercial workflows
- P2: reports, usability and operational improvements
- P3: optional advanced functionality

At the end, provide:

1. Overall implementation percentage
2. Percentage per business domain
3. List of P0 blockers
4. List of incomplete workflows
5. Recommended first implementation milestone
6. Files inspected
7. Commands and tests executed
8. Remaining uncertainties

Start by reading AGENTS.md, the specification, package files, database schema and application entry points. Then delegate the inspections and combine the findings into one evidence-based report.
