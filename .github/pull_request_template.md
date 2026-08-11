## Summary
- What changed?
- Why was it needed?

## Scope
- Modules touched:
- User-facing behavior changed:
- App code only / infra only / docs only:

## Reproduction And Verification
- Issue reproduced before change:
- Verification steps after change:
- Commands run:
  - `npm run check`
  - `npm run build`

## Sensitive Areas Checklist
- [ ] No change to Prisma schema
- [ ] No unreviewed change to financial calculations
- [ ] No unreviewed change to fiscal calculations
- [ ] No unreviewed change to stock movement behavior
- [ ] No unreviewed change to validated-document locking

## Specialist Reviews
- [ ] Stock / finance reviewer consulted if stock, totals, payments, TVA, or balances changed
- [ ] Security reviewer consulted if auth, roles, credentials, or permissions changed
- [ ] Deployment reviewer consulted if installer, CI, runtime, or environment behavior changed
- [ ] Tunisia business reviewer consulted if fiscal/document compliance guidance changed

## Risks / Follow-up
- Known risks:
- Follow-up tasks:
- Rollback considerations:
