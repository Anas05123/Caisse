# AI Team Operating Guide

## Repository Scope
This repository is a Tunisian wholesale stationery ERP with:
- React + Vite + TypeScript frontend in `apps/web`
- Electron desktop shell in `apps/desktop`
- Express + TypeScript API in `apps/api`
- PostgreSQL + Prisma persistence
- Shared domain contracts in `packages/shared`

Core workflows include delivery notes (BL), invoices, avoirs, purchases, supplier and client accounts, payments, warehouses, stock movements, reporting, PDF/print flows, and multi-PC usage through one central server.

## Non-Negotiable Rules
- Preserve the existing architecture unless the task explicitly requires structural change.
- Do not change business logic, financial logic, fiscal logic, or Prisma schema without explicit task scope and specialist review.
- Do not redesign the application during maintenance or bug-fix tasks unless requested.
- Every bug fix must be reproduced, fixed, and verified with concrete test steps.
- Review-only agents must stay read-only.
- No agent may deploy to production automatically.
- Any change affecting stock, accounting, payment allocation, totals, tax, document numbering, or document lifecycle requires specialist review before merge.
- Tunisian fiscal guidance must be based on current official sources and still requires accountant validation before release.

## Team Routing
- `tech_lead`: scope control, architecture guardrails, sequencing, review routing.
- `api_database_engineer`: Express API, Prisma usage, PostgreSQL behavior, transactions, document persistence.
- `stock_finance_reviewer`: read-only review of stock, financial, totals, payment, and document impacts.
- `electron_react_engineer`: React, Vite, Electron shell, desktop UX, print/desktop behavior.
- `qa_concurrency_tester`: read-only verification, reproduction, concurrency and regression checks.
- `security_reviewer`: read-only review of auth, secrets, access control, and unsafe flows.
- `deployment_engineer`: packaging, installers, environment setup, CI/CD safeguards, rollback-readiness.
- `tunisia_business_analyst`: Tunisian workflow realism, fiscal process notes, user-flow correctness.
- `product_data_analyst`: catalog quality, codes, barcodes, imports, data consistency, searchability.

## Required Review Matrix
- Stock changes: `stock_finance_reviewer`
- Invoice / BL / avoir / payment logic: `stock_finance_reviewer`
- Prisma query / schema-adjacent persistence changes: `api_database_engineer`
- Electron packaging / desktop runtime / installer changes: `deployment_engineer`
- Authentication, roles, credentials, or exposure changes: `security_reviewer`
- Tunisia-specific fiscal or document compliance recommendations: `tunisia_business_analyst`

## Definition Of Done
A task is not done until:
1. The issue or requested scope is clearly reproduced or inspected.
2. The change is limited to the right area of the codebase.
3. Relevant checks are run and results are captured.
4. Required specialist reviews are requested for sensitive areas.
5. Risks, follow-up items, and rollback considerations are documented when needed.
