# Rollback Runbook

## Purpose
Return the ERP to the last known good state when a deployment or release causes operational problems.

## Rollback Triggers
- Login failures after release
- Document save/validate failures
- Incorrect stock movements
- Incorrect totals, TVA, balances, or payment allocation
- Desktop runtime failure blocking users

## Principles
- Prefer application rollback before database rollback when data integrity can be preserved.
- If data corruption is suspected, pause document operations immediately.
- Keep a written timeline of actions taken.

## Rollback Sequence
1. Identify the bad release version.
2. Stop further rollout.
3. Move desktops back to the previous approved installer/build if needed.
4. Roll the API back to the previous known-good build.
5. Validate login, client lookup, product lookup, and one document open/save flow.
6. If data corruption occurred, evaluate database restore with business approval.
7. Communicate status to operators before reopening full usage.

## After Rollback
- Record root cause hypothesis.
- Preserve logs and failing inputs.
- Create a bug report with reproduction steps.
- Mark whether stock, payments, or fiscal outputs were affected.
