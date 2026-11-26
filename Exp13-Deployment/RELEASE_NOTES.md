# Release v1.0.0

Initial deployment and version-control plan for the Next.js + Express +
MongoDB Atlas application.

## Included

- Git initialization, ignore rules, Conventional Commit guidance, protected
  `main` branch, per-experiment feature branches, PR-only merges, and release
  tagging workflow.
- Vercel Preview and Production deployment guidance for the Next.js frontend.
- Render Web Service configuration, API health check, and environment variable
  ownership.
- MongoDB Atlas M0 setup, database user, network access, and secret handling.
- Production API URL, CORS policy, rollback procedure, smoke tests, and common
  deployment troubleshooting.

## Release status

Create and publish tag `v1.0.0` only after the release commit is merged to
protected `main`, deployed to Production, and passes the smoke-test checklist.
