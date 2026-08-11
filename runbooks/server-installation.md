# Server Installation Runbook

## Purpose
Install the central API and PostgreSQL stack for the Tunisian grossiste ERP so multiple desktop clients can connect to one shared server.

## Prerequisites
- Windows or Linux server with stable network access
- PostgreSQL available and backed up
- Node.js version compatible with the repository build
- Access to repository source and environment secrets
- Named business owner and technical contact

## Safety Rules
- Do not install directly on the only production machine without a rollback plan.
- Do not point production desktops to a new server before validating sample logins, product search, client lookup, BL save, and print preview.
- Do not perform schema-changing actions unless approved and scheduled.

## Installation Steps
1. Clone or copy the repository to the server.
2. Create environment files for API runtime.
3. Set `DATABASE_URL`, auth secrets, and any required document/export settings.
4. Run dependency installation.
5. Run the existing repository verification commands:
   - `npm install --include=dev`
   - `npm run check`
   - `npm run build`
6. Run Prisma client generation if required by the deployment flow.
7. Start the API with the approved production start command.
8. Confirm the health endpoint responds.
9. From one desktop client, point the app to the server API URL and log in.
10. Validate at least one client lookup, one product lookup, and one document open/save flow.

## Desktop Rollout
- Install the Electron client on each PC.
- Set the API base URL to the central server address.
- Verify login and printer access on each workstation.
- Keep one fallback workstation on the previous known-good version until rollout is stable.

## Post-Install Checklist
- API reachable from target PCs
- Database backups configured
- At least one admin login confirmed
- BL or invoice load/save tested
- Print preview tested
- Logs location documented
- Rollback owner assigned
