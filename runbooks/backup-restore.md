# Backup And Restore Runbook

## Goal
Protect the ERP database and make recovery repeatable.

## Backup Policy
- Keep scheduled full PostgreSQL backups.
- Keep at least one off-machine copy.
- Label backups with date, environment, and operator.
- Record whether the backup was taken before or after major document activity.

## Minimum Backup Scope
- PostgreSQL database dump
- Environment configuration needed to reconnect the API
- Installer/build version used by active desktops

## Backup Procedure
1. Confirm who is performing the backup.
2. Confirm target environment and database name.
3. Export the PostgreSQL database using the approved dump command for the current environment.
4. Store the dump in a dated folder.
5. Verify the file size is plausible and non-zero.
6. Record the operation in the maintenance log.

## Restore Procedure
1. Confirm restore target is correct.
2. Confirm whether restore is for test, staging, or production.
3. Take a fresh backup before overwriting anything.
4. Restore the dump into the target database.
5. Validate row/table availability.
6. Start the API and test login, client list, product list, and one document lookup.

## Restore Validation Checklist
- Users can log in
- Clients load
- Products load
- Documents open
- No missing core tables
- API health endpoint responds

## Notes
- Never overwrite the only production database without explicit approval.
- When testing a risky fix, restore to a separate database first if possible.
