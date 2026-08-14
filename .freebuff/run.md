# Preview run doc — Stationery Grossiste Suite

Browser preview of the web renderer (`apps/web`, React + Vite) with the API (`apps/api`, Express + Prisma) serving data.

## 1. Reproduce uncommitted artifacts

- `apps/api/.env` — required by the API. Copy from the example if missing:
  ```
  Copy-Item apps/api/.env.example apps/api/.env
  ```
  (Ports are read from this file; defaults are `PORT=4000`, PostgreSQL on `localhost:5432`.)
- Dependencies — install once from the repo root with the project's package manager:
  ```
  npm install
  ```
- Database — the API needs a reachable PostgreSQL instance (e.g. Docker: `docker compose up -d postgres`). If the schema is not yet applied:
  ```
  cd apps/api
  npx prisma migrate deploy
  npx prisma db seed
  cd ../..
  ```

## 2. Run the servers

Two detached processes, run from the repo root. On Windows, start them hidden with PowerShell `Start-Process` (stdout and stderr must go to different files):

```powershell
# API (port 4000)
powershell -NoProfile -Command "(Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','dev:api' -RedirectStandardOutput '.freebuff\api.log' -RedirectStandardError '.freebuff\api.log.err' -WindowStyle Hidden -PassThru).Id"

# Web dev server (Vite, port 5173)
powershell -NoProfile -Command "(Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','dev:web' -RedirectStandardOutput '.freebuff\web.log' -RedirectStandardError '.freebuff\web.log.err' -WindowStyle Hidden -PassThru).Id"
```

Ports: Vite uses 5173 (set in `apps/web/vite.config.ts`), the API uses 4000 (from `PORT` in `apps/api/.env`, default 4000). Note: dotenv does not override an already-set `PORT` environment variable — if the API comes up on a different port, launch it with `set PORT=4000&& npm run dev:api` (or unset the shell `PORT`).

Readiness check before registering a preview:

```powershell
Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 8   # expect 200
Invoke-WebRequest -Uri 'http://localhost:4000/health' -UseBasicParsing -TimeoutSec 8  # expect 200
```

Register the preview with the Vite process id at `http://localhost:5173`. Logs: `.freebuff/web.log` (+ `.err`) and `.freebuff/api.log` (+ `.err`).

First login (seed data): `admin@grossiste.local` / `55`.
