# Exp 13: Deployment and Version Control

This is the general deployment and release plan for a Next.js frontend, Express
API service, and MongoDB Atlas database. The completed Exp 15 capstone is
**Aster Studio**. Its verified, application-specific environment values, Render
and Vercel commands, route map, rollback procedure, and smoke-test workflow are
documented in [Exp15-Full-Stack-App/README.md](../Exp15-Full-Stack-App/README.md);
use that guide as the canonical deployment source. Aster Studio's Express API
exposes `GET /api/health`.

## 1. Version-control setup

1. Put the supplied `.gitignore` at the root of the application repository
   (this directory's copy is a template). Check that `.env.example` contains
   placeholders only and that no real credentials are tracked.
2. Initialize the repository and create its initial commit:

   ```sh
   git init -b main
   git add .
   git status --short
   git commit -m "chore: initialize application repository"
   git remote add origin <repository-url>
   git push -u origin main
   ```

3. In the Git hosting settings, protect `main`: require pull requests, require
   CI checks and review before merge, dismiss stale approvals after new commits,
   and block force-pushes and direct pushes. Apply the rule to administrators
   too, if supported.
4. Create one feature branch per experiment group, for example
   `feature/exp13-deployment`. Use Conventional Commit prefixes such as
   `feat:`, `fix:`, `docs:`, and `chore:`. Open a PR from each branch into
   `main`; merge only through the PR after required checks pass.
5. After the release PR is merged and production is verified, tag the submitted
   version and publish the release:

   ```sh
   git switch main
   git pull --ff-only
   git tag -a v1.0.0 -m "Release v1.0.0"
   git push origin v1.0.0
   ```

   Publish the notes in [RELEASE_NOTES.md](./RELEASE_NOTES.md) with the tag.
   Never tag a feature branch or a commit that has not passed production
   verification.

## 2. Environment variables and secret ownership

Set variables separately for Preview and Production where indicated. Use each
platform's encrypted environment-variable/secret settings; do not commit actual
values or put backend credentials in frontend variables.

| Variable | Purpose | Where it is set |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE` | Absolute API base URL including `/api`, e.g. `https://<api-service>.onrender.com/api` | Vercel project environment variables; separate Preview and Production values as needed. Public by design; contains no secret. |
| `MONGODB_URI` | Atlas connection string with database name and credentials | Render API service secret/environment variable only. Never set in Vercel or commit it. |
| `CORS_ORIGINS` | Comma-separated exact browser origins allowed to call the API, e.g. `https://<app>.vercel.app,https://<custom-domain>` | Render API service environment variable. Include the production origin and the precise preview origins/pattern policy needed for PR previews. |
| `PORT` | Port for Express to listen on | Injected by Render; application must use `process.env.PORT`. Do not hard-code a production port. |
| `NODE_ENV` | Runtime mode | Set to `production` on Render. |

Any additional application-specific keys (for example an authentication
signing key or third-party API key) must be listed here before deployment and
stored only in the backend platform that needs them (Render). Do not expose
server secrets with a `NEXT_PUBLIC_` prefix.

### Frontend API URL and CORS

The Next.js browser code reads `process.env.NEXT_PUBLIC_API_BASE` at build time.
Use it as the shared API base, appending `/tasks` to the configured value (which
ends in `/api`). Set the correct value for each Vercel deployment environment and
redeploy after changing it. Requests go directly from the user's browser to
Render, so the API must allow the frontend's origin.

Configure Express CORS with an explicit allowlist from `CORS_ORIGINS`, comparing
the request `Origin` to complete origins (scheme + host + optional port), not
to a loose substring. Add the production domain and any approved Vercel preview
origins. Vercel preview hostnames can vary; either register the exact preview
URL for that deployment or use a carefully validated allowlist rule for this
project's Vercel preview domain. Do not use unrestricted `*`, especially when
cookies or credentialed requests are enabled. If credentials are used, enable
them explicitly and return the matching allowed origin, not `*`. Ensure OPTIONS
preflight requests are handled.

## 3. Deployment checklist

### Prepare the application and database

- [ ] Confirm the Next.js frontend and Express API are in deployable directories
  and that the frontend uses `NEXT_PUBLIC_API_BASE` for all API calls.
- [ ] Add/verify an Express `GET /api/health` endpoint that returns HTTP 200
  only when the service and required database connection are ready; return a
  failure status when unavailable.
- [ ] Confirm the API listens on `process.env.PORT` and has a production start
  script. Aster Studio's Render command is
  `npm run start --workspace=aster-studio-api` from the repository root.
- [ ] Create a MongoDB Atlas M0 cluster and a dedicated least-privilege
  application database user. Use a unique strong password.
- [ ] Add the Render outbound IP ranges to the Atlas Network Access IP access
  list when available. If the Render plan does not provide stable outbound
  IPs, use the narrowest supported network option and document the residual
  exposure; do not treat `0.0.0.0/0` as a secure default.
- [ ] Copy the Atlas connection string, replace placeholders, URL-encode
  special characters in credentials, and store it only as Render's
  `MONGODB_URI` secret.

### Deploy the API to Render

- [ ] Create a Render **Web Service** for each independently deployed Express
  API. Select the repository, correct root directory, runtime, and Node version.
- [ ] Set the build/install command to `npm install`; set the start command to
  `npm run start --workspace=aster-studio-api`.
- [ ] Set `MONGODB_URI`, `CORS_ORIGINS`, and `NODE_ENV=production` in Render.
  Leave `PORT` to Render. Add other backend-only secrets if the app requires
  them. Do not use a local in-memory database in production.
- [ ] Set the Render health check path to `/api/health`. Deploy and wait for a
  healthy service status.
- [ ] Save the public Render service URL (for example
  `https://<api-service>.onrender.com`).

### Deploy the frontend to Vercel

- [ ] Import the repository into Vercel and select the Next.js framework
  preset. Set the frontend's root directory if this is a monorepo.
- [ ] Confirm the build command is `npm run build` and the install command
  matches the lockfile/package manager. Vercel must build the Next.js app, not
  the Express service.
- [ ] Set `NEXT_PUBLIC_API_BASE` to
  `https://<api-service>.onrender.com/api` for Production and to the relevant
  preview API base URL for Preview if using separate API services.
- [ ] Ensure every pull request creates a Vercel Preview Deployment and that
  preview environment variables are configured. Add its preview origin to the
  API CORS allowlist policy.
- [ ] Configure the production domain, deploy from protected `main`, and
  verify the deployment points to the intended API.

## 4. Rollback procedure

1. Pause further merges/deploys and identify the first failing deployment and
   the last known-good Vercel and Render deployments/commits.
2. Roll back the Vercel production deployment to its last known-good
   deployment. Roll back each affected Render service to its previous healthy
   deployment. Confirm the restored frontend still targets a compatible API.
3. If the issue is configuration-only, restore the previous platform variable
   values and redeploy/restart the affected service. Never print secret values
   into logs or tickets.
4. If a database migration or destructive data change is involved, do not
   assume application rollback reverses it. Restore from an Atlas backup or
   point-in-time recovery according to the cluster's available backup features;
   preserve data and coordinate recovery before further writes.
5. Run the smoke tests below, monitor service and database health, and record
   the incident and rolled-back deployment IDs.
6. Fix the issue on a new feature branch, add or update tests, and deploy
   through the normal PR and Preview checks. Do not force-push `main` or move
   the `v1.0.0` tag; use a new patch release tag for a corrected release.

## 5. Production smoke tests

Run after every production deploy:

- [ ] Open the production frontend over HTTPS; confirm it loads without
  JavaScript/runtime errors and static assets return successfully.
- [ ] Inspect browser Network requests: API calls target the configured
  production `NEXT_PUBLIC_API_BASE`, not localhost or a preview URL.
- [ ] Request `GET https://<api-service>.onrender.com/api/health`; expect HTTP
  200 and a healthy database status.
- [ ] From the production site, exercise one representative API read and one
  safe write/read-back/delete flow using test data; confirm expected status
  codes and response shape.
- [ ] Confirm a browser API request from the production origin succeeds and
  that an unapproved origin is not granted CORS access.
- [ ] Check Render and Vercel deployment logs for startup/build errors, secret
  leaks, repeated restarts, and elevated latency.
- [ ] Confirm the correct release commit/tag is deployed and that no accidental
  Preview URL or test database is used in Production.

## 6. Common deployment failures

| Failure | Typical cause | Fix |
| --- | --- | --- |
| Build error | Wrong Vercel root directory, missing lockfile/dependency, or build command not valid for the frontend | Select the Next.js app directory, commit the package manifest and lockfile, install dependencies, and use `npm run build`. Review the first compiler error in the build log. |
| Missing environment variable | Variable absent in the relevant Preview/Production scope, typo, or change not redeployed | Add the exact variable in Vercel or Render as appropriate; verify scope/name without logging its secret value; redeploy because `NEXT_PUBLIC_*` values are embedded at build time. |
| CORS error | Production/preview origin absent or origin includes wrong scheme/host; preflight not handled | Add the exact frontend origin to Render's `CORS_ORIGINS`, validate the allowlist logic and OPTIONS handling, then restart/redeploy the API. Do not solve with unrestricted wildcard CORS. |
| Database timeout | Atlas access rule excludes Render, wrong URI/credentials, DNS/network issue, or cluster unavailable | Verify the Atlas cluster and DB user, URL-encoded credentials, Render network access, and Render's configured `MONGODB_URI`; inspect connection errors and retry after correcting configuration. |
| Cold start / slow first request | Render service is idle on a plan that sleeps, or database connection initialization is slow | Check plan-specific sleep behavior; use an always-on plan if latency requirements demand it. Add efficient connection reuse and sensible timeouts, keep health checks accurate, and never rely on a health-check ping as a security substitute. |

## Release

The submitted release is **v1.0.0**. Publish the release notes in
[RELEASE_NOTES.md](./RELEASE_NOTES.md) against the production-verified tag.
