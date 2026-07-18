# Stationery Grossiste Suite

This project is a PostgreSQL-backed desktop application foundation for a wholesale stationery management system designed for many PCs to use through one central server and database.

## Why this architecture

- `desktop`: Electron-based Windows desktop shell for the cashier/admin application
- `web`: renderer UI used by the desktop application
- `api`: central business server for products, clients, fournisseurs, invoices, stock, reports, and exports
- `database`: PostgreSQL is the right fit for large data, concurrency, backups, and stability

## Business scope

The codebase is structured to support:

- clients and fournisseurs
- products, categories, units, and barcode-ready catalog data
- warehouse stock and stock movement
- purchases and sales
- receivables, payables, and payments
- detailed reporting
- PDF and Excel exports
- multi-user access with centralized control

## Tech stack

- Frontend: React + Vite + TypeScript
- Desktop shell: Electron
- Backend: Express + TypeScript
- Database: PostgreSQL
- Reporting exports: PDFKit + ExcelJS

## Workspace layout

- `apps/desktop`: native desktop shell
- `apps/web`: dashboard and control interface
- `apps/api`: API, report endpoints, and data layer
- `packages/shared`: shared business types

## Run locally

1. Install dependencies:

```powershell
npm install
```

2. Copy the API environment file:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
```

3. Start the desktop application with the API and renderer together:

```powershell
npm run dev:desktop
```

This opens the system as a native application window.

## Run only the server

```powershell
npm run dev:api
```

## Multi-PC deployment

For a serious production deployment:

- host the API on one stable machine or VM
- host PostgreSQL on the same server or a dedicated database server
- install the desktop app on each cashier/admin PC
- point each desktop app to the same API URL
- schedule automatic PostgreSQL backups
- run the API behind a reverse proxy such as Nginx or IIS

This gives you one source of truth and avoids the problems of separate local desktop databases on each machine.

## Current implementation

This version now includes:

- Electron desktop shell for the application
- real PostgreSQL schema with Prisma models
- generated initial migration file
- Prisma seed script with starter roles, permissions, admin user, categories, warehouses, products, and opening stock
- real CRUD APIs for roles, users, clients, suppliers, categories, warehouses, and products
- real stock levels and stock movement tracking
- dashboard and export endpoints backed by the database
- desktop CRUD screens for clients, suppliers, categories, warehouses, products, and stock adjustments

## Database setup

1. Start Docker Desktop so the Docker engine is running.

2. Start PostgreSQL:

```powershell
docker compose up -d postgres
```

3. Apply the migration:

```powershell
cd apps/api
npx prisma migrate deploy
```

4. Seed the starter data:

```powershell
npx prisma db seed
```

5. Return to the project root:

```powershell
cd ../..
```

## First login data

- email: `admin@grossiste.local`
- password: `55`

Change this password immediately in a real deployment.

## Next build phases

1. authentication UI and protected desktop sessions
2. purchase invoices and supplier debt flow
3. sales invoices, receivables, and client credit control
4. payments, caisse sessions, and printable receipts
5. advanced reports, PDF documents, and audit logs
