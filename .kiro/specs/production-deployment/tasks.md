# Production deployment tasks

- [ ] 1. Inventory the target AWS environment
  - Confirm account, region, domain, budget, staging boundaries, model access, and permissions. Record resource names and configuration keys without secret values.
  - _Requirements: 1.2, 1.5_

- [ ] 2. Package and verify the production artifact
  - Build Vercel static assets and the Node function with bundled FFmpeg. Verify the SPA, hashed assets, unauthenticated API, and health response.
  - _Requirements: 1.1, 1.5_

- [ ] 3. Provision staging and release controls
  - Link the GitHub repository, set scoped AWS OIDC roles and Vercel environment variables, and verify deployment logs and health. Deploy a preview.
  - _Dependencies: 1, 2_
  - _Requirements: 1.1, 1.2, 1.5_

- [ ] 4. Run the staging browser acceptance checks
  - Check navigation and deep links, current or stale feed labels, original WHO report links, Cognito cookies and sign-out, and account isolation. Check that text and tool events arrive before the stream completes. Record dictation and checkpoint restore with test accounts.
  - _Dependencies: 3_
  - _Requirements: 1.3_

- [ ] 5. Measure and optimize the staging build
  - Record cold and warm measurements under the same network and browser profile. Assess workspace chunks, optional audio loading, and first chat event separately. Record any changes and their measured effects.
  - _Dependencies: 3_
  - _Requirements: 1.4_

- [ ] 6. Rehearse rollback and promote the release
  - Rehearse restoring the previous deployment. Promote the verified revision, attach the custom domain, repeat the core checks, and record the revision, URL, and rollback target.
  - _Dependencies: 4, 5_
  - _Requirements: 1.5_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2"] },
    { "id": 1, "tasks": ["3"] },
    { "id": 2, "tasks": ["4", "5"] },
    { "id": 3, "tasks": ["6"] }
  ]
}
```
