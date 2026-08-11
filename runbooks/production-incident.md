# Production Incident Runbook

## Purpose
Guide the first response when the ERP is unstable or business operations are blocked.

## Incident Categories
- API unavailable
- Database unavailable
- Desktop app cannot connect
- Login or permission failure
- Document save/validation failure
- Stock inconsistency
- Financial or TVA inconsistency
- Printing/export failure

## First Response
1. Confirm the issue and affected module.
2. Record current date/time and who reported it.
3. Determine whether the issue is blocking all users or only one workstation.
4. Check whether the problem started after a release or configuration change.
5. If stock or financial integrity may be at risk, stop validation/posting actions until reviewed.

## Quick Triage
- Is the API health endpoint up?
- Is the database reachable?
- Are all users affected or one user?
- Is the issue reproducible?
- Did any validated document produce wrong stock or totals?

## Containment
- Pause new deployments.
- Keep screenshots, logs, and exact reproduction steps.
- Route stock/finance issues to specialist review before resuming validation actions.
- Route auth/permission issues to security review.

## Resolution Notes
Document:
- trigger
- affected modules
- temporary workaround
- final fix
- whether rollback was used
- follow-up prevention task
