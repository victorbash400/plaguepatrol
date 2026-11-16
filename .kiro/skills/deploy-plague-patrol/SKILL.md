---
name: deploy-plague-patrol
description: Prepare, stage, verify, and promote a Plague Patrol release using the production deployment spec.
---

# Deploy Plague Patrol

1. Read the [deployment tasks](../../specs/production-deployment/tasks.md), [design](../../specs/production-deployment/design.md), and the production section of the README. Confirm the target account, region, environment, and release revision.
2. Run `pnpm verify`. Build with the frozen lockfile, verify FFmpeg and startup, and record the source revision. Use the exact-environment AWS OIDC role and Vercel environment variables.
3. Deploy the revision to Vercel preview when staging deployment is in scope. Verify health and HTTPS, then execute the browser checklist in the spec. Use staging test accounts and keep credentials and user content out of the release record.
4. Record actual timings and distinguish browser observations from build checks. Rehearse rollback and confirm the service returns to a healthy revision.
5. When production promotion is in scope, promote the verified deployment and run the public smoke check. Report the URL, revision, results, and rollback target. Mark tasks complete only when the corresponding evidence exists.
